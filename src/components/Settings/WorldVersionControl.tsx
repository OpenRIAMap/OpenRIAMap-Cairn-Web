import {webMessage} from '../../i18n/web';
import {isOfflineMode,assertOnlineOperation} from '../../offline/mode';
import { useEffect,useState } from 'react';
import AppButton from '@/components/ui/AppButton';
import { ConfigDialog } from '@/configStudio/ConfigDialog';
import { requestReviewConfirmation } from '@/components/Review/ReviewConfirmationHost';
import { requireBusinessConfiguration } from '@/configRuntime/businessConfiguration';
import { reviewEndpoint } from '@/core/project/applicationRuntime';
import { getRuleDataSourceSnapshot } from '@/components/Rules/data/formalDataSourceRuntime';
import type { FormalReleaseSet } from '@/components/Rules/data/formalReleaseReader';

type Plan = {operationId:string;planSha256:string;plan:{action:string;reason:string;worldId:string|null;targetVersion:number|null;expiresAt:number;before:{worldVersion:number;dataReleaseId:string;contentSha256:string}|null};publicationVersion:number};
type Progress = {operationId:string;state:string;error?:string};
const errors:Record<string,string>={
  'world-version-target-occupied':webMessage('web.WorldVersionControl.1074986637c7'),
  'world-version-precheck-stale':webMessage('web.WorldVersionControl.5964df01c696'),
  'world-version-operation-pending':webMessage('web.WorldVersionControl.fc37cab06fee'),
  'world-version-review-release-pending':webMessage('web.WorldVersionControl.c15f4214d6c4'),
  'world-version-management-disabled':webMessage('web.WorldVersionControl.e6cd4113ad8e'),
  'world-version-target-invalid':webMessage('web.WorldVersionControl.ac781b35ead8'),
  'world-version-operation-running':webMessage('web.WorldVersionControl.fa0273b3b3d0'),
  'role-not-authorized':webMessage('web.WorldVersionControl.89a87b5e6a3b'),
};
const stages:Record<string,string>={prepared:'已预检',authorizing:'正在记录授权',queued:'已排队',committing:'正在提交编号',committed:'编号已生效，正在补齐登记','mirror-pending':'等待镜像完成',completed:'已完成','recovery-required':'需要恢复原任务',failed:'未生效，请重新预检'};
export async function worldVersionCommand<T>(request:Record<string,unknown>):Promise<T>{
  assertOnlineOperation('world-version-control');
  const response=await fetch(reviewEndpoint('control'),{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify({operation:'world-version',request})});
  const value=await response.json();
  if(!response.ok)throw Error(errors[value?.error]??value?.error??`世界版本管理请求失败（HTTP ${response.status}）。`);
  return value as T;
}

/** No service requests on mount. Only the maintainer's explicit action opens this flow. */
export function WorldVersionControl({worldId,name,canManage,onChanged}:{worldId:string;name:string;canManage:boolean;onChanged:()=>Promise<void>}){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [state,setState]=useState<{initialized:boolean;current:FormalReleaseSet;active:{operationId:string;state:string}|null}|null>(null);
  const [target,setTarget]=useState('1'),[reason,setReason]=useState(''),[plan,setPlan]=useState<Plan|null>(null),[progress,setProgress]=useState<Progress|null>(null);
  useEffect(()=>{if(!plan)return;const timer=setTimeout(()=>{setPlan(null);setMessage(webMessage('web.WorldVersionControl.170e91da62e1'));},Math.max(0,plan.plan.expiresAt-Date.now()));return()=>clearTimeout(timer);},[plan]);
  const run=async(action:()=>Promise<void>)=>{setBusy(true);setMessage('');try{await action();}catch(error){setMessage(error instanceof Error?error.message:String(error));}finally{setBusy(false);}};
  const remoteWorld=getRuleDataSourceSnapshot(worldId).remoteWorldId??worldId;
  const binding=state?.current.worldBindings?.find(b=>b.worldId===remoteWorld);
  const show=()=>void run(async()=>{
    await requireBusinessConfiguration();
    setPlan(null);setProgress(null);setTarget('1');setReason('');
    const value=await worldVersionCommand<NonNullable<typeof state>>({action:'inspect'});
    setState(value);setOpen(true);
  });
  const precheck=()=>void run(async()=>{
    const number=Number(target);
    if(state?.initialized&&(!Number.isSafeInteger(number)||number<1))throw Error(errors['world-version-target-invalid']);
    setPlan(await worldVersionCommand<Plan>({action:'precheck',request:{action:state?.initialized?'reassign':'initialize',worldId:remoteWorld,targetVersion:number,reason,readerProtocol:'openriamap.formal-release-reader.v3'}}));
  });
  const confirm=()=>void run(async()=>{
    if(!plan)return;
    const accepted=await requestReviewConfirmation({title:plan.plan.action==='initialize'?webMessage('web.WorldVersionControl.34e10c458495'):webMessage('web.WorldVersionControl.4475ae714118'),message:plan.plan.action==='initialize'
      ?webMessage('web.WorldVersionControl.0a4c48cc29f2',{value0:String(state?.current.worlds.join('、')),value1:String(plan.publicationVersion)})
      :webMessage('web.WorldVersionControl.10ad3e051dfc',{value0:String(name),value1:String(remoteWorld),value2:String(plan.plan.before?.worldVersion),value3:String(plan.plan.targetVersion)}),confirmLabel:webMessage('web.WorldVersionControl.68a35e224268'),cancelLabel:webMessage('web.WorldVersionControl.2cd0f3be8738'),tone:'orange'});
    if(!accepted)return;
    await requireBusinessConfiguration();
    setProgress(await worldVersionCommand<Progress>({action:'confirm',request:{operationId:plan.operationId,planSha256:plan.planSha256}}));
  });
  const query=(recover=false)=>void run(async()=>{
    const operationId=progress?.operationId??state?.active?.operationId;
    if(!operationId)return;
    const result=await worldVersionCommand<Progress>({action:recover?'recover':'progress',operationId});setProgress(result);
    if(result.state==='completed'){
      setPlan(null);setState(await worldVersionCommand<NonNullable<typeof state>>({action:'inspect'}));
      await onChanged();setMessage(webMessage('web.WorldVersionControl.10bebc53eced'));
    }
  });
  if(isOfflineMode()||!canManage)return null;
  return <div className="mt-2 space-y-2">
    <AppButton type="button" onClick={show} disabled={busy} className="rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 disabled:opacity-50">{webMessage('web.WorldVersionControl.5da310660f8b')}</AppButton>
    {!open&&message?<p role="alert" className="text-red-600">{message}</p>:null}
    <ConfigDialog open={open} title={webMessage('web.WorldVersionControl.722634a4da39')} busy={busy} onClose={()=>setOpen(false)}>
      <div className="space-y-1 rounded border bg-slate-50 p-3 text-sm"><p>{webMessage('web.WorldVersionControl.329c6907bd8d')}{name}（{remoteWorld}）</p><p>{webMessage('web.WorldVersionControl.829d4a0da918')}{binding?.authorityGroupId??'服务端正式数据来源'}</p><p>{webMessage('web.WorldVersionControl.0ec4c61b165e')}{state?.current.publicationVersion??state?.current.formalVersion??'—'}</p><p>{webMessage('web.WorldVersionControl.b579e2d4b0fd')}{binding?.worldVersion??state?.current.formalVersion??'—'}</p><p className="break-all">{webMessage('web.WorldVersionControl.61b7468f6615')}{binding?.dataReleaseId??state?.current.releaseId}</p></div>
      {!progress&&(!state?.active||state.active.state!=='active')?<>
        {!state?.initialized?<p className="text-sm text-amber-800">{webMessage('web.WorldVersionControl.f96ef9bdd99c')}</p>:<label className="block text-sm">{webMessage('web.WorldVersionControl.86f3e8ce2aff')}<input aria-label={webMessage('web.WorldVersionControl.86f3e8ce2aff')} type="number" min="1" step="1" className="mt-1 w-full rounded border px-3 py-2" value={target} disabled={busy} onChange={event=>{setTarget(event.target.value);setPlan(null);}}/></label>}
        <label className="block text-sm">{webMessage('web.WorldVersionControl.56c57e9f1629')}<textarea aria-label={webMessage('web.WorldVersionControl.56c57e9f1629')} className="mt-1 w-full rounded border px-3 py-2" maxLength={1000} value={reason} disabled={busy} onChange={event=>{setReason(event.target.value);setPlan(null);}}/></label>
        <p className="text-xs text-gray-600">{state?.initialized?webMessage('web.WorldVersionControl.d5de29338236'):webMessage('web.WorldVersionControl.1f9ba57e1d39')}</p>
        {plan?<div className="rounded border border-blue-200 bg-blue-50 p-3 text-sm">{plan.plan.action==='initialize'?webMessage('web.WorldVersionControl.75aac5785bc7',{value0:String(plan.publicationVersion)}):webMessage('web.WorldVersionControl.8a1d7625d3ba',{value0:String(plan.plan.before?.worldVersion),value1:String(plan.plan.targetVersion)})}<p>{webMessage('web.WorldVersionControl.300037666a86')}{new Date(plan.plan.expiresAt).toLocaleTimeString('zh-CN')}</p></div>:null}
        <div className="flex gap-2"><AppButton disabled={busy||!reason.trim()} onClick={precheck} className="rounded bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50">{webMessage('web.WorldVersionControl.3b5e1040d982')}</AppButton><AppButton disabled={busy||!plan||plan.plan.expiresAt<=Date.now()} onClick={confirm} className="rounded bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-50">{webMessage('web.WorldVersionControl.68a35e224268')}</AppButton></div>
      </>:null}
      {progress||state?.active?.state==='active'?<div className="space-y-2 rounded border p-3 text-sm">
        <p className="break-all">{webMessage('web.WorldVersionControl.9bf6abcc0b04')}{progress?.operationId??state?.active?.operationId}</p><p>{webMessage('web.WorldVersionControl.86344fd28ab4')}{progress?.state?(stages[progress.state]??progress.state):webMessage('web.WorldVersionControl.694b71bc8013')}</p>
        {progress?.error?<p role="alert" className="text-red-600">{errors[progress.error]??progress.error}</p>:null}
        {(progress?.operationId??state?.active?.operationId)?.startsWith('world-version-')?<div className="flex gap-2">
          <AppButton onClick={()=>query()} disabled={busy} className="rounded border px-3 py-2">{webMessage('web.WorldVersionControl.4b5259c48fa1')}</AppButton>
          {progress?.state==='failed'?<AppButton disabled={busy} onClick={()=>{setProgress(null);setPlan(null);void run(async()=>setState(await worldVersionCommand<NonNullable<typeof state>>({action:'inspect'})));}} className="rounded border px-3 py-2">{webMessage('web.WorldVersionControl.75e2fabcb4a0')}</AppButton>:progress?.state!=='completed'?<AppButton onClick={()=>query(true)} disabled={busy} className="rounded border px-3 py-2">{webMessage('web.WorldVersionControl.2a8e3ea6273e')}</AppButton>:null}
        </div>:<p>{webMessage('web.WorldVersionControl.5e1470f75669')}</p>}
      </div>:null}
      {message?<p role="status" className="text-sm text-amber-800">{message}</p>:null}
    </ConfigDialog>
  </div>;
}
