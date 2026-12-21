import {assertOnlineOperation,isOfflineMode} from '../../offline/mode';
import {reviewEndpoint,worldUsesSharedInterfaces} from '@/core/project/applicationRuntime';
import type {ReviewAuthSessionState} from '@/components/Review/auth';

export type DataSyncJob={jobId:string;sequence:number;trigger:'manual'|'daily';actor:{principalId:string;role:string};state:string;
 syncTarget?:'data'|'web';web?:{deploymentId?:string;commitSha?:string;state:string;verifiedAt?:string};project?:{configuration:{revision:number};gallerySha256:string};requestedAt:string;scheduledFor:string|null;executionStartedAt:string|null;snapshotCapturedAt:string|null;
 target:{releaseId:string;publicationVersion:number;indexRevision:number;worlds:Array<{worldId:string;worldVersion:number;bindingRevision:number}>}|null;
 attempts:number;nextAttemptAt:string|null;errorCategory:string|null;error:string|null;progress:Record<string,string|number>|null;
 completedAt:string|null;mirrorConfirmedAt:string|null;githubCommit:string|null};
export type DataSyncStatus={schemaVersion:'openriamap.data-snapshot-sync-status.v1';enabled:boolean;admissionPaused?:boolean;mode:string;stateVersion:number;
 scope:{projectId:string;authorityGroupId:string;owner:string;repository:string;branch:string};
 current:DataSyncJob|null;waiting:DataSyncJob[];recent:DataSyncJob[];
 dailyAdmissionDeferred?:{date:string;scheduledFor:string}|null;
 lastSuccess:{jobId:string;completedAt:string;snapshotCapturedAt:string;source:DataSyncJob['target'];githubCommit:string}|null;
 lastWebSuccess?:{completedAt:string;web:DataSyncJob['web']};webSyncEnabled?:boolean;currentProject?:{configuration:{revision:number};gallerySha256:string};currentCos:{releaseId:string;publicationVersion:number;indexRevision:number}|null;currentCosUnavailable?:boolean;lagging?:boolean};

export function canUseDataSync(session:ReviewAuthSessionState,worldId:string):boolean{
 if(isOfflineMode()||session.status!=='authenticated'||!session.principalId||!session.roles?.some(role=>['reviewer','maintainer','admin'].includes(role)))return false;
 try{return worldUsesSharedInterfaces(worldId)&&Boolean(reviewEndpoint('control',worldId));}catch{return false;}
}
const errors:Record<string,string>={
 'data-sync-admission-paused':'同步新请求暂已暂停，已受理任务仍会继续。',
 'data-sync-not-enabled':'服务端仍使用旧镜像模式，排空旧任务并切换后才可请求同步。',
 'data-sync-queue-capacity':'同步队列已满，请稍后查看。已受理任务会继续处理。',
 'role-not-authorized':'当前会话没有同步权限，请重新确认登录状态。',
 'data-sync-task-not-found':'未找到这次同步，请刷新任务列表。',
};
export async function dataSyncCommand<T>(worldId:string,request:Record<string,unknown>,signal?:AbortSignal):Promise<T>{
 assertOnlineOperation('data-snapshot-sync');
 const endpoint=reviewEndpoint('control',worldId);
 const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'content-type':'application/json'},body:JSON.stringify({operation:'data-snapshot-sync',request})});
 let value;try{value=await response.json();}catch{throw Error('同步服务返回了无法解析的内容。');}
 if(!response.ok){const error=Object.assign(Error(errors[value?.error]??value?.error??`同步服务请求失败（HTTP ${response.status}）。`),{status:response.status});throw error;}
 return value as T;
}
export const dataSyncState=(state:string)=>({queued:'排队等待',capturing:'捕获快照',running:'正在同步','retry-wait':'等待续跑',reconciling:'核实 Git 提交结果',completed:'已同步','completed-no-change':'已确认无变化',failed:'同步失败'} as Record<string,string>)[state]??state;
