import {createEditingClock,editRegions} from '../studioCore/editing';
import {receiptCurrent} from '../studioCore/delivery';
import {detachedWorkspace} from './workspaceStorage';
import {readInputBuffers,restoreInputBuffers,subscribeInputBuffers} from './inputBufferStore';
import {appendEditCheckpoint,type EditAudit,readEditAudit} from './editAudit';
import {activateProjectGallery, readProjectGallery, verifyCachedProjectGallery, type ProjectGallery, type ProjectAssetSource} from '../configRuntime/projectGallery';
import {readFormalIdentity,type ConfigurationIdentity} from '../configRuntime/formalConfiguration';
import type {MigrationAttachment} from './migrationAttachment';
import {readMigrationReport} from './migrationAttachment';
import { stableConfigText } from '../configRuntime/configurationFingerprint';
import { setRuntimeConfiguration } from '../configRuntime/runtimeDataView';
import { applyApplicationSettings, checkApplicationTransition } from '../core/project/applicationRuntime';
import { prepareConfigForActivation } from './configActivation';
import { fetchFormalDefault, fetchFormalDefaultConfig } from './formalDefault';
import { hasStudioDraft, type StudioEditingSession } from './studioSession';
import { initializeWorkspaceStorage, writeWorkspaceCheckpoint, type StoredWorkspace } from './workspaceStorage';
import { currentValidation } from './workspaceValidation';
import type { ConfigPackageV3 } from './types';
import type { WorkspaceCheckpoint, WorkspaceValidation } from './workspaceTypes';
import {readTemporaryDiagnostic,type TemporaryDiagnostic} from './temporaryDiagnostic';
import { validateNativeStructure } from './nativeContractValidation';

export { stableConfigText } from '../configRuntime/configurationFingerprint';
type WorkspaceView={pendingJob?:string;baselineIdentity?:ConfigurationIdentity;baselineSource?:ProjectAssetSource;importedEditAudit?:WorkspaceCheckpoint['importedEditAudit'];editAudit?:EditAudit;generation:number;validation?:WorkspaceValidation;importedDiagnostic?:TemporaryDiagnostic;migration?:MigrationAttachment;migrationOperation?:number;modified:boolean;hasDraft:boolean;savedAt?:string;writeError:string};
type State={baselineConfig?:ConfigPackageV3;frozen?:WorkspaceCheckpoint["frozen"];importedEditAudit?:WorkspaceCheckpoint['importedEditAudit'];editAudit?:EditAudit;baselineIdentity?:ConfigurationIdentity;baselineSource?:ProjectAssetSource;baselineGallery?:ProjectGallery;active?:ConfigPackageV3;session?:StudioEditingSession;validation?:WorkspaceValidation;importedDiagnostic?:TemporaryDiagnostic;migration?:MigrationAttachment;migrationOperation?:number;generation:number;modified:boolean;signature:string;token:number;enabled:boolean;initial?:Promise<StoredWorkspace>;defaultPromise?:Promise<ConfigPackageV3>;writes:Promise<unknown>;timer?:ReturnType<typeof setTimeout>;savedAt?:string;writeError:string;view?:WorkspaceView;listeners?:Set<()=>void>};
const slot=Symbol.for('cairnmap.studio.workspace.v1'+(detachedWorkspace?location.search:'')),global=globalThis as unknown as Record<symbol,State>;
const state=global[slot]??={generation:0,modified:false,signature:'',token:0,enabled:false,writes:Promise.resolve(),writeError:''};
const listeners=state.listeners??=new Set<()=>void>();
let allowUnload=false;
const clock=createEditingClock();
export const permitWorkspaceUnload=()=>{allowUnload=true;};
export const subscribeWorkspace=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
export const getWorkspaceState=():WorkspaceView=>state.view??=( {pendingJob:state.frozen?.jobId,baselineIdentity:state.baselineIdentity,baselineSource:state.baselineSource,importedEditAudit:state.importedEditAudit,editAudit:state.importedEditAudit?.audit??state.editAudit,generation:state.generation,validation:state.validation,importedDiagnostic:state.importedDiagnostic,migration:state.migration,migrationOperation:state.migrationOperation??0,modified:state.modified,hasDraft:hasStudioDraft(state.session),savedAt:state.savedAt,writeError:state.writeError} );
function notify(){state.view=undefined;getWorkspaceState();for(const listener of listeners)listener();}
function signature(config:ConfigPackageV3,session?:StudioEditingSession){return stableConfigText(editRegions(config,session));}
function changed(){
  if(!state.active)return;
  if(clock.changed(state.active,state.session)){state.generation++;state.modified=true;allowUnload=false;}
  notify();schedule();
}
function activate(config:ConfigPackageV3){state.active=config;if(!detachedWorkspace){setRuntimeConfiguration(config);applyApplicationSettings(config.application,config.projectId);}}
export function checkpoint():WorkspaceCheckpoint {if(!state.active)throw Error('编辑工作区尚未打开。');return {schemaVersion:'cairnmap.studio-workspace.v1',config:state.active,baselineConfig:state.baselineConfig,frozen:state.frozen,inputBuffers:readInputBuffers(),editAudit:state.editAudit,importedEditAudit:state.importedEditAudit,baselineIdentity:state.baselineIdentity,baselineSource:state.baselineSource,baselineGallery:state.baselineGallery,session:state.session,validation:state.validation,importedDiagnostic:state.importedDiagnostic,migration:state.migration,generation:state.generation,updatedAt:new Date().toISOString()};}
function schedule(){if(!state.enabled||!state.modified)return;if(state.timer)clearTimeout(state.timer);state.timer=setTimeout(()=>{state.timer=undefined;void flushWorkspace().catch(()=>undefined);},500);}
export async function initializeWorkspace():Promise<StoredWorkspace>{
  return state.initial??=(async()=>{
    if(detachedWorkspace){
      const saved=await initializeWorkspaceStorage();state.token=saved.token;
      if(!saved.checkpoint)throw Error('WORKSPACE_COPY_MISSING');
      return saved;
    }
    const mirrors:Record<string,string>={};
    for(const key of ['cairnmap-config-active-choice-v1','cairnmap-config-studio-saved','cairnmap-config-studio-draft','cairnmap-config-studio-recovery-issue']){
      const raw=(key==='cairnmap-config-active-choice-v1'?localStorage:sessionStorage).getItem(key);
      if(raw!==null)mirrors[key]=raw;
    }
    let latest:ConfigPackageV3|undefined,draft:ConfigPackageV3|undefined,choice:{kind?:string}|undefined;
    try{latest=JSON.parse(sessionStorage.getItem('cairnmap-config-studio-saved')??'null')??undefined;draft=JSON.parse(sessionStorage.getItem('cairnmap-config-studio-draft')??'null')??undefined;choice=JSON.parse(localStorage.getItem('cairnmap-config-active-choice-v1')??'null')??undefined;}catch{/* An unreadable mirror cannot be silently activated. */}
    const session=latest&&draft&&stableConfigText(latest)!==stableConfigText(draft)?{baseline:latest,draft:null,tree:null,selectedId:'',editing:false,packageCandidate:{baseline:latest,config:draft,source:'recovery' as const}}:undefined;
    const saved=await initializeWorkspaceStorage({latest,choice,session,mirrors});state.token=saved.token;
    try{
      for(const [key,raw]of Object.entries(mirrors)){
        const storage=key==='cairnmap-config-active-choice-v1'?localStorage:sessionStorage;
        if(storage.getItem(key)===raw)storage.removeItem(key);
      }
    }catch{/* Optional legacy mirrors; the durable migration already completed. */}
    return saved;
  })();
}
export function loadDefaultConfig():Promise<ConfigPackageV3>{if(state.defaultPromise)return state.defaultPromise;const task=fetchFormalDefaultConfig().catch(error=>{if(state.defaultPromise===task)state.defaultPromise=undefined;throw error;});return state.defaultPromise=task;}
export async function startDefaultWorkspace():Promise<ConfigPackageV3>{
  if(detachedWorkspace)throw Error('请关闭此窗口以返回原工作区。');
  await initializeWorkspace();
  const {config: next, identity, source, gallery} = await fetchFormalDefault();
  if(next.application)await checkApplicationTransition(next.application);
  await clearWorkspace();
  state.baselineConfig=next;state.frozen=undefined;state.baselineIdentity = identity;
  state.baselineSource = source;
  state.baselineGallery = gallery;
  state.editAudit = undefined;
  state.importedEditAudit = undefined;
  activateProjectGallery(gallery);
  restoreInputBuffers();state.session=undefined;state.validation=undefined;state.importedDiagnostic=undefined;state.migration=undefined;state.generation=0;state.modified=false;state.defaultPromise=Promise.resolve(next);activate(next);state.signature=signature(next);clock.reset(next);state.enabled=true;notify();return next;
}
export async function reopenWorkspaceAdmission():Promise<StoredWorkspace>{
  state.enabled=false;if(state.timer){clearTimeout(state.timer);state.timer=undefined;}
  await state.writes.catch(()=>undefined);state.initial=undefined;state.active=undefined;state.session=undefined;state.modified=false;state.validation=undefined;allowUnload=false;notify();return initializeWorkspace();
}
function safeDocument(config:ConfigPackageV3){if(!config||config.schemaVersion!=='cairnmap.config-package.v3'||!Array.isArray(config.nodes)||!Array.isArray(config.workflows)||typeof config.packageId!=='string'||!Number.isSafeInteger(config.contractRevision))throw Error('缓存文档结构无法安全读取；原检查点保留，可选择恢复默认。');}
export async function resumeWorkspace(value:WorkspaceCheckpoint):Promise<ConfigPackageV3>{
  if(value.schemaVersion!=='cairnmap.studio-workspace.v1'||!Number.isSafeInteger(value.generation)||value.generation<0)throw Error('此缓存格式不受支持；未更改原缓存。');
  safeDocument(value.config);let config:ConfigPackageV3,session=value.session;
  try{config=prepareConfigForActivation(value.config);}catch(error){
    if(validateNativeStructure(value.config).length)throw error;
    config=detachedWorkspace&&value.baselineConfig?prepareConfigForActivation(value.baselineConfig):await fetchFormalDefaultConfig();session={...session,baseline:config,draft:session?.draft??null,tree:session?.tree??null,selectedId:session?.selectedId??'',editing:session?.editing??false,packageCandidate:session?.packageCandidate??{baseline:config,config:value.config,source:'recovery'}};
  }
  if(session){if(!session.baseline||typeof session.editing!=='boolean')throw Error('缓存区域状态无法安全读取。');if(session.draft)safeDocument(session.draft);if(session.packageCandidate)safeDocument(session.packageCandidate.config);if(session.tree)safeDocument(session.tree.staged);}
  if(!detachedWorkspace&&config.application)await checkApplicationTransition(config.application);
  await verifyCachedProjectGallery(value.baselineGallery);
  state.baselineConfig=value.baselineConfig;state.frozen=value.frozen;state.baselineIdentity = value.baselineIdentity;
  state.baselineSource = value.baselineSource;
  state.baselineGallery = value.baselineGallery;
  // Legacy drafts may predate the gallery and baseline metadata. Leave their identity unknown.
  const draftAudit = await readEditAudit(value.editAudit, value.config);
  state.editAudit = draftAudit;
  if (value.baselineGallery) activateProjectGallery(value.baselineGallery);
  state.importedEditAudit=value.importedEditAudit?{audit:(await readEditAudit(value.importedEditAudit.audit,value.importedEditAudit.sourceConfig))!,sourceConfig:value.importedEditAudit.sourceConfig}:undefined;
  activate(config);state.session=session;state.validation=value.validation;state.importedDiagnostic=readTemporaryDiagnostic(value.importedDiagnostic);state.migration=value.migration?{original:value.migration.original,report:readMigrationReport(value.migration.report),...(/^[a-f0-9]{64}$/.test(value.migration.resultSha256??'')?{resultSha256:value.migration.resultSha256}:{})}:undefined;state.generation=value.generation;state.modified=true;state.signature=signature(config,session);clock.reset(config,session);state.enabled=true;restoreInputBuffers(value.inputBuffers);state.savedAt=value.updatedAt;notify();return config;
}
export async function loadActiveConfig():Promise<ConfigPackageV3>{if(state.active)return state.active;const saved=await initializeWorkspace();if(saved.checkpoint)throw Error('存在本机工作区缓存，请先选择继续编辑或恢复默认。');return startDefaultWorkspace();}
export function getActiveConfigSnapshot():ConfigPackageV3{if(!state.active)throw Error('编辑工作区尚未打开。');return state.active;}
export const getStudioSessionSnapshot=()=>state.session;
export async function persistStudioEditingSession(session:StudioEditingSession|null):Promise<void>{if(!state.enabled)return;state.session=session??undefined;changed();}
export function recordWorkspaceValidation(run:WorkspaceValidation){if(run.generation!==state.generation)throw Error('核验期间编辑内容已变化，请重新核验。');state.validation=run;clock.touch();notify();schedule();}
export function invalidateWorkspaceValidation(){if(state.validation?.generation===state.generation){state.generation++;clock.touch();notify();schedule();}}
let migrationStamp=0;
export function setMigrationAttachment(value?:MigrationAttachment,result?:unknown,source?:unknown){
  if(value&&(source!==undefined||result===undefined&&value.original&&value.original!==state.migration?.original&&!value.report))state.migrationOperation=(state.migrationOperation??0)+1;
  if(result===undefined&&value?.original&&!value.report)migrationStamp++;
  clock.touch();state.migration=value;if(value?.report&&value.original)value.report={...value.report,sourceSha256:value.original.sha256};notify();schedule();
  if(result!==undefined&&value){const stamp=++migrationStamp;const hash=async(value:unknown)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stableConfigText(value)))),n=>n.toString(16).padStart(2,'0')).join('');
    void Promise.all([hash(result),source===undefined?Promise.resolve(value.original?.sha256):hash(source)]).then(([resultSha256,sourceSha256])=>{if(stamp!==migrationStamp||!state.migration)return;clock.touch();state.migration={...state.migration,resultSha256,...(state.migration.report?{report:{...state.migration.report,resultSha256,sourceSha256}}:{})};notify();schedule();}).catch(error=>{state.writeError='迁移结果摘要计算失败：'+String(error);notify();});
  }else if(!value)migrationStamp++;
}
export function setImportedDiagnostic(value?:TemporaryDiagnostic){clock.touch();state.importedDiagnostic=value;notify();schedule();}
export const needsWorkspaceExitPrompt=()=>!allowUnload&&state.modified&&(!currentValidation(state.validation,state.generation)||state.validation?.report.valid!==true||hasStudioDraft(state.session)||Object.keys(readInputBuffers()).length>0||Boolean(state.writeError));
export async function flushWorkspace():Promise<void>{
  if(state.timer){clearTimeout(state.timer);state.timer=undefined;}
  const task=state.writes.catch(()=>undefined).then(async()=>{if(!state.enabled||!state.modified||!clock.dirty)return;try{const version=clock.version,value=checkpoint();state.token=await writeWorkspaceCheckpoint(value,state.token);state.savedAt=value.updatedAt;clock.acknowledge(version);state.writeError='';notify();}catch(error){state.writeError=String(error);notify();throw error;}});state.writes=task;await task;
}
export async function clearWorkspace():Promise<void>{
  const previous=state.enabled;state.enabled=false;if(state.timer){clearTimeout(state.timer);state.timer=undefined;}
  await state.writes.catch(()=>undefined);
  try{state.token=await writeWorkspaceCheckpoint(undefined,state.token);state.modified=false;state.writeError='';notify();}
  catch(error){state.enabled=previous;state.writeError=String(error);notify();throw error;}
}
export async function persistActiveConfig(value:ConfigPackageV3,increment=false,expected?:{config:ConfigPackageV3;kind:'default'|'custom'}):Promise<ConfigPackageV3>{
  if(expected&&stableConfigText(expected.config)!==stableConfigText(state.active))throw Error('本机编辑基线已变化，请重新核验保存。');
  const startGeneration=state.generation;
  if(detachedWorkspace&&!state.baselineIdentity)throw Error('旧稿未记录可核验的原基线，请导出副本。');
  const baseline = state.baselineIdentity ?? await readFormalIdentity();
  if (!state.baselineIdentity && (value.revision !== baseline.revision || value.packageId !== baseline.packageId ||
      value.contractRevision !== baseline.contractRevision || value.projectId !== baseline.projectId)) {
    throw Error('旧稿未记录可核验的原基线，请先导出草稿并基于当前配置合入。');
  }
  const next={...value,revision:baseline.revision};
  const config=prepareConfigForActivation(next);if(!detachedWorkspace&&config.application)await checkApplicationTransition(config.application);
  const previous=state.active??config,generation=startGeneration;
  const editAudit=await appendEditCheckpoint(state.importedEditAudit?.audit??state.editAudit,baseline,state.importedEditAudit?.sourceConfig??previous,config);
  void increment; // Kept for legacy callers; every validated global checkpoint is audited.
  await state.writes.catch(()=>undefined);
  if(state.generation!==generation)throw Error('保存期间编辑稿发生变化，未覆盖当前工作区。');
  const signatureValue=signature(config),changedValue=state.signature!==signatureValue;
  const updatedAt=new Date().toISOString(),nextGeneration=generation+(changedValue?1:0);
  const valueToWrite:WorkspaceCheckpoint={schemaVersion:'cairnmap.studio-workspace.v1',config,baselineConfig:state.baselineConfig,frozen:state.frozen,generation:nextGeneration,updatedAt,editAudit,baselineIdentity:baseline,baselineSource:state.baselineSource,baselineGallery:state.baselineGallery,migration:state.migration,importedDiagnostic:state.importedDiagnostic};
  if(state.timer){clearTimeout(state.timer);state.timer=undefined;}
  let token=state.token,writeError='';
  try{token=await writeWorkspaceCheckpoint(valueToWrite,state.token);}catch(error){
    // A quota failure preserves one complete in-memory config/checkpoint/audit.
    // Cross-tab conflicts never enter this escape and cannot overwrite a peer.
    if(!(error instanceof DOMException)||!['QuotaExceededError','NS_ERROR_DOM_QUOTA_REACHED'].includes(error.name))throw error;
    writeError=String(error);
  }
  state.token=token;
  if(state.generation!==generation){
    state.modified=true;await flushWorkspace();throw Error('保存期间有新输入，已保留新的编辑稿。');
  }
  state.editAudit=editAudit;state.importedEditAudit=undefined;state.baselineIdentity=baseline;state.session=undefined;state.generation=nextGeneration;state.signature=signatureValue;clock.reset(config);clock.touch();state.modified=true;state.savedAt=writeError?state.savedAt:updatedAt;state.writeError=writeError;
  activate(config);notify();

  return config;
}
export async function readDurableActiveConfig():Promise<{config:ConfigPackageV3;kind:'default'|'custom'}>{return {config:getActiveConfigSnapshot(),kind:state.modified?'custom':'default'};}
/** Retire unpublished audit only after this exact local content is confirmed on Web. */
export async function acknowledgePublishedWorkspace(identity:ConfigurationIdentity,published:ConfigPackageV3,source?:ProjectAssetSource,galleryHash?:string,submittedGeneration=state.generation):Promise<ConfigPackageV3>{
  const current=getActiveConfigSnapshot(),generation=state.generation;
  if(detachedWorkspace||!receiptCurrent(submittedGeneration,generation,false)||identity.projectId!==published.projectId)throw Error('收到旧任务回执，保留当前编辑稿。');
  if(identity.packageId!==published.packageId||identity.revision!==published.revision||identity.contractRevision!==published.contractRevision||stableConfigText({...current,revision:published.revision})!==stableConfigText(published))throw Error('发布后本机内容已变化，保留编辑审计；请先比较当前正式配置。');
  if(hasStudioDraft(state.session)||Object.keys(readInputBuffers()).length)throw Error('仍有未保存输入，保留当前工作区和审计。');
  const config=prepareConfigForActivation(published);
  const gallery = galleryHash ? await readProjectGallery(galleryHash) : undefined;
  await state.writes.catch(()=>undefined);
  if(state.generation!==generation)throw Error('确认正式身份期间编辑稿发生变化，未清除审计。');
  if(state.timer){clearTimeout(state.timer);state.timer=undefined;}
  const token=await writeWorkspaceCheckpoint(undefined,state.token);
  state.token=token;if(state.generation!==generation){await flushWorkspace();throw Error('确认期间有新输入，已保留原工作区和审计。');}state.baselineConfig=config;state.frozen=undefined;state.baselineIdentity=identity;state.baselineSource=source;state.baselineGallery=gallery;activateProjectGallery(gallery);state.editAudit=undefined;state.importedEditAudit=undefined;state.session=undefined;state.validation=undefined;state.importedDiagnostic=undefined;
  state.generation++;state.modified=false;state.savedAt=undefined;state.signature=signature(config);clock.reset(config);state.defaultPromise=Promise.resolve(config);state.writeError='';activate(config);notify();return config;
}
export async function restoreApplicationDefault():Promise<void>{if(hasStudioDraft(state.session))throw Error('请先保存或放弃当前编辑草稿，再恢复当前正式配置。');await startDefaultWorkspace();}

export function setImportedEditAudit(value?:EditAudit,sourceConfig?:ConfigPackageV3){clock.touch();if(value&&sourceConfig){const audit=structuredClone(value),source=audit.staged?.sourceConfig??sourceConfig;delete audit.staged;state.importedEditAudit={audit,sourceConfig:source};}else state.importedEditAudit=undefined;notify();schedule();}

subscribeInputBuffers(()=>{if(!state.enabled)return;state.modified=true;state.generation++;clock.touch();allowUnload=false;notify();schedule();});

export async function freezeSubmission(frozen:NonNullable<WorkspaceCheckpoint['frozen']>){
  if(detachedWorkspace||!receiptCurrent(frozen.generation,state.generation,hasStudioDraft(state.session)||Object.keys(readInputBuffers()).length>0))
    throw Error('CANDIDATE_STALE');
  state.frozen=structuredClone(frozen);state.modified=true;clock.touch();await flushWorkspace();
  if(state.generation!==frozen.generation)throw Error('CANDIDATE_STALE');
}
