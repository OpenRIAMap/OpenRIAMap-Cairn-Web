import type {ConfigPackageV3, MountedFeatureRecord} from './types';

export type DataPath = Array<string | number>;
const unsafe=new Set(['__proto__','prototype','constructor']);
export function parseFieldPath(path:string):Array<string|number|'*'> {
  if(!path || path.length>1024)throw Error('字段路径为空或过长。');
  const parts=path.replace(/\[(\*|\d+)\]/g,'.$1').split('.');
  if(parts.some(p=>!p||unsafe.has(p)||p!=='*'&&!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(p)&&!/^\d+$/.test(p)))throw Error('字段路径不安全或格式无效：'+path);
  return parts.map(p=>/^\d+$/.test(p)?Number(p):p);
}
export const formatDataPath=(parts:DataPath)=>parts.map((p,i)=>typeof p==='number'?`[${p}]`:(i?'.':'')+p).join('');
export const wildcardPath=(parts:DataPath)=>parts.map((p,i)=>typeof p==='number'?'[*]':(i?'.':'')+p).join('');
export function rawFieldValue(record:unknown,path:string):unknown {
  const tokens=parseFieldPath(path);
  const walk=(value:unknown,at:number):unknown=>{
    if(at===tokens.length)return value;
    const token=tokens[at];
    if(token==='*')return Array.isArray(value)?value.map(v=>walk(v,at+1)):undefined;
    return value&&typeof value==='object'?walk((value as Record<string|number,unknown>)[token],at+1):undefined;
  };
  return walk(record,0);
}
export function setRawFieldValue(record:Record<string,unknown>,path:DataPath,value:unknown):void {
  if(!path.length||path.some(p=>typeof p==='string'&&unsafe.has(p)))throw Error('无效补丁路径。');
  let node:any=record;
  for(let i=0;i<path.length-1;i++) {
    const key=path[i];
    if(!node||typeof node!=='object'||!Object.prototype.hasOwnProperty.call(node,key))throw Error('引用补丁路径已经改变。');
    node=node[key];
  }
  node[path[path.length-1]]=value;
}

export function normalizedRecordWorld(config:ConfigPackageV3,record:MountedFeatureRecord,hint=''):string {
  const raw=String(record.World??hint);
  return config.application?.worlds.find(w=>[w.id,w.prefix,String(w.numericCode),w.label.zh,w.label.en].includes(raw))?.id??raw;
}
