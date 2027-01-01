import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../../src/styles/index.css';
import {isOfflineMode} from '../../../src/offline/mode';
import {getFormalConfiguration,loadFormalConfiguration} from '../../../src/configRuntime/formalConfiguration';
import {getApplicationDefinition,applyApplicationSettings} from '../../../src/core/project/applicationRuntime';
import {migrateApplicationResources} from '../../../src/core/project/applicationResources';
import {SettingsPanel} from '../../../src/components/Settings/SettingsPanel';
if(!isOfflineMode())await loadFormalConfiguration();
const scenario=new URLSearchParams(location.search).get('scenario')??'reviewer';
if(scenario==='unbound'){
 const app=migrateApplicationResources(getApplicationDefinition());
 if(app.sources.kind==='world-groups'){app.sources.groups.push({...structuredClone(app.sources.groups[0]),id:'unbound'});const last=app.sources.groups.at(-1)!;last.sources.storageKey+=':unbound';last.sources.linkModes.storageKey+=':unbound';last.sources.linkModes.legacyStorageKeys=[];app.sources.bindings.zth='unbound';applyApplicationSettings(app);}
}
const {useRuleDataStore}=await import('../../../src/store/ruleDataStore');
useRuleDataStore.setState({dataSource:{...useRuleDataStore.getState().dataSource,worldId:'zth'}});
let login=scenario==='anonymous'?null:scenario==='takeover'?'fixture-maintainer':'fixture-reviewer',role=['refresh','recovery','maintainer','takeover','config-lost','lost','disabled','unbound','lock','lock-later','lock-timeout','pending','other-device','bad-reply','reject','retry-reject','lock-ordered'].includes(scenario)?'maintainer':scenario==='contributor'?'contributor':scenario==='admin'?'admin':'reviewer';
const calls:Array<Record<string,any>>=[];let requests=0,lost=false;
const job=(sequence:number)=>({jobId:'data-sync-'+String(sequence).padStart(32,'a'),sequence,trigger:sequence===1?'daily':'manual',actor:{principalId:'fixture-reviewer',role:'reviewer'},state:'queued',requestedAt:'2026-12-08T21:00:00Z',scheduledFor:null,executionStartedAt:null,snapshotCapturedAt:null,target:null,attempts:0,nextAttemptAt:null,errorCategory:null,error:null,progress:null,completedAt:null,mirrorConfirmedAt:null,githubCommit:null});
const received=new Map<string,ReturnType<typeof job>>();
let acceptance:Record<string,unknown>|undefined;
const waiting={...job(1),trigger:'manual',state:'retry-wait',errorCategory:'web-authorization'};
const scenarioState=new URLSearchParams(location.search).get('phase')??'checking';
let settled=false,unanswered:string|undefined;
const status=()=>({schemaVersion:'openriamap.data-snapshot-sync-status.v1',enabled:scenario!=='disabled',mode:'scheduled-snapshot-v1',stateVersion:requests,
 ...((scenario==='pending'&&unanswered||scenario==='other-device')?{admissions:[
  {action:'enqueue',requestId:unanswered??'manual-cross-device',acceptedAt:1,order:1,
    ...(settled?{state:'confirmed',sequence:2,jobId:job(2).jobId}:{state:'pending'})}]}:{}),
 webSyncEnabled:true,currentProject:{configuration:{revision:179},gallerySha256:'b'.repeat(64)},
 scope:{owner:'local-only',repository:'fake-data',branch:'main',projectId:'openriamap-ria',authorityGroupId:'openriamap-ria-formal'},current:scenario==='recovery'?{...job(1),state:scenarioState==='attention'?'failed':scenarioState==='checking'?'reconciling':'retry-wait',recovery:scenarioState}:scenario==='takeover'&&!acceptance?waiting:job(1),
 takeover:scenario==='takeover'&&!acceptance?{jobId:waiting.jobId,operator:login,webTarget:'local-only/fake-web@main'}:undefined,
 waiting:[...received.values(),...(settled?[job(2)]:[])],recent:scenario==='takeover'?[{...job(12),state:'failed',retryBlocked:'data-sync-target-superseded'}]:scenario==='retry-reject'?[{...job(13),state:'failed'}]:[],lastSuccess:null,currentCos:{releaseId:'review-latest',publicationVersion:49,indexRevision:12},lagging:true});
const response=(v:unknown)=>new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}}),original=window.fetch.bind(window);
let lock={version:1,state:'open',reason:'',lastRequestId:'',pending:[],remainingMs:0};
window.fetch=async(input,init)=>{
 const url=String(input);
 if(url.startsWith('/api/configuration?purpose=business'))return new Response(JSON.stringify(getFormalConfiguration()!.identity),{headers:{'content-type':'application/json','x-cairn-configuration-authority':'scf'}});
 if(url.includes('review-control')&&init?.body){const body=JSON.parse(String(init.body));if(body.operation==='maintenance'){
    const r=body.request;
    if(scenario==='lock-ordered')return response({...lock,state:'draining',pending:[
      {id:'a'.repeat(64),stage:'ordered-mirror',reference:'old-pending-manual',since:Date.now()-7200000}]});
    if(scenario==='lock-timeout'&&r.action==='set'){
      unanswered=r.requestId;
      return new Response('{"error":"dispatcher-command-pending"}',{status:503});
    }
    if(scenario==='lock-timeout'&&unanswered&&r.action==='inspect'&&r.requestId!==unanswered)throw Error('lost original lock id');
    if(r.action==='set'){
      lock={...lock,version:lock.version+1,state:r.closed?'locked':'open',reason:r.reason,lastRequestId:r.requestId};
      if(lock.version===2)throw Error('isolated lost switch response');
    }
    if(scenario==='lock-later' && r.action==='inspect' && lock.version===2){
      if(r.requestId!==lock.lastRequestId)throw Error('missing original request ID');
      lock={...lock,lastRequestId:'later-change',version:3};
      return response({...lock,confirmedVersion:2});
    }
    return response(lock);
  }
  if(body.operation!=='data-snapshot-sync')throw Error('Unexpected operation');calls.push(body);requests++;
  if(scenario==='refresh' && body.request.action==='inspect' && requests===2){
    const team=scenarioState==='35';
    const code=team?500:Number(scenarioState)||502;
    return Response.json({error:'dispatcher-failed',diagnosticId:team?
      'b649815b-0a97-4c53-ae6d-7910a57265af':'c73c44c5-c300-4733-a0d0-c67c3d5cc968',
      network:{providerStage:team?'github-team':undefined,providerCategory:'timeout',providerCode:'UND_ERR_CONNECT_TIMEOUT'}},
      {status:code});
  }
  if(body.request.action==='inspect'&&unanswered&&body.request.requestId!==unanswered)throw Error('wrong polling identity');
  if(body.request.action==='enqueue'&&['pending','bad-reply'].includes(scenario)){
    unanswered=body.request.requestId;
    if(scenario==='bad-reply')return new Response('{}',{status:202});
    return new Response('{"error":"data-sync-admission-pending"}',{status:503});
  }
  if(scenario==='reject'&&body.request.action==='enqueue'||scenario==='retry-reject'&&body.request.action==='retry')
    return new Response('{"error":"data-sync-retry-unavailable"}',{status:409});
  if(body.request.action==='takeover'){
   if(!acceptance){
     acceptance=body.request;
     throw Error('isolated lost takeover response');
   }
   if(JSON.stringify(body.request)!==JSON.stringify(acceptance))throw Error('changed replay');
   return response({receipt:acceptance});
  }
  if(body.request.action==='enqueue'||body.request.action==='enqueue-web'){
   const id=body.request.requestId;if(!received.has(id))received.set(id,job(received.size+2));
   if(['lost','config-lost'].includes(scenario)&&!lost){lost=true;throw Error('isolated lost enqueue response');}
   return response({job:received.get(id)});
  }return response(status());
 }
 if(url.includes('_release-set.json'))return response({schemaVersion:'openriamap.current-release-set.v2',releaseId:'review-empty',formalVersion:49,worlds:[],publishedAt:'2026-12-08T00:00:00Z'});
 if(/^https?:/.test(url)&&!url.startsWith(location.origin))throw Error('No production network in fixture: '+url);
 return original(input,init);
};
const auth={getSession:async()=>login?{status:'authenticated' as const,principalId:login,roles:[role]}:{status:'anonymous' as const},beginLogin:async()=>{},logout:async()=>{login=null;}};
(window as any).dataSyncFixture={settle:()=>{settled=true;},calls,accepted:()=>received.size,session:(next:string)=>{role=next;if(next==='anonymous')login=null;window.dispatchEvent(new Event('ria:review-auth-changed'));}};
createRoot(document.getElementById('root')!).render(<SettingsPanel onClose={()=>{}} reviewAuth={auth}/>);
