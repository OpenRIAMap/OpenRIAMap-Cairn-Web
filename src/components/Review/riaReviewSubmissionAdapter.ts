import {assertOnlineOperation} from '../../offline/mode';
import type { ReviewFailedRecoveryCandidate, ReviewFailedRecoveryReport, ReviewFailedRecoveryResult } from './contracts';
import { assertReviewWorldContext, reviewEndpoint } from '@/core/project/applicationRuntime';
import {
  createIdleReviewReleaseGate,
  ReviewOperationError,
  type ReviewAuthorizationContext,
  type ReviewArchiveReconciliationPlan,
  type ReviewArchiveReconciliationProgress,
  type ReviewPackagePrecheckReport,
  type ReviewPackageRevision,
  type ReviewReleaseConfirmationRequest,
  type ReviewReleaseControlPort,
  type ReviewReleaseControlReport,
  type ReviewReleaseControlRequest,
  type ReviewReleaseFeedItem,
  type ReviewReleaseGateSnapshot,
  type ReviewReleaseProgress,
  type ReviewStatusBoardAdapter,
  type ReviewSubmissionAdapter,
  type ReviewSubmissionRequest,
  type ReviewSubmissionResult,
  type ReviewSubmissionSnapshot,
} from './contracts';
import type { ReviewStatusBoardSaveRequest, ReviewStatusBoardSaveResult, ReviewStatusBoardSnapshot } from './statusBoard';
import type { ReviewWorkflowFetch } from './riaReviewWorkflowAdapter';

type ControlErrorPayload = { error?: unknown; code?: unknown; message?: unknown; correlationId?: unknown; requestId?: unknown; details?: unknown };

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function asDetails(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim())) : [];
}

function operationError(payload: unknown, status: number): ReviewOperationError {
  const object = payload && typeof payload === 'object' ? payload as ControlErrorPayload : {};
  const code = asString(object.code) ?? asString(object.error) ?? `review-control-http-${status}`;
  const auditMessages:Record<string,string>={
    'invalid-contribution-audit-date-range':'请选择有效的行为日期范围，起始日期不得晚于结束日期。',
    'invalid-release-history-date-range':'请选择有效的发布时间范围，起始日期不得晚于结束日期。',
    'invalid-contribution-audit-options':'计算开关或价格输入无效，请检查后重新计算。',
    'review-audit-query-stale':'日志已更新，请重新计算以使用一致的版本。',
    'review-release-history-query-stale':'发布记录已更新，请刷新后重新读取。',
    'review-audit-file-integrity':'部分日志缺失或校验失败，本次计算未完成。',
    'review-audit-expected-day-missing':'所选范围缺少应有的日志文件，本次计算未完成。',
  };
  const message = asString(object.message) ?? auditMessages[code] ?? asString(object.error) ?? `审核服务请求失败（HTTP ${status}）。`;
  return new ReviewOperationError({
    code,
    message,
    retryable: status >= 500 || status === 429,
    correlationId: asString(object.correlationId) ?? asString(object.requestId),
    details: asDetails(object.details),
  });
}

async function requestControl<T>(fetcher: ReviewWorkflowFetch, body: Record<string, unknown>, signal?:AbortSignal,endpoint:Parameters<typeof reviewEndpoint>[0]='control',endpointPath?:string): Promise<T> {
  assertReviewWorldContext(body);
  assertOnlineOperation('review-control');
  const response = await fetcher(endpointPath??reviewEndpoint(endpoint), {
    signal,
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ReviewOperationError({
      code: 'review-control-invalid-response',
      message: '审核服务返回了无法解析的响应。',
      retryable: response.status >= 500,
    });
  }
  if (!response.ok) throw operationError(payload, response.status);
  return payload as T;
}

type RiaStoredRevision = {
  packageSummary?: {operator:string|null;note:string|null};
  revisionId: string;
  relayObject?: {
    packageId?: string;
    sha256?: string;
    byteLength?: number;
    packageReceipt?: { manifest?: { featureCount?: number; deleteCount?: number; pictureCount?: number } };
  };
  createdAt?: string;
  createdBy?: { principalId?: string };
  basedOnRevisionId?: string | null;
  tags?: string[];
  summary?: string | null;
};

type RiaStoredSnapshot = Omit<ReviewSubmissionSnapshot, 'revisions'> & { revisions?: RiaStoredRevision[] };
type RiaPrecheckResponse = ReviewSubmissionResult & { report?: { decision?: unknown; findings?: unknown; summary?: { warnings?: unknown; blockers?: unknown } } };

/** Maps the downstream persisted revision record to the generic Review display contract. */
function normalizeSnapshot(value: RiaStoredSnapshot): ReviewSubmissionSnapshot {
  const revisions: ReviewPackageRevision[] = (value.revisions ?? []).map((revision) => {
    const manifest = revision.relayObject?.packageReceipt?.manifest;
    return {
      revisionId: revision.revisionId,
      packageSummary: revision.packageSummary,
      package: {
        packageId: revision.relayObject?.packageId ?? value.submissionId,
        worldId: 'multiple',
        source: 'inbox-adapter',
        featureCount: manifest?.featureCount ?? 0,
        deleteCount: manifest?.deleteCount ?? 0,
        pictureCount: manifest?.pictureCount ?? 0,
      },
      contentHash: revision.relayObject?.sha256 ?? '',
      byteLength: revision.relayObject?.byteLength ?? 0,
      createdAt: revision.createdAt ?? '',
      createdBy: revision.createdBy?.principalId ?? 'unknown',
      ...(revision.basedOnRevisionId ? { basedOnRevisionId: revision.basedOnRevisionId } : {}),
      tags: (revision.tags ?? []) as ReviewPackageRevision['tags'],
      ...(revision.summary ? { summary: revision.summary } : {}),
    };
  });
  return { ...value, revisions } as ReviewSubmissionSnapshot;
}

function normalizePackagePrecheck(value: RiaPrecheckResponse, request: ReviewSubmissionRequest): ReviewPackagePrecheckReport {
  const report = value.report;
  const decision = report?.decision;
  if (!report || (decision !== 'ready' && decision !== 'warning-confirmation-required' && decision !== 'blocked')) {
    throw new ReviewOperationError({
      code: 'review-precheck-invalid-response',
      message: '审核预检未返回可用的报告。',
      correlationId: value.correlationId,
    });
  }
  const summary = report.summary;
  return {
    schemaVersion: 'cairn.review-package-precheck.v1',
    decision,
    submissionId: request.submissionId,
    revisionId: request.targetRevisionId,
    stateVersion: value.submission?.stateVersion ?? request.expectedStateVersion,
    findings: Array.isArray(report.findings) ? report.findings as ReviewPackagePrecheckReport['findings'] : [],
    ...(summary && Number.isSafeInteger(summary.warnings) && Number.isSafeInteger(summary.blockers)
      ? { summary: { warnings: Number(summary.warnings), blockers: Number(summary.blockers) } }
      : {}),
    correlationId: value.correlationId,
  };
}

function normalizeGate(value: ReviewReleaseGateSnapshot | null | undefined): ReviewReleaseGateSnapshot {
  return value && typeof value === 'object' && typeof value.state === 'string' ? value : createIdleReviewReleaseGate();
}

/** Downstream-only same-origin transport. It deliberately contains no provider credentials. */
export function createRiaReviewSubmissionAdapter(fetcher: ReviewWorkflowFetch = fetch): ReviewSubmissionAdapter & ReviewStatusBoardAdapter & ReviewReleaseControlPort {
  return {
    getSubmission: async (submissionId: string, _actor: ReviewAuthorizationContext) => normalizeSnapshot(await requestControl<RiaStoredSnapshot>(fetcher, { operation: 'detail', submissionId })),
    listSubmissions: async (_actor: ReviewAuthorizationContext) => {
      const result = await requestControl<{ items: RiaStoredSnapshot[] }>(fetcher, { operation: 'list', limit: 50 });
      return result.items.map(normalizeSnapshot);
    },
    dispatchSubmission: (request: ReviewSubmissionRequest) => requestControl<ReviewSubmissionResult>(fetcher, { operation: request.action, request }),
    precheckSubmission: async (request: ReviewSubmissionRequest) => normalizePackagePrecheck(await requestControl<RiaPrecheckResponse>(fetcher, { operation: 'precheck', request }), request),
    getReleaseFeed: async (_actor: ReviewAuthorizationContext, limit = 10) => {
      // Dispatcher deliberately admits 1..10. Clamp at the Web boundary so a
      // caller can never turn recovery UI into a feed-limit server error.
      const normalizedLimit = Number.isSafeInteger(limit) ? Math.min(10, Math.max(1, limit)) : 10;
      const result = await requestControl<{ items: ReviewReleaseFeedItem[] }>(fetcher, { operation: 'release-feed', limit: normalizedLimit });
      return result.items;
    },
    getReleaseProgress: (releaseId: string, _actor: ReviewAuthorizationContext) => requestControl<ReviewReleaseProgress>(fetcher, { operation: 'release-progress', releaseId }),
    requestReleaseDownload: (releaseId: string, _actor: ReviewAuthorizationContext) => requestControl<{ download: { url: string; sha256: string; byteLength: number } }>(fetcher, { operation: 'release-download-request', releaseId }),
    reconcileReleaseArchive: (releaseId: string, _actor: ReviewAuthorizationContext) => requestControl<{ accepted: boolean; releaseId: string; state: string; archive: string | null }>(fetcher, { operation: 'release-archive-reconcile', releaseId }),
    getStatusBoard: (_actor: ReviewAuthorizationContext) => requestControl<ReviewStatusBoardSnapshot>(fetcher, { operation: 'status-board' }),
    saveStatusBoard: (request: ReviewStatusBoardSaveRequest) => requestControl<ReviewStatusBoardSaveResult>(fetcher, {
      operation: 'status-save',
      request: {
        requestId: request.requestId,
        correlationId: request.correlationId,
        idempotencyKey: request.idempotencyKey,
        expectedBoardVersion: request.expectedBoardVersion,
        entries: request.entries.map(({ submissionId, state, decisionRevisionId, decisionAction, reason }) => ({ submissionId, state, decisionRevisionId, ...(decisionAction ? { decisionAction } : {}), ...(reason ? { reason } : {}) })),
      },
    }),
    precheckFailedRecovery: (selectedSubmissionIds:string[], _actor:ReviewAuthorizationContext,originReleaseHints?:import('./contracts').ReviewRecoveryOriginHint[])=>requestControl<ReviewFailedRecoveryReport>(fetcher,{operation:'failed-recovery-precheck',selectedSubmissionIds,originReleaseHints}),
    confirmFailedRecovery: (requestId:string,candidates:ReviewFailedRecoveryCandidate[],_actor:ReviewAuthorizationContext)=>requestControl<ReviewFailedRecoveryResult>(fetcher,{operation:'failed-recovery-confirm',request:{requestId},candidates}),
    getReleaseGate: async (_actor: ReviewAuthorizationContext) => normalizeGate(await requestControl<ReviewReleaseGateSnapshot | null>(fetcher, { operation: 'release-gate' })),
    runReleasePrecheck: (request: ReviewReleaseControlRequest, _actor: ReviewAuthorizationContext) => requestControl<ReviewReleaseControlReport>(fetcher, {
      operation: 'publish-precheck',
      precheckProtocol: request.precheckProtocol,
      replaceAttemptId: request.replaceAttemptId,
      selectedSubmissionIds: request.selectedSubmissionIds,
      expectedBoardVersion: request.expectedBoardVersion,
      request: request.request,
    }),
    confirmRelease: (request: ReviewReleaseConfirmationRequest, _actor: ReviewAuthorizationContext) => requestControl<ReviewReleaseControlReport>(fetcher, {
      operation: 'publish-confirm',
      attemptId: request.attemptId,
      expectedGateVersion: request.expectedGateVersion,
      precheckReportSha256: request.precheckReportSha256,
      acceptedWriteDeleteReportSha256: request.acceptedWriteDeleteReportSha256,
      request: request.request,
    }),
    runArchiveReconciliationPrecheck: (input: { selectedSubmissionIds: readonly string[] }, _actor: ReviewAuthorizationContext) => requestControl<{ decision: 'ready' | 'blocked' | string; plan?: ReviewArchiveReconciliationPlan; blockers?: Array<{ submissionId: string; code: string }> }>(fetcher, {
      operation: 'archive-reconciliation-precheck', selectedSubmissionIds: [...input.selectedSubmissionIds],
    }),
    confirmArchiveReconciliation: (input: Pick<ReviewArchiveReconciliationPlan, 'reconciliationId' | 'planSha256'>, _actor: ReviewAuthorizationContext) => requestControl<{ accepted: boolean; reconciliationId: string; state: string; jobId?: string; candidateCount?: number }>(fetcher, {
      operation: 'archive-reconciliation-confirm', reconciliationId: input.reconciliationId, planSha256: input.planSha256,
    }),
    getArchiveReconciliationProgress: (reconciliationId: string, _actor: ReviewAuthorizationContext) => requestControl<ReviewArchiveReconciliationProgress>(fetcher, {
      operation: 'archive-reconciliation-progress', reconciliationId,
    }),
  };
}

/** Downstream-only short-lived archive reader used by the Review workbench. */
export async function requestRiaReviewRevisionDownload(submissionId: string, revisionId: string, fetcher: ReviewWorkflowFetch = fetch): Promise<{ download: { url: string; sha256: string; byteLength: number } }> {
  return requestControl(fetcher, { operation: 'revision-download-request', submissionId, revisionId });
}

/**
 * The authenticated public release-history projection intentionally has its
 * own API surface. The browser keeps only its normal session cookie; it never
 * receives COS, GitHub or SCF credentials.
 */
export type PublicReviewReleaseFeedItem = {
  releaseId: string;
  state: 'completed';
  publishedAt?: string | null;
  lifecycle?: Record<string, string | null> | null;
  formalVersion?: number | null;
  worldVersionChanges?:Array<{worldId:string;from:number|null;to:number;bindingRevision:number}>;
  noContentChange?:boolean;
  packageCount?: number;
  publisher?:string|null;
  effectivePublishedAt?:string;
  matchingSubmissionIds?:string[];
};

export type PublicReviewReleasePackage = {
  submissionId: string;
  packageName?: string;
  operator?:string|null;
  uploadedBy?:string|null;
  decisionRevisionId: string;
  decisionState?: string;
  decisionAction?: string;
  reason?: string;
  counts?: { featureCount?: number; deleteCount?: number; pictureCount?: number };
  revisionCount?: number;
  download?: { ready?: boolean; sha256?: string; byteLength?: number };
};

export type PublicReviewReleaseDetail = PublicReviewReleaseFeedItem & {
  packages: PublicReviewReleasePackage[];
};

export type ReleaseHistoryResult={months:Array<{month:string;releaseCount:number;packageCount:number}>;items:PublicReviewReleaseFeedItem[];nextCursor:string|null;coverage:string;watermark:string};
export type AuditOperation={operationId:string;releaseId:string;worldId:string;featureId:string;day:string|null;actor:string|null;kind:string;fields:Array<{path:string;change:string;before:unknown;after:unknown;required:boolean|null}>};
export type AuditCounts={amount:string;operations:number;deleted:number;backfilled:number;unclassified:number;[key:string]:number|string};
export type AuditSummary={total:AuditCounts;actors:Array<AuditCounts&{actor:string}>;features:number};
export type AuditQueryResult={items:AuditOperation[];summary:AuditSummary|null;nextCursor:string|null;complete:boolean;coverage:{enabled:boolean;enabledAt:string|null;pending:unknown[];unattributed:number}};
export function requestRiaReleaseHistory(query:Record<string,unknown>,signal?:AbortSignal):Promise<ReleaseHistoryResult>{return requestControl(fetch,{operation:'public-release-history-query',query},signal,'releaseHistory');}
export function requestRiaContributionAudit(kind:'query'|'coverage'|'detail',query:Record<string,unknown>,signal?:AbortSignal,endpointPath?:string):Promise<AuditQueryResult>{return requestControl(fetch,{operation:'contribution-audit-'+kind,query},signal,kind==='query'?'auditQuery':kind==='coverage'?'auditCoverage':'auditDetail',endpointPath);}

export async function requestRiaPublicReviewReleaseFeed(limit = 20, fetcher: ReviewWorkflowFetch = fetch): Promise<PublicReviewReleaseFeedItem[]> {
  const response = await requestControl<{ items?: PublicReviewReleaseFeedItem[] }>(fetcher, { operation: 'public-release-feed', limit });
  return Array.isArray(response.items) ? response.items : [];
}

export function requestRiaPublicReviewReleaseDetail(releaseId: string, fetcher: ReviewWorkflowFetch = fetch): Promise<PublicReviewReleaseDetail> {
  return requestControl(fetcher, { operation: 'public-release-detail', releaseId });
}

export function requestRiaPublicReviewReleasePackageDownload(
  releaseId: string,
  submissionId: string,
  revisionId: string,
  fetcher: ReviewWorkflowFetch = fetch,
): Promise<{ download: { url: string; sha256: string; byteLength: number } }> {
  return requestControl(fetcher, { operation: 'public-release-package-download-request', releaseId, submissionId, revisionId });
}
