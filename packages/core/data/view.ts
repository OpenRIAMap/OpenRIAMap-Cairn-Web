import {compareStableId} from '../foundation/values';
import type {Result} from '../../../src/core/foundation/diagnostics';
import {canUse, immutable, isSlice, receipts, sameSnapshot, text,
  type Binding, type Snapshot, type Cancellation, type DataSlice, type Purpose, type Row, type ViewIdentity} from './contract';
import {selectRecords} from './selection';

export interface Ref {id?:string; oid?:string}
export interface RecordKey extends Ref {
  id:string; worldId:string; category?:string; label?:string; references?:readonly string[];
}
export type Describe=(row:Row,worldId:string)=>RecordKey;
export type Overlay={base:Snapshot;id:string;revision:number;records:readonly Row[];remove:readonly Ref[];replace:readonly Ref[]};
export type Filter={category?:string;search?:string;references?:string;order?:'source'|'id';limit?:number};
export type Page={records:readonly Row[];nextCursor?:string};
export type Match={record?:Row;deleted:boolean};
export interface ViewHandle {
  readonly identity:ViewIdentity;
  readonly key:string;
  readonly coverage:DataSlice['coverage'];
  readonly closed:boolean;
  lookup(ref:Ref):Result<Match>;
  query(filter?:Filter,cursor?:string):Result<Page>;
  close():void;
}

const validRef=(r:Ref)=>r&&Object.keys(r).every(k=>k==='id'||k==='oid') &&
  (text(r.id)||text(r.oid))&&(r.id===undefined||text(r.id))&&(r.oid===undefined||text(r.oid));

function index(rows:readonly Row[],describe:Describe,worldId:string){
  const ids=new Map<string,number>(),oids=new Map<string,number>();
  const keys=rows.map((row,i)=>{
    const k=immutable(describe(row,worldId));
    if((k.label!==undefined&&typeof k.label!=='string')||k.worldId!==worldId||!text(k.id)||ids.has(k.id)||
      (k.oid!==undefined&&(!text(k.oid)||oids.has(k.oid)))||
      (k.references!==undefined&&(!Array.isArray(k.references)||!k.references.every(text))))throw Error('IDENTITY_CONFLICT');
    ids.set(k.id,i);
    if(k.oid)oids.set(k.oid,i);
    return k;
  });
  function locate(ref:Ref){
    if(!validRef(ref))throw Error('IDENTITY_CONFLICT');
    const a=ref.id?ids.get(ref.id):undefined,b=ref.oid?oids.get(ref.oid):undefined;
    if(ref.id&&ref.oid&&a!==b)throw Error('IDENTITY_CONFLICT');
    return a??b;
  }
  return {keys,locate};
}

let instance=0;
/** One manager per consumer. Formal and preview lifetimes are independent. */
export function createViews(input:Binding,describe:Describe){
  const binding={...input}, context=binding.context;
  const prefix=context.instanceId+'/'+context.generation+'/'+ ++instance;
  const live=new Map<Purpose,ViewHandle>();
  const handles=new WeakMap<ViewHandle,{slice:DataSlice;overlay?:Overlay}>();
  let sequence=0;
  const release=context.onDispose(()=>{for(const handle of live.values())handle.close();});
  let stopped=false;
  function openView(source:DataSlice,changes:Overlay|undefined,purpose:Purpose,signal?:Cancellation):Result<ViewHandle>{
    const r=receipts(binding,'data.view','openView',source?.worldId);
    if(signal?.aborted)return r.fail('CANCELLED');
    if(stopped||context.disposed)return r.fail('VIEW_STALE');
    const prior=live.get(purpose);
    try{
      const slice=immutable(source),overlay=changes===undefined?undefined:immutable(changes);
      if(!isSlice(slice)||slice.contextRef!==binding.contextRef)return r.fail('SNAPSHOT_MISMATCH');
      const {worldId,scope}=slice;
      if(!canUse(binding,worldId,'data.view.openView'))return r.fail('SOURCE_DENIED');
      const original=index(slice.records,describe,worldId);
      const removed=new Set<string>(),replaced=new Set<string>(),deletedOids=new Set<string>();
      if(overlay){
        if(purpose==='formal'||!Array.isArray(overlay.remove)||!Array.isArray(overlay.replace)||!Array.isArray(overlay.records))
          return r.fail('VIEW_INVALID');
        if(!overlay.base||!sameSnapshot(slice,overlay.base))return r.fail('SNAPSHOT_MISMATCH');
        for(const [refs,target]of [[overlay.remove,removed],[overlay.replace,replaced]] as const){
          for(const ref of refs){
            const position=original.locate(ref);
            if(position===undefined)return slice.coverage==='complete'?r.fail('IDENTITY_CONFLICT'):r.missing(scope);
            const {id,oid}=original.keys[position];
            if(removed.has(id)||replaced.has(id))return r.fail('IDENTITY_CONFLICT');
            target.add(id);
            if(target===removed&&oid)deletedOids.add(oid);
          }
        }
        const incoming=index(overlay.records,describe,worldId);
        for(const id of replaced){
          const before=original.keys[original.locate({id})!];
          const position=incoming.locate(before.oid?{oid:before.oid}:{id});
          if(position===undefined)return r.fail('IDENTITY_CONFLICT');
        }
        if(incoming.keys.some(k=>removed.has(k.id)||k.oid&&deletedOids.has(k.oid)))return r.fail('IDENTITY_CONFLICT');
      }
      const selected=selectRecords({...slice,projectId:context.projectId,environmentId:context.environmentId,
        coverageRef:JSON.stringify([scope,slice.coverage,slice.evidenceRefs,slice.truncated,slice.nextCursor])},
        slice.records,overlay?{id:overlay.id,revision:overlay.revision,overrides:replaced,deleted:removed,groups:[overlay.records]}:undefined,
        purpose,row=>describe(row,worldId).id);
      const rows=selected.records;
      const current=overlay?index(rows,describe,worldId):original;
      const key=JSON.stringify([prefix,++sequence,selected.key]);
      const complete=slice.coverage==='complete';
      let closed=false;
      function check(operation:string){
        if(closed||context.disposed||stopped||live.get(purpose)!==handle)return 'VIEW_STALE';
        if(!canUse(binding,worldId,'data.view.'+operation))return 'SOURCE_DENIED';
      }
      const handle:ViewHandle={
        identity:selected.identity,key,coverage:slice.coverage,
        get closed(){return closed;},
        lookup(ref){
          const reply=receipts(binding,'data.view','lookup',worldId,key);
          const code=check('lookup');
          if(code)return reply.fail(code);
          let at;
          try{at=current.locate(ref);}catch{return reply.fail('IDENTITY_CONFLICT');}
          if(at!==undefined)return reply.ok({record:rows[at],deleted:false});
          if(ref.id&&ref.oid){
            try{original.locate(ref);}catch{return reply.fail('IDENTITY_CONFLICT');}
          }
          const deleted=!!(ref.id&&removed.has(ref.id)||ref.oid&&deletedOids.has(ref.oid));
          return deleted||complete?reply.ok({deleted}):reply.missing(scope);
        },
        query(filter={},cursor){
          const reply=receipts(binding,'data.view','query',worldId,key);
          const code=check('query');
          if(code)return reply.fail(code);
          if(!filter||Object.keys(filter).some(k=>!['category','search','references','order','limit'].includes(k)))
            return reply.fail('FILTER_INVALID');
          const {category,search,references,order='source',limit=100}=filter;
          if(![category,search,references].every(k=>k===undefined||typeof k==='string')||
            !['source','id'].includes(order)||!Number.isSafeInteger(limit)||limit<1||limit>10000)return reply.fail('FILTER_INVALID');
          const signature=JSON.stringify([key,category,search,references,order,limit]);
          let start=0;
          if(cursor!==undefined){
            try{
              const parsed=JSON.parse(cursor);
              if(!Array.isArray(parsed)||parsed.length!==2||parsed[0]!==signature||!Number.isSafeInteger(parsed[1])||
                parsed[1]<=0||parsed[1]%limit)return reply.fail('VIEW_STALE');
              start=parsed[1];
            }catch{return reply.fail('VIEW_STALE');}
          }
          const matches:number[]=[];
          const token=search?.toLowerCase();
          current.keys.forEach((k,i)=>{
            if(category!==undefined&&k.category!==category||references!==undefined&&!k.references?.includes(references))return;
            if(!token||k.id.toLowerCase().includes(token)||k.label?.toLowerCase().includes(token))matches.push(i);
          });
          if(order==='id')matches.sort((a,b)=>compareStableId(current.keys[a].id,current.keys[b].id));
          if(start&&start>=matches.length)return reply.fail('VIEW_STALE');
          if(!matches.length&&!complete)return reply.missing(scope);
          const end=start+limit;
          const page={records:Object.freeze(matches.slice(start,end).map(i=>rows[i])),
            ...(end<matches.length?{nextCursor:JSON.stringify([signature,end])}:{})};
          return complete?reply.ok(page):reply.partial(page);
        },
        close(){
          if(live.get(purpose)===handle)live.delete(purpose);
          closed=true;
          handles.delete(handle);
        },
      };
      if(signal?.aborted)return r.fail('CANCELLED');
      if(stopped||context.disposed||prior!==live.get(purpose))return r.fail('VIEW_STALE');
      prior?.close();
      live.set(purpose,Object.freeze(handle));
      handles.set(handle,{slice,overlay});
      return complete?r.ok(handle):r.partial(handle);
    }catch(e){
      return r.fail(e instanceof Error&&['IDENTITY_CONFLICT','VIEW_INVALID'].includes(e.message)?e.message:'MATERIAL_INVALID');
    }
  }

  /** Explicit merge only. Full coverage is authoritative for this exact scope, not the entire world. */
  function supplement(view:ViewHandle,addition:DataSlice,signal?:Cancellation):Result<ViewHandle>{
    const old=handles.get(view),r=receipts(binding,'data.view','openView',view.identity.worldId,view.key);
    if(!old||view.closed||stopped)return r.fail('VIEW_STALE');
    if(signal?.aborted)return r.fail('CANCELLED');
    try{
      const next=immutable(addition);
      if(!isSlice(next)||!sameSnapshot(old.slice,next))return r.fail('SNAPSHOT_MISMATCH');
      if(old.slice.coverage==='complete')return r.fail('ALREADY_COMPLETE');
      index(next.records,describe,next.worldId);
      const merged=new Map<string,Row>();
      for(const row of [...old.slice.records,...next.records]){
        const id=describe(row,next.worldId).id,prior=merged.get(id);
        if(prior&&JSON.stringify(prior)!==JSON.stringify(row))return r.fail('IDENTITY_CONFLICT');
        merged.set(id,row);
      }
      if(next.coverage==='complete'&&merged.size!==next.records.length)return r.fail('COVERAGE_CONFLICT');
      if(view.closed||live.get(view.identity.purpose)!==view)return r.fail('VIEW_STALE');
      return openView({...next,records:[...merged.values()],evidenceRefs:[...new Set([...old.slice.evidenceRefs,...next.evidenceRefs])]},
        old.overlay,view.identity.purpose,signal);
    }catch(e){return r.fail(e instanceof Error&&e.message==='IDENTITY_CONFLICT'?e.message:'MATERIAL_INVALID');}
  }
  return {openView,supplement,dispose(){stopped=true;release();}};
}
