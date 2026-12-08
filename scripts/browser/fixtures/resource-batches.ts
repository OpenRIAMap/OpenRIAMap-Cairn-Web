import * as storage from '../../../src/components/Rules/rendering/symbolAssetStore';
import {prepareFixedSymbols} from '../../../src/offline/fixedSymbols';
import {verifySnapshotSymbols} from '../../../src/offline/prepare';
import {allFixedIconIds,ICON_LIBRARY} from '../../../src/configStudio/pointSymbol';
const fail=(message:string)=>{throw Error(message);};
const api={result:undefined as unknown,error:'',async start(){try{
  await new Promise<void>((resolve,reject)=>{const r=indexedDB.deleteDatabase(storage.SYMBOL_DATABASE);r.onsuccess=()=>resolve();r.onerror=r.onblocked=()=>reject(Error('Test database not isolated'));});
  const seed=await fetch('/icons/pinhead/v25/anchor.svg').then(r=>r.blob()),hash=await storage.symbolDigest(await seed.arrayBuffer());
  const key=`pinhead:${ICON_LIBRARY.version}:${ICON_LIBRARY.manifestSha256}:anchor`;
  // Establish a genuine v1 database, then let product v2 migrate it atomically.
  await new Promise<void>((resolve,reject)=>{const r=indexedDB.open(storage.SYMBOL_DATABASE,1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('assets',{keyPath:'id'});r.result.createObjectStore('heads',{keyPath:'key'});r.result.createObjectStore('references',{keyPath:'scope'});r.result.createObjectStore('control');};
    r.onsuccess=()=>{const db=r.result,tx=db.transaction(['assets','heads','control'],'readwrite');
      tx.objectStore('assets').put({id:key+'|'+hash,key,kind:'icon',url:'/icons/pinhead/v25/anchor.svg',version:`pinhead:${ICON_LIBRARY.version}:${ICON_LIBRARY.manifestSha256}`,blob:seed,sha256:hash,mime:seed.type,bytes:seed.size,checkedAt:1,usedAt:1});
      tx.objectStore('heads').put({key,id:key+'|'+hash});tx.objectStore('control').put(0,'generation');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};r.onerror=()=>reject(r.error);
  });
  const migrated=await storage.symbolDiskInventory();if(migrated.bytes!==seed.size||migrated.heads.get(key)?.sha256!==hash)fail('v1 bytes/head migration failed');
  const nativeFetch=window.fetch.bind(window),nativeGetAll=IDBObjectStore.prototype.getAll;
  let chunks=0,singles=0,blobScans=0;
  window.fetch=(...args)=>{const url=String(args[0]);if(url.includes('/batches/'))chunks++;else if(/\/icons\/.*\.svg/.test(url))singles++;return nativeFetch(...args);};
  IDBObjectStore.prototype.getAll=function(...args:Parameters<IDBObjectStore['getAll']>){if(this.name==='assets')blobScans++;return nativeGetAll.apply(this,args);};
  try{
    const ids=allFixedIconIds(),start=performance.now();await prepareFixedSymbols(ids);
    const coldMs=performance.now()-start,coldRequests={chunks,singles};
    if(chunks!==19||singles||blobScans)fail('Cold preparation bypassed batch/metadata path');
    const inventory=await storage.symbolDiskInventory(),refs=[...inventory.heads.values()].map(row=>({key:row.key,sha256:row.sha256}));
    if(refs.length!==ids.length)fail('Catalogue coverage reduced');
    await verifySnapshotSymbols(refs);
    chunks=singles=0;const warmStart=performance.now();await prepareFixedSymbols(ids);const warmMs=performance.now()-warmStart;
    if(chunks||singles||blobScans)fail('Full cache hit made icon requests or scanned Blob table');
    const corrupt=refs[0],db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(storage.SYMBOL_DATABASE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    const original=await storage.readStoredSymbolVersion(corrupt.key,corrupt.sha256);
    await new Promise<void>((resolve,reject)=>{const tx=db.transaction('assets','readwrite');tx.objectStore('assets').put({...original,blob:new Blob(['corrupt'])});tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});db.close();
    let rejected=false;try{await verifySnapshotSymbols([corrupt]);}catch{rejected=true;}if(!rejected)fail('Corrupt bytes were trusted');
    await prepareFixedSymbols(ids);if(chunks!==1||singles)fail('Corrupt local icon did not repair only its owning chunk');await verifySnapshotSymbols(refs);
    const controller=new AbortController();controller.abort();rejected=false;try{await prepareFixedSymbols(ids,undefined,controller.signal);}catch{rejected=true;}if(!rejected)fail('Cancellation ignored');
    api.result={passed:true,catalogue:ids.length,coldRequests,coldMs,warmMs,warmRequests:0,blobScans,corruptionRepairChunks:chunks,migration:true,cancel:true};
  }finally{window.fetch=nativeFetch;IDBObjectStore.prototype.getAll=nativeGetAll;}
}catch(error){api.error=String(error);}}};
Object.assign(window,{resourceBatches:api});
