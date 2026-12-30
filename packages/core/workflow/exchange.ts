import {digest,keys,record,owns,readJson} from '../configuration/material';
import {text,instant,type Task} from '../../../src/core/workflow/operation';

export type Fields=Record<string,{state:'unset'}|{state:'value';value:unknown}>;
export type Attachment={ref:string;sha256:string;byteLength:number;mediaType:string};
export interface Part {
  format:'workflow.part/1';sessionId:string;baseRevision:number;partId:string;resultId:string;contextRef:string;
  role:string;source:'block-centre'|'world'|'survey';axes:['x','z']|['x','y','z'];points:number[][];
  fields?:Fields;attachments?:Attachment[];
}
export interface Item {
  partId:string;role:string;state:'open'|'captured'|'confirmed'|'conflict';dependsOn?:string[];geometryRef?:string;
}
export interface Session extends Task {
  format:'workflow.session/1';sessionId:string;revision:number;hostId:string;fields:Fields;parts:Item[];
  geometryRefs:string[];referenceRefs:string[];pending:string[];accepted:{resultId:string;partId:string;sha256:string}[];
  attachments?:Attachment[];configSnapshot?:Attachment;
  external?:{implementationId:string;stateFormat:string;state:Attachment};
}
const natural=(x:unknown)=>Number.isSafeInteger(x)&&Number(x)>=0&&!Object.is(x,-0);
const texts=(x:unknown):x is string[]=>Array.isArray(x)&&x.every(text);
export function safeRef(s:unknown):s is string{
  return text(s)&&s.length<=1024&&!/[\\:%?#\u0000-\u001f]/.test(s)&&s.split('/').every(k=>k&&k!=='.'&&k!=='..');
}
function fields(x:unknown){
  return record(x)&&Object.entries(x).every(([k,v])=>text(k)&&!['__proto__','constructor','prototype'].includes(k)&&record(v)&&
    (v.state==='unset'&&keys(v,['state'])||v.state==='value'&&keys(v,['state','value'])));
}
export function attachment(x:unknown){
  return record(x)&&keys(x,['ref','sha256','byteLength','mediaType'])&&safeRef(x.ref)&&digest(x.sha256)
    &&natural(x.byteLength)&&text(x.mediaType);
}
const attachments=(x:unknown)=>Array.isArray(x)&&x.every(attachment)&&new Set(x.map(i=>i.ref)).size===x.length;
export function isPart(x:unknown):x is Part{
  if(!record(x)||!keys(x,['format','sessionId','baseRevision','partId','resultId','contextRef','role','source','axes','points'],['fields','attachments'])
    ||x.format!=='workflow.part/1'||![x.sessionId,x.partId,x.resultId,x.contextRef,x.role].every(text)||!natural(x.baseRevision)
    ||!['block-centre','world','survey'].includes(x.source as string)
    ||!['["x","z"]','["x","y","z"]'].includes(JSON.stringify(x.axes)))return false;
  const length=(x.axes as string[]).length;
  return Array.isArray(x.points)&&x.points.length>0&&x.points.every(p=>Array.isArray(p)&&p.length===length&&
    p.every(n=>Number.isFinite(n)&&(!Number.isInteger(n)||Number.isSafeInteger(n))&&!Object.is(n,-0)))&&
    (!owns(x,'fields')||fields(x.fields))&&(!owns(x,'attachments')||attachments(x.attachments));
}
export function isSession(x:unknown):x is Session{
  if(!record(x)||x.format!=='workflow.session/1'||!keys(x,
    ['format','sessionId','revision','taskId','contextRef','worldId','flowRef','intent','hostId','evaluationTime','locale','fields','parts','geometryRefs','referenceRefs','pending','accepted'],
    ['originalRefs','external','configSnapshot','attachments'])||!natural(x.revision)||!instant(x.evaluationTime)
    ||![x.sessionId,x.taskId,x.contextRef,x.worldId,x.flowRef,x.hostId,x.locale].every(text)
    ||(x.intent!=='create'&&x.intent!=='edit')||!fields(x.fields)
    ||![x.geometryRefs,x.referenceRefs,x.pending].every(texts))return false;
  if((x.intent==='edit'||owns(x,'originalRefs'))&&(!texts(x.originalRefs)||!x.originalRefs.length))return false;
  if(owns(x,'external')&&(!record(x.external)||!keys(x.external,['implementationId','stateFormat','state'])||
    !text(x.external.implementationId)||!text(x.external.stateFormat)||!attachment(x.external.state)))return false;
  if(owns(x,'configSnapshot')&&!attachment(x.configSnapshot)||owns(x,'attachments')&&!attachments(x.attachments))return false;
  if(!Array.isArray(x.parts)||!x.parts.every(p=>record(p)&&keys(p,['partId','role','state'],['dependsOn','geometryRef'])
    &&text(p.partId)&&text(p.role)&&['open','captured','confirmed','conflict'].includes(p.state as string)
    &&(!owns(p,'dependsOn')||texts(p.dependsOn))&&(!owns(p,'geometryRef')||text(p.geometryRef))))return false;
  return Array.isArray(x.accepted)&&x.accepted.every(a=>record(a)&&keys(a,['resultId','partId','sha256'])
    &&text(a.resultId)&&text(a.partId)&&digest(a.sha256));
}
export function parseSession(raw:string):Session{
  const value=readJson(raw);
  if(!isSession(value))throw Error('SESSION_INVALID');
  return value;
}
