import type {ConfigPackageV3} from './types';
export type PreviewPatch={key:keyof ConfigPackageV3;value:unknown}|{key:'nodes';index:number;value:ConfigPackageV3['nodes'][number]};
/** Immutable editor checkpoints permit reference-based dirty-region discovery. */
export function previewPatches(previous:ConfigPackageV3,next:ConfigPackageV3):PreviewPatch[]{
  const result:PreviewPatch[]=[];
  for(const key of new Set([...Object.keys(previous),...Object.keys(next)]) as Set<keyof ConfigPackageV3>){
    if(previous[key]===next[key])continue;
    if(key==='nodes'&&previous.nodes.length===next.nodes.length&&previous.nodes.every((node,i)=>node.nodeId===next.nodes[i].nodeId)){
      next.nodes.forEach((node,index)=>{if(previous.nodes[index]!==node)result.push({key,index,value:node});});
    }else result.push({key,value:next[key]});
  }
  return result;
}
export function applyPreviewPatches(config:ConfigPackageV3,patches:PreviewPatch[]):ConfigPackageV3{
  const next={...config};
  for(const patch of patches){if('index' in patch){if(next.nodes===config.nodes)next.nodes=[...config.nodes];next.nodes[patch.index]=patch.value;}
    else (next as unknown as Record<string,unknown>)[patch.key]=patch.value;}
  return next;
}
