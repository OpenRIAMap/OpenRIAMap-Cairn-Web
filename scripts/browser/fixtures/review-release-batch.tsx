import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../../src/styles/index.css';
import {ReviewStatusBoardPanel} from '../../../src/components/Review/ReviewStatusBoardPanel';
import type {ReviewStatusBoardPanelProps} from '../../../src/components/Review/ReviewStatusBoardPanel';

const scenario=new URLSearchParams(location.search).get('scenario');
const progressScenario=scenario?.startsWith('progress-');
const actor={principalId:'reviewer-test',roles:['maintainer']};
const timestamp='2026-11-11T00:00:00Z';
const digest='a'.repeat(64);
const submissions=['a','b'].map(letter=>({
  submissionId:'submission-'+letter,packageName:'Release batch '+letter.toUpperCase()+'.zip',state:'pending',stateVersion:1,
  currentRevisionId:'revision-'+letter,revisions:[{revisionId:'revision-'+letter,createdAt:timestamp}],
}));
const board={schemaVersion:'cairn.review-status-board.v1',boardVersion:7,updatedAt:timestamp,entries:submissions.map(submission=>({
  submissionId:submission.submissionId,state:'approved',decisionRevisionId:submission.currentRevisionId,
  decisionAction:'approve',updatedAt:timestamp,updatedBy:actor,
}))};
let gate:{state:string;gateVersion:number;attemptId:string|null;owner?:{principalId:string}}={state:'idle',gateVersion:1,attemptId:null};
const result=document.createElement('output');
result.id='release-result';
document.body.append(result);
let calls=0;
const slow=scenario==='delayed'||scenario==='expiry';
const counts={writes:0,lookups:0,confirms:0};
Object.assign(window,{publicationCounts:counts});
const slowError=()=>Object.assign(new Error('503'),{code:'dispatcher-command-pending',status:503,diagnostic:{id:'14290496-881b-4145-b53d-b8a57f0b15b9'},deliveryId:'ae345640-37cf-47c0-b6af-0762a498d590'});

const props={
  auth:{getSession:async()=>({status:'authenticated',...actor})},
  submissionAdapter:{listSubmissions:async()=>submissions,getStatusBoard:async()=>board},
  releaseControl:{
    getReleaseProgress:async()=>({releaseId:'review-progress-fixture',state:scenario==='progress-running'?'running':'rebase-required',
      ...(scenario==='progress-reason'?{reason:'review-source-plan-changed'}:scenario==='progress-unknown'?{reason:'fixture-unrecognized-recheck'}:{}),
      formalVersion:null,archive:null,dataAlreadyCurrent:false,publicationComplete:false}),
    getReleaseGate:async()=>gate,
    lookupPublication:async(original:{operation:string;request:{requestId:string;correlationId:string}})=>{
      counts.lookups++;
      const ids={operation:original.operation,requestId:original.request.requestId};
      if(original.operation==='publish-confirm'){
        const queued={...gate,attemptId:'slow-attempt',gateVersion:943,state:'running',owner:actor,releaseId:'review-progress-fixture',precheckReportSha256:digest};
        return {...ids,gate:queued,state:'progress',release:{releaseId:queued.releaseId,state:'running'}};
      }
      if(slow){
        if(counts.lookups===1 && calls) return {...ids,state:'checking',gate};
        const complete={attemptId:'slow-attempt',gateVersion:938,state:'awaiting-confirmation',owner:actor,
          precheckReportSha256:digest,leaseExpiresAt:new Date(Date.now()+(scenario==='expiry'?2100:60000)).toISOString()};
        gate=complete;
        return {...ids,state:'report',result:{...ids,correlationId:original.request.correlationId,decision:'ready',
          gate:complete,report:{reportSha256:digest}}};
      }
      return {...ids,state:'continue',gate};
    },
    runReleasePrecheck:async(request:{selectedSubmissionIds:string[];replaceAttemptId?:string})=>{
      calls++;counts.writes++;
      if(slow){gate={attemptId:'slow-attempt',gateVersion:937,state:'prechecking',owner:actor};throw slowError();}
      if(progressScenario){
        gate={attemptId:'progress-attempt',gateVersion:gate.gateVersion+1,state:'awaiting-confirmation',owner:actor};
        return {gate,decision:'ready',report:{reportSha256:digest}};
      }
      if(request.selectedSubmissionIds.length===1){
        if(scenario!=='duplicate'&&request.replaceAttemptId!==gate.attemptId)throw Error('fixture-replacement-attempt-missing');
        gate={attemptId:'replacement',gateVersion:gate.gateVersion+1,state:'awaiting-confirmation',owner:actor};
        return {gate,decision:'ready',report:{reportSha256:digest}};
      }
      const blocked=scenario==='duplicate';
      const pending=!blocked&&calls===1;
      gate={attemptId:'batch-attempt',gateVersion:gate.gateVersion+1,state:blocked?'rebase-required':pending?'prechecking':'awaiting-confirmation',owner:actor,...{leaseExpiresAt:new Date(Date.now()+60000).toISOString()}};
      if(pending)return {gate,decision:'pending',report:{findings:[{code:'BATCH_CONFIGURATION_PENDING',severity:'info'}]}};
      const target={worldId:'zth',classCode:'BUD',featureId:'ZTEST'};
      const finding={
        code:blocked?'BATCH_DUPLICATE_UPSERT_ID':'BATCH_UPDATE_DELETE_CONFLICT',severity:blocked?'blocker':'warning',target,
        operations:submissions.map((submission,index)=>({...target,submissionId:submission.submissionId,revisionId:submission.currentRevisionId,
          packageName:submission.packageName,action:!blocked&&index?'delete':'update'})),
      };
      return {gate,decision:blocked?'blocked':'warning-confirmation-required',report:{reportSha256:digest,requiresWriteDeleteConfirmation:!blocked,findings:[finding]}};
    },
    confirmRelease:async(request:unknown)=>{
      counts.confirms++;result.textContent=JSON.stringify(request);
      if(slow)throw slowError();
      return {decision:'queued',gate:{state:'running',gateVersion:gate.gateVersion+1,attemptId:gate.attemptId},
        ...(progressScenario?{release:{releaseId:'review-progress-fixture'}}:{})};
    },
  },
  onDownloadRevision:()=>{},onLoadRevision:()=>{},onLocalPrecheck:()=>({decision:'ready'}),
  isRevisionCached:()=>true,onClose:()=>{},
} as unknown as ReviewStatusBoardPanelProps;
createRoot(document.getElementById('root')!).render(<ReviewStatusBoardPanel {...props}/>);
