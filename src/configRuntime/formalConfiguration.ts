import {webMessage} from '../i18n/web';
import {fixedGalleryImages,verifyFixedGalleryImages,verifyCachedProjectGallery,activateProjectGallery,projectAssetsEnabled,projectConfigurationUrl,readProjectGallery,type ProjectGallery,type ProjectMap,type ProjectAssetSource} from './projectGallery';
import {isOfflineMode,assertOnlineOperation} from '../offline/mode';
import {useLoadingStore} from '../store/loadingStore';
import {supportsContract} from '../configStudio/contract';
import {setRuntimeConfiguration} from './runtimeDataView';
import type { ConfigPackageV3 } from '../configStudio/types';
import { compileConfigRuntime } from '../configStudio/runtime';
import {createConfigurationRuntime} from '../core/configuration/runtime';
import {EXTERNAL_COMPONENT_ROLES} from '../configStudio/externalCapabilities';
import {getApplicationGeneration, stageApplicationSettings, checkApplicationTransition} from '../core/project/applicationRuntime';
import seed from '../configStudio/defaults/manifest.json';
import {stableConfigText} from './configurationFingerprint';
import { readFormalCache, writeFormalCache, type ValidationReceipt } from './formalCache';
import { decodeVerifiedConfiguration, receiptFor, receiptMatches } from './configurationVerification';
import {measuredFetch,readJsonResponse,diagnosticError} from '../feedback/network';
import {withStartupTimeout} from './formalStartup';
import webBaseline from '../../public/configuration/current.json';
export { sha256Bytes } from './configurationVerification';

export type ConfigurationIdentity = {
  releaseId: string; packageId: string; projectId: string; revision: number;
  contractRevision: number; configSha256: string; manifestSha256: string; configUrl: string;
};
export type FormalConfiguration = {
  config: ConfigPackageV3;
  identity: ConfigurationIdentity;
  source?: ProjectAssetSource;
  requestedSource?: ProjectAssetSource;
  authority?: ConfigurationIdentity;
  authorityGallery?: string | null;
  warning?: string;
  availableIdentity?: ConfigurationIdentity;
  gallery?: ProjectGallery;
};
// The reader may advance before an authorized release of the RIA validator.
export const ADOPTED_PUBLICATION_CONTRACT = 28;
export const CONFIGURATION_RULES_VERSION = 'cairnmap-c28-production-1';
const preferenceKey = 'cairnmap:project-asset-source:v1:' + webBaseline.projectId;
type SourcePreference = { source: ProjectAssetSource; confirmed?: string };
function readPreference(): SourcePreference {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null') as SourcePreference | null;
    if (saved?.source === 'cos' || saved?.source === 'web') return saved;
  } catch { /* Browsers that block storage still support this page. */ }
  return {source: 'cos'};
}
export const configurationSourceLabel = (source?: ProjectAssetSource) =>
  source === 'cos' ? 'COS' : source === 'web' ? 'Web 部署副本' : '本地已核验配置';
export const preferredConfigurationSource = (): ProjectAssetSource => projectAssetsEnabled() ? readPreference().source : 'web';
let snapshot: FormalConfiguration | undefined, pending: Promise<FormalConfiguration> | undefined;
type Candidate = {value: FormalConfiguration; bytes: Uint8Array};
type RecoveryChoice = 'cache' | 'retry' | 'switch' | 'confirm' | 'back';
export type ConfigurationRecovery = {
  message: string;
  source: ProjectAssetSource;
  cached?: FormalConfiguration;
  target?: ConfigurationIdentity;
  confirmation?: string;
};
let recovery: ConfigurationRecovery | undefined;
let respondToRecovery: ((choice: RecoveryChoice) => void) | undefined;
export const getConfigurationRecovery = () => recovery;
export function confirmLocalFormalConfiguration(): void { if (recovery?.cached) respondToRecovery?.('cache'); }
export const retryFormalConfiguration = () => respondToRecovery?.('retry');
export const switchStartupConfigurationSource = () => respondToRecovery?.('switch');
export const confirmStartupConfigurationSource = (accept: boolean) => respondToRecovery?.(accept ? 'confirm' : 'back');
const subscribers = new Set<() => void>();
export const subscribeFormalConfiguration = (listener: () => void) => { subscribers.add(listener); return () => { subscribers.delete(listener); }; };
export const getFormalConfiguration = () => snapshot;
const notify = () => { for (const listener of subscribers) listener(); };
export function assertConfigurationIdentity(value: unknown): asserts value is ConfigurationIdentity {
  const v = value as ConfigurationIdentity;
  if (!v || !v.releaseId || !v.packageId || !v.projectId || !Number.isSafeInteger(v.revision) || v.revision < 1 || !supportsContract('publication',v.contractRevision) ||
    !/^[a-f0-9]{64}$/.test(v.configSha256) || !/^[a-f0-9]{64}$/.test(v.manifestSha256) || typeof v.configUrl !== 'string') throw Error(webMessage('web.formalConfiguration.88babeba0008'));
  const url = new URL(v.configUrl, location.origin);
  if (url.origin !== location.origin || url.pathname!==`/configuration/releases/${v.configSha256}/config.json` || url.search || url.hash) throw Error(webMessage('web.formalConfiguration.dd9de6cce625'));
}
async function decode(identity: ConfigurationIdentity, bytes: Uint8Array, receipt?: ValidationReceipt): Promise<ConfigPackageV3> {
  if (receiptMatches(identity, receipt) || typeof Worker === 'undefined') return decodeVerifiedConfiguration(identity, bytes, receipt);
  // First-time full validation runs off the UI thread; indexes are rebuilt locally.
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try { worker = new Worker(new URL('./configurationWorker.ts', import.meta.url), { type: 'module' }); }
    catch { void decodeVerifiedConfiguration(identity, bytes, receipt).then(resolve, reject); return; }
    const timer = setTimeout(() => { worker.terminate(); reject(Error(webMessage('web.formalConfiguration.f356c63f2cdd'))); }, 30000);
    worker.onmessage = event => { clearTimeout(timer); worker.terminate(); event.data.error ? reject(Error(event.data.error)) : resolve(event.data.config); };
    worker.onerror = () => { clearTimeout(timer); worker.terminate(); void decodeVerifiedConfiguration(identity, bytes, receipt).then(resolve, reject); };
    worker.postMessage({ identity, bytes, receipt });
  });
}
export async function verifyFormalConfiguration(identity: ConfigurationIdentity, bytes: Uint8Array, receipt?: ValidationReceipt): Promise<FormalConfiguration> {
  assertConfigurationIdentity(identity);
  const config = await decode(identity, bytes, receipt);
  performance.mark('cairn:formal-verified',{detail:{reused:receiptMatches(identity,receipt),contractRevision:identity.contractRevision}});
  const compiled=compileConfigRuntime(config,true);
  verifiedMaterials.set(compiled,stableConfigText(identity));
  return {identity,config:compiled};
}
async function readJson(path: string, signal?: AbortSignal): Promise<unknown> {
  assertOnlineOperation('configuration-update');
  const timeout = AbortSignal.timeout(18000);
  const response=await measuredFetch('identity',()=>fetch(path,{cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,timeout]):timeout}),false,signal);
  return readJsonResponse(response,'identity');
}

async function readWebIdentity(signal?: AbortSignal): Promise<ConfigurationIdentity> {
  const identity = await readJson('/configuration/current.json', signal);
  assertConfigurationIdentity(identity);
  return identity;
}
export async function readAuthoritativeProjectAssets(signal?: AbortSignal) {
  if (!projectAssetsEnabled()) return {identity: await readWebIdentity(signal), assets: undefined};
  const body = await readJson('/api/configuration?purpose=map', signal) as {identity?: unknown; projectAssets?: ProjectMap};
  assertConfigurationIdentity(body?.identity);
  const assets = body.projectAssets;
  if (!assets || (assets.mode !== 'cos' && assets.mode !== 'web') ||
      (assets.gallery !== null && !/^[a-f0-9]{64}$/.test(assets.gallery))) {
    throw Error(webMessage('web.formalConfiguration.3f720990bc4b'));
  }
  return {identity: body.identity, assets};
}
/** Publication and audit use the authority, independently of any local read preference. */
export async function readFormalIdentity(signal?: AbortSignal): Promise<ConfigurationIdentity> {
  return (await readAuthoritativeProjectAssets(signal)).identity;
}

type ReadIdentity = {
  identity: ConfigurationIdentity;
  source: ProjectAssetSource;
  configUrl: string;
  gallerySha256?: string;
  gallerySource?: ProjectAssetSource;
};
async function readSelection(source: ProjectAssetSource, signal?: AbortSignal): Promise<ReadIdentity> {
  if (!projectAssetsEnabled()) {
    const identity = await readWebIdentity(signal);
    return {identity, source: 'web', configUrl: identity.configUrl};
  }
  if (source === 'cos') {
    const {identity, assets} = await readAuthoritativeProjectAssets(signal);
    if (assets?.mode === 'cos' && !assets.gallery) throw Error(webMessage('web.formalConfiguration.d3bc35caceab'));
    return {
      identity,
      source: assets?.mode === 'cos' ? 'cos' : 'web',
      configUrl: assets?.mode === 'cos' ? projectConfigurationUrl(identity.configSha256) : identity.configUrl,
      gallerySha256: assets?.gallery ?? undefined,
      gallerySource: 'cos',
    };
  }
  const [identity, descriptor] = await Promise.all([
    readWebIdentity(signal),
    readJson('/project-assets-web.json', signal) as Promise<{schemaVersion?: string; configurationSha256?: string; gallerySha256?: string}>,
  ]);
  if (descriptor?.schemaVersion !== 'cairnmap.project-web-mirror.v1' ||
      descriptor.configurationSha256 !== identity.configSha256 || !/^[a-f0-9]{64}$/.test(descriptor.gallerySha256 ?? '')) {
    throw Error(webMessage('web.formalConfiguration.265d26579dcb'));
  }
  return {identity, source: 'web', configUrl: identity.configUrl, gallerySha256: descriptor.gallerySha256, gallerySource: 'web'};
}

function assertProject(identity: ConfigurationIdentity) {
  if (projectAssetsEnabled() && (identity.projectId !== webBaseline.projectId || identity.packageId !== webBaseline.packageId))
    throw Error(webMessage('web.formalConfiguration.ad4fb52808a0'));
}

export function configReadUrl(value: Pick<FormalConfiguration, 'identity' | 'source'>): string {
  return value.source === 'cos' ? projectConfigurationUrl(value.identity.configSha256) : value.identity.configUrl;
}

async function fetchConfigurationBytes(url: string, signal?: AbortSignal): Promise<Uint8Array> {
  const timeout = AbortSignal.timeout(30000);
  const response=await measuredFetch('config',()=>fetch(url,{cache:'force-cache',redirect:'error',signal:signal?AbortSignal.any([signal,timeout]):timeout}),false,signal);
  if (!response.ok) throw diagnosticError('config',response);
  const limit = 64 * 1024 * 1024;
  if (Number(response.headers.get('content-length')) > limit) throw Error(webMessage('web.formalConfiguration.41ffb4b00380'));
  const bytes = new Uint8Array(await response.arrayBuffer().catch(error=>{
    if(signal?.aborted)throw error;
    throw diagnosticError('config',response,null,false,timeout.aborted?'timeout':'body');
  }));
  if (bytes.byteLength > limit) throw Error(webMessage('web.formalConfiguration.41ffb4b00380'));
  return bytes;
}

async function assertSelectionCurrent(selection: ReadIdentity, requested: ProjectAssetSource, signal?: AbortSignal) {
  const current = await readSelection(requested, signal);
  if (stableConfigText(current) !== stableConfigText(selection)) throw Error(webMessage('web.formalConfiguration.ec9717a8f09e'));
}

async function readCandidate(source: ProjectAssetSource, options: {signal?: AbortSignal; progress?: boolean; fixedImages?: boolean} = {}): Promise<Candidate> {
  const {signal, progress, fixedImages} = options;
  const selection = await readSelection(source, signal);
  const {identity, gallerySha256, gallerySource} = selection;
  assertProject(identity);
  const cache = await readFormalCache().catch(() => undefined);
  const cached = cache?.identity.configSha256 === identity.configSha256 ? cache : undefined;

  if (progress) useLoadingStore.getState().configurationProgress('downloading');
  const [loaded, gallery] = await Promise.all([
    (async () => {
      if (cached) {
        try { return {value: await verifyFormalConfiguration(identity, cached.bytes, cached.receipt), bytes: cached.bytes}; }
        catch { /* Use the designated source if the durable record is damaged. */ }
      }
      const bytes = await fetchConfigurationBytes(selection.configUrl, signal);
      if (progress) useLoadingStore.getState().configurationProgress('verifying');
      try { return {value: await verifyFormalConfiguration(identity, bytes), bytes}; }
  catch(error){
    if((error as Error)?.name==='AbortError')throw error;
    const info=diagnosticError('config',undefined,null,false,'verify');
    if(error instanceof Error){error.message+=' · '+info.message;throw error;}
    throw info;
  }
    })(),
    gallerySha256 ? readProjectGallery(gallerySha256, signal, gallerySource) : undefined,
  ]);
  const required = gallery ? fixedGalleryImages(loaded.value.config, gallery) : [];
  const failures = gallery && fixedImages ? await verifyFixedGalleryImages(required, gallery, signal) : [];
  await assertSelectionCurrent(selection, source, signal);

  let authority: Awaited<ReturnType<typeof readAuthoritativeProjectAssets>> | undefined;
  if (source === 'web' && projectAssetsEnabled()) {
    // A failed or slow authority probe must not prevent verification of the Web pair.
    const deadline = AbortSignal.timeout(5000);
    authority = await readAuthoritativeProjectAssets(signal ? AbortSignal.any([signal, deadline]) : deadline).catch(() => undefined);
  }
  signal?.throwIfAborted();
  return {
    bytes: loaded.bytes,
    value: {
      ...loaded.value, source: selection.source, requestedSource: source, gallery,
      authority: source === 'cos' || !projectAssetsEnabled() ? identity : authority?.identity,
      authorityGallery: source === 'cos' ? gallery?.sha256 : authority?.assets?.gallery,
      ...(failures.length ? {warning: webMessage('web.formalConfiguration.d235855dbd3d') + failures.join(' ')} : {}),
    },
  };
}

let cacheWrite = Promise.resolve();
function persist(value: FormalConfiguration, bytes: Uint8Array) {
  const {identity, gallery, source} = value;
  cacheWrite = cacheWrite.then(async () => {
    try {
      await writeFormalCache({identity, bytes, receipt: receiptFor(identity), savedAt: new Date().toISOString(), gallery, source});
      try { localStorage.removeItem('cairnmap-formal-trusted-v1'); } catch { /* Optional legacy cache. */ }
    } catch { /* Optional cache: never block the map or alter an editing draft. */ }
  });
}
async function cachedVersion(onVerified?:(value:FormalConfiguration,bytes:Uint8Array)=>void): Promise<FormalConfiguration | undefined> {
  try {
    const cached = await readFormalCache();
    if (cached) {
      await verifyCachedProjectGallery(cached.gallery);
      const value = {...await verifyFormalConfiguration(cached.identity, cached.bytes, cached.receipt),gallery:cached.gallery,source:cached.source};
      onVerified?.(value,cached.bytes);
      return value;
    }
  } catch { /* An invalid/corrupt cache must not prevent a clean Web fetch. */ }
  try {
    const legacy = localStorage.getItem('cairnmap-formal-trusted-v1');
    if (legacy) {
      const stored = JSON.parse(legacy) as { identity: ConfigurationIdentity; raw: string };
      const bytes = new TextEncoder().encode(stored.raw), value = await verifyFormalConfiguration(stored.identity, bytes);
      onVerified?.(value,bytes);
      return value;
    }
  } catch { /* Not a cache that can be activated. */ }
  return undefined;
}
// Worker/cache proofs are private to this page. Neither local patches nor imported
// binding descriptors can establish an RIA formal configuration.
const verifiedMaterials=new WeakMap<ConfigPackageV3,string>();
const selection=['settings.resolveSettings','settings.diff','context.resolveWorld'];
function formalHost(projectId:string){
  let material:FormalConfiguration|undefined;
  const runtime=createConfigurationRuntime({projectId,environmentId:'web-formal',hostApiVersion:'1.0.0',locale:'zh',selection},{
    clock:{now:Date.now},externalWorkflows:Object.keys(EXTERNAL_COMPONENT_ROLES),
    resourceRef:()=>material?.gallery?.sha256??'no-gallery',
    verified:base=>material&&base.configRef===material.identity.configSha256&&
      verifiedMaterials.get(material.config)===stableConfigText(material.identity)?material.config:undefined,
  });
  return {runtime,projectId,commit(value:FormalConfiguration){
    material=value;
    try{
      const {identity,config}=value;
      const prepared=runtime.prepareVerified({...identity,contractRevision:config.contractRevision,configRef:identity.configSha256});
      if(prepared.status!=='ok')throw Error(prepared.diagnostics[0]?.code??'CONFIG_PREPARATION_FAILED');
      const checked=runtime.inspect(prepared.value,{mode:'whole',operations:selection,worldIds:[],objects:{},requireCompleteData:false},
        {resourceRef:value.gallery?.sha256??'no-gallery'});
      if(checked.status!=='ok')throw Error(checked.diagnostics[0]?.code??'CONFIG_INSPECTION_FAILED');
      const applied=runtime.activate(prepared.value,checked.value,prepared.value.baseGeneration);
      if(applied.status!=='ok')throw Error(applied.diagnostics[0]?.code??'CONFIG_ACTIVATION_FAILED');
    }finally{material=undefined;}
  }};
}
let formal:ReturnType<typeof formalHost>|undefined;
export function getFormalBinding(){return formal?.runtime.current?.binding;}
function activate(value: FormalConfiguration): FormalConfiguration {
  const publish=stageApplicationSettings(value.config.application,value.config.projectId);
  const target=formal?.projectId===value.config.projectId?formal:formalHost(value.config.projectId);
  const previous=formal;
  target.commit(value);
  const deferred:Array<()=>void>=[];
  publish(deferred);
  activateProjectGallery(value.gallery,deferred);
  setRuntimeConfiguration(value.config,deferred);
  snapshot=value;
  formal=target;
  if(previous&&previous!==target)previous.runtime.dispose();
  for(const callback of deferred){
    try{callback();}catch(error){console.error('Configuration listener failed',error);}
  }
  useLoadingStore.getState().configurationProgress('ready');
  performance.mark('cairn:formal-ready',{detail:{configSha256:value.identity.configSha256,revision:value.identity.revision,contractRevision:value.identity.contractRevision}}); notify(); return value;
}
function confirmationKey(value: FormalConfiguration): string {
  return stableConfigText([value.identity, value.gallery?.sha256, value.authority, value.authorityGallery]);
}

function webConfirmation(value: FormalConfiguration, unchecked: string[] = []): string | undefined {
  if (!projectAssetsEnabled() || value.source !== 'web') return;
  const {identity, authority} = value;
  if (!unchecked.length && authority && stableConfigText(identity) === stableConfigText(authority) && value.gallery?.sha256 === value.authorityGallery) return;
  const target = `Web 部署副本 r${identity.revision} / c${identity.contractRevision}`;
  const current = authority ? `权威正式配置 r${authority.revision} / c${authority.contractRevision}` : '云端最新版本未确认';
  const details = authority && value.gallery?.sha256 !== value.authorityGallery ? '，图库版本也有差异' : '';
  const data = unchecked.length ? `无法在线核验世界 ${unchecked.join('、')}，已核验本机可用的数据与资源。` : '已核验可读取的世界清单。';
  return `${target}，${current}${details}。${data}是否使用该副本？`;
}

async function checkWorldCompatibility(value: FormalConfiguration, signal?: AbortSignal) {
  const { verifyConfigurationWorlds } = await import('./configurationSourceCompatibility');
  return verifyConfigurationWorlds(value.config, signal);
}

function rememberSource(source: ProjectAssetSource, value: FormalConfiguration) {
  if (!projectAssetsEnabled()) return;
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({source, ...(source === 'web' ? {confirmed: confirmationKey(value)} : {})}));
  } catch { /* Apply for this page even when persistent storage is blocked. */ }
}

function awaitRecoveryChoice(value: ConfigurationRecovery): Promise<RecoveryChoice> {
  return new Promise(resolve => {
    recovery = value;
    respondToRecovery = choice => {
      respondToRecovery = undefined;
      recovery = undefined;
      resolve(choice);
    };
    useLoadingStore.getState().configurationProgress('error', value.message);
    notify();
  });
}

async function startOnlineConfiguration(): Promise<FormalConfiguration> {
  let source = preferredConfigurationSource();
  // readCandidate already verifies matching cached bytes against the selected
  // identity. Build the independent recovery choice only when startup fails.
  let local: Promise<FormalConfiguration | undefined> | undefined;
  let selected = false;
  let failure = '';
  while (true) {
    useLoadingStore.getState().configurationProgress('reading');
    try {
      const candidate = await readCandidate(source, {progress: true, fixedImages: true});
      if (projectAssetsEnabled() && source === 'web') {
        const unchecked = await checkWorldCompatibility(candidate.value);
        const confirmation = webConfirmation(candidate.value, unchecked);
        if (confirmation && (selected || readPreference().confirmed !== confirmationKey(candidate.value))) {
          const choice = await awaitRecoveryChoice({source, message: confirmation, confirmation});
          if (choice !== 'confirm') { source = 'cos'; selected = true; continue; }
          const reread = await readSelection(source);
          if (stableConfigText(reread.identity) !== stableConfigText(candidate.value.identity) ||
              reread.gallerySha256 !== candidate.value.gallery?.sha256) throw Error(webMessage('web.formalConfiguration.3d0883d3bb4e'));
        }
      }
      const applied=activate(candidate.value);
      if (selected || source === 'web') rememberSource(source, applied);
      persist(applied, candidate.bytes);
      return applied;
    } catch (error) {
      const message = `${configurationSourceLabel(source)}：${error instanceof Error ? error.message : String(error)}`;
      failure = failure && !failure.includes(message) ? message + '\n' + failure.split('\n')[0] : message;
      useLoadingStore.getState().configurationProgress('verifying');
      local ??= withStartupTimeout(cachedVersion(), 35000, '本地正式配置核验超时。').catch(() => undefined);
      const cached = await local;
      const choice = await awaitRecoveryChoice({source, message: failure, cached});
      if (choice === 'cache' && cached) return activate(cached);
      if (choice === 'switch') { source = source === 'cos' ? 'web' : 'cos'; selected = true; }
    }
  }
}

export function loadFormalConfiguration(): Promise<FormalConfiguration> {
  return pending ??= (async () => {
    performance.mark('cairn:formal-start');
    if (isOfflineMode()) {
      useLoadingStore.getState().configurationProgress('verifying');
      const {loadOfflineConfiguration} = await import('../offline/bootstrap');
      return activate(await loadOfflineConfiguration());
    }
    const value = await startOnlineConfiguration();
    if (typeof history !== 'undefined') {
      const url = new URL(location.href);
      if (url.searchParams.has('refreshConfiguration')) {
        url.searchParams.delete('refreshConfiguration');
        history.replaceState(history.state, '', url);
      }
    }
    return value;
  })().catch(error => {
    pending = undefined;
    useLoadingStore.getState().configurationProgress('error', String(error));
    throw error;
  });
}

let applying = false;
export async function applyProjectAssetSource(
  source: ProjectAssetSource,
  confirm: (message: string) => Promise<boolean>,
  {signal, guard}: {signal?: AbortSignal; guard?: () => Promise<boolean>} = {},
): Promise<FormalConfiguration | undefined> {
  if (applying || !snapshot || !projectAssetsEnabled()) return;
  assertOnlineOperation('configuration-update');
  applying = true;
  const before = snapshot;
  const generation=getApplicationGeneration();
  try {
    const candidate = await readCandidate(source, {signal, fixedImages: true});
    const unchecked = await checkWorldCompatibility(candidate.value, signal);
    const confirmation = webConfirmation(candidate.value, unchecked);
    if (confirmation && !await confirm(confirmation)) return;
    const current = await readSelection(source, signal);
    if (stableConfigText(current.identity) !== stableConfigText(candidate.value.identity) ||
        current.gallerySha256 !== candidate.value.gallery?.sha256) throw Error(webMessage('web.formalConfiguration.507bed650747'));
    signal?.throwIfAborted();
    if (guard) {
      if (!await guard()) return;
    } else if (candidate.value.config.application) {
      await checkApplicationTransition(candidate.value.config.application);
    }
    signal?.throwIfAborted();
    if (snapshot !== before || generation!==getApplicationGeneration()) throw Error(webMessage('web.formalConfiguration.8ecd7f4b5e5f'));
    const applied = activate(candidate.value);
    rememberSource(source, applied);
    persist(applied, candidate.bytes);
    pending = Promise.resolve(applied);
    return applied;
  } finally { applying = false; }
}

/** Explicit callers only; the map host never polls either identity. */
export async function checkForFormalUpdate(): Promise<ConfigurationIdentity | undefined> {
  const {identity, gallerySha256} = await readSelection(snapshot?.requestedSource ?? snapshot?.source ?? preferredConfigurationSource());
  return snapshot && (stableConfigText(identity) !== stableConfigText(snapshot.identity) || gallerySha256 !== snapshot.gallery?.sha256) ? identity : undefined;
}
export async function readLatestVerifiedFormalConfiguration(signal?: AbortSignal): Promise<FormalConfiguration> {
  if (isOfflineMode()) return snapshot ?? await loadFormalConfiguration();
  return (await readCandidate(snapshot?.requestedSource ?? snapshot?.source ?? preferredConfigurationSource(), {signal})).value;
}
export async function readAppliedConfigurationBytes(value: FormalConfiguration, signal?: AbortSignal): Promise<Uint8Array> {
  const cached = await readFormalCache().catch(() => undefined);
  if (cached?.identity.configSha256 === value.identity.configSha256) {
    try {
      await verifyFormalConfiguration(value.identity, cached.bytes, cached.receipt);
      signal?.throwIfAborted();
      return cached.bytes;
    } catch { signal?.throwIfAborted(); }
  }
  const bytes = await fetchConfigurationBytes(configReadUrl(value), signal);
  await verifyFormalConfiguration(value.identity, bytes);
  signal?.throwIfAborted();
  return bytes;
}
export const seedConfigSha256 = seed.sha256;
