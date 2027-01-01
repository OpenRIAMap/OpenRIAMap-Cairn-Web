import {readJson} from '@/core/workflow/index';
import {record,keys} from '@/core/configuration/material';

export interface Evidence {
  name:string;
  sha256:string;
  size:number;
  bytes:Blob;
}

export const maxFile=64*1024**2;
export const maxText=16*1024**2;

export function ensure(condition:unknown,message:string):asserts condition {
  if(!condition) throw Error(message);
}
export function errorText(error:unknown){
  return error instanceof Error?error.message:String(error);
}
export async function sha256(source:string|Blob|Uint8Array){
  const bytes=typeof source==='string'?new TextEncoder().encode(source):
    source instanceof Blob?await source.arrayBuffer():Uint8Array.from(source);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export async function identify(file:File):Promise<Evidence>{
  ensure(file.size>0&&file.size<=maxFile,'单份文件须非空，且不超过 64 MiB。');
  return {name:file.name,size:file.size,sha256:await sha256(file),bytes:file};
}
export async function verifySource(source:Evidence){
  ensure(source.size===source.bytes.size&&source.size<=maxFile&&await sha256(source.bytes)===source.sha256,'原文件已经改变或不完整，请重新选择。');
}
export const utf8=(data:Uint8Array)=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data);
export async function asText(file:Blob){
  ensure(file.size<=maxText,'单个文本超过 16 MiB，请在原端拆分。');
  return utf8(new Uint8Array(await file.arrayBuffer()));
}
export function safeObject(value:unknown,depth=0):void {
  ensure(depth<=64,'内容嵌套超过 64 层。');
  if(value&&typeof value==='object'){
    for(const [key,v] of Object.entries(value)){
      ensure(!['__proto__','constructor','prototype'].includes(key),'文件含保留属性名。');
      safeObject(v,depth+1);
    }
  }
  if(typeof value==='number')ensure(Number.isFinite(value)&&(!Number.isInteger(value)||Number.isSafeInteger(value)),'数值超出可精确读取范围。');
}
export function json(raw:string){
  ensure(raw.length<=maxText,'文本过大。');
  const v=readJson(raw);
  safeObject(v);
  return v;
}
export function exact<T>(x:unknown,required:string[],optional:string[]=[]):x is T{
  return record(x)&&keys(x,required,optional);
}
export function newId(){return crypto.randomUUID()}
export function attachmentKey(ref:string,hash:string){return hash+'|'+ref}
