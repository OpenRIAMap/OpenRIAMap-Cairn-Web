import {text,webMessage} from '../../i18n/web';
import {readJsonResponse,measuredFetch} from '../../feedback/network';
import {assertOnlineOperation,isOfflineMode} from '../../offline/mode';
import {reviewEndpoint,worldUsesSharedInterfaces} from '@/core/project/applicationRuntime';
import type {ReviewAuthSessionState} from '@/components/Review/auth';

export type DataSyncJob={jobId:string;sequence:number;trigger:'manual'|'daily';actor:{principalId:string;role:string};state:string;
 recovery?:'retry'|'continuation'|'checking'|'attention';
 retryBlocked?:string;takeoverBy?:string;
 syncTarget?:'data'|'web';web?:{deploymentId?:string;commitSha?:string;state:string;verifiedAt?:string};project?:{configuration:{revision:number};gallerySha256:string};requestedAt:string;scheduledFor:string|null;executionStartedAt:string|null;snapshotCapturedAt:string|null;
 target:{releaseId:string;publicationVersion:number;indexRevision:number;worlds:Array<{worldId:string;worldVersion:number;bindingRevision:number}>}|null;
 attempts:number;nextAttemptAt:string|null;errorCategory:string|null;error:string|null;progress:Record<string,string|number>|null;
 completedAt:string|null;mirrorConfirmedAt:string|null;githubCommit:string|null};
export type SyncAdmission={
 requestId:string;action:'enqueue'|'enqueue-web'|'retry'|'takeover';order:number;acceptedAt:number;
 state:'pending'|'confirmed'|'rejected';sequence?:number;jobId?:string;
};
export function admittedSequence(result:unknown){
 const job=(result as {job?:DataSyncJob}|null)?.job;
 if(!job||!/^data-sync-[a-f0-9]{32}$/.test(job.jobId)||!Number.isSafeInteger(job.sequence)||job.sequence<1)
  throw Error(text('sync.unconfirmed'));
 return job.sequence;
}
export function admissionState(record:SyncAdmission,status:Pick<DataSyncStatus,'current'|'waiting'|'recent'>){
 if(record.state==='rejected')return 'rejected';
 if(record.state!=='confirmed'||!record.jobId||!/^data-sync-[a-f0-9]{32}$/.test(record.jobId))return 'pending';
 if(record.action==='takeover')return 'accepted';
 if(!Number.isSafeInteger(record.sequence)||(record.sequence??0)<1)return 'pending';
 const job=[status.current,...status.waiting,...status.recent].find(j=>j?.jobId===record.jobId&&j?.sequence===record.sequence);
 if(job?.state==='failed')return 'failed';
 return job?.state==='completed'||job?.state==='completed-no-change'?'complete':'queued';
}
export type DataSyncStatus={admissions?:SyncAdmission[];schemaVersion:'openriamap.data-snapshot-sync-status.v1';enabled:boolean;admissionPaused?:boolean;maintenanceState?:string;mode:string;stateVersion:number;
 scope:{projectId:string;authorityGroupId:string;owner:string;repository:string;branch:string};
 takeover?:{jobId:string;operator:string;webTarget:string|null};
 current:DataSyncJob|null;waiting:DataSyncJob[];recent:DataSyncJob[];
 dailyAdmissionDeferred?:{date:string;through?:string;scheduledFor:string}|null;
 lastSuccess:{jobId:string;completedAt:string;snapshotCapturedAt:string;source:DataSyncJob['target'];githubCommit:string}|null;
 lastWebSuccess?:{completedAt:string;web:DataSyncJob['web']};webSyncEnabled?:boolean;currentProject?:{configuration:{revision:number};gallerySha256:string};currentCos:{releaseId:string;publicationVersion:number;indexRevision:number}|null;currentCosUnavailable?:boolean;lagging?:boolean};

export function canUseDataSync(session:ReviewAuthSessionState,worldId:string):boolean{
 if(isOfflineMode()||session.status!=='authenticated'||!session.principalId||!session.roles?.some(role=>role==='maintainer'))return false;
 try{return worldUsesSharedInterfaces(worldId)&&Boolean(reviewEndpoint('control',worldId));}catch{return false;}
}
export async function dataSyncCommand<T>(worldId:string,request:Record<string,unknown>,signal?:AbortSignal):Promise<T>{
 assertOnlineOperation('data-snapshot-sync');
 const endpoint=reviewEndpoint('control',worldId);
 const write=!['inspect','progress'].includes(String(request.action));
 const response=await measuredFetch('sync',()=>fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'content-type':'application/json'},body:JSON.stringify({operation:'data-snapshot-sync',request})}),write,signal);
 return await readJsonResponse(response,'sync',write) as T;
}
export const dataSyncState=(state:string)=>({queued:webMessage('web.dataSnapshotSync.fe0aaa98b938'),capturing:webMessage('web.dataSnapshotSync.53adfe87b7f4'),running:webMessage('web.dataSnapshotSync.01679253dade'),'retry-wait':webMessage('web.dataSnapshotSync.8c29ec91c89f'),reconciling:webMessage('web.dataSnapshotSync.92046a01f3fa'),completed:webMessage('web.dataSnapshotSync.04062edb583b'),'completed-no-change':webMessage('web.dataSnapshotSync.e9321d71968b'),failed:webMessage('web.dataSnapshotSync.336e8460fd28')} as Record<string,string>)[state]??state;

// Older dispatchers do not supply recovery. Only use known public states,
// never interpret a server error string as an instruction to repeat a write.
export function syncRecovery(job:Pick<DataSyncJob,'state'|'recovery'|'retryBlocked'|'errorCategory'>){
 if(job.state==='completed'||job.state==='completed-no-change')return;
 if(job.state==='failed'||job.retryBlocked||job.errorCategory==='web-authorization'||job.recovery==='attention')return 'attention';
 if(job.state==='reconciling'||job.errorCategory==='ref-uncertain')return 'checking';
 if(job.state!=='retry-wait')return;
 if(job.recovery==='retry'||job.recovery==='continuation')return job.recovery;
 return ['continuation','maintenance','web-deployment'].includes(job.errorCategory??'')?'continuation':'retry';
}
