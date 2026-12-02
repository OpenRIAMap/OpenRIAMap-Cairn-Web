import {remoteError} from '@/feedback/remoteFeedback';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';
import { requestReviewConfirmation } from './ReviewConfirmationHost';
import type { ReviewAuthorizationContext, ReviewReleaseControlPort, ReviewFailedRecoveryResult } from './contracts';

export function FailedSubmissionRecovery({ ids, actor, control, disabled, onWorking, onRecovered, label = '恢复待审' }: {
  ids: string[]; actor: ReviewAuthorizationContext; control: ReviewReleaseControlPort; disabled: boolean;
  onWorking: (active: boolean) => void; onRecovered: (ids: string[]) => Promise<void>; label?: string;
}) {
  const [result, setResult] = useState<ReviewFailedRecoveryResult | null>(null), [message,setMessage] = useState('');
  const current = useRef(''); current.current = JSON.stringify(ids);
  const run = async () => {
    if (!control.precheckFailedRecovery || !control.confirmFailedRecovery || !ids.length) return;
    const selection = current.current; onWorking(true); setMessage(''); setResult(null);
    try {
      const checked = await control.precheckFailedRecovery(ids,actor);
      if (current.current !== selection) { setMessage('选择已变化，请重新检查恢复范围。'); return; }
      if (checked.decision !== 'ready') { setMessage(checked.blockers.map(row=>`${row.submissionId}：${remoteError(row.reason,getApplicationSettings().preferences.language)}`).join('\n') || '当前包不满足服务端恢复条件。'); return; }
      const confirmed = await requestReviewConfirmation({ title:'恢复失败包为待审', tone:'orange', confirmLabel:'确认恢复待审', cancelLabel:'取消',
        message:`将恢复以下 ${checked.candidates.length} 个包的生命周期。此操作保留修订和原文件，审核灯仍需另行保存；不会发布数据。\n`+
          checked.candidates.map(row=>`${row.packageName}\n${row.revisionId} · ${row.byteLength} 字节\nSHA-256：${row.sha256}\n状态版本：${row.stateVersion} · 原发布：${row.releaseId}`).join('\n\n') });
      if (!confirmed || current.current !== selection) return;
      const reply = await control.confirmFailedRecovery(`reopen-${crypto.randomUUID()}`,checked.candidates,actor);
      setResult(reply);
      await onRecovered(reply.results.filter(row=>row.state==='pending').map(row=>row.submissionId));
      setMessage('恢复结果已刷新。请重新保存这些包的审核状态，再进行发布前检查。其他包未保存的状态灯已保留。');
    } catch (error) { setMessage(remoteError(error instanceof Error?error.message:String(error),getApplicationSettings().preferences.language)); }
    finally { onWorking(false); }
  };
  if (!control.precheckFailedRecovery || !control.confirmFailedRecovery) return null;
  if(!ids.length&&!result&&!message)return null;
  return <div className="space-y-2 text-xs" onClick={event=>event.stopPropagation()}>
    {ids.length?<AppButton disabled={disabled||!ids.length} onClick={()=>void run()} className="w-full justify-center rounded-lg border border-amber-600 px-3 py-2 text-amber-800 dark:text-amber-200"><RotateCcw className="h-4 w-4"/>{label}</AppButton>:null}
    {result?<div className="max-h-40 overflow-y-auto break-all" tabIndex={0} aria-label="逐包恢复结果">{result.results.map(row=><p key={row.submissionId}>{row.submissionId}：{row.state==='pending'?'已恢复待审':row.state==='not-executed'?'未执行':'状态待核对'}{row.reason?` · ${remoteError(row.reason,getApplicationSettings().preferences.language)}`:''}</p>)}</div>:null}
    {message?<p role="status" className="whitespace-pre-wrap break-words">{message}</p>:null}
  </div>;
}
