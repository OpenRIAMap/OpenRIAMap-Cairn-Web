import {classificationContains} from '../foundation/classificationScope';
import type {ClassificationPath, ConfigPackageV3, GeometryKind, WorkflowOutput, GeometryProfile} from '../foundation/types';
import {classificationPathKey, pathMatchesScope, pathDepth, inheritedValue, nodeMatchesPath} from './classification';

function hasCategoryNode(c:ConfigPackageV3,p:ClassificationPath){return c.nodes.some(n=>same(n.path,p));}
function hasDescendants(c:ConfigPackageV3,p:ClassificationPath){return c.nodes.some(n=>pathDepth(n.path)>pathDepth(p)&&pathMatchesScope(n.path,p));}
function profile(c:ConfigPackageV3,path:ClassificationPath,type:GeometryKind){
  const nodes=c.nodes.filter(n=>nodeMatchesPath(n,path)).sort((a,b)=>pathDepth(a.path)-pathDepth(b.path));
  const selected=inheritedValue(c,nodes,'display',n=>n.geometryType);
  return selected && selected!==type ? undefined : inheritedValue(c,nodes,'display',n=>n.geometryProfiles[type]);
}

export type ClassificationGroupRow = {id:string;paths:ClassificationPath[];filtered:number;error?:string};
export type ClassificationGroupResult = {paths:ClassificationPath[];rows:ClassificationGroupRow[]};
const cache=new WeakMap<ConfigPackageV3,WeakMap<WorkflowOutput,ClassificationGroupResult>>();
const levels=['class','kind','skind','skind2'] as const;
const continuous=(path:ClassificationPath)=>Boolean(path?.class)&&levels.every((key,index)=>!path[key]||levels.slice(0,index).every(parent=>Boolean(path[parent])));
export const same=(a:ClassificationPath,b:ClassificationPath)=>classificationPathKey(a)===classificationPathKey(b);

/** Legacy scopes retain terminal-only semantics; c15 never invents a first scope. */
export function resolveGroup(config:ConfigPackageV3,output:WorkflowOutput,resolveGeometryProfile:(c:ConfigPackageV3,p:ClassificationPath,t:GeometryKind)=>GeometryProfile|undefined=profile):ClassificationGroupResult {
  const prior=Object.isFrozen(config)?cache.get(config)?.get(output):undefined;if(prior)return prior;
  const selectors=config.contractRevision>=15?output.classificationGroup?.selectors??[]:output.classification?[{id:'legacy',mode:'leafDescendants' as const,path:output.classification}]:[];
  const rows:ClassificationGroupRow[]=selectors.map(selector=>{
    if(!continuous(selector.path)||!hasCategoryNode(config,selector.path))return {id:selector.id,paths:[],filtered:0,error:'分类路径不存在或不连续。'};
    if(config.contractRevision>=18&&(selector.mode==='self'&&selector.condition!==undefined||selector.condition!==undefined&&!['include','exclude'].includes(selector.condition)))return {id:selector.id,paths:[],filtered:0,error:'分类条件与指定方式不兼容。'};
    if(!['self','leafDescendants'].includes(selector.mode))return {id:selector.id,paths:[],filtered:0,error:'分类指定方式无效。'};
    const expanded=selector.mode==='self'?[selector.path]:config.nodes.filter(node=>pathMatchesScope(node.path,selector.path)&&!hasDescendants(config,node.path)).map(node=>node.path);
    const paths=expanded.filter(path=>resolveGeometryProfile(config,path,output.geometry.selected)?.enabled);
    return {id:selector.id,paths,filtered:expanded.length-paths.length,...(!paths.length&&selector.condition!=='exclude'?{error:'此行没有启用固定绘制类型的可选分类。'}:{})};
  });
  const excluded=selectors.filter(row=>row.mode==='leafDescendants'&&row.condition==='exclude');
  const paths=[...new Map(rows.flatMap((row,index)=>selectors[index].condition==='exclude'?[]:row.paths.filter(path=>selectors[index].mode==='self'||!excluded.some(negative=>classificationContains(negative.path,path)))).map(path=>[classificationPathKey(path),path])).values()];
  const result={paths,rows};if(!Object.isFrozen(config))return result;let outputs=cache.get(config);if(!outputs){outputs=new WeakMap();cache.set(config,outputs);}outputs.set(output,result);return result;
}
