/** Map paint resources only. This database never contains world records or cards. */
export const SYMBOL_DATABASE = 'cairnmap-map-symbol-assets-v1';
export const SYMBOL_DISK_BUDGET = 128 * 1024 * 1024;
export const SYMBOL_FILE_BUDGET = 8 * 1024 * 1024;
export type StoredSymbol = {
  id: string; key: string; kind: 'icon' | 'image'; url: string; version: string;
  blob: Blob; sha256: string; mime: string; bytes: number;
  checkedAt: number; usedAt: number; etag?: string; lastModified?: string;
};
export type SymbolReferences = { scope: string; configuration: string; keys: string[]; ids?: string[]; updatedAt: number; preview: boolean };
type Head = { key: string; id: string };
let writes: Promise<unknown> = Promise.resolve(), generation = 0;
export const symbolStorageGeneration = () => generation;
export const invalidateSymbolStorageGeneration = () => { generation++; };
export async function symbolDigest(bytes: ArrayBuffer): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2, '0')).join('');
}
function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => { value.onsuccess = () => resolve(value.result); value.onerror = () => reject(value.error); });
}
async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => fail(Error('地图符号缓存读取超时')), 1500);
    const fail = (error: unknown) => { if (!done) { done = true; clearTimeout(timer); reject(error); } };
    let open: IDBOpenDBRequest;
    try { open = indexedDB.open(SYMBOL_DATABASE, 1); } catch (error) { fail(error); return; }
    open.onblocked = () => fail(Error('地图符号缓存被其他页面占用'));
    open.onerror = () => fail(open.error ?? Error('本地存储不可用'));
    open.onupgradeneeded = () => {
      const db = open.result;
      db.createObjectStore('assets', { keyPath: 'id' });
      db.createObjectStore('heads', { keyPath: 'key' });
      db.createObjectStore('references', { keyPath: 'scope' });
      db.createObjectStore('control').put(0, 'generation');
    };
    open.onsuccess = () => {
      const db = open.result;
      if (done) { db.close(); return; }
      done = true; clearTimeout(timer); db.onversionchange = () => db.close(); resolve(db);
    };
  });
}
async function transaction<T>(stores: string[], mode: IDBTransactionMode, run: (tx: IDBTransaction) => Promise<T>): Promise<T> {
  const db = await database();
  try {
    const tx = db.transaction(stores, mode);
    const complete = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve(); tx.onabort = tx.onerror = () => reject(tx.error ?? Error('地图符号缓存事务失败'));
    });
    // Observe transaction errors even when a request fails before we await completion.
    void complete.catch(() => undefined);
    const timer = setTimeout(() => { try { tx.abort(); } catch { /* already committed */ } }, 1500);
    try { const result = await run(tx); await complete; return result; }
    catch (error) { try { tx.abort(); } catch { /* already completed */ } throw error; }
    finally { clearTimeout(timer); }
  } finally { db.close(); }
}
function serial<T>(run: () => Promise<T>): Promise<T> {
  const next = writes.then(run, run); writes = next.catch(() => undefined); return next;
}
export async function readStoredSymbol(key: string): Promise<StoredSymbol | undefined> {
  return transaction(['heads', 'assets'], 'readonly', async tx => {
    const head = await request(tx.objectStore('heads').get(key)) as Head | undefined;
    return head ? await request(tx.objectStore('assets').get(head.id)) : undefined;
  });
}
export async function readStoredSymbolVersion(key:string,sha256:string):Promise<StoredSymbol|undefined>{
  if(!/^[a-f0-9]{64}$/.test(sha256))throw Error('符号缓存版本无效');
  return transaction(['assets'],'readonly',async tx=>request(tx.objectStore('assets').get(key+'|'+sha256)));
}
export async function rememberSymbolReferences(value: SymbolReferences): Promise<void> {
  const epoch = generation;
  return serial(() => transaction(['references'], 'readwrite', async tx => {
    if (epoch !== generation) return;
    const store = tx.objectStore('references');
    const previous = await request(store.get(value.scope)) as SymbolReferences | undefined;
    if (!value.preview && previous && previous.configuration !== value.configuration) store.put({ ...previous, scope: value.scope + ':previous' });
    store.put(value);
  }));
}
export async function symbolDiskGeneration(): Promise<number> {
  return transaction(['control'], 'readonly', async tx => Number(await request(tx.objectStore('control').get('generation')) ?? 0));
}
export async function writeStoredSymbol(value: Omit<StoredSymbol, 'id'>, epoch: number, diskEpoch: number): Promise<void> {
  if (value.bytes > SYMBOL_FILE_BUDGET) throw Error('单个图片超过 8 MiB，仅本次在线可用');
  let budget = SYMBOL_DISK_BUDGET;
  try {
    const estimate = await navigator.storage?.estimate();
    if (estimate?.quota !== undefined && estimate.usage !== undefined) budget = Math.min(budget, Math.max(0, estimate.quota - estimate.usage));
  } catch { /* Actual write remains the authority for available quota. */ }
  return serial(() => transaction(['assets', 'heads', 'references', 'control'], 'readwrite', async tx => {
    if (epoch !== generation) throw Error('缓存清理后已取消旧写入');
    if (Number(await request(tx.objectStore('control').get('generation')) ?? 0) !== diskEpoch) throw Error('另一页面已清理缓存，旧写入已取消');
    const assets = tx.objectStore('assets'), heads = tx.objectStore('heads');
    const [entries, pointers, references] = await Promise.all([
      request(assets.getAll()) as Promise<StoredSymbol[]>, request(heads.getAll()) as Promise<Head[]>,
      request(tx.objectStore('references').getAll()) as Promise<SymbolReferences[]>,
    ]);
    const id = value.key + '|' + value.sha256;
    const current = entries.find(entry => entry.id === pointers.find(head => head.key === value.key)?.id);
    if (current && current.checkedAt > value.checkedAt) throw Error('资源响应已过期，保留较新缓存');
    const old = entries.find(entry => entry.id === id);
    let total = entries.reduce((n, entry) => n + entry.bytes, 0) - (old?.bytes ?? 0) + value.bytes;
    // Existing bytes already occupy quota; only the increase requires free space.
    const effectiveBudget = Math.min(SYMBOL_DISK_BUDGET, budget + entries.reduce((n, entry) => n + entry.bytes, 0));
    const protectedKeys = new Set(references.filter(ref => !ref.preview || Date.now() - ref.updatedAt < 86400000).flatMap(ref => ref.keys));
    // A verified replacement can retire its own old head in this same atomic
    // transaction; other active resources remain protected even at full quota.
    const liveHeads = new Set(pointers.filter(head => head.key !== value.key && protectedKeys.has(head.key)).map(head => head.id));
    const pinnedIds=new Set(references.flatMap(ref=>ref.ids??[]));
    const victims = entries.filter(entry => entry.id !== id && !liveHeads.has(entry.id) && !pinnedIds.has(entry.id)).sort((a, b) => a.usedAt - b.usedAt);
    const removed = new Set<string>();
    for (const victim of victims) {
      if (total <= effectiveBudget) break;
      total -= victim.bytes; removed.add(victim.id);
    }
    if (total > effectiveBudget) throw Error('地图符号缓存容量不足，部分资源未缓存');
    for (const victim of removed) assets.delete(victim);
    for (const head of pointers) if (removed.has(head.id)) heads.delete(head.key);
    assets.put({ ...value, id }); heads.put({ key: value.key, id });
  }));
}
export async function symbolDiskInventory(): Promise<{ bytes: number; heads: Map<string, StoredSymbol> }> {
  return transaction(['assets', 'heads'], 'readonly', async tx => {
    const [entries, pointers] = await Promise.all([request(tx.objectStore('assets').getAll()) as Promise<StoredSymbol[]>, request(tx.objectStore('heads').getAll()) as Promise<Head[]>]);
    const byId = new Map(entries.map(entry => [entry.id, entry]));
    return { bytes: entries.reduce((n, entry) => n + entry.bytes, 0), heads: new Map(pointers.flatMap(head => byId.has(head.id) ? [[head.key, byId.get(head.id)!] as const] : [])) };
  });
}
export async function clearStoredSymbols(): Promise<void> {
  generation++;
  return serial(() => transaction(['assets', 'heads', 'references', 'control'], 'readwrite', async tx => {
    const control = tx.objectStore('control'), epoch = Number(await request(control.get('generation')) ?? 0);
    for (const name of ['assets', 'heads', 'references']) tx.objectStore(name).clear();
    control.put(epoch + 1, 'generation');
  }));
}
