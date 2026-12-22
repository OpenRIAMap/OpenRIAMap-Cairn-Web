import {useEffect,useRef,useState} from 'react';
import {Github,Database,SlidersHorizontal} from 'lucide-react';
import {SettingsDisclosure,SettingsSection} from './SettingsSection';
import AppButton from '@/components/ui/AppButton';
import {ConfigDialog} from '@/configStudio/ConfigDialog';
import {requireBusinessConfiguration} from '@/configRuntime/businessConfiguration';
import {dataSyncCommand,dataSyncState,type DataSyncJob,type DataSyncStatus} from './dataSnapshotSync';

const time=(value:string|null|undefined)=>value?new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'—';
function Job({job}:{job:DataSyncJob}){return <div className="space-y-1 rounded bg-slate-50 p-3 text-xs [overflow-wrap:anywhere]">
 <p className="font-semibold">{job.syncTarget==='web'?'配置和图库':'项目数据'} · #{job.sequence} · {job.trigger==='daily'?'每日自动':'手动'} · {dataSyncState(job.state)}</p>
 <p>请求：{time(job.requestedAt)} · 操作者：{job.actor.principalId}</p>
 {job.scheduledFor?<p>原定时间：{time(job.scheduledFor)}</p>:null}
 {job.target?<><p>实际捕获：{time(job.snapshotCapturedAt)}（北京时间）</p><p>发布集：{job.target.releaseId} · 批次 {job.target.publicationVersion} · 绑定修订 {job.target.indexRevision}</p><p>{job.target.worlds.map(w=>`${w.worldId} v${w.worldVersion}`).join('；')}</p></>:<p>轮到执行时读取最新 COS 数据，当前尚未确定目标版本。</p>}
 {job.project?<p>配置 r{job.project.configuration.revision} · 图库 {job.project.gallerySha256.slice(0,12)}</p>:null}
 {job.web?<p>生产部署 {job.web.state==='production-verified'?'已核验':'等待核验'} · {job.web.commitSha??'内容已匹配'}</p>:null}
 {job.progress?<p>进度：{Object.entries(job.progress).map(([k,v])=>`${k}: ${v}`).join(' · ')}</p>:null}
 <p>执行轮次：{job.attempts}{job.nextAttemptAt?` · 下次尝试：${time(job.nextAttemptAt)}`:''}</p>
 {job.mirrorConfirmedAt?<p>镜像确认：{time(job.mirrorConfirmedAt)}</p>:null}
 {job.completedAt?<p>任务完成：{time(job.completedAt)}</p>:null}
 {job.errorCategory||job.error?<p role="status" className={job.state==='failed'?'text-red-700':'text-amber-800'}>{job.errorCategory==='continuation'?'正常断点续跑':job.errorCategory} · {job.error}</p>:null}
 </div>;}

/** Mounted only for an authenticated reviewer in this service's source group.
 * The panel owns polling, never the server job. A lost enqueue response keeps
 * its request ID until an accepted response is received. */
export function GitHubDataSyncSettings({worldId,canConfigure=false}:{worldId:string;canConfigure?:boolean}){
 const [open,setOpen]=useState(false),[minimized,setMinimized]=useState(false),[busy,setBusy]=useState(false),[denied,setDenied]=useState(false);
 const [status,setStatus]=useState<DataSyncStatus|null>(null),[message,setMessage]=useState('');
 type SyncAction = 'enqueue' | 'enqueue-web';
 const action=useRef<SyncAction>('enqueue');
 const [submitting,setSubmitting]=useState<SyncAction>();
 const requestId=useRef<string|null>(null),enqueueLock=useRef(false),request=useRef<AbortController|null>(null),epoch=useRef(0);
 const close=()=>{epoch.current++;request.current?.abort();setOpen(false);setMinimized(false);};
 useEffect(()=>()=>{epoch.current++;request.current?.abort();},[]);
 useEffect(()=>{
   if(!open||minimized||denied)return;
   let active=true,timer:ReturnType<typeof setTimeout>;
   const poll=async()=>{
    const controller=new AbortController();request.current=controller;
    try{const value=await dataSyncCommand<DataSyncStatus>(worldId,{action:'inspect'},controller.signal);if(active)setStatus(value);}
    catch(error){if(active&&!controller.signal.aborted){setMessage(error instanceof Error?error.message:String(error));if((error as {status?:number}).status===401||(error as {status?:number}).status===403){setDenied(true);close();}}}
    finally{if(active)timer=setTimeout(poll,document.visibilityState==='visible'?5000:60000);}
   };
   void poll();return()=>{active=false;clearTimeout(timer);request.current?.abort();};
 },[open,minimized,denied,worldId]);
 const enqueue=async(target:SyncAction)=>{
   if (enqueueLock.current || busy || !status?.enabled || status.admissionPaused ||
       (target === 'enqueue-web' && (!status.webSyncEnabled || !canConfigure)) ||
       (requestId.current && action.current !== target)) return;
   enqueueLock.current = true;
   setSubmitting(target);
   setBusy(true);
   setMessage('');
   const generation = epoch.current;
   action.current = target;
   requestId.current ??= 'manual-' + crypto.randomUUID();
   try{
    await requireBusinessConfiguration();
    if(generation!==epoch.current)return;
    const result=await dataSyncCommand<{job:DataSyncJob}>(worldId,{action:action.current,requestId:requestId.current});
    requestId.current=null;
    if(generation!==epoch.current)return;
    setMessage(`已入队 #${result.job.sequence}。调度器将按队列顺序处理；关闭面板不取消任务。`);
    setStatus(await dataSyncCommand<DataSyncStatus>(worldId,{action:'inspect'}));
   }catch(error){if(generation===epoch.current)setMessage(`${error instanceof Error?error.message:String(error)} 下次重试将使用同一请求身份。`);}
   finally{enqueueLock.current=false;setSubmitting(undefined);setBusy(false);}
 };
 const retry=async(jobId:string)=>{setBusy(true);try{await dataSyncCommand(worldId,{action:'retry',jobId});setStatus(await dataSyncCommand<DataSyncStatus>(worldId,{action:'inspect'}));}catch(error){setMessage(String(error));}finally{setBusy(false);}};
 if(denied)return null;
 const button = (target: SyncAction, label: string) => {
   const retrying = requestId.current && action.current === target;
   const disabled = busy || !status?.enabled || status.admissionPaused || Boolean(requestId.current && !retrying);
   return <AppButton disabled={disabled} onClick={()=>void enqueue(target)}
     className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
     {submitting === target ? `正在提交${label}…` : retrying ? `重试${label}请求` : label}
   </AppButton>;
 };
 return <SettingsDisclosure title="GitHub 数据镜像" icon={Github} onToggle={event=>{if(!event.currentTarget.open)close();}}>
  <SettingsSection title="GitHub 数据镜像" icon={Github}>
   <p>按轮到执行时的最新 COS 数据创建快照，同步到 GitHub；不影响正常发布。</p>
   <p>范围：当前服务的全部已发布世界。每日 05:00（北京时间）自动入队。</p>
   <AppButton onClick={()=>{setMinimized(false);setOpen(true);}} className="rounded border px-3 py-2 text-sm">{minimized?'恢复镜像面板':'查看与请求同步'}</AppButton>
  </SettingsSection>
  <ConfigDialog open={open&&!minimized} title="GitHub 数据镜像" onClose={close} className="cm-settings-disclosures" footer={<>
    <div className="flex flex-wrap gap-2">
      {button('enqueue','数据同步')}
      {status?.webSyncEnabled&&canConfigure?button('enqueue-web','配置同步'):null}
    </div>
    <p className="mt-2 text-xs text-gray-500">只请求同步，不修改 COS 数据。关闭、缩小、退出登录均不取消已受理任务。</p>
  </>}>
   <div className="flex items-center justify-between gap-3"><p className="text-sm">当前服务的全部已发布世界</p><AppButton onClick={()=>{request.current?.abort();setMinimized(true);}} className="rounded border px-3 py-1 text-sm">缩小</AppButton></div>
   <p className="text-xs">每日 05:00（北京时间）自动入队；等待中的任务到队首后才捕获数据。</p>
   {status?<><p className="break-all text-xs">{status.scope.owner}/{status.scope.repository} · {status.scope.branch} · {status.scope.authorityGroupId}</p>
    {!status.enabled?<p role="status" className="text-amber-800">服务端尚未切换到定时快照模式，暂不可请求新同步。</p>:null}
    {status.admissionPaused?<p role="status" className="text-amber-800">同步新请求暂已暂停，当前队首仍可继续执行。</p>:null}
    {status.dailyAdmissionDeferred?<p role="status" className="text-amber-800">队列容量已满，{status.dailyAdmissionDeferred.date} 的自动入队暂缓；已受理项继续按序执行。</p>:null}
    <SettingsSection title="数据状态" icon={Database}><p>最近成功：{time(status.lastSuccess?.completedAt)}</p><p>已同步：批次 {status.lastSuccess?.source?.publicationVersion??'—'} · {status.lastSuccess?.source?.releaseId??'尚无记录'}</p><p>COS 当前：批次 {status.currentCos?.publicationVersion??'待核实'} · {status.currentCos?.releaseId??'—'}</p>{status.currentCosUnavailable?<p>暂未核实 COS 当前状态；不改变已完成同步的结果。</p>:status.lagging?<p>GitHub 尚未包含当前 COS 发布集，等待下次同步；正常发布不受影响。</p>:<p>GitHub 已与当前 COS 快照一致。</p>}</SettingsSection>
    {status.webSyncEnabled?<SettingsSection title="配置状态" icon={SlidersHorizontal}>
     <p>COS 配置 r{status.currentProject?.configuration.revision??'—'} · 图库 {status.currentProject?.gallerySha256.slice(0,12)??'—'}</p>
     <p>最近生产核验 {time(status.lastWebSuccess?.completedAt)} · {status.lastWebSuccess?.web?.deploymentId??'—'}</p>
     <p>Data 同步等待对应配置和图库在 Vercel 生产站点核验通过。</p>
    </SettingsSection>:null}
    <p className="text-sm">当前执行与排队：{status.current?1:0} 项执行头，{status.waiting.filter(j=>j.jobId!==status.current?.jobId).length} 项等待</p>
    {status.current?<Job job={status.current}/>:<p>当前空闲。</p>}
    <div className="max-h-60 space-y-2 overflow-auto" aria-label="镜像等待队列">{status.waiting.filter(j=>j.jobId!==status.current?.jobId).map(j=><Job key={j.jobId} job={j}/>)}</div>
    <details><summary>最近任务</summary><div className="max-h-60 space-y-2 overflow-auto">{status.recent.map(j=><div key={j.jobId}><Job job={j}/>{canConfigure&&j.state==='failed'?<AppButton className="rounded border px-3 py-1 text-sm" disabled={busy} onClick={()=>void retry(j.jobId)}>重试本次同步</AppButton>:null}</div>)}</div></details>
   </>:<p>正在读取同步状态…</p>}
   {message?<p role="status" className="whitespace-pre-wrap text-sm text-amber-800 [overflow-wrap:anywhere]">{message}</p>:null}
  </ConfigDialog>
 </SettingsDisclosure>;
}
