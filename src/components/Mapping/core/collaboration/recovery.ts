import type {Attachment} from '@/core/workflow/index';
import {isPart} from '@/core/workflow/index';
import {equal,owns} from '@/core/configuration/material';
import {asText,attachmentKey,ensure,json,verifySource,type Evidence} from './evidence';
import {supply,type Hosting,type Working} from './localSession';

type Slot={kind:'receipt';ref:string;sha256:string;resultId:string}|
  {kind:'attachment';ref:string;sha256:string;descriptor:Attachment};

function declared(host:Hosting){
  const s=host.stored.session;
  return [...s.attachments??[],...s.configSnapshot?[s.configSnapshot]:[],...s.external?[s.external.state]:[]];
}

/** Only recover exact missing dependencies named by the original local host.
 * A dropped session, order or part cannot widen this list. */
export function missingMaterials(draft?:Working):Slot[]{
  const h=draft?.host;
  if(!h)return [];
  const result:Slot[]=[];
  for(const r of h.stored.session.accepted){
    if(!owns(h.stored.originals,r.sha256))
      result.push({kind:'receipt',ref:r.partId,sha256:r.sha256,resultId:r.resultId});
  }
  const wanted=[...declared(h),...h.expected??[]];
  for(const [i,d] of wanted.entries()){
    if(wanted.slice(0,i).some(a=>equal(a,d))||h.assets?.[attachmentKey(d.ref,d.sha256)])continue;
    result.push({kind:'attachment',ref:d.ref,sha256:d.sha256,descriptor:d});
  }
  return result;
}
export async function repair(draft:Working,hostId:string,slot:Slot,file:Evidence):Promise<Working>{
  const host=draft.host;
  ensure(host&&host.stored.session.hostId===hostId&&missingMaterials(draft).some(m=>equal(m,slot)),
    '请在持有原主持记录的任务中选择尚未补齐的材料。');
  await verifySource(file);
  ensure(file.sha256===slot.sha256,'与原任务保存的摘要不符。');
  if(slot.kind==='attachment'){
    const descriptor=slot.descriptor;
    const list=[...host.expected??[],...declared(host)];
    ensure(!list.some(d=>d.ref===descriptor.ref&&!equal(d,descriptor)),'同一引用的附件描述冲突。');
    const expected=list.filter((a,i)=>list.findIndex(b=>equal(a,b))===i);
    return {...draft,host:await supply({...host,expected},descriptor,file)};
  }
  const raw=await asText(file.bytes),part=json(raw),s=host.stored.session;
  ensure(isPart(part)&&part.sessionId===s.sessionId&&part.resultId===slot.resultId&&part.partId===slot.ref&&
    part.contextRef===s.contextRef&&s.parts.some(p=>p.partId===slot.ref&&p.role===part.role),'回执与原分派单不符。');
  const originals={...host.stored.originals,[slot.sha256]:raw};
  return {...draft,host:{...host,stored:{...host.stored,originals}}};
}
