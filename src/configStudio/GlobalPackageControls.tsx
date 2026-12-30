import {webMessage} from '../i18n/web';
import {isOfflineMode} from '../offline/mode';
import {remoteError,remoteState} from '../feedback/remoteFeedback';
import {ConfigurationDifferences} from './ConfigurationDifferences';
import {DiagnosticGroups} from './DiagnosticGroups';
import {editVersionName} from './editAudit';
import { checkPublicationWebDeployment, publicationTargetLabel, type PublicationWebState } from './publicationDeployment';
import {HelpLabel} from './SettingHelp';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ConfigDialog } from './ConfigDialog';
import type { ConfigPackageV3, MountedFeatureRecord } from './types';
import { validateConfigPackage } from './runtime';
import { buildConfigPackageArchive, buildTemporaryConfigArchive, downloadConfigPackage } from './package';
import {useWorkspaceState} from './ConfigBootstrap';
import {getWorkspaceState,recordWorkspaceValidation,flushWorkspace,invalidateWorkspaceValidation,acknowledgePublishedWorkspace} from './workspaceController';
import {validateWorkspace,currentValidation,VALIDATION_SESSION} from './workspaceValidation';
import type {WorkspaceValidation} from './workspaceTypes';
import { readDurableActiveConfig, stableConfigText } from './defaultConfigProvider';
import { ADOPTED_PUBLICATION_CONTRACT, CONFIGURATION_RULES_VERSION, readFormalIdentity, sha256Bytes, type ConfigurationIdentity } from '../configRuntime/formalConfiguration';

type Gate = { snapshot: string; records: string; base: string; rules: string; run: WorkspaceValidation };
import {command,type ServerResult} from '../hosts/ria/studioPublication';
import {detachedWorkspace} from './workspaceStorage';
import {freezeSubmission,checkpoint} from './workspaceController';

export function GlobalPackageControls({ config, validationBaseline, records = [], hasDraft, formalBlocked=false, onValidated, onSaved, onMessage }: { config:ConfigPackageV3; validationBaseline?:ConfigPackageV3; records?:MountedFeatureRecord[]; hasDraft:boolean; formalBlocked?:boolean; onValidated?:(run:WorkspaceValidation)=>void; onSaved:(value:ConfigPackageV3)=>void; onMessage:(value:string)=>void }) {
  const workspace=useWorkspaceState();const language=config.application?.preferences.language??'zh';
  const [temporaryOpen,setTemporaryOpen]=useState(false),[cacheFailure,setCacheFailure]=useState('');
  const [base,setBase] = useState<ConfigurationIdentity>();
  const [gate,setGate] = useState<Gate>();
  const [open,setOpen] = useState(false), [busy,setBusy] = useState(false), [message,setMessage] = useState('');
  const [server,setServer] = useState<ServerResult>(), [warningsAccepted,setWarningsAccepted] = useState(false);
  const [authenticated,setAuthenticated] = useState(false);
  const [serverRevision,setServerRevision]=useState(0);
  const [web,setWeb]=useState<PublicationWebState>();
  const [webChecking,setWebChecking]=useState(false);
  const [webCheck,setWebCheck]=useState(0);
  const operationId=useRef(crypto.randomUUID());
  const snapshot = useMemo(()=>stableConfigText(config),[config]);
  const recordText = useMemo(()=>stableConfigText(records),[records]);
  const candidate = useRef<{config:ConfigPackageV3;generation:number;blob:Blob;snapshotHash:string;archiveHash:string;requestId:string;baseKey:string}>();
  const live = useRef({snapshot,recordText,hasDraft,base}); live.current={snapshot,recordText,hasDraft,base};
  const baseKey=base?stableConfigText(base):'';
  const checked = !!gate && !hasDraft && gate.snapshot===snapshot && gate.records===recordText && gate.rules===CONFIGURATION_RULES_VERSION && currentValidation(gate.run,workspace.generation);
  const downloadReady = checked && !formalBlocked && gate.run.report.valid;
  const baselineMatches = Boolean(base && workspace.baselineIdentity && stableConfigText(workspace.baselineIdentity) === baseKey);
  const valid = !detachedWorkspace && !isOfflineMode() && downloadReady && baselineMatches && gate.base === baseKey;
  const inform = (value:string)=>{const text=remoteError(value,language);setMessage(text);onMessage(text);};
  useEffect(()=>{if(detachedWorkspace||isOfflineMode()){setBase(undefined);return;}let active=true;const check=()=>void readFormalIdentity().then(value=>{if(active)setBase(value);}).catch(error=>{if(active){setBase(undefined);setGate(undefined);inform(String(error));}});check();const timer=setInterval(check,60000);window.addEventListener('focus',check);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',check);};},[]);
  useEffect(()=>{setGate(current=>current&&!hasDraft&&current.snapshot===snapshot&&current.records===recordText&&current.run.generation===workspace.generation?current:undefined);},[snapshot,recordText,hasDraft,workspace.generation]);
  // A remote baseline change after activation must not erase the tracked task.
  useEffect(()=>{setServer(undefined);setWeb(undefined);setAuthenticated(false);candidate.current=undefined;setWarningsAccepted(false);setServerRevision(0);operationId.current=crypto.randomUUID();},[snapshot,recordText,hasDraft]);
  useEffect(()=>{
    if(server?.state!=='complete'||!server.identity){setWeb(undefined);setWebChecking(false);return;}
    const abort=new AbortController();setWebChecking(true);
    void checkPublicationWebDeployment(server.identity,abort.signal).then(async result=>{
      if(abort.signal.aborted)return;setWeb(result);
      const value=candidate.current;
      if(value&&server.jobId!==checkpoint().frozen?.jobId)return;
      if(result.state==='ready'&&value&&server.identity)try{
        const saved=await acknowledgePublishedWorkspace(server.identity,value.config,result.source,result.gallerySha256,value.generation);onSaved(saved);setBase(server.identity);inform('正式发布身份与正文摘要已确认，已发布审计保留在发布包中；后续编辑从新的正式基线开始。');
      }catch(error){inform(String(error));}
    }).finally(()=>{if(!abort.signal.aborted)setWebChecking(false);});
    return()=>abort.abort();
  },[server?.state,server?.identity,webCheck]);
  useEffect(()=>{
    const run=workspace.validation;if(!run||run.sessionId!==VALIDATION_SESSION||hasDraft||!currentValidation(run,workspace.generation))return;
    let live=true;
    void Promise.all([snapshot,recordText].map(text=>sha256Bytes(new TextEncoder().encode(text)))).then(([configHash,recordsHash])=>{
      if(live&&run.configFingerprint===configHash&&run.recordsFingerprint===recordsHash)setGate({snapshot,records:recordText,base:baseKey,rules:CONFIGURATION_RULES_VERSION,run});
    });return()=>{live=false;};
  },[workspace.validation,workspace.generation,snapshot,recordText,hasDraft]);
  useEffect(()=>{
    let live=true;void sha256Bytes(new TextEncoder().encode(recordText)).then(hash=>{const run=getWorkspaceState().validation;if(live&&run&&run.recordsFingerprint!==hash)invalidateWorkspaceValidation();});return()=>{live=false;};
  },[recordText]);
  const validate = async()=>{
    if(hasDraft){inform('请先保存或放弃所有区域、工作流和 Class 树草稿。');return;}
    setBusy(true);try{
      const run=await validateWorkspace(config,records,getWorkspaceState().generation,validationBaseline);
      if(live.current.snapshot!==snapshot||live.current.hasDraft||live.current.recordText!==recordText)throw Error(webMessage('web.GlobalPackageControls.1d8dced7799c'));
      recordWorkspaceValidation(run);setGate({snapshot,records:recordText,base:baseKey,rules:CONFIGURATION_RULES_VERSION,run});onValidated?.(run);
      inform(run.report.valid?`全局核验通过：${run.report.issues.length} 项提示。`:`全局核验未通过：${run.report.issues.filter(item=>item.severity==='error').length} 项阻断。可以临时保存和下载以继续修复。`);
    }catch(error){setGate(undefined);inform(String(error));}finally{setBusy(false);}
  };
  const temporaryDownload=async(downloadOnly=false)=>{
    if(!checked||!gate)return;setBusy(true);setCacheFailure('');
    try{
      const blob=await buildTemporaryConfigArchive(config,gate.run,getWorkspaceState().generation);
      if(!downloadOnly)try{await flushWorkspace();}catch(error){setCacheFailure(String(error));return;}
      if(live.current.snapshot!==snapshot||live.current.hasDraft||live.current.recordText!==recordText||!currentValidation(gate.run,getWorkspaceState().generation))throw Error(webMessage('web.GlobalPackageControls.3454dc3026cc'));
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${config.packageId}.${editVersionName(config,workspace.editAudit?.checkpoints.slice(-1)[0]?.savedAt)}.temporary.zip`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setTemporaryOpen(false);inform('已发起临时诊断包下载；仅用于继续编辑与排查，不代表正式核验通过。');
    }catch(error){inform(String(error));}finally{setBusy(false);}
  };
  const verifyUploadBaseline = async () => {
    if(detachedWorkspace||isOfflineMode())throw Error(webMessage('web.studio.localOnly'));
    const current = await readFormalIdentity();
    if (!base || stableConfigText(current) !== baseKey) {
      setBase(current);
      throw Error(webMessage('web.GlobalPackageControls.879c294d70cf'));
    }
  };
  const prepare = async()=>{
    const assertCurrent=()=>{if(!valid||getWorkspaceState().generation!==gate?.run.generation||live.current.hasDraft||live.current.snapshot!==snapshot||live.current.recordText!==recordText||stableConfigText(live.current.base)!==baseKey)throw Error(webMessage('web.GlobalPackageControls.36f081a355f5'));};
    assertCurrent();
    await verifyUploadBaseline();
    assertCurrent();
    if(candidate.current&&candidate.current.baseKey!==baseKey)throw Error(webMessage('web.GlobalPackageControls.6f46879a1c05'));
    if(candidate.current)return candidate.current;
    const revision=serverRevision||base!.revision+1;
    const next={...config,revision},report=validateConfigPackage(next,records);
    if(!report.valid)throw Error(webMessage('web.GlobalPackageControls.38de2698eee1'));
    const blob=await buildConfigPackageArchive(next,report);
    const value={config:next,generation:gate!.run.generation,blob,snapshotHash:await sha256Bytes(new TextEncoder().encode(stableConfigText(next))),archiveHash:await sha256Bytes(await blob.arrayBuffer()),requestId:operationId.current,baseKey};
    assertCurrent();
    candidate.current=value;return value;
  };
  const download = async()=>{
    setBusy(true);try{
      const operation=async()=>{
        const durable=await readDurableActiveConfig();
        if(stableConfigText(durable.config)!==snapshot)throw Error(webMessage('web.GlobalPackageControls.d2133665c5e8'));
        const report=validateConfigPackage(config,records);
        const blob=await buildConfigPackageArchive(config,report);
        await flushWorkspace();downloadConfigPackage(blob,config);onSaved(config);setOpen(false);inform('已下载本机编辑稿，正式 r 仅在远端发布时分配。');
      };
      if(navigator.locks)await navigator.locks.request(`cairnmap-config-export:${config.packageId}`,operation);else await operation();
    }catch(error){inform(String(error));}finally{setBusy(false);}
  };
  const login = async()=>{
    setBusy(true);try{
      // Open synchronously to retain browser popup permission.
      const popup=window.open('about:blank','cairnmap-configuration-auth','popup,width=620,height=760');if(!popup)throw Error(webMessage('web.GlobalPackageControls.ddfa4789f9b8'));
      if(candidate.current&&candidate.current.baseKey!==baseKey){candidate.current=undefined;setServer(undefined);operationId.current=crypto.randomUUID();}
      const value=await prepare(),nonce=crypto.randomUUID();
      const url=new URL('/api/auth/github/start',location.origin);for(const [key,item] of Object.entries({purpose:'configuration-publication',mode:'popup',nonce,snapshotSha256:value.snapshotHash,baseSha256:base!.configSha256,baseIdentitySha256:await sha256Bytes(new TextEncoder().encode(stableConfigText(base)))}))url.searchParams.set(key,item);
      popup.location.assign(url.toString());
      await new Promise<void>((resolve,reject)=>{
        const stop=()=>{window.removeEventListener('message',receive);clearInterval(timer);clearTimeout(timeout);};
        const receive=(event:MessageEvent)=>{if(event.origin!==location.origin||event.source!==popup||event.data?.type!=='cairn-configuration-auth-complete'||event.data?.nonce!==nonce||!['ok','error'].includes(event.data.status))return;stop();if(!popup.closed)popup.close();event.data.status==='ok'?resolve():reject(Error(typeof event.data.message==='string'?event.data.message:webMessage('web.GlobalPackageControls.6101129b231a')));};
        const timer=setInterval(()=>{if(popup.closed){stop();reject(Error(webMessage('web.GlobalPackageControls.c7415dc31e0e')));}},500);
        const timeout=setTimeout(()=>{stop();reject(Error(webMessage('web.GlobalPackageControls.c26343dac7a1')));},300000);window.addEventListener('message',receive);
      });setAuthenticated(true);inform('已重新确认身份；再次核验将由服务端实时检查维护者权限。');
    }catch(error){inform(String(error));}finally{setBusy(false);}
  };
  const preflight = async()=>{
    if(config.contractRevision>ADOPTED_PUBLICATION_CONTRACT){setMessage('当前正式校验制品尚未采用此契约，可继续本地检查和导出');return}
    setBusy(true);try{
      const value=await prepare();
      const grant=await command('prepare',{requestId:value.requestId,snapshotSha256:value.snapshotHash,baseSha256:base!.configSha256,archiveSha256:value.archiveHash,byteLength:value.blob.size,proposedRevision:value.config.revision});
      if(grant.revision!==undefined&&grant.revision!==value.config.revision){setServerRevision(grant.revision);candidate.current=undefined;setAuthenticated(false);setServer(grant);throw Error('服务端已保留修订号 r'+grant.revision+webMessage('web.GlobalPackageControls.4108b1449acb'));}
      if(!grant.jobId||value.generation!==getWorkspaceState().generation)throw Error('CANDIDATE_STALE');
      await freezeSubmission({jobId:grant.jobId,requestId:value.requestId,generation:value.generation,config:value.config,
        snapshotHash:value.snapshotHash,archiveHash:value.archiveHash});
      if(grant.upload){const response=await fetch(grant.upload.url,{method:'PUT',headers:grant.upload.headers,body:value.blob});if(!response.ok)throw Error(webMessage('web.GlobalPackageControls.2a558f59b43f'));}
      const result=await command('preflight',{jobId:grant.jobId,requestId:value.requestId});if(result.jobId&&result.jobId!==grant.jobId)throw Error('RECEIPT_MISMATCH');
      if(value!==candidate.current||value.generation!==getWorkspaceState().generation)throw Error('CANDIDATE_STALE');
      setServer({...result,jobId:grant.jobId});
      if(result.revision!==undefined&&result.revision!==value.config.revision){candidate.current=undefined;setAuthenticated(false);throw Error(webMessage('web.GlobalPackageControls.7a3f50382a34'));}
      inform(result.report?.valid?'服务端核验通过，请检查版本、摘要和提示后确认发布。':'服务端正在核验；可查询进度。');
    }catch(error){inform(String(error));}finally{setBusy(false);}
  };
  const publish = async()=>{
    if(config.contractRevision>ADOPTED_PUBLICATION_CONTRACT){setMessage('本地候选尚不能向正式服务提交');return}
    setBusy(true);try{
    const submitted=candidate.current;
    if(!submitted||!valid||!server?.jobId||confirmation.current===server.jobId)throw Error('OBSERVE_OR_RESUME');
    await verifyUploadBaseline();
    if(submitted!==candidate.current||submitted.generation!==getWorkspaceState().generation)throw Error('CANDIDATE_STALE');
    if(submitted.config.contractRevision>=28){
      const binding=server.differences?.binding;
      if(!binding||binding.base!==base?.configSha256||binding.manifest!==base?.manifestSha256||
         binding.snapshot!==submitted.snapshotHash||binding.archive!==submitted.archiveHash||
         binding.rules!==CONFIGURATION_RULES_VERSION)throw Error('预检差异与正式基线或当前稿件不符，请重新预检');
    }
    confirmation.current=server.jobId;
    const result=await command('confirm',{jobId:server?.jobId,receipt:server?.receipt,requestId:candidate.current?.requestId,warningsAccepted});
    if(result.jobId&&result.jobId!==server.jobId)throw Error('RECEIPT_MISMATCH');
    if(submitted!==candidate.current||submitted.generation!==getWorkspaceState().generation)throw Error('CANDIDATE_STALE');
    setServer({...result,jobId:server.jobId});inform(`配置发布任务：${remoteState(result.state??'queued',language)}。`);}catch(error){inform(String(error));}finally{setBusy(false);}};
  const confirmation=useRef<string>();
  const refresh = async()=>{setBusy(true);try{
    const prior=checkpoint().frozen;
    const jobId=server?.jobId??prior?.jobId;
    const requestId=candidate.current?.requestId??prior?.requestId;
    if(!jobId||!requestId)throw Error('JOB_UNKNOWN');
    const result=await command('status',{jobId,requestId});
    if(result.jobId&&result.jobId!==jobId)throw Error('RECEIPT_MISMATCH');
    if(candidate.current?.requestId===requestId)setServer({...result,jobId});inform(`发布阶段：${remoteState(result.state??'',language)}${result.error?'；'+remoteError(result.error,language):''}`);}catch(error){inform(String(error));}finally{setBusy(false);}};
  const warning=server?.report?.issues.some(issue=>issue.severity==='warning');
  return <>{(busy||open||webChecking||temporaryOpen)&&<span hidden data-publish-active/>}{(detachedWorkspace||isOfflineMode())?<span role="status">{webMessage('web.studio.localOnly')}</span>:null}
    {!server&&!detachedWorkspace&&!isOfflineMode()&&workspace.pendingJob?<button type="button" disabled={busy} onClick={()=>void refresh()}>{webMessage('web.studio.resume')} · {workspace.pendingJob}</button>:null}
    <button type="button" className="rounded border px-3 py-1.5 text-sm disabled:opacity-40" disabled={busy||hasDraft} onClick={()=>void validate()}>{webMessage('web.GlobalPackageControls.121d0b0f6d9b')}</button><button type="button" className="rounded border border-violet-300 px-3 py-1.5 text-sm disabled:opacity-40" disabled={!checked||busy} onClick={()=>{setCacheFailure('');setTemporaryOpen(true);}}>{webMessage('web.GlobalPackageControls.a6bb11cd34d3')}</button><button type="button" className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white disabled:bg-slate-300" disabled={!downloadReady||busy} onClick={()=>setOpen(true)}>{webMessage('web.GlobalPackageControls.b3846924e5b0')}</button>
    <ConfigDialog open={temporaryOpen} title={webMessage('web.GlobalPackageControls.a6bb11cd34d3')} onClose={()=>setTemporaryOpen(false)} busy={busy}>
      <p>{config.packageId}{webMessage('web.GlobalPackageControls.a665b7a74d12')}{config.revision}{webMessage('web.GlobalPackageControls.9c348ee2ed0b')}{config.contractRevision}</p>
      <p>{webMessage('web.GlobalPackageControls.5371e5c1e6f5')}{gate?.run.report.issues.filter(item=>item.severity==='error').length??0}{webMessage('web.GlobalPackageControls.69723bf5d5eb')}{gate?.run.report.issues.filter(item=>item.severity==='warning').length??0}{webMessage('web.GlobalPackageControls.a2ecf815b7fb')}</p>
      <p className="text-sm">{webMessage('web.GlobalPackageControls.3c513c051b52')}</p>
      {!checked?<p role="alert" className="text-rose-700">{webMessage('web.GlobalPackageControls.392962accf85')}</p>:null}
      <button type="button" className="rounded bg-violet-600 px-3 py-2 text-white disabled:bg-slate-300" disabled={!checked||busy} onClick={()=>void temporaryDownload()}>{webMessage('web.GlobalPackageControls.30939942038a')}</button>
      {cacheFailure?<div role="alert" className="text-rose-700">{webMessage('web.GlobalPackageControls.aecb4bb1c0a6')}{cacheFailure}<button type="button" className="ml-2 rounded border px-3 py-2" disabled={!checked||busy} onClick={()=>void temporaryDownload(true)}>{webMessage('web.GlobalPackageControls.1c1416a47244')}</button></div>:null}
    </ConfigDialog>
    <ConfigDialog open={open} title={webMessage('web.GlobalPackageControls.b3846924e5b0')} onClose={()=>setOpen(false)} busy={busy}>
      <p className="text-sm">{webMessage('web.GlobalPackageControls.7b428ec6db5e')}{base?.packageId} r{base?.revision}{webMessage('web.GlobalPackageControls.9c348ee2ed0b')}{base?.contractRevision}</p><p className="break-all text-xs">{webMessage('web.GlobalPackageControls.aa51eadfa9df')}{base?.configSha256}</p>
      <p className="text-sm">{webMessage('web.GlobalPackageControls.caa9980e4bf5')}</p>
      {!downloadReady?<p role="alert" className="text-rose-700">{webMessage('web.GlobalPackageControls.cae5ee57c38a')}</p>:null}
      {downloadReady && !baselineMatches && !server?.identity ? <p role="status" className="text-amber-800">{webMessage('web.GlobalPackageControls.1534e486bbd4')}</p> : null}
      <div className="flex flex-wrap gap-2"><button type="button" className="rounded border px-3 py-2" disabled={busy||!downloadReady} onClick={()=>void download()}>{webMessage('web.GlobalPackageControls.9eaebbbe979e')}</button><button type="button" className="rounded bg-violet-600 px-3 py-2 text-white" disabled={isOfflineMode()||busy||!valid} onClick={()=>void login()}>{webMessage('web.GlobalPackageControls.bb3f5f4d69a0')}</button>{authenticated?<button type="button" className="rounded border px-3 py-2" disabled={busy||!valid} onClick={()=>void preflight()}>{webMessage('web.GlobalPackageControls.205d09ab6491')}</button>:null}</div>
      {server?<section className="space-y-2 rounded border bg-slate-50 p-3"><p>{webMessage('web.GlobalPackageControls.3d741740c4fa')}{server.actor??'等待服务端确认'}{webMessage('web.GlobalPackageControls.b243c5afe891')}{remoteState(server.state??'',language)}</p><p>{webMessage('web.GlobalPackageControls.eb71a0729343')}{server.revision} · {server.jobId}</p><p className="break-all text-xs">{webMessage('web.GlobalPackageControls.54e16477d96a')}{server.configSha256}</p><p className="break-all text-xs">{webMessage('web.GlobalPackageControls.dea8fea1a4c2')}{server.manifestSha256}</p><p className="break-all text-xs">{webMessage('web.GlobalPackageControls.379b7d254f66')}{server.archiveSha256}</p><ConfigurationDifferences value={server.differences} summary={server.summary} language={language}/>{server.report?<DiagnosticGroups report={server.report} language={language}/>:null}{warning?<HelpLabel context="GlobalPackageControls" className="flex gap-2"><input type="checkbox" checked={warningsAccepted} onChange={event=>setWarningsAccepted(event.target.checked)}/>{webMessage('web.GlobalPackageControls.234454182c90')}</HelpLabel>:null}<button type="button" className="rounded border px-3 py-2" disabled={busy} onClick={()=>void refresh()}>{webMessage('web.GlobalPackageControls.4b5259c48fa1')}</button><button type="button" className="ml-2 rounded bg-emerald-600 px-3 py-2 text-white disabled:bg-slate-300" disabled={busy||!valid||confirmation.current===server.jobId||!authenticated||server.report?.valid!==true||!server.receipt||warning&&!warningsAccepted} onClick={()=>void publish()}>{webMessage('web.GlobalPackageControls.5676bda9da1e')}</button></section>:null}
      {server?.state==='complete'?<section className="space-y-2 rounded border bg-slate-50 p-3 text-sm" role="status"><p>{webChecking?webMessage('web.GlobalPackageControls.974ba42aae20'):web?.message??'服务端发布完成，等待正式配置回读。'}</p><button type="button" className="rounded border px-3 py-2" disabled={webChecking} onClick={()=>setWebCheck(value=>value+1)}>{publicationTargetLabel(web?.source)}</button></section>:null}
      <p role="status" className="text-sm">{message}</p>
    </ConfigDialog>
  </>;
}
