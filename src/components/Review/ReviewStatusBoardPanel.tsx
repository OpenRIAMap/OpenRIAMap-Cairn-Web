import {pendingPublication, loadPublication, type OriginalPublication} from './releaseLookup';
import {useReleaseLookup} from './useReleaseLookup';
import type {ReviewReleaseConfirmationRequest,ReviewReleaseControlRequest} from './contracts';
import {BrowseProgress,rememberRelease,pendingBrowse} from './BrowseProgress';
import {webMessage} from '../../i18n/web';
import { FailedSubmissionRecovery } from './FailedSubmissionRecovery';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {remoteError,remoteState,type FeedbackLanguage} from '@/feedback/remoteFeedback';
import {RemoteFinding} from '@/feedback/RemoteFinding';
import {reviewReportFindings,reviewReportProtocolValid,type ReviewFindingTarget,type ReviewFindingView} from './reviewReportFindings';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Archive, CheckCircle2, ClipboardCheck, FileDown, FileText, RefreshCw, RotateCcw, Send, ShieldCheck, XCircle } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';
import { DraggablePanel } from '@/components/DraggablePanel/DraggablePanel';
import { REVIEW_LAYER } from './reviewLayering';
import { releasePrecheckScopeKey, releasePrecheckCanPublish } from './releasePrecheckScope';
import type { ReviewPackageSession } from './reviewPackageSession';
import type { ReviewAuthPort } from './auth';
import {
  createIdleReviewReleaseGate,
  ReviewOperationError,
  type ReviewAuthorizationContext,
  type ReviewPackagePrecheckReport,
  type ReviewPackageRevision,
  type ReviewReleaseControlPort,
  type ReviewReleaseControlReport,
  type ReviewReleaseGateSnapshot,
  type ReviewReleaseProgress,
  type ReviewStatusBoardAdapter,
  type ReviewSubmissionAdapter,
  type ReviewSubmissionSnapshot,
  type ReviewWorkspaceLoadProgress,
} from './contracts';
import {
  compareReviewStatusBoards,
  isReviewReleaseGateLeaseActive,
  isReviewReleaseGateLeaseExpired,
  isReviewStatusBoardDirty,
  type ReviewStatusBoardEntry,
  type ReviewStatusBoardSnapshot,
  type ReviewStatusDecisionAction,
} from './statusBoard';

export type ReviewStatusDraftSignal = {
  submissionId: string;
  state: ReviewStatusBoardEntry['state'];
  reason?: string;
  decisionAction?: ReviewStatusDecisionAction;
};

type PendingReviewConfirmation = {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'blue' | 'green' | 'orange' | 'rose';
  reasonLabel?: string;
  writeDeleteFindings?: ReviewFindingView[];
  releaseConfirmation?: boolean;
  onConfirm: (reason: string) => Promise<void> | void;
};

export type ReviewStatusBoardPanelProps = {
  auth: ReviewAuthPort;
  submissionAdapter: ReviewSubmissionAdapter & ReviewStatusBoardAdapter;
  releaseControl: ReviewReleaseControlPort;
  onDownloadRevision(
    input: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision },
    reportProgress?: (progress: ReviewWorkspaceLoadProgress) => void,
  ): Promise<void> | void;
  onLoadRevision(
    input: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision },
    reportProgress?: (progress: ReviewWorkspaceLoadProgress) => void,
  ): Promise<boolean | void> | boolean | void;
  onLocalPrecheck(input: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision }): Promise<ReviewPackagePrecheckReport> | ReviewPackagePrecheckReport;
  isRevisionCached(input: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision }): boolean;
  onClearRevisionCache?(input?: { submission: ReviewSubmissionSnapshot; revision: ReviewPackageRevision }): void;
  /** A loaded editor is owned by this detail panel and cannot be detached. */
  activeWorkspaceSession?: ReviewPackageSession | null;
  /** Host-managed editor teardown, including the clean/dirty switch prompt. */
  onCloseActiveWorkspace?: () => Promise<boolean> | boolean;
  onClose: () => void;
  subscribeToStatusDraft?: (listener: (signal: ReviewStatusDraftSignal) => void) => () => void;
  subscribeToSubmissionUpload?: (listener: (submissionId?: string) => void) => () => void;
};

const createId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function stateLabel(state:string){return ({'cos-recovery-required':webMessage('web.ReviewStatusBoardPanel.ca708c39e7c5'),'released':webMessage('web.ReviewStatusBoardPanel.4809fc6e3b38'),'mirror-retry-wait':webMessage('web.ReviewStatusBoardPanel.3b1b3d27f522'),'mirror-recovery-required':webMessage('web.ReviewStatusBoardPanel.67a1dc8ce56b'),'archiving':webMessage('web.ReviewStatusBoardPanel.cefb7e57ecba'),'archive-recovery-required':webMessage('web.ReviewStatusBoardPanel.e617db6908f3')} as Record<string,string>)[state]??remoteState(state,getApplicationSettings().preferences.language);}

function reviewStatusLabel(state: ReviewStatusBoardEntry['state']) {
  const language = getApplicationSettings().preferences.language;
  if (state === 'pending') return language === 'zh' ? webMessage('web.ReviewStatusBoardPanel.7bf25421c6df') : 'Awaiting review';
  return remoteState(state, language);
}

function stateTone(state: string) {
  return ({ pending: 'bg-amber-100 text-amber-800', approved: 'bg-green-100 text-green-700', rejected: 'bg-red-100 text-red-700', archived: 'bg-gray-200 text-gray-700' } as Record<string, string>)[state] ?? 'bg-blue-100 text-blue-700';
}

function isStatusLampState(state: string): state is ReviewStatusBoardEntry['state'] {
  return ['pending', 'approved', 'rejected', 'archived'].includes(state);
}

function displayState(submission: ReviewSubmissionSnapshot, entry?: ReviewStatusBoardEntry): ReviewStatusBoardEntry['state'] {
  // A review lamp is an independent reviewer decision. Publication lifecycle
  // is displayed separately and must never overwrite the saved lamp.
  return entry?.state ?? (isStatusLampState(submission.state) ? submission.state : 'pending');
}

function isPublicationLifecycleState(state: string): boolean {
  return !isStatusLampState(state);
}

/** Historical archive lamps must not be selected for normal release. */
function isHistoricalArchiveCandidate(submission: ReviewSubmissionSnapshot, entry?: ReviewStatusBoardEntry): boolean {
  return submission.archive?.state !== 'completed'
    && (submission.state === 'archived'
      || (submission.state === 'mirrored' && entry?.state === 'archived' && entry.decisionRevisionId === submission.displayRevisionId));
}

function describeError(error: unknown) {
  if (error instanceof ReviewOperationError) {
    const correlation = error.correlationId ? `（关联 ID：${error.correlationId}）` : '';
    const details = error.details.length ? ` ${error.details.join('；')}` : '';
    return `${remoteError(error.code+': '+error.message,getApplicationSettings().preferences.language)}${correlation}${details}`;
  }
  return remoteError(error,getApplicationSettings().preferences.language);
}

function normalizeGate(value: ReviewReleaseGateSnapshot | null | undefined) {
  return value && typeof value.state === 'string' ? value : createIdleReviewReleaseGate();
}

function publishConfirmationFailureMessage(error: unknown): string {
  const code = error instanceof ReviewOperationError ? error.code : error instanceof Error ? error.message : String(error);
  if (code === 'review-release-gate-changed' || code === 'review-release-precheck-stale') {
    return webMessage('web.ReviewStatusBoardPanel.96ad7489417b');
  }
  if (code === 'review-release-lock-conflict') {
    return webMessage('web.ReviewStatusBoardPanel.c6f3e3c4fd7a');
  }
  if (code === 'review-release-decision-anchor-stale') {
    return webMessage('web.ReviewStatusBoardPanel.a3f1edb14da1');
  }
  return webMessage('web.ReviewStatusBoardPanel.536a4d0ac14a',{value0:String(describeError(error))});
}

function recoveryNeedsSavedDecision(submission:ReviewSubmissionSnapshot,entry?:ReviewStatusBoardEntry){return Boolean(submission.recovery&&submission.state==='pending'&&entry?.decisionRecord?.stateVersion!==submission.stateVersion);}

function createEntry(submission: ReviewSubmissionSnapshot, existing?: ReviewStatusBoardEntry): ReviewStatusBoardEntry {
  if (existing) return existing;
  const state = ['pending', 'approved', 'rejected', 'archived'].includes(submission.state)
    ? submission.state as ReviewStatusBoardEntry['state']
    : 'pending';
  return {
    submissionId: submission.submissionId,
    state,
    decisionRevisionId: state === 'pending' ? submission.currentRevisionId : submission.displayRevisionId,
    updatedAt: submission.lastEvent?.occurredAt ?? new Date().toISOString(),
    updatedBy: submission.lastEvent?.actor ?? { principalId: 'system', roles: [] },
    ...(submission.lastEvent?.reason ? { reason: submission.lastEvent.reason } : {}),
  };
}

function ReviewFindingDetails({finding,language}:{finding:ReviewFindingView;language:FeedbackLanguage}) {
  const zh=language==='zh';
  const action:Record<string,string>=zh?{create:'新增',update:'修改',write:'写入',delete:'删除'}:{create:'Create',update:'Update',write:'Write',delete:'Delete'};
  const target=(row:ReviewFindingTarget)=>[row.worldId,row.classCode,...(Array.isArray(row.kindPath)?row.kindPath:[]),row.featureId].filter(Boolean).join(' / ');
  return <>
    {finding.target ? <div className="font-semibold break-words">{target(finding.target)}</div> : null}
    {finding.businessKey ? <div>{zh?webMessage('web.ReviewStatusBoardPanel.b58c76430dad'):'Business key'} · {finding.businessKey}</div> : null}
    <div>{finding.packageId?finding.packageId+'：':''}<RemoteFinding code={finding.code??'REMOTE_DIAGNOSTIC'} message={finding.message} language={language} details={finding}/></div>
    {finding.sourceField&&finding.original ? <div className="mt-1 break-words">
      <div>{[target(finding.sourceField),finding.sourceField.oid,finding.sourceField.path].filter(Boolean).join(' · ')}</div>
      <div>{[finding.original.featureId,finding.original.oid].filter(Boolean).join(' / ')} · {zh?webMessage('web.ReviewStatusBoardPanel.3a5d52612d7e'):'Renamed to'} {finding.original.renamedId}</div>
    </div> : null}
    {finding.code==='BATCH_CONFIGURATION_INVALID'  || finding.code==='CONFIGURATION_INVALID' && finding.message.startsWith('configuration-batch-business-json-invalid:')
      ? <div className="mt-1 break-words">{finding.message}</div> : null}
    {finding.operations?.length ? <ul className="mt-1 list-disc space-y-1 pl-5">{finding.operations.map((row,index)=><li key={index} className="break-words">
      {[row.action&&(action[row.action]??row.action),target(row),row.packageName??row.submissionId,row.packageName&&row.submissionId,row.revisionId].filter(Boolean).join(' · ')}
    </li>)}</ul> : null}
    {(finding.formalTargets??finding.currentTargets)?.map((row,index)=><div key={index} className="break-words">{zh?webMessage('web.ReviewStatusBoardPanel.2af2271c2986'):'Published data'} · {target(row)}</div>)}
    {finding.sourceReleaseId||finding.currentReleaseId ? <div className="mt-1 break-words">
      {[finding.sourceReleaseId&&`${zh?'源基线':'Source baseline'} ${finding.sourceReleaseId}`,finding.currentReleaseId&&`${zh?'当前基线':'Current baseline'} ${finding.currentReleaseId}`].filter(Boolean).join(' · ')}
      {finding.before!==undefined||finding.after!==undefined ? <div>{finding.before?target(finding.before):'—'} → {finding.after?target(finding.after):'—'}</div> : null}
    </div> : null}
    {finding.baselineChanges?.length ? <div className="ml-2 mt-1 space-y-2 border-l border-amber-300 pl-2">{finding.baselineChanges.map((row,index)=><ReviewFindingDetails key={index} finding={row} language={language}/>)}</div> : null}
  </>;
}

function reportView(report: ReviewReleaseControlReport | ReviewPackagePrecheckReport | null, title: string, source='服务端',language:FeedbackLanguage='zh') {
  if (!report) return null;
  const rawFindings = reviewReportFindings(report);
  if(!reviewReportProtocolValid(report))rawFindings.push({code:'REPORT_PROTOCOL_INVALID',severity:'blocker',message:source+webMessage('web.ReviewStatusBoardPanel.82311176aecf')});
  return <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
    <div className="font-semibold">{title}：{remoteState(report.decision??'',language)}</div>
    {rawFindings.length?<div className="cm-bounded-scroll mt-2 space-y-1" tabIndex={0} aria-label={webMessage('web.ReviewStatusBoardPanel.a58b5bbb3660',{value0:String(title)})} onWheel={event=>event.stopPropagation()}>{rawFindings.map((finding,index)=><div key={index} className={finding.severity==='blocker'?'text-red-700':finding.severity==='warning'?'text-amber-700':'text-gray-600'}><ReviewFindingDetails finding={finding} language={language}/></div>)}</div>:<div className="mt-1 text-gray-500">{language==='zh'?webMessage('web.ReviewStatusBoardPanel.5b6c54e2cfd5'):'No blockers or warnings.'}</div>}
  </div>;
}

function progressText(progress: ReviewWorkspaceLoadProgress) {
  if (!progress.totalBytes || progress.completedBytes === undefined) return progress.message;
  return `${progress.message} ${Math.min(100, Math.round((progress.completedBytes / progress.totalBytes) * 100))}%`;
}

export function ReviewStatusBoardPanel({ auth, submissionAdapter, releaseControl, onDownloadRevision, onLoadRevision, onLocalPrecheck, isRevisionCached, onClearRevisionCache, activeWorkspaceSession, onCloseActiveWorkspace, onClose, subscribeToStatusDraft, subscribeToSubmissionUpload }: ReviewStatusBoardPanelProps) {
  const [actor, setActor] = useState<ReviewAuthorizationContext>({ principalId: 'anonymous', roles: [] });
  const [submissions, setSubmissions] = useState<ReviewSubmissionSnapshot[]>([]);
  const [board, setBoard] = useState<ReviewStatusBoardSnapshot | null>(null);
  const [draft, setDraft] = useState<ReviewStatusBoardEntry[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [historicalArchiveSelectedIds, setHistoricalArchiveSelectedIds] = useState<Set<string>>(() => new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [revisionId, setRevisionId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [packageReport, setPackageReport] = useState<ReviewPackagePrecheckReport | null>(null);
  const [releaseReport, setReleaseReport] = useState<ReviewReleaseControlReport | null>(null);
  const [releaseGate, setReleaseGate] = useState<ReviewReleaseGateSnapshot | null>(null);
  const [activeReleaseId, setActiveReleaseId] = useState<string | null>(null);
  const [releaseProgress, setReleaseProgress] = useState<ReviewReleaseProgress | null>(null);
  const [releaseRecoveryEpoch, setReleaseRecoveryEpoch] = useState(0);
  const [loadProgress, setLoadProgress] = useState<ReviewWorkspaceLoadProgress | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingReviewConfirmation | null>(null);
  const [confirmationReason, setConfirmationReason] = useState('');
  const [writeDeleteAcknowledged,setWriteDeleteAcknowledged] = useState(false);
  const recoveredReleaseActorRef = useRef<string | null>(null);

  const detail = submissions.find((submission) => submission.submissionId === detailId) ?? null;
  const detailEntry = detail ? draft.find((entry) => entry.submissionId === detail.submissionId) : undefined;
  const revision = detail?.revisions.find((candidate) => candidate.revisionId === revisionId)
    ?? detail?.revisions.find((candidate) => candidate.revisionId === detail.currentRevisionId)
    ?? null;
  const activeWorkspaceSubmissionId = activeWorkspaceSession?.submissionContext?.submissionId ?? activeWorkspaceSession?.packageId ?? null;
  const activeWorkspaceRevisionId = activeWorkspaceSession?.submissionContext?.revisionId ?? null;
  const detailOwnsActiveWorkspace = Boolean(detail && activeWorkspaceSubmissionId === detail.submissionId);
  const canEditDetailLamp = Boolean(detail && revision && !isHistoricalArchiveCandidate(detail, detailEntry));
  const revisionCached = Boolean(detail && revision && isRevisionCached({ submission: detail, revision }));
  const selectedEntries = useMemo(() => draft.filter((entry) => selectedIds.has(entry.submissionId) && !submissions.some((item) => item.submissionId === entry.submissionId && isHistoricalArchiveCandidate(item, entry))), [draft, selectedIds, submissions]);
  const historicalArchiveCandidates = useMemo(() => submissions.filter((submission) => isHistoricalArchiveCandidate(submission, draft.find((entry) => entry.submissionId === submission.submissionId))), [draft, submissions]);
  const dirty = board ? isReviewStatusBoardDirty({ baseBoardVersion: board.boardVersion, entries: draft }, board) : false;
  const [releaseReportKey,setReleaseReportKey]=useState<string>();
  const [precheckScope,setPrecheckScope]=useState<{key:string;packages:{submissionId:string;packageName:string}[]}|null>(null);

  const priorDetailRevision=useRef<{id:string;current:string}>();
  useEffect(()=>{
    if(!detail){priorDetailRevision.current=undefined;return;}
    const prior=priorDetailRevision.current;
    if(detailOwnsActiveWorkspace&&activeWorkspaceRevisionId){
      setRevisionId(activeWorkspaceRevisionId);
    }else if(prior?.id===detail.submissionId&&prior.current!==detail.currentRevisionId){
      setRevisionId(selected=>selected===prior.current||!detail.revisions.some(r=>r.revisionId===selected)?detail.currentRevisionId:selected);
      setPackageReport(null);
    }
    priorDetailRevision.current={id:detail.submissionId,current:detail.currentRevisionId};
  },[detail,detailOwnsActiveWorkspace,activeWorkspaceRevisionId]);

  const precheckGeneration=useRef(0);
  const hydratedActor=useRef<string>();
  const [publicationReceipts,setPublicationReceipts]=useState<{
    actor:string;request:string;diagnostic?:string;at:number;
  }[]>([]);
  const invalidatePrecheck=useCallback(()=>{precheckGeneration.current++;},[]);
  const selectionVersionKey=releasePrecheckScopeKey(selectedEntries,board?.boardVersion,actor.principalId)+JSON.stringify(selectedEntries.map(entry=>{const row=submissions.find(s=>s.submissionId===entry.submissionId);return [entry.submissionId,row?.currentRevisionId,row?.displayRevisionId,row?.stateVersion];}));
  const recoveryFinalizationPending=selectedEntries.some(entry=>submissions.some(row=>row.submissionId===entry.submissionId&&row.recovery?.finalizationState==='pending'));
  const recoveryNeedsSave=selectedEntries.some(entry=>{const item=submissions.find(row=>row.submissionId===entry.submissionId);return item&&recoveryNeedsSavedDecision(item,entry);});
  const lookup=useReleaseLookup(actor,releaseControl,(record,reply)=>{
    if(['report','progress','failed','stale'].includes(reply.state)){
      precheckGeneration.current++;
      const item={actor:actor.principalId,request:record.command.request.requestId,
        diagnostic:record.diagnosticId,at:Date.now()};
      setPublicationReceipts(rows=>[item,...rows.filter(row=>row.request!==item.request)].slice(0,5));
    }
    if(reply.state==='report' && reply.result){
      const cmd=record.command;
      if(cmd.operation!=='publish-precheck')return;
      setPrecheckScope({key:record.scope,packages:cmd.selectedSubmissionIds.map(submissionId=>({
        submissionId,packageName:submissions.find(s=>s.submissionId===submissionId)?.packageName??submissionId}))});
      setReleaseReport(reply.result);
      setReleaseReportKey(record.scope);
      setReleaseGate(normalizeGate(reply.result.gate));
      setMessage(webMessage('web.publication.recovered'));
    } else if(reply.state==='progress' && reply.release){
      setReleaseGate(normalizeGate(reply.gate));
      setActiveReleaseId(reply.release.releaseId);
      setReleaseProgress(reply.release);
      setMessage(webMessage('web.publication.accepted'));
    } else if(reply.gate)setReleaseGate(reply.gate);
  });
  const {begin:beginLookup,clear:clearLookup,observe,view:original,blocksNew}=lookup;
  const expiry=releaseGate?.state==='awaiting-confirmation'?releaseGate.leaseExpiresAt:undefined;
  const [,refreshExpiry]=useState(0);
  useEffect(()=>{
    const remaining=Date.parse(expiry??'')-Date.now();
    if(!Number.isFinite(remaining) || remaining<=0)return;
    const timer=window.setTimeout(()=>refreshExpiry(n=>n+1),Math.min(remaining+1,2_147_483_647));
    return ()=>window.clearTimeout(timer);
  },[expiry]);
  const publishReady=(!releaseGate?.owner || releaseGate.owner.principalId===actor.principalId) &&
    (!releaseGate?.precheckReportSha256 || releaseGate.precheckReportSha256===releaseReport?.report?.reportSha256) &&
    !original&&!recoveryFinalizationPending&&!recoveryNeedsSave&&releasePrecheckCanPublish({dirty,currentKey:selectionVersionKey,reportKey:releaseReportKey,report:releaseReport,gate:releaseGate});
  useEffect(()=>{
    // Only an identity/lifetime change ends this subscription. Checkboxes never do.
    setPendingConfirmation(null);setWriteDeleteAcknowledged(false);setReleaseGate(null);
    setActiveReleaseId(null);setReleaseProgress(null);setPublicationReceipts([]);
    setPrecheckScope(null);
    setReleaseReport(null);
    setReleaseReportKey(undefined);
    setBusy(previous=>previous==='release-precheck'?null:previous);
    return invalidatePrecheck;
  },[actor.principalId,invalidatePrecheck]);

  const afterFailedRecovery = async (ids:string[]) => {
    precheckGeneration.current++;
    setReleaseReport(null);setPrecheckScope(null);setReleaseReportKey(undefined);
    const refreshed=await refreshList({preserveMessage:true,preserveDraft:draft.filter(row=>!ids.includes(row.submissionId))});
    if(!refreshed)throw Error(webMessage('web.ReviewStatusBoardPanel.1d6f10cd1622'));
  };
  const selectDetail = useCallback((submission: ReviewSubmissionSnapshot) => {
    if (activeWorkspaceSubmissionId && activeWorkspaceSubmissionId !== submission.submissionId) {
      setMessage(webMessage('web.ReviewStatusBoardPanel.a1229f04762f'));
      return;
    }
    // The active package owns its cached verified artifact. Re-selecting its
    // card must focus the detail, never discard that artifact behind the editor.
    if (!activeWorkspaceSubmissionId) onClearRevisionCache?.();
    setDetailId(submission.submissionId);
    setRevisionId(activeWorkspaceSubmissionId === submission.submissionId
      ? (activeWorkspaceRevisionId ?? submission.currentRevisionId)
      : submission.currentRevisionId);
    setPackageReport(null);
  }, [activeWorkspaceRevisionId, activeWorkspaceSubmissionId, onClearRevisionCache]);

  const closeDetail = useCallback(async () => {
    if (detailOwnsActiveWorkspace) {
      setBusy('close-workspace');
      try {
        const closed = await (onCloseActiveWorkspace?.() ?? Promise.resolve(true));
        if (!closed) return;
      } catch (error) {
        setMessage(describeError(error));
        return;
      } finally {
        setBusy(null);
      }
    }
    onClearRevisionCache?.();
    setDetailId(null);
    setRevisionId(null);
    setPackageReport(null);
  }, [detailOwnsActiveWorkspace, onClearRevisionCache, onCloseActiveWorkspace]);

  const refreshList = useCallback(async ({ preserveMessage = false, preserveDraft = [] }: { preserveMessage?: boolean; preserveDraft?: ReviewStatusBoardEntry[] } = {}) => {
    setBusy('refresh');
    if (!preserveMessage) setMessage(null);
    try {
      const session = await auth.getSession();
      if (session.status !== 'authenticated' || !session.principalId) throw new ReviewOperationError({ code: 'authentication-required', message: session.message ?? '请先登录 GitHub 组织身份。' });
      const currentActor = { principalId: session.principalId, roles: session.roles ?? [] };
      const [items, remoteBoard] = await Promise.all([
        submissionAdapter.listSubmissions?.(currentActor) ?? Promise.resolve([]),
        submissionAdapter.getStatusBoard(currentActor),
      ]);
      const remoteById = new Map(remoteBoard.entries.map((entry) => [entry.submissionId, entry]));
      const hydrated = items.map((item) => createEntry(item, remoteById.get(item.submissionId)));
      setActor(currentActor);
      // Recovery belongs to the server.  A manual refresh is an explicit new
      // recovery attempt even when the authenticated principal is unchanged.
      setReleaseRecoveryEpoch((value) => value + 1);
      setSubmissions(items);
      setBoard({ ...remoteBoard, entries: hydrated });
      const preserved = new Map(preserveDraft.map(entry=>[entry.submissionId,entry]));
      setDraft(hydrated.map(entry=>preserved.get(entry.submissionId)??entry));
      const saved=hydratedActor.current!==currentActor.principalId?loadPublication(currentActor.principalId)?.command:undefined;
      hydratedActor.current=currentActor.principalId;
      const resume=saved?.operation==='publish-precheck' && saved.expectedBoardVersion===remoteBoard.boardVersion ?
        saved.selectedSubmissionIds:undefined;
      setSelectedIds((previous) => new Set([...(resume??previous)].filter((id) => items.some((item) => item.submissionId === id && !isHistoricalArchiveCandidate(item, hydrated.find((entry) => entry.submissionId === id))))));
      setHistoricalArchiveSelectedIds((previous) => new Set([...previous].filter((id) => items.some((item) => item.submissionId === id && isHistoricalArchiveCandidate(item, hydrated.find((entry) => entry.submissionId === id))))));
      setDetailId((previous) => previous && items.some((item) => item.submissionId === previous) ? previous : null);
      return true;
    } catch (error) {
      setMessage(describeError(error));
      return false;
    } finally {
      setBusy(null);
    }
  }, [auth, submissionAdapter]);

  const updateDraft = useCallback((submissionId: string, state: ReviewStatusBoardEntry['state'], decisionAction?: ReviewStatusDecisionAction, reason?: string) => {
    const current = draft.find((entry) => entry.submissionId === submissionId);
    const selected = submissions.find((item) => item.submissionId === submissionId);
    if (!current || !selected) return;
    if (!decisionAction) {
      setMessage(webMessage('web.ReviewStatusBoardPanel.719669e55444'));
      return;
    }
    const actionLabel = ({ approve: webMessage('web.ReviewStatusBoardPanel.1e9f2561b7cf'), reject: webMessage('web.ReviewStatusBoardPanel.a20f13e2a0ce'), 'request-changes': webMessage('web.ReviewStatusBoardPanel.d7496aeeb259'), archive: webMessage('web.ReviewStatusBoardPanel.5292ab1a36c5'), reopen: webMessage('web.ReviewStatusBoardPanel.af14a9387c7c') } as Record<string, string>)[decisionAction ?? ''] ?? reviewStatusLabel(state);
    const selectedRevision = selected.revisions.find((item) => item.revisionId === revisionId) ?? selected.revisions.find((item) => item.revisionId === selected.currentRevisionId);
    setConfirmationReason(reason ?? '');
    setPendingConfirmation({
      title: webMessage('web.ReviewStatusBoardPanel.a9d0befce33e',{value0:String(actionLabel)}),
      message: webMessage('web.ReviewStatusBoardPanel.8e65481e2326',{value0:String(actionLabel)}),
      confirmLabel: webMessage('web.ReviewStatusBoardPanel.b92682e5bcb4',{value0:String(actionLabel)}),
      tone: decisionAction === 'reject' || decisionAction === 'request-changes' ? 'rose' : decisionAction === 'approve' ? 'green' : 'orange',
      ...(decisionAction === 'reject' || decisionAction === 'request-changes' ? { reasonLabel: decisionAction === 'reject' ? webMessage('web.ReviewStatusBoardPanel.e3e03e239feb') : webMessage('web.ReviewStatusBoardPanel.34cc8681c181') } : {}),
      onConfirm: (confirmedReason) => {
        const finalReason = confirmedReason.trim() || reason?.trim();
        if ((decisionAction === 'reject' || decisionAction === 'request-changes') && !finalReason) {
          setMessage(webMessage('web.ReviewStatusBoardPanel.19f4436741ad'));
          return;
        }
        setDraft((entries) => entries.map((entry) => entry.submissionId !== submissionId ? entry : {
          ...entry,
          state,
          decisionRevisionId: selectedRevision?.revisionId ?? entry.decisionRevisionId,
          ...(decisionAction ? { decisionAction } : {}),
          ...(finalReason ? { reason: finalReason } : {}),
          updatedAt: new Date().toISOString(),
          updatedBy: actor,
        }));
        // The layer manager and package detail are separate React surfaces.
        // Broadcast only the already-confirmed local draft result so a request
        // from the manager cannot recursively create another confirmation.
        window.dispatchEvent(new CustomEvent('cairn-review-status-draft-applied', {
          detail: { submissionId, state, decisionAction, ...(finalReason ? { reason: finalReason } : {}) },
        }));
        if (!isHistoricalArchiveCandidate(selected, current)) setSelectedIds((previous) => new Set(previous).add(submissionId));
      },
    });
  }, [actor, draft, revisionId, submissions]);

  const saveStatus = useCallback(async () => {
    if (!board || !selectedEntries.length) return;
    setBusy('save-status');
    try {
      const remote = await submissionAdapter.getStatusBoard(actor);
      // Compare two server snapshots. The draft may deliberately select a new
      // immutable revision; that local decision is not a concurrent cloud edit.
      const differences = compareReviewStatusBoards(board.entries, remote.entries).filter((difference) => difference.kind !== 'unchanged');
      const revisionChanges = differences.filter((difference) => difference.kind === 'revision-changed');
      if (revisionChanges.length) {
        setMessage(webMessage('web.ReviewStatusBoardPanel.f40e2a25fed0',{value0:String(revisionChanges.map((difference) => difference.submissionId).join('、'))}));
        return;
      }
      const expectedBoardVersion = remote.boardVersion;
      setConfirmationReason('');
      setPendingConfirmation({
        title: webMessage('web.ReviewStatusBoardPanel.3c3495b78c2e'),
        message: differences.length
          ? webMessage('web.ReviewStatusBoardPanel.2e1910dbf933',{value0:String(differences.map((difference) => `${difference.submissionId}（${difference.kind}）`).join('；')),value1:String(selectedEntries.length)})
          : webMessage('web.ReviewStatusBoardPanel.a01f770edb26',{value0:String(selectedEntries.length)}),
        confirmLabel: webMessage('web.ReviewStatusBoardPanel.e98757c9875d'),
        tone: 'orange',
        onConfirm: async () => {
          setBusy('save-status');
          try {
            await submissionAdapter.saveStatusBoard({
              requestId: createId('status-save'), correlationId: createId('status-correlation'), idempotencyKey: createId('status-idempotency'),
              expectedBoardVersion, entries: selectedEntries, actor, occurredAt: new Date().toISOString(),
            });
            await refreshList({ preserveMessage: true });
            setMessage(webMessage('web.ReviewStatusBoardPanel.0585840504fe'));
          } catch (error) {
            setMessage(describeError(error));
          } finally {
            setBusy(null);
          }
        },
      });
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(null);
    }
  }, [actor, board, refreshList, selectedEntries, submissionAdapter]);

  const loadWorkspace = useCallback(async () => {
    if (!detail || !revision) return;
    if (!isRevisionCached({ submission: detail, revision })) {
      setMessage(webMessage('web.ReviewStatusBoardPanel.b86cf41e8d72'));
      return;
    }
    setBusy('load');
    setLoadProgress({ stage: 'requesting-download', message: webMessage('web.ReviewStatusBoardPanel.62ac0505edaf') });
    try {
      const loaded=await onLoadRevision({ submission: detail, revision }, setLoadProgress);
      if(loaded===false){setMessage(webMessage('web.ReviewStatusBoardPanel.062734974411'));return;}
      setMessage(webMessage('web.ReviewStatusBoardPanel.d47dfe65e7b4'));
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setLoadProgress(null);
      setBusy(null);
    }
  }, [detail, isRevisionCached, onLoadRevision, revision]);

  const downloadRevision = useCallback(async () => {
    if (!detail || !revision) return;
    setBusy('download');
    setLoadProgress({ stage: 'requesting-download', message: webMessage('web.ReviewStatusBoardPanel.62ac0505edaf') });
    try {
      await onDownloadRevision({ submission: detail, revision }, setLoadProgress);
      setMessage(webMessage('web.ReviewStatusBoardPanel.b8d31edfa3db'));
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setLoadProgress(null);
      setBusy(null);
    }
  }, [detail, onDownloadRevision, revision]);

  const packagePrecheck = useCallback(async () => {
    if (!detail || !revision) return;
    if (!isRevisionCached({ submission: detail, revision })) {
      setMessage(webMessage('web.ReviewStatusBoardPanel.19de3d1fae3a'));
      return;
    }
    setBusy('package-precheck');
    setPackageReport(null);
    try {
      setPackageReport(await onLocalPrecheck({ submission: detail, revision }));
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(null);
    }
  }, [detail, isRevisionCached, onLocalPrecheck, revision]);

  const refreshGate = useCallback(async () => {
    setConfirmationReason('');
    setPendingConfirmation({
      title: webMessage('web.ReviewStatusBoardPanel.1bf1aa0ba73c'),
      message: webMessage('web.ReviewStatusBoardPanel.8eb65f2b74a9'),
      confirmLabel: webMessage('web.ReviewStatusBoardPanel.27057e62aed7'),
      tone: 'blue',
      onConfirm: async () => {
        setBusy('gate');
        try {
          const gate = normalizeGate(await releaseControl.getReleaseGate(actor));
          setReleaseGate(gate);
          if (gate.releaseId && ['queueing', 'running', 'mirroring'].includes(gate.state)) {
            setActiveReleaseId(gate.releaseId);
            setReleaseProgress({ releaseId: gate.releaseId, state: gate.state });
          }
        } catch (error) {
          setMessage(describeError(error));
        } finally {
          setBusy(null);
        }
      },
    });
  }, [actor, releaseControl]);

  const releasePrecheck = useCallback(async (resume?:OriginalPublication) => {
    if (blocksNew || !board || !selectedEntries.length) return;
    if(recoveryFinalizationPending){setMessage(webMessage('web.ReviewStatusBoardPanel.3fd39d376198'));return;}
    if(recoveryNeedsSave){setMessage(webMessage('web.ReviewStatusBoardPanel.14f2c9dcbaee'));return;}
    if (dirty) {
      setMessage(webMessage('web.ReviewStatusBoardPanel.cdaececda4ba'));
      return;
    }
    const approved = selectedEntries.find((entry) => entry.state === 'approved' && entry.decisionRevisionId);
    const owner = approved && submissions.find((item) => item.submissionId === approved.submissionId);
    if (!approved || !owner) { setMessage(webMessage('web.ReviewStatusBoardPanel.6fa8743f3d49')); return; }
    const generation=++precheckGeneration.current;
    const key=selectionVersionKey;
    setPrecheckScope({key,packages:selectedEntries.map(entry=>({submissionId:entry.submissionId,packageName:submissions.find(item=>item.submissionId===entry.submissionId)?.packageName??entry.submissionId}))});
    setReleaseReport(null);
    setReleaseReportKey(undefined);
    setMessage(null);
    setBusy('release-precheck');
    let saved:OriginalPublication|undefined;
    try {
      const gate = normalizeGate(await releaseControl.getReleaseGate(actor));
      if(generation!==precheckGeneration.current)return;
      setReleaseGate(gate);
      const canReplace=gate.owner?.principalId===actor.principalId&&['prechecking','awaiting-confirmation'].includes(gate.state);
      if(isReviewReleaseGateLeaseActive(gate)&&!canReplace){setMessage(webMessage('web.ReviewStatusBoardPanel.05d191fade79'));return;}
      if (isReviewReleaseGateLeaseExpired(gate)) setMessage(null);
      const remote = await submissionAdapter.getStatusBoard(actor);
      if(generation!==precheckGeneration.current)return;
      const differences = compareReviewStatusBoards(draft, remote.entries).filter((difference) => difference.kind !== 'unchanged');
      if (remote.boardVersion !== board.boardVersion || differences.length) {
        const revisionChanges = differences.filter((difference) => difference.kind === 'revision-changed');
        if (revisionChanges.length) {
          setMessage(webMessage('web.ReviewStatusBoardPanel.6a33eb3d7957',{value0:String(revisionChanges.map((difference) => difference.submissionId).join('、'))}));
        } else {
          setMessage(webMessage('web.ReviewStatusBoardPanel.86bd578bc683',{value0:String(differences.map((difference) => `${difference.submissionId}:${difference.kind}`).join('；') || '版本号变化')}));
        }
        return;
      }
      const prior=resume?.command;
      if(resume && (prior?.operation!=='publish-precheck'||resume.scope!==key||gate.state!=='prechecking'||
          gate.attemptId!==releaseGate?.attemptId||gate.gateVersion!==releaseGate.gateVersion||!canReplace||
          isReviewReleaseGateLeaseExpired(gate))){
        setMessage(webMessage('web.publication.stale'));return;
      }
      // A continued batch is an explicit write, with a fresh delivery/request
      // identity. Keep its domain idempotency key to reuse the same Gate.
      const request:ReviewReleaseControlRequest=prior?.operation==='publish-precheck'
        ? {precheckProtocol:'pending-v2',selectedSubmissionIds:prior.selectedSubmissionIds,
           expectedBoardVersion:prior.expectedBoardVersion,replaceAttemptId:prior.replaceAttemptId,
           request:{...prior.request,requestId:createId('release-precheck'),correlationId:createId('release-correlation'),
             occurredAt:new Date().toISOString()}}
        : {precheckProtocol:'pending-v2' as const,replaceAttemptId:canReplace?gate.attemptId??undefined:undefined,selectedSubmissionIds:selectedEntries.map(entry=>entry.submissionId),expectedBoardVersion:board.boardVersion,request:{requestId:createId('release-precheck'),correlationId:createId('release-correlation'),idempotencyKey:createId('release-idempotency'),submissionId:owner.submissionId,targetRevisionId:approved.decisionRevisionId!,expectedStateVersion:owner.stateVersion,action:'publish' as const,occurredAt:new Date().toISOString(),actor}};
      saved=beginLookup({command:{operation:'publish-precheck',...request},scope:key,started:Date.now()});
      const result=await releaseControl.runReleasePrecheck(request,actor);
      if(generation!==precheckGeneration.current)return;
      setReleaseReport(result);setReleaseReportKey(key);setReleaseGate(normalizeGate(result.gate));
      if(result.decision==='pending')observe(saved);
      else {
        clearLookup(saved);
        setMessage(result.decision==='ready'?webMessage('web.ReviewStatusBoardPanel.fec118117c05'):null);
      }
    } catch (error) {
      if(generation!==precheckGeneration.current)return;
      const record=saved&&pendingPublication(saved,error);
      if(record)observe(record);
      else {if(saved)clearLookup(saved);setMessage(describeError(error));}
    } finally {
      if(generation===precheckGeneration.current)setBusy(null);
    }
  }, [blocksNew,beginLookup,observe,clearLookup,releaseGate,actor, board, recoveryFinalizationPending, recoveryNeedsSave, dirty, draft, releaseControl, selectedEntries, selectionVersionKey, submissionAdapter, submissions]);

  const publish = useCallback(async () => {
    if (!releaseReport?.gate?.attemptId || !releaseReport.report?.reportSha256 || !publishReady) return;
    if(releaseGate&&isReviewReleaseGateLeaseExpired(releaseGate)){setMessage(webMessage('web.ReviewStatusBoardPanel.30bbf63cdec6'));return;}
    const approved = selectedEntries.find((entry) => entry.state === 'approved' && entry.decisionRevisionId);
    const owner = approved && submissions.find((item) => item.submissionId === approved.submissionId);
    if (!approved || !owner) return;
    const needsWriteDeleteConfirmation=releaseReport.report.requiresWriteDeleteConfirmation;
    const writeDeleteFindings=reviewReportFindings(releaseReport).filter(finding=>finding.code==='BATCH_UPDATE_DELETE_CONFLICT');
    if(needsWriteDeleteConfirmation&&!writeDeleteFindings.length){
      setMessage(webMessage('web.ReviewStatusBoardPanel.ee869ea21016'));
      return;
    }
    setConfirmationReason('');
    setWriteDeleteAcknowledged(false);
    setPendingConfirmation({
      title: webMessage('web.ReviewStatusBoardPanel.e449488f04d4'),
      releaseConfirmation:true,
      ...(needsWriteDeleteConfirmation?{writeDeleteFindings}:{}),
      message: webMessage('web.ReviewStatusBoardPanel.1ff747514cae'),
      confirmLabel: webMessage('web.ReviewStatusBoardPanel.c8f73143f3b8'),
      tone: 'green',
      onConfirm: async () => {
        if(!releaseGate||isReviewReleaseGateLeaseExpired(releaseGate)){
          setMessage(webMessage('web.ReviewStatusBoardPanel.30bbf63cdec6'));return;
        }
        setBusy('publish');
        setMessage(null);
        const generation=++precheckGeneration.current;
        const command:ReviewReleaseConfirmationRequest={
            attemptId: releaseReport.gate!.attemptId!, expectedGateVersion: releaseReport.gate!.gateVersion,
            precheckReportSha256: releaseReport.report!.reportSha256!,
            ...(needsWriteDeleteConfirmation?{acceptedWriteDeleteReportSha256:releaseReport.report!.reportSha256!}:{}),
            request: { requestId: createId('publish'), correlationId: createId('publish-correlation'), idempotencyKey: createId('publish-idempotency'), submissionId: owner.submissionId, targetRevisionId: approved.decisionRevisionId!, expectedStateVersion: owner.stateVersion, action: 'publish', occurredAt: new Date().toISOString(), actor },
        };
        const saved=beginLookup({command:{...command,operation:'publish-confirm'},scope:selectionVersionKey,started:Date.now()});
        try {
          const result=await releaseControl.confirmRelease(command,actor);
          if(generation!==precheckGeneration.current)return;
          clearLookup(saved);
          setReleaseReport(result);
          setReleaseGate(normalizeGate(result.gate));
          if(result.decision==='stale'){
            setMessage(webMessage('web.ReviewStatusBoardPanel.2a810c024dc9'));
            return;
          }
          if (result.release?.releaseId) {
            setActiveReleaseId(result.release.releaseId);
            setReleaseProgress({ releaseId: result.release.releaseId, state: result.release.state ?? 'queueing' });
          }
          setMessage(webMessage('web.ReviewStatusBoardPanel.0ffbbaf02335'));
          await refreshList({ preserveMessage: true });
        } catch (error) {
          if(generation!==precheckGeneration.current)return;
          setReleaseReport(null);
          setReleaseReportKey(undefined);
          const pending=pendingPublication(saved,error);
          if(pending){observe(pending);return;}
          clearLookup(saved);
          try {
            const gate=normalizeGate(await releaseControl.getReleaseGate(actor));
            if(generation===precheckGeneration.current)setReleaseGate(gate);
          } catch { /* A failed read cannot assert an idle Gate. */ }
          if(generation===precheckGeneration.current)setMessage(publishConfirmationFailureMessage(error));
        } finally {
          if(generation===precheckGeneration.current)setBusy(null);
        }
      },
    });
  }, [actor, beginLookup, clearLookup, observe, selectionVersionKey, publishReady, refreshList, releaseControl, releaseGate, releaseReport, selectedEntries, submissions]);

  const openPublicReleaseRecord = useCallback(() => {
    window.dispatchEvent(new CustomEvent('ria:open-public-release-record'));
  }, []);

  const waitForArchiveReconciliation = useCallback(async (reconciliationId: string) => {
    for (let attempt = 0; attempt < 180; attempt += 1) {
      const progress = await releaseControl.getArchiveReconciliationProgress(reconciliationId, actor);
      const detail = [
        progress.candidateCount ? `审核包：${progress.candidateCount}` : null,
        progress.jobId ? `任务：${progress.jobId}` : null,
      ].filter(Boolean).join(' · ');
      if (progress.state === 'completed') {
        setMessage(webMessage('web.ReviewStatusBoardPanel.751e60a4a77f',{value0:String(detail ? ` ${detail}` : '')}));
        await refreshList({ preserveMessage: true });
        openPublicReleaseRecord();
        return;
      }
      if (progress.state === 'recovery-required') {
        setMessage(webMessage('web.ReviewStatusBoardPanel.470184d64013',{value0:String(progress.error ?? detail)}));
        await refreshList({ preserveMessage: true });
        return;
      }
      setMessage(webMessage('web.ReviewStatusBoardPanel.f82568156289',{value0:String(progress.state === 'queued' ? '等待归档 Worker' : '复制并校验归档副本'),value1:String(detail ? ` ${detail}` : '')}));
      await new Promise<void>((resolve) => window.setTimeout(resolve, 2_000));
    }
    setMessage(webMessage('web.ReviewStatusBoardPanel.b20e93c5edf8',{value0:String(reconciliationId)}));
  }, [actor, openPublicReleaseRecord, refreshList, releaseControl]);

  const reconcileHistoricalArchives = useCallback(() => {
    const selectedSubmissionIds = [...historicalArchiveSelectedIds];
    if (!selectedSubmissionIds.length) return;
    setConfirmationReason('');
    setPendingConfirmation({
      title: webMessage('web.ReviewStatusBoardPanel.302b72df3538'),
      message: webMessage('web.ReviewStatusBoardPanel.b7274f9377f8',{value0:String(selectedSubmissionIds.length)}),
      confirmLabel: webMessage('web.ReviewStatusBoardPanel.6f433bc63e5b'),
      tone: 'orange',
      onConfirm: async () => {
        setBusy('archive-reconciliation');
        try {
          const precheck = await releaseControl.runArchiveReconciliationPrecheck({ selectedSubmissionIds }, actor);
          if (precheck.decision !== 'ready' || !precheck.plan) {
            const details = precheck.blockers?.map((blocker) => `${blocker.submissionId}：${blocker.code}`).join('；') ?? '未生成可确认的迁移计划。';
            setMessage(webMessage('web.ReviewStatusBoardPanel.e2c8c3f57f60',{value0:String(details)}));
            return;
          }
          setConfirmationReason('');
          setPendingConfirmation({
            title: webMessage('web.ReviewStatusBoardPanel.0b33748a3ac7'),
            message: webMessage('web.ReviewStatusBoardPanel.09ec2c07b5fa',{value0:String(precheck.plan.candidateCount)}),
            confirmLabel: webMessage('web.ReviewStatusBoardPanel.ecad1967f5c6'),
            tone: 'orange',
            onConfirm: async () => {
              setBusy('archive-reconciliation');
              try {
                const queued = await releaseControl.confirmArchiveReconciliation(precheck.plan!, actor);
                setMessage(webMessage('web.ReviewStatusBoardPanel.1f7af0fcf8fe'));
                await waitForArchiveReconciliation(queued.reconciliationId);
              } catch (error) {
                setMessage(describeError(error));
              } finally {
                setBusy(null);
              }
            },
          });
        } catch (error) {
          setMessage(describeError(error));
        } finally {
          setBusy(null);
        }
      },
    });
  }, [actor, historicalArchiveSelectedIds, releaseControl, waitForArchiveReconciliation]);

  useEffect(() => { void refreshList(); }, [refreshList]);
  // A release is server-owned.  Recover a non-terminal release from the
  // authorized feed after refresh/re-entry instead of trusting prior React
  // state or a browser-storage key.
  useEffect(() => {
    let cancelled = false;
    const recoveryKey = `${actor.principalId}:${releaseRecoveryEpoch}`;
    if (actor.principalId === 'anonymous' || recoveredReleaseActorRef.current === recoveryKey || !submissionAdapter.getReleaseFeed) return undefined;
    recoveredReleaseActorRef.current = recoveryKey;
    const generation=precheckGeneration.current;
    void Promise.all([
      submissionAdapter.getReleaseFeed(actor, 10),
      releaseControl.getReleaseGate(actor),
    ]).then(([items, gateValue]) => {
      if (cancelled || generation!==precheckGeneration.current) return;
      const gate = normalizeGate(gateValue);
      setReleaseGate(gate);
      const activeFromGate = gate.releaseId && ['queueing', 'running', 'mirroring'].includes(gate.state)
        ? { releaseId: gate.releaseId, state: gate.state } : null;
      const pending = items.find((item) => ['queued','running','released','cos-recovery-required','mirror-pending','mirroring','mirror-retry-wait','mirror-recovery-required','archive-pending','archiving','archive-recovery-required'].includes(item.state));
      const saved=pendingBrowse();
      const recovered = activeFromGate ?? pending ?? (saved?{releaseId:saved,state:'unknown'}:null);
      if (recovered) {
        setActiveReleaseId(recovered.releaseId);
        setReleaseProgress({ releaseId: recovered.releaseId, state: recovered.state });
      }
    }).catch((error) => {
      if (cancelled || generation!==precheckGeneration.current) return;
      recoveredReleaseActorRef.current = null;
      setMessage(describeError(error));
    });
    return () => { cancelled = true; };
  }, [actor, releaseControl, releaseRecoveryEpoch, submissionAdapter]);
  useEffect(() => subscribeToStatusDraft?.((signal) => updateDraft(signal.submissionId, signal.state, signal.decisionAction, signal.reason)), [subscribeToStatusDraft, updateDraft]);
  useEffect(() => subscribeToSubmissionUpload?.(() => { void refreshList(); }), [refreshList, subscribeToSubmissionUpload]);
  useEffect(() => {
    if (!activeReleaseId || !releaseControl.getReleaseProgress) return;
    let cancelled = false;
    let timer:number|undefined;
    const poll = async () => {
      try {
        const progress = await releaseControl.getReleaseProgress!(activeReleaseId, actor);
        if (cancelled || progress.releaseId!==activeReleaseId) return;
        if(progress.browse?.required&&progress.state!=='completed')rememberRelease(activeReleaseId);
        else if(!progress.browse?.required&&pendingBrowse()===activeReleaseId)rememberRelease(null);
        setReleaseProgress(progress);
        if(['completed','rebase-required','cancelled','infrastructure-failed','failed'].includes(progress.state))return;
      } catch (error) {
        if(cancelled)return;
        const status=(error as {status?:number})?.status;
        if(status===401||status===403){setReleaseProgress(null);setActiveReleaseId(null);return;}
        setReleaseProgress((previous) => previous ? { ...previous, error: describeError(error) } : { releaseId: activeReleaseId, state: 'unknown', error: describeError(error) });
        if(status===429)return;
      }
      if(!cancelled)timer=window.setTimeout(()=>void poll(),5000);
    };
    void poll();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [activeReleaseId, actor, releaseControl, releaseRecoveryEpoch]);

  const resumeCosArchive=()=>{
    if(!activeReleaseId||!submissionAdapter.reconcileReleaseArchive)return;
    const releaseId=activeReleaseId;
    setPendingConfirmation({title:webMessage('web.ReviewStatusBoardPanel.9e294a58bde2'),message:webMessage('web.ReviewStatusBoardPanel.1491328d11d7',{value0:String(releaseId)}),confirmLabel:webMessage('web.ReviewStatusBoardPanel.b9ce222cc9f9'),onConfirm:async()=>{
      setBusy('cos-archive-recovery');
      try{await submissionAdapter.reconcileReleaseArchive!(releaseId,actor);setMessage(webMessage('web.ReviewStatusBoardPanel.31fad5c9361b'));}
      catch(error){setMessage(describeError(error));}
      finally{setBusy(null);}
    }});
  };

  return <>
    <DraggablePanel id="review-status-board" inWorkspaceSidebar defaultPosition={{ x: 28, y: 132 }} zIndex={REVIEW_LAYER.panel} constrainExpandedToViewport>
      <div className="w-[430px] max-h-[74vh] overflow-auto rounded-2xl border border-gray-200 bg-white shadow-xl" data-draggable-proxy-close="true">
        <div className="cm-panel-title-bar flex items-start justify-between border-b border-gray-200 px-5 py-4"><div><h2 className="text-xl font-bold text-gray-900" data-draggable-title>{webMessage('web.ReviewStatusBoardPanel.01c2192516f1')}</h2><p className="mt-1 text-sm text-gray-500">{webMessage('web.ReviewStatusBoardPanel.29d4b8fa7d0e')}</p></div><button type="button" data-draggable-close className="sr-only" aria-label={webMessage('web.ReviewStatusBoardPanel.3fd47edce45b')} onClick={onClose} /></div>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2"><AppButton onClick={() => void refreshGate()} disabled={busy !== null} className="justify-center rounded-xl bg-gray-100 px-3 py-2 text-sm text-gray-700 hover:bg-gray-200"><ShieldCheck className="h-4 w-4" />{webMessage('web.ReviewStatusBoardPanel.1bf1aa0ba73c')}</AppButton><AppButton onClick={openPublicReleaseRecord} disabled={busy !== null} className="justify-center rounded-xl bg-gray-100 px-3 py-2 text-sm text-gray-700 hover:bg-gray-200"><FileText className="h-4 w-4" />{webMessage('web.ReviewStatusBoardPanel.9f1a4461a7ef')}</AppButton><AppButton onClick={() => void refreshList()} disabled={busy !== null} className="justify-center rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-700 hover:bg-blue-100"><RefreshCw className="h-4 w-4" />{webMessage('web.ReviewStatusBoardPanel.e28be7098db1')}</AppButton><div className="rounded-xl bg-gray-50 px-3 py-2 text-center text-sm text-gray-600">{webMessage('web.ReviewStatusBoardPanel.303cb3df504e')}{releaseGate ? (isReviewReleaseGateLeaseExpired(releaseGate) ? webMessage('web.ReviewStatusBoardPanel.2fe0e3339ac4') : stateLabel(releaseGate.state)) : webMessage('web.ReviewStatusBoardPanel.3b3307980018')}{webMessage('web.ReviewStatusBoardPanel.7aed13a3b946')}{selectedEntries.length}{historicalArchiveSelectedIds.size ? webMessage('web.ReviewStatusBoardPanel.91e5497eff28',{value0:String(historicalArchiveSelectedIds.size)}) : ''}</div></div>
          {message ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</div> : null}
          <div className="flex items-center justify-between"><h3 className="font-semibold text-gray-900">{webMessage('web.ReviewStatusBoardPanel.34ff634ef4ae')}</h3><div className="flex gap-3 text-sm"><button type="button" className="text-blue-600 hover:underline" onClick={() => setSelectedIds(new Set(submissions.filter((item) => !isHistoricalArchiveCandidate(item, draft.find((entry) => entry.submissionId === item.submissionId))).map((item) => item.submissionId)))}>{webMessage('web.ReviewStatusBoardPanel.027a85b1f045')}</button><button type="button" className="text-gray-500 hover:underline" onClick={() => { setSelectedIds(new Set()); setHistoricalArchiveSelectedIds(new Set()); }}>{webMessage('web.ReviewStatusBoardPanel.a3c974892464')}</button></div></div>
          <div className="cm-bounded-scroll space-y-2" tabIndex={0} aria-label={webMessage('web.ReviewStatusBoardPanel.19bc14b9fda7')} onWheel={event=>event.stopPropagation()}>{submissions.map((submission) => {
            const entry = draft.find((item) => item.submissionId === submission.submissionId);
            const shownState = displayState(submission, entry);
            const historical = isHistoricalArchiveCandidate(submission, entry);
            const checked = historical ? historicalArchiveSelectedIds.has(submission.submissionId) : selectedIds.has(submission.submissionId);
            const detailOpen = detail?.submissionId === submission.submissionId;
            return <div key={submission.submissionId} className="space-y-2"><button type="button" aria-current={detailOpen?'true':undefined} data-review-package={submission.submissionId} onClick={() => selectDetail(submission)} className={`cm-review-package w-full rounded-2xl border p-3 text-left ${historical ? 'border-amber-300 bg-amber-50 hover:border-amber-500' : 'border-blue-200 bg-blue-50 hover:border-blue-400'}`}><div className="flex gap-3"><input aria-label={`${historical ? '选择历史归档整理' : '选择发布'} ${submission.packageName}`} type="checkbox" checked={checked} onClick={(event) => event.stopPropagation()} onChange={() => {
              if (historical) setHistoricalArchiveSelectedIds((previous) => { const next = new Set(previous); if (next.has(submission.submissionId)) next.delete(submission.submissionId); else next.add(submission.submissionId); return next; });
              else setSelectedIds((previous) => { const next = new Set(previous); if (next.has(submission.submissionId)) next.delete(submission.submissionId); else next.add(submission.submissionId); return next; });
            }} /><div className="min-w-0 flex-1"><div className="cm-review-package-title font-semibold text-gray-900" title={submission.packageName}>{submission.packageName}</div><div className="mt-1 flex flex-wrap items-center justify-end gap-2"><span aria-hidden={!detailOpen} className={`cm-review-detail-indicator shrink-0 rounded px-1 py-0.5 text-xs ${detailOpen?'': 'invisible'}`}>{webMessage('web.ReviewStatusBoardPanel.f97ea7e91d1c')}</span><span className={`shrink-0 rounded-full px-2 py-1 text-xs ${historical ? 'bg-amber-100 text-amber-800' : stateTone(shownState)}`}>{historical ? webMessage('web.ReviewStatusBoardPanel.0153673d4f36') : reviewStatusLabel(shownState)}</span></div><div className="mt-1 text-xs text-gray-500">{submission.submissionId}</div>{recoveryNeedsSavedDecision(submission,entry)?<p className="text-xs text-amber-700">{webMessage('web.ReviewStatusBoardPanel.4188ae43128e')}</p>:null}<div className="mt-2 text-xs text-gray-600">{webMessage('web.ReviewStatusBoardPanel.0bb68644a0c9')}{entry?.decisionRevisionId ?? '未选择'}{webMessage('web.ReviewStatusBoardPanel.f9810f5dff30')}{submission.revisions.length}{webMessage('web.ReviewStatusBoardPanel.304005037358')}</div>{historical ? <div className="mt-2 text-xs text-amber-800">{webMessage('web.ReviewStatusBoardPanel.a84d9fff2d4d')}</div> : isPublicationLifecycleState(submission.state) ? <div className="mt-2 text-xs text-amber-700">{webMessage('web.ReviewStatusBoardPanel.7257059eb4ec')}{stateLabel(submission.state)}{webMessage('web.ReviewStatusBoardPanel.cdf0244af454')}</div> : null}</div></div></button></div>;
          })}</div>
          {historicalArchiveCandidates.length ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3"><div className="flex items-center justify-between gap-2"><div><div className="font-semibold text-amber-900">{webMessage('web.ReviewStatusBoardPanel.3e41d0595756')}</div><p className="mt-1 text-xs text-amber-800">{webMessage('web.ReviewStatusBoardPanel.55401d149aab')}</p></div><span className="text-xs text-amber-800">{webMessage('web.ReviewStatusBoardPanel.c7ea8fc7d9ee')}{historicalArchiveCandidates.length}</span></div><div className="mt-2 flex items-center justify-between"><button type="button" className="text-xs text-amber-900 underline" onClick={() => setHistoricalArchiveSelectedIds(new Set(historicalArchiveCandidates.map((item) => item.submissionId)))}>{webMessage('web.ReviewStatusBoardPanel.44ab91b6484d')}</button><AppButton disabled={!historicalArchiveSelectedIds.size || busy !== null || !actor.roles.includes('maintainer')} onClick={reconcileHistoricalArchives} className="justify-center rounded-xl bg-amber-600 px-3 py-2 text-xs text-white hover:bg-amber-700 disabled:bg-amber-300"><Archive className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.b1209a4e5076')}</AppButton></div>{!actor.roles.includes('maintainer') ? <p className="mt-2 text-xs text-amber-800">{webMessage('web.ReviewStatusBoardPanel.c3b6ca86255a')}</p> : null}</div> : null}
          <FailedSubmissionRecovery ids={submissions.filter(item=>item.state==='failed'&&selectedIds.has(item.submissionId)).map(item=>item.submissionId)} actor={actor} control={releaseControl} disabled={busy!==null} label={webMessage('web.ReviewStatusBoardPanel.5f81d20c328d')} showWhenEmpty observed={submissions} onWorking={active=>setBusy(active?'failed-recovery':null)} onRecovered={afterFailedRecovery}/>
          <div className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-3"><AppButton disabled={!selectedEntries.length || recoveryFinalizationPending || busy !== null} onClick={() => void saveStatus()} className="justify-center rounded-xl bg-orange-600 px-2 py-2 text-xs text-white hover:bg-orange-700 disabled:bg-orange-300"><CheckCircle2 className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.e98757c9875d')}</AppButton><AppButton disabled={blocksNew || !selectedEntries.length || dirty || recoveryNeedsSave || recoveryFinalizationPending || busy !== null} onClick={() => void releasePrecheck()} className="justify-center rounded-xl bg-blue-600 px-2 py-2 text-xs text-white hover:bg-blue-700 disabled:bg-blue-300"><ClipboardCheck className="h-3.5 w-3.5" />{original?webMessage('web.publication.restart'):webMessage('web.ReviewStatusBoardPanel.5fbee954c904')}</AppButton><AppButton disabled={!publishReady || busy !== null} onClick={() => void publish()} className="justify-center rounded-xl bg-green-600 px-2 py-2 text-xs text-white hover:bg-green-700 disabled:bg-green-300"><Send className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.b61f333b91b2')}</AppButton></div>
          {recoveryNeedsSave?<p className="text-xs text-amber-700">{webMessage('web.ReviewStatusBoardPanel.cd0e3de7eec9')}</p>:null}
          {dirty ? <p className="text-xs text-amber-700">{webMessage('web.ReviewStatusBoardPanel.83cd465dd8a3')}</p> : null}
          {original?<section data-publication-status={original.state} aria-live="polite" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:bg-amber-950 dark:text-amber-50">
            <b>{({
              report:()=>webMessage('web.publication.recovered'),
              progress:()=>webMessage('web.publication.accepted'),
              queueing:()=>webMessage('web.publication.queueing'),
              checking:()=>webMessage('web.publication.checking'),
              continue:()=>webMessage('web.publication.continue'),
              failed:()=>webMessage('web.publication.failed'),
              stale:()=>webMessage('web.publication.stale'),
              unknown:()=>webMessage('web.publication.unknown'),
              conflict:()=>webMessage('web.publication.conflict'),
              denied:()=>webMessage('web.publication.denied'),
            })[original.state]()}</b>
            {original.at?<p>{webMessage('web.publication.checked')} {new Date(original.at).toLocaleTimeString()}</p>:null}
            <div className="break-all select-text">{original.details} {original.record.diagnosticId}</div>
            {original.running?<p>{webMessage('web.publication.wait')}</p>:null}
            <div className="mt-2 flex gap-2 flex-wrap">
              {original.state!=='denied'?<AppButton disabled={original.running||!!busy}
                onClick={()=>observe(original.record,true)} className="rounded-lg border px-2 py-1">
                {webMessage(original.record.command.operation==='publish-precheck'?'web.publication.queryCheck':'web.publication.queryPublish')}
              </AppButton>:null}
              {original.state==='continue'?<AppButton disabled={original.record.scope!==selectionVersionKey||dirty||!!busy||original.running}
                className="rounded-lg bg-blue-600 px-2 py-1 text-white" onClick={()=>void releasePrecheck(original.record)}>
                {webMessage('web.publication.resume')}
              </AppButton>:null}
            </div>
          </section>:null}
          {publicationReceipts.length && publicationReceipts[0].actor===actor.principalId && original?.state!=='denied'?
            <details className="text-xs" data-publication-history>
              <summary>{webMessage('web.publication.history')}</summary>
              {publicationReceipts.map(item=><p key={item.request} className="select-text break-all">
                {new Date(item.at).toLocaleString()} · {item.request} {item.diagnostic}</p>)}
            </details>:null}
          {precheckScope?<section data-review-precheck-scope className="rounded border border-gray-200 p-3 text-xs">
            <div role="status" className="font-semibold">{busy==='release-precheck'?webMessage('web.ReviewStatusBoardPanel.0218084a6cd9'):webMessage('web.ReviewStatusBoardPanel.e0f2a9443187')} · {precheckScope.packages.length}{webMessage('web.ReviewStatusBoardPanel.883cf1c0dad2')}</div>
            <p className="mt-1 break-words" title={precheckScope.packages.map(item=>`${item.packageName}（${item.submissionId}）`).join('、')}>{webMessage('web.ReviewStatusBoardPanel.1982b45fd44a')}{precheckScope.packages.slice(0,3).map(item=>item.packageName).join('、')}{precheckScope.packages.length>3?'……':''}</p>
            {precheckScope.key!==selectionVersionKey?<p className="mt-1 text-amber-700">{webMessage('web.ReviewStatusBoardPanel.a6c6983288a3')}</p>:null}
            {expiry&&Number.isFinite(Date.parse(expiry))?<p data-release-expiry>{webMessage('web.publication.expiry')} {new Date(expiry).toLocaleString()}</p>:null}
            {releaseGate&&isReviewReleaseGateLeaseExpired(releaseGate)?<p className="mt-1 text-amber-700">{webMessage('web.ReviewStatusBoardPanel.45dd3e3aa947')}</p>:null}
          </section>:null}
          {reportView(releaseReport, '发布前检查报告','服务端',getApplicationSettings().preferences.language)}
        </div>
      </div>
    </DraggablePanel>
    {detail ? (
      <DraggablePanel id="review-package-detail" inWorkspaceSidebar revealInWorkspaceSidebar defaultPosition={{ x: 900, y: 132 }} zIndex={REVIEW_LAYER.packageDetail} constrainExpandedToViewport>
        <div className="w-[390px] max-h-[74vh] overflow-auto rounded-2xl border border-gray-200 bg-white p-4 shadow-xl" data-draggable-proxy-close="true">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-xl font-bold text-gray-900" data-draggable-title>{webMessage('web.ReviewStatusBoardPanel.1e715c396cd8')}</h3>
              <p className="mt-1 text-sm text-gray-500">{detail.submissionId}</p>
            </div>
            <button type="button" data-draggable-close className="sr-only" aria-label={webMessage('web.ReviewStatusBoardPanel.3fd47edce45b')} onClick={() => { void closeDetail(); }} />
          </div>
          <div className="mt-4 flex gap-2">
            <select title={detailOwnsActiveWorkspace ? webMessage('web.ReviewStatusBoardPanel.e782e1350eb2') : undefined} disabled={detailOwnsActiveWorkspace} className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-gray-100" value={revision?.revisionId ?? ''} onChange={(event) => { onClearRevisionCache?.(); setRevisionId(event.target.value); setPackageReport(null); }}>
              {detail.revisions.map((item) => <option key={item.revisionId} value={item.revisionId}>{item.revisionId}</option>)}
            </select>
            <AppButton onClick={() => void refreshList()} disabled={busy !== null} className="rounded-xl bg-gray-100 px-3 text-gray-700 hover:bg-gray-200">
              <RefreshCw className="h-4 w-4" />{webMessage('web.ReviewStatusBoardPanel.aee887434131')}</AppButton>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-xl bg-blue-50 p-2 text-blue-700"><b>{revision?.package.featureCount ?? 0}</b><div>{webMessage('web.ReviewStatusBoardPanel.b1fcdda02701')}</div></div>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700"><b>{revision?.package.deleteCount ?? 0}</b><div>{webMessage('web.ReviewStatusBoardPanel.2f9daa828907')}</div></div>
            <div className="rounded-xl bg-purple-50 p-2 text-purple-700"><b>{revision?.package.pictureCount ?? 0}</b><div>{webMessage('web.ReviewStatusBoardPanel.d24c10d37db0')}</div></div>
          </div>
          <div className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3 text-sm" tabIndex={0} aria-label={webMessage('web.ReviewStatusBoardPanel.88ac9fe29440')}>
            <p>{webMessage('web.ReviewStatusBoardPanel.1a78d1d50196')}{revision?.packageSummary?.operator||'未提供'}</p><p>{webMessage('web.ReviewStatusBoardPanel.1ea1a8db925c')}{revision?.packageSummary?.note||'未提供'}</p>
          </div>
          <p className="mt-2 text-xs">{webMessage('web.ReviewStatusBoardPanel.7257059eb4ec')}{stateLabel(detail.state)}</p>
          {<div className="mt-3"><FailedSubmissionRecovery key={detail.submissionId} ids={detail.state==='failed'?[detail.submissionId]:[]} actor={actor} control={releaseControl} disabled={busy!==null} onWorking={active=>setBusy(active?'failed-recovery':null)} onRecovered={afterFailedRecovery} observed={submissions} history={detail}/></div>}
          {detail.recovery?<p className="mt-2 break-all text-xs text-amber-700">{webMessage('web.ReviewStatusBoardPanel.7257059eb4ec')}{stateLabel(detail.state)}{webMessage('web.ReviewStatusBoardPanel.a21abc93bea7')}{detail.recovery.requestId}{recoveryNeedsSavedDecision(detail,detailEntry)?webMessage('web.ReviewStatusBoardPanel.aae6d2e4a225'):''}{detail.recovery.finalizationState==='pending'?webMessage('web.ReviewStatusBoardPanel.7417db8eda8a'):''}</p>:null}
          {isHistoricalArchiveCandidate(detail, detailEntry) ? <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{webMessage('web.ReviewStatusBoardPanel.928e7703afa3')}</div> : null}
          <div className="mt-3 space-y-2">
            <AppButton onClick={() => void downloadRevision()} disabled={!revision || busy !== null} className="w-full justify-center rounded-xl bg-slate-700 px-3 py-2 font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300">
              <FileDown className="h-4 w-4" />{revisionCached ? webMessage('web.ReviewStatusBoardPanel.f0f910e5faff') : webMessage('web.ReviewStatusBoardPanel.e4aeaeea65d1')}
            </AppButton>
            <AppButton onClick={() => void loadWorkspace()} disabled={!revision || !revisionCached || busy !== null} className="w-full justify-center rounded-xl bg-orange-600 px-3 py-2 font-semibold text-white hover:bg-orange-700 disabled:bg-orange-300">
              <FileDown className="h-4 w-4" />{webMessage('web.ReviewStatusBoardPanel.aeeba19a87ae')}</AppButton>
            <AppButton onClick={() => void packagePrecheck()} disabled={!revision || !revisionCached || busy !== null} className="w-full justify-center rounded-xl bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 disabled:bg-blue-300">
              <ClipboardCheck className="h-4 w-4" />{webMessage('web.ReviewStatusBoardPanel.78e8e7d9e613')}</AppButton>
            {reportView(packageReport, '审核包本地预检报告','本地预检',getApplicationSettings().preferences.language)}
          </div>
          <div className="mt-4 border-t border-gray-100 pt-3"><p className="text-sm font-semibold">{webMessage('web.ReviewStatusBoardPanel.667709194cd6')}</p><p className="text-xs text-gray-500">{webMessage('web.ReviewStatusBoardPanel.5a63325564b2')}</p></div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <AppButton onClick={() => updateDraft(detail.submissionId, 'archived', 'archive')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-gray-100 px-2 py-2 text-xs text-gray-700 hover:bg-gray-200">
              <Archive className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.5292ab1a36c5')}</AppButton>
            <AppButton onClick={() => updateDraft(detail.submissionId, 'rejected', 'request-changes')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-red-50 px-2 py-2 text-xs text-red-700 hover:bg-red-100">
              <XCircle className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.d7496aeeb259')}</AppButton>
            <AppButton onClick={() => updateDraft(detail.submissionId, 'pending', 'reopen')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-amber-50 px-2 py-2 text-xs text-amber-800 hover:bg-amber-100">
              <RotateCcw className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.af14a9387c7c')}</AppButton>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <AppButton onClick={() => updateDraft(detail.submissionId, 'approved', 'approve')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-green-600 px-2 py-2 text-xs text-white hover:bg-green-700">
              <CheckCircle2 className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.1e9f2561b7cf')}</AppButton>
            <AppButton onClick={() => updateDraft(detail.submissionId, 'rejected', 'reject')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-rose-600 px-2 py-2 text-xs text-white hover:bg-rose-700">
              <XCircle className="h-3.5 w-3.5" />{webMessage('web.ReviewStatusBoardPanel.a20f13e2a0ce')}</AppButton>
          </div>
        </div>
      </DraggablePanel>
    ) : null}
    {activeReleaseId ? <DraggablePanel id="review-release-progress" inWorkspaceSidebar defaultPosition={{ x: 660, y: 430 }} zIndex={REVIEW_LAYER.releaseProgress} constrainExpandedToViewport><div className="w-[390px] overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-xl" data-draggable-proxy-close="true"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-lg font-bold text-slate-900" data-draggable-title>{webMessage('web.ReviewStatusBoardPanel.b3c99c381cd7')}</h3><button type="button" data-draggable-close className="sr-only" aria-label={webMessage('web.ReviewStatusBoardPanel.3fd47edce45b')} onClick={() => setActiveReleaseId(null)} /></div><div className="space-y-3 p-4"><div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900"><div className="font-semibold">{releaseProgress?.browse?.required&&releaseProgress.state==='completed'?'正式数据与归档完成':releaseProgress ? stateLabel(releaseProgress.state) : webMessage('web.ReviewStatusBoardPanel.487781b2e105')}</div><div className="mt-1 break-all text-xs text-blue-800">{webMessage('web.ReviewStatusBoardPanel.3c0d53e9fc0f')}{activeReleaseId}</div></div><BrowseProgress key={activeReleaseId} id={activeReleaseId} progress={releaseProgress}/><div role="status" className="rounded bg-slate-50 p-2 text-xs text-slate-700">{releaseProgress?.state==='rebase-required'?webMessage('web.ReviewStatusBoardPanel.238fbf0bd56a'):releaseProgress?.publicationComplete?webMessage('web.ReviewStatusBoardPanel.8f1373239e93'):releaseProgress?.commitUncertain?webMessage('web.ReviewStatusBoardPanel.df3e5ad4c402'):releaseProgress?.dataAlreadyCurrent?(releaseProgress.completionPolicy==='cos-archive-decoupled-v1'?webMessage('web.ReviewStatusBoardPanel.b2a3d55e9b48'):webMessage('web.ReviewStatusBoardPanel.df299bc9269c')):webMessage('web.ReviewStatusBoardPanel.6e9e099bb0ca')}{releaseProgress?.nextAttemptAt?<p>{webMessage('web.ReviewStatusBoardPanel.4e361c2e0311')}{new Date(releaseProgress.nextAttemptAt).toLocaleString()}</p>:null}{releaseProgress?.errorCategory?<p>{webMessage('web.ReviewStatusBoardPanel.b9fbb8ede4cb')}{releaseProgress.errorCategory}</p>:null}</div><div className="grid grid-cols-2 gap-2 text-xs text-slate-600"><div>{webMessage('web.ReviewStatusBoardPanel.c7f07e91ec98')}{releaseProgress?.formalVersion ?? '等待发布'}</div><div>{webMessage('web.ReviewStatusBoardPanel.94bda2a151cb')}{releaseProgress?.archive?.state ?? '等待归档'}</div></div>{releaseProgress?.oidAssignments?.length?<details className="rounded border p-2 text-xs"><summary>{webMessage('web.ReviewStatusBoardPanel.4ce451d9c400')}{releaseProgress.oidAssignments.length}）</summary><div className="mt-1 max-h-40 overflow-auto">{releaseProgress.oidAssignments.map(row=><div key={row.oid}>{row.worldId} · {row.featureId} → {row.oid}</div>)}</div></details>:null}{releaseProgress?.completionPolicy==='cos-archive-decoupled-v1'&&releaseProgress.reconciliation&&submissionAdapter.reconcileReleaseArchive&&actor.roles.some(role=>['reviewer','maintainer','admin'].includes(role))?<AppButton disabled={busy!==null} onClick={resumeCosArchive} className="rounded border px-3 py-2 text-sm">{webMessage('web.ReviewStatusBoardPanel.80772bf09e78')}</AppButton>:null}{releaseProgress?.error || releaseProgress?.reason ? <div className="whitespace-pre-wrap rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{releaseProgress.error ?? remoteError(releaseProgress.reason,getApplicationSettings().preferences.language)}</div> : <p className="text-xs leading-5 text-slate-500">{releaseProgress?.state==='rebase-required'?webMessage('web.ReviewStatusBoardPanel.9cd692301e4f'):webMessage('web.ReviewStatusBoardPanel.1eaac15325a0')}</p>}</div></div></DraggablePanel> : null}
    {loadProgress ? <div className="fixed inset-0 flex items-center justify-center bg-black/40" style={{ zIndex: REVIEW_LAYER.confirmation }} role="dialog" aria-live="polite"><div className="w-[420px] max-w-[90vw] rounded-2xl border border-gray-200 bg-white shadow-xl"><div className="border-b border-gray-200 px-4 py-3 text-sm font-bold text-gray-900">{webMessage('web.ReviewStatusBoardPanel.f91fe6de45ad')}</div><div className="px-4 py-4 text-sm text-gray-700">{progressText(loadProgress)}</div><div className="px-4 pb-4"><div className="h-2 overflow-hidden rounded bg-gray-100"><div className="h-full w-3/5 animate-pulse rounded bg-blue-600" /></div></div></div></div> : null}
    {pendingConfirmation && typeof document !== 'undefined' ? createPortal(<div className="fixed inset-0 flex items-center justify-center bg-slate-950/45 p-4" style={{ zIndex: REVIEW_LAYER.confirmation }} role="dialog" aria-modal="true" aria-labelledby="review-confirmation-title"><div className="cm-modal-frame w-full max-w-[510px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"><div className="cm-modal-header flex items-center justify-between border-b border-slate-200 px-5 py-4"><h3 id="review-confirmation-title" className="text-lg font-bold text-slate-900">{pendingConfirmation.title}</h3><button type="button" className="text-sm text-slate-500 hover:text-slate-800" onClick={() => { setPendingConfirmation(null); setConfirmationReason(''); }}>{webMessage('web.ReviewStatusBoardPanel.2cd0f3be8738')}</button></div><div className="cm-modal-body space-y-4 px-5 py-5"><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{pendingConfirmation.message}</p>{pendingConfirmation.writeDeleteFindings ? <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        {pendingConfirmation.writeDeleteFindings.map((finding,index)=><ReviewFindingDetails key={index} finding={finding} language={getApplicationSettings().preferences.language}/>)}
        <label className="flex items-start gap-2 font-semibold"><input type="checkbox" className="mt-1" checked={writeDeleteAcknowledged} onChange={event=>setWriteDeleteAcknowledged(event.target.checked)}/>{getApplicationSettings().preferences.language==='zh'?webMessage('web.ReviewStatusBoardPanel.634cde2617bc'):'Confirm deletion of the listed features and skip the other packages’ writes, pictures and links.'}</label>
      </div> : null}{pendingConfirmation.reasonLabel ? <label className="block text-sm font-medium text-slate-700">{pendingConfirmation.reasonLabel}<textarea autoFocus value={confirmationReason} onChange={(event) => setConfirmationReason(event.target.value)} rows={4} className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder={webMessage('web.ReviewStatusBoardPanel.adeaa8020ce6')} /></label> : null}</div><div className="cm-modal-actions flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4"><AppButton onClick={() => { setPendingConfirmation(null); setConfirmationReason(''); }} className="rounded-xl bg-white px-4 py-2 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">{webMessage('web.ReviewStatusBoardPanel.2cd0f3be8738')}</AppButton><AppButton disabled={(Boolean(pendingConfirmation.writeDeleteFindings)&&!writeDeleteAcknowledged)||(!publishReady&&pendingConfirmation.releaseConfirmation)} onClick={() => { const action = pendingConfirmation; const reason = confirmationReason; setPendingConfirmation(null); setConfirmationReason(''); void Promise.resolve(action.onConfirm(reason)); }} className={`rounded-xl px-4 py-2 text-sm text-white ${pendingConfirmation.tone === 'rose' ? 'bg-rose-600 hover:bg-rose-700' : pendingConfirmation.tone === 'green' ? 'bg-green-600 hover:bg-green-700' : pendingConfirmation.tone === 'orange' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-blue-600 hover:bg-blue-700'}`}>{pendingConfirmation.confirmLabel}</AppButton></div></div></div>, document.body) : null}
  </>;
}
