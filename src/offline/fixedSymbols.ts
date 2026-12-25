import {webMessage} from '../i18n/web';
import batches from './symbol-batches.generated.json';
import pinned from '../configStudio/pinhead-manifest.generated.json';
import {ICON_LIBRARY} from '../configStudio/pointSymbol';
import {readStoredSymbolVersions,symbolDigest,symbolDiskGeneration,symbolDiskInventory,symbolStorageGeneration,writeStoredSymbols,type StoredSymbol} from '../components/Rules/rendering/symbolAssetStore';
const svgPattern=/^<svg[^>]+viewBox="0 0 15 15"[^>]*>\s*<path d="[Mm0-9., A-Za-z+\-]+"\s*\/>\s*<\/svg>\s*$/;
const version=`pinhead:${ICON_LIBRARY.version}:${ICON_LIBRARY.manifestSha256}`;
const key=(id:string)=>version+':'+id;
/** Preparation-only: full catalogue never enters the 1024-entry display LRU. */
export async function prepareFixedSymbols(ids:string[],onProgress?:(done:number,total:number)=>void,signal?:AbortSignal):Promise<void>{
  if(batches.version!==ICON_LIBRARY.version||batches.manifestSha256!==ICON_LIBRARY.manifestSha256)throw Error(webMessage('web.fixedSymbols.c02b6a1dc784'));
  const wanted=new Set(ids),hashes=pinned.files as Record<string,string>;
  if(ids.some(id=>!hashes[id]))throw Error(webMessage('web.fixedSymbols.e2b55f07f479'));
  const inventory=await symbolDiskInventory(),epoch=symbolStorageGeneration(),diskEpoch=await symbolDiskGeneration();
  let done=0,index=0;
  const chunks=batches.chunks.filter(chunk=>chunk.ids.some(id=>wanted.has(id)));
  const run=async()=>{while(index<chunks.length){
    signal?.throwIfAborted();const chunk=chunks[index++],required=chunk.ids.filter(id=>wanted.has(id));
    const refs=required.filter(id=>inventory.heads.get(key(id))?.sha256===hashes[id]).map(id=>({key:key(id),sha256:hashes[id]}));
    const stored=await readStoredSymbolVersions(refs),valid=new Set<string>();
    for(let start=0;start<stored.length;start+=8)await Promise.all(stored.slice(start,start+8).map(async row=>{
      if(row&&row.bytes===row.blob.size&&await symbolDigest(await row.blob.arrayBuffer())===row.sha256&&svgPattern.test(await row.blob.text()))valid.add(row.key);
    }));
    const missing=new Set(required.filter(id=>!valid.has(key(id))));
    if(missing.size){
      const response=await fetch(chunk.url,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000),credentials:'same-origin'});
      if(!response.ok)throw Error(webMessage('web.fixedSymbols.668c24a60680')+chunk.url);
      const reader=response.body?.getReader(),parts:Uint8Array[]=[];let length=0;
      if(!reader)throw Error(webMessage('web.fixedSymbols.6e52aafa0663'));
      while(true){const item=await reader.read();if(item.done)break;length+=item.value.byteLength;
        if(length>chunk.byteLength){await reader.cancel();throw Error(webMessage('web.fixedSymbols.8fe76c197fef'));}parts.push(item.value);}
      const bytes=new Uint8Array(length);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
      if(bytes.byteLength!==chunk.byteLength||await symbolDigest(bytes.buffer)!==chunk.sha256)throw Error(webMessage('web.fixedSymbols.14f287fbb90a')+chunk.url);
      const value=JSON.parse(new TextDecoder().decode(bytes)) as {library:string;version:string;manifestSha256:string;entries:Array<{id:string;svg:string;sha256:string;byteLength:number}>};
      if(value.library!=='pinhead'||value.version!==batches.version||value.manifestSha256!==batches.manifestSha256||!Array.isArray(value.entries)
        ||value.entries.length!==chunk.ids.length||value.entries.some((entry,i)=>entry.id!==chunk.ids[i]))throw Error(webMessage('web.fixedSymbols.3425205d5c1e'));
      const records:Array<Omit<StoredSymbol,'id'>>=[];
      for(const entry of value.entries){if(!missing.has(entry.id))continue;
        const blob=new Blob([entry.svg],{type:'image/svg+xml'});
        if(blob.size!==entry.byteLength||entry.sha256!==hashes[entry.id]||await symbolDigest(await blob.arrayBuffer())!==entry.sha256||!svgPattern.test(entry.svg))throw Error(webMessage('web.fixedSymbols.bddc61646d7c')+entry.id);
        records.push({key:key(entry.id),kind:'icon',url:`/icons/pinhead/v${batches.version}/${entry.id}.svg`,version,blob,sha256:entry.sha256,mime:blob.type,bytes:blob.size,checkedAt:Date.now(),usedAt:Date.now()});
      }
      signal?.throwIfAborted();await writeStoredSymbols(records,epoch,diskEpoch);
    }
    done+=required.length;onProgress?.(done,ids.length);
  }};
  await Promise.all([run(),run()]);
}
