import {detachedWorkspace} from './workspaceStorage';
import {isOfflineMode} from '../offline/mode';
import {webMessage} from '../i18n/web';
import { Component, createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ConfigDialog } from './ConfigDialog';
import {configurationSourceLabel} from '../configRuntime/formalConfiguration';
import { readFormalIdentity, type ConfigurationIdentity } from '../configRuntime/formalConfiguration';
import { initializeWorkspace, startDefaultWorkspace, resumeWorkspace, flushWorkspace, clearWorkspace, getWorkspaceState, subscribeWorkspace, needsWorkspaceExitPrompt, permitWorkspaceUnload,reopenWorkspaceAdmission } from './workspaceController';
import { currentValidation } from './workspaceValidation';
import type { WorkspaceCheckpoint } from './workspaceTypes';

const Navigation=createContext<(action:()=>void)=>void>(action=>action());
export const useWorkspaceNavigation=()=>useContext(Navigation);
export const useWorkspaceState=()=>useSyncExternalStore(subscribeWorkspace,getWorkspaceState);
export function useWorkspaceSelector<T>(select:(view:ReturnType<typeof getWorkspaceState>)=>T,equal:(a:T,b:T)=>boolean=Object.is):T{
  const cache=useRef<{value:T}>();
  const read=()=>{const value=select(getWorkspaceState());if(cache.current&&equal(cache.current.value,value))return cache.current.value;cache.current={value};return value;};
  return useSyncExternalStore(subscribeWorkspace,read);
}
export function shallowWorkspaceSelection<T extends object>(a:T,b:T):boolean{return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(key=>Object.is(a[key as keyof T],b[key as keyof T]));}

const metadataText=(value:unknown,fallback='未知')=>typeof value==='string'||typeof value==='number'?String(value):fallback;

class WorkspaceBoundary extends Component<{children:ReactNode;onReset:()=>void},{error:string}>{
  state={error:''};static getDerivedStateFromError(error:Error){return {error:error.message};}
  render(){return this.state.error?<div role="alert" className="m-6 rounded border bg-white p-5">{webMessage('web.WorkspaceHost.889849168e86')}{this.state.error}{webMessage('web.WorkspaceHost.45c7a4aa7cb5')}<button className="ml-3 rounded border p-2" onClick={this.props.onReset}>{webMessage('web.WorkspaceHost.18bcf5d8380e')}</button></div>:this.props.children;}
}
export function ConfigBootstrap({children,onClose}:{children:ReactNode;onClose:()=>void}){
  const [ready,setReady]=useState(false),[pending,setPending]=useState<WorkspaceCheckpoint>(),[error,setError]=useState(''),[busy,setBusy]=useState(false),[formal,setFormal]=useState<ConfigurationIdentity>();
  const [leaving,setLeaving]=useState(false),after=useRef<()=>void>(()=>undefined),workspace=useWorkspaceState();
  useEffect(()=>{let live=true;void initializeWorkspace().then(async stored=>{if(!live)return;if(stored.checkpoint){setPending(stored.checkpoint);if(!detachedWorkspace&&!isOfflineMode())void readFormalIdentity().then(value=>{if(live)setFormal(value);}).catch(()=>undefined);}else {await startDefaultWorkspace();if(live)setReady(true);}}).catch(reason=>{if(live)setError(String(reason));});return()=>{live=false;};},[]);
  useEffect(()=>{
    const hide=()=>{if(document.visibilityState==='hidden')void flushWorkspace().catch(()=>undefined);};
    const pagehide=()=>{void flushWorkspace().catch(()=>undefined);};
    window.addEventListener('pagehide',pagehide);document.addEventListener('visibilitychange',hide);
    return()=>{window.removeEventListener('pagehide',pagehide);document.removeEventListener('visibilitychange',hide);};
  },[]);
  const needsLeaveWarning=needsWorkspaceExitPrompt();
  useEffect(()=>{
    if(!needsLeaveWarning)return;
    const warn=(event:BeforeUnloadEvent)=>{if(needsWorkspaceExitPrompt()){event.preventDefault();event.returnValue='';}};
    window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);
  },[needsLeaveWarning]);
  useEffect(()=>{
    const show=(event:PageTransitionEvent)=>{if(!event.persisted)return;setReady(false);setPending(undefined);setError('');void reopenWorkspaceAdmission().then(async saved=>{if(saved.checkpoint)setPending(saved.checkpoint);else {await startDefaultWorkspace();setReady(true);}}).catch(reason=>setError(String(reason)));};
    window.addEventListener('pageshow',show);return()=>window.removeEventListener('pageshow',show);
  },[]);
  const choose=async(resume:boolean)=>{setBusy(true);setError('');try{if(resume&&pending)await resumeWorkspace(pending);else await startDefaultWorkspace();setPending(undefined);setReady(true);}catch(reason){setError(String(reason));}finally{setBusy(false);}};
  const finish=async(keep:boolean)=>{setBusy(true);setError('');try{if(keep)await flushWorkspace();else await clearWorkspace();setLeaving(false);permitWorkspaceUnload();after.current();}catch(reason){setError(String(reason));}finally{setBusy(false);}};
  const navigate=(action:()=>void)=>{after.current=action;if(needsWorkspaceExitPrompt())setLeaving(true);else void finish(true);};
  const status=currentValidation(pending?.validation,pending?.generation??-1)?pending?.validation?.report.valid?'已核验，尚未发布':'全局核验未通过':pending?.validation?'核验已失效':'尚未核验／有未保存内容';
  if(!ready)return <div className="flex h-screen items-center justify-center bg-slate-100">
    {pending?<ConfigDialog open title={webMessage('web.WorkspaceHost.113a037f5300')} onClose={onClose} busy={busy}>
      <p>{webMessage('web.WorkspaceHost.3cdda3c8b64c')}{metadataText(pending.config?.packageId,'未知配置')}{webMessage('web.WorkspaceHost.a665b7a74d12')}{metadataText(pending.config?.revision,'?')}{webMessage('web.WorkspaceHost.9c348ee2ed0b')}{metadataText(pending.config?.contractRevision,'?')}{pending.baselineSource ? webMessage('web.WorkspaceHost.ece0f01ec262',{value0:String(configurationSourceLabel(pending.baselineSource))}) : ''}</p>
      <p>{webMessage('web.WorkspaceHost.2bdf401cc2d1')}{metadataText(pending.updatedAt)} · {status}</p><p>{webMessage('web.WorkspaceHost.843088520f6f')}{formal?webMessage('web.WorkspaceHost.56027b9bb14d',{value0:String(formal.revision),value1:String(formal.contractRevision)}):webMessage('web.WorkspaceHost.54abfef95965')}</p>
      <p className="text-sm text-slate-600">{webMessage('web.WorkspaceHost.8a4e72ea3dac')}</p>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className="rounded bg-violet-600 px-3 py-2 text-white" onClick={()=>void choose(true)}>{webMessage('web.WorkspaceHost.fd4b9e3b6c68')}</button><button hidden={detachedWorkspace} disabled={busy} className="rounded border px-3 py-2" onClick={()=>void choose(false)}>{webMessage('web.WorkspaceHost.ba2e93e73037')}</button></div>{error?<p role="alert" className="break-words text-rose-700">{error}</p>:null}
    </ConfigDialog>:<div role="status" className="rounded border bg-white p-5">{error||'正在加载当前正式配置…'}{error?<button className="ml-3 rounded border px-3 py-2" onClick={()=>location.reload()}>{webMessage('web.WorkspaceHost.7bdd5ce1e298')}</button>:null}</div>}
  </div>;
  return <Navigation.Provider value={navigate}>{error&&!leaving?<div role="alert" className="fixed left-2 top-2 z-[5100] rounded border bg-white p-3 text-rose-800">{error}</div>:null}<WorkspaceBoundary onReset={()=>void startDefaultWorkspace().then(()=>location.reload()).catch(reason=>setError(String(reason)))}>{children}</WorkspaceBoundary>
    {workspace.writeError?<div role="alert" className="fixed bottom-2 left-2 z-[5100] max-w-lg rounded border border-rose-300 bg-white p-3 text-sm text-rose-800">{webMessage('web.WorkspaceHost.aecb4bb1c0a6')}{workspace.writeError}<button className="ml-2 rounded border p-1" onClick={()=>void flushWorkspace().catch(()=>undefined)}>{webMessage('web.WorkspaceHost.23666fef4ea4')}</button></div>:null}
    <ConfigDialog open={leaving} title={webMessage('web.WorkspaceHost.2c4c0b34f1ee')} onClose={()=>setLeaving(false)} busy={busy}><p>{workspace.validation&&currentValidation(workspace.validation,workspace.generation)?webMessage('web.WorkspaceHost.b901737265fa'):webMessage('web.WorkspaceHost.202f9953bc6b')}{webMessage('web.WorkspaceHost.1d08b98fdc74')}</p><p className="text-sm">{webMessage('web.WorkspaceHost.c755bf76b53c')}</p><div className="flex flex-wrap gap-2"><button disabled={busy} className="rounded bg-violet-600 px-3 py-2 text-white" onClick={()=>void finish(true)}>{webMessage('web.WorkspaceHost.c9cfc71577b0')}</button><button disabled={busy} className="rounded border px-3 py-2" onClick={()=>void finish(false)}>{webMessage('web.WorkspaceHost.7e896e9dedf3')}</button></div>{error?<p role="alert" className="text-rose-700">{error}</p>:null}</ConfigDialog>
  </Navigation.Provider>;
}
