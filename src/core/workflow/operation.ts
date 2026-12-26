import {diagnostic,type Result} from '../foundation/diagnostics';
import type {ContextHandle} from '../foundation/context';
export type Intent='create'|'edit';
export interface Binding {context:ContextHandle;contextRef:string;worldId:string}
export interface Task {
  taskId:string;flowRef:string;intent:Intent;contextRef:string;worldId:string;locale:string;evaluationTime:string;
  originalRefs?:string[];
}
export type RecordData=Record<string,unknown>;
export interface Issue {message:string;stepId?:string;controlId?:string}
let serial=0;
export function reply(module:'workflow'|'workflow.external'|'workflow.session',operation:string,contextRef:string,worldId?:string){
  const name=module+'.'+operation;
  const base={format:'operation.result/1' as const,requestId:name+'/'+ ++serial,
    scope:{module,operation,contextRef,...(worldId?{worldId}:{})},diagnostics:[],allowedOperations:[]};
  return {
    ok<T>(value:T):Result<T>{return {...base,status:'ok',value,allowedOperations:[name]};},
    limited<T>(value:T,code:string):Result<T>{return {...base,status:'limited',value,
      diagnostics:[{...diagnostic(code,'','supply'),severity:'warning'}],allowedOperations:[name]};},
    fail(code:string,detail?:string):Result<never>{return {...base,status:code==='CANCELLED'?'cancelled':'unavailable',
      diagnostics:[{...diagnostic(code,'','review'),...(detail?{params:{detail}}:{})}]};},
    missing(code:string,items:string[]):Result<never>{return {...base,status:'missing',missing:items,
      diagnostics:[diagnostic(code,'','supply')]};},
  };
}
export const text=(v:unknown):v is string=>typeof v==='string'&&Boolean(v.trim());
export function instant(v:unknown):v is string{
  return text(v)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
}
export function permitted(binding:Binding,action:string,intent:Intent){
  const {context,worldId,contextRef}=binding;
  if(context.disposed||!text(contextRef)||!text(worldId)||!['create','edit'].includes(intent))return false;
  const caps=context.describeCapabilities(action);
  return caps.status==='ok'&&caps.allowedOperations.includes(action)&&
    context.resolveWorld({by:'id',value:worldId},intent==='create'?'capture':'edit').status==='ok';
}
