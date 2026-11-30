import { acceptableImageUrl, supportedIconId, ICON_LIBRARY } from '../../../configStudio/pointSymbol';
import { clearStoredSymbols, readStoredSymbol, rememberSymbolReferences, symbolDigest, symbolDiskInventory, symbolStorageGeneration, symbolDiskGeneration, invalidateSymbolStorageGeneration, writeStoredSymbol, type StoredSymbol } from './symbolAssetStore';
import { createSymbolObjectUrl, releaseSymbolObjectUrl } from './symbolObjectUrls';

export type SymbolAsset<T = string> = { phase: 'pending' | 'success' | 'failure'; value?: T; reason?: string; persisted?: boolean; cacheReason?: string };
export const SYMBOL_ASSET_BUDGET = { cached: 1024, pending: 128, concurrent: 8, background: 2, deadlineMs: 12000 } as const;
type Library = { library: 'pinhead'; version: string; manifestSha256: string };
type Descriptor = { key: string; kind: 'icon' | 'image'; url: string; version: string };
type Entry = SymbolAsset & { descriptor: Descriptor; usedAt: number; attempts: number; retryAt: number; flight?: boolean; revalidateAfterFlight?: boolean; configuration?: string; verifiedOnline?: boolean; ownedUrl?: string; sha256?: string; token: number };
type Scope = { world: string; preview: boolean; configuration: string; complete: boolean; descriptors: Map<string, Descriptor>; problems: string[] };
const assets = new Map<string, Entry>(), listeners = new Set<() => void>(), statusListeners = new Set<() => void>(), scopes = new Map<string, Scope>();
const foreground = new Map<string, Descriptor>(), background = new Map<string, Descriptor>();
let epoch = 0, scheduled = false, visualPending = false, running = 0, backgroundRunning = 0, token = 0, retryTimer: ReturnType<typeof setTimeout> | undefined;
let diskBytes = 0, diskError = '', inventory = new Map<string, StoredSymbol>(), paused = false;
let offlineProbeUntil = 0;
const snapshots = new Map<string, SymbolCacheStatus>();
const channel = typeof window !== 'undefined' && window === globalThis && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('cairnmap-map-symbol-assets-v1') : undefined;
export const symbolAssetEpoch = () => epoch;
export const subscribeSymbolAssets = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const subscribeSymbolCacheStatus = (listener: () => void) => { statusListeners.add(listener); return () => { statusListeners.delete(listener); }; };
function publish(visual = false) {
  visualPending ||= visual;
  if (scheduled) return; scheduled = true;
  const dispatch = () => {
    scheduled = false; const changed = visualPending; visualPending = false; snapshots.clear();
    for (const listener of statusListeners) listener();
    if (changed) { epoch++; for (const listener of listeners) listener(); }
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(dispatch); else queueMicrotask(dispatch);
}
function iconDescriptor(id: string, library: Library = ICON_LIBRARY): Descriptor {
  const version = `${library.library}:${library.version}:${library.manifestSha256}`;
  return { key: `${version}:${id}`, kind: 'icon', version, url: `/icons/pinhead/v${library.version.replace(/^v/, '')}/${id}.svg` };
}
function imageDescriptor(url: string): Descriptor {
  const normalized = new URL(url, location.href).href;
  return { key: 'image:' + normalized, kind: 'image', url: normalized, version: 'url-content-v1' };
}
function drop(entry: Entry) { if (entry.ownedUrl) releaseSymbolObjectUrl(entry.ownedUrl); assets.delete(entry.descriptor.key); }
function reserve(descriptor: Descriptor): Entry | undefined {
  if (assets.size >= SYMBOL_ASSET_BUDGET.cached) {
    const oldest = [...assets.values()].filter(entry => !entry.flight && entry.phase !== 'pending').sort((a, b) => a.usedAt - b.usedAt)[0];
    if (!oldest) return; drop(oldest);
  }
  const entry: Entry = { descriptor, phase: 'pending', usedAt: Date.now(), attempts: 0, retryAt: 0, token: ++token, configuration: [...scopes.values()].find(scope => scope.descriptors.has(descriptor.key))?.configuration };
  assets.set(descriptor.key, entry); return entry;
}
function queue(descriptor: Descriptor, priority: 'display' | 'background', force = false) {
  const entry = assets.get(descriptor.key);
  if (entry?.flight) { if (force) entry.revalidateAfterFlight = true; return; }
  if (entry?.phase === 'success' && (!force || entry.verifiedOnline) || entry?.phase === 'failure' && !force && entry.retryAt > Date.now()) return;
  if (priority === 'background' && paused) return;
  if (priority === 'display') { background.delete(descriptor.key); foreground.set(descriptor.key, descriptor); }
  else if (!foreground.has(descriptor.key)) background.set(descriptor.key, descriptor);
  pump();
}
function pump() {
  while (running < SYMBOL_ASSET_BUDGET.concurrent) {
    const high = foreground.entries().next().value as [string, Descriptor] | undefined;
    const low = backgroundRunning < SYMBOL_ASSET_BUDGET.background && !paused ? background.entries().next().value as [string, Descriptor] | undefined : undefined;
    const next = high ?? low; if (!next) break;
    (high ? foreground : background).delete(next[0]);
    let entry = assets.get(next[0]); if (!entry) entry = reserve(next[1]);
    if (!entry) { (high ? foreground : background).set(next[0], next[1]); break; }
    if (entry.flight) continue;
    entry.flight = true; running++; if (!high) backgroundRunning++;
    const current = entry;
    void load(current).finally(() => {
      current.flight = false; running--; if (!high) backgroundRunning--;
      if (current.revalidateAfterFlight) { current.revalidateAfterFlight = false; current.verifiedOnline = false; queue(current.descriptor, 'background', true); }
      pump(); scheduleRetry();
    });
  }
}
function setSuccess(entry: Entry, value: string, ownedUrl?: string) {
  if (assets.get(entry.descriptor.key) !== entry) { if (ownedUrl) releaseSymbolObjectUrl(ownedUrl); return; }
  const previous = entry.ownedUrl;
  Object.assign(entry, { phase: 'success', value, reason: undefined, ownedUrl, retryAt: 0 });
  if (previous && previous !== ownedUrl) releaseSymbolObjectUrl(previous);
  publish(true);
}
async function decodeImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image(); let finished = false;
    const finish = (error?: Error) => { if (finished) return; finished = true; clearTimeout(timer); image.onload = image.onerror = null; if (error) { image.removeAttribute('src'); reject(error); } else resolve(); };
    const timer = setTimeout(() => finish(Error('图片解码超时')), 5000);
    image.onerror = () => finish(Error('图片加载或解码失败'));
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) { finish(Error('图片没有有效像素')); return; }
      if (image.decode) void image.decode().then(() => finish(), () => finish(Error('图片解码失败'))); else finish();
    };
    image.src = url;
  });
}
async function displayContent(entry: Entry, record: StoredSymbol | Omit<StoredSymbol, 'id'>) {
  if (entry.descriptor.kind === 'icon') {
    const svg = await record.blob.text();
    const match = /^<svg[^>]+viewBox="0 0 15 15"[^>]*>\s*<path d="([Mm0-9., A-Za-z+\-]+)"\s*\/>\s*<\/svg>\s*$/.exec(svg);
    if (!match) throw Error('图标内容不符合固定资源格式');
    setSuccess(entry, match[1]);
  } else {
    if (!record.mime.startsWith('image/')) throw Error('资源不是图片');
    const ownedUrl = createSymbolObjectUrl(record.blob, entry.descriptor.url);
    try { await decodeImage(ownedUrl); } catch (error) { releaseSymbolObjectUrl(ownedUrl); throw error; }
    const fragment = new URL(entry.descriptor.url).hash;
    setSuccess(entry, ownedUrl + fragment, ownedUrl);
  }
  entry.sha256 = record.sha256;
}
async function load(entry: Entry) {
  const descriptor = entry.descriptor, storageEpoch = symbolStorageGeneration();
  let diskEpoch = -1;
  let prior: StoredSymbol | undefined;
  try {
    diskEpoch = await symbolDiskGeneration();
    prior = await readStoredSymbol(descriptor.key);
    if (storageEpoch !== symbolStorageGeneration() || assets.get(descriptor.key) !== entry) return;
    if (prior) {
      if (prior.key !== descriptor.key || prior.id !== descriptor.key + '|' + prior.sha256 || prior.version !== descriptor.version || prior.bytes !== prior.blob.size || await symbolDigest(await prior.blob.arrayBuffer()) !== prior.sha256) throw Error('缓存内容校验失败');
      if (entry.phase !== 'success') await displayContent(entry, prior);
      entry.persisted = true; inventory.set(descriptor.key, prior); publish();
      if (descriptor.kind === 'icon') { scheduleInventory(); return; }
    }
  } catch (error) {
    inventory.delete(descriptor.key); prior = undefined;
    if (!(error instanceof Error && error.message.includes('内容校验'))) diskError = String(error);
  }
  if (!navigator.onLine && navigator.onLine !== undefined && Date.now() > offlineProbeUntil) {
    if (entry.phase === 'success') return;
    fail(entry, '当前离线，且没有可用的地图符号缓存'); return;
  }
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), SYMBOL_ASSET_BUDGET.deadlineMs);
  try {
    const headers: Record<string, string> = {};
    if (prior && new URL(descriptor.url, location.href).origin === location.origin) {
      if (prior.etag) headers['If-None-Match'] = prior.etag;
      else if (prior.lastModified) headers['If-Modified-Since'] = prior.lastModified;
    }
    const requestedAt = Date.now();
    const response = await fetch(descriptor.url, { signal: controller.signal, cache: 'no-cache', headers, credentials: 'same-origin' });
    let record: Omit<StoredSymbol, 'id'>;
    if (response.status === 304 && prior) record = { ...prior, checkedAt: requestedAt, usedAt: Date.now() };
    else {
      if (!response.ok || response.type === 'opaque') throw Error('资源读取失败：' + response.status);
      const blob = await response.blob(), mime = blob.type.split(';')[0].toLowerCase();
      if (!blob.size || descriptor.kind === 'image' && !mime.startsWith('image/')) throw Error('资源为空或不是有效图片');
      const sha256 = await symbolDigest(await blob.arrayBuffer());
      record = { ...descriptor, blob, sha256, mime, bytes: blob.size, checkedAt: requestedAt, usedAt: Date.now(), etag: response.headers.get('etag') ?? undefined, lastModified: response.headers.get('last-modified') ?? undefined };
    }
    if (assets.get(descriptor.key) !== entry || storageEpoch !== symbolStorageGeneration()) return;
    if (entry.phase !== 'success' || entry.sha256 !== record.sha256) await displayContent(entry, record);
    entry.verifiedOnline = true; entry.attempts = 0;
    try {
      await writeStoredSymbol(record, storageEpoch, diskEpoch);
      if (storageEpoch !== symbolStorageGeneration()) return;
      entry.persisted = true; entry.cacheReason = undefined; diskError = ''; inventory.set(descriptor.key, { ...record, id: descriptor.key + '|' + record.sha256 });
      channel?.postMessage('updated');
    } catch (error) { entry.persisted = Boolean(prior && prior.sha256 === record.sha256); entry.cacheReason = String(error); if (!String(error).includes('8 MiB') && !String(error).includes('容量')) diskError = String(error); }
    publish(); scheduleInventory();
  } catch (error) {
    if (assets.get(descriptor.key) !== entry || storageEpoch !== symbolStorageGeneration()) return;
    if (entry.phase === 'success') { entry.cacheReason = '本次网络校验失败，使用最近成功缓存'; entry.retryAt = Date.now() + 30000; return; }
    if (descriptor.kind === 'image' && new URL(descriptor.url).origin !== location.origin) {
      try {
        await decodeImage(descriptor.url);
        setSuccess(entry, descriptor.url); entry.persisted = false;
        entry.cacheReason = '可在线显示，但本次无法跨域读取并缓存'; publish(); return;
      } catch { /* The authored fallback handles unavailable image sources. */ }
    }
    fail(entry, String(error));
  } finally { clearTimeout(timer); }
}
function fail(entry: Entry, reason: string) {
  entry.phase = 'failure'; entry.reason = reason; entry.persisted = false;
  entry.attempts++; entry.retryAt = Date.now() + [1000, 5000, 30000][Math.min(2, entry.attempts - 1)]; publish(true);
}
function wantedKeys() { return new Set([...scopes.values()].flatMap(scope => [...scope.descriptors.keys()])); }
function scheduleRetry() {
  if (retryTimer) clearTimeout(retryTimer);
  if (navigator.onLine === false || paused) return;
  const wanted = wantedKeys();
  const retries = [...assets.values()].filter(entry => wanted.has(entry.descriptor.key) && entry.phase === 'failure' && entry.attempts <= 3);
  if (!retries.length) return;
  retryTimer = setTimeout(() => { for (const entry of retries) if (entry.retryAt <= Date.now()) queue(entry.descriptor, 'background', true); }, Math.max(0, Math.min(...retries.map(entry => entry.retryAt)) - Date.now()));
}
let inventoryTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleInventory() { if (!inventoryTimer) inventoryTimer = setTimeout(() => { inventoryTimer = undefined; void refreshSymbolInventory(); }, 150); }
export async function refreshSymbolInventory() {
  try { const disk = await symbolDiskInventory(); diskBytes = disk.bytes; inventory = disk.heads; diskError = ''; }
  catch (error) { diskError = String(error); }
  publish();
}
function read(descriptor: Descriptor): SymbolAsset {
  let hit = assets.get(descriptor.key);
  if (hit) {
    hit.usedAt = Date.now();
    if (hit.phase === 'pending' && background.has(descriptor.key)) queue(descriptor, 'display');
    else if (hit.phase === 'failure' && hit.retryAt <= Date.now() && hit.attempts <= 3) queue(descriptor, 'display');
    return hit;
  }
  if (foreground.size >= SYMBOL_ASSET_BUDGET.pending) return { phase: 'failure', reason: '资源队列繁忙，稍后重试' };
  hit = reserve(descriptor); if (!hit) return { phase: 'failure', reason: '资源加载预算已满，稍后重试' };
  queue(descriptor, 'display'); return hit;
}
export function pinheadPath(id: string, library: Library = ICON_LIBRARY): SymbolAsset {
  if (!supportedIconId(id)) return { phase: 'failure', reason: '图标 ID 不在固定图库中' };
  if (typeof window === 'undefined') return { phase: 'failure', reason: '图标资源仅在浏览器加载' };
  return read(iconDescriptor(id, library));
}
export function externalImageAsset(url: string): SymbolAsset {
  if (!acceptableImageUrl(url)) return { phase: 'failure', reason: '图片来源为空或地址不合法' };
  if (typeof Image === 'undefined') return { phase: 'failure', reason: '图片仅在浏览器加载' };
  return read(imageDescriptor(url));
}
export function registerSymbolScope(id: string, value: { world: string; preview: boolean; configuration: string; complete?: boolean; resources: Array<{kind:'icon';id:string}|{kind:'image';url:string}>; problems: string[]; library?: Library }) {
  const descriptors = new Map<string, Descriptor>(), problems = [...value.problems];
  for (const resource of value.resources) {
    if (resource.kind === 'icon' && !supportedIconId(resource.id)) { problems.push('无效图标：' + resource.id); continue; }
    if (resource.kind === 'image' && !acceptableImageUrl(resource.url)) { problems.push('无效图片地址'); continue; }
    const descriptor = resource.kind === 'icon' ? iconDescriptor(resource.id, value.library) : imageDescriptor(resource.url); descriptors.set(descriptor.key, descriptor);
  }
  const scope: Scope = { ...value, complete: value.complete ?? true, problems, descriptors }; scopes.set(id, scope); paused = false; publish();
  void rememberSymbolReferences({ scope: (value.preview ? 'preview:' : 'formal:') + id, configuration: value.configuration, keys: [...descriptors.keys()], updatedAt: Date.now(), preview: value.preview })
    .catch(error => { diskError = String(error); publish(); }).finally(() => {
      if (scopes.get(id) !== scope) return;
      for (const descriptor of descriptors.values()) {
        const entry = assets.get(descriptor.key), changed = descriptor.kind === 'image' && Boolean(entry?.configuration && entry.configuration !== value.configuration);
        if (entry) { entry.configuration = value.configuration; if (changed) entry.verifiedOnline = false; }
        queue(descriptor, 'background', changed || entry?.persisted === false);
      }
      void refreshSymbolInventory();
    });
  return () => { if (scopes.get(id) === scope) { scopes.delete(id); publish(); } };
}
export async function repairSymbolResources() {
  paused = false; offlineProbeUntil = Date.now() + SYMBOL_ASSET_BUDGET.deadlineMs; await refreshSymbolInventory();
  await Promise.all([...scopes].map(async ([id, scope]) => {
    try { await rememberSymbolReferences({ scope: (scope.preview ? 'preview:' : 'formal:') + id, configuration: scope.configuration, keys: [...scope.descriptors.keys()], updatedAt: Date.now(), preview: scope.preview }); }
    catch (error) { diskError = String(error); }
  }));
  for (const scope of scopes.values()) for (const descriptor of scope.descriptors.values()) {
    const entry = assets.get(descriptor.key); if (entry) { entry.attempts = 0; entry.retryAt = 0; entry.verifiedOnline = false; }
    queue(descriptor, 'background', true);
  }
}
export async function clearSymbolResources() {
  pauseAfterClear();
  await clearStoredSymbols(); channel?.postMessage('cleared');
  publish();
}
function pauseAfterClear() {
  paused = true; background.clear(); foreground.clear(); if (retryTimer) clearTimeout(retryTimer);
  inventory.clear(); diskBytes = 0;
  for (const entry of assets.values()) {
    entry.persisted = false; entry.verifiedOnline = false; entry.cacheReason = '已清除持久缓存，仅本次内存可用';
    if (entry.phase === 'pending') { entry.phase = 'failure'; entry.reason = '缓存已清除，等待补齐'; entry.retryAt = Infinity; publish(true); }
  }
}
if (channel) channel.onmessage = event => {
  if (event.data === 'cleared') { invalidateSymbolStorageGeneration(); pauseAfterClear(); publish(); }
  else if (event.data === 'updated') scheduleInventory();
};
export type SymbolCacheStatus = { required: number; cached: number; pending: number; failed: number; uncacheable: number; bytes: number; error: string; ready: boolean; awaitingWorld: boolean; details: string[]; paused: boolean };
export function symbolCacheStatus(world = ''): SymbolCacheStatus {
  const cached = snapshots.get(world); if (cached) return cached;
  const all = [...scopes.values()], formal = all.filter(scope => !scope.preview);
  const selected = (formal.length ? formal : all).filter(scope => !world || scope.world === world);
  const descriptors = new Map(selected.flatMap(scope => [...scope.descriptors])), problems = [...new Set(selected.flatMap(scope => scope.problems))];
  let count = 0, pending = 0, failed = problems.length, uncacheable = 0;
  const details = [...problems];
  for (const [key, descriptor] of descriptors) {
    const entry = assets.get(key);
    if (inventory.has(key) && entry?.persisted !== false) count++;
    else if (entry?.phase === 'success') { uncacheable++; details.push(descriptor.url + '：' + (entry.cacheReason ?? '仅本次内存可用')); }
    else if (entry?.phase === 'failure') { failed++; details.push(descriptor.url + '：' + entry.reason); }
    else pending++;
  }
  const awaitingWorld = selected.some(scope => !scope.complete);
  const result = { required: descriptors.size + problems.length, cached: count, pending, failed, uncacheable, bytes: diskBytes, error: diskError, awaitingWorld, ready: !awaitingWorld && descriptors.size + problems.length > 0 && count === descriptors.size && !problems.length && !diskError, details, paused };
  snapshots.set(world, result); return result;
}
if (typeof window !== 'undefined' && window === globalThis) {
  window.addEventListener('online', () => { void repairSymbolResources(); });
  window.addEventListener('offline', () => { if (retryTimer) clearTimeout(retryTimer); });
}
