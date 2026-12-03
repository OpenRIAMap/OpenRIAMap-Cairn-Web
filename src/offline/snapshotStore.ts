import type {RuleDataSourceSnapshot} from '../components/Rules/data/formalDataSourceRuntime';
import type { FormalCacheRecord } from '../configRuntime/formalCache';
import type { RuleWorldDataset } from '../components/Rules/data/sourceTypes';
import {verifyUnpublishedWorld} from '../components/Rules/data/unpublishedWorld';
export type SnapshotWorld={worldId:string;sha256:string;dataset:RuleWorldDataset;source:RuleDataSourceSnapshot};
export type SnapshotSymbol={key:string;sha256:string};
export type OfflineSnapshot={schemaVersion:'cairnmap.offline-snapshot.v1';id:string;buildId:string;createdAt:number;scope?:'full'|'world-recovery';
  configuration:FormalCacheRecord;worlds:SnapshotWorld[];symbols:SnapshotSymbol[];enabledWorlds:string[];unpublishedWorlds?:string[]};
const databaseName='cairnmap-offline-snapshots-v1';
const hash=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as BufferSource)),b=>b.toString(16).padStart(2,'0')).join('');
const textHash=(text:string)=>hash(new TextEncoder().encode(text));
async function open():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(databaseName,1);let settled=false;
    const timer=setTimeout(()=>{settled=true;reject(Error('离线快照存储读取超时。'));},3000);
    request.onupgradeneeded=()=>{request.result.createObjectStore('snapshots',{keyPath:'id'});request.result.createObjectStore('pointers');};
    request.onsuccess=()=>{clearTimeout(timer);if(settled){request.result.close();return;}settled=true;request.result.onversionchange=()=>request.result.close();resolve(request.result);};
    request.onerror=()=>{clearTimeout(timer);settled=true;reject(request.error);};
    request.onblocked=()=>{clearTimeout(timer);settled=true;reject(Error('离线快照存储被其他页面占用。'));};
  });
}
const identity=(snapshot:Omit<OfflineSnapshot,'id'>)=>({buildId:snapshot.buildId,scope:snapshot.scope??'full',configuration:snapshot.configuration.identity,
  worlds:snapshot.worlds.map(({worldId,sha256})=>({worldId,sha256})).sort((a,b)=>a.worldId.localeCompare(b.worldId)),
  symbols:[...snapshot.symbols].sort((a,b)=>a.key.localeCompare(b.key)),enabledWorlds:[...snapshot.enabledWorlds].sort(),...(snapshot.unpublishedWorlds?.length?{unpublishedWorlds:[...snapshot.unpublishedWorlds].sort()}:{})});
export async function createOfflineSnapshot(input:{buildId:string;scope?:'full'|'world-recovery';configuration:FormalCacheRecord;worlds:RuleWorldDataset[];sources:Record<string,RuleDataSourceSnapshot>;symbols:SnapshotSymbol[];enabledWorlds:string[];unpublishedWorlds?:string[]}):Promise<OfflineSnapshot>{
  if(!input.buildId||!input.enabledWorlds.length||new Set(input.worlds.map(row=>row.worldId)).size!==input.worlds.length
    ||input.enabledWorlds.some(id=>!input.worlds.some(row=>row.worldId===id))||input.worlds.length!==input.enabledWorlds.length
    ||((input.scope??'full')==='full'&&!input.symbols.length)||new Set(input.symbols.map(row=>row.key)).size!==input.symbols.length
    ||input.symbols.some(row=>!row.key||!/^[a-f0-9]{64}$/.test(row.sha256)))throw Error('离线快照范围不完整。');
  if(await hash(input.configuration.bytes)!==input.configuration.identity.configSha256)throw Error('离线配置内容校验失败。');
  const worlds:SnapshotWorld[]=[];
  for(const inputDataset of input.worlds){
    const {cachePersistence:_runtimeStatus,...dataset}=inputDataset;
    if((!dataset.releaseId&&!dataset.unpublished)||!dataset.sourceId||!dataset.transportId||!Array.isArray(dataset.features))throw Error('离线世界来源或内容不完整：'+dataset.worldId);
    const source=input.sources[dataset.worldId];
    if(!source||source.sourceId!==dataset.sourceId||source.transportId!==dataset.transportId||source.readerSchemaVersion!==dataset.readerSchemaVersion)throw Error('离线世界来源身份不一致：'+dataset.worldId);
    if(dataset.unpublished&&!await verifyUnpublishedWorld(dataset,source))throw Error('未发布世界的来源缺席证明无效：'+dataset.worldId);
    worlds.push({worldId:dataset.worldId,sha256:await textHash(JSON.stringify({dataset,source})),dataset:structuredClone(dataset),source:structuredClone(source)});
  }
  const value={schemaVersion:'cairnmap.offline-snapshot.v1' as const,scope:input.scope??'full',buildId:input.buildId,configuration:structuredClone(input.configuration),
    worlds,symbols:structuredClone(input.symbols),enabledWorlds:[...input.enabledWorlds],...(input.unpublishedWorlds?.length?{unpublishedWorlds:[...input.unpublishedWorlds]}:{}),createdAt:Date.now()};
  return {...value,id:await textHash(JSON.stringify(identity(value)))};
}
/** Call only after application-shell and symbol-byte verification has completed.
 * One transaction publishes the complete record and its current pointer. */
export async function commitOfflineSnapshot(snapshot:OfflineSnapshot):Promise<void>{
  await verifyOfflineSnapshot(snapshot,snapshot.buildId);
  const db=await open();
  try{await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(['snapshots','pointers'],'readwrite');tx.objectStore('snapshots').put(snapshot);tx.objectStore('pointers').put(snapshot.id,'build:'+snapshot.buildId);
    tx.objectStore('pointers').put(snapshot.id,'latest');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error??Error('离线快照写入失败。'));
  });}finally{db.close();}
}
export async function readOfflineSnapshot(buildId:string):Promise<OfflineSnapshot|undefined>{
  const db=await open();let value:OfflineSnapshot|undefined;
  try{value=await new Promise<OfflineSnapshot|undefined>((resolve,reject)=>{
    const tx=db.transaction(['snapshots','pointers'],'readonly'),pointer=tx.objectStore('pointers').get('build:'+buildId);
    pointer.onerror=()=>reject(pointer.error);pointer.onsuccess=()=>{if(!pointer.result){resolve(undefined);return;}
      const row=tx.objectStore('snapshots').get(pointer.result);row.onsuccess=()=>resolve(row.result);row.onerror=()=>reject(row.error);};
  });}finally{db.close();}
  if(value)await verifyOfflineSnapshot(value,buildId);return value;
}
export async function verifyOfflineSnapshot(snapshot:OfflineSnapshot,buildId:string):Promise<void>{
  if(snapshot.schemaVersion!=='cairnmap.offline-snapshot.v1'||snapshot.buildId!==buildId||!snapshot.worlds.length||((snapshot.scope??'full')==='full'&&!snapshot.symbols.length)
    ||new Set(snapshot.symbols.map(row=>row.key)).size!==snapshot.symbols.length||snapshot.symbols.some(row=>!row.key||!/^[a-f0-9]{64}$/.test(row.sha256))
    ||snapshot.enabledWorlds.length!==snapshot.worlds.length||new Set(snapshot.worlds.map(row=>row.worldId)).size!==snapshot.worlds.length
    ||snapshot.enabledWorlds.some(id=>!snapshot.worlds.some(row=>row.worldId===id)))throw Error('本地快照不完整或与当前应用版本不兼容，请联网完成缓存。');
  if(await hash(snapshot.configuration.bytes)!==snapshot.configuration.identity.configSha256
    ||await textHash(JSON.stringify(identity(snapshot)))!==snapshot.id)throw Error('本地快照身份或配置内容损坏，请联网重新缓存。');
  for(const world of snapshot.worlds){
    if(world.worldId!==world.dataset.worldId||await textHash(JSON.stringify({dataset:world.dataset,source:world.source}))!==world.sha256
      ||world.dataset.unpublished&&!await verifyUnpublishedWorld(world.dataset,world.source))throw Error('本地世界缓存损坏：'+world.worldId+'，请联网重新缓存。');
  }
}
