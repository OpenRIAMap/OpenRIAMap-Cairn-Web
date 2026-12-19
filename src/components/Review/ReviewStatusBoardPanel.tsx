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

function stateLabel(state:string){return ({'cos-recovery-required':'COS 登记或归档需要恢复','released':'COS 已生效，等待归档','mirror-retry-wait':'镜像等待重试','mirror-recovery-required':'镜像需要恢复','archiving':'正在归档','archive-recovery-required':'归档需要恢复'} as Record<string,string>)[state]??remoteState(state,getApplicationSettings().preferences.language);}

function reviewStatusLabel(state: ReviewStatusBoardEntry['state']) {
  const language = getApplicationSettings().preferences.language;
  if (state === 'pending') return language === 'zh' ? '待审核' : 'Awaiting review';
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
    return '发布确认已过期，未进入执行队列。已刷新 Release Gate；请重新执行发布前检查。';
  }
  if (code === 'review-release-lock-conflict') {
    return '发布未进入执行队列：发布锁冲突。已刷新 Release Gate；请重新保存状态并重新执行发布前检查。';
  }
  if (code === 'review-release-decision-anchor-stale') {
    return '发布未进入执行队列：审核决策对应的是旧生命周期版本。请重新保存状态并重新执行发布前检查。';
  }
  return `发布未进入执行队列：${describeError(error)}。已刷新 Release Gate。`;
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
    {finding.businessKey ? <div>{zh?'业务键':'Business key'} · {finding.businessKey}</div> : null}
    <div>{finding.packageId?finding.packageId+'：':''}<RemoteFinding code={finding.code??'REMOTE_DIAGNOSTIC'} message={finding.message} language={language} details={finding}/></div>
    {finding.sourceField&&finding.original ? <div className="mt-1 break-words">
      <div>{[target(finding.sourceField),finding.sourceField.oid,finding.sourceField.path].filter(Boolean).join(' · ')}</div>
      <div>{[finding.original.featureId,finding.original.oid].filter(Boolean).join(' / ')} · {zh?'改名为':'Renamed to'} {finding.original.renamedId}</div>
    </div> : null}
    {finding.code==='BATCH_CONFIGURATION_INVALID'  || finding.code==='CONFIGURATION_INVALID' && finding.message.startsWith('configuration-batch-business-json-invalid:')
      ? <div className="mt-1 break-words">{finding.message}</div> : null}
    {finding.operations?.length ? <ul className="mt-1 list-disc space-y-1 pl-5">{finding.operations.map((row,index)=><li key={index} className="break-words">
      {[row.action&&(action[row.action]??row.action),target(row),row.packageName??row.submissionId,row.packageName&&row.submissionId,row.revisionId].filter(Boolean).join(' · ')}
    </li>)}</ul> : null}
    {(finding.formalTargets??finding.currentTargets)?.map((row,index)=><div key={index} className="break-words">{zh?'正式数据':'Published data'} · {target(row)}</div>)}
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
  if(!reviewReportProtocolValid(report))rawFindings.push({code:'REPORT_PROTOCOL_INVALID',severity:'blocker',message:source+'返回了阻断或警告状态，却没有具体原因。请重新检查并保留关联信息；当前禁止发布。'});
  return <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
    <div className="font-semibold">{title}：{remoteState(report.decision??'',language)}</div>
    {rawFindings.length?<div className="cm-bounded-scroll mt-2 space-y-1" tabIndex={0} aria-label={`${title}明细`} onWheel={event=>event.stopPropagation()}>{rawFindings.map((finding,index)=><div key={index} className={finding.severity==='blocker'?'text-red-700':finding.severity==='warning'?'text-amber-700':'text-gray-600'}><ReviewFindingDetails finding={finding} language={language}/></div>)}</div>:<div className="mt-1 text-gray-500">{language==='zh'?'未发现阻断或警告项。':'No blockers or warnings.'}</div>}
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
  },[detail?.submissionId,detail?.currentRevisionId,detailOwnsActiveWorkspace,activeWorkspaceRevisionId]);

  const precheckGeneration=useRef(0);
  const ongoingPrecheck=useRef<{key:string;request:Parameters<typeof releaseControl.runReleasePrecheck>[0]}>();
  const selectionVersionKey=releasePrecheckScopeKey(selectedEntries,board?.boardVersion,actor.principalId)+JSON.stringify(selectedEntries.map(entry=>{const row=submissions.find(s=>s.submissionId===entry.submissionId);return [entry.submissionId,row?.currentRevisionId,row?.displayRevisionId,row?.stateVersion];}));
  const recoveryFinalizationPending=selectedEntries.some(entry=>submissions.some(row=>row.submissionId===entry.submissionId&&row.recovery?.finalizationState==='pending'));
  const recoveryNeedsSave=selectedEntries.some(entry=>{const item=submissions.find(row=>row.submissionId===entry.submissionId);return item&&recoveryNeedsSavedDecision(item,entry);});
  const publishReady=!recoveryFinalizationPending&&!recoveryNeedsSave&&releasePrecheckCanPublish({dirty,currentKey:selectionVersionKey,reportKey:releaseReportKey,report:releaseReport,gate:releaseGate});
  useEffect(()=>{
    // Only an identity/lifetime change ends this subscription. Checkboxes never do.
    ongoingPrecheck.current=undefined;
    setPrecheckScope(null);
    setReleaseReport(null);
    setReleaseReportKey(undefined);
    setBusy(previous=>previous==='release-precheck'?null:previous);
    return()=>{precheckGeneration.current++;};
  },[actor.principalId]);

  const afterFailedRecovery = async (ids:string[]) => {
    precheckGeneration.current++; ongoingPrecheck.current=undefined;
    setReleaseReport(null);setPrecheckScope(null);setReleaseReportKey(undefined);
    const refreshed=await refreshList({preserveMessage:true,preserveDraft:draft.filter(row=>!ids.includes(row.submissionId))});
    if(!refreshed)throw Error('恢复结果已保留，但最新状态读取失败，请刷新核对。');
  };
  const selectDetail = useCallback((submission: ReviewSubmissionSnapshot) => {
    if (activeWorkspaceSubmissionId && activeWorkspaceSubmissionId !== submission.submissionId) {
      setMessage('当前审核图层管理已绑定另一个审核包。请先关闭该审核包详情（会同时关闭图层管理）后再切换。');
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
      setSelectedIds((previous) => new Set([...previous].filter((id) => items.some((item) => item.submissionId === id && !isHistoricalArchiveCandidate(item, hydrated.find((entry) => entry.submissionId === id))))));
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
      setMessage('审核状态灯操作缺少决定类型。');
      return;
    }
    const actionLabel = ({ approve: '通过', reject: '打回', 'request-changes': '要求修改', archive: '归档', reopen: '恢复待审' } as Record<string, string>)[decisionAction ?? ''] ?? reviewStatusLabel(state);
    const selectedRevision = selected.revisions.find((item) => item.revisionId === revisionId) ?? selected.revisions.find((item) => item.revisionId === selected.currentRevisionId);
    setConfirmationReason(reason ?? '');
    setPendingConfirmation({
      title: `设置状态灯：${actionLabel}`,
      message: `确认将此审核包的状态灯设为“${actionLabel}”？此操作只会修改本地草稿；不会创建新版本、重新发布或回滚数据。点击“保存状态”后才会提交至审核服务。`,
      confirmLabel: `确认${actionLabel}`,
      tone: decisionAction === 'reject' || decisionAction === 'request-changes' ? 'rose' : decisionAction === 'approve' ? 'green' : 'orange',
      ...(decisionAction === 'reject' || decisionAction === 'request-changes' ? { reasonLabel: decisionAction === 'reject' ? '打回原因' : '要求修改的原因' } : {}),
      onConfirm: (confirmedReason) => {
        const finalReason = confirmedReason.trim() || reason?.trim();
        if ((decisionAction === 'reject' || decisionAction === 'request-changes') && !finalReason) {
          setMessage('请填写该状态灯的原因。');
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
        setMessage(`保存状态已阻断：${revisionChanges.map((difference) => difference.submissionId).join('、')} 的云端决策版本已变化。请刷新并检查对应审核包。`);
        return;
      }
      const expectedBoardVersion = remote.boardVersion;
      setConfirmationReason('');
      setPendingConfirmation({
        title: '保存审核状态',
        message: differences.length
          ? `检测到云端状态灯变化：${differences.map((difference) => `${difference.submissionId}（${difference.kind}）`).join('；')}。确认以本地已选择状态覆盖这些变化，并保存 ${selectedEntries.length} 个审核包的状态灯？`
          : `确认保存 ${selectedEntries.length} 个审核包的状态灯？`,
        confirmLabel: '保存状态',
        tone: 'orange',
        onConfirm: async () => {
          setBusy('save-status');
          try {
            await submissionAdapter.saveStatusBoard({
              requestId: createId('status-save'), correlationId: createId('status-correlation'), idempotencyKey: createId('status-idempotency'),
              expectedBoardVersion, entries: selectedEntries, actor, occurredAt: new Date().toISOString(),
            });
            await refreshList({ preserveMessage: true });
            setMessage('审核状态已保存。');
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
      setMessage('请先下载并校验该审核包，再置入审核工作区。');
      return;
    }
    setBusy('load');
    setLoadProgress({ stage: 'requesting-download', message: '正在申请审核包下载…' });
    try {
      const loaded=await onLoadRevision({ submission: detail, revision }, setLoadProgress);
      if(loaded===false){setMessage("已取消加载，原审核工作区保持。");return;}
      setMessage('审核包已下载并加载到审核工作区。');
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
    setLoadProgress({ stage: 'requesting-download', message: '正在申请审核包下载…' });
    try {
      await onDownloadRevision({ submission: detail, revision }, setLoadProgress);
      setMessage('审核包已下载、校验并保存在本次浏览器会话中。');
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
      setMessage('请先下载并校验该审核包，再执行本地预检。');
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
      title: '刷新 Release Gate',
      message: '确认刷新 Release Gate？这会读取当前发布锁与执行状态，不会修改任何审核包。',
      confirmLabel: '刷新 Gate',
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

  const releasePrecheck = useCallback(async () => {
    if (!board || !selectedEntries.length) return;
    if(recoveryFinalizationPending){setMessage('原恢复请求的索引／审计收尾尚未完成，请先在详情中继续收尾。');return;}
    if(recoveryNeedsSave){setMessage('恢复后审核决定需重新保存；请先保存状态，再进行发布前检查。');return;}
    if (dirty) {
      setMessage('发布前检查已阻断：状态灯存在未保存的本地修改，请先保存状态。');
      return;
    }
    const approved = selectedEntries.find((entry) => entry.state === 'approved' && entry.decisionRevisionId);
    const owner = approved && submissions.find((item) => item.submissionId === approved.submissionId);
    if (!approved || !owner) { setMessage('至少选择一个已通过且已指定版本的审核包。'); return; }
    const generation=++precheckGeneration.current;
    const key=selectionVersionKey;
    setPrecheckScope({key,packages:selectedEntries.map(entry=>({submissionId:entry.submissionId,packageName:submissions.find(item=>item.submissionId===entry.submissionId)?.packageName??entry.submissionId}))});
    setReleaseReport(null);
    setReleaseReportKey(undefined);
    setMessage(null);
    setBusy('release-precheck');
    try {
      const sessionKey='cairnmap-review-precheck:'+actor.principalId;
      if(!ongoingPrecheck.current)try{
        const saved=JSON.parse(sessionStorage.getItem(sessionKey)??'null');
        // Keep the idempotency identity saved by pages before scope canonicalization.
        const legacyKey=selectedEntries.map(entry=>entry.submissionId+':'+entry.decisionRevisionId).join('|')+':'+board.boardVersion;
        const ids=selectedEntries.map(entry=>entry.submissionId).sort();
        const savedIds=saved?.request?.selectedSubmissionIds;
        const sameIds=Array.isArray(savedIds)&&savedIds.length===ids.length&&[...savedIds].sort().every((id,index)=>id===ids[index]);
        if((saved?.key===key||saved?.key===legacyKey)&&sameIds&&saved.request.expectedBoardVersion===board.boardVersion&&saved.savedAt>Date.now()-24*60*60*1000&&typeof saved.request?.request?.idempotencyKey==='string'&&saved.request.request.actor?.principalId===actor.principalId)ongoingPrecheck.current={key,request:saved.request};
      }catch{/* Session storage is optional; server identity checks remain authoritative. */}
      const gate = normalizeGate(await releaseControl.getReleaseGate(actor));
      if(generation!==precheckGeneration.current)return;
      setReleaseGate(gate);
      const canReplace=gate.owner?.principalId===actor.principalId&&['prechecking','awaiting-confirmation'].includes(gate.state);
      if(isReviewReleaseGateLeaseActive(gate)&&!canReplace){setMessage('当前已有发布进行中，请稍后刷新 Release Gate。');return;}
      if (isReviewReleaseGateLeaseExpired(gate)) setMessage(null);
      const remote = await submissionAdapter.getStatusBoard(actor);
      if(generation!==precheckGeneration.current)return;
      const differences = compareReviewStatusBoards(draft, remote.entries).filter((difference) => difference.kind !== 'unchanged');
      if (remote.boardVersion !== board.boardVersion || differences.length) {
        const revisionChanges = differences.filter((difference) => difference.kind === 'revision-changed');
        if (revisionChanges.length) {
          setMessage(`发布前检查已阻断：${revisionChanges.map((difference) => difference.submissionId).join('、')} 的云端决策版本已变化。请刷新对应审核包并重新保存状态。`);
        } else {
          setMessage(`发布前检查已阻断：云端状态灯已更新（${differences.map((difference) => `${difference.submissionId}:${difference.kind}`).join('；') || '版本号变化'}）。请确认后先保存状态，再重新检查。`);
        }
        return;
      }
      const request=ongoingPrecheck.current?.key===key?ongoingPrecheck.current.request:{precheckProtocol:'pending-v2' as const,replaceAttemptId:canReplace?gate.attemptId??undefined:undefined,selectedSubmissionIds:selectedEntries.map(entry=>entry.submissionId),expectedBoardVersion:board.boardVersion,request:{requestId:createId('release-precheck'),correlationId:createId('release-correlation'),idempotencyKey:createId('release-idempotency'),submissionId:owner.submissionId,targetRevisionId:approved.decisionRevisionId!,expectedStateVersion:owner.stateVersion,action:'publish' as const,occurredAt:new Date().toISOString(),actor}};
      ongoingPrecheck.current={key,request};
      try{sessionStorage.setItem(sessionKey,JSON.stringify({key,request,savedAt:Date.now()}));}catch{/* The current page can still resume without storage. */}
      let pendingResult=false;
      for(const delay of [0,1000,2000,4000,8000,10000,...Array<number>(12).fill(15000)]){
        if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
        if(generation!==precheckGeneration.current)return;
        const result=await releaseControl.runReleasePrecheck(request,actor);
        if(generation!==precheckGeneration.current)return;
        setReleaseReport(result);setReleaseReportKey(key);setReleaseGate(normalizeGate(result.gate));
        pendingResult=result.decision==='pending';
        if(!pendingResult){ongoingPrecheck.current=undefined;try{sessionStorage.removeItem(sessionKey);}catch{/* optional storage */}setMessage(result.decision==='ready'?'发布前检查通过。':null);break;}
        setMessage('后台正在按本次检查范围核验，完成后自动更新报告；调整列表勾选不会中断本次检查。');
      }
      if(pendingResult)setMessage('后台核验仍在进行；可再次点击发布前检查继续查询同一任务，无需刷新 Release Gate。');

    } catch (error) {
      if(generation===precheckGeneration.current)setMessage(describeError(error));
    } finally {
      if(generation===precheckGeneration.current)setBusy(null);
    }
  }, [actor, board, recoveryFinalizationPending, recoveryNeedsSave, dirty, draft, releaseControl, selectedEntries, selectionVersionKey, submissionAdapter, submissions]);

  const publish = useCallback(async () => {
    if (!releaseReport?.gate?.attemptId || !releaseReport.report?.reportSha256 || !publishReady) return;
    if(releaseGate&&isReviewReleaseGateLeaseExpired(releaseGate)){setMessage('Release Gate 已过期，请重新执行发布前检查。');return;}
    const approved = selectedEntries.find((entry) => entry.state === 'approved' && entry.decisionRevisionId);
    const owner = approved && submissions.find((item) => item.submissionId === approved.submissionId);
    if (!approved || !owner) return;
    const needsWriteDeleteConfirmation=releaseReport.report.requiresWriteDeleteConfirmation;
    const writeDeleteFindings=reviewReportFindings(releaseReport).filter(finding=>finding.code==='BATCH_UPDATE_DELETE_CONFLICT');
    if(needsWriteDeleteConfirmation&&!writeDeleteFindings.length){
      setMessage('发布前报告缺少写删冲突详情，请重新检查。');
      return;
    }
    setConfirmationReason('');
    setWriteDeleteAcknowledged(false);
    setPendingConfirmation({
      title: '确认发布结果',
      releaseConfirmation:true,
      ...(needsWriteDeleteConfirmation?{writeDeleteFindings}:{}),
      message: '确认发布？服务端会再次校验 Release Gate、当前正式数据和已保存的审核状态。发布进入队列后页面将不再锁定，但发布不会因关闭页面而取消。',
      confirmLabel: '确认发布',
      tone: 'green',
      onConfirm: async () => {
        setBusy('publish');
        try {
          const result = await releaseControl.confirmRelease({
            attemptId: releaseReport.gate!.attemptId!, expectedGateVersion: releaseReport.gate!.gateVersion,
            precheckReportSha256: releaseReport.report!.reportSha256!,
            ...(needsWriteDeleteConfirmation?{acceptedWriteDeleteReportSha256:releaseReport.report!.reportSha256!}:{}),
            request: { requestId: createId('publish'), correlationId: createId('publish-correlation'), idempotencyKey: createId('publish-idempotency'), submissionId: owner.submissionId, targetRevisionId: approved.decisionRevisionId!, expectedStateVersion: owner.stateVersion, action: 'publish', occurredAt: new Date().toISOString(), actor },
          }, actor);
          setReleaseReport(result);
          setReleaseGate(normalizeGate(result.gate));
          if(result.decision==='stale'){
            setMessage('正式数据或审核状态已变化，请重新执行发布前检查。');
            return;
          }
          if (result.release?.releaseId) {
            setActiveReleaseId(result.release.releaseId);
            setReleaseProgress({ releaseId: result.release.releaseId, state: result.release.state ?? 'queueing' });
          }
          setMessage('发布已进入受控执行队列。');
          await refreshList({ preserveMessage: true });
        } catch (error) {
          // A failed confirmation does not mean the server accepted a job.
          // Drop the stale local precheck/report first, then make the next UI
          // state come from the release authority instead of a prior click.
          setReleaseReport(null);
          setActiveReleaseId(null);
          setReleaseProgress(null);
          try {
            const gate = normalizeGate(await releaseControl.getReleaseGate(actor));
            setReleaseGate(gate);
            // A transport error can arrive after a server-side acceptance.
            // Only restore progress when the authority proves that a release
            // actually owns an active Gate; otherwise there is no fake queue.
            if (gate.releaseId && ['queueing', 'running', 'mirroring'].includes(gate.state)) {
              setActiveReleaseId(gate.releaseId);
              setReleaseProgress({ releaseId: gate.releaseId, state: gate.state });
            }
          } catch {
            setReleaseGate(createIdleReviewReleaseGate());
          }
          setMessage(publishConfirmationFailureMessage(error));
        } finally {
          setBusy(null);
        }
      },
    });
  }, [actor, publishReady, refreshList, releaseControl, releaseGate, releaseReport, selectedEntries, submissions]);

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
        setMessage(`历史归档整理完成。已验证归档副本并移除对应待审核包。${detail ? ` ${detail}` : ''}`);
        await refreshList({ preserveMessage: true });
        openPublicReleaseRecord();
        return;
      }
      if (progress.state === 'recovery-required') {
        setMessage(`历史归档整理需要人工恢复：${progress.error ?? detail}`);
        await refreshList({ preserveMessage: true });
        return;
      }
      setMessage(`正在整理历史归档：${progress.state === 'queued' ? '等待归档 Worker' : '复制并校验归档副本'}。${detail ? ` ${detail}` : ''}`);
      await new Promise<void>((resolve) => window.setTimeout(resolve, 2_000));
    }
    setMessage(`历史归档整理仍在服务端执行。整理 ID：${reconciliationId}`);
  }, [actor, openPublicReleaseRecord, refreshList, releaseControl]);

  const reconcileHistoricalArchives = useCallback(() => {
    const selectedSubmissionIds = [...historicalArchiveSelectedIds];
    if (!selectedSubmissionIds.length) return;
    setConfirmationReason('');
    setPendingConfirmation({
      title: '整理历史归档',
      message: `确认检查并整理 ${selectedSubmissionIds.length} 个历史归档包？服务端会先复制和校验所有版本与归档清单；只有验证成功才会移除待审核源对象。该操作不会发布正式地图数据。`,
      confirmLabel: '检查并整理',
      tone: 'orange',
      onConfirm: async () => {
        setBusy('archive-reconciliation');
        try {
          const precheck = await releaseControl.runArchiveReconciliationPrecheck({ selectedSubmissionIds }, actor);
          if (precheck.decision !== 'ready' || !precheck.plan) {
            const details = precheck.blockers?.map((blocker) => `${blocker.submissionId}：${blocker.code}`).join('；') ?? '未生成可确认的迁移计划。';
            setMessage(`历史归档整理已阻断：${details}`);
            return;
          }
          setConfirmationReason('');
          setPendingConfirmation({
            title: '确认执行历史归档整理',
            message: `核验通过，确认将 ${precheck.plan.candidateCount} 个历史包交给归档 Worker 吗？`,
            confirmLabel: '确认整理',
            tone: 'orange',
            onConfirm: async () => {
              setBusy('archive-reconciliation');
              try {
                const queued = await releaseControl.confirmArchiveReconciliation(precheck.plan!, actor);
                setMessage('历史归档整理已进入受控执行队列。');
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
    void Promise.all([
      submissionAdapter.getReleaseFeed(actor, 10),
      releaseControl.getReleaseGate(actor),
    ]).then(([items, gateValue]) => {
      if (cancelled) return;
      const gate = normalizeGate(gateValue);
      setReleaseGate(gate);
      const activeFromGate = gate.releaseId && ['queueing', 'running', 'mirroring'].includes(gate.state)
        ? { releaseId: gate.releaseId, state: gate.state } : null;
      const pending = items.find((item) => ['queued','running','released','cos-recovery-required','mirror-pending','mirroring','mirror-retry-wait','mirror-recovery-required','archive-pending','archiving','archive-recovery-required'].includes(item.state));
      const recovered = activeFromGate ?? pending;
      if (recovered) {
        setActiveReleaseId(recovered.releaseId);
        setReleaseProgress({ releaseId: recovered.releaseId, state: recovered.state });
      }
    }).catch((error) => {
      if (cancelled) return;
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
    const poll = async () => {
      try {
        const progress = await releaseControl.getReleaseProgress!(activeReleaseId, actor);
        if (cancelled) return;
        setReleaseProgress(progress);
      } catch (error) {
        if (!cancelled) setReleaseProgress((previous) => previous ? { ...previous, error: describeError(error) } : { releaseId: activeReleaseId, state: 'unknown', error: describeError(error) });
      }
    };
    void poll();
    const interval = window.setInterval(() => void poll(), 5000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [activeReleaseId, actor, releaseControl]);

  const resumeCosArchive=()=>{
    if(!activeReleaseId||!submissionAdapter.reconcileReleaseArchive)return;
    const releaseId=activeReleaseId;
    setPendingConfirmation({title:'继续 COS 登记与归档',message:`将核实发布 ${releaseId} 的 COS 提交结果并继续安全归档。不会重新发布数据，也不会触发 GitHub 镜像。`,confirmLabel:'确认继续',onConfirm:async()=>{
      setBusy('cos-archive-recovery');
      try{await submissionAdapter.reconcileReleaseArchive!(releaseId,actor);setMessage('恢复请求已入队；服务端将核实原任务并继续登记与归档。');}
      catch(error){setMessage(describeError(error));}
      finally{setBusy(null);}
    }});
  };

  return <>
    <DraggablePanel id="review-status-board" inWorkspaceSidebar defaultPosition={{ x: 28, y: 132 }} zIndex={REVIEW_LAYER.panel} constrainExpandedToViewport>
      <div className="w-[430px] max-h-[74vh] overflow-auto rounded-2xl border border-gray-200 bg-white shadow-xl" data-draggable-proxy-close="true">
        <div className="cm-panel-title-bar flex items-start justify-between border-b border-gray-200 px-5 py-4"><div><h2 className="text-xl font-bold text-gray-900" data-draggable-title>审核序列</h2><p className="mt-1 text-sm text-gray-500">状态灯先本地编辑；仅“保存状态”会提交至审核服务。</p></div><button type="button" data-draggable-close className="sr-only" aria-label="关闭" onClick={onClose} /></div>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2"><AppButton onClick={() => void refreshGate()} disabled={busy !== null} className="justify-center rounded-xl bg-gray-100 px-3 py-2 text-sm text-gray-700 hover:bg-gray-200"><ShieldCheck className="h-4 w-4" />刷新 Release Gate</AppButton><AppButton onClick={openPublicReleaseRecord} disabled={busy !== null} className="justify-center rounded-xl bg-gray-100 px-3 py-2 text-sm text-gray-700 hover:bg-gray-200"><FileText className="h-4 w-4" />打开发布记录</AppButton><AppButton onClick={() => void refreshList()} disabled={busy !== null} className="justify-center rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-700 hover:bg-blue-100"><RefreshCw className="h-4 w-4" />刷新列表</AppButton><div className="rounded-xl bg-gray-50 px-3 py-2 text-center text-sm text-gray-600">Gate：{releaseGate ? (isReviewReleaseGateLeaseExpired(releaseGate) ? '已过期' : stateLabel(releaseGate.state)) : '未读取'} · 发布已选 {selectedEntries.length}{historicalArchiveSelectedIds.size ? ` · 历史整理已选 ${historicalArchiveSelectedIds.size}` : ''}</div></div>
          {message ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</div> : null}
          <div className="flex items-center justify-between"><h3 className="font-semibold text-gray-900">待审核包</h3><div className="flex gap-3 text-sm"><button type="button" className="text-blue-600 hover:underline" onClick={() => setSelectedIds(new Set(submissions.filter((item) => !isHistoricalArchiveCandidate(item, draft.find((entry) => entry.submissionId === item.submissionId))).map((item) => item.submissionId)))}>全选可发布包</button><button type="button" className="text-gray-500 hover:underline" onClick={() => { setSelectedIds(new Set()); setHistoricalArchiveSelectedIds(new Set()); }}>清空选择</button></div></div>
          <div className="cm-bounded-scroll space-y-2" tabIndex={0} aria-label="待审核包列表" onWheel={event=>event.stopPropagation()}>{submissions.map((submission) => {
            const entry = draft.find((item) => item.submissionId === submission.submissionId);
            const shownState = displayState(submission, entry);
            const historical = isHistoricalArchiveCandidate(submission, entry);
            const checked = historical ? historicalArchiveSelectedIds.has(submission.submissionId) : selectedIds.has(submission.submissionId);
            const detailOpen = detail?.submissionId === submission.submissionId;
            return <div key={submission.submissionId} className="space-y-2"><button type="button" aria-current={detailOpen?'true':undefined} data-review-package={submission.submissionId} onClick={() => selectDetail(submission)} className={`cm-review-package w-full rounded-2xl border p-3 text-left ${historical ? 'border-amber-300 bg-amber-50 hover:border-amber-500' : 'border-blue-200 bg-blue-50 hover:border-blue-400'}`}><div className="flex gap-3"><input aria-label={`${historical ? '选择历史归档整理' : '选择发布'} ${submission.packageName}`} type="checkbox" checked={checked} onClick={(event) => event.stopPropagation()} onChange={() => {
              if (historical) setHistoricalArchiveSelectedIds((previous) => { const next = new Set(previous); if (next.has(submission.submissionId)) next.delete(submission.submissionId); else next.add(submission.submissionId); return next; });
              else setSelectedIds((previous) => { const next = new Set(previous); if (next.has(submission.submissionId)) next.delete(submission.submissionId); else next.add(submission.submissionId); return next; });
            }} /><div className="min-w-0 flex-1"><div className="cm-review-package-title font-semibold text-gray-900" title={submission.packageName}>{submission.packageName}</div><div className="mt-1 flex flex-wrap items-center justify-end gap-2"><span aria-hidden={!detailOpen} className={`cm-review-detail-indicator shrink-0 rounded px-1 py-0.5 text-xs ${detailOpen?'': 'invisible'}`}>当前详情</span><span className={`shrink-0 rounded-full px-2 py-1 text-xs ${historical ? 'bg-amber-100 text-amber-800' : stateTone(shownState)}`}>{historical ? '历史归档待整理' : reviewStatusLabel(shownState)}</span></div><div className="mt-1 text-xs text-gray-500">{submission.submissionId}</div>{recoveryNeedsSavedDecision(submission,entry)?<p className="text-xs text-amber-700">已恢复发布待审 · 审核决定需重新保存</p>:null}<div className="mt-2 text-xs text-gray-600">决策版本：{entry?.decisionRevisionId ?? '未选择'} · 共 {submission.revisions.length} 个版本</div>{historical ? <div className="mt-2 text-xs text-amber-800">该旧包已有“归档”状态灯但缺少归档完成回执，不能参与普通发布；请使用下方“历史归档整理”。</div> : isPublicationLifecycleState(submission.state) ? <div className="mt-2 text-xs text-amber-700">发布生命周期：{stateLabel(submission.state)}。状态灯仍可记录，但不会重新发布、回滚数据或创建新版本。</div> : null}</div></div></button></div>;
          })}</div>
          {historicalArchiveCandidates.length ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3"><div className="flex items-center justify-between gap-2"><div><div className="font-semibold text-amber-900">历史归档整理</div><p className="mt-1 text-xs text-amber-800">仅维护者可为明确选中的旧包创建迁移计划；不发布正式地图数据。</p></div><span className="text-xs text-amber-800">候选 {historicalArchiveCandidates.length}</span></div><div className="mt-2 flex items-center justify-between"><button type="button" className="text-xs text-amber-900 underline" onClick={() => setHistoricalArchiveSelectedIds(new Set(historicalArchiveCandidates.map((item) => item.submissionId)))}>全选历史包</button><AppButton disabled={!historicalArchiveSelectedIds.size || busy !== null || !actor.roles.includes('maintainer')} onClick={reconcileHistoricalArchives} className="justify-center rounded-xl bg-amber-600 px-3 py-2 text-xs text-white hover:bg-amber-700 disabled:bg-amber-300"><Archive className="h-3.5 w-3.5" />整理已选历史归档</AppButton></div>{!actor.roles.includes('maintainer') ? <p className="mt-2 text-xs text-amber-800">当前身份不是维护者，不能创建归档整理任务。</p> : null}</div> : null}
          <FailedSubmissionRecovery ids={submissions.filter(item=>item.state==='failed'&&selectedIds.has(item.submissionId)).map(item=>item.submissionId)} actor={actor} control={releaseControl} disabled={busy!==null} label="批量恢复待审" showWhenEmpty observed={submissions} onWorking={active=>setBusy(active?'failed-recovery':null)} onRecovered={afterFailedRecovery}/>
          <div className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-3"><AppButton disabled={!selectedEntries.length || recoveryFinalizationPending || busy !== null} onClick={() => void saveStatus()} className="justify-center rounded-xl bg-orange-600 px-2 py-2 text-xs text-white hover:bg-orange-700 disabled:bg-orange-300"><CheckCircle2 className="h-3.5 w-3.5" />保存状态</AppButton><AppButton disabled={!selectedEntries.length || dirty || recoveryNeedsSave || recoveryFinalizationPending || busy !== null} onClick={() => void releasePrecheck()} className="justify-center rounded-xl bg-blue-600 px-2 py-2 text-xs text-white hover:bg-blue-700 disabled:bg-blue-300"><ClipboardCheck className="h-3.5 w-3.5" />发布前检查</AppButton><AppButton disabled={!publishReady || busy !== null} onClick={() => void publish()} className="justify-center rounded-xl bg-green-600 px-2 py-2 text-xs text-white hover:bg-green-700 disabled:bg-green-300"><Send className="h-3.5 w-3.5" />发布</AppButton></div>
          {recoveryNeedsSave?<p className="text-xs text-amber-700">审核决定需重新保存，之后才能发布前检查。</p>:null}
          {dirty ? <p className="text-xs text-amber-700">状态灯有未保存的本地修改；请先保存状态。</p> : null}
          {precheckScope?<section data-review-precheck-scope className="rounded border border-gray-200 p-3 text-xs">
            <div role="status" className="font-semibold">{busy==='release-precheck'?'正在进行发布前检查':'本次发布前检查'} · {precheckScope.packages.length} 个审核包</div>
            <p className="mt-1 break-words" title={precheckScope.packages.map(item=>`${item.packageName}（${item.submissionId}）`).join('、')}>检查范围：{precheckScope.packages.slice(0,3).map(item=>item.packageName).join('、')}{precheckScope.packages.length>3?'……':''}</p>
            {precheckScope.key!==selectionVersionKey?<p className="mt-1 text-amber-700">此报告对应上次检查范围，当前选择或状态版本已变化；按当前范围发布需重新检查。切回相同范围且版本仍有效时可继续使用。</p>:null}
            {releaseGate&&isReviewReleaseGateLeaseExpired(releaseGate)?<p className="mt-1 text-amber-700">检查对应的 Release Gate 已过期，请重新检查。</p>:null}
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
              <h3 className="text-xl font-bold text-gray-900" data-draggable-title>审核包详情</h3>
              <p className="mt-1 text-sm text-gray-500">{detail.submissionId}</p>
            </div>
            <button type="button" data-draggable-close className="sr-only" aria-label="关闭" onClick={() => { void closeDetail(); }} />
          </div>
          <div className="mt-4 flex gap-2">
            <select title={detailOwnsActiveWorkspace ? '当前审核图层管理正在使用此版本；请先关闭详情与工作区后再切换版本。' : undefined} disabled={detailOwnsActiveWorkspace} className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-gray-100" value={revision?.revisionId ?? ''} onChange={(event) => { onClearRevisionCache?.(); setRevisionId(event.target.value); setPackageReport(null); }}>
              {detail.revisions.map((item) => <option key={item.revisionId} value={item.revisionId}>{item.revisionId}</option>)}
            </select>
            <AppButton onClick={() => void refreshList()} disabled={busy !== null} className="rounded-xl bg-gray-100 px-3 text-gray-700 hover:bg-gray-200">
              <RefreshCw className="h-4 w-4" />刷新
            </AppButton>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-xl bg-blue-50 p-2 text-blue-700"><b>{revision?.package.featureCount ?? 0}</b><div>要素</div></div>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700"><b>{revision?.package.deleteCount ?? 0}</b><div>删除</div></div>
            <div className="rounded-xl bg-purple-50 p-2 text-purple-700"><b>{revision?.package.pictureCount ?? 0}</b><div>图片</div></div>
          </div>
          <div className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3 text-sm" tabIndex={0} aria-label="审核包用户与备注">
            <p>用户：{revision?.packageSummary?.operator||'未提供'}</p><p>Notes：{revision?.packageSummary?.note||'未提供'}</p>
          </div>
          <p className="mt-2 text-xs">发布生命周期：{stateLabel(detail.state)}</p>
          {<div className="mt-3"><FailedSubmissionRecovery key={detail.submissionId} ids={detail.state==='failed'?[detail.submissionId]:[]} actor={actor} control={releaseControl} disabled={busy!==null} onWorking={active=>setBusy(active?'failed-recovery':null)} onRecovered={afterFailedRecovery} observed={submissions} history={detail}/></div>}
          {detail.recovery?<p className="mt-2 break-all text-xs text-amber-700">发布生命周期：{stateLabel(detail.state)} · 恢复请求：{detail.recovery.requestId}{recoveryNeedsSavedDecision(detail,detailEntry)?' · 审核决定需重新保存':''}{detail.recovery.finalizationState==='pending'?' · 恢复索引／审计收尾未完成':''}</p>:null}
          {isHistoricalArchiveCandidate(detail, detailEntry) ? <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">这是缺少归档完成回执的历史包。状态灯编辑和普通发布均已锁定；请在审核序列选择它并运行“历史归档整理”。</div> : null}
          <div className="mt-3 space-y-2">
            <AppButton onClick={() => void downloadRevision()} disabled={!revision || busy !== null} className="w-full justify-center rounded-xl bg-slate-700 px-3 py-2 font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300">
              <FileDown className="h-4 w-4" />{revisionCached ? '已下载到本地缓存' : '下载到本地缓存'}
            </AppButton>
            <AppButton onClick={() => void loadWorkspace()} disabled={!revision || !revisionCached || busy !== null} className="w-full justify-center rounded-xl bg-orange-600 px-3 py-2 font-semibold text-white hover:bg-orange-700 disabled:bg-orange-300">
              <FileDown className="h-4 w-4" />加载到审核工作区
            </AppButton>
            <AppButton onClick={() => void packagePrecheck()} disabled={!revision || !revisionCached || busy !== null} className="w-full justify-center rounded-xl bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 disabled:bg-blue-300">
              <ClipboardCheck className="h-4 w-4" />本地预检
            </AppButton>
            {reportView(packageReport, '审核包本地预检报告','本地预检',getApplicationSettings().preferences.language)}
          </div>
          <div className="mt-4 border-t border-gray-100 pt-3"><p className="text-sm font-semibold">审核状态灯</p><p className="text-xs text-gray-500">仅修改审核决定，不恢复发布生命周期。</p></div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <AppButton onClick={() => updateDraft(detail.submissionId, 'archived', 'archive')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-gray-100 px-2 py-2 text-xs text-gray-700 hover:bg-gray-200">
              <Archive className="h-3.5 w-3.5" />归档
            </AppButton>
            <AppButton onClick={() => updateDraft(detail.submissionId, 'rejected', 'request-changes')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-red-50 px-2 py-2 text-xs text-red-700 hover:bg-red-100">
              <XCircle className="h-3.5 w-3.5" />要求修改
            </AppButton>
            <AppButton onClick={() => updateDraft(detail.submissionId, 'pending', 'reopen')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-amber-50 px-2 py-2 text-xs text-amber-800 hover:bg-amber-100">
              <RotateCcw className="h-3.5 w-3.5" />恢复待审
            </AppButton>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <AppButton onClick={() => updateDraft(detail.submissionId, 'approved', 'approve')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-green-600 px-2 py-2 text-xs text-white hover:bg-green-700">
              <CheckCircle2 className="h-3.5 w-3.5" />通过
            </AppButton>
            <AppButton onClick={() => updateDraft(detail.submissionId, 'rejected', 'reject')} disabled={!canEditDetailLamp || busy !== null} className="justify-center rounded-xl bg-rose-600 px-2 py-2 text-xs text-white hover:bg-rose-700">
              <XCircle className="h-3.5 w-3.5" />打回
            </AppButton>
          </div>
        </div>
      </DraggablePanel>
    ) : null}
    {activeReleaseId ? <DraggablePanel id="review-release-progress" inWorkspaceSidebar defaultPosition={{ x: 660, y: 430 }} zIndex={REVIEW_LAYER.releaseProgress} constrainExpandedToViewport><div className="w-[390px] overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-xl" data-draggable-proxy-close="true"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-lg font-bold text-slate-900" data-draggable-title>发布进度</h3><button type="button" data-draggable-close className="sr-only" aria-label="关闭" onClick={() => setActiveReleaseId(null)} /></div><div className="space-y-3 p-4"><div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900"><div className="font-semibold">{releaseProgress ? stateLabel(releaseProgress.state) : '正在读取发布状态'}</div><div className="mt-1 break-all text-xs text-blue-800">发布 ID：{activeReleaseId}</div></div><div role="status" className="rounded bg-slate-50 p-2 text-xs text-slate-700">{releaseProgress?.state==='rebase-required'?'本次发布已停止，尚未提交正式数据。请根据下方原因重新执行发布前检查。':releaseProgress?.publicationComplete?'发布与归档均已完成':releaseProgress?.commitUncertain?'正在核实 COS 提交结果，核实前保持发布保护。':releaseProgress?.dataAlreadyCurrent?(releaseProgress.completionPolicy==='cos-archive-decoupled-v1'?'COS 数据已生效，正在完成登记或归档；GitHub 由独立队列同步。':'COS 数据已生效，正在完成镜像或归档。'):'正在执行发布；以下显示服务端实际阶段。'}{releaseProgress?.nextAttemptAt?<p>下次重试：{new Date(releaseProgress.nextAttemptAt).toLocaleString()}</p>:null}{releaseProgress?.errorCategory?<p>原因：{releaseProgress.errorCategory}</p>:null}</div><div className="grid grid-cols-2 gap-2 text-xs text-slate-600"><div>正式版本：{releaseProgress?.formalVersion ?? '等待发布'}</div><div>归档：{releaseProgress?.archive?.state ?? '等待归档'}</div></div>{releaseProgress?.oidAssignments?.length?<details className="rounded border p-2 text-xs"><summary>本次新增 OID（{releaseProgress.oidAssignments.length}）</summary><div className="mt-1 max-h-40 overflow-auto">{releaseProgress.oidAssignments.map(row=><div key={row.oid}>{row.worldId} · {row.featureId} → {row.oid}</div>)}</div></details>:null}{releaseProgress?.completionPolicy==='cos-archive-decoupled-v1'&&releaseProgress.reconciliation&&submissionAdapter.reconcileReleaseArchive&&actor.roles.some(role=>['reviewer','maintainer','admin'].includes(role))?<AppButton disabled={busy!==null} onClick={resumeCosArchive} className="rounded border px-3 py-2 text-sm">继续登记与归档</AppButton>:null}{releaseProgress?.error || releaseProgress?.reason ? <div className="whitespace-pre-wrap rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{releaseProgress.error ?? remoteError(releaseProgress.reason,getApplicationSettings().preferences.language)}</div> : <p className="text-xs leading-5 text-slate-500">{releaseProgress?.state==='rebase-required'?'请刷新审核状态，重新保存审核决定并执行发布前检查。':'进入队列后页面可以继续操作；关闭页面不会取消发布；刷新或重新进入后会从服务端恢复该发布。'}</p>}</div></div></DraggablePanel> : null}
    {loadProgress ? <div className="fixed inset-0 flex items-center justify-center bg-black/40" style={{ zIndex: REVIEW_LAYER.confirmation }} role="dialog" aria-live="polite"><div className="w-[420px] max-w-[90vw] rounded-2xl border border-gray-200 bg-white shadow-xl"><div className="border-b border-gray-200 px-4 py-3 text-sm font-bold text-gray-900">正在加载审核包</div><div className="px-4 py-4 text-sm text-gray-700">{progressText(loadProgress)}</div><div className="px-4 pb-4"><div className="h-2 overflow-hidden rounded bg-gray-100"><div className="h-full w-3/5 animate-pulse rounded bg-blue-600" /></div></div></div></div> : null}
    {pendingConfirmation && typeof document !== 'undefined' ? createPortal(<div className="fixed inset-0 flex items-center justify-center bg-slate-950/45 p-4" style={{ zIndex: REVIEW_LAYER.confirmation }} role="dialog" aria-modal="true" aria-labelledby="review-confirmation-title"><div className="cm-modal-frame w-full max-w-[510px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"><div className="cm-modal-header flex items-center justify-between border-b border-slate-200 px-5 py-4"><h3 id="review-confirmation-title" className="text-lg font-bold text-slate-900">{pendingConfirmation.title}</h3><button type="button" className="text-sm text-slate-500 hover:text-slate-800" onClick={() => { setPendingConfirmation(null); setConfirmationReason(''); }}>取消</button></div><div className="cm-modal-body space-y-4 px-5 py-5"><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{pendingConfirmation.message}</p>{pendingConfirmation.writeDeleteFindings ? <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        {pendingConfirmation.writeDeleteFindings.map((finding,index)=><ReviewFindingDetails key={index} finding={finding} language={getApplicationSettings().preferences.language}/>)}
        <label className="flex items-start gap-2 font-semibold"><input type="checkbox" className="mt-1" checked={writeDeleteAcknowledged} onChange={event=>setWriteDeleteAcknowledged(event.target.checked)}/>{getApplicationSettings().preferences.language==='zh'?'确认删除所列要素，并跳过其他包对此要素的写入、图片和链接。':'Confirm deletion of the listed features and skip the other packages’ writes, pictures and links.'}</label>
      </div> : null}{pendingConfirmation.reasonLabel ? <label className="block text-sm font-medium text-slate-700">{pendingConfirmation.reasonLabel}<textarea autoFocus value={confirmationReason} onChange={(event) => setConfirmationReason(event.target.value)} rows={4} className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="请填写原因；该文字会随发布记录保留。" /></label> : null}</div><div className="cm-modal-actions flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4"><AppButton onClick={() => { setPendingConfirmation(null); setConfirmationReason(''); }} className="rounded-xl bg-white px-4 py-2 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">取消</AppButton><AppButton disabled={(Boolean(pendingConfirmation.writeDeleteFindings)&&!writeDeleteAcknowledged)||(!publishReady&&pendingConfirmation.releaseConfirmation)} onClick={() => { const action = pendingConfirmation; const reason = confirmationReason; setPendingConfirmation(null); setConfirmationReason(''); void Promise.resolve(action.onConfirm(reason)); }} className={`rounded-xl px-4 py-2 text-sm text-white ${pendingConfirmation.tone === 'rose' ? 'bg-rose-600 hover:bg-rose-700' : pendingConfirmation.tone === 'green' ? 'bg-green-600 hover:bg-green-700' : pendingConfirmation.tone === 'orange' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-blue-600 hover:bg-blue-700'}`}>{pendingConfirmation.confirmLabel}</AppButton></div></div></div>, document.body) : null}
  </>;
}
