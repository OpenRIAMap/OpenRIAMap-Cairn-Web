import type {Working} from './localSession';
import type {Environment} from './candidate';
import type {Selections} from './changes';
import {boardFingerprint,countBoard,detached,type Board} from './relay';
import {ensure,newId,verifySource,type Evidence} from './evidence';

export type Workspace={board:Board;draft?:Working};
export interface Decision {action:string;at:string;from?:string;selections?:Selections}
export interface Journal {
  generation:string;hostId:string;scope:string;
  current:Workspace;mark:string;undo?:Workspace;
  sources:Evidence[];log:Decision[];
}
export const nonempty=(space:Workspace)=>!!space.draft||!!countBoard(space.board);
export const scopeOf=(env:Environment)=>JSON.stringify([env.config.projectId,env.worldId,env.config.revision,env.config.contractRevision,env.contextRef]);
const store='imports';
function database():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('cairnmap-local-imports',1);
    request.onupgradeneeded=()=>request.result.createObjectStore(store);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error('另一个标签页正在更新本机存储。'));
    request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();resolve(db)};
  });
}
export async function loadJournal(scope:string):Promise<Journal|undefined>{
  const db=await database();
  try{
    return await new Promise<Journal|undefined>((resolve,reject)=>{
      const read=db.transaction(store,'readonly').objectStore(store).get(scope);
      read.onsuccess=()=>resolve(read.result);
      read.onerror=()=>reject(read.error);
    });
  }finally{db.close()}
}
export async function checkedJournal(env:Environment,expected?:string){
  const head=await loadJournal(scopeOf(env));
  ensure(head?.generation===expected,'另一标签页已修改本机工作稿，请重新读取。');
  if(head){
    ensure(head.scope===scopeOf(env)&&head.mark===await boardFingerprint(head.current.board),'本机稿不完整，保留当前画面。');
    for(const item of head.sources)await verifySource(item);
  }
  return head;
}
// A single read/write transaction compares the head and replaces the complete snapshot.
// No timers, UI callbacks or asynchronous hashes between the compare and the write.
async function swap(scope:string,expected:string|undefined,after:Journal|undefined,check:()=>void){
  const db=await database();
  try{
    await new Promise<void>((resolve,reject)=>{
      let problem:unknown;
      const tx=db.transaction(store,'readwrite');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(problem??tx.error??Error('本机保存失败，原稿保持不变。'));
      const data=tx.objectStore(store),read=data.get(scope);
      read.onsuccess=()=>{
        try{
          check();
          ensure(read.result?.generation===expected,'本机稿已变化，请重新读取。');
          if(after)data.put(after,scope);else data.delete(scope);
        }catch(error){problem=error;tx.abort()}
      };
    });
  }finally{db.close()}
}
function snapshot(v:Workspace):Workspace{
  return {board:detached(v.board),draft:v.draft?structuredClone(v.draft):undefined};
}
export async function saveJournal(options:{
  env:Environment;head?:Journal;hostId:string;before:Workspace;next:Workspace;decision:Decision;
  source?:Evidence;undo:boolean;restore?:boolean;check:()=>void;apply:(v:Workspace)=>void
}):Promise<Journal>{
  const {env,head,source,hostId,check}=options;
  check();
  const scope=scopeOf(env),current=snapshot(options.next);
  ensure(!head||head.hostId===hostId&&head.scope===scope,'本机任务或配置已改变。');
  const sources=head?.sources.slice()??[];
  for(const item of [source,...current.draft?.copies?.map(c=>c.source)??[]]){
    if(!item||sources.some(s=>s.sha256===item.sha256))continue;
    await verifySource(item);
    sources.push(item);
  }
  const undo=options.undo?snapshot(options.before):options.restore?head?.undo:undefined;
  const result={generation:newId(),hostId,scope,current,undo,sources,mark:await boardFingerprint(current.board),log:[...head?.log??[],options.decision]};
  await swap(scope,head?.generation,result,check);
  try{
    check();
    options.apply(current);
  }catch(error){
    // A concurrent successful writer owns the new generation. Never undo their changes.
    await swap(scope,result.generation,head,()=>{});
    throw error;
  }
  return result;
}
export async function forgetJournal(head:Journal,check:()=>void){
  ensure(!head.current.draft?.host,'请先单独结束主持任务。');
  await swap(head.scope,head.generation,undefined,check);
}
