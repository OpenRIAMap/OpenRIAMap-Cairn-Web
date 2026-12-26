import type {ConfigPackageV3} from '../foundation/types';
import {supportsContract} from '../foundation/contract';

export type Base = Pick<ConfigPackageV3,'projectId'|'revision'|'contractRevision'> & {
  text?:string; configRef?:string; configSha256:string; packageId?:string; releaseId?:string; manifestSha256?:string;
};
export type RecordValue = Record<string,unknown>;
export const record = (v:unknown):v is RecordValue => !!v && typeof v==='object' && !Array.isArray(v);
export const identifier = (v:unknown):v is string => typeof v==='string' && v.length>0;
export const digest = (v:unknown):v is string => typeof v==='string' && /^[0-9a-f]{64}$/.test(v);
export const owns = (o:object,k:string) => Object.prototype.hasOwnProperty.call(o,k);
export function keys(o:RecordValue, required:string[], optional:string[]=[]){
  return required.every(k=>owns(o,k)) && Object.keys(o).every(k=>required.includes(k)||optional.includes(k));
}
export function freeze<T>(value:T):T {
  if(value && typeof value==='object' && !Object.isFrozen(value)){
    for(const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}
export function equal(a:unknown,b:unknown):boolean {
  if(a===b)return true;
  if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
  return record(a)&&record(b)&&Object.keys(a).length===Object.keys(b).length&&
    Object.keys(a).every(k=>owns(b,k)&&equal(a[k],b[k]));
}

/** JSON.parse validates the grammar but silently overwrites duplicate keys.
 * Scan the original tokens (including escaped keys) before any material is trusted. */
export function readJson(text:string):unknown {
  const value:unknown=JSON.parse(text);
  const stack:Set<string>[]=[];
  // JSON.parse already checked escapes. Do not backtrack over an entire embedded
  // configuration string: a portable workspace may contain several MiB of quotes.
  const tokens=/"|[{}[\]]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  let m:RegExpExecArray|null;
  while((m=tokens.exec(text))){
    let token=m[0];
    if(token==='"'){
      let i=tokens.lastIndex;
      while(i<text.length&&text[i]!=='"')i+=text.charCodeAt(i)===92?2:1;
      tokens.lastIndex=i+1;
      token=text.slice(m.index,i+1);
    }
    if(token==='{'||token==='['){
      if(stack.length>=256)throw Error('JSON_TOO_DEEP');
      stack.push(new Set());
    }else if(token==='}'||token===']')stack.pop();
    else if(token[0]==='"'){
      let i=tokens.lastIndex;
      while(i<text.length&&text.charCodeAt(i)<=32)i++;
      if(text[i]===':'){
        const name=token.includes('\\')?JSON.parse(token):token.slice(1,-1);
        const names=stack[stack.length-1];
        if(names.has(name))throw Error('DUPLICATE_JSON_KEY');
        names.add(name);
      }
    }else{
      const n=Number(token);
      if(!Number.isFinite(n)||Object.is(n,-0)||(Number.isInteger(n)&&!Number.isSafeInteger(n)))throw Error('NUMBER_INVALID');
    }
  }
  return value;
}

/** Called after the host has verified the exact UTF-8 byte digest. No migration on read. */
export function decodeConfiguration(text:string, base:Omit<Base,'text'>):ConfigPackageV3 {
  const config=readJson(text);
  if(!record(config)||config.schemaVersion!=='cairnmap.config-package.v3'||
    !identifier(config.packageId)||!identifier(base.projectId)||!digest(base.configSha256)||
    (base.manifestSha256!==undefined&&!digest(base.manifestSha256))||
    !Number.isSafeInteger(base.revision)||base.revision<0||
    config.projectId!==base.projectId||config.revision!==base.revision||
    config.contractRevision!==base.contractRevision||base.packageId!==undefined&&config.packageId!==base.packageId)
    throw Error('CONFIG_IDENTITY_MISMATCH');
  if(!supportsContract('native',base.contractRevision))throw Error('CONTRACT_UNSUPPORTED');
  return config as ConfigPackageV3;
}

export function copy<T>(value:T):T {
  return readJson(JSON.stringify(value,(_k,v)=>{
    if(typeof v==='number'&&(!Number.isFinite(v)||Object.is(v,-0))||['undefined','function','symbol','bigint'].includes(typeof v))
      throw Error('NON_JSON_VALUE');
    return v;
  })) as T;
}
