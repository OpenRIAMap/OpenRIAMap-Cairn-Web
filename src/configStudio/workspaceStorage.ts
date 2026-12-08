import type { WorkspaceCheckpoint } from './workspaceTypes';
import type { ConfigPackageV3 } from './types';
import type { StudioEditingSession } from './studioSession';
import { hasStudioDraft } from './studioSession';

const DATABASE='cairnmap-config-lab-v32', STORE='workspace', CHECKPOINT='configuration', TOKEN='write-token', MIGRATED='legacy-migrated-v1';
export type StoredWorkspace={checkpoint?:WorkspaceCheckpoint;token:number};
type RegionRef={region:string};
type ConfigRegions={properties:Record<string,unknown>;nodes:RegionRef[]};
type SplitCheckpoint={format:'cairnmap.workspace-regions.v1';checkpoint:WorkspaceCheckpoint;regionIds:string[]};
const regionCache=new WeakMap<object,{ref:RegionRef;ids:string[]}>();
let durableRegions=new Set<string>();
/** Reuse immutable bases and unchanged node regions. Only the complete pointer
 * and its CAS token publish the new set; an aborted transaction retains v1. */
function splitCheckpoint(value:WorkspaceCheckpoint){
  const writes=new Map<string,unknown>(),live=new Set<string>(),parents:Array<Set<string>>=[];
  const put=(object:object,build:()=>unknown):RegionRef=>{
    const cached=regionCache.get(object);
    if(cached&&cached.ids.every(id=>durableRegions.has(id)||writes.has(id))){cached.ids.forEach(id=>{live.add(id);parents.forEach(set=>set.add(id));});return cached.ref;}
    const dependencies=new Set<string>(),ref={region:'checkpoint-region:'+crypto.randomUUID()};
    parents.push(dependencies);const data=build();parents.pop();writes.set(ref.region,data);dependencies.add(ref.region);
    dependencies.forEach(id=>{live.add(id);parents.forEach(set=>set.add(id));});
    regionCache.set(object,{ref,ids:[...dependencies]});return ref;
  };
  const region=(object:object)=>put(object,()=>object);
  const config=(document:ConfigPackageV3):RegionRef=>put(document,()=>({
    properties:Object.fromEntries(Object.entries(document).filter(([key])=>key!=='nodes').map(([key,item])=>[key,item&&typeof item==='object'?region(item):item])),
    nodes:document.nodes.map(node=>region(node)),
  } satisfies ConfigRegions));
  const session=value.session?{...value.session,
    baseline:config(value.session.baseline),draft:value.session.draft?config(value.session.draft):null,
    tree:value.session.tree?{...value.session.tree,baseline:config(value.session.tree.baseline),staged:config(value.session.tree.staged)}:null,
    packageCandidate:value.session.packageCandidate?{...value.session.packageCandidate,baseline:config(value.session.packageCandidate.baseline),config:config(value.session.packageCandidate.config)}:value.session.packageCandidate,
  }:undefined;
  const sidecars=Object.fromEntries((['editAudit','importedEditAudit','validation','migration','importedDiagnostic'] as const).map(key=>[key,value[key]?region(value[key]!):undefined]));
  const stored={format:'cairnmap.workspace-regions.v1',checkpoint:{...value,...sidecars,config:config(value.config),session},regionIds:[...live]} as unknown as SplitCheckpoint;
  return {stored,writes,live};
}
async function hydrateCheckpoint(value:WorkspaceCheckpoint|SplitCheckpoint):Promise<WorkspaceCheckpoint>{
  if(!('format' in value)||value.format!=='cairnmap.workspace-regions.v1'){durableRegions=new Set();return value as WorkspaceCheckpoint;}
  const db=await open();
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE),rows=new Map<string,unknown>();
    for(const id of value.regionIds){const request=store.get(id);request.onsuccess=()=>rows.set(id,request.result);}
    tx.onerror=tx.onabort=()=>reject(tx.error??Error('工作区片段读取失败，原检查点保留。'));
    tx.oncomplete=()=>{try{
      const get=(ref:RegionRef)=>{const row=rows.get(ref.region);if(row===undefined)throw Error('工作区片段缺失，原检查点保留。');return row;};
      const config=(ref:RegionRef):ConfigPackageV3=>{const source=get(ref) as ConfigRegions;
        const result={...Object.fromEntries(Object.entries(source.properties).map(([key,item])=>[key,item&&typeof item==='object'&&'region' in item?get(item as RegionRef):item])),nodes:source.nodes.map(ref=>get(ref))} as unknown as ConfigPackageV3;
        return result;};
      const checkpoint=value.checkpoint,original=checkpoint.session;
      const session=original?{...original,baseline:config(original.baseline as unknown as RegionRef),draft:original.draft?config(original.draft as unknown as RegionRef):null,
        tree:original.tree?{...original.tree,baseline:config(original.tree.baseline as unknown as RegionRef),staged:config(original.tree.staged as unknown as RegionRef)}:null,
        packageCandidate:original.packageCandidate?{...original.packageCandidate,baseline:config(original.packageCandidate.baseline as unknown as RegionRef),config:config(original.packageCandidate.config as unknown as RegionRef)}:original.packageCandidate}:undefined;
      const sidecars=Object.fromEntries((['editAudit','importedEditAudit','validation','migration','importedDiagnostic'] as const).map(key=>{const item=checkpoint[key];return [key,item&&typeof item==='object'&&'region' in item?get(item as unknown as RegionRef):item];}));
      durableRegions=new Set(value.regionIds);resolve({...checkpoint,...sidecars,config:config(checkpoint.config as unknown as RegionRef),session});
    }catch(error){reject(error);}};
  });}finally{db.close();}
}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DATABASE,3);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};r.onerror=()=>reject(r.error);r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};});}
const configShape=(v:unknown):v is ConfigPackageV3=>!!v&&typeof v==='object'&&(v as ConfigPackageV3).schemaVersion==='cairnmap.config-package.v3';
/** One transaction keeps the selected legacy document before removing old
 * history/backups. It never clears other site databases or storage keys. */
export async function initializeWorkspaceStorage(fallback?:{latest?:unknown;choice?:{kind?:string};session?:StudioEditingSession}):Promise<StoredWorkspace>{
  const db=await open();
  try{const result=await new Promise<StoredWorkspace>((resolve,reject)=>{
    const stores=[STORE,...['packages','history-summaries'].filter(name=>db.objectStoreNames.contains(name))];
    const t=db.transaction(stores,'readwrite'),store=t.objectStore(STORE),marker=store.get(MIGRATED);
    let checkpoint:WorkspaceCheckpoint|undefined,token=0;
    marker.onsuccess=()=>{
      if(marker.result){const a=store.get(CHECKPOINT),b=store.get(TOKEN);a.onsuccess=()=>{checkpoint=a.result;};b.onsuccess=()=>{token=b.result??0;};return;}
      if(!stores.includes('packages')){try{
        const editing=fallback?.session;
        const config=hasStudioDraft(editing)&&editing?.baseline?editing.baseline:fallback?.choice?.kind==='custom'?fallback.latest:undefined;
        if(config){checkpoint={schemaVersion:'cairnmap.studio-workspace.v1',config:config as ConfigPackageV3,...(hasStudioDraft(editing)?{session:editing}:{}),generation:1,updatedAt:new Date().toISOString()};token=1;store.put(checkpoint,CHECKPOINT);store.put(token,TOKEN);}
        if(configShape(config)&&Number.isSafeInteger(config.revision))store.put(config.revision,'revision:'+config.packageId);
        store.put(true,MIGRATED);
      }catch(error){t.abort();reject(error);}return;}
      const old=t.objectStore('packages'),keys=old.getAllKeys(),session=old.get('studio-editing-session'),latest=old.get('latest'),choice=old.get('active-choice');let ready=0;
      for(const r of [keys,session,latest,choice])r.onsuccess=()=>{if(++ready!==4)return;try{
        const editing=(session.result??fallback?.session) as StudioEditingSession|undefined;
        const config=hasStudioDraft(editing)&&editing?.baseline?editing.baseline:(choice.result??fallback?.choice)?.kind==='custom'?(latest.result??fallback?.latest):undefined;
        if(config){checkpoint={schemaVersion:'cairnmap.studio-workspace.v1',config,...(hasStudioDraft(editing)?{session:editing}:{}),generation:1,updatedAt:new Date().toISOString()};token=1;store.put(checkpoint,CHECKPOINT);store.put(token,TOKEN);}
        const maxima=new Map<string,number>();
        for(const key of keys.result){const match=/^revision:(.+):(\d+)$/.exec(String(key));if(match)maxima.set(match[1],Math.max(maxima.get(match[1])??0,Number(match[2])));if(/^(recovery:|revision:)/.test(String(key))||['latest','active-choice','studio-editing-session','history-summary-backfill'].includes(String(key)))old.delete(key);}
        if(configShape(config)&&Number.isSafeInteger(config.revision))maxima.set(config.packageId,Math.max(maxima.get(config.packageId)??0,config.revision));
        for(const [id,revision]of maxima)store.put(revision,'revision:'+id);
        if(stores.includes('history-summaries'))t.objectStore('history-summaries').clear();store.put(true,MIGRATED);
        }catch(error){t.abort();reject(error);}
      };
    };
    t.oncomplete=()=>resolve({checkpoint,token});t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error??Error('工作区迁移已中断，原编辑记录保持。'));
  });if(result.checkpoint)result.checkpoint=await hydrateCheckpoint(result.checkpoint);return result;}finally{db.close();}
}
export async function writeWorkspaceCheckpoint(checkpoint:WorkspaceCheckpoint|undefined,expectedToken:number):Promise<number>{
  const split=checkpoint?splitCheckpoint(checkpoint):undefined;
  const db=await open();try{return await new Promise((resolve,reject)=>{
    const t=db.transaction(STORE,'readwrite'),store=t.objectStore(STORE),r=store.get(TOKEN);let next=expectedToken;
    r.onsuccess=()=>{try{if((r.result??0)!==expectedToken){t.abort();reject(Error('另一窗口已更新工作区，请保留当前页面并重新选择；未覆盖其他窗口的缓存。'));return;}next=expectedToken+1;store.put(next,TOKEN);
      const keys=store.getAllKeys();keys.onsuccess=()=>{for(const key of keys.result)if(String(key).startsWith('checkpoint-region:')&&!split?.live.has(String(key)))store.delete(key);};
      if(split){for(const [id,value]of split.writes)store.put(value,id);store.put(split.stored,CHECKPOINT);}else store.delete(CHECKPOINT);
    }catch(error){t.abort();reject(error);}};
    t.oncomplete=()=>{durableRegions=split?.live??new Set();resolve(next);};t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error??Error('工作区写入冲突或已中断。'));
  });}finally{db.close();}
}
export async function configRevisionHighWater(packageId:string,reserve?:number):Promise<number>{
  const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,reserve===undefined?'readonly':'readwrite'),store=t.objectStore(STORE),r=store.get('revision:'+packageId);let value=0;r.onsuccess=()=>{try{value=Math.max(r.result??0,reserve??0);if(!Number.isSafeInteger(value)||value<0)throw Error('本机修订号记录损坏，请先排查；未分配新修订号。');if(reserve!==undefined)store.put(value,'revision:'+packageId);}catch(error){t.abort();reject(error);}};t.oncomplete=()=>resolve(value);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error??Error('修订号写入已中断。'));});}finally{db.close();}
}
