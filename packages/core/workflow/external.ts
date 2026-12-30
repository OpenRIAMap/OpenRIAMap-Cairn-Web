import {inScope} from '../foundation/workflowAvailability';
import type {Result} from '../../../src/core/foundation/diagnostics';
import {copy,freeze} from '../configuration/material';
import {reply,permitted,text,instant,type Binding,type Intent,type RecordData,type Task} from '../../../src/core/workflow/operation';

export type Level='L0'|'L1'|'L2'|'L3';
export type Direction='send'|'receive'|'takeover';
export interface Support {
  flowRef:string;intent:Intent;implementationId:string;stateFormat:string;
  levels:Partial<Record<Direction,readonly Level[]>>;
}
export interface Request {
  task:Task;direction:Direction;level:Level;input:RecordData;
}
export interface Checkpoint {implementationId:string;stateFormat:string;state:RecordData}
export type ExternalStep=
  | {kind:'next';pending:string[];partText?:string;revision?:number;replay?:boolean}
  | {kind:'checkpoint';state:RecordData}
  | {kind:'candidate';records:RecordData[];outputIds?:string[]};
export interface Implementation extends Support {
  invoke(request:Request):ExternalStep;
  resume(state:RecordData,request:Request):ExternalStep;
  dispose?():void;
}
// Only the embedding application supplies implementations, never a document.
export function createExternal(binding:Binding,plugins:Implementation[],validate:(request:Request,rows:RecordData[])=>boolean){
  const registered=new Map<string,Implementation>();
  const key=(flow:string,intent:Intent)=>JSON.stringify([flow,intent]);
  for(const plugin of plugins){
    const k=key(plugin.flowRef,plugin.intent);
    if(registered.has(k)||![plugin.flowRef,plugin.implementationId,plugin.stateFormat].every(text))throw Error('IMPLEMENTATION_CONFLICT');
    registered.set(k,plugin);
  }
  let stopped=false;
  const release=binding.context.onDispose(()=>{
    stopped=true;
    for(const plugin of registered.values())try{plugin.dispose?.();}catch{/* Release the remaining host implementations too. */}
    registered.clear();
  });
  function describeSupport(flowRef:string,intent:Intent,direction:Direction):Result<Omit<Support,"levels">&{direction:Direction;levels:Level[]}>{
    const r=reply('workflow.external','describeSupport',binding.contextRef,binding.worldId);
    const plugin=registered.get(key(flowRef,intent));
    if(stopped||!plugin||!inScope(binding.context,'workflow.external.describeSupport',binding.worldId,flowRef,intent)||!permitted(binding,'workflow.external.describeSupport',intent))return r.fail('EXTERNAL_STATE_UNSUPPORTED');
    return r.ok({flowRef,intent,direction,implementationId:plugin.implementationId,stateFormat:plugin.stateFormat,
      levels:[...(plugin.levels[direction]??[])]});
  }
  function call(req:Request,op:'resume'|'invoke',saved?:Checkpoint):Result<ExternalStep>{
    const r=reply('workflow.external',op,binding.contextRef,binding.worldId);
    try{
      const request=freeze(copy(req));
      const {task,direction,level}=request;
      const impl=registered.get(key(task.flowRef,task.intent));
      if(stopped||!impl||!inScope(binding.context,'workflow.external.'+op,binding.worldId,task.flowRef,task.intent)||!permitted(binding,'workflow.external.'+op,task.intent)||
        !impl.levels[direction]?.includes(level)||!text(task.taskId)||!text(task.locale)||!instant(task.evaluationTime)||
        task.contextRef!==binding.contextRef||task.worldId!==binding.worldId||
        (task.intent==='edit'&&!task.originalRefs?.length))return r.fail('EXTERNAL_STATE_UNSUPPORTED');
      if(op==='resume'&&(!saved||saved.implementationId!==impl.implementationId||saved.stateFormat!==impl.stateFormat||
          direction!=='takeover'||!['L2','L3'].includes(level)))return r.fail('EXTERNAL_STATE_UNSUPPORTED');
      if(op==='invoke'&&direction==='takeover')return r.fail('EXTERNAL_STATE_UNSUPPORTED');
      const step=freeze(copy(saved?impl.resume(freeze(copy(saved.state)),request):impl.invoke(request)));
      if(stopped)return r.fail('CANCELLED');
      if(!['candidate','checkpoint','next'].includes(step.kind))return r.fail('EXTERNAL_RESULT_INVALID');
      if(step.kind==='candidate'&&(!step.records.length||!validate(request,step.records)))return r.fail('DEPENDENCY_MISSING');
      return r.ok(step);
    }catch(e){return r.fail('EXTERNAL_STATE_UNSUPPORTED',String(e));}
  }
  return {describeSupport,invoke:(request:Request)=>call(request,'invoke'),
    resume:(saved:Checkpoint,request:Request)=>call(request,'resume',saved),dispose:release};
}

export function registeredComponent<K extends string,T>(registry:Partial<Record<K,T>>,name:K):T|undefined{
  return Object.prototype.hasOwnProperty.call(registry,name)?registry[name]:undefined;
}
