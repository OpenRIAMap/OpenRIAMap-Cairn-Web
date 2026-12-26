import {equal,freeze,identifier,readJson,record} from '../core/configuration/material';
import type {ConfigPackageV3} from '../core/foundation/types';
import {createContext,type ContextHandle} from '../core/foundation/context';
import {mergeDocuments,type Choice} from './merge';

export type Config=ConfigPackageV3;
export type Address={projectId:string;environmentId:string;workspaceId:string};
export type Revision={config:Config;buffers:Record<string,string>;session?:unknown;resources:Record<string,string>};
export type Audit={generation:number;operation:string};
export type Candidate={generation:number;config:Config;scope:string[];audit:Audit[];resources:Record<string,string>};
export type Workspace=Address&Revision&{
  base:Config;generation:number;scope:string[];audit:Audit[];frozenCandidate?:Candidate;
  /** A legacy draft without its exact original cannot be auto-rebased. */
  baseUnknown?:boolean;
};
export type Validation={valid:boolean;issues:readonly unknown[]};
export type Validator=(config:Config,scope:readonly string[],resources:Readonly<Record<string,string>>)=>Validation;

export function addressKey(a:Address){
  const parts=[a.projectId,a.environmentId,a.workspaceId];
  if(!parts.every(identifier))throw Error('WORKSPACE_ADDRESS_INVALID');
  return JSON.stringify(parts);
}
export function nextToken(current:number,expected:number){
  if(current!==expected)throw Error('另一窗口已更新工作区，请保留当前页面并重新选择；未覆盖其他窗口的缓存。');
  if(!Number.isSafeInteger(current)||current<0||current>=Number.MAX_SAFE_INTEGER)throw Error('WORKSPACE_GENERATION_INVALID');
  return current+1;
}
export function copy<T>(v:T):T{return readJson(JSON.stringify(v)) as T;}
export function checkDocument(config:Config,projectId:string){
  if(!config||config.projectId!==projectId||!identifier(config.packageId)||config.schemaVersion!=='cairnmap.config-package.v3'||
      !Number.isSafeInteger(config.contractRevision)||!Number.isSafeInteger(config.revision)||config.revision<0||
      !Array.isArray(config.nodes)||!Array.isArray(config.workflows))throw Error('WORKSPACE_DOCUMENT_INVALID');
}
function checkHistory(history:Audit[],max:number){
  if(!Array.isArray(history))throw Error('WORKSPACE_HISTORY_INVALID');
  let previous=-1;
  for(const entry of history){
    if(!entry||!Number.isSafeInteger(entry.generation)||entry.generation<=previous||entry.generation>max||
      !identifier(entry.operation))throw Error('WORKSPACE_HISTORY_INVALID');
    previous=entry.generation;
  }
}
export function checked(w:Workspace){
  addressKey(w);
  checkDocument(w.base,w.projectId);checkDocument(w.config,w.projectId);
  if(!Number.isSafeInteger(w.generation)||w.generation<0||!Array.isArray(w.scope)||!w.scope.every(identifier)||
     new Set(w.scope).size!==w.scope.length||w.base.packageId!==w.config.packageId||
     (w.baseUnknown!==undefined&&typeof w.baseUnknown!=='boolean'))throw Error('WORKSPACE_INVALID');
  for(const map of [w.buffers,w.resources]){
    if(!record(map)||Object.entries(map).some(([k,v])=>!identifier(k)||typeof v!=='string'))throw Error('WORKSPACE_INPUT_INVALID');
  }
  checkHistory(w.audit,w.generation);
  const c=w.frozenCandidate;
  if(c!==undefined){
    if(!c||!Number.isSafeInteger(c.generation)||c.generation<0||c.generation>w.generation||!equal(c.scope,w.scope)||
       !record(c.resources)||!Object.values(c.resources).every(x=>typeof x==='string'))throw Error('CANDIDATE_INVALID');
    checkDocument(c.config,w.projectId);checkHistory(c.audit,c.generation);
    if(c.config.packageId!==w.base.packageId)throw Error('CANDIDATE_INVALID');
  }
  return freeze(w);
}
export function openWorkspace(address:Address,base:Config,scope:string[]=[]):Workspace{
  return checked(copy({projectId:address.projectId,environmentId:address.environmentId,workspaceId:address.workspaceId,
    base,config:base,generation:0,scope,buffers:{},resources:{},audit:[]}));
}
export function applyChange(w:Workspace,expected:number,patch:Partial<Revision>,operation='edit'):Workspace{
  const generation=nextToken(w.generation,expected);
  if(Object.keys(patch).some(k=>!['config','buffers','session','resources'].includes(k)))throw Error('WORKSPACE_CHANGE_INVALID');
  const next={...w,...copy(patch),generation,audit:[...w.audit,{generation,operation}]};
  if(next.config.contractRevision!==w.config.contractRevision)throw Error('MIGRATION_REQUIRED');
  return checked(next);
}
/** Owner-local history. Undo creates a new generation; it never rewinds the storage token. */
export function createEditor(initial:Workspace){
  let current=checked(copy(initial));
  const past:Workspace[]=[],future:Workspace[]=[];
  function move(from:Workspace[],to:Workspace[],name:string,expected:number){
    const previous=from[from.length-1];
    if(!previous)throw Error('HISTORY_EMPTY');
    const {config,buffers,resources,session}=previous;
    const next=applyChange(current,expected,{config,buffers,resources,session:session??null},name);
    from.pop();to.push(current);return current=next;
  }
  return {
    read:()=>current,
    applyChange(expected:number,change:Partial<Revision>){
      const next=applyChange(current,expected,change);
      future.length=0;past.push(current);return current=next;
    },
    undo:(expected:number)=>move(past,future,'undo',expected),
    redo:(expected:number)=>move(future,past,'redo',expected),
    exportCandidate(expected:number,validate:Validator){
      nextToken(current.generation,expected);
      return current=exportCandidate(current,validate);
    }
  };
}
export function exportDraft(w:Workspace){return copy({kind:'draft',config:w.config,buffers:w.buffers,session:w.session});}
export function exportRuntime(w:Workspace,validate:Validator):Config{
  if(Object.keys(w.buffers).length||w.session!=null)throw Error('UNFINISHED_INPUT');
  if(!validate(w.config,w.scope,w.resources).valid)throw Error('LOCAL_VALIDATION_FAILED');
  return copy(w.config);
}
export function exportCandidate(w:Workspace,validate:Validator):Workspace{
  const config=exportRuntime(w,validate);
  return checked({...w,frozenCandidate:{config,generation:w.generation,scope:w.scope,audit:w.audit,resources:w.resources}});
}
export function compare(w:Workspace,common:Config,remote:Config,validate:Validator,choices:Record<string,Choice>={}){
  if(w.baseUnknown||!equal(common,w.base))throw Error('COMMON_BASE_MISSING');
  checkDocument(remote,w.projectId);
  if(remote.packageId!==common.packageId||remote.revision<common.revision)throw Error('BASELINE_MISMATCH');
  if([w.config,remote].some(x=>x.contractRevision!==common.contractRevision))throw Error('MIGRATION_REQUIRED');
  const result=mergeDocuments(common,w.config,remote,choices);
  if(result.conflicts.length)return {...result,merged:undefined,validation:undefined};
  const merged=result.merged as Config;
  checkDocument(merged,w.projectId);
  const validation=validate(merged,w.scope,w.resources);
  return {...result,merged:validation.valid?merged:undefined,validation};
}
/** Any invalid or unresolved comparison stays a proposal. No mutation on reconnect. */
export function rebaseCopy(w:Workspace,common:Config,remote:Config,workspaceId:string,validate:Validator,choices:Record<string,Choice>={}){
  if(workspaceId===w.workspaceId)throw Error('COPY_REQUIRED');
  const {merged}=compare(w,common,remote,validate,choices);
  if(!merged)throw Error('MERGE_UNRESOLVED');
  const next=applyChange(w,w.generation,{config:merged},'rebase');
  return checked({...next,base:copy(remote),workspaceId});
}
export function migrateCopy(w:Workspace,workspaceId:string,target:number,transform:(source:Config,target:number)=>Config){
  if(workspaceId===w.workspaceId)throw Error('COPY_REQUIRED');
  const migrate=(doc:Config)=>{
    const result=doc.contractRevision===target?copy(doc):transform(copy(doc),target);
    if(result.contractRevision!==target||result.packageId!==doc.packageId||result.revision!==doc.revision)throw Error('MIGRATION_INVALID');
    return result;
  };
  const generation=nextToken(w.generation,w.generation);
  return checked({...w,workspaceId,generation,base:migrate(w.base),config:migrate(w.config),
    audit:[...w.audit,{generation,operation:'migration'}]});
}
export async function preview<T>(w:Workspace,operations:string[],run:(context:ContextHandle,config:Config)=>T|Promise<T>,now=0){
  const result=createContext({projectId:w.projectId,environmentId:'preview',locale:'zh-CN',hostApiVersion:'1.0.0',
    selection:operations},{clock:{now:()=>now},worlds:w.config.application?.worlds,supportedOperations:operations});
  if(result.status!=='ok')throw Error(result.diagnostics[0]?.code??'PREVIEW_UNAVAILABLE');
  try{return await run(result.value,w.config);}finally{result.value.dispose();}
}
