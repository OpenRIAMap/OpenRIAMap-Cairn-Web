import {pointer} from '../../../src/core/foundation/diagnostics';
import type {ConfigPackageV3} from '../../../src/core/foundation/types';
import {compareStableId} from '../foundation/values';
import {identifier,record,owns,keys,copy,equal} from './material';
import {moduleKey,type ModuleKey} from './modules';

export type Change = {op:'set'|'removeOverride'|'inherit'|'delete'|'replaceModule';targetId:string;
  path:string;value?:unknown;groupId?:string;afterId?:string};
export interface Patch {
  format:'config.patch/1';packageId:string;projectId:string;baseSha256:string;
  module:ModuleKey;scope:string;dependsOn:string[];operations:Change[];
}
export type Decisions = {
  /** Provided only for restored choices. A fresh explicit choice starts without basis. */
  basis?:Record<string,unknown>;
  items?:Record<string,string>;groups?:Record<string,string>;modules?:Partial<Record<ModuleKey,string>>;
};
export type Conflict = {path:string;reason:string;sources:string[];choices:Change[]};
type Write = {patch:Patch;change:Change;parts:string[];path:string};
export type PatchPolicy = {
  /** A non-project scope must be checked by its host against the resolved absolute address. */
  permits?:(scope:string,path:string)=>boolean;
  parent?:(config:ConfigPackageV3,path:string)=>unknown;
};
const forbidden=['__proto__','constructor','prototype'];
const stable=(item:unknown)=>record(item)?item.id??item.nodeId??item.fieldId??item.value:undefined;
function parse(path:string){
  if(!path)return [];
  if(!path.startsWith('/')||/~(?![01])/.test(path))throw Error('POINTER_INVALID');
  return path.slice(1).split('/').map(part=>part.replace(/~1/g,'/').replace(/~0/g,'~'));
}
function partition(module:ModuleKey,id:string,whole:boolean):string[] {
  switch(module){
    case 'settings':if(id==='map')return ['application'];break;
    case 'workflow':return whole&&id==='workflows'?['workflows']:['workflows',id];
    case 'display.rules':return whole&&id==='engine'?['engine']:['engine','renderTemplates',id];
    case 'navigation':if(id==='navigation')return ['application','navigation'];break;
    case 'configuration':
      if(whole&&['nodes','lookupTables','registries'].includes(id))return [id];
      if(id.startsWith('table:'))return ['lookupTables',id.slice(6)];
      return ['nodes',id];
  }
  throw Error('PARTITION_UNSUPPORTED');
}
export function isPatch(v:unknown):v is Patch {
  return record(v)&&keys(v,['format','packageId','projectId','baseSha256','module','scope','dependsOn','operations'])&&
    v.format==='config.patch/1'&&identifier(v.packageId)&&v.packageId!=='$base'&&identifier(v.projectId)&&
    identifier(v.baseSha256)&&/^[a-f0-9]{64}$/.test(v.baseSha256)&&identifier(v.scope)&&moduleKey(v.module)&&
    Array.isArray(v.dependsOn)&&v.dependsOn.every(identifier)&&new Set(v.dependsOn).size===v.dependsOn.length&&
    Array.isArray(v.operations)&&!!v.operations.length&&v.operations.every(op=>record(op)&&
      keys(op,['op','path','targetId'],['value','groupId','afterId'])&&identifier(op.targetId)&&typeof op.path==='string'&&
      (!owns(op,'groupId')||identifier(op.groupId))&&(!owns(op,'afterId')||identifier(op.afterId))&&
      identifier(op.op)&&['set','removeOverride','inherit','delete','replaceModule'].includes(op.op)&&
      owns(op,'value')===(op.op==='set'||op.op==='replaceModule'));
}
function position(list:unknown[],id:string){
  const index=list.findIndex(item=>stable(item)===id);
  if(index<0||list.some((item,i)=>i!==index&&stable(item)===id))throw Error('TARGET_NOT_UNIQUE');
  return index;
}
function at(root:unknown,path:string[]):unknown {
  let node=root;
  for(const id of path){
    if(Array.isArray(node))node=node[position(node,id)];
    else if(record(node)&&owns(node,id))node=node[id];
    else throw Error('TARGET_MISSING');
  }
  return node;
}
const same=(a:Write,b:Write)=>(a===b||a.change.op!=='replaceModule')&&a.path===b.path&&a.change.op===b.change.op&&
  a.change.afterId===b.change.afterId&&equal(a.change.value,b.change.value);
const contains=(a:string,b:string)=>a===b||b.startsWith(a+'/');
const replacement=(w:Write)=>w.change.op==='replaceModule';

function writes(patches:Patch[],config:ConfigPackageV3,sha:string,policy:PatchPolicy){
  const packages=new Map<string,Patch>(),output:Write[]=[];
  for(const patch of patches){
    if(!isPatch(patch))throw Error('PATCH_INVALID');
    if(patch.projectId!==config.projectId||patch.baseSha256!==sha)throw Error('PATCH_BASE_MISMATCH');
    if(packages.has(patch.packageId))throw Error('PACKAGE_DUPLICATE');
    packages.set(patch.packageId,patch);
    const local=new Map<string,Write>();
    for(const change of patch.operations){
      const whole=change.op==='replaceModule';
      if(whole&&(change.path||patch.operations.length!==1))throw Error('REPLACEMENT_INVALID');
      const parts=[...partition(patch.module,change.targetId,whole),...parse(change.path)];
      const path=pointer(...parts);
      if(parts.some(k=>!k||forbidden.includes(k)))throw Error('POINTER_INVALID');
      if(patch.scope!=='project'&&!policy.permits?.(patch.scope,path))throw Error('SCOPE_MISMATCH');
      if(change.op==='removeOverride'){local.delete(path);continue;}
      if(local.has(path))throw Error('DUPLICATE_WRITE');
      local.set(path,{patch,change,parts,path});
    }
    output.push(...local.values());
  }
  const done=new Set<string>();
  function walk(id:string,chain:string[]){
    if(chain.includes(id))throw Error('DEPENDENCY_CYCLE');
    if(done.has(id))return;
    const p=packages.get(id);
    if(!p)throw Error('DEPENDENCY_MISSING');
    for(const dep of p.dependsOn)walk(dep,[...chain,id]);
    done.add(id);
  }
  for(const key of packages.keys())walk(key,[]);
  const all=output.sort((a,b)=>Number(replacement(b))-Number(replacement(a))||
    compareStableId(a.path,b.path)||compareStableId(a.patch.packageId,b.patch.packageId));
  return {all,packages};
}

// A decision is portable only together with the inputs which justified it.
// Store JSON values, not object identities or timestamps from the host.
function basisFor(config:ConfigPackageV3,all:Write[],items:Write[],implementation:Record<string,string>,policy:PatchPolicy){
  const relevant=new Set(items);
  for(const w of relevant)for(const v of all){
    if(w.patch.dependsOn.includes(v.patch.packageId)||
      (w.patch===v.patch&&w.change.groupId&&w.change.groupId===v.change.groupId)||
      (w.change.afterId&&pointer(...w.parts.slice(0,-1),w.change.afterId)===v.path))relevant.add(v);
  }
  return all.filter(w=>relevant.has(w)).map(w=>{
    const {packageId,module,scope,dependsOn}=w.patch;
    const parent=at(config,w.parts.slice(0,-1)),key=w.parts[w.parts.length-1];
    const value=record(parent)&&!owns(parent,key)?undefined:at(config,w.parts);
    return {packageId,module,scope,dependsOn,implementation:implementation[module]??null,path:w.path,
      change:w.change,base:value===undefined?[]:[value],
      inherited:w.change.op==='inherit'?[policy.parent?.(config,w.path)??null]:[]};
  });
}

function select({all,packages}:ReturnType<typeof writes>,decisions:Decisions,config:ConfigPackageV3,implementation:Record<string,string>,policy:PatchPolicy){
  const conflicts:Conflict[]=[],skip=new Set<Write>();
  const basis:Record<string,unknown>=Object.create(null);
  const promises=new Set<Write>();
  function discard(w:Write){
    for(const item of all)if(item===w||w.change.groupId&&item.patch===w.patch&&item.change.groupId===w.change.groupId)skip.add(item);
  }
  const overlaps=(a:Write,b:Write)=>contains(a.path,b.path)||contains(b.path,a.path);
  const conflict=(path:string,reason:string,items:Write[])=>{
    conflicts.push({path,reason,sources:items.map(w=>w.patch.packageId),choices:items.map(w=>w.change)});
    items.forEach(discard);
  };
  // Resolve explicit decisions against the original writes. A group withdrawn
  // at another path must not erase either the intent or its review evidence.
  const explicit=new Map<string,Set<string>>();
  function request(path:string,source:string){
    if(!explicit.has(path))explicit.set(path,new Set());
    explicit.get(path)!.add(source);
  }
  for(const [path,source] of Object.entries(decisions.items??{}))request(path,source);
  for(const w of all){
    const source=w.change.groupId&&decisions.groups?.[w.change.groupId];
    if(identifier(source)&&(source==='$base'||all.some(x=>x.patch.packageId===source&&overlaps(w,x))))
      request(w.path,source);
  }
  const overlay=(a:Write,b:Write)=>replacement(a)&&!replacement(b)&&
    b.patch.dependsOn.includes(a.patch.packageId)&&a.path!==b.path;
  function resolve(path:string,items:Write[],preferred:string|undefined){
    const winner=items.find(w=>w.path===path&&w.patch.packageId===preferred)??
      items.find(w=>w.patch.packageId===preferred);
    // A package ID cannot distinguish two overlapping writes inside that package.
    if(winner&&items.some(w=>w!==winner&&w.patch===winner.patch&&overlaps(winner,w))){
      conflict(path,'overlap',items);
      return;
    }
    if(!winner&&preferred!=='$base'){
      const withdrawn=preferred!==undefined&&decisions.basis!==undefined;
      conflict(path,withdrawn?'review-required':items.some(replacement)?'replacement':'overlap',items);
      return;
    }
    const evidence={preferred,inputs:basisFor(config,all,items,implementation,policy)};
    if(decisions.basis&&!equal(decisions.basis[path],evidence)){
      conflict(path,'review-required',items);
      return;
    }
    basis[path]=evidence;
    if(winner)promises.add(winner);
    // Keeping the base excludes every overlapping write, including an ancestor.
    // A concrete descendant can instead coexist with independent siblings and
    // with the full replacement it explicitly depends on.
    for(const item of items)if(!winner||overlaps(winner,item)&&!same(winner,item)&&
      !overlay(winner,item)&&!overlay(item,winner))discard(item);
  }
  for(const path of [...explicit.keys()].sort(compareStableId)){
    const items=all.filter(w=>contains(path,w.path)||contains(w.path,path));
    const sources=explicit.get(path)!;
    if(sources.size!==1){
      conflict(path,'incompatible-choices',items);
      continue;
    }
    const [source]=sources;
    // Dormant sources do not participate. A loaded package that retracts its
    // write (removeOverride) still needs review, even with no writers left.
    if(source==='$base'&&items.length===0)continue;
    if(source!=='$base'&&!packages.has(source))continue;
    resolve(path,items,source);
  }
  // A module preference is only a tie-breaker, not a command to remove
  // unrelated singleton writes in that module.
  for(let i=0;i<all.length;i++){
    const a=all[i];
    if(skip.has(a))continue;
    const competing=all.slice(i+1).filter(b=>!skip.has(b)&&overlaps(a,b)&&!overlay(a,b));
    if(!competing.some(b=>!same(a,b)))continue;
    const items=[a,...competing];
    const preferred=items.every(w=>w.patch===a.patch)?undefined:decisions.modules?.[a.patch.module];
    resolve(a.path,items,preferred);
  }
  // A group can withdraw an earlier winner or pre-empt a later explicit choice.
  for(const w of all){
    if(!skip.has(w)||conflicts.some(c=>c.path===w.path))continue;
    const id=w.patch.packageId;
    if(promises.has(w)||decisions.items?.[w.path]===id||w.change.groupId&&decisions.groups?.[w.change.groupId]===id){
      conflict(w.path,'incompatible-choices',all.filter(x=>overlaps(w,x)||!!w.change.groupId&&x.patch===w.patch&&x.change.groupId===w.change.groupId));
    }
  }
  const selected=all.filter(w=>!skip.has(w));
  for(const w of selected)for(const id of w.patch.dependsOn){
    if(all.some(x=>x.patch.packageId===id&&skip.has(x)))throw Error('PATCH_DEPENDENCY_DISABLED');
  }
  return {selected,conflicts,basis};
}

function update(config:ConfigPackageV3,w:Write,policy:PatchPolicy){
  const {parts,path,change}=w;
  const parent=at(config,parts.slice(0,-1)),key=parts[parts.length-1];
  const value=change.op==='inherit'?policy.parent?.(config,path):change.value;
  if(change.op==='inherit'&&value===undefined)throw Error('PARENT_REQUIRED');
  if(Array.isArray(parent)){
    const index=position(parent,key);
    if(change.op==='delete')parent.splice(index,1);
    else{
      if(stable(value)!==key)throw Error('TARGET_ID_CHANGED');
      parent[index]=copy(value);
    }
  }else if(record(parent)){
    if(['id','nodeId','fieldId'].includes(key)&&owns(parent,key)&&parent[key]!==value)throw Error('TARGET_ID_CHANGED');
    if(change.op==='delete'){
      if(!owns(parent,key))throw Error('TARGET_MISSING');
      delete parent[key];
    }else{
      if(!owns(parent,key)&&parts.length===1)throw Error('TARGET_MISSING');
      parent[key]=copy(value);
    }
  }else throw Error('TARGET_MISSING');
}

function reorder(config:ConfigPackageV3,selected:Write[]){
  const ordered=new Set<string>(),visiting=new Set<string>();
  function move(w:Write){
    const {change,parts,path}=w;
    if(!change.afterId||ordered.has(path))return;
    if(visiting.has(path))throw Error('ORDER_CYCLE');
    visiting.add(path);
    const prefix=parts.slice(0,-1),list=at(config,prefix);
    if(!Array.isArray(list)||change.op==='delete')throw Error('ORDER_INVALID');
    const predecessor=selected.find(item=>item.path===pointer(...prefix,change.afterId!));
    if(predecessor)move(predecessor);
    const [item]=list.splice(position(list,parts[parts.length-1]),1);
    list.splice(position(list,change.afterId)+1,0,item);
    visiting.delete(path);ordered.add(path);
  }
  for(const w of selected)move(w);
}

export function compose(config:ConfigPackageV3,sha:string,patches:Patch[],decisions:Decisions,policy:PatchPolicy,implementation:Record<string,string>={}){
  const inputs=writes(patches,config,sha,policy);
  const {selected,conflicts,basis}=select(inputs,decisions,config,implementation,policy);
  // A conflict is a preview, never an instruction to apply a half-selected group.
  if(conflicts.length && conflicts.some(item=>item.reason==='replacement')){
    return {effective:config,provenance:Object.create(null) as Record<string,string[]>,conflicts};
  }
  const effective=selected.length?copy(config):config;
  const provenance:Record<string,string[]>=Object.create(null);
  for(const w of selected){
    if(!provenance[w.path]){
      update(effective,w,policy);
      provenance[w.path]=[];
    }
    provenance[w.path].push(w.patch.packageId);
  }
  try{reorder(effective,selected);}
  catch(error){
    if(!(error instanceof Error)||error.message!=='ORDER_CYCLE')throw error;
    const ordered=selected.filter(w=>w.change.afterId);
    conflicts.push({reason:'order',path:pointer(...ordered[0].parts.slice(0,-1)),
      sources:ordered.map(w=>w.patch.packageId),choices:ordered.map(w=>w.change)});
    return {effective:config,provenance:Object.create(null) as Record<string,string[]>,conflicts};
  }
  return {effective,provenance,conflicts,basis};
}
