import type {ConfigPackageV3} from '../../../src/core/foundation/types';
import type {ContextHandle} from '../../../src/core/foundation/context';
type Scope={objects:Record<string,string[]>;worldIds:string[]};
type Permit=(op:string,world:string,id:string,intent:'edit'|'create')=>boolean;

// The capability lives on this generation of the context, including when the
// configuration and workflow entry points are bundled separately.
export function bindWorkflowScope(context:ContextHandle,scope:Scope,config:ConfigPackageV3):ContextHandle{
  const allowsWorkflow:Permit=(op,world,id,intent)=>{
    const ids=scope.objects[op];
    return (!scope.worldIds.length||scope.worldIds.includes(world))&&(!ids?.length||ids.includes(id))&&
      enabled(config,world,id,intent);
  };
  const handle=Object.create(Object.getPrototypeOf(context),Object.getOwnPropertyDescriptors(context));
  return Object.freeze(Object.defineProperty(handle,'allowsWorkflow',{value:allowsWorkflow}));
}
export function enabled(config:ConfigPackageV3,world:string,id:string,intent?:'edit'|'create'){
  const flow=config.workflows.find(f=>f.id===id);
  if(!flow||!config.application?.worlds.some(w=>w.enabled&&w.id===world))return false;
  const editor=flow.editor?.dedicated||flow.external?.purpose==='edit';
  if(editor)return intent!=='create';
  if(intent==='edit')return flow.mode!=='external';
  return config.contractRevision<18||!!config.application?.workflowAvailability?.[world]?.includes(id);
}
export function inScope(context:ContextHandle,op:string,world:string,id:string,intent:'edit'|'create'){
  const handle=context as ContextHandle&{allowsWorkflow?:Permit};
  return !context.disposed&&(handle.allowsWorkflow?.(op,world,id,intent)??true);
}
