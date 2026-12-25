import {webMessage} from '../../i18n/web';
import {diagnosticError,measuredFetch} from '../../feedback/network';
import {assertOnlineOperation,isOfflineMode} from '../../offline/mode';
import {reviewEndpoint,worldUsesSharedInterfaces} from '@/core/project/applicationRuntime';
import type {ReviewAuthSessionState} from '@/components/Review/auth';

export type DataSyncJob={jobId:string;sequence:number;trigger:'manual'|'daily';actor:{principalId:string;role:string};state:string;
 syncTarget?:'data'|'web';web?:{deploymentId?:string;commitSha?:string;state:string;verifiedAt?:string};project?:{configuration:{revision:number};gallerySha256:string};requestedAt:string;scheduledFor:string|null;executionStartedAt:string|null;snapshotCapturedAt:string|null;
 target:{releaseId:string;publicationVersion:number;indexRevision:number;worlds:Array<{worldId:string;worldVersion:number;bindingRevision:number}>}|null;
 attempts:number;nextAttemptAt:string|null;errorCategory:string|null;error:string|null;progress:Record<string,string|number>|null;
 completedAt:string|null;mirrorConfirmedAt:string|null;githubCommit:string|null};
export type DataSyncStatus={schemaVersion:'openriamap.data-snapshot-sync-status.v1';enabled:boolean;admissionPaused?:boolean;maintenanceState?:string;mode:string;stateVersion:number;
 scope:{projectId:string;authorityGroupId:string;owner:string;repository:string;branch:string};
 current:DataSyncJob|null;waiting:DataSyncJob[];recent:DataSyncJob[];
 dailyAdmissionDeferred?:{date:string;scheduledFor:string}|null;
 lastSuccess:{jobId:string;completedAt:string;snapshotCapturedAt:string;source:DataSyncJob['target'];githubCommit:string}|null;
 lastWebSuccess?:{completedAt:string;web:DataSyncJob['web']};webSyncEnabled?:boolean;currentProject?:{configuration:{revision:number};gallerySha256:string};currentCos:{releaseId:string;publicationVersion:number;indexRevision:number}|null;currentCosUnavailable?:boolean;lagging?:boolean};

export function canUseDataSync(session:ReviewAuthSessionState,worldId:string):boolean{
 if(isOfflineMode()||session.status!=='authenticated'||!session.principalId||!session.roles?.some(role=>role==='maintainer'))return false;
 try{return worldUsesSharedInterfaces(worldId)&&Boolean(reviewEndpoint('control',worldId));}catch{return false;}
}
const errors:Record<string,string>={
 'data-sync-admission-paused':webMessage('web.dataSnapshotSync.4b801a114e85'),
 'data-sync-not-enabled':webMessage('web.dataSnapshotSync.193d6cde9af3'),
 'data-sync-queue-capacity':webMessage('web.dataSnapshotSync.e8ef778acbf0'),
 'role-not-authorized':webMessage('web.dataSnapshotSync.db344e394c02'),
 'data-sync-task-not-found':webMessage('web.dataSnapshotSync.c166dc242f7e'),
};
export async function dataSyncCommand<T>(worldId:string,request:Record<string,unknown>,signal?:AbortSignal):Promise<T>{
 assertOnlineOperation('data-snapshot-sync');
 const endpoint=reviewEndpoint('control',worldId);
 const write=!['inspect','progress'].includes(String(request.action));
 const response=await measuredFetch('sync',()=>fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'content-type':'application/json'},body:JSON.stringify({operation:'data-snapshot-sync',request})}),write,signal);
 let value;try{value=await response.json();}catch{throw diagnosticError('sync',response,null,write,'parse');}
 if(!response.ok){if(!errors[value?.error]||value?.diagnosticId)throw diagnosticError('sync',response,value,write);const error=Object.assign(Error(errors[value?.error]??value?.error??`同步服务请求失败（HTTP ${response.status}）。`),{status:response.status});throw error;}
 return value as T;
}
export const dataSyncState=(state:string)=>({queued:webMessage('web.dataSnapshotSync.fe0aaa98b938'),capturing:webMessage('web.dataSnapshotSync.53adfe87b7f4'),running:webMessage('web.dataSnapshotSync.01679253dade'),'retry-wait':webMessage('web.dataSnapshotSync.8c29ec91c89f'),reconciling:webMessage('web.dataSnapshotSync.92046a01f3fa'),completed:webMessage('web.dataSnapshotSync.04062edb583b'),'completed-no-change':webMessage('web.dataSnapshotSync.e9321d71968b'),failed:webMessage('web.dataSnapshotSync.336e8460fd28')} as Record<string,string>)[state]??state;
