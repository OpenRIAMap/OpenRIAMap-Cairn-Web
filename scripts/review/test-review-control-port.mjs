import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { forwardReviewControl, normalizeReviewControlRequest } from '../../api/review-control.mjs';
import { verifySession } from '../../api/review-relay-transfer.mjs';

const secret = 'session-test-secret';
const payload = Buffer.from(JSON.stringify({ login: 'alice', expiresAt: Date.now() + 60_000 })).toString('base64url');
const cookie = `${payload}.${crypto.createHmac('sha256', secret).update(payload).digest('base64url')}`;
const session = verifySession(cookie, secret);
const request = { requestId: 'r1', correlationId: 'c1', idempotencyKey: 'submission-1:r2:approve:c1', submissionId: 'submission-1', targetRevisionId: 'submission-1-r2', expectedStateVersion: 3 };

const normalized = normalizeReviewControlRequest({ operation: 'approve', request, actor: { principalId: 'attacker' } }, { principalId: session.login });
const sync=normalizeReviewControlRequest({operation:'data-snapshot-sync',request:{action:'enqueue',requestId:'manual-test'},actor:{principalId:'system',role:'admin'}},{principalId:session.login});
assert.deepEqual(sync,{operation:'data-snapshot-sync',actor:{principalId:'alice'},request:{action:'enqueue',requestId:'manual-test'}});
const takeover={action:'takeover',jobId:'data-sync-'+'a'.repeat(32),requestId:'takeover-1',expectedVersion:5,expectedOperator:'alice',confirmed:true};
assert.deepEqual(normalizeReviewControlRequest({operation:'data-snapshot-sync',request:takeover,actor:{principalId:'other'}},{principalId:'alice'}),
 {operation:'data-snapshot-sync',actor:{principalId:'alice'},request:takeover});
for(const patch of [{confirmed:false},{expectedVersion:-1},{expectedVersion:'5'},{expectedOperator:'bob'},{jobId:'*'},{requestId:['abc']},{action:'enqueue-web'},{actor:'alice'}]){
 assert.throws(()=>normalizeReviewControlRequest({operation:'data-snapshot-sync',request:{...takeover,...patch}},{principalId:'alice'}),/invalid-data-sync-request/);
}
for(const request of [{action:'activate'},{action:'inspect',actor:'system'},{action:'enqueue',requestId:'good-id',repository:'other'},{action:'progress',jobId:'../../other'},{action:'enqueue',requestId:'bad path'}])
 assert.throws(()=>normalizeReviewControlRequest({operation:'data-snapshot-sync',request},{principalId:'alice'}),/invalid-data-sync-request/);
for(const request of [{action:'inspect',requestId:'manual-lost'},{action:'retry',jobId:takeover.jobId,requestId:'retry-0001'}]){
 const normalized=normalizeReviewControlRequest({operation:'data-snapshot-sync',request,actor:{principalId:'other'}},{principalId:'alice'});
 assert.deepEqual(normalized,{operation:'data-snapshot-sync',actor:{principalId:'alice'},request});
 for(const patch of [{requestId:'../invalid'},{principalId:'victim'},{role:'maintainer'},{result:{}}])
   assert.throws(()=>normalizeReviewControlRequest({operation:'data-snapshot-sync',request:{...request,...patch}},{principalId:'alice'}),/invalid-data-sync-request/);
}
const originHint={submissionId:'submission-1',releaseId:'review-origin-one'};
assert.deepEqual(normalizeReviewControlRequest({operation:'failed-recovery-precheck',selectedSubmissionIds:['submission-1'],originReleaseHints:[originHint]}, {principalId:'alice'}).originReleaseHints,[originHint]);
for(const hints of [[originHint,originHint],[{...originHint,submissionId:'outside'}],[{...originHint,releaseId:'../../escape'}]])
  assert.throws(()=>normalizeReviewControlRequest({operation:'failed-recovery-precheck',selectedSubmissionIds:['submission-1'],originReleaseHints:hints},{principalId:'alice'}),/hints-invalid/);
assert.equal(normalized.actor.principalId, 'alice');
assert.equal(normalized.request.targetRevisionId, 'submission-1-r2');
assert.throws(() => normalizeReviewControlRequest({ operation: 'approve', request: { ...request, expectedStateVersion: -1 } }, { principalId: 'alice' }), /invalid-review-control-request/);
assert.throws(() => normalizeReviewControlRequest({ operation: 'unknown' }, { principalId: 'alice' }), /invalid-review-control-operation/);
const uploadRequest = {
  requestId: 'upload-r1', correlationId: 'upload-c1', idempotencyKey: 'submission-2:submission-2-r1:upload:upload-c1',
  submissionId: 'submission-2', revisionId: 'submission-2-r1', expectedStateVersion: 0,
  byteLength: 22, sha256: 'a'.repeat(64), contentMd5: 'dGVzdC1tZDU=', packageName: 'RelayPackage.zip',
};
const upload = normalizeReviewControlRequest({ operation: 'revision-upload-request', request: uploadRequest }, { principalId: 'alice' });
assert.equal(upload.request.revisionId, 'submission-2-r1');
assert.equal(upload.request.targetRevisionId, 'submission-2-r1');
const uploadComplete = normalizeReviewControlRequest({ operation: 'revision-upload-complete', request: uploadRequest }, { principalId: 'alice' });
assert.equal(uploadComplete.request.targetRevisionId, 'submission-2-r1');
assert.throws(() => normalizeReviewControlRequest({ operation: 'revision-upload-request', request: { ...uploadRequest, targetRevisionId: 'another-revision' } }, { principalId: 'alice' }), /invalid-review-control-request/);
const confirmation = normalizeReviewControlRequest({
  operation: 'publish-confirm', request,
  attemptId: 'attempt-demo-001', expectedGateVersion: 2, precheckReportSha256: 'b'.repeat(64),
}, { principalId: 'alice' });
assert.equal(confirmation.attemptId, 'attempt-demo-001');
assert.equal(confirmation.precheckReportSha256, 'b'.repeat(64));
assert.equal(confirmation.acceptedWriteDeleteReportSha256, undefined);
const acknowledged = { operation: 'publish-confirm', request, attemptId: 'attempt-demo-001',
  expectedGateVersion: 2, precheckReportSha256: 'b'.repeat(64), acceptedWriteDeleteReportSha256: 'b'.repeat(64) };
assert.equal(normalizeReviewControlRequest(acknowledged,{principalId:'alice'}).acceptedWriteDeleteReportSha256,'b'.repeat(64));
assert.throws(()=>normalizeReviewControlRequest({...acknowledged,acceptedWriteDeleteReportSha256:'wrong'},{principalId:'alice'}),/invalid-review-release-confirmation/);
assert.equal(normalizeReviewControlRequest({operation:'publish-precheck',request,expectedBoardVersion:2,selectedSubmissionIds:['submission-1'],
  replaceAttemptId:'attempt-demo-001'},{principalId:'alice'}).replaceAttemptId,'attempt-demo-001');
assert.equal(normalizeReviewControlRequest({ operation: 'release-gate' }, { principalId: 'alice' }).operation, 'release-gate');
for (const operation of ['release-progress', 'release-detail', 'release-download-request', 'release-archive-reconcile']) {
  const release = normalizeReviewControlRequest({ operation, releaseId: 'review-aaaaaaaaaaaaaaaaaaaa' }, { principalId: 'alice' });
  assert.equal(release.releaseId, 'review-aaaaaaaaaaaaaaaaaaaa');
  assert.equal(release.actor.principalId, 'alice');
}
assert.throws(() => normalizeReviewControlRequest({ operation: 'release-progress' }, { principalId: 'alice' }), /invalid-review-release-id/);
const reconciliationPrecheck = normalizeReviewControlRequest({ operation: 'archive-reconciliation-precheck', selectedSubmissionIds: ['submission-1', 'submission-2'] }, { principalId: 'alice' });
assert.deepEqual(reconciliationPrecheck.selectedSubmissionIds, ['submission-1', 'submission-2']);
const reconciliationConfirm = normalizeReviewControlRequest({ operation: 'archive-reconciliation-confirm', reconciliationId: 'reconcile-aaaaaaaaaaaaaaaaaaaa', planSha256: 'c'.repeat(64) }, { principalId: 'alice' });
assert.equal(reconciliationConfirm.planSha256, 'c'.repeat(64));
assert.equal(normalizeReviewControlRequest({ operation: 'archive-reconciliation-progress', reconciliationId: 'reconcile-aaaaaaaaaaaaaaaaaaaa' }, { principalId: 'alice' }).reconciliationId, 'reconcile-aaaaaaaaaaaaaaaaaaaa');
assert.throws(() => normalizeReviewControlRequest({ operation: 'archive-reconciliation-precheck', selectedSubmissionIds: ['submission-1', 'submission-1'] }, { principalId: 'alice' }), /invalid-review-archive-reconciliation-selection/);

let forwarded = null;
const environment = { CAIRN_CONTROL_API_BASE: 'https://dispatcher.example', CAIRN_SESSION_SIGNING_SECRET: secret, CAIRN_BROKER_TO_DISPATCHER_SECRET: 'broker-test-secret' };
const result = await forwardReviewControl({
  input: { operation: 'approve', request }, session, environment,
  fetcher: async (url, init) => { forwarded = { url, body: JSON.parse(init.body) }; return { status: 200, json: async () => ({ accepted: true }) }; },
});
assert.equal(result.status, 200);
assert.equal(forwarded.url, 'https://dispatcher.example/v1/review-intents');
assert.equal(forwarded.body.actor.principalId, 'alice');
assert.equal(forwarded.body.request.submissionId, 'submission-1');
console.log('Review submission control broker port: PASS');

import {diagnosedJson} from '../../api/_networkDiagnostic.mjs';
const logs=[], prior=console.error;
const sensitive='Cookie=do-not-copy&signature=secret-test';
try {
  console.error=line=>logs.push(line);
  for(const [cause,expected] of [['ENOTFOUND','dns'],['ECONNRESET','connection'],['CERT_HAS_EXPIRED','tls'],
    ['UND_ERR_CONNECT_TIMEOUT','timeout'],['UNKNOWN','unavailable']]){
    const failure=await diagnosedJson('list',async()=>{throw new TypeError(sensitive,{cause:Object.assign(Error(sensitive),{code:cause})});});
    assert.equal(failure.status,502);assert.equal(failure.payload.network.category,expected);
    assert.ok(!JSON.stringify(failure).includes('do-not-copy'));
    assert.equal(JSON.parse(logs.at(-1)).diagnosticId,failure.payload.diagnosticId);
  }
  for(const status of [401,403,409,423,429,502,503]){
    const error=status===423?'maintenance-active':'review-state-changed';
    const failure=await diagnosedJson('approve',()=>Response.json({error,message:sensitive,request:{token:sensitive}},{status}));
    assert.equal(failure.status,status);assert.equal(failure.payload.error,error);
    assert.equal(failure.payload.network.stage,'http');
    assert.ok(!JSON.stringify(failure).includes('do-not-copy'));
  }
  const invalid=await diagnosedJson('list',()=>new Response(sensitive,{status:503}));
  assert.equal(invalid.status,503);assert.equal(invalid.payload.network.stage,'parse');
  const missing=await diagnosedJson('identity',()=>Response.json({}),v=>!!v.identity,true);
  assert.equal(missing.status,503);assert.equal(missing.payload.network.stage,'identity');
  assert.ok(!logs.join('').includes('do-not-copy'));
} finally {console.error=prior;}
console.log('Network stages, transport causes, HTTP codes, JSON safety and log correlation passed.');

{
 const inspect=requestId=>normalizeReviewControlRequest({operation:'maintenance',request:{action:'inspect',requestId}},{principalId:'maintainer-one'});
 assert.equal(inspect('request-001').request.requestId,'request-001');
 for(const id of ['bad','no spaces in request','a'.repeat(91),{},null])assert.throws(()=>inspect(id),/invalid-maintenance/);
}

{
  const priorError=console.error, priorInfo=console.info;
  const traces=[];
  console.error=console.info=row=>traces.push(row);
  try {
    const check=async (operation,action,send,expected)=>{
      let calls=0;
      const result=await diagnosedJson(operation,(_id,_attempt,signal)=>{
        calls++;
        if(expected===2)assert.ok(signal);
        return send(calls);
      },undefined,false,{action});
      assert.equal(calls,expected,operation+' '+action);
      return result;
    };
    const unavailable=()=>new Response('gateway unavailable',{status:502});
    for (const [op,action] of [
      ['list'],['approve'],['revision-upload-request'],['relay-upload-complete'],['archive'],
      ['configuration-publication','publish'],['project-gallery','save'],['public-release-package-download-request'],
      ['maintenance','set'],['maintenance','reconcile'],['data-snapshot-sync','enqueue'],['unknown','inspect'],
    ]) {
      await check(op,action,unavailable,1);
      await check(op,action,()=>{throw Object.assign(Error(),{code:'ECONNRESET'});},1);
    }
    for (const [op,action] of [['configuration-active-read'],['public-release-feed'],['public-release-detail'],['maintenance','inspect']]) {
      const result=await check(op,action,n=>n===1?unavailable():Response.json({ok:true}),2);
      assert.equal(result.payload.ok,true);
    }
    for(const status of [400,401,403,404,409,423,429,500])await check('identity',null,()=>Response.json({}, {status}),1);
    await check('identity',null,()=>new Response('bad json',{status:200}),1);
    await check('identity',null,()=>Response.json({error:'maintenance-state-unavailable'},{status:503}),1);
    await check('identity',null,()=>Response.json({},{status:503,headers:{'retry-after':'10'}}),1);
    await check('identity',null,()=>{throw Object.assign(Error(),{code:'CERT_HAS_EXPIRED'});},1);
    await check('identity',null,()=>{throw Object.assign(Error(),{name:'AbortError',code:'ECONNRESET'});},1);
    await check('identity',null,()=>({status:200,text:async()=>{throw Object.assign(Error(),{code:'UND_ERR_BODY_TIMEOUT'});}}),2);
    assert.ok(traces.some(row=>JSON.parse(row).retry));
  } finally {console.error=priorError;console.info=priorInfo;}
}

// M02 Only a normalized original and a locator are accepted. No caller-supplied key.
const principal={principalId:'alice'};
const originalCheck={operation:'publish-precheck',request:{...request,actor:principal,action:'publish'},
  selectedSubmissionIds:['submission-1'],expectedBoardVersion:125,precheckProtocol:'pending-v2'};
const traceId=crypto.randomUUID();
const lookup={operation:'release-lookup',original:originalCheck,deliveryId:traceId};
const resolvedLookup=normalizeReviewControlRequest(lookup,principal);
assert.deepEqual(resolvedLookup.original,normalizeReviewControlRequest(originalCheck,principal));
assert.deepEqual(resolvedLookup.actor,principal);
for(const patch of [{deliveryId:'../../x'},{key:'private'},{diagnosticId:traceId},
  {original:{...originalCheck,actor:principal}},{original:{operation:'status-save'}},{original:{...originalCheck,extra:2}}])
  assert.throws(()=>normalizeReviewControlRequest({...lookup,...patch},principal),/invalid/);
assert.throws(()=>normalizeReviewControlRequest(lookup,{principalId:'other'}),/invalid/);
for(const deliveryId of [traceId,'path/elsewhere']){
  let tries=0;
  const res=await diagnosedJson('publish-confirm',async()=>{
    ++tries;return Response.json({error:'dispatcher-command-pending',deliveryId},{status:503});
  });
  assert.equal(tries,1);assert.equal(res.payload.deliveryId,deliveryId===traceId?traceId:undefined);
}
