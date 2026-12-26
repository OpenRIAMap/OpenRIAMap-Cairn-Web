import type {ConfigPackageV3} from '../foundation/types';
import type {ContextHandle} from '../foundation/context';
import type {Scope} from './inspection';

// Bound to the lifetime of the actual handle, not an externally supplied contextRef.
const limits=new WeakMap<ContextHandle,{scope:Scope;config:ConfigPackageV3}>();
export function bindWorkflowScope(context:ContextHandle,scope:Scope,config:ConfigPackageV3){
  if(limits.has(context))throw Error('BINDING_INVALID');
  limits.set(context,{scope,config});
}
export function enabled(config:ConfigPackageV3,world:string,id:string,intent?:'edit'|'create'){
  const flow=config.workflows.find(f=>f.id===id);
  if(!flow)return false;
  const editor=flow.editor?.dedicated||flow.external?.purpose==='edit';
  if(intent==='edit'||editor)return intent!=='create';
  return config.contractRevision<18||!!config.application?.workflowAvailability?.[world]?.includes(id);
}
export function inScope(context:ContextHandle,op:string,world:string,id:string,intent:'edit'|'create'){
  const limit=limits.get(context);
  if(!limit)return true;
  const {scope,config}=limit,ids=scope.objects[op];
  return (!scope.worldIds.length||scope.worldIds.includes(world))&&(!ids?.length||ids.includes(id))&&enabled(config,world,id,intent);
}
