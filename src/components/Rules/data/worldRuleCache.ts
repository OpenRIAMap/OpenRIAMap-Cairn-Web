import {verifyWorldCacheProof} from './worldCacheIntegrity';
import type { RuleWorldDataset } from './sourceTypes';

const RULE_CACHE_PREFIX = 'ria-rule-cache-v3:';
const RULE_META_PREFIX = 'ria-rule-meta-v3:';
const PREVIOUS_RULE_CACHE_PREFIX = 'ria-rule-cache-v2:';
const PREVIOUS_RULE_META_PREFIX = 'ria-rule-meta-v2:';
const LEGACY_RULE_CACHE_PREFIX = 'ria-rule-cache-';
const LEGACY_RULE_META_PREFIX = 'ria-rule-meta-';
const SCHEMA_VERSION = '3.0.0';

export type RuleCacheScope = {
  sourceId: string;
  transportId: string;
  releaseId: string;
  worldId: string;
  readerSchemaVersion: string;
  effectiveReaderProtocol?:string;
  contentSha256?:string;
};

export type RuleCacheMeta = RuleCacheScope & {
  cachedAt: number;
  schemaVersion: string;
};

function normalized(value: string): string {
  return String(value ?? '').trim();
}

function scopePart(scope: RuleCacheScope): string {
  return [scope.sourceId, scope.transportId, scope.releaseId, scope.worldId, scope.readerSchemaVersion,...(scope.effectiveReaderProtocol?[scope.effectiveReaderProtocol,scope.contentSha256??'']:[])]
    .map((value) => encodeURIComponent(normalized(value)))
    .join(':');
}

function cacheKey(scope: RuleCacheScope): string {
  return `${RULE_CACHE_PREFIX}${scopePart(scope)}`;
}

function metaKey(scope: RuleCacheScope): string {
  return `${RULE_META_PREFIX}${scopePart(scope)}`;
}

function isScope(value: RuleCacheScope | string): value is RuleCacheScope {
  return typeof value !== 'string';
}

function parseMeta(raw: string | null): RuleCacheMeta | null {
  if (!raw) return null;
  try {
    const meta = JSON.parse(raw) as RuleCacheMeta;
    if (meta.schemaVersion !== SCHEMA_VERSION || meta.readerSchemaVersion!=='openriamap.formal-release-reader.v2'||meta.sourceId==='legacy-github') return null;
    if (!normalized(meta.sourceId) || !normalized(meta.transportId) || !normalized(meta.releaseId) || !normalized(meta.worldId) || !normalized(meta.readerSchemaVersion)) return null;
    if (!Number.isFinite(meta.cachedAt)) return null;
    return meta;
  } catch {
    return null;
  }
}

function readLatestMetaForWorld(worldId: string,source?:Pick<RuleCacheScope,'sourceId'|'transportId'>): RuleCacheMeta | null {
  const normalizedWorld = normalized(worldId);
  let latest: RuleCacheMeta | null = null;
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(RULE_META_PREFIX)) continue;
      const meta = parseMeta(localStorage.getItem(key));
      if (!meta || meta.worldId !== normalizedWorld) continue;
      if(source&&(meta.sourceId!==source.sourceId||meta.transportId!==source.transportId))continue;
      if (!latest || meta.cachedAt > latest.cachedAt) latest = meta;
    }
  } catch {
    return null;
  }
  return latest;
}

export function readRuleWorldCache(scopeOrWorld: RuleCacheScope | string): RuleWorldDataset | null {
  const scope = isScope(scopeOrWorld)
    ? scopeOrWorld
    : readLatestMetaForWorld(scopeOrWorld);
  if (!scope||scope.readerSchemaVersion!=='openriamap.formal-release-reader.v2'||scope.sourceId==='legacy-github') return null;
  try {
    const raw = localStorage.getItem(cacheKey(scope));
    if (!raw) return null;
    const dataset = JSON.parse(raw) as RuleWorldDataset;
    if (!Array.isArray(dataset.features) || !dataset.features.every(feature => feature && typeof feature === 'object' && !Array.isArray(feature)) || !Number.isFinite(dataset.loadedAt)) return null;
    if (dataset.worldId !== scope.worldId || String(dataset.mergeVersion) !== String(scope.releaseId)) return null;
    if (dataset.sourceId !== scope.sourceId || dataset.transportId !== scope.transportId || dataset.readerSchemaVersion !== scope.readerSchemaVersion) return null;
    if(dataset.effectiveReaderProtocol!==scope.effectiveReaderProtocol||dataset.contentSha256!==scope.contentSha256)return null;
    return dataset;
  } catch {
    return null;
  }
}

/** Only a complete cache for the exact selected source/transport is a recovery candidate. */
export function readRecoverableRuleWorldCache(worldId: string, source: Pick<RuleCacheScope, 'sourceId' | 'transportId' | 'readerSchemaVersion'>): {meta: RuleCacheMeta; dataset: RuleWorldDataset} | null {
  try {
    const candidates: RuleCacheMeta[] = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(RULE_META_PREFIX)) continue;
      const meta = parseMeta(localStorage.getItem(key));
      if (meta?.worldId === worldId && meta.sourceId === source.sourceId && meta.transportId === source.transportId && meta.readerSchemaVersion === source.readerSchemaVersion) candidates.push(meta);
    }
    for (const meta of candidates.sort((a, b) => b.cachedAt - a.cachedAt)) {
      const dataset = readRuleWorldCache(meta);
      if (dataset) return {meta, dataset};
    }
  } catch { /* Storage denied: recovery stays unavailable. */ }
  return null;
}

export function readRuleWorldMeta(scopeOrWorld: RuleCacheScope | string, source?:Pick<RuleCacheScope,'sourceId'|'transportId'>): RuleCacheMeta | null {
  if (!isScope(scopeOrWorld)) return readLatestMetaForWorld(scopeOrWorld,source);
  try {
    return parseMeta(localStorage.getItem(metaKey(scopeOrWorld)));
  } catch {
    return null;
  }
}

export type WorldStorageErrorCode = 'quota' | 'unavailable' | 'write-failed';
export type WorldCacheWriteResult =
  | {status:'persisted';cachedAt:number;reused:boolean}
  | {status:'memory-only';code:WorldStorageErrorCode;message:string};

export function classifyWorldStorageError(error:unknown):WorldStorageErrorCode {
  const name=error instanceof Error ? error.name : String((error as {name?:string})?.name??'');
  const code=Number((error as {code?:number})?.code);
  if(name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||code===22||code===1014)return 'quota';
  if(name==='SecurityError'||name==='InvalidStateError'||name==='NotSupportedError'||name==='ReferenceError')return 'unavailable';
  return 'write-failed';
}

function cacheEntries():Array<{scope:RuleCacheMeta;dataset:RuleWorldDataset;raw:string;metadata:string}> {
  const entries:Array<{scope:RuleCacheMeta;dataset:RuleWorldDataset;raw:string;metadata:string}>=[];
  for(let index=0;index<localStorage.length;index++){
    const key=localStorage.key(index);if(!key?.startsWith(RULE_META_PREFIX))continue;
    const scope=parseMeta(localStorage.getItem(key));
    if(!scope||key!==metaKey(scope))continue;
    const dataset=readRuleWorldCache(scope);if(dataset)entries.push({scope,dataset,raw:localStorage.getItem(cacheKey(scope))!,metadata:localStorage.getItem(metaKey(scope))!});
  }
  return entries;
}
const observedPair=(row:{raw:string;metadata:string})=>JSON.stringify([row.raw,row.metadata]);
const family=(s:RuleCacheScope)=>JSON.stringify([s.sourceId,s.transportId,s.worldId,s.readerSchemaVersion,s.effectiveReaderProtocol??'']);

/** Only renewable caches with a complete replacement are candidates. Unknown
 * keys, drafts, packages, preferences and each family's last copy are untouched. */
export function pruneRuleWorldCaches(keep=2,protectedScope?:RuleCacheScope,verified?:ReadonlySet<string>,observed?:ReadonlyMap<string,string>):void {
  const groups=new Map<string,ReturnType<typeof cacheEntries>>(),entries=cacheEntries();
  for(const entry of entries){const key=family(entry.scope);groups.set(key,[...(groups.get(key)??[]),entry]);}
  for(const rows of groups.values()){
    // Older versions predate cacheProof. They are recognizable readable
    // backups, not newly verified offline snapshots. Bound their duplicates
    // while retaining the newest legacy copy until a proved replacement exists.
    const unchanged=rows.filter(row=>!observed||observed.get(cacheKey(row.scope))===observedPair(row));
    const proved=unchanged.filter(row=>!verified||verified.has(cacheKey(row.scope))).sort((a,b)=>b.scope.cachedAt-a.scope.cachedAt);
    const legacy=unchanged.filter(row=>verified&&!row.dataset.cacheProof).sort((a,b)=>b.scope.cachedAt-a.scope.cachedAt);
    const complete=[...proved,...legacy];
    if(!complete.length)continue;
    const retained=new Set(complete.slice(0,Math.max(1,keep)).map(row=>cacheKey(row.scope)));
    // A pair changed during async proof verification may belong to another
    // writer. Leave it alone rather than deleting it from stale observations.
    for(const row of rows)if(observed&&observed.get(cacheKey(row.scope))!==observedPair(row))retained.add(cacheKey(row.scope));
    if(protectedScope)retained.add(cacheKey(protectedScope));
    for(const row of rows)if(!retained.has(cacheKey(row.scope))){localStorage.removeItem(metaKey(row.scope));localStorage.removeItem(cacheKey(row.scope));}
  }
  // Retired formats are removed only after a readable v3 replacement for that
  // same world (and source/transport when recorded) exists. Never purge by a
  // broad substring or remove an unrecognized/unique legacy payload.
  const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter((key):key is string=>!!key);
  for(const key of keys){
    if(!key.startsWith(PREVIOUS_RULE_CACHE_PREFIX)&&!/^ria-cache-world-[A-Za-z0-9_-]+$/.test(key))continue;
    let old:RuleWorldDataset;try{old=JSON.parse(localStorage.getItem(key)??'null');}catch{continue;}
    if(!old||!Array.isArray(old.features)||!old.worldId)continue;
    if(!entries.some(row=>(!verified||verified.has(cacheKey(row.scope)))&&row.scope.worldId===old.worldId&&(!old.sourceId||old.sourceId===row.scope.sourceId)&&(!old.transportId||old.transportId===row.scope.transportId)))continue;
    localStorage.removeItem(key);
    if(key.startsWith(PREVIOUS_RULE_CACHE_PREFIX))localStorage.removeItem(PREVIOUS_RULE_META_PREFIX+key.slice(PREVIOUS_RULE_CACHE_PREFIX.length));
  }
}

/** Sync transaction body. Production callers serialize it with a Web Lock.
 * Payload and metadata must both read back before retention advances. */
export function writeRuleWorldCache(scope:RuleCacheScope,dataset:RuleWorldDataset,verified?:Set<string>,observed?:Map<string,string>):WorldCacheWriteResult {
  const normalizedScope={...scope,sourceId:normalized(scope.sourceId),transportId:normalized(scope.transportId),releaseId:normalized(scope.releaseId),worldId:normalized(scope.worldId),readerSchemaVersion:normalized(scope.readerSchemaVersion)};
  const payloadKey=cacheKey(normalizedScope),metadataKey=metaKey(normalizedScope);
  const {cachePersistence: _runtimeStatus,...persistentDataset}=dataset;
  const normalizedDataset:RuleWorldDataset={...persistentDataset,worldId:normalizedScope.worldId,mergeVersion:normalizedScope.releaseId,releaseId:normalizedScope.releaseId,sourceId:normalizedScope.sourceId,transportId:normalizedScope.transportId,readerSchemaVersion:normalizedScope.readerSchemaVersion};
  let beforePayload:string|null=null,beforeMeta:string|null=null,ownedPayload:string|undefined,ownedMeta:string|undefined;
  try {
    beforePayload=localStorage.getItem(payloadKey);beforeMeta=localStorage.getItem(metadataKey);
    const raw=JSON.stringify(normalizedDataset),meta=readRuleWorldMeta(normalizedScope);
    if(beforePayload===raw&&meta&&readRuleWorldCache(normalizedScope)){
      try{pruneRuleWorldCaches(2,normalizedScope,verified,observed);}catch{/* Maintenance never invalidates a complete cache hit. */}
      return {status:'persisted',cachedAt:meta.cachedAt,reused:true};
    }
    // Reduce long-lived duplicates before the first attempt. The currently
    // usable copy remains until the new pair is committed.
    try{pruneRuleWorldCaches(2,normalizedScope,verified,observed);}catch{/* Write reports the actual storage outcome below. */}
    for(let attempt=0;attempt<2;attempt++){
      let cachedAt=Date.now();
      for(const row of cacheEntries())cachedAt=Math.max(cachedAt,row.scope.cachedAt+1);
      const metadata=JSON.stringify({...normalizedScope,cachedAt,schemaVersion:SCHEMA_VERSION} satisfies RuleCacheMeta);
      try {
        localStorage.setItem(payloadKey,raw);ownedPayload=raw;
        localStorage.setItem(metadataKey,metadata);ownedMeta=metadata;
        if(localStorage.getItem(payloadKey)!==raw||localStorage.getItem(metadataKey)!==metadata)throw Error('世界缓存提交未能核对');
        verified?.add(payloadKey);observed?.set(payloadKey,JSON.stringify([raw,metadata]));
        try{pruneRuleWorldCaches(2,normalizedScope,verified,observed);}catch{/* Committed data remains usable. */}
        return {status:'persisted',cachedAt,reused:false};
      } catch(error){
        // Roll back only values written by this transaction; don't erase a
        // concurrently replaced pair. setItem itself is atomic on failure.
        if(ownedPayload!==undefined&&localStorage.getItem(payloadKey)===ownedPayload){if(beforePayload===null)localStorage.removeItem(payloadKey);else localStorage.setItem(payloadKey,beforePayload);}
        if(ownedMeta!==undefined&&localStorage.getItem(metadataKey)===ownedMeta){if(beforeMeta===null)localStorage.removeItem(metadataKey);else localStorage.setItem(metadataKey,beforeMeta);}
        ownedPayload=ownedMeta=undefined;
        if(attempt===0&&classifyWorldStorageError(error)==='quota'){pruneRuleWorldCaches(1,normalizedScope,verified,observed);continue;}
        throw error;
      }
    }
    throw Error('世界缓存写入未完成');
  } catch(error){
    const code=classifyWorldStorageError(error);
    return {status:'memory-only',code,message:code==='quota'?'本地存储空间不足':code==='unavailable'?'浏览器不允许使用本地存储':'本地缓存写入失败'};
  }
}

/** All production world-cache writes share one lock across tabs. Verification
 * may await inside the lock; the two-key commit itself is synchronous. Without
 * cross-tab coordination, keep verified online bytes in memory without pruning. */
export async function persistRuleWorldCache(scope:RuleCacheScope,dataset:RuleWorldDataset,signal?:AbortSignal):Promise<WorldCacheWriteResult>{
  const write=async()=>{
    signal?.throwIfAborted();
    const verified=new Set<string>(),observed=new Map<string,string>();
    for(const row of cacheEntries()){
      observed.set(cacheKey(row.scope),observedPair(row));
      if(await verifyWorldCacheProof(row.dataset))verified.add(cacheKey(row.scope));
    }
    signal?.throwIfAborted();
    return writeRuleWorldCache(scope,dataset,verified,observed);
  };
  try{
    if(typeof window!=='undefined'&&(typeof navigator==='undefined'||!navigator.locks))return {status:'memory-only',code:'unavailable',message:'浏览器无法协调跨页面缓存写入'};
    if(typeof navigator!=='undefined'&&navigator.locks)return await navigator.locks.request('cairn-world-cache-v3',signal?{signal}:{},write);
    return await write();
  }catch(error){signal?.throwIfAborted();return {status:'memory-only',code:classifyWorldStorageError(error),message:'浏览器未能提交本地缓存'};}
}

export function isRuleWorldCacheValid(scope: RuleCacheScope): boolean {
  const cache = readRuleWorldCache(scope);
  const meta = readRuleWorldMeta(scope);
  if (!cache || !meta) return false;
  return meta.worldId === scope.worldId
    && meta.releaseId === scope.releaseId
    && meta.sourceId === scope.sourceId
    && meta.transportId === scope.transportId
    && meta.readerSchemaVersion === scope.readerSchemaVersion;
}

export function removeRuleWorldCache(scopeOrWorld: RuleCacheScope | string): void {
  try {
    if (isScope(scopeOrWorld)) {
      localStorage.removeItem(cacheKey(scopeOrWorld));
      localStorage.removeItem(metaKey(scopeOrWorld));
      return;
    }
    const worldId = normalized(scopeOrWorld);
    const scopes: RuleCacheScope[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(RULE_META_PREFIX)) continue;
      const meta = parseMeta(localStorage.getItem(key));
      if (meta?.worldId === worldId) scopes.push(meta);
    }
    for (const scope of scopes) {
      localStorage.removeItem(cacheKey(scope));
      localStorage.removeItem(metaKey(scope));
    }
  } catch {
    // Cache removal is best effort; stale cache is never trusted without its full scope.
  }
}

export function clearAllRuleWorldCaches(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key) continue;
      if (key.startsWith(RULE_CACHE_PREFIX)
        || key.startsWith(RULE_META_PREFIX)
        || key.startsWith(PREVIOUS_RULE_CACHE_PREFIX)
        || key.startsWith(PREVIOUS_RULE_META_PREFIX)
        || key.startsWith(LEGACY_RULE_CACHE_PREFIX)
        || key.startsWith(LEGACY_RULE_META_PREFIX)) {
        keys.push(key);
      }
    }
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function removeRuleWorldCachesForSource(worldId:string,source:Pick<RuleCacheScope,'sourceId'|'transportId'>):void{
  const scopes:RuleCacheScope[]=[];
  for(let index=0;index<localStorage.length;index++){
    const key=localStorage.key(index);if(!key?.startsWith(RULE_META_PREFIX))continue;
    const meta=parseMeta(localStorage.getItem(key));
    if(meta?.worldId===worldId&&meta.sourceId===source.sourceId&&meta.transportId===source.transportId)scopes.push(meta);
  }
  for(const scope of scopes)removeRuleWorldCache(scope);
}

export function getRuleWorldFeatureCount(worldId: string): number | null {
  const cache = readRuleWorldCache(worldId);
  const features = cache?.features;
  return Array.isArray(features) ? features.length : null;
}

export function calculateRuleCacheSize(): number {
  let size = 0;
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key) continue;
      if (!key.startsWith(RULE_CACHE_PREFIX) && !key.startsWith(RULE_META_PREFIX)
        && !key.startsWith(PREVIOUS_RULE_CACHE_PREFIX) && !key.startsWith(PREVIOUS_RULE_META_PREFIX)
        && !key.startsWith(LEGACY_RULE_CACHE_PREFIX) && !key.startsWith(LEGACY_RULE_META_PREFIX)) continue;
      const value = localStorage.getItem(key);
      if (!value) continue;
      size += key.length + value.length;
    }
  } catch {
    return 0;
  }
  return size * 2;
}
