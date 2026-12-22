import {navigateMapMode} from '../../offline/navigation';
import {isOfflineMode} from '../../offline/mode';
import {projectAssetsEnabled} from '@/configRuntime/projectGallery';
import {Loader2} from 'lucide-react';
import {useRef,useSyncExternalStore} from 'react';
import {useLoadingStore} from '@/store/loadingStore';
import {useRuleDataStore} from '@/store/ruleDataStore';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {subscribeFormalConfiguration,getConfigurationRecovery,confirmLocalFormalConfiguration, retryFormalConfiguration, switchStartupConfigurationSource, confirmStartupConfigurationSource, configurationSourceLabel} from '@/configRuntime/formalConfiguration';

/** Owned by App: stays mounted across configuration activation and map creation. */
export function LoadingOverlay({initial=true}:{initial?:boolean}){
  const state=useLoadingStore(),failure=useRuleDataStore(s=>s.dataSourceFailure);
  const recovery=useSyncExternalStore(subscribeFormalConfiguration,getConfigurationRecovery);
  const dualSources = projectAssetsEnabled() && !isOfflineMode();
  const floor=useRef({task:'',progress:0}),task=initial&&!state.initialized?'startup':state.activeFlowId??'idle';
  if(floor.current.task!==task)floor.current={task,progress:0};
  const configurationPending=initial&&!state.initialized&&state.configurationStatus!=='ready';
  if(failure&&!configurationPending||!state.isLoading&&(!initial||state.initialized))return null;
  const english=getApplicationSettings().preferences.language==='en',configuring=initial&&state.configurationStatus!=='ready'&&!state.initialized;
  const failed=state.configurationStatus==='error'||state.stages.some(s=>s.status==='error');
  const stage=state.stages.find(s=>s.status==='loading')??state.stages.find(s=>s.status==='error')??state.stages.find(s=>s.status==='pending')??state.stages[state.stages.length-1];
  const done=state.stages.filter(s=>s.status==='success'||s.status==='warning').length,base=state.initialized||!initial?0:20;
  const completedProgress=configuring?(state.configurationStatus==='verifying'?15:state.configurationStatus==='downloading'?8:2):base+(state.stages.length?done/state.stages.length:0)*(100-base);
  const progress=Math.max(floor.current.progress,completedProgress);floor.current.progress=progress;
  const label=configuring?(recovery?.confirmation?'确认 Web 部署副本':failed?(english?'Configuration could not be loaded':'配置加载失败'):state.configurationStatus==='verifying'?(english?'Verifying configuration':'正在核验配置'):state.configurationStatus==='downloading'?(english?'Downloading current configuration':'正在下载最新配置'):(isOfflineMode()?'正在核验本地配置':english?'Checking cloud configuration':'正在检查云端配置')):(stage?.label??(english?'Preparing world data':'正在准备世界数据'));
  return <div data-global-loading className="fixed inset-0 z-[29000] flex items-center justify-center bg-black/25 p-4 backdrop-blur-md" aria-busy={!failed}>
    <section className="cm-modal-frame w-[min(92vw,420px)] rounded-2xl border p-6 shadow-xl" style={{background:'var(--cm-panel-bg,#fff)',color:'var(--cm-panel-ink,#222)',borderColor:'var(--cm-panel-line,#ccc)'}} role={failed?'alert':'status'}>
      <h2 className="cm-modal-header text-lg font-bold">{english?'Loading map':'地图加载中'}</h2>
      <div className="cm-modal-body">
      <div className="mt-4 h-2 overflow-hidden rounded bg-black/10" role="progressbar" aria-label={english?'Loading progress':'加载进度'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><div className="h-full rounded bg-blue-500 transition-[width] duration-200 motion-reduce:transition-none" style={{width:Math.min(progress,failed?99:100)+'%'}}/></div>
      <p className="mt-4 flex min-h-6 items-center gap-2 break-words text-sm">{!failed?<span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none"/></span>:null}<span className="min-w-0">{label}</span></p>
      {recovery?.confirmation ? <p role="status" className="mt-3 text-sm">{recovery.confirmation}</p> : null}
      {state.configurationError&&!recovery?.confirmation?<><p className="mt-3 text-sm">{recovery?.target?(english?'The current cloud configuration could not be activated.':'最新云端配置未能启用。'):(english?'The latest cloud configuration could not be confirmed.':'无法确认最新云端配置。')}</p>{recovery?.target?<p className="mt-2 text-sm">{english?'Target':'目标'}：r{recovery.target.revision} / c{recovery.target.contractRevision}</p>:null}<p className="mt-2 text-sm">{recovery?.cached?`${english?'Verified local configuration':'已核验本地正式配置'}：r${recovery.cached.identity.revision} / c${recovery.cached.identity.contractRevision}`:(english?'No valid local configuration is available.':'没有可用的已核验本地正式配置。')}</p><details className="mt-2 max-h-40 overflow-auto break-all text-xs"><summary>{english?'Diagnostic details':'诊断详情'}</summary><span className="whitespace-pre-wrap">{state.configurationError}</span></details></>:null}
      </div>
      {recovery?.confirmation?<div className="cm-modal-actions mt-3 flex gap-2">
        <button className="rounded border px-3 py-2" onClick={()=>confirmStartupConfigurationSource(true)}>确认，使用 Web 部署副本</button>
        <button className="rounded border px-3 py-2" onClick={()=>confirmStartupConfigurationSource(false)}>返回 COS</button>
      </div>:state.configurationError?<div className="cm-modal-actions flex flex-wrap gap-2"><button className="mt-3 rounded border px-3 py-2 disabled:opacity-50" disabled={!recovery?.cached} onClick={confirmLocalFormalConfiguration}>{english?'Confirm, use local configuration':'确认，使用本地配置'}</button><button className="mt-3 rounded border px-3 py-2" onClick={()=>dualSources && recovery ? retryFormalConfiguration() : location.reload()}>{dualSources && recovery ? `重试 ${configurationSourceLabel(recovery.source)}` : english?'Try again':'再次尝试'}</button>{recovery&&dualSources?<button className="mt-3 rounded border px-3 py-2" onClick={switchStartupConfigurationSource}>{recovery.source==='cos'?'改用 Web 部署副本':'切回 COS'}</button>:null}<button className="mt-3 rounded border px-3 py-2" onClick={()=>void navigateMapMode('offline')}>启用离线模式</button></div>:null}
    </section>
  </div>;
}
export default LoadingOverlay;
