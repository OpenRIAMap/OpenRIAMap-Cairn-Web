import {webMessage} from '../../i18n/web';
import {remoteError} from '@/feedback/remoteFeedback';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {isOfflineMode} from '../../offline/mode';
import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';
import { requestReviewConfirmation } from './ReviewConfirmationHost';
import type { ReviewAuthorizationContext, ReviewReleaseControlPort, ReviewFailedRecoveryResult, ReviewFailedRecoveryCandidate, ReviewSubmissionSnapshot } from './contracts';

export function FailedSubmissionRecovery({ ids, actor, control, disabled, onWorking, onRecovered, observed = [], history, showWhenEmpty = false, label = '恢复发布待审' }: {
  ids: string[]; actor: ReviewAuthorizationContext; control: ReviewReleaseControlPort; disabled: boolean;
  onWorking: (active: boolean) => void; onRecovered: (ids: string[]) => Promise<void>; label?: string;
  observed?: ReviewSubmissionSnapshot[]; history?:ReviewSubmissionSnapshot; showWhenEmpty?: boolean;
}) {
  const [result,setResult]=useState<ReviewFailedRecoveryResult|null>(null),[message,setMessage]=useState('');
  const [targets,setTargets]=useState<ReviewFailedRecoveryCandidate[]>([]),[requestId,setRequestId]=useState(''),[needsCheck,setNeedsCheck]=useState(false);
  const [originHints,setOriginHints]=useState<Record<string,string>>({}),[originMissing,setOriginMissing]=useState<string[]>([]);
  useEffect(()=>{
    const receipt=history?.recovery,revision=history?.revisions.find(row=>row.revisionId===receipt?.revisionId);
    if(result||!history||receipt?.finalizationState!=='pending'||!Number.isSafeInteger(receipt.originalStateVersion)||!revision||revision.contentHash!==receipt.sha256)return;
    setRequestId(receipt.requestId);setTargets([{submissionId:history.submissionId,packageName:history.packageName,revisionId:receipt.revisionId,stateVersion:receipt.originalStateVersion!,sha256:receipt.sha256,byteLength:revision.byteLength,releaseId:receipt.releaseId}]);
    setResult({accepted:false,results:[{submissionId:history.submissionId,state:'pending',reason:'索引／审计收尾未完成'}]});setNeedsCheck(true);
  },[history?.submissionId,history?.recovery?.requestId,result]);
  useEffect(()=>{
    if(!needsCheck||!result||!requestId)return;
    let changed=false;
    const results:ReviewFailedRecoveryResult['results']=result.results.map(row=>{
      if(row.state==='pending'&&!row.reason)return row;
      const target=targets.find(item=>item.submissionId===row.submissionId),actual=observed.find(item=>item.submissionId===row.submissionId),receipt=actual?.recovery;
      if(!target||actual?.state!=='pending'||receipt?.requestId!==requestId||receipt.finalizationState!=='completed'
        ||receipt.revisionId!==target.revisionId||receipt.sha256!==target.sha256||receipt.releaseId!==target.releaseId||actual.stateVersion!==target.stateVersion+1)return row;
      changed=true;return {submissionId:row.submissionId,state:'pending',alreadyRecovered:true};
    });
    if(!changed)return;
    const accepted=results.every(row=>row.state==='pending'&&!row.reason);setResult({accepted,results});setNeedsCheck(!accepted);
    if(accepted)setMessage(webMessage('web.FailedSubmissionRecovery.0082ebab31a2'));
  },[observed,targets,requestId,needsCheck,result]);
  const current=useRef('');current.current=JSON.stringify([ids,ids.map(id=>[originHints[id]??'',observed.find(row=>row.submissionId===id)?.displayRevisionId])]);
  const errorText=(error:unknown)=>remoteError(error instanceof Error?error.message:String(error),getApplicationSettings().preferences.language);
  const authorized=actor.roles.some(role=>['reviewer','maintainer','admin'].includes(role))&&!isOfflineMode();
  const run=async()=>{
    if(!authorized||disabled||!control.precheckFailedRecovery||!control.confirmFailedRecovery||!ids.length)return;
    const selection=current.current;let attempted:ReviewFailedRecoveryCandidate[]=[],received=false;
    onWorking(true);setMessage('');setResult(null);setNeedsCheck(false);setTargets([]);
    try{
      const hints=ids.filter(id=>originHints[id]?.trim()).map(submissionId=>({submissionId,releaseId:originHints[submissionId].trim()}));
      const checked=await control.precheckFailedRecovery(ids,actor,hints);
      if(current.current!==selection){setMessage(webMessage('web.FailedSubmissionRecovery.75532b14d21d'));return;}
      setOriginMissing(checked.blockers.filter(row=>/review-recovery-origin-(unverified|not-found|reference-mismatch|authorization-unverified|ambiguous)/.test(row.reason)).map(row=>row.submissionId));
      const normalizedHints=(rows:typeof hints)=>JSON.stringify(rows.map(row=>[row.submissionId,row.releaseId]).sort((a,b)=>a[0].localeCompare(b[0])));
      if(hints.length&&(checked.protocolVersion!=='openriamap.failed-recovery.v2'||checked.capabilities?.originReleaseHints!==true
        ||normalizedHints(checked.originReleaseHints??[])!==normalizedHints(hints))){
        setMessage(webMessage('web.FailedSubmissionRecovery.7e46576c743f'));return;
      }
      const blockers=checked.blockers.map(row=>`${row.submissionId}：${errorText(row.reason)}`).join('\n');
      if(!['ready','blocked'].includes(checked.decision)||!checked.candidates.length){setMessage(blockers||'当前包不满足服务端恢复条件。');return;}
      const confirmed=await requestReviewConfirmation({title:webMessage('web.FailedSubmissionRecovery.966522882a25'),tone:'orange',confirmLabel:webMessage('web.FailedSubmissionRecovery.bd786ad067d1',{value0:String(checked.candidates.length)}),cancelLabel:webMessage('web.FailedSubmissionRecovery.2cd0f3be8738'),
        message:`可恢复 ${checked.candidates.length} 个；不可恢复 ${checked.blockers.length} 个。只处理下方已核对的合格集合。恢复后原内容与修订保留，审核状态灯保持；需重新保存审核决定并执行发布前检查。此操作不会立即发布数据。\n\n`+
          checked.candidates.map(row=>`${row.packageName}\n当前生命周期：失败；原因：${row.failureReason?errorText(row.failureReason):'服务端已核验为正式数据提交前失败'}\n${row.revisionId} · ${row.byteLength} 字节\nSHA-256：${row.sha256}\n状态版本：${row.stateVersion} · 原发布：${row.releaseId}`).join('\n\n')+(blockers?webMessage('web.FailedSubmissionRecovery.74d260a1c0e6')+blockers:'')});
      if(!confirmed||current.current!==selection)return;
      attempted=checked.candidates;setTargets(attempted);const id=`reopen-${crypto.randomUUID()}`;setRequestId(id);
      const reply=await control.confirmFailedRecovery(id,attempted,actor);received=true;setResult(reply);
      const unfinished=reply.results.some(row=>row.state!=='pending'||row.reason);setNeedsCheck(unfinished);
      await onRecovered(reply.results.filter(row=>row.state==='pending').map(row=>row.submissionId));
      setMessage(unfinished?webMessage('web.FailedSubmissionRecovery.ece03a353864'):webMessage('web.FailedSubmissionRecovery.e7a86a6949b1'));
    }catch(error){
      setMessage(errorText(error));
      if(attempted.length){
        if(!received)setResult({accepted:false,results:attempted.map(row=>({submissionId:row.submissionId,state:'uncertain',reason:'响应不完整，请核对服务端当前状态及原请求记录'}))});
        setNeedsCheck(true);
        try{await onRecovered([]);}catch(readError){setMessage(errorText(error)+webMessage('web.FailedSubmissionRecovery.35f47d59208c')+errorText(readError));}
      }
    }finally{onWorking(false);}
  };
  const recheck=async()=>{onWorking(true);try{await onRecovered([]);setMessage(webMessage('web.FailedSubmissionRecovery.4c149b4af571'));}catch(error){setMessage(errorText(error));}finally{onWorking(false);}};
  const resumeFinalization=async()=>{
    if(!authorized||disabled||!control.confirmFailedRecovery)return;
    const candidates=targets.filter(target=>observed.some(row=>row.submissionId===target.submissionId&&row.state==='pending'&&row.recovery?.requestId===requestId));
    if(!candidates.length)return;
    if(!await requestReviewConfirmation({title:webMessage('web.FailedSubmissionRecovery.a4244490b77e'),message:webMessage('web.FailedSubmissionRecovery.656308965b84'),confirmLabel:webMessage('web.FailedSubmissionRecovery.8da583080d9e'),cancelLabel:webMessage('web.FailedSubmissionRecovery.2cd0f3be8738'),tone:'orange'}))return;
    onWorking(true);try{const reply=await control.confirmFailedRecovery(requestId,candidates,actor);setResult(reply);setNeedsCheck(!reply.accepted||reply.results.some(row=>row.reason));await onRecovered(reply.results.filter(row=>row.state==='pending').map(row=>row.submissionId));setMessage(reply.accepted?webMessage('web.FailedSubmissionRecovery.b281e2e8796f'):webMessage('web.FailedSubmissionRecovery.87fedc8bca2c'));}catch(error){setMessage(errorText(error));}finally{onWorking(false);}
  };
  if(!control.precheckFailedRecovery||!control.confirmFailedRecovery)return null;
  if(!showWhenEmpty&&!ids.length&&!result&&!message)return null;
  const counts=result?{success:result.results.filter(row=>row.state==='pending'&&!row.reason).length,pending:result.results.filter(row=>row.state==='uncertain'||row.reason).length,skipped:result.results.filter(row=>row.state==='not-executed').length}:null;
  return <div className="space-y-2 text-xs" onClick={event=>event.stopPropagation()}>
    {ids.length||showWhenEmpty?<AppButton disabled={disabled||!authorized||!ids.length} onClick={()=>void run()} className="w-full justify-center rounded-lg border border-amber-600 px-3 py-2 text-amber-800 dark:text-amber-200"><RotateCcw className="h-4 w-4"/>{label}</AppButton>:null}
    {originMissing.filter(id=>ids.includes(id)).map(id=><label key={id} className="block space-y-1 break-all"><span>{webMessage('web.FailedSubmissionRecovery.1abaa103a78f')}{id}</span><span className="block opacity-70">{webMessage('web.FailedSubmissionRecovery.1fe16b97c305')}{observed.find(row=>row.submissionId===id)?.displayRevisionId??history?.displayRevisionId??'待服务端核对'}{webMessage('web.FailedSubmissionRecovery.59f3ca79f6a6')}</span><input aria-label={webMessage('web.FailedSubmissionRecovery.882e6238e8f0',{value0:String(id)})} value={originHints[id]??''} disabled={disabled||!authorized} onChange={event=>setOriginHints(previous=>({...previous,[id]:event.target.value}))} placeholder={webMessage('web.FailedSubmissionRecovery.230fa6aa1cef')} className="w-full rounded border border-gray-400 bg-transparent p-2"/></label>)}
    {counts?<p role="status">{webMessage('web.FailedSubmissionRecovery.744b48e64720')}{counts.success}{webMessage('web.FailedSubmissionRecovery.bb84939efcbf')}{counts.pending}{webMessage('web.FailedSubmissionRecovery.73e828ee8116')}{counts.skipped}</p>:null}
    {result?<div className="max-h-40 overflow-y-auto break-all" tabIndex={0} aria-label={webMessage('web.FailedSubmissionRecovery.dff47b11a35f')}>{result.results.map(row=>{const target=targets.find(item=>item.submissionId===row.submissionId),actual=observed.find(item=>item.submissionId===row.submissionId);return <div key={row.submissionId} className="mb-2"><p>{row.submissionId}：{row.state==='pending'?webMessage('web.FailedSubmissionRecovery.18c26d6328c7'):row.state==='not-executed'?webMessage('web.FailedSubmissionRecovery.231fe2204265'):webMessage('web.FailedSubmissionRecovery.9640aa814a6a')}{row.reason?` · ${errorText(row.reason)}`:''}</p><p>{target?.packageName} · {target?.revisionId}</p>{needsCheck&&actual?<p>{webMessage('web.FailedSubmissionRecovery.47caa48398e9')}{actual.state}{webMessage('web.FailedSubmissionRecovery.180d5fd266d0')}{actual.stateVersion}{actual.recovery?.requestId===requestId?webMessage('web.FailedSubmissionRecovery.bd29cae9b7e1'):''}</p>:null}</div>;})}</div>:null}
    {needsCheck&&targets.some(target=>observed.some(row=>row.submissionId===target.submissionId&&row.state==='pending'&&row.recovery?.requestId===requestId&&row.recovery.finalizationState==='pending'))?<AppButton disabled={disabled||!authorized} onClick={()=>void resumeFinalization()} className="rounded border px-3 py-2">{webMessage('web.FailedSubmissionRecovery.a4244490b77e')}</AppButton>:null}
    {needsCheck?<AppButton disabled={disabled||!authorized} onClick={()=>void recheck()} className="rounded border px-3 py-2">{webMessage('web.FailedSubmissionRecovery.379af50aba28')}</AppButton>:null}
    {message?<p role="status" className="whitespace-pre-wrap break-words">{message}</p>:null}
  </div>;
}
