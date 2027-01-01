import { createRiaReviewWorkflowAdapter, createRiaReviewWorkflowTransport } from '../../src/components/Review/riaReviewWorkflowAdapter';
import { createRiaReviewSubmissionAdapter } from '../../src/components/Review/riaReviewSubmissionAdapter';

const calls: Array<{ url: string; init?: RequestInit }> = [];
const transport = createRiaReviewWorkflowTransport(async (url, init) => {
  calls.push({ url: String(url), init });
  return new Response(JSON.stringify({ requestId: 'r-1', correlationId: 'c-1', state: 'submitted' }), { status: 200 });
});
const adapter = createRiaReviewWorkflowAdapter(transport);
await adapter.submitIntent?.({ requestId: 'r-1', correlationId: 'c-1', idempotencyKey: 'p:submit:c', intent: 'submit', packageId: 'p', occurredAt: '2026-07-19T00:00:00.000Z', actor: { principalId: 'future-ui', roles: [] } });
if (calls.length !== 1 || calls[0].url !== '/api/review-workflow' || !String(calls[0].init?.body).includes('"operation":"dispatch"')) throw new Error('same-origin workflow transport failed');
console.log('Review control binding test: PASS');

const submissionCalls: Array<{ url: string; init?: RequestInit }> = [];
const submissionAdapter = createRiaReviewSubmissionAdapter(async (url, init) => {
  submissionCalls.push({ url: String(url), init });
  const body = JSON.parse(String(init?.body));
  if (body.operation === 'detail') return new Response(JSON.stringify({ submissionId: body.submissionId, state: 'pending', stateVersion: 1, revisions: [] }), { status: 200 });
  if (body.operation === 'release-feed') return new Response(JSON.stringify({ items: [] }), { status: 200 });
  if (body.operation === 'release-gate') return new Response('null', { status: 200 });
  if (body.operation === 'archive-reconciliation-precheck') return new Response(JSON.stringify({
    decision: 'ready', plan: { reconciliationId: 'reconcile-aaaaaaaaaaaaaaaaaaaa', planSha256: 'a'.repeat(64), candidateCount: 1, candidates: [] }, blockers: [],
  }), { status: 200 });
  if (body.operation === 'archive-reconciliation-confirm') return new Response(JSON.stringify({ accepted: true, reconciliationId: body.reconciliationId, state: 'queued', jobId: 'job-001', candidateCount: 1 }), { status: 200 });
  if (body.operation === 'archive-reconciliation-progress') return new Response(JSON.stringify({ reconciliationId: body.reconciliationId, state: 'completed', candidateCount: 1 }), { status: 200 });
  if (body.operation === 'precheck') return new Response(JSON.stringify({
    requestId: body.request.requestId,
    correlationId: body.request.correlationId,
    submission: { submissionId: body.request.submissionId, state: 'pending', stateVersion: 2, revisions: [] },
    report: { decision: 'ready', findings: [], summary: { warnings: 0, blockers: 0 } },
  }), { status: 200 });
  return new Response(JSON.stringify({ requestId: body.request.requestId, correlationId: body.request.correlationId, submission: { submissionId: body.request.submissionId, state: 'approved', stateVersion: 2, revisions: [] } }), { status: 200 });
});
const actor = { principalId: 'future-ui', roles: [] };
await submissionAdapter.getSubmission('submission-1', actor);
await submissionAdapter.dispatchSubmission({ requestId: 'r-2', correlationId: 'c-2', idempotencyKey: 'submission-1:r2:approve:c-2', submissionId: 'submission-1', targetRevisionId: 'submission-1-r2', expectedStateVersion: 1, action: 'approve', occurredAt: '2026-07-27T00:00:00.000Z', actor });
await submissionAdapter.getReleaseFeed?.(actor, 20);
const precheck = await submissionAdapter.precheckSubmission?.({ requestId: 'r-3', correlationId: 'c-3', idempotencyKey: 'submission-1:r2:precheck:c-3', submissionId: 'submission-1', targetRevisionId: 'submission-1-r2', expectedStateVersion: 1, action: 'precheck', occurredAt: '2026-07-27T00:00:00.000Z', actor });
const idleGate = await submissionAdapter.getReleaseGate?.(actor);
const reconciliation = await submissionAdapter.runArchiveReconciliationPrecheck({ selectedSubmissionIds: ['submission-legacy-001'] }, actor);
const reconciliationQueued = reconciliation.plan ? await submissionAdapter.confirmArchiveReconciliation(reconciliation.plan, actor) : null;
const reconciliationProgress = await submissionAdapter.getArchiveReconciliationProgress('reconcile-aaaaaaaaaaaaaaaaaaaa', actor);
if (!precheck || precheck.decision !== 'ready' || precheck.stateVersion !== 2) throw new Error('package precheck normalization failed');
if (idleGate?.state !== 'idle' || idleGate.initialized !== false) throw new Error('null release gate normalization failed');
if (reconciliation.decision !== 'ready' || reconciliationQueued?.state !== 'queued' || reconciliationProgress.state !== 'completed') throw new Error('archive reconciliation control binding failed');
if (submissionCalls.length !== 8 || submissionCalls.some((call) => call.url !== '/api/review-control')) throw new Error('same-origin submission control transport failed');
if (!String(submissionCalls[1].init?.body).includes('"operation":"approve"')) throw new Error('submission action mapping failed');
if (!String(submissionCalls[2].init?.body).includes('"limit":10')) throw new Error('release feed limit must be clamped to Dispatcher range');
console.log('Review submission control binding test: PASS');

import assert from 'node:assert/strict';
import {queryPublication,sanitizePublication,savePublication,pendingPublication,loadPublication,forgetPublication,
  type OriginalPublication} from '../../src/components/Review/releaseLookup';
import {isReviewWrite} from '../../src/feedback/network';
import type {ReviewReleaseControlPort} from '../../src/components/Review/contracts';
{
  const actor={principalId:'me',roles:['maintainer']};
  const request={requestId:'first-001',idempotencyKey:'key-001',correlationId:'cid-1',action:'publish' as const,
    occurredAt:new Date().toISOString(),expectedStateVersion:0,actor,submissionId:'item',targetRevisionId:'revision'};
  const attempt:OriginalPublication={scope:'board-7',started:Date.now(),command:{operation:'publish-precheck',
    request,precheckProtocol:'pending-v2',selectedSubmissionIds:['item'],expectedBoardVersion:7}};
  const storage=new Map<string,string>();
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
    setItem:(k:string,v:string)=>storage.set(k,v),getItem:(k:string)=>storage.get(k)??null,removeItem:(k:string)=>storage.delete(k)}});
  const previous='cairnmap-review-precheck:me';
  const legacy={key:'item:revision:7',savedAt:attempt.started,request:{...attempt.command,extra:'secret'}};
  for(const invalid of [{...legacy,savedAt:0},{...legacy,request:{...legacy.request,operation:'publish-confirm'}},
    {...legacy,request:{...legacy.request,request:{...request,actor:{...actor,principalId:'other'}}}}]){
    storage.set(previous,JSON.stringify(invalid));
    assert.equal(loadPublication('me'),undefined);
  }
  storage.set(previous,JSON.stringify(legacy));
  assert.equal(loadPublication('other'),undefined);
  const old=loadPublication('me')!;
  assert.equal(old.scope,legacy.key);assert(!storage.has(previous));
  assert.equal(old.command.request.requestId,request.requestId);
  assert(!JSON.stringify([...storage]).includes('"extra"'));
  forgetPublication(old);assert.equal(storage.size,0);
  savePublication({...attempt,command:{...attempt.command,request:{...request,secret:'forbidden'} as typeof request}});
  assert(!JSON.stringify([...storage]).includes('forbidden'));
  assert.equal(loadPublication('other'),undefined);assert.equal(loadPublication('me')?.scope,'board-7');
  assert(!sanitizePublication(attempt,'me',attempt.started+86400001));
  assert(!pendingPublication(attempt,{status:409,code:'conflict'}));
  const deliveryId='cd0c3aa6-81d2-4d45-91b3-e582bb0a53b8';
  const pending=pendingPublication(attempt,{status:503,code:'dispatcher-command-pending',deliveryId})!;
  assert.equal(pending.deliveryId,deliveryId);
  assert.equal(isReviewWrite('release-lookup'),false);
  const signal=new AbortController().signal;
  const records:unknown[]=[];
  const svc=createRiaReviewSubmissionAdapter(async(_url,init)=>{
    records.push(JSON.parse(String(init?.body)));
    return Response.json({state:'unknown',operation:attempt.command.operation,requestId:request.requestId});
  });
  assert.equal((await queryPublication(svc,actor,pending,signal)).state,'unknown');
  assert.deepEqual(records,[{operation:'release-lookup',deliveryId,original:attempt.command}]);
  const older={getReleaseGate:async()=>({attemptId:null,gateVersion:4,state:'idle'})} as ReviewReleaseControlPort;
  assert.equal((await queryPublication(older,actor,pending,signal)).state,'unknown');
  for(const patch of [{requestId:'another'},{state:'report'},{state:'progress'}]){
    const invalid={...older,lookupPublication:async()=>({operation:attempt.command.operation,requestId:request.requestId,state:'unknown',...patch})} as ReviewReleaseControlPort;
    assert.equal((await queryPublication(invalid,actor,pending,signal)).state,'conflict');
  }
  forgetPublication(pending);assert.equal(loadPublication('me'),undefined);
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get(){throw Error('unavailable');}});
  assert(savePublication(attempt));assert.equal(loadPublication('me'),undefined);
  Reflect.deleteProperty(globalThis,'sessionStorage');
}
