import {diagnostic,type Result} from '../../../src/core/foundation/diagnostics';
import type {ContextHandle} from '../../../src/core/foundation/context';
export interface Binding {context:ContextHandle;contextRef:string;worldId:string}
let serial=0;
export function reply(module:'display.rules'|'display.layout',operation:string,contextRef:string,worldId?:string){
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

export function permitted({context,worldId,contextRef}:Binding, action:string) {
  if(context.disposed || !text(contextRef) || !text(worldId)) return false;
  return context.describeCapabilities(action).allowedOperations.includes(action) &&
    context.resolveWorld({by:'id',value:worldId},'read').status==='ok';
}
