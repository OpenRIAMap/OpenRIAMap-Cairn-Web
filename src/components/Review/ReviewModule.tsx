import {webMessage} from '../../i18n/web';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkLocalReviewDelta, type LocalFeatureIdentity } from './localDeltaPrecheck';
import { materializeRiaReviewPackageForWorkspace } from '@/components/Mapping/core/relayPackageParser';
import { normalizeRuleSourceWorldId } from '@/components/Rules/data/ruleDataSources';
import { loadWorldRuleDataset } from '@/components/Rules/data/worldRuleDatasetLoader';
import { rawRuntimeDataset } from '@/configRuntime/runtimeDataView';
import { featureIdentityText } from '@/core/project/featureIdentity';
import { pickIdFieldValue } from '@/components/Rules/rendering/renderPrimitives';
import { createReviewItemFromParsedRelayPackage } from './reviewInboxReader';
import { openriamapGithubReviewAuth } from './openriamapReviewAuth';
import { createRiaReviewSubmissionAdapter, requestRiaReviewRevisionDownload } from './riaReviewSubmissionAdapter';
import { ReviewStatusBoardPanel, type ReviewStatusDraftSignal } from './ReviewStatusBoardPanel';
import type { ReviewPackagePrecheckReport, ReviewPackageRevision, ReviewSubmissionSnapshot, ReviewWorkspaceLoadProgress } from './contracts';
import type { ParsedRelayPackage } from '@/components/Mapping/core/relayPackageParser';
import type { ReviewInboxItem } from './reviewStatusTypes';
import type { ReviewPackageSession } from './reviewPackageSession';

type ReviewModuleProps = {
  activeWorldId: string;
  /** Resolves false when the user keeps the active review workspace open. */
  onClose: () => Promise<boolean> | boolean;
  /** Returns false when the active workspace teardown was cancelled. */
  onLoadPackage: (item: ReviewInboxItem) => Promise<boolean> | boolean;
  /** The loaded editor session, if this detail panel currently owns one. */
  activeWorkspaceSession: ReviewPackageSession | null;
  /** Closes the bound editor with its standard clean/dirty confirmation. */
  onCloseActiveWorkspace: () => Promise<boolean> | boolean;
};

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

type CachedRevision = {
  key: string;
  file: File;
  parsed: ParsedRelayPackage;
  downloadedAt: string;
};

function revisionCacheKey(submission: ReviewSubmissionSnapshot, revision: ReviewPackageRevision): string {
  return `${submission.submissionId}\u0000${revision.revisionId}\u0000${revision.contentHash.toLowerCase()}`;
}

function releasePreviewUrls(parsed: ParsedRelayPackage) {
  for (const pictures of Object.values(parsed.draft.picturesById)) {
    for (const picture of pictures) if (picture.previewUrl) URL.revokeObjectURL(picture.previewUrl);
  }
}

/**
 * This intentionally does not ask the review service. It confirms the
 * downloaded package and reads only the browser-visible formal-data snapshot;
 * it never writes a review state. The final server release precheck remains
 * authoritative, so two reviewers cannot race a CAS-mutating remote precheck.
 */
function itemId(value: unknown): string {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : null;
  if (!item) return '';
  const { idValue } = pickIdFieldValue(item, String(item.Class ?? item.Type ?? item.subType ?? ''));
  return String(idValue ?? item.ID ?? item.id ?? '').trim();
}

function itemWorld(value: unknown, fallbackWorldId: string): string {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : null;
  return normalizeRuleSourceWorldId(String(item?.worldId ?? item?.World ?? item?.world ?? fallbackWorldId).trim() || fallbackWorldId);
}

async function localPrecheck(submission: ReviewSubmissionSnapshot, revision: ReviewPackageRevision, parsed: ParsedRelayPackage, activeWorldId: string): Promise<ReviewPackagePrecheckReport> {
  const findings: Array<ReviewPackagePrecheckReport['findings'][number]> = [];
  for (const issue of parsed.validation.errors) findings.push({ code: 'PACKAGE_INVALID', severity: 'blocker', message: issue.message });
  for (const issue of parsed.validation.warnings) findings.push({ code: 'PACKAGE_INVALID', severity: 'warning', message: issue.message });

  // A local precheck has no authority to advance a state machine.  It may,
  // however, read the browser's formal-data source/cache and give the reviewer
  // actionable deletion/overwrite feedback before the workspace is opened.
  // The server-side release precheck remains the authoritative TOCTOU-safe
  // check against the exact release snapshot.
  const packageWorlds = new Set<string>([
    ...parsed.jsonItems.map((item) => itemWorld(item, activeWorldId)),
    ...parsed.draft.deleteMarks.map((item) => itemWorld(item, activeWorldId)),
  ]);
  const officialByWorld = new Map<string, LocalFeatureIdentity[]>();
  const originals = parsed.draft.oidOriginals;
  let snapshotReadable = true;
  for (const worldId of packageWorlds) {
    try {
      const dataset = await loadWorldRuleDataset(worldId);
      const records = dataset.features;
      if (!records.length) {
        snapshotReadable = false;
        continue;
      }
      const rawByOid = new Map(rawRuntimeDataset(dataset).features.map(record => [record.OID, record]));
      officialByWorld.set(worldId, await Promise.all(records.map(async record => {
        const oid = record.OID;
        const raw = typeof oid === 'string' && originals?.[oid] ? rawByOid.get(oid) : undefined;
        const contentSha256 = raw ? await sha256Hex(new Blob([featureIdentityText(raw)])) : undefined;
        return { worldId, classCode: String(record.Class ?? ''), featureId: itemId(record), oid, contentSha256 };
      })));
    } catch {
      snapshotReadable = false;
    }
  }
  if (!snapshotReadable || officialByWorld.size !== packageWorlds.size) {
    findings.push({
      code: 'SOURCE_SNAPSHOT_UNAVAILABLE',
      severity: 'warning',
      message: webMessage('web.ReviewModule.97090afea201'),
    });
  }
  const identity = (record: unknown): LocalFeatureIdentity => {
    const item = record as Record<string, unknown>;
    return { worldId: itemWorld(item, activeWorldId), classCode: String(item.classCode ?? item.Class ?? ''), featureId: itemId(item), oid: item.OID };
  };
  findings.push(...checkLocalReviewDelta(parsed.jsonItems.map(identity), parsed.draft.deleteMarks.map(identity), officialByWorld, originals));
  const blockers = findings.filter((item) => item.severity === 'blocker').length;
  const warnings = findings.filter((item) => item.severity === 'warning').length;
  return {
    schemaVersion: 'cairn.review-package-precheck.v1',
    decision: blockers ? 'blocked' : warnings ? 'warning-confirmation-required' : 'ready',
    submissionId: submission.submissionId,
    revisionId: revision.revisionId,
    stateVersion: submission.stateVersion,
    findings,
    summary: { blockers, warnings },
  };
}

/**
 * RIA application binding for the upstream generic status-board workbench.
 * This layer owns session use, broker-issued archive downloads, Relay parsing,
 * and map-workspace injection. It deliberately owns no queue UI or generic
 * review-state semantics.
 */
export default function ReviewModule({ activeWorldId, onClose, onLoadPackage, activeWorkspaceSession, onCloseActiveWorkspace }: ReviewModuleProps) {
  const adapter = useMemo(() => createRiaReviewSubmissionAdapter(), []);
  const cacheRef = useRef(new Map<string, CachedRevision>());
  const [cachedKeys, setCachedKeys] = useState<ReadonlySet<string>>(() => new Set());

  const clearRevisionCache = useCallback((input?: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision }) => {
    const keys = input ? [revisionCacheKey(input.submission, input.revision)] : [...cacheRef.current.keys()];
    for (const key of keys) {
      const cached = cacheRef.current.get(key);
      if (cached) releasePreviewUrls(cached.parsed);
      cacheRef.current.delete(key);
    }
    setCachedKeys(new Set(cacheRef.current.keys()));
  }, []);

  useEffect(() => () => {
    for (const cached of cacheRef.current.values()) releasePreviewUrls(cached.parsed);
    cacheRef.current.clear();
  }, []);

  const downloadRevision = useCallback(async (
    { submission, revision }: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision },
    reportProgress?: (progress: ReviewWorkspaceLoadProgress) => void,
  ) => {
    const key = revisionCacheKey(submission, revision);
    if (cacheRef.current.has(key)) {
      reportProgress?.({ stage: 'ready', message: webMessage('web.ReviewModule.3396299f897d') });
      return;
    }
    reportProgress?.({ stage: 'requesting-download', message: webMessage('web.ReviewModule.62ac0505edaf') });
    const grant = await requestRiaReviewRevisionDownload(submission.submissionId, revision.revisionId);
    reportProgress?.({ stage: 'downloading', message: webMessage('web.ReviewModule.4f09cdaa7921'), completedBytes: 0, totalBytes: grant.download.byteLength });
    const response = await fetch(grant.download.url);
    if (!response.ok) throw new Error(webMessage('web.ReviewModule.c54568e7df35',{value0:String(response.status)}));
    const blob = await response.blob();
    reportProgress?.({ stage: 'verifying', message: webMessage('web.ReviewModule.b66681427a7a'), completedBytes: blob.size, totalBytes: grant.download.byteLength });
    if (blob.size !== grant.download.byteLength) throw new Error(webMessage('web.ReviewModule.2af4792735d8'));
    if (await sha256Hex(blob) !== grant.download.sha256.toLowerCase()) throw new Error(webMessage('web.ReviewModule.8ce0344e0ad5'));
    const file = new File([blob], submission.packageName || `${submission.submissionId}.zip`, { type: 'application/zip' });
    reportProgress?.({ stage: 'parsing', message: webMessage('web.ReviewModule.bf6949abb93c') });
    const parsed = await materializeRiaReviewPackageForWorkspace(file);
    cacheRef.current.set(key, { key, file, parsed, downloadedAt: new Date().toISOString() });
    setCachedKeys(new Set(cacheRef.current.keys()));
    reportProgress?.({ stage: 'ready', message: webMessage('web.ReviewModule.692015d4f3a6') });
  }, []);

  const onLoadRevision = useCallback(async (
    { submission, revision }: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision },
    reportProgress?: (progress: ReviewWorkspaceLoadProgress) => void,
  ) => {
    const cached = cacheRef.current.get(revisionCacheKey(submission, revision));
    if (!cached) throw new Error(webMessage('web.ReviewModule.b86cf41e8d72'));
    const item = createReviewItemFromParsedRelayPackage(cached.file.name, cached.parsed, activeWorldId);
    reportProgress?.({ stage: 'injecting', message: webMessage('web.ReviewModule.6d3c6445e31f') });
    const loaded = await onLoadPackage({
      ...item,
      packageId: submission.submissionId,
      status: submission.state,
      updatedAt: submission.lastEvent?.occurredAt,
      source: 'local-file',
      submissionContext: {
        submissionId: submission.submissionId,
        revisionId: revision.revisionId,
        revisionCount: submission.revisions.length,
        stateVersion: submission.stateVersion,
        packageName: submission.packageName || cached.file.name,
      },
    });
    if (!loaded) return false;
    reportProgress?.({ stage: 'ready', message: webMessage('web.ReviewModule.d9d70aba92b8') });
    return true;
  }, [activeWorldId, onLoadPackage]);

  const runLocalPrecheck = useCallback(async (input: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision }) => {
    const cached = cacheRef.current.get(revisionCacheKey(input.submission, input.revision));
    if (!cached) throw new Error(webMessage('web.ReviewModule.19de3d1fae3a'));
    return localPrecheck(input.submission, input.revision, cached.parsed, activeWorldId);
  }, [activeWorldId]);

  const subscribeToStatusDraft = useCallback((listener: (signal: ReviewStatusDraftSignal) => void) => {
    const receive = (event: Event) => {
      const detail = (event as CustomEvent<Partial<ReviewStatusDraftSignal>>).detail;
      if (!detail?.submissionId || !detail.state) return;
      listener({ submissionId: detail.submissionId, state: detail.state, ...(detail.reason ? { reason: detail.reason } : {}), ...(detail.decisionAction ? { decisionAction: detail.decisionAction } : {}) });
    };
    window.addEventListener('cairn-review-status-draft', receive);
    return () => window.removeEventListener('cairn-review-status-draft', receive);
  }, []);

  const subscribeToSubmissionUpload = useCallback((listener: (submissionId?: string) => void) => {
    const receive = (event: Event) => listener((event as CustomEvent<{ submissionId?: string }>).detail?.submissionId);
    window.addEventListener('cairn-review-submission-uploaded', receive);
    return () => window.removeEventListener('cairn-review-submission-uploaded', receive);
  }, []);

  return <>
    <ReviewStatusBoardPanel
    auth={openriamapGithubReviewAuth}
    submissionAdapter={adapter}
    releaseControl={adapter}
    onDownloadRevision={downloadRevision}
    onLoadRevision={onLoadRevision}
    onLocalPrecheck={runLocalPrecheck}
    isRevisionCached={(input) => cachedKeys.has(revisionCacheKey(input.submission, input.revision))}
    onClearRevisionCache={clearRevisionCache}
    activeWorkspaceSession={activeWorkspaceSession}
    onCloseActiveWorkspace={onCloseActiveWorkspace}
    onClose={() => {
      void (async () => {
        // A cancelled dirty-workspace confirmation must leave its verified
        // download and its cache indicator intact.
        if (await onClose()) clearRevisionCache();
      })();
    }}
    subscribeToStatusDraft={subscribeToStatusDraft}
      subscribeToSubmissionUpload={subscribeToSubmissionUpload}
    />
  </>;
}
