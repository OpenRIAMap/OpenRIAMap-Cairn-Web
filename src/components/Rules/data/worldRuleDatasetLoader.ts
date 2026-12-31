import {readProduct,productSwitchError,eligible,type Mode} from './browseReader';
import {worldCacheProof,verifyWorldCacheProof} from './worldCacheIntegrity';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {unpublishedWorldDataset,verifyUnpublishedWorld} from './unpublishedWorld';
import {isOfflineMode} from '../../../offline/mode';
import {offlineWorld} from '../../../offline/context';
import {waitForOfflineRetry} from '../../../offline/recovery';
import { createSharedReadPool } from '@/lib/sharedRead';
import type { LoadingProgress } from '@/lib/fetchWithMirror';
import {runtimeDatasetView,getRuntimeConfiguration,rawRuntimeDataset} from '@/configRuntime/runtimeDataView';
import type { ProgressCallback } from '@/lib/fetchWithMirror';
import { getRuleDataSourceSnapshot, type RuleDataSourceSnapshot } from './formalDataSourceRuntime';
import {
  abortActiveFormalDataRequests,
  fetchFormalJson,
  loadFormalWorldFeatures,
  resolveFormalWorldRelease,
  assertFormalReleaseCurrent,
  formalReleaseMetadata,
  withStableFormalRelease,
  readFormalReleaseSet,
  FormalReleaseReaderError,
  type FormalReleaseSet,
} from './formalReleaseReader';
import { beginWorldCacheAttempt, readStoredWorldRecovery, persistRuleWorldCache, type RuleCacheScope, type WorldCacheAttempt } from './worldRuleCache';
import type { RuleWorldDataset } from './sourceTypes';

function cacheScope(source: RuleDataSourceSnapshot, releaseId: string, worldId: string,release?:import('./formalReleaseReader').FormalWorldRelease): RuleCacheScope { return {sourceId:source.sourceId,transportId:source.transportId,releaseId,worldId,readerSchemaVersion:source.readerSchemaVersion,...(release?.effectiveReaderProtocol?{effectiveReaderProtocol:release.effectiveReaderProtocol,contentSha256:release.contentSha256}:{})}; }
const snapshotInputs = new WeakMap<RuleWorldDataset, RuleWorldDataset>();
/** Keep the features covered by the chunk proof, before application projections. */
export function worldDatasetForSnapshot(dataset: RuleWorldDataset): RuleWorldDataset {
  if(dataset.browseRef)throw Error('离线快照须另行核验正式原生区块。');
  return snapshotInputs.get(dataset) ?? rawRuntimeDataset(dataset);
}

/** A view normalizes World for the app; cache/warehouse records stay untouched. */
export function applicationWorldDataset(dataset:RuleWorldDataset,source:RuleDataSourceSnapshot,worldId:string):RuleWorldDataset {
  if(!datasetRailwayModelCompatible(dataset))throw new FormalReleaseReaderError('manifest','缓存数据与当前铁路模型版本不匹配，请联网完成对应版本缓存。','configuration-model-mismatch');
  dataset={...dataset,sourceGeneration:source.generation};
  if(!source.resourceGroupId)return runtimeDatasetView(dataset);
  const original = {...dataset, worldId, resourceGroupId: source.resourceGroupId, remoteWorldId: source.remoteWorldId};
  if (!source.remoteWorldId || source.remoteWorldId === worldId) return runtimeDatasetView(original);
  const view = runtimeDatasetView({...original, features: original.features.map(feature => ({...feature, World: worldId}))});
  snapshotInputs.set(view, original);
  return view;
}
export type RuleWorldVersion = {
  unpublished?: boolean;
  formalVersion: string | null;
  releaseId: string;
  publicationId?:string;
  publicationVersion?:number;
  bindingRevision?:number;
  contentSha256?:string;
  effectiveReaderProtocol?:string;
};

export async function fetchWorldMergeVersion(
  worldId: string,
  _onProgress?: ProgressCallback,
  source: RuleDataSourceSnapshot = getRuleDataSourceSnapshot(worldId),
  releaseSet?: FormalReleaseSet,
): Promise<RuleWorldVersion> {
  if (source.readerKind === 'formal-release-v2') {
    const set=releaseSet??await readFormalReleaseSet({source});
    if(!set.worlds.includes(source.remoteWorldId??worldId))return {formalVersion:null,releaseId:'',unpublished:true};
    let initialSet:FormalReleaseSet|undefined=set;
    const release = await withStableFormalRelease(async()=>{const selectedSet=initialSet;initialSet=undefined;const value=await resolveFormalWorldRelease({source,worldId,releaseSet:selectedSet});await assertFormalReleaseCurrent({source,release:value});return value;});
    return { formalVersion: release.formalVersion === null ? null : String(release.formalVersion), releaseId: release.releaseId,...formalReleaseMetadata(release) };
  }
  throw Error('已退役数据格式不能恢复；请选择现役正式数据源。');
}

export function abortActiveRuleDatasetRequests(worldIds?:readonly string[]): void {
  abortActiveFormalDataRequests(worldIds);

}

async function readWorldRuleDataset(
  worldId: string,
  onProgress: ProgressCallback | undefined,
  source: RuleDataSourceSnapshot,
  signal: AbortSignal,
  mode: Mode,
  productSwitchCurrent?: () => boolean,
): Promise<RuleWorldDataset> {
  if(isOfflineMode()){
    while(true){
      const cached=offlineWorld(worldId);
      if(cached&&cached.source.sourceId===source.sourceId&&cached.source.transportId===source.transportId){
        if(cached.dataset.unpublished&&!await verifyUnpublishedWorld(cached.dataset,source))throw Error('未发布世界的本地来源证明无效，请联网重新缓存。');
        for(const stage of ['world-version','world-cache-check','world-index-scan','world-chunk-load','world-cache-write','world-ready'])onProgress?.({stage,status:'success',message:'已核验本地快照'});
        return applicationWorldDataset(cached.dataset,source,worldId);
      }
      await waitForOfflineRetry('世界数据','完整本地快照未包含当前世界或来源：'+worldId+'。请联网缓存该世界。');
      signal.throwIfAborted();
    }
  }
  if (source.readerKind !== 'formal-release-v2') {
    throw Error('已退役数据格式不能加载；请选择现役正式数据源。');
  }

  const fetchJson: import('./formalReleaseReader').FormalReleaseFetchJson = (key, stage, options) => fetchFormalJson(source, key, stage, {...options, signal});

  return withStableFormalRelease(async()=>{
  signal.throwIfAborted();
  onProgress?.({ stage: 'world-version', status: 'loading' });
  const set=await readFormalReleaseSet({source,fetchJson});
  if(!set.worlds.includes(source.remoteWorldId??worldId)){
    if(!getApplicationSettings().worlds.some(world=>world.id===worldId&&world.enabled))throw Error('目标世界未配置或未启用。');
    const after=await readFormalReleaseSet({source,fetchJson});
    if(JSON.stringify(after)!==JSON.stringify(set))throw new FormalReleaseReaderError('release-set','核验期间发布集合已变化。','release-changed');
    signal.throwIfAborted();
    for(const stage of ['world-version','world-cache-check','world-index-scan','world-chunk-load','world-cache-write','world-ready'])
      onProgress?.({stage,status:'success',message:'该世界尚无已发布数据，可开始采集；未生成正式世界缓存。'});
    return applicationWorldDataset(unpublishedWorldDataset(worldId,source,set),source,worldId);
  }
  const release = await resolveFormalWorldRelease({ source, worldId, fetchJson,releaseSet:set });
  onProgress?.({ stage: 'world-version', status: 'success' });
  let browseNotice:string|undefined;
  if(mode==='product'&&eligible(source)){
    try{
      const product=await readProduct(source,worldId,release,signal,productSwitchCurrent);
      await assertFormalReleaseCurrent({source,release,fetchJson});signal.throwIfAborted();
      const result=applicationWorldDataset({...product,worldId,releaseId:release.releaseId,mergeVersion:release.releaseId,
        formalVersion:release.formalVersion??undefined,...formalReleaseMetadata(release),sourceId:source.sourceId,
        transportId:source.transportId,readerSchemaVersion:source.readerSchemaVersion,loadedAt:Date.now()},source,worldId);
      for(const stage of ['world-cache-check','world-index-scan','world-chunk-load','world-cache-write','world-ready'])
        onProgress?.({stage,status:'success',message:'已核验浏览成品，保留原生离线快照'});
      return result;
    }catch(error){
      signal.throwIfAborted();
      if(error instanceof FormalReleaseReaderError)throw error;
      // Settings already has a visible dataset. Only passive loads need a native fallback.
      if(productSwitchCurrent)throw productSwitchError(error,productSwitchCurrent());
      browseNotice='当前版本的成品缺失、已过期或校验失败，已使用同源正式原生数据。';
    }
  }
  const attempt=await beginWorldCacheAttempt(worldId,source,signal).catch(()=>undefined);
  const scope = cacheScope(source, release.releaseId, worldId,release);
  onProgress?.({ stage: 'world-cache-check', status: 'loading' });
  const cached=(await readStoredWorldRecovery(worldId,source,scope))?.dataset;
  if (cached) {
    onProgress?.({ stage: 'world-cache-check', status: 'success' });
    if (cached && cached.features.length===release.worldManifest.featureCount && await verifyWorldCacheProof(cached)) {await assertFormalReleaseCurrent({source,release,fetchJson});signal.throwIfAborted();const updated:RuleWorldDataset={...cached,formalVersion:release.formalVersion??undefined,...formalReleaseMetadata(release)};updated.cachePersistence=await saveVerifiedDataset(scope,updated,source,signal,attempt);for(const stage of ['world-index-scan','world-chunk-load','world-cache-write'])onProgress?.({stage,status:stage==='world-cache-write'&&updated.cachePersistence.status==='memory-only'?'warning':'success',message:updated.cachePersistence.status==='persisted'?'已复用核验通过的缓存':'在线数据已核验；'+updated.cachePersistence.message+'，本次仅在内存使用'});return applicationWorldDataset({...updated,browseNotice},source,worldId);}
  } else {
    onProgress?.({ stage: 'world-cache-check', status: 'success', message: 'Cache requires refresh' });
  }

  const features = await loadFormalWorldFeatures({ source, release, onProgress, fetchJson });
  onProgress?.({ stage: 'world-cache-write', status: 'loading' });
  const dataset: RuleWorldDataset = {
    worldId,
    mergeVersion: release.releaseId,
    releaseId: release.releaseId,
    formalVersion: release.formalVersion ?? undefined,
    ...formalReleaseMetadata(release),
    sourceId: source.sourceId,
    transportId: source.transportId,
    readerSchemaVersion: source.readerSchemaVersion,
    loadedAt: Date.now(),
    cacheProof: await worldCacheProof(features,Number(release.worldManifest.featureCount)),
    features,
  };
  signal.throwIfAborted();
  dataset.cachePersistence=await saveVerifiedDataset(scope,dataset,source,signal,attempt);
  onProgress?.({ stage: 'world-cache-write', status: dataset.cachePersistence.status==='persisted'?'success':'warning',message:dataset.cachePersistence.status==='persisted'?'完整世界缓存已保存':'在线数据已核验；'+dataset.cachePersistence.message+'，未保存本地缓存' });
  onProgress?.({ stage: 'world-ready', status: 'success' });
  return applicationWorldDataset({...dataset,browseNotice},source,worldId);
  });
}

export const ruleDatasetSourceKey = (worldId: string, source: RuleDataSourceSnapshot) => JSON.stringify([worldId,source.worldId,source.remoteWorldId,source.resourceGroupId,source.sourceId,source.transportId,source.rootUrl,source.generation,source.readerKind,source.readerSchemaVersion]);
export function datasetRailwayModelCompatible(dataset:RuleWorldDataset){const config=getRuntimeConfiguration(),version=config?.application?.preferences.railwayRoles?.model?.version;if(dataset.unpublished)return true;return dataset.effectiveReaderProtocol==='openriamap.formal-release-reader.v4'?!!config&&config.contractRevision>=26&&version==='rail-v2':version!=='rail-v2'||!dataset.features.some(record=>record.Class==='RIL');}
export function datasetMatchesSource(dataset: RuleWorldDataset | undefined, worldId: string, source: RuleDataSourceSnapshot): dataset is RuleWorldDataset {
  return Boolean(dataset && datasetRailwayModelCompatible(dataset) && dataset.worldId===worldId && dataset.sourceId===source.sourceId && dataset.transportId===source.transportId && dataset.readerSchemaVersion===source.readerSchemaVersion && dataset.sourceGeneration===source.generation && dataset.resourceGroupId===source.resourceGroupId && dataset.remoteWorldId===source.remoteWorldId && (dataset.releaseId||dataset.unpublished));
}
const sharedDatasetRead = createSharedReadPool<RuleWorldDataset, LoadingProgress>();
type DatasetReadOptions = {signal?: AbortSignal;mode?: Mode;productSwitchCurrent?: never}
  | {signal: AbortSignal;mode: 'product';productSwitchCurrent: () => boolean};
export function loadWorldRuleDataset(worldId: string, onProgress?: ProgressCallback, source = getRuleDataSourceSnapshot(worldId), options: DatasetReadOptions = {}): Promise<RuleWorldDataset> {
  const mode=options.mode??'native';
  // Keep the same timeout and abort semantics, but a switch belongs to exactly one request.
  const read=options.productSwitchCurrent ? createSharedReadPool<RuleWorldDataset, LoadingProgress>() : sharedDatasetRead;
  return read(ruleDatasetSourceKey(worldId,source)+'/'+mode,
    (signal,emit) => readWorldRuleDataset(worldId,emit,source,signal,mode,options.productSwitchCurrent),options.signal,onProgress);
}

// Retain canonical (un-normalized) verified bytes only for a targeted save retry.
// Bounded by source/world; stale generations can never become the active view.
const unsaved=new Map<string,{scope:RuleCacheScope;dataset:RuleWorldDataset;source:RuleDataSourceSnapshot;attempt?:WorldCacheAttempt}>();
async function saveVerifiedDataset(scope:RuleCacheScope,dataset:RuleWorldDataset,source:RuleDataSourceSnapshot,signal?:AbortSignal,attempt?:WorldCacheAttempt){
  signal?.throwIfAborted();
  const result=attempt?await persistRuleWorldCache(scope,dataset,signal,attempt):{status:'memory-only' as const,code:'unavailable' as const,message:'浏览器未能建立本地缓存写入事务'};
  const key=ruleDatasetSourceKey(dataset.worldId,source);
  if(result.status==='memory-only'){
    if(unsaved.size>=8)unsaved.delete(unsaved.keys().next().value!);
    unsaved.set(key,{scope,dataset,source,attempt});
  }else unsaved.delete(key);
  return result;
}
export async function retryWorldCacheSave(dataset:RuleWorldDataset){
  const source=getRuleDataSourceSnapshot(dataset.worldId),key=ruleDatasetSourceKey(dataset.worldId,source),entry=unsaved.get(key);
  if(!entry||entry.dataset.releaseId!==dataset.releaseId||!datasetMatchesSource(dataset,dataset.worldId,source))throw Error('当前世界或来源已变化，请重新加载后保存。');
  if(!entry.attempt){
    const refreshed=await loadWorldRuleDataset(dataset.worldId,undefined,source);
    return refreshed.cachePersistence??{status:'memory-only' as const,code:'unavailable' as const,message:'浏览器未能提交本地缓存'};
  }
  return saveVerifiedDataset(entry.scope,entry.dataset,entry.source,undefined,entry.attempt);
}
