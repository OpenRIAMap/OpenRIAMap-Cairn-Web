import {verifyFixedGalleryImages,verifyCachedProjectGallery,activateProjectGallery,projectAssetsEnabled,projectConfigurationUrl,readProjectGallery,type ProjectGallery,type ProjectMap} from './projectGallery';
import {isOfflineMode,assertOnlineOperation} from '../offline/mode';
import {useLoadingStore} from '../store/loadingStore';
import {supportsContract} from '../configStudio/contract';
import {setRuntimeConfiguration} from './runtimeDataView';
import type { ConfigPackageV3 } from '../configStudio/types';
import { compileConfigRuntime } from '../configStudio/runtime';
import { applyApplicationSettings } from '../core/project/applicationRuntime';
import seed from '../configStudio/defaults/manifest.json';
import {stableConfigText} from './configurationFingerprint';
import { readFormalCache, writeFormalCache, type ValidationReceipt } from './formalCache';
import { decodeVerifiedConfiguration, receiptFor, receiptMatches } from './configurationVerification';
import {selectStartupConfiguration, withStartupTimeout} from './formalStartup';
export { sha256Bytes } from './configurationVerification';

export type ConfigurationIdentity = {
  releaseId: string; packageId: string; projectId: string; revision: number;
  contractRevision: number; configSha256: string; manifestSha256: string; configUrl: string;
};
export type FormalConfiguration = { config: ConfigPackageV3; identity: ConfigurationIdentity; warning?: string; availableIdentity?: ConfigurationIdentity; gallery?: ProjectGallery };
export const CONFIGURATION_RULES_VERSION = 'cairnmap-c27-production-5';
const projectVersions=new Map<string,{map:ProjectMap;gallery?:ProjectGallery}>();
export const configReadUrl=(identity:ConfigurationIdentity)=>projectVersions.get(identity.configSha256)?.map.mode==='cos'?projectConfigurationUrl(identity.configSha256):identity.configUrl;
let snapshot: FormalConfiguration | undefined, pending: Promise<FormalConfiguration> | undefined;
export type ConfigurationRecovery = {message: string; cached?: FormalConfiguration; target?: ConfigurationIdentity};
let recovery: ConfigurationRecovery | undefined, acceptCached: (() => void) | undefined;
export const getConfigurationRecovery = () => recovery;
export function confirmLocalFormalConfiguration(): void { acceptCached?.(); }
const subscribers = new Set<() => void>();
export const subscribeFormalConfiguration = (listener: () => void) => { subscribers.add(listener); return () => { subscribers.delete(listener); }; };
export const getFormalConfiguration = () => snapshot;
const notify = () => { for (const listener of subscribers) listener(); };
export function assertConfigurationIdentity(value: unknown): asserts value is ConfigurationIdentity {
  const v = value as ConfigurationIdentity;
  if (!v || !v.releaseId || !v.packageId || !v.projectId || !Number.isSafeInteger(v.revision) || v.revision < 1 || !supportsContract('publication',v.contractRevision) ||
    !/^[a-f0-9]{64}$/.test(v.configSha256) || !/^[a-f0-9]{64}$/.test(v.manifestSha256) || typeof v.configUrl !== 'string') throw Error('正式配置索引身份无效。');
  const url = new URL(v.configUrl, location.origin);
  if (url.origin !== location.origin || url.pathname!==`/configuration/releases/${v.configSha256}/config.json` || url.search || url.hash) throw Error('正式配置必须使用站内受控的内容散列地址。');
}
async function decode(identity: ConfigurationIdentity, bytes: Uint8Array, receipt?: ValidationReceipt): Promise<ConfigPackageV3> {
  if (receiptMatches(identity, receipt) || typeof Worker === 'undefined') return decodeVerifiedConfiguration(identity, bytes, receipt);
  // First-time full validation runs off the UI thread; indexes are rebuilt locally.
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try { worker = new Worker(new URL('./configurationWorker.ts', import.meta.url), { type: 'module' }); }
    catch { void decodeVerifiedConfiguration(identity, bytes, receipt).then(resolve, reject); return; }
    const timer = setTimeout(() => { worker.terminate(); reject(Error('正式配置核验超时，请重试。')); }, 30000);
    worker.onmessage = event => { clearTimeout(timer); worker.terminate(); event.data.error ? reject(Error(event.data.error)) : resolve(event.data.config); };
    worker.onerror = () => { clearTimeout(timer); worker.terminate(); void decodeVerifiedConfiguration(identity, bytes, receipt).then(resolve, reject); };
    worker.postMessage({ identity, bytes, receipt });
  });
}
export async function verifyFormalConfiguration(identity: ConfigurationIdentity, bytes: Uint8Array, receipt?: ValidationReceipt): Promise<FormalConfiguration> {
  assertConfigurationIdentity(identity);
  const config = await decode(identity, bytes, receipt);
  performance.mark('cairn:formal-verified',{detail:{reused:receiptMatches(identity,receipt),contractRevision:identity.contractRevision}});
  return { identity, config: compileConfigRuntime(config, true) };
}
/** Public deployment metadata only. No SCF call, regardless of hostname. */
export async function readFormalIdentity(signal?: AbortSignal): Promise<ConfigurationIdentity> {
  const timeout = AbortSignal.timeout(18000);
  assertOnlineOperation('configuration-update');
  const response = await fetch(projectAssetsEnabled()?'/api/configuration?purpose=map':'/configuration/current.json', { cache: 'no-store', signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!response.ok) throw Error(`正式配置静态索引读取失败（${response.status}）。`);
  const body = await response.json();
  const value=projectAssetsEnabled()?body.identity:body;
  assertConfigurationIdentity(value);
  if(projectAssetsEnabled()){
    const map=body.projectAssets as ProjectMap;
    if(!map||!['cos','web'].includes(map.mode))throw Error('正式配置与图库读取模式未就绪。');
    const gallery=map.gallery?await readProjectGallery(map.gallery,signal):undefined;
    if(!gallery&&map.mode==='cos')throw Error('COS 图库尚未建立正式基线。');
    projectVersions.set(value.configSha256,{map,gallery});
  }
  return value;
}
async function fetchVersion(identity: ConfigurationIdentity): Promise<{ value: FormalConfiguration; bytes: Uint8Array }> {
  assertOnlineOperation('configuration-update');
  const response = await fetch(configReadUrl(identity), { cache: 'force-cache', signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw Error(`正式配置读取失败（${response.status}）。`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  useLoadingStore.getState().configurationProgress('verifying');
  const value=await verifyFormalConfiguration(identity,bytes),gallery=projectVersions.get(identity.configSha256)?.gallery;
  const failures=gallery?await verifyFixedGalleryImages(value.config,gallery):[];
  return {value:{...value,gallery,...(failures.length?{warning:'部分图库图片读取失败，使用已配置的符号回退。 '+failures.join(' ')}:{})},bytes};
}
async function persist(identity: ConfigurationIdentity, bytes: Uint8Array) {
  try {
    await writeFormalCache({ identity, bytes, receipt: receiptFor(identity), savedAt: new Date().toISOString(),gallery:snapshot?.gallery });
    try { localStorage.removeItem('cairnmap-formal-trusted-v1'); } catch { /* unrelated storage remains untouched */ }
  } catch { /* Optional cache: never block the map or alter an editing draft. */ }
}
async function cachedVersion(onVerified?:(value:FormalConfiguration,bytes:Uint8Array)=>void): Promise<FormalConfiguration | undefined> {
  try {
    const cached = await readFormalCache();
    if (cached) {
      await verifyCachedProjectGallery(cached.gallery);
      const value = {...await verifyFormalConfiguration(cached.identity, cached.bytes, cached.receipt),gallery:cached.gallery};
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
function activate(value: FormalConfiguration): FormalConfiguration {
  activateProjectGallery(value.gallery);
  setRuntimeConfiguration(value.config); applyApplicationSettings(value.config.application); snapshot = value;
  useLoadingStore.getState().configurationProgress('ready');
  performance.mark('cairn:formal-ready',{detail:{configSha256:value.identity.configSha256,revision:value.identity.revision,contractRevision:value.identity.contractRevision}}); notify(); return value;
}
export function loadFormalConfiguration(): Promise<FormalConfiguration> {
  return pending ??= (async () => {
    if(isOfflineMode()){useLoadingStore.getState().configurationProgress('verifying');const {loadOfflineConfiguration}=await import('../offline/bootstrap');return activate(await loadOfflineConfiguration());}
    useLoadingStore.getState().configurationProgress('reading');
    performance.mark('cairn:formal-start');
    let downloaded: Awaited<ReturnType<typeof fetchVersion>> | undefined;
    let local: Awaited<ReturnType<typeof fetchVersion>> | undefined;
    const chosen = await selectStartupConfiguration({
      readIdentity: () => readFormalIdentity(),
      // Even the legacy explicit-refresh URL retains a verified fallback.
      readCache: () => withStartupTimeout(cachedVersion((value,bytes)=>{local={value,bytes};}), 35000, '本地正式配置核验超时。'),
      matches: (cached, identity) => stableConfigText(cached.identity) === stableConfigText(identity)&&(!projectAssetsEnabled()||cached.gallery?.sha256===projectVersions.get(identity.configSha256)?.gallery?.sha256),
      download: async identity => {
        useLoadingStore.getState().configurationProgress('downloading');
        downloaded = await fetchVersion(identity); return downloaded.value;
      },
      recover: (error, cached, target) => new Promise<FormalConfiguration>(resolve => {
        recovery = {message: String(error), cached, target};
        useLoadingStore.getState().configurationProgress('error', String(error));
        let settled = false;
        acceptCached = cached ? () => {
          if (settled) return; settled = true; acceptCached = undefined; recovery = undefined;
          useLoadingStore.getState().configurationProgress('verifying'); notify();
          resolve(cached);
        } : undefined;
        notify();
      }),
    });
    const value = activate(chosen);
    const selectedBytes=downloaded??local;
    if(selectedBytes&&stableConfigText(selectedBytes.value.identity)===stableConfigText(value.identity))void persist(value.identity,selectedBytes.bytes);
    if (typeof history !== 'undefined') { const url = new URL(location.href); if (url.searchParams.has('refreshConfiguration')) {url.searchParams.delete('refreshConfiguration'); history.replaceState(history.state, '', url);} }
    return value;
  })().catch(error=>{useLoadingStore.getState().configurationProgress('error',String(error));throw error;});
}
/** Explicit callers only; host has no focus listener or periodic identity probe. */
export async function checkForFormalUpdate(): Promise<ConfigurationIdentity | undefined> {
  const identity = await readFormalIdentity();
  return snapshot && stableConfigText(identity) !== stableConfigText(snapshot.identity) ? identity : undefined;
}
/** Read current verified settings without activating a new map/editing configuration. */
export async function readLatestVerifiedFormalConfiguration(signal?:AbortSignal):Promise<FormalConfiguration>{
  if(isOfflineMode())return snapshot??await loadFormalConfiguration();
  const identity=await readFormalIdentity(signal);
  if(snapshot&&stableConfigText(snapshot.identity)===stableConfigText(identity))return {...snapshot,gallery:projectVersions.get(identity.configSha256)?.gallery??snapshot.gallery};
  const cached=await readFormalCache().catch(()=>undefined);
  signal?.throwIfAborted();
  if(cached?.identity.configSha256===identity.configSha256)return {...await verifyFormalConfiguration(identity,cached.bytes,cached.receipt),gallery:projectVersions.get(identity.configSha256)?.gallery??cached.gallery};
  assertOnlineOperation('configuration-update');
  const response=await fetch(configReadUrl(identity),{cache:'force-cache',signal});
  if(!response.ok)throw Error(`正式配置读取失败（${response.status}）。`);
  const value=await verifyFormalConfiguration(identity,new Uint8Array(await response.arrayBuffer()));
  signal?.throwIfAborted();return {...value,gallery:projectVersions.get(identity.configSha256)?.gallery};
}
export const seedConfigSha256 = seed.sha256;
