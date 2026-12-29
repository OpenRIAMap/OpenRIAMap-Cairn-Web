import type {StudioEditingSession,StudioTab} from './studioSession';
import type {ConfigPackageV3} from './types';
import {stableConfigText} from '../configRuntime/configurationFingerprint';
type Saved={token:string;session:StudioEditingSession;raw:Record<string,string>;scroll:number;focus?:string;step:number};
function address(c:ConfigPackageV3,tab:string){return JSON.stringify([c.projectId,c.packageId,tab])}
async function db(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
 const r=indexedDB.open('cairnmap.studio.shelf.v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('drafts');
 r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);
 });
}
export async function shelf(c:ConfigPackageV3,tab:StudioTab|'original',change?:{expected?:string;value?:Saved}){
 const store=await db();
 return new Promise<Saved|undefined>((resolve,reject)=>{
  const tx=store.transaction('drafts',change?'readwrite':'readonly'),s=tx.objectStore('drafts');
  const key=address(c,tab),req=s.get(key);
  let row:Saved|undefined;
  tx.oncomplete=()=>{store.close();resolve(row)};
  tx.onabort=()=>{store.close();reject(tx.error??Error('其他窗口已更新，请保留当前编辑并另存'))};
  req.onsuccess=()=>{row=req.result;
   if(change){
    if(row?.token!==change.expected){tx.abort();return}
    if(change.value)s.put(change.value,key);else s.delete(key);
   }
  };
 });
}
// Only rebase disjoint object fields. Ordered lists are atomic to protect moves and inheritance.
export function rebaseShelf(old:any,local:any,current:any,path='config'):any{
 const equal=(x:any,y:any)=>x===y||stableConfigText(x)===stableConfigText(y);
 if(equal(old,current)||equal(local,current))return local;
 if(equal(old,local))return current;
 if([old,local,current].every(x=>x&&typeof x==='object'&&!Array.isArray(x))){
  const out=Object.fromEntries([...new Set([...Object.keys(local),...Object.keys(current)])].map(k=>[k,rebaseShelf(old[k],local[k],current[k],path+'/'+k)]).filter(x=>x[1]!==undefined));
  return out;
 }
 throw Error('依赖发生冲突 '+path+'。已保留原稿、暂存与当前版本，可另存后处理');
}
export function resumeShelf(s:StudioEditingSession,c:ConfigPackageV3){
 if(s.baseline.contractRevision!==c.contractRevision||s.baseline.projectId!==c.projectId||s.baseline.packageId!==c.packageId)throw Error('暂存材料需要独立迁移');
 const draft=s.draft?rebaseShelf(s.baseline,s.draft,c):null;
 if((s.tree||s.engineDraft||s.lookupDraft||s.workflowSession?.draft||Object.keys(s.generalDrafts??{}).length)&&
  stableConfigText({...s.baseline,revision:0,nodes:[]})!==stableConfigText({...c,revision:0,nodes:[]}))throw Error('编辑依赖已变，请先另存并复核');
 return {...s,baseline:c,draft};
}
