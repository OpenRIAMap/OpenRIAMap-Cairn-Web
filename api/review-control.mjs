import { diagnosticIdFor, forwardDispatcher } from './_networkDiagnostic.mjs';
import {normalizeAuditSelection} from '../src/core/audit/contributionContract.mjs';
import { requireReviewAutomation } from './_reviewAutomation.mjs';
import { signDispatcherRequest, verifySession } from './review-relay-transfer.mjs';

const operations = new Set([
  'project-gallery', 'data-snapshot-sync', 'maintenance',
  'world-version', 'failed-recovery-precheck', 'failed-recovery-confirm',
  'detail', 'list', 'revision-upload-request', 'revision-upload-complete', 'revision-upload-progress', 'save',
  'precheck', 'approve', 'reject', 'request-changes', 'reopen', 'save-and-approve',
  'publish', 'publish-precheck', 'publish-confirm', 'status', 'report', 'release-feed', 'release-gate', 'release-lookup', 'archive',
  'release-progress', 'release-detail', 'release-download-request', 'release-archive-reconcile',
  'archive-reconciliation-precheck', 'archive-reconciliation-confirm', 'archive-reconciliation-progress',
  'status-board', 'status-save',
  'revision-download-request',
  'public-release-feed', 'public-release-detail', 'public-release-package-download-request',
  'public-release-history-query','contribution-audit-coverage','contribution-audit-query','contribution-audit-detail',
]);

const versionedOperations = new Set([
  'revision-upload-request', 'revision-upload-complete', 'save', 'precheck', 'approve',
  'reject', 'request-changes', 'reopen', 'save-and-approve', 'publish', 'publish-precheck', 'publish-confirm', 'archive',
]);

function parseCookies(value = '') {
  return Object.fromEntries(value.split(';').map((entry) => entry.trim().split('=').map(decodeURIComponent)).filter(([key, item]) => key && item));
}

function runtimeConfig(environment = process.env) {
  return {
    base: environment.CAIRN_CONTROL_API_BASE,
    sessionSecret: environment.CAIRN_SESSION_SIGNING_SECRET,
    dispatcherSecret: environment.CAIRN_BROKER_TO_DISPATCHER_SECRET,
  };
}

function requireString(value, code) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(code);
  return value;
}

function requireSha256(value, code) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) throw new Error(code);
  return value;
}

function requireRequest(request, { versioned = false } = {}) {
  if (!request || typeof request !== 'object') throw new Error('invalid-review-control-request');
  for (const field of ['requestId', 'correlationId', 'idempotencyKey', 'submissionId']) requireString(request[field], 'invalid-review-control-request');
  if (versioned) {
    requireString(request.targetRevisionId, 'invalid-review-control-request');
    if (!Number.isSafeInteger(request.expectedStateVersion) || request.expectedStateVersion < 0) throw new Error('invalid-review-control-request');
  }
  return { ...request };
}

/**
 * The generic Review package contract calls its immutable revision field
 * `revisionId`.  The RIA Dispatcher contract calls the same value
 * `targetRevisionId`.  Normalize at this downstream broker boundary so the
 * generic upload port never needs to know an application-specific term.
 */
function requireRevisionUploadRequest(request) {
  const revisionId = requireString(request?.revisionId, 'invalid-review-control-request');
  if (request?.targetRevisionId !== undefined && request.targetRevisionId !== revisionId) throw new Error('invalid-review-control-request');
  return requireRequest({ ...request, targetRevisionId: revisionId }, { versioned: true });
}

function requireStatusBoardSave(request) {
  if (!request || typeof request !== 'object') throw new Error('invalid-review-status-board-save');
  for (const field of ['requestId', 'correlationId', 'idempotencyKey']) requireString(request[field], 'invalid-review-status-board-save');
  if (!Number.isSafeInteger(request.expectedBoardVersion) || request.expectedBoardVersion < 0 || !Array.isArray(request.entries)) throw new Error('invalid-review-status-board-save');
  return {
    requestId: request.requestId, correlationId: request.correlationId, idempotencyKey: request.idempotencyKey,
    expectedBoardVersion: request.expectedBoardVersion,
    entries: request.entries.map((entry) => ({
      submissionId: requireString(entry?.submissionId, 'invalid-review-status-board-save'),
      state: requireString(entry?.state, 'invalid-review-status-board-save'),
      decisionRevisionId: entry?.decisionRevisionId === null || entry?.decisionRevisionId === undefined ? null : requireString(entry.decisionRevisionId, 'invalid-review-status-board-save'),
      ...(entry?.decisionAction === undefined ? {} : { decisionAction: requireString(entry.decisionAction, 'invalid-review-status-board-save') }),
      ...(typeof entry?.reason === 'string' ? { reason: entry.reason } : {}),
    })),
  };
}

/**
 * Browser identity is never accepted from request input. The downstream
 * Dispatcher resolves Team membership and owns the package-state transition.
 */
export function normalizeReviewControlRequest(input, actor) {
  const operation = input?.operation;
  if (!operations.has(operation)) throw new Error('invalid-review-control-operation');
  if(operation==='maintenance'){
    const request=input.request;
    const fields={inspect:['action','requestId'],set:['action','requestId','closed','expectedVersion','reason'],reconcile:['action','requestId','expectedVersion','reason','permitId']};
    if(request?.action==='inspect' && request.requestId!==undefined &&
      (typeof request.requestId!=='string'||!/^[a-zA-Z0-9_-]{8,90}$/.test(request.requestId)))throw Error('invalid-maintenance-request');
    if(!request||!Object.hasOwn(fields,request.action)||Object.keys(request).some(k=>!fields[request.action].includes(k))||
      JSON.stringify(request).length>1400)throw Error('invalid-maintenance-request');
    return {operation,actor,request};
  }
  if(operation==='project-gallery'){
    const request=input.request;
    const fields=request?.action==='begin'?['action','id','add','remove']:['action','id'];
    if(!request||!['begin','precheck','publish','inspect'].includes(request.action)||Object.keys(request).some(key=>!fields.includes(key))||!/^gallery-[a-f0-9-]{36}$/.test(request.id??''))throw Error('invalid-project-gallery-request');
    if(request.action==='begin'&&(!Array.isArray(request.add)||request.add.length>30||!Array.isArray(request.remove)||request.remove.length>256||JSON.stringify(request).length>64000))throw Error('invalid-project-gallery-request');
    return {operation,actor,request};
  }
  if(operation==='data-snapshot-sync'){
    const request=input.request,fields=request?.action==='inspect'?(request.requestId===undefined?['action']:['action','requestId']):
      ['enqueue','enqueue-web'].includes(request?.action)?['action','requestId']:
      request?.action==='retry'&&request.requestId!==undefined?['action','jobId','requestId']:
      ['progress','retry'].includes(request?.action)?['action','jobId']:
      request?.action==='takeover'?['action','jobId','requestId','expectedVersion','expectedOperator','confirmed']:[];
    if(!request||!fields.length||Object.keys(request).sort().join()!==fields.sort().join())throw Error('invalid-data-sync-request');
    if(fields.includes('requestId')&&(typeof request.requestId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._:-]{2,191}$/.test(request.requestId)))throw Error('invalid-data-sync-request');
    if(fields.includes('jobId')&&(typeof request.jobId!=='string'||!/^data-sync-[a-f0-9]{32}$/.test(request.jobId)))throw Error('invalid-data-sync-request');
    if(request.action==='takeover'&&(request.confirmed!==true||!Number.isSafeInteger(request.expectedVersion)||
      request.expectedVersion<0||request.expectedOperator!==actor.principalId))throw Error('invalid-data-sync-request');
    return {operation,actor,request:{...request}};
  }
  if(['public-release-history-query','contribution-audit-coverage','contribution-audit-query','contribution-audit-detail'].includes(operation)){
    const query=input.query;if(!query||typeof query!=='object'||Array.isArray(query)||JSON.stringify(query).length>220000)throw Error('invalid-review-query');
    const allowed=new Set(operation==='public-release-history-query'?['dateFrom','dateTo','publisher','operator','month','cursor']:['dateFrom','dateTo','expression','prices','includeSystem','includeClassification',...(operation==='contribution-audit-query'?['selection','format']:[]),'cursor','releaseId','operationId']);
    if(Object.keys(query).some(key=>!allowed.has(key)))throw Error('invalid-review-query');
    return {operation,actor,query:query.selection===undefined?query:{...query,selection:normalizeAuditSelection(query.selection,query.expression??'')}};
  }
  if(operation==='world-version'){
    const request=input.request;
    if(!request||!['inspect','precheck','confirm','progress','recover'].includes(request.action))throw Error('invalid-world-version-request');
    if(request.action==='inspect')return {operation,actor,request:{action:'inspect'}};
    if(request.action==='precheck'){
      const plan=request.request;
      if(!plan||!['initialize','reassign'].includes(plan.action)||typeof plan.reason!=='string'||!plan.reason.trim()||plan.reason.length>1000||plan.readerProtocol!=='openriamap.formal-release-reader.v3')throw Error('invalid-world-version-plan');
      if(plan.action==='reassign'&&(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(plan.worldId??'')||!Number.isSafeInteger(plan.targetVersion)||plan.targetVersion<1))throw Error('invalid-world-version-target');
      return {operation,actor,request:{action:'precheck',request:{action:plan.action,reason:plan.reason,readerProtocol:plan.readerProtocol,...(plan.action==='reassign'?{worldId:plan.worldId,targetVersion:plan.targetVersion}:{})}}};
    }
    const source=request.action==='confirm'?request.request:request;
    const operationId=requireString(source?.operationId,'invalid-world-version-operation');
    if(!/^world-version-[a-f0-9-]{36}$/.test(operationId))throw Error('invalid-world-version-operation');
    return {operation,actor,request:request.action==='confirm'?{action:'confirm',request:{operationId,planSha256:requireSha256(source.planSha256,'invalid-world-version-plan')}}:{action:request.action,operationId}};
  }
  if (operation === 'detail') return { operation, submissionId: requireString(input.submissionId, 'invalid-review-submission-id'), actor };
  if (operation === 'list') return { operation, limit: input.limit ?? 50, actor };
  if (operation === 'release-feed') return { operation, limit: input.limit ?? 10, actor };
  if (operation === 'public-release-feed') return { operation, limit: input.limit ?? 20, actor };
  if (operation === 'public-release-detail') {
    return { operation, releaseId: requireString(input.releaseId, 'invalid-public-review-release-id'), actor };
  }
  if (operation === 'public-release-package-download-request') {
    return {
      operation,
      releaseId: requireString(input.releaseId, 'invalid-public-review-release-id'),
      submissionId: requireString(input.submissionId, 'invalid-public-review-submission-id'),
      revisionId: requireString(input.revisionId, 'invalid-public-review-revision-id'),
      actor,
    };
  }
  if (operation==='release-lookup') {
    const {original,deliveryId}=input;
    if (!['publish-precheck','publish-confirm'].includes(original?.operation) ||
        Object.keys(input).some(key=>!['operation','deliveryId','original'].includes(key)) ||
        (deliveryId!==undefined && (typeof deliveryId!=='string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(deliveryId))) ||
        !original.request || Object.keys(original.request).some(key=>!['requestId','correlationId','idempotencyKey',
          'submissionId','targetRevisionId','expectedStateVersion','action','occurredAt','actor'].includes(key)) ||
        original.request.actor?.principalId!==actor.principalId)
      throw Error('invalid-release-lookup');
    const command=normalizeReviewControlRequest(original,actor);
    if (Object.keys(original).some(key=>key==='actor'||!Object.hasOwn(command,key)))
      throw Error('invalid-release-lookup');
    return {operation,actor,original:command,...(deliveryId===undefined?{}:{deliveryId})};
  }
  if (operation === 'release-gate') return { operation, actor };
  if (['release-progress', 'release-detail', 'release-download-request', 'release-archive-reconcile'].includes(operation)) {
    return { operation, releaseId: requireString(input.releaseId, 'invalid-review-release-id'), actor };
  }
  if (operation === 'failed-recovery-precheck') {
    const ids=input.selectedSubmissionIds;
    if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length)throw Error('review-recovery-selection-invalid');
    const originReleaseHints=input.originReleaseHints??[];
    if(!Array.isArray(originReleaseHints)||originReleaseHints.length>ids.length||new Set(originReleaseHints.map(row=>row?.submissionId)).size!==originReleaseHints.length
      ||originReleaseHints.some(row=>!ids.includes(row?.submissionId)||!/^[a-z0-9][a-z0-9-]{2,80}$/.test(row?.releaseId??'')))throw Error('review-recovery-origin-hints-invalid');
    return {operation,actor,selectedSubmissionIds:ids.map(id=>requireString(id,'review-recovery-selection-invalid')),originReleaseHints:originReleaseHints.map(row=>({submissionId:row.submissionId,releaseId:row.releaseId}))};
  }
  if (operation === 'failed-recovery-confirm') {
    if(!Array.isArray(input.candidates)||!input.candidates.length||input.candidates.length>100)throw Error('review-recovery-confirmation-invalid');
    const candidates=input.candidates.map(row=>{
      if(!Number.isSafeInteger(row?.stateVersion)||row.stateVersion<0||!Number.isSafeInteger(row?.byteLength)||row.byteLength<1)throw Error('review-recovery-confirmation-invalid');
      return {submissionId:requireString(row.submissionId,'review-recovery-confirmation-invalid'),revisionId:requireString(row.revisionId,'review-recovery-confirmation-invalid'),stateVersion:row.stateVersion,sha256:requireSha256(row.sha256,'review-recovery-confirmation-invalid'),byteLength:row.byteLength,releaseId:requireString(row.releaseId,'review-recovery-confirmation-invalid')};
    });
    return {operation,actor,request:{requestId:requireString(input.request?.requestId,'review-recovery-confirmation-invalid')},candidates};
  }
  if (operation === 'status-board') return { operation, actor };
  if (operation === 'archive-reconciliation-precheck') {
    if (!Array.isArray(input.selectedSubmissionIds) || !input.selectedSubmissionIds.length || input.selectedSubmissionIds.length > 100) throw new Error('invalid-review-archive-reconciliation-selection');
    const selectedSubmissionIds = input.selectedSubmissionIds.map((value) => requireString(value, 'invalid-review-archive-reconciliation-selection'));
    if (new Set(selectedSubmissionIds).size !== selectedSubmissionIds.length) throw new Error('invalid-review-archive-reconciliation-selection');
    return { operation, selectedSubmissionIds, actor };
  }
  if (operation === 'archive-reconciliation-confirm') {
    return {
      operation,
      reconciliationId: requireString(input.reconciliationId, 'invalid-review-archive-reconciliation-confirmation'),
      planSha256: requireSha256(input.planSha256, 'invalid-review-archive-reconciliation-confirmation'),
      actor,
    };
  }
  if (operation === 'archive-reconciliation-progress') {
    return { operation, reconciliationId: requireString(input.reconciliationId, 'invalid-review-archive-reconciliation-progress'), actor };
  }
  if (operation === 'status-save') return { operation, request: requireStatusBoardSave(input.request), actor };
  if (operation === 'revision-upload-request' || operation === 'revision-upload-complete') {
    return { operation, request: requireRevisionUploadRequest(input.request), actor };
  }
  if (operation === 'revision-upload-progress') return {
    operation,
    submissionId: requireString(input.submissionId, 'invalid-review-revision-upload-progress'),
    revisionId: requireString(input.revisionId, 'invalid-review-revision-upload-progress'),
    actor,
  };
  if (operation === 'revision-download-request') return {
    operation,
    submissionId: requireString(input.submissionId, 'invalid-review-revision-download-request'),
    revisionId: requireString(input.revisionId, 'invalid-review-revision-download-request'),
    actor,
  };
  if (operation === 'status' || operation === 'report') return { operation, submissionId: requireString(input.submissionId, 'invalid-review-submission-id'), actor };
  if (operation === 'publish-precheck') {
    if (!Array.isArray(input.selectedSubmissionIds) || !input.selectedSubmissionIds.length || !Number.isSafeInteger(input.expectedBoardVersion) || input.expectedBoardVersion < 0) throw new Error('invalid-review-release-selection');
    return {
      operation,
      ...(input.precheckProtocol==='pending-v2'?{precheckProtocol:'pending-v2'}:{}),
      ...(input.replaceAttemptId!==undefined?{replaceAttemptId:requireString(input.replaceAttemptId,'invalid-review-release-selection')}:{}),
      request: requireRequest(input.request, { versioned: true }),
      selectedSubmissionIds: input.selectedSubmissionIds.map((value) => requireString(value, 'invalid-review-release-selection')),
      expectedBoardVersion: input.expectedBoardVersion,
      actor,
    };
  }
  if (operation === 'publish-confirm') {
    if (!Number.isSafeInteger(input.expectedGateVersion) || input.expectedGateVersion < 1) throw new Error('invalid-review-release-confirmation');
    return {
      operation,
      request: requireRequest(input.request, { versioned: true }),
      attemptId: requireString(input.attemptId, 'invalid-review-release-confirmation'),
      expectedGateVersion: input.expectedGateVersion,
      precheckReportSha256: requireSha256(input.precheckReportSha256, 'invalid-review-release-confirmation'),
      ...(input.acceptedWriteDeleteReportSha256 !== undefined ? {
        acceptedWriteDeleteReportSha256: requireSha256(input.acceptedWriteDeleteReportSha256, 'invalid-review-release-confirmation'),
      } : {}),
      actor,
    };
  }
  return { operation, request: requireRequest(input.request, { versioned: versionedOperations.has(operation) }), actor };
}

export async function forwardReviewControl({ input, session, diagnosticId, environment = process.env, fetcher = fetch }) {
  const runtime = runtimeConfig(environment);
  if (!runtime.base || !runtime.sessionSecret || !runtime.dispatcherSecret) throw new Error('workflow-broker-not-configured');
  const body = normalizeReviewControlRequest(input, { principalId: session.login });
  return forwardDispatcher(body, runtime.base, runtime.dispatcherSecret, signDispatcherRequest, fetcher, { diagnosticId });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method-not-allowed' });
  if (!requireReviewAutomation(res)) return;
  const runtime = runtimeConfig();
  if (!runtime.base || !runtime.sessionSecret || !runtime.dispatcherSecret) return res.status(503).json({ error: 'workflow-broker-not-configured' });
  const session = verifySession(parseCookies(req.headers.cookie).cairn_review_session, runtime.sessionSecret);
  if (!session) return res.status(401).json({ error: 'authentication-required' });
  try {
    const diagnosticId = diagnosticIdFor();
    res.setHeader('X-Cairn-Diagnostic-Id', diagnosticId);
    const result = await forwardReviewControl({ input: req.body, session, diagnosticId });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(result.status).json(result.payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'review-control-failed';
    const status = message.startsWith('invalid-') ? 400 : message === 'workflow-broker-not-configured' ? 503 : 502;
    return res.status(status).json({ error: /^(?:invalid-[a-z0-9-]+|workflow-broker-not-configured)$/.test(message)?message:'review-control-failed' });
  }
}
