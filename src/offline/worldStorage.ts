import {webMessage} from '../i18n/web';
import type { RuleWorldDataset } from '../components/Rules/data/sourceTypes';

export const WORLD_STORAGE = 'cairnmap-world-storage-v1';
export const WORLD_STORAGE_VERSION = 1;
export const WORLD_CACHE_BYTES = 64 * 1024 * 1024;
const stores = ['contents', 'sizes', 'heads', 'snapshots', 'pointers', 'attempts'] as const;
type Store = typeof stores[number];

export type WorldContentRef = {
  digest: string;
  dataset: Omit<RuleWorldDataset, 'features' | 'cachePersistence' | 'localRecovery'>;
};
export type WorldContent = WorldContentRef & { text: string; bytes: number };
export type WorldHead = { family: string; key: string; cachedAt: number; ref: WorldContentRef };
export type StoredSnapshot = { id: string; buildId: string; scope?: string; worlds: Array<{ ref: WorldContentRef }> };

export function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    value.onsuccess = () => resolve(value.result);
    value.onerror = () => reject(value.error);
  });
}

export async function openWorldStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(WORLD_STORAGE, WORLD_STORAGE_VERSION);
    let finished = false;
    const timer = setTimeout(() => fail(new DOMException('缓存数据库读取超时。', 'InvalidStateError')), 3000);
    function fail(error: unknown) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(error);
    }
    opening.onupgradeneeded = () => {
      if (finished) { opening.transaction?.abort(); return; }
      for (const name of stores) opening.result.createObjectStore(name);
    };
    opening.onblocked = () => fail(new DOMException('缓存数据库正在升级。', 'InvalidStateError'));
    opening.onerror = () => fail(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      if (finished) { db.close(); return; }
      finished = true;
      clearTimeout(timer);
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

export async function storageTransaction<T>(names: readonly Store[], mode: IDBTransactionMode, run: (tx: IDBTransaction) => Promise<T>, signal?: AbortSignal): Promise<T> {
  signal?.throwIfAborted();
  const db = await openWorldStorage();
  try {
    signal?.throwIfAborted();
    const tx = db.transaction([...names], mode);
    const abort = () => { try { tx.abort(); } catch { /* Already settled. */ } };
    const complete = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? signal?.reason ?? new DOMException('缓存事务已中止。', 'AbortError'));
    });
    void complete.catch(() => undefined);
    signal?.addEventListener('abort', abort, { once: true });
    try {
      const value = await run(tx);
      await complete;
      return value;
    } catch (error) {
      abort();
      await complete.catch(() => undefined);
      throw error;
    } finally {
      signal?.removeEventListener('abort', abort);
    }
  } finally {
    db.close();
  }
}

async function hash(bytes: Uint8Array): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as BufferSource)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function prepareWorldContent(input: RuleWorldDataset): Promise<WorldContent> {
  const { features, cachePersistence: _cache, localRecovery: _recovery, ...dataset } = input;
  const text = JSON.stringify(features);
  const bytes = new TextEncoder().encode(text);
  const digest = await hash(bytes);
  if (!input.unpublished && (!input.cacheProof || input.cacheProof.schemaVersion !== 'cairnmap.world-cache-integrity.v1'
      || input.cacheProof.featureCount !== features.length || input.cacheProof.featuresSha256 !== digest)) {
    throw Error(webMessage('web.worldStorage.a2645afacb5b'));
  }
  return { digest, dataset, text, bytes: bytes.length };
}

export async function readWorldContent(tx: IDBTransaction, ref: WorldContentRef): Promise<string | undefined> {
  return request(tx.objectStore('contents').get(ref.digest));
}

export async function hydrateWorldContent(ref: WorldContentRef, text: string | undefined): Promise<RuleWorldDataset> {
  if (typeof text !== 'string' || await hash(new TextEncoder().encode(text)) !== ref.digest) throw Error(webMessage('web.worldStorage.3617c00b3a8c'));
  const features: RuleWorldDataset['features'] = JSON.parse(text);
  if (!Array.isArray(features) || !features.every(feature => feature && typeof feature === 'object' && !Array.isArray(feature))) throw Error(webMessage('web.worldStorage.85cb8bad960a'));
  const data = { ...ref.dataset, features };
  if (!data.unpublished && (!data.cacheProof || data.cacheProof.schemaVersion !== 'cairnmap.world-cache-integrity.v1'
      || data.cacheProof.featureCount !== features.length || data.cacheProof.featuresSha256 !== ref.digest)) throw Error(webMessage('web.worldStorage.916120fe37d0'));
  return data;
}

export const contentRef = ({ digest, dataset }: WorldContent): WorldContentRef => ({ digest, dataset });

export async function putWorldContent(tx: IDBTransaction, content: WorldContent): Promise<void> {
  const values = tx.objectStore('contents');
  if (await request(values.get(content.digest)) !== content.text) {
    await request(values.put(content.text, content.digest));
    if (await request(values.get(content.digest)) !== content.text) throw Error(webMessage('web.worldStorage.167f45502a1f'));
  }
  tx.objectStore('sizes').put({ digest: content.digest, bytes: content.bytes }, content.digest);
}

export const worldWriteStores = stores;

/** Build pointers pin their content. Remove unreferenced blobs without loading them. */
export async function reclaimWorldStorage(tx: IDBTransaction, protectedFamily?: string): Promise<void> {
  const heads = tx.objectStore('heads'), blobs = tx.objectStore('contents'), sizes = tx.objectStore('sizes');
  const [rows, byteRows, snapshots, pinnedSnapshots] = await Promise.all([
    request<WorldHead[]>(heads.getAll()),
    request<Array<{ digest: string; bytes: number }>>(sizes.getAll()),
    request<StoredSnapshot[]>(tx.objectStore('snapshots').getAll()),
    request<string[]>(tx.objectStore('pointers').getAll()),
  ]);
  const pins = new Set(pinnedSnapshots);
  const references = new Map<string, number>();
  const add = (digest: string) => references.set(digest, (references.get(digest) ?? 0) + 1);
  for (const snapshot of snapshots) {
    if (pins.has(snapshot.id)) for (const { ref } of snapshot.worlds) add(ref.digest);
    else tx.objectStore('snapshots').delete(snapshot.id);
  }
  for (const { ref } of rows) add(ref.digest);
  const byDigest = new Map(byteRows.map(row => [row.digest, row.bytes]));
  let total = byteRows.reduce((sum, row) => sum + row.bytes, 0);
  const remove = (key: string) => {
    total -= byDigest.get(key) ?? 0;
    byDigest.delete(key);
    blobs.delete(key);
    sizes.delete(key);
  };
  for (const { digest } of byteRows) if (!references.has(digest)) remove(digest);
  for (const row of rows.sort((left, right) => left.cachedAt - right.cachedAt)) {
    if (total <= WORLD_CACHE_BYTES) break;
    if (row.family === protectedFamily) continue;
    heads.delete(row.family);
    const count = (references.get(row.ref.digest) ?? 0) - 1;
    references.set(row.ref.digest, count);
    if (count === 0) remove(row.ref.digest);
  }
  if (total > WORLD_CACHE_BYTES) throw new DOMException('世界缓存容量不足。', 'QuotaExceededError');
}
