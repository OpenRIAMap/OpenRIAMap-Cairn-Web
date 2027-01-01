import React,{useCallback,useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../../src/styles/index.css';
import '../../../src/styles/colorScheme.css';
import '../../../src/styles/workspaceSidebar.css';
import ReviewConfirmationHost from '../../../src/components/Review/ReviewConfirmationHost';
import {installNestedScrollChaining} from '../../../src/components/ui/nestedScroll';
import {ReviewStatusBoardPanel,type ReviewStatusBoardPanelProps} from '../../../src/components/Review/ReviewStatusBoardPanel';
import {WorkspaceSidebarContext} from '../../../src/components/DraggablePanel/WorkspaceSidebarContext';
import type {ReviewReleaseControlRequest,ReviewReleaseGateSnapshot} from '../../../src/components/Review/contracts';
import type {ReviewPackageSession} from '../../../src/components/Review/reviewPackageSession';

// Local fixture ports only: the production panel, clicks and polling are unchanged.
const scenario=new URLSearchParams(location.search).get('scenario');
const panelWidth=Math.min(Number(new URLSearchParams(location.search).get('panelWidth'))||650,window.innerWidth);
let principalId='reviewer-test';
const actor=()=>({principalId,roles:['maintainer']});
const time='2026-11-27T00:00:00Z';
const submissions=Array.from({length:18},(_,i)=>({submissionId:`submission-${i}`,packageName:`测试审核包 ${i}.zip`,state:'pending',stateVersion:1,currentRevisionId:`revision-${i}`,revisions:[{revisionId:`revision-${i}`,createdAt:time,package:{featureCount:1,deleteCount:0,pictureCount:0}}]}));
if(scenario==='titles'){
  submissions[0].packageName='零洲_用户_SRP.zip';
  submissions[1].packageName='零洲_Aut_moon_white_20261203012345_道路与站台更新_SRP.zip';
  submissions[2].packageName='zth_'+('Continuous_English_username_'.repeat(12))+'20261203012345_SRP.zip';
}
if(scenario?.startsWith('c25')){
  submissions[0].state='failed';submissions[1].state='failed';
  for(const row of submissions)Object.assign(row.revisions[0],{contentHash:'a'.repeat(64),byteLength:123,packageSummary:{operator:'local-reviewer',note:'<script>plain text</script>\n'+'Local Notes '.repeat(90)}});
  installNestedScrollChaining();
}
let recoveryPrechecks=0,recoveryConfirms=0;
Object.assign(window,{c25ReviewDiagnostics:()=>({prechecks:recoveryPrechecks,confirms:recoveryConfirms,states:submissions.map(row=>({id:row.submissionId,state:row.state,version:row.stateVersion}))})});
let boardVersion=7;
const board=()=>({schemaVersion:'cairn.review-status-board.v1',boardVersion,updatedAt:time,entries:submissions.map(s=>({submissionId:s.submissionId,state:'approved',decisionRevisionId:s.currentRevisionId,decisionAction:'approve',updatedAt:time,updatedBy:actor()}))});
let gate:ReviewReleaseGateSnapshot={state:'idle',gateVersion:1,attemptId:null};
const calls:ReviewReleaseControlRequest[]=[];
const reads:{id:string;requestId:string;ids:string[]}[]=[];
const countByRequest=new Map<string,number>();
let notifyUpload:()=>void=()=>{};
const diagnostics=()=>{document.querySelector('#fixture-calls')!.textContent=JSON.stringify({calls:calls.map(c=>({id:c.request.idempotencyKey,ids:c.selectedSubmissionIds,actor:c.request.actor.principalId})),unique:countByRequest.size,reads});};
const props={
  auth:{getSession:async()=>({status:'authenticated',...actor()})},
  submissionAdapter:{listSubmissions:async()=>submissions,getStatusBoard:async()=>board()},
  releaseControl:{
    getReleaseGate:async()=>gate,
    ...(scenario?.startsWith('c25')?{
      precheckFailedRecovery:async(ids:string[],_actor:unknown,hints:Array<{submissionId:string;releaseId:string}>=[])=>{
        if(scenario==='c25-origin'&&!hints.some(hint=>hint.submissionId==='submission-0'&&hint.releaseId==='review-original-one')){
          recoveryPrechecks++;return {protocolVersion:'openriamap.failed-recovery.v2',capabilities:{originReleaseHints:true},decision:'blocked',candidates:[],blockers:ids.map(submissionId=>({submissionId,reason:'review-recovery-origin-unverified'}))};
        }
        if(scenario==='c25-origin-old-backend'&&hints.length)return {decision:'ready',candidates:[{submissionId:'submission-0'}],blockers:[]};
        if(scenario==='c25-origin-old-backend'&&!hints.length)return {decision:'blocked',candidates:[],blockers:ids.map(submissionId=>({submissionId,reason:'review-recovery-origin-unverified'}))};
        if(scenario==='c25-origin-old-broker')return {protocolVersion:'openriamap.failed-recovery.v2',capabilities:{originReleaseHints:true},originReleaseHints:[],decision:'blocked',candidates:[],blockers:ids.map(submissionId=>({submissionId,reason:'review-recovery-origin-unverified'}))};
        recoveryPrechecks++;const blocked=scenario==='c25-mixed'?ids.filter(id=>id==='submission-1'):[];return {protocolVersion:'openriamap.failed-recovery.v2',capabilities:{originReleaseHints:true},originReleaseHints:hints,decision:blocked.length?'blocked':'ready',candidates:ids.filter(id=>!blocked.includes(id)).map(id=>({submissionId:id,packageName:id+'.zip',revisionId:submissions.find(row=>row.submissionId===id)!.currentRevisionId,stateVersion:1,sha256:'a'.repeat(64),byteLength:123,releaseId:'local-failed-release'})),blockers:blocked.map(submissionId=>({submissionId,reason:'review-recovery-data-committed-or-uncertain'}))};
      },
      confirmFailedRecovery:async(requestId:string,candidates:Array<{submissionId:string}>)=>{
        if(!requestId.startsWith('reopen-'))throw Error('Missing idempotency identity');recoveryConfirms++;
        for(const candidate of candidates){const row=submissions.find(row=>row.submissionId===candidate.submissionId)!;if(row.state==='failed'){row.state='pending';row.stateVersion++;Object.assign(row,{recovery:{requestId,revisionId:row.currentRevisionId,releaseId:'local-failed-release',sha256:'a'.repeat(64),originalStateVersion:1,finalizationState:['c25-projection','c25-uncertain'].includes(scenario??'')?'pending':'completed'}});}else{const receipt=(row as any).recovery;if(receipt?.requestId!==requestId)throw Error('Different recovery identity');receipt.finalizationState='completed';}}
        if(scenario==='c25-projection'&&recoveryConfirms===1)return {accepted:false,results:candidates.map(row=>({submissionId:row.submissionId,state:'pending',reason:'fixture-index-unfinished'}))};
        if(['c25-uncertain','c25-response-complete'].includes(scenario??''))throw Error('fixture-response-lost');
        return {accepted:true,results:candidates.map(row=>({submissionId:row.submissionId,state:'pending'}))};
      },
    }:{}),
    runReleasePrecheck:async(request:ReviewReleaseControlRequest)=>{
      calls.push(structuredClone(request));
      const n=(countByRequest.get(request.request.idempotencyKey)??0)+1;
      countByRequest.set(request.request.idempotencyKey,n);diagnostics();
      await new Promise(resolve=>setTimeout(resolve,350));
      gate={attemptId:request.request.idempotencyKey,gateVersion:2,state:'prechecking',owner:request.request.actor,leaseExpiresAt:new Date(Date.now()+120000).toISOString()};
      if(['legacy-resume','before-upgrade'].includes(scenario??'')&&n===1){
        // Simulate a browser upgrade between first submission and reopening.
        const who=request.request.actor.principalId;
        const key='cairnmap-review-original:staging:v1:'+who;
        const saved=JSON.parse(sessionStorage.getItem(key)!);
        const former=board().entries.filter(entry=>request.selectedSubmissionIds.includes(entry.submissionId))
          .map(entry=>entry.submissionId+':'+entry.decisionRevisionId).join('|')+':'+boardVersion;
        sessionStorage.setItem('cairnmap-review-precheck:'+who,JSON.stringify({
          savedAt:saved.started,request,key:scenario==='legacy-resume'?former:saved.scope,
        }));
        sessionStorage.removeItem(key);
      }
      if(scenario==='retry'&&n===1)throw Error('fixture-network-interrupted');
      return {decision:'pending',gate,report:{findings:[{code:'BATCH_CONFIGURATION_PENDING',severity:'info',message:'检查阶段 1'}]}};
    },
    lookupPublication:async(cmd:ReviewReleaseControlRequest,deliveryId:unknown,signal:AbortSignal)=>{
      const {request,selectedSubmissionIds}=cmd;
      const original=calls.find(c=>c.request.requestId===request.requestId);
      if(!original||deliveryId!==undefined||original.request.idempotencyKey!==request.idempotencyKey||
        JSON.stringify(original.selectedSubmissionIds)!==JSON.stringify(selectedSubmissionIds))throw Error('fixture-request-drift');
      const row={id:request.idempotencyKey,requestId:request.requestId,ids:selectedSubmissionIds.slice()};
      reads.push(row);diagnostics();
      await new Promise(resolve=>setTimeout(resolve,350));
      signal.throwIfAborted();
      const proof={operation:'publish-precheck',requestId:request.requestId};
      if(scenario==='denied')throw Object.assign(Error('role-not-authorized'),{status:403});
      if(reads.filter(r=>r.requestId===request.requestId).length<2)return {...proof,state:'checking',gate};
      gate={...gate,state:'awaiting-confirmation',gateVersion:3,precheckReportSha256:'a'.repeat(64)};
      const result={decision:'warning-confirmation-required',gate,report:{reportSha256:'a'.repeat(64),findings:Array.from({length:800},(_,i)=>({code:'UPSERT_OVERWRITES_CURRENT',severity:'warning',message:`报告条目 ${i}：此项将覆盖同世界、同分类、同 ID 的要素。`,target:{worldId:'zth',classCode:'BUD',featureId:`LOCAL_${i}`}}))}};
      return {...proof,state:'report',result:{...result,requestId:request.requestId,correlationId:request.correlationId}};
    },
    confirmRelease:async()=>{throw Error('This fixture must never publish');},
  },
  subscribeToSubmissionUpload:(listener:()=>void)=>{notifyUpload=listener;return()=>{notifyUpload=()=>{};};},
  onDownloadRevision:()=>{},onLoadRevision:()=>{},onLocalPrecheck:()=>({decision:'ready'}),isRevisionCached:()=>true,
} as unknown as Omit<ReviewStatusBoardPanelProps,'onClose'>;

if(scenario==='cos-archive'){
 let resumed=0;
 const publication={releaseId:'review-local-cos',state:'cos-recovery-required'};
 gate={...gate,...publication,attemptId:'cos-attempt-001',state:'infrastructure-failed'};
 props.submissionAdapter.getReleaseFeed=async()=>[publication];
 props.submissionAdapter.reconcileReleaseArchive=async releaseId=>{if(releaseId!==publication.releaseId)throw Error('wrong origin');resumed++;return {accepted:true,...publication,archive:null};};
 props.releaseControl.getReleaseProgress=async()=>({...publication,completionPolicy:'cos-archive-decoupled-v1',dataAlreadyCurrent:true,mirrorScheduled:false,
  reconciliation:{action:'release-archive-reconcile',reason:'cos-archive-recovery'},error:'local-cos-finalization-interrupted'});
 (window as any).cosArchiveFixture={resumed:()=>resumed};
}

function Fixture(){
  const [target,setTarget]=useState<HTMLDivElement|null>(null),[docked,setDocked]=useState(true),[opened,setOpened]=useState(true),[bound,setBound]=useState(false),[canClose,setCanClose]=useState(false);
  const registerPanel=useCallback(()=>()=>{},[]);
  return <>
    <ReviewConfirmationHost/>
    <nav className="flex gap-3 p-2" aria-label="本地测试情景">
      <button onClick={()=>{document.documentElement.dataset.colorScheme='dark';}}>深色情景</button>
      <button onClick={()=>{document.documentElement.dataset.colorScheme='light';}}>浅色情景</button>
      <button onClick={()=>setDocked(v=>!v)}>切换容器</button>
      <button aria-pressed={bound} onClick={()=>setBound(v=>!v)}>切换工作区绑定</button>
      <button aria-pressed={canClose} onClick={()=>setCanClose(v=>!v)}>切换允许关闭</button>
      <button onClick={()=>{boardVersion++;notifyUpload();}}>更新状态板版本</button>
      <button onClick={()=>{principalId=principalId==='reviewer-test'?'another-reviewer':'reviewer-test';notifyUpload();}}>切换测试身份</button>
      <button onClick={()=>setOpened(true)}>重开面板</button>
    </nav>
    <WorkspaceSidebarContext.Provider value={{enabled:docked,target,mapRight:docked?window.innerWidth-panelWidth:window.innerWidth,registerPanel}}>
      {opened?<ReviewStatusBoardPanel {...props} activeWorkspaceSession={bound?{submissionContext:{submissionId:'submission-0'}} as ReviewPackageSession:null} onCloseActiveWorkspace={()=>canClose} onClose={()=>setOpened(false)}/>:null}
      <aside className="cm-workspace-sidebar" style={{width:panelWidth,top:50}}><div ref={setTarget} className="cm-workspace-panel-list"/></aside>
    </WorkspaceSidebarContext.Provider>
    <output id="fixture-calls" hidden/><output id="fixture-recovery" hidden>{JSON.stringify({prechecks:recoveryPrechecks,confirms:recoveryConfirms,states:submissions.map(row=>({id:row.submissionId,state:row.state,version:row.stateVersion}))})}</output>
  </>;
}
document.documentElement.dataset.panelLayout='cards';
createRoot(document.getElementById('root')!).render(<Fixture/>);
