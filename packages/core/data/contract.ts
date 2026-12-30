import type {ContextHandle} from '../../../src/core/foundation/context';
import {diagnostic, type Result} from '../../../src/core/foundation/diagnostics';

export type Row = Record<string,unknown>;
export type Purpose = 'formal'|'edit'|'review'|'preview';
export interface Snapshot {
  contextRef:string;
  worldId:string;
  snapshotRef:string;
  worldVersion:number;
  sourceRef:string;
  scope:string;
}
export interface DataSlice extends Snapshot {
  format:'data.slice/1';
  coverage:'complete'|'partial'|'unknown';
  truncated:boolean;
  records:readonly Row[];
  evidenceRefs:readonly string[];
  nextCursor?:string;
}
export interface ViewIdentity extends Pick<Snapshot,'contextRef'|'worldId'|'snapshotRef'|'worldVersion'> {
  format:'data.view/1';
  purpose:Purpose;
  overlayRevision:number;
  overlayId?:string;
  coverageRef:string;
}
export type Binding = {context:ContextHandle; contextRef:string};
export interface Cancellation {
  readonly aborted:boolean;
  addEventListener(type:'abort', fn:()=>void):void;
  removeEventListener(type:'abort', fn:()=>void):void;
}

export const object=(v:unknown):v is Row=>!!v && typeof v==='object' && !Array.isArray(v);
export const text=(v:unknown):v is string=>typeof v==='string' && !!v.trim();
const natural=(v:unknown)=>Number.isSafeInteger(v) && Number(v)>=0 && !Object.is(v,-0);
const closed=(v:Row,keys:string[])=>Object.keys(v).every(k=>keys.includes(k));
const common=['format','contextRef','worldId','snapshotRef','worldVersion'];
const identity=(v:Row)=>text(v.contextRef)&&text(v.worldId)&&text(v.snapshotRef)&&natural(v.worldVersion);
export function isSlice(v:unknown):v is DataSlice {
  return object(v)&&v.format==='data.slice/1'&&identity(v)&&text(v.sourceRef)&&text(v.scope)
    &&closed(v,[...common,'sourceRef','scope','coverage','truncated','records','evidenceRefs','nextCursor'])
    &&(v.coverage==='partial'||v.coverage==='unknown'||v.coverage==='complete')
    &&typeof v.truncated==='boolean'&&Array.isArray(v.records)&&v.records.every(object)
    &&Array.isArray(v.evidenceRefs)&&v.evidenceRefs.every(text)
    &&(!('nextCursor' in v)||text(v.nextCursor))
    &&(v.coverage!=='complete'||(!v.truncated&&v.evidenceRefs.length>0&&!('nextCursor'in v)));
}
export function isViewIdentity(v:unknown):v is ViewIdentity {
  return object(v)&&v.format==='data.view/1'&&identity(v)&&text(v.coverageRef)
    &&closed(v,[...common,'purpose','overlayRevision','overlayId','coverageRef'])
    &&text(v.purpose)&&['formal','edit','review','preview'].includes(v.purpose)
    &&natural(v.overlayRevision)&&(v.overlayRevision===0?!('overlayId'in v):v.purpose!=='formal'&&text(v.overlayId));
}
export const sameSnapshot=(a:Snapshot,b:Snapshot)=>a.contextRef===b.contextRef && a.worldId===b.worldId
  && a.sourceRef===b.sourceRef && a.snapshotRef===b.snapshotRef && a.worldVersion===b.worldVersion && a.scope===b.scope;

/** Copy JSON at the exchange boundary. Never freeze the caller's document or execute its accessors. */
export function immutable<T>(value:T):T {
  function visit(v:unknown,depth:number):unknown {
    if(depth>128)throw Error('MATERIAL_INVALID');
    if(v===null||typeof v==='string'||typeof v==='boolean')return v;
    if(typeof v==='number'&&Number.isFinite(v)&&(!Number.isInteger(v)||Number.isSafeInteger(v))&&!Object.is(v,-0))return v;
    if(!v||typeof v!=='object')throw Error('MATERIAL_INVALID');
    const entries=Object.entries(Object.getOwnPropertyDescriptors(v)).filter(([,d])=>d.enumerable);
    if(entries.some(([,d])=>!('value'in d)))throw Error('MATERIAL_INVALID');
    if(Array.isArray(v)){
      if(entries.length!==v.length||entries.some(([k],i)=>k!==String(i)))throw Error('MATERIAL_INVALID');
      return Object.freeze(entries.map(([,d])=>visit(d.value,depth+1)));
    }
    if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error('MATERIAL_INVALID');
    return Object.freeze(Object.fromEntries(entries.map(([k,d])=>[k,visit(d.value,depth+1)])));
  }
  return visit(value,0) as T;
}

let sequence=0;
export function receipts(binding:Binding,module:'data.view'|'data.reader',operation:string,worldId?:string,viewRef?:string){
  const scope={module,operation,contextRef:binding.contextRef,...(text(worldId)?{worldId}:{}),...(viewRef?{viewRef}:{})};
  const base={format:'operation.result/1' as const,requestId:binding.context.instanceId+'/data/'+ ++sequence,
    scope,diagnostics:[],allowedOperations:[]};
  return {
    ok<T>(value:T):Result<T>{return {...base,status:'ok',value};},
    partial<T>(value:T):Result<T>{return {...base,status:'limited',value,allowedOperations:[module+'.'+operation],
      diagnostics:[{...diagnostic('COVERAGE_INCOMPLETE','/coverage','supply'),severity:'warning'}]};},
    missing(item:string):Result<never>{return {...base,status:'missing',missing:[item],diagnostics:[diagnostic('COVERAGE_INCOMPLETE','/coverage','supply')]};},
    fail(code:string):Result<never>{return {...base,status:code==='CANCELLED'?'cancelled':'unavailable',
      diagnostics:[diagnostic(code,'',code==='READ_TIMEOUT'?'retryRead':'rebind')]};},
  };
}
export function canUse(binding:Binding,worldId:string,operation:string){
  const c=binding.context;
  if(!text(binding.contextRef)||c.disposed||!text(worldId))return false;
  const support=c.describeCapabilities(operation);
  return support.status==='ok'&&support.allowedOperations.includes(operation)
    &&c.resolveWorld({by:'id',value:worldId},'read').status==='ok';
}
