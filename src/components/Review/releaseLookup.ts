import type {PublicationCommand, PublicationLookup, ReviewAuthorizationContext, ReviewReleaseControlPort} from './contracts';
import {reviewReportProtocolValid} from './reviewReportFindings';

export type OriginalPublication = {
  command:PublicationCommand;
  scope:string;
  started:number;
  deliveryId?:string;
  diagnosticId?:string;
};
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const opaque=(x:unknown):x is string=>typeof x==='string'&&/^[a-z0-9][a-z0-9._:-]{0,191}$/i.test(x);
const digest=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sessionKey=(principal:string)=>'cairnmap-review-original:staging:v1:'+principal;
const ttl=24*60*60*1000;

// Explicitly pick the application identifiers. Never serialize an adapter,
// credentials, a report, a package, a signed URL, or a thrown Error.
export function sanitizePublication(record:OriginalPublication,principal:string,now=Date.now()):OriginalPublication | undefined {
  const cmd=record?.command;
  const q=cmd?.request;
  if (!q || !opaque(principal) || principal==='anonymous' || q.actor?.principalId!==principal ||
      !Array.isArray(q.actor.roles) || !q.actor.roles.every(opaque) || !Number.isSafeInteger(record.started) ||
      record.started>now || now-record.started>ttl ||
      typeof record.scope!=='string'|| record.scope.length>128*1024 ||
      ![q.requestId,q.correlationId,q.idempotencyKey,q.submissionId,q.targetRevisionId].every(opaque) ||
      !Number.isSafeInteger(q.expectedStateVersion) || q.expectedStateVersion<0 || q.action!=='publish' ||
      !Number.isFinite(Date.parse(q.occurredAt)) || record.deliveryId!==undefined && !uuid(record.deliveryId))return;
  const {requestId,correlationId,idempotencyKey,submissionId,targetRevisionId,expectedStateVersion,occurredAt,action}=q;
  const request={requestId,correlationId,idempotencyKey,submissionId,targetRevisionId,expectedStateVersion,action,occurredAt,
    actor:{principalId:principal,roles:[...q.actor.roles]}};
  const {scope,started,deliveryId,diagnosticId}=record;
  const common={scope,started,deliveryId,diagnosticId:uuid(diagnosticId)?diagnosticId:undefined};
  if(cmd.operation==='publish-precheck'){
    const {operation,selectedSubmissionIds,expectedBoardVersion,replaceAttemptId,precheckProtocol}=cmd;
    if (!Array.isArray(selectedSubmissionIds) || !selectedSubmissionIds.every(opaque) ||
        !selectedSubmissionIds.includes(submissionId) || new Set(selectedSubmissionIds).size!==selectedSubmissionIds.length ||
        !Number.isSafeInteger(expectedBoardVersion) || expectedBoardVersion<0 ||
        (replaceAttemptId!==undefined&&!opaque(replaceAttemptId)) || precheckProtocol!=='pending-v2')return;
    return {...common,command:{operation,request,selectedSubmissionIds:[...selectedSubmissionIds],expectedBoardVersion,replaceAttemptId,precheckProtocol}};
  }
  if(cmd.operation==='publish-confirm'){
    const {operation,attemptId,expectedGateVersion,precheckReportSha256,acceptedWriteDeleteReportSha256}=cmd;
    if (!opaque(attemptId)||!Number.isSafeInteger(expectedGateVersion)||expectedGateVersion<1||!digest(precheckReportSha256)||
        acceptedWriteDeleteReportSha256!==undefined&&acceptedWriteDeleteReportSha256!==precheckReportSha256)return;
    return {...common,command:{operation,request,attemptId,expectedGateVersion,precheckReportSha256,acceptedWriteDeleteReportSha256}};
  }
}
export function loadPublication(principal:string):OriginalPublication|undefined{
  if(principal==='anonymous')return;
  try {
    const current=sessionStorage.getItem(sessionKey(principal));
    if(current!==null)return sanitizePublication(JSON.parse(current),principal);
    // Previous clients saved only a precheck. Never turn a stored action
    // into a write. Preserve the exact old scope, including any missing
    // revision information, so it cannot grant current publishing rights.
    const key='cairnmap-review-precheck:'+principal;
    const legacy=JSON.parse(sessionStorage.getItem(key)??'null');
    if(!legacy?.key||!legacy.request||legacy.request.operation&&legacy.request.operation!=='publish-precheck')return;
    const record=sanitizePublication({scope:legacy.key,started:legacy.savedAt,
      command:{...legacy.request,operation:'publish-precheck'}},principal);
    if(!record)return;
    try {
      sessionStorage.setItem(sessionKey(principal),JSON.stringify(record));
      sessionStorage.removeItem(key);
    } catch {/* The original may be read in this panel even when storage is full. */}
    return record;
  }
  catch {return;}
}
export function savePublication(record:OriginalPublication) {
  const principal=record.command.request.actor.principalId;
  const safe=sanitizePublication(record,principal);
  if(safe)try {sessionStorage.setItem(sessionKey(principal),JSON.stringify(safe));}catch{/* Keep the in-memory handle. */}
  return safe??record;
}
export function forgetPublication(record:OriginalPublication) {
  const principal=record.command.request.actor.principalId;
  try {
    const id=record.command.request.requestId;
    const current=JSON.parse(sessionStorage.getItem(sessionKey(principal))??'null');
    if(current?.command?.request?.requestId===id)sessionStorage.removeItem(sessionKey(principal));
    const previous='cairnmap-review-precheck:'+principal;
    const legacy=JSON.parse(sessionStorage.getItem(previous)??'null');
    if(legacy?.request?.request?.requestId===id)sessionStorage.removeItem(previous);
  } catch {/* Storage is optional. */}
}
export function pendingPublication(record:OriginalPublication,error:unknown) {
  const issue=error as {status?:number;code?:string;deliveryId?:string;uncertain?:boolean;diagnostic?:{id?:string}};
  if ([401,403,409,423,429].includes(issue?.status??0))return;
  if (issue?.code==='dispatcher-command-pending' || issue?.code==='review-control-invalid-response' ||
      issue?.uncertain || (issue?.status??0)>=500 && !issue?.code?.startsWith('dispatcher-storage-') ||
      !issue?.code && !issue?.status || issue?.code?.startsWith('network-')) {
    return savePublication({...record,deliveryId:uuid(issue?.deliveryId)?issue.deliveryId:undefined,diagnosticId:issue?.diagnostic?.id});
  }
}

export async function queryPublication(port:ReviewReleaseControlPort,actor:ReviewAuthorizationContext,record:OriginalPublication,signal:AbortSignal):Promise<PublicationLookup>{
  const command=record.command;
  if(command.request.actor.principalId!==actor.principalId)return {state:'conflict'};
  if(port.lookupPublication)try {
    const reply=await port.lookupPublication(command,record.deliveryId,signal);
    if (reply?.state==='conflict')return {state:'conflict'};
    if(reply?.operation!==command.operation || reply.requestId!==command.request.requestId)return {state:'conflict'};
    const gate=reply.result?.gate??reply.gate;
    if(gate && (gate.owner?.principalId!==actor.principalId || !gate.attemptId || !Number.isSafeInteger(gate.gateVersion)))return {state:'conflict'};
    if(reply.state==='report'){
      const r=reply.result;
      if(!r || command.operation!=='publish-precheck'||r.requestId!==command.request.requestId ||
          r.correlationId!==command.request.correlationId || !['ready','warning-confirmation-required'].includes(r.decision??'') ||
          gate?.state!=='awaiting-confirmation'||!(Date.parse(gate.leaseExpiresAt??'')>Date.now()) ||
          !digest(r.report?.reportSha256) || gate.precheckReportSha256!==r.report?.reportSha256 ||
          !reviewReportProtocolValid(r))return {state:'conflict'};
    } else if(reply.state==='queueing'||reply.state==='progress'){
      if (command.operation!=='publish-confirm' || !gate || gate.attemptId!==command.attemptId ||
          gate.gateVersion<=command.expectedGateVersion || gate.precheckReportSha256!==command.precheckReportSha256 ||
          reply.state==='progress' && (!gate.releaseId||reply.release?.releaseId!==gate.releaseId))return {state:'conflict'};
    } else if (reply.state==='continue'||reply.state==='checking'){
      if(command.operation!=='publish-precheck'||gate?.state!=='prechecking')return {state:'conflict'};
    } else if (!['failed','unknown','stale'].includes(reply.state))return {state:'conflict'};
    return reply;
  } catch(error) {
    const e=error as {status?:number;code?:string};
    if(signal.aborted || !(e?.status===500&&e.code==='dispatcher-failed') &&
       (![400,404].includes(e?.status??0) || !['invalid-review-control-operation','invalid-dispatcher-operation',
      'invalid-operation','invalid-review-operation','invalid-review-control-request','invalid-review-intent','invalid-request'].includes(e?.code??'')))throw error;
  }
  // Older Dispatcher: Gate is informational only. Never authorize an old
  // report or manufacture an acknowledgement from a stale UI selection.
  if(signal.aborted)return {state:'unknown'};
  const gate=await port.getReleaseGate(actor);
  if(command.operation==='publish-confirm' && gate.owner?.principalId===actor.principalId && gate.attemptId===command.attemptId &&
      gate.precheckReportSha256===command.precheckReportSha256 && gate.gateVersion>command.expectedGateVersion &&
      ['queueing','running','archiving','mirroring','completed'].includes(gate.state)){
    if(gate.releaseId)return {state:'progress',gate,release:{releaseId:gate.releaseId,state:gate.state}};
    if(gate.state==='queueing')return {state:'queueing',gate};
  }
  return {state:'unknown'};
}

export const queryDelays=[0,1000,2000,4000,8000,10000,...Array<number>(12).fill(15000)];
export const queryWindowMs=210_000;
