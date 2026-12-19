import {verifyWorldCacheProof} from './worldCacheIntegrity';
import type { RuleWorldDataset } from './sourceTypes';
import {
  contentRef, hydrateWorldContent, prepareWorldContent, putWorldContent, readWorldContent, reclaimWorldStorage,
  request, storageTransaction, worldWriteStores, type WorldHead,
} from '../../../offline/worldStorage';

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
export async function persistLegacyRuleWorldCache(scope:RuleCacheScope,dataset:RuleWorldDataset,signal?:AbortSignal):Promise<WorldCacheWriteResult>{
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

type CacheSource = Pick<RuleCacheScope, 'sourceId' | 'transportId' | 'readerSchemaVersion'>;
export type WorldCacheAttempt = { family: string; token: number };
const attemptKey = (worldId: string, source: CacheSource) => JSON.stringify([source.sourceId, source.transportId, worldId, source.readerSchemaVersion]);

export async function beginWorldCacheAttempt(worldId: string, source: CacheSource, signal?: AbortSignal): Promise<WorldCacheAttempt> {
  const key = attemptKey(worldId, source);
  return storageTransaction(['attempts'], 'readwrite', async tx => {
    const store = tx.objectStore('attempts');
    const token = (await request<number | undefined>(store.get(key)) ?? 0) + 1;
    store.put(token, key);
    return { family: key, token };
  }, signal);
}

function toScope(head: WorldHead): RuleCacheMeta {
  const data = head.ref.dataset;
  return {
    sourceId: data.sourceId!, transportId: data.transportId!, releaseId: data.releaseId!, worldId: data.worldId,
    readerSchemaVersion: data.readerSchemaVersion!, effectiveReaderProtocol: data.effectiveReaderProtocol,
    contentSha256: data.contentSha256, cachedAt: head.cachedAt, schemaVersion: SCHEMA_VERSION,
  };
}

async function savedHeads(worldId: string, source?: CacheSource, exact?: RuleCacheScope, familyKey?:string) {
  return storageTransaction(['heads', 'contents'], 'readonly', async tx => {
    const heads = await request<WorldHead[]>(tx.objectStore('heads').getAll());
    const head = heads.filter(row => {
      const meta = toScope(row);
      return meta.worldId === worldId && (!familyKey||row.family===familyKey) && (!exact || row.key === cacheKey(exact))
        && (!source || meta.sourceId === source.sourceId && meta.transportId === source.transportId && meta.readerSchemaVersion === source.readerSchemaVersion);
    }).sort((a,b) => b.cachedAt - a.cachedAt)[0];
    return head ? { head, text: await readWorldContent(tx, head.ref) } : undefined;
  });
}

async function saveWorld(scope: RuleCacheScope, dataset: RuleWorldDataset, options: { attempt?: WorldCacheAttempt; signal?: AbortSignal; legacyAt?: number }) {
  if(scope.worldId!==dataset.worldId||scope.sourceId!==dataset.sourceId||scope.transportId!==dataset.transportId||
     scope.releaseId!==dataset.releaseId||scope.readerSchemaVersion!==dataset.readerSchemaVersion||
     scope.effectiveReaderProtocol!==dataset.effectiveReaderProtocol||scope.contentSha256!==dataset.contentSha256){
    throw Error('世界缓存来源或发布身份不匹配。');
  }
  const group = family(scope), prepared = await prepareWorldContent(dataset);
  return storageTransaction(worldWriteStores, 'readwrite', async tx => {
    const heads = tx.objectStore('heads');
    if (options.attempt && (options.attempt.family !== attemptKey(scope.worldId, scope)
      || await request(tx.objectStore('attempts').get(options.attempt.family)) !== options.attempt.token)) {
      throw new DOMException('已有更新的世界缓存任务。', 'InvalidStateError');
    }
    const prior = await request<WorldHead | undefined>(heads.get(group));
    if (options.legacyAt !== undefined && prior && prior.cachedAt >= options.legacyAt) return { status: 'persisted', cachedAt: prior.cachedAt, reused: true } as const;
    await putWorldContent(tx, prepared);
    const key = cacheKey(scope);
    const reused = prior?.key === key && prior.ref.digest === prepared.digest;
    // World-version metadata can change while the immutable world body stays the same.
    const cachedAt = reused ? prior.cachedAt : Math.max(Date.now(), (prior?.cachedAt ?? 0) + 1);
    heads.put({ family: group, key, cachedAt, ref: contentRef(prepared) } satisfies WorldHead, group);
    await reclaimWorldStorage(tx, group);
    return { status: 'persisted', cachedAt, reused } as const;
  }, options.signal);
}

let migration: Promise<void> | undefined;
function migrateLegacyWorlds(): Promise<void> {
  if (!migration) {
    const job = (async () => {
      const entries = cacheEntries().sort((a,b) => b.scope.cachedAt - a.scope.cachedAt);
      for (const row of entries) {
        try {
          if (await verifyWorldCacheProof(row.dataset)) await saveWorld(row.scope, row.dataset, { legacyAt: row.scope.cachedAt });
          // Read after commit. An independently evicted or changed pair must not
          // lose its only copy.
          const saved = await savedHeads(row.scope.worldId, row.scope,undefined,family(row.scope));
          if (!saved || saved.head.cachedAt<row.scope.cachedAt) continue;
          await hydrateWorldContent(saved.head.ref, saved.text);
          if (localStorage.getItem(cacheKey(row.scope)) === row.raw && localStorage.getItem(metaKey(row.scope)) === row.metadata) {
            localStorage.removeItem(cacheKey(row.scope));
            localStorage.removeItem(metaKey(row.scope));
          }
        } catch { /* Leave the old pair available if storage refused the migration. */ }
      }
      const keys=Array.from({length:localStorage.length},(_,index)=>localStorage.key(index));
      for(const key of keys){
        if(!key)continue;
        const raw=localStorage.getItem(key);
        if(!raw)continue;
        if(key.startsWith(RULE_META_PREFIX)){
          const meta=parseMeta(raw);
          if(meta&&key===metaKey(meta)&&!localStorage.getItem(cacheKey(meta))&&localStorage.getItem(key)===raw)localStorage.removeItem(key);
          continue;
        }
        if(!key.startsWith(PREVIOUS_RULE_CACHE_PREFIX)&&!/^ria-cache-world-[A-Za-z0-9_-]+$/.test(key))continue;
        try{
          const prior=JSON.parse(raw) as RuleWorldDataset;
          if(!prior?.sourceId||!prior.transportId||!prior.readerSchemaVersion||!prior.worldId||!Array.isArray(prior.features))continue;
          const found=await savedHeads(prior.worldId,{sourceId:prior.sourceId,transportId:prior.transportId,readerSchemaVersion:prior.readerSchemaVersion});
          if(!found)continue;
          await hydrateWorldContent(found.head.ref,found.text);
          if(localStorage.getItem(key)===raw){
            localStorage.removeItem(key);
            if(key.startsWith(PREVIOUS_RULE_CACHE_PREFIX))localStorage.removeItem(PREVIOUS_RULE_META_PREFIX+key.slice(PREVIOUS_RULE_CACHE_PREFIX.length));
          }
        }catch{/* An unverified legacy entry remains available for inspection. */}
      }
    })();
    migration = job.catch(() => undefined).finally(() => { migration = undefined; });
  }
  return migration;
}

export async function persistRuleWorldCache(scope: RuleCacheScope, dataset: RuleWorldDataset, signal?: AbortSignal, attempt?: WorldCacheAttempt): Promise<WorldCacheWriteResult> {
  try {
    await migrateLegacyWorlds();
    const result=await saveWorld(scope, dataset, { signal, attempt });
    await migrateLegacyWorlds();
    return result;
  } catch (error) {
    signal?.throwIfAborted();
    const code = classifyWorldStorageError(error);
    return { status: 'memory-only', code, message: code === 'quota' ? '本地存储空间不足' : code === 'unavailable' ? '浏览器不允许使用本地存储' : '本地缓存写入失败' };
  }
}

export async function readStoredWorldRecovery(worldId: string, source?: CacheSource, exact?: RuleCacheScope): Promise<{ meta: RuleCacheMeta; dataset: RuleWorldDataset } | null> {
  await migrateLegacyWorlds();
  try {
    const result = await savedHeads(worldId, source, exact);
    if (result) return { meta: toScope(result.head), dataset: await hydrateWorldContent(result.head.ref, result.text) };
  } catch { /* A legacy pair may still be readable after a failed migration. */ }
  if (exact) {
    const dataset = readRuleWorldCache(exact), meta = readRuleWorldMeta(exact);
    if (meta && dataset && await verifyWorldCacheProof(dataset)) return { meta, dataset };
    return null;
  }
  const meta = readRuleWorldMeta(worldId, source);
  const dataset = meta ? readRuleWorldCache(meta) : null;
  return meta && dataset && await verifyWorldCacheProof(dataset) ? { meta, dataset } : null;
}

export async function clearStoredWorldsForSource(worldId: string, source: CacheSource): Promise<void> {
  await migrateLegacyWorlds();
  try {
    await storageTransaction(worldWriteStores, 'readwrite', async tx => {
      const heads = tx.objectStore('heads');
      for (const head of await request<WorldHead[]>(heads.getAll())) {
        if (attemptKey(head.ref.dataset.worldId, toScope(head)) === attemptKey(worldId, source)) heads.delete(head.family);
      }
      const attempts = tx.objectStore('attempts'), key = attemptKey(worldId, source);
      attempts.put((await request<number | undefined>(attempts.get(key)) ?? 0) + 1, key);
      await reclaimWorldStorage(tx);
    });
  } catch { /* Storage may be unavailable. Legacy cleanup is still scoped. */ }
  removeRuleWorldCachesForSource(worldId, source);
}

export async function storedWorldCacheSize(): Promise<number> {
  try {
    const bytes = await storageTransaction(['sizes'], 'readonly', async tx => {
      const rows = await request<Array<{ bytes: number }>>(tx.objectStore('sizes').getAll());
      return rows.reduce((sum, row) => sum + row.bytes, 0);
    });
    return bytes + calculateRuleCacheSize();
  } catch { return calculateRuleCacheSize(); }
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
