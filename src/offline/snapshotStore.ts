import {webMessage} from '../i18n/web';
import type {RuleDataSourceSnapshot} from '../components/Rules/data/formalDataSourceRuntime';
import type { FormalCacheRecord } from '../configRuntime/formalCache';
import type { RuleWorldDataset } from '../components/Rules/data/sourceTypes';
import {verifyUnpublishedWorld} from '../components/Rules/data/unpublishedWorld';
import {contentRef,hydrateWorldContent,prepareWorldContent,putWorldContent,readWorldContent,reclaimWorldStorage,request,storageTransaction,worldWriteStores,type WorldContentRef} from './worldStorage';
export type SnapshotWorld={worldId:string;sha256:string;dataset:RuleWorldDataset;source:RuleDataSourceSnapshot};
export type SnapshotSymbol={key:string;sha256:string};
export type OfflineSnapshot={schemaVersion:'cairnmap.offline-snapshot.v1';id:string;buildId:string;createdAt:number;scope?:'full'|'world-recovery';
  configuration:FormalCacheRecord;worlds:SnapshotWorld[];symbols:SnapshotSymbol[];enabledWorlds:string[];unpublishedWorlds?:string[]};
const databaseName='cairnmap-offline-snapshots-v1';
type ReferenceSnapshot=Omit<OfflineSnapshot,'worlds'>&{worlds:Array<Omit<SnapshotWorld,'dataset'>&{ref:WorldContentRef}>};
const hash=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as BufferSource)),b=>b.toString(16).padStart(2,'0')).join('');
const textHash=(text:string)=>hash(new TextEncoder().encode(text));
async function open():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(databaseName,1);let settled=false;
    const timer=setTimeout(()=>{settled=true;reject(Error(webMessage('web.snapshotStore.76b85dae5430')));},3000);
    request.onupgradeneeded=()=>{request.result.createObjectStore('snapshots',{keyPath:'id'});request.result.createObjectStore('pointers');};
    request.onsuccess=()=>{clearTimeout(timer);if(settled){request.result.close();return;}settled=true;request.result.onversionchange=()=>request.result.close();resolve(request.result);};
    request.onerror=()=>{clearTimeout(timer);settled=true;reject(request.error);};
    request.onblocked=()=>{clearTimeout(timer);settled=true;reject(Error(webMessage('web.snapshotStore.3a8b57f86b97')));};
  });
}
const identity=(snapshot:Omit<OfflineSnapshot,'id'>)=>({buildId:snapshot.buildId,scope:snapshot.scope??'full',configuration:snapshot.configuration.identity,...(snapshot.configuration.gallery?{gallery:snapshot.configuration.gallery.sha256}:{}),
  worlds:snapshot.worlds.map(({worldId,sha256})=>({worldId,sha256})).sort((a,b)=>a.worldId.localeCompare(b.worldId)),
  symbols:[...snapshot.symbols].sort((a,b)=>a.key.localeCompare(b.key)),enabledWorlds:[...snapshot.enabledWorlds].sort(),...(snapshot.unpublishedWorlds?.length?{unpublishedWorlds:[...snapshot.unpublishedWorlds].sort()}:{})});
export async function createOfflineSnapshot(input:{buildId:string;scope?:'full'|'world-recovery';configuration:FormalCacheRecord;worlds:RuleWorldDataset[];sources:Record<string,RuleDataSourceSnapshot>;symbols:SnapshotSymbol[];enabledWorlds:string[];unpublishedWorlds?:string[]}):Promise<OfflineSnapshot>{
  if(!input.buildId||!input.enabledWorlds.length||new Set(input.worlds.map(row=>row.worldId)).size!==input.worlds.length
    ||input.enabledWorlds.some(id=>!input.worlds.some(row=>row.worldId===id))||input.worlds.length!==input.enabledWorlds.length
    ||((input.scope??'full')==='full'&&!input.symbols.length)||new Set(input.symbols.map(row=>row.key)).size!==input.symbols.length
    ||input.symbols.some(row=>!row.key||!/^[a-f0-9]{64}$/.test(row.sha256)))throw Error(webMessage('web.snapshotStore.9912baa07f08'));
  if(await hash(input.configuration.bytes)!==input.configuration.identity.configSha256)throw Error(webMessage('web.snapshotStore.5509f4f1b547'));
  const worlds:SnapshotWorld[]=[];
  for(const inputDataset of input.worlds){
    const {cachePersistence:_runtimeStatus,localRecovery:_recovery,features,...metadata}=inputDataset;
    const dataset={...metadata,features};
    if((!dataset.releaseId&&!dataset.unpublished)||!dataset.sourceId||!dataset.transportId||!Array.isArray(dataset.features))throw Error(webMessage('web.snapshotStore.8b287a6cea71')+dataset.worldId);
    const source=input.sources[dataset.worldId];
    if(!source||source.sourceId!==dataset.sourceId||source.transportId!==dataset.transportId||source.readerSchemaVersion!==dataset.readerSchemaVersion)throw Error(webMessage('web.snapshotStore.b9bfb7f84155')+dataset.worldId);
    if(dataset.unpublished&&!await verifyUnpublishedWorld(dataset,source))throw Error(webMessage('web.snapshotStore.73828ce5f337')+dataset.worldId);
    worlds.push({worldId:dataset.worldId,sha256:await textHash(JSON.stringify({dataset,source})),dataset:structuredClone(dataset),source:structuredClone(source)});
  }
  const value={schemaVersion:'cairnmap.offline-snapshot.v1' as const,scope:input.scope??'full',buildId:input.buildId,configuration:structuredClone(input.configuration),
    worlds,symbols:structuredClone(input.symbols),enabledWorlds:[...input.enabledWorlds],...(input.unpublishedWorlds?.length?{unpublishedWorlds:[...input.unpublishedWorlds]}:{}),createdAt:Date.now()};
  return {...value,id:await textHash(JSON.stringify(identity(value)))};
}
/** Call only after application-shell and symbol-byte verification has completed.
 * One transaction publishes the complete record and its current pointer. */
export async function commitOfflineSnapshot(snapshot:OfflineSnapshot,signal?:AbortSignal):Promise<void>{
  await verifyOfflineSnapshot(snapshot,snapshot.buildId);
  const prepared=await Promise.all(snapshot.worlds.map(row=>prepareWorldContent(row.dataset)));
  const compact:ReferenceSnapshot={...snapshot,worlds:snapshot.worlds.map(({dataset:_dataset,...row},index)=>({...row,ref:contentRef(prepared[index])}))};
  await storageTransaction(worldWriteStores,'readwrite',async tx=>{
    const pointers=tx.objectStore('pointers'),snapshots=tx.objectStore('snapshots'),key='build:'+snapshot.buildId;
    const priorId=await request<string|undefined>(pointers.get(key));
    const prior=priorId?await request<ReferenceSnapshot|undefined>(snapshots.get(priorId)):undefined;
    const latestId=await request<string|undefined>(pointers.get('latest'));
    const latest=latestId?await request<ReferenceSnapshot|undefined>(snapshots.get(latestId)):undefined;
    if(prior&&(prior.createdAt>snapshot.createdAt||prior.scope!=='world-recovery'&&snapshot.scope==='world-recovery'))throw Error(webMessage('web.snapshotStore.070014631090'));
    const keys=await request(pointers.getAllKeys());
    const historical=await Promise.all(keys.filter(candidate=>String(candidate).startsWith('build:')&&candidate!==key).map(async candidate=>{
      const id=await request<string|undefined>(pointers.get(candidate));
      const row=id?await request<ReferenceSnapshot|undefined>(snapshots.get(id)):undefined;
      return {key:candidate,createdAt:row?.createdAt??0};
    }));
    historical.sort((left,right)=>right.createdAt-left.createdAt);
    for(const row of historical.slice(1))pointers.delete(row.key);
    for(const content of prepared)await putWorldContent(tx,content);
    snapshots.put(compact,snapshot.id);
    pointers.put(snapshot.id,key);
    if(!latest||latest.createdAt<=snapshot.createdAt||!historical.slice(0,1).some(row=>row.key==='build:'+latest.buildId)&&latest.buildId!==snapshot.buildId)pointers.put(snapshot.id,'latest');
    await reclaimWorldStorage(tx);
  }, signal);
}
async function readSharedSnapshot(buildId:string):Promise<OfflineSnapshot|undefined>{
  const stored=await storageTransaction(['pointers','snapshots','contents'],'readonly',async tx=>{
    const id=await request<string|undefined>(tx.objectStore('pointers').get('build:'+buildId));
    const snapshot=id?await request<ReferenceSnapshot|undefined>(tx.objectStore('snapshots').get(id)):undefined;
    return snapshot?{snapshot,texts:await Promise.all(snapshot.worlds.map(row=>readWorldContent(tx,row.ref)))}:undefined;
  }).catch(()=>undefined);
  if(stored){
    const value={...stored.snapshot,worlds:await Promise.all(stored.snapshot.worlds.map(async({ref,...row},index)=>({...row,dataset:await hydrateWorldContent(ref,stored.texts[index])})))};
    await verifyOfflineSnapshot(value,buildId);
    return value;
  }
  return undefined;
}
export async function readOfflineSnapshot(buildId:string):Promise<OfflineSnapshot|undefined>{
  const shared=await readSharedSnapshot(buildId).catch(()=>undefined);
  if(shared)return shared;
  const db=await open();let value:OfflineSnapshot|undefined;
  try{value=await new Promise<OfflineSnapshot|undefined>((resolve,reject)=>{
    const tx=db.transaction(['snapshots','pointers'],'readonly'),pointer=tx.objectStore('pointers').get('build:'+buildId);
    pointer.onerror=()=>reject(pointer.error);pointer.onsuccess=()=>{if(!pointer.result){resolve(undefined);return;}
      const row=tx.objectStore('snapshots').get(pointer.result);row.onsuccess=()=>resolve(row.result);row.onerror=()=>reject(row.error);};
  });}finally{db.close();}
  if(value){
    await verifyOfflineSnapshot(value,buildId);
    try{
      // Keep old builds able to start from their actual shell. A valid shared
      // snapshot becomes authoritative for a build only after its readback.
      await commitOfflineSnapshot(value);
      const migrated=await readSharedSnapshot(buildId);
      if(migrated?.id===value.id){
        const old=await open();
        try{
          await new Promise<void>((resolve,reject)=>{
            const tx=old.transaction(['pointers','snapshots'],'readwrite');
            const pointers=tx.objectStore('pointers'),pointer=pointers.get('build:'+buildId);
            pointer.onsuccess=()=>{
              if(pointer.result!==value.id)return;
              pointers.delete('build:'+buildId);
              const latest=pointers.get('latest');
              latest.onsuccess=()=>{if(latest.result===value.id)pointers.delete('latest');};
              tx.objectStore('snapshots').delete(value.id);
            };
            tx.oncomplete=()=>resolve();
            tx.onabort=()=>reject(tx.error);
          });
        }finally{old.close();}
      }
      return migrated??value;
    }catch{/* Older snapshots may lack the world proof required by shared storage. */}
  }
  return value;
}
export async function verifyOfflineSnapshot(snapshot:OfflineSnapshot,buildId:string):Promise<void>{
  if(snapshot.schemaVersion!=='cairnmap.offline-snapshot.v1'||snapshot.buildId!==buildId||!snapshot.worlds.length||((snapshot.scope??'full')==='full'&&!snapshot.symbols.length)
    ||new Set(snapshot.symbols.map(row=>row.key)).size!==snapshot.symbols.length||snapshot.symbols.some(row=>!row.key||!/^[a-f0-9]{64}$/.test(row.sha256))
    ||snapshot.enabledWorlds.length!==snapshot.worlds.length||new Set(snapshot.worlds.map(row=>row.worldId)).size!==snapshot.worlds.length
    ||snapshot.enabledWorlds.some(id=>!snapshot.worlds.some(row=>row.worldId===id)))throw Error(webMessage('web.snapshotStore.2771cffbe528'));
  if(await hash(snapshot.configuration.bytes)!==snapshot.configuration.identity.configSha256
    ||await textHash(JSON.stringify(identity(snapshot)))!==snapshot.id)throw Error(webMessage('web.snapshotStore.a7ff223c4d26'));
  for(const world of snapshot.worlds){
    if(world.worldId!==world.dataset.worldId||await textHash(JSON.stringify({dataset:world.dataset,source:world.source}))!==world.sha256
      ||world.dataset.unpublished&&!await verifyUnpublishedWorld(world.dataset,world.source))throw Error(webMessage('web.snapshotStore.67e3a46eda52')+world.worldId+webMessage('web.snapshotStore.a65a20be1a46'));
  }
}
