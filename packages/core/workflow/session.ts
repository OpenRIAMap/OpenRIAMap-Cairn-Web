import {copy,digest,equal,freeze,readJson,record} from '../configuration/material';
import type {Result} from '../../../src/core/foundation/diagnostics';
import {isSession,isPart,safeRef,type Fields,type Attachment,type Session,type Part} from './exchange';
import {inScope} from '../foundation/workflowAvailability';
import {text,permitted,reply,type Binding,type Task} from '../../../src/core/workflow/operation';

export interface Dispatch {
  role:string;worldId:string;dimensionId:string;unit:string;axes:Part['axes'];source:Part['source'];
  minPoints:number;maxPoints:number;fields:string[];
}
export interface Stored {
  session:Session; // Stored with the exact accepted bytes. Never a second independent writer.
  originals:Readonly<Record<string,string>>;
}
export interface SessionPort {
  hostId:string;
  sha256(utf8:string):string;
  current(id:string):Stored|undefined;
  commit(prior:Stored|undefined,next:Stored):boolean;
  // Host checks binding, deployment, configuration, transform, view and dispatch evidence.
  matches(task:Task):boolean;
  dispatch(session:Session,partId:string):Dispatch|undefined;
  dimensionId:string;unit:string;
  verify(attachment:Attachment):boolean;
  resolves(ref:string,session:Session):boolean;
  supports(session:Session):boolean;
  // Only the authoritative journal may supply the parent, never an imported file.
  previous?(current:Stored):Stored|undefined;
  migratePrevious?(raw:string):unknown;
}
export interface Progress {
  sessionId:string;fields:Fields;parts:Session['parts'];pending:string[];
  geometryRefs:string[];referenceRefs:string[];external?:Session['external'];configSnapshot?:Attachment;
}
export interface Recovery {
  mode:'archive'|'read'|'continue';original:string;session?:Session;missing:string[];differences:string[];
}
export interface Preview {
  kind:'preview'|'receipt'|'cancelled';session:Session;part:Part;sha256:string;replay:boolean;
}
export type Decision='preview'|'confirm'|'cancel';
const nextRevision=(s:Session)=>{
  if(!Number.isSafeInteger(s.revision+1))throw Error('REVISION_EXHAUSTED');
  return s.revision+1;
};
function checkProgress(s:Session){
  const items=new Map(s.parts.map(p=>[p.partId,p]));
  if(items.size!==s.parts.length||new Set(s.pending).size!==s.pending.length||
    new Set(s.accepted.map(a=>a.resultId)).size!==s.accepted.length||
    s.accepted.some(a=>!items.has(a.partId)))throw Error('SESSION_INVALID');
  const visiting=new Set<string>(),seen=new Set<string>();
  const visit=(id:string)=>{
    if(seen.has(id))return;
    const item=items.get(id);
    if(!item||visiting.has(id))throw Error('DEPENDENCY_MISSING');
    visiting.add(id);
    for(const dep of item.dependsOn??[]){
      visit(dep);
      if(item.state==='confirmed'&&items.get(dep)?.state!=='confirmed')throw Error('DEPENDENCY_MISSING');
    }
    visiting.delete(id);seen.add(id);
    if(item.state==='confirmed'===s.pending.includes(id))throw Error('SESSION_INVALID');
  };
  for(const id of items.keys())visit(id);
}
function assets(s:Session){
  return [...s.attachments??[],...s.configSnapshot?[s.configSnapshot]:[],...s.external?[s.external.state]:[]];
}
function sameTask(a:Task,b:Task){
  return a.taskId===b.taskId&&a.flowRef===b.flowRef&&a.worldId===b.worldId&&a.contextRef===b.contextRef&&
    a.intent===b.intent&&a.evaluationTime===b.evaluationTime&&a.locale===b.locale&&equal(a.originalRefs??[],b.originalRefs??[]);
}
export function createSessions(bound:Binding,port:SessionPort){
  const binding={...bound},host=port.hostId;
  const report=(name:string)=>reply('workflow.session',name,binding.contextRef,binding.worldId);
  function eligible(s:Session,op:string){
    return s.contextRef===binding.contextRef&&s.worldId===binding.worldId&&host===port.hostId&&
      permitted(binding,'workflow.session.'+op,s.intent)&&
      inScope(binding.context,'workflow.session.'+op,s.worldId,s.flowRef,s.intent)&&port.matches(s);
  }
  function missing(s:Session,originals?:Stored['originals']){
    const files=assets(s),map=new Map<string,Attachment>();
    for(const file of files){
      if(map.has(file.ref)&&!equal(map.get(file.ref),file))throw Error('ATTACHMENT_CONFLICT');
      map.set(file.ref,file);
    }
    // Only current confirmations own attachments. Undone receipts remain for replay detection.
    if(originals)for(const item of s.parts){
      if(item.state!=='confirmed')continue;
      const receipt=s.accepted.find(a=>a.partId===item.partId&&partRef(a.sha256)===item.geometryRef);
      const raw=receipt&&originals[receipt.sha256];
      if(!receipt||!raw||port.sha256(raw)!==receipt.sha256)return [item.partId];
      const part=readJson(raw);
      if(!isPart(part)||part.role!==item.role||part.resultId!==receipt.resultId)return [item.partId];
      for(const required of part.attachments??[]){
        const stored=map.get(required.ref);
        if(!stored)return [required.ref];
        if(!equal(stored,required))throw Error('ATTACHMENT_CONFLICT');
      }
    }
    const refs=[...s.geometryRefs,...s.referenceRefs,...s.originalRefs??[],...s.parts.flatMap(p=>p.geometryRef?[p.geometryRef]:[])];
    return [...new Set([...files.filter(f=>!port.verify(f)).map(f=>f.ref),...refs.filter(ref=>
      !safeRef(ref)||!map.has(ref)&&!s.accepted.some(a=>ref===partRef(a.sha256))&&!port.resolves(ref,s))])];
  }
  function acceptedBytes(stored:Stored){
    return stored.session.accepted.every(a=>{
      const raw=stored.originals[a.sha256];
      if(!text(raw)||port.sha256(raw)!==a.sha256)return false;
      const p=readJson(raw);
      return isPart(p)&&p.resultId===a.resultId&&p.partId===a.partId&&p.sessionId===stored.session.sessionId&&
        p.contextRef===stored.session.contextRef&&p.baseRevision<stored.session.revision;
    });
  }
  function writer(s:Session,op:string):Stored {
    const current=port.current(s.sessionId);
    if(!current||current.session.hostId!==host||s.hostId!==host)throw Error('HOST_CHANGED');
    if(!equal(current.session,s))throw Error('STALE_PART');
    if(!eligible(s,op)||!port.supports(s)||!acceptedBytes(current)||missing(s,current.originals).length)throw Error('DEPENDENCY_MISSING');
    return current;
  }
  function publish(prior:Stored|undefined,session:Session,originals:Stored['originals']){
    const next=freeze({session:copy(session),originals:{...originals}});
    if(!isSession(next.session))throw Error('SESSION_INVALID');
    checkProgress(next.session);
    if(binding.context.disposed||!port.commit(prior,next))throw Error('STALE_PART');
    return next.session;
  }
  function save(task:Task,progress:Progress,attachments?:Attachment[],expectedRevision?:number):Result<Session>{
    const r=report('save');
    try{
      const old=port.current(progress.sessionId),s=old?.session;
      if(s){
        writer(s,'save');
        if(expectedRevision!==s.revision||!sameTask(task,s))return r.fail('STALE_PART');
        // Regular field saves cannot replace confirmed work, dispatch a different role or undo history.
        if(!equal(s.parts,progress.parts)||!equal(s.pending,progress.pending))return r.fail('PART_CONFLICT');
      }else if(expectedRevision!==undefined||progress.parts.some(x=>x.state==='confirmed'))return r.fail('STALE_PART');
      const next=copy({...task,...progress,format:'workflow.session/1' as const,hostId:host,
        revision:s?nextRevision(s):0,accepted:s?.accepted??[],attachments:attachments??s?.attachments??[]});
      if(!isSession(next)||!sameTask(task,next)||!eligible(next,'save')||!port.supports(next))return r.fail('SESSION_INVALID');
      const absent=missing(next,old?.originals);
      if(absent.length)return r.missing('DEPENDENCY_MISSING',absent);
      return r.ok(publish(old,next,old?.originals??{}));
    }catch(e){return r.fail(e instanceof Error?e.message:'SESSION_INVALID');}
  }
  function resume(raw:string,target:Task,mode:Recovery['mode']):Result<Recovery>{
    const r=report('resume');
    const original:Recovery={original:raw,mode:'archive',missing:[],differences:[]};
    if(mode==='archive')return r.ok(original);
    if(mode!=='read'&&mode!=='continue')return r.limited(original,'SESSION_UNSUPPORTED');
    try{
      let parsed=readJson(raw);
      if(record(parsed)&&parsed.format==='workflow.session/0'&&port.migratePrevious){
        parsed=port.migratePrevious(raw);original.differences.push('MIGRATED_PREVIOUS');
      }
      if(!isSession(parsed))return r.limited(original,'SESSION_UNSUPPORTED');
      const session=freeze(copy(parsed));
      checkProgress(session);
      const recovery:Recovery={...original,session,mode:'read'};
      if(!sameTask(session,target)||!eligible(session,'resume'))recovery.differences.push('BINDING_MISMATCH');
      else {
        recovery.missing=missing(session);
        if(!port.supports(session))recovery.differences.push('EXTERNAL_STATE_UNSUPPORTED');
        if(mode==='continue'){
          const current=port.current(session.sessionId);
          if(session.hostId!==host||current&&current.session.hostId!==host)recovery.differences.push('HOST_CHANGED');
          else if(!current||!equal(current.session,session))recovery.differences.push('STALE_PART');
          else if(!acceptedBytes(current))recovery.differences.push('ACCEPTED_BYTES_MISSING');
          else recovery.missing=missing(session,current.originals);
        }
      }
      if(recovery.missing.length||recovery.differences.some(x=>x!=='MIGRATED_PREVIOUS'))
        return r.limited(recovery,recovery.differences.find(x=>x!=='MIGRATED_PREVIOUS')??'DEPENDENCY_MISSING');
      recovery.mode=mode;
      return r.ok(recovery);
    }catch{return r.limited(original,'SESSION_INVALID');}
  }
  function transfer(session:Session,target:string,expectedRevision:number,confirmed:boolean):Result<Session>{
    const r=report('resume');
    try{
      const prior=writer(session,'resume');
      if(!confirmed)return r.fail('CANCELLED');
      if(!text(target)||target===host||session.revision!==expectedRevision)return r.fail('STALE_PART');
      return r.ok(publish(prior,{...session,hostId:target,revision:nextRevision(session)},prior.originals));
    }catch(e){return r.fail(e instanceof Error?e.message:'SESSION_INVALID');}
  }
  function acceptPart(session:Session,raw:string,expectedRevision:number,decision:Decision):Result<Preview>{
    const r=report('acceptPart');
    try{
      const hash=port.sha256(raw);
      if(!digest(hash))return r.fail('PART_INVALID');
      const part=readJson(raw);
      if(!isPart(part))return r.fail('PART_INVALID');
      const current=port.current(session.sessionId);
      if(!current||current.session.hostId!==host||session.hostId!==host)return r.fail('HOST_CHANGED');
      const s=current.session;
      if(!sameTask(session,s)||!eligible(s,'acceptPart')||!port.supports(s)||part.contextRef!==s.contextRef||
        part.sessionId!==s.sessionId)return r.fail('BINDING_MISMATCH');
      const prior=s.accepted.find(a=>a.resultId===part.resultId);
      if(prior&&(prior.partId!==part.partId||prior.sha256!==hash))return r.fail('PART_CONFLICT');
      const item=s.parts.find(p=>p.partId===part.partId),rule=port.dispatch(s,part.partId);
      if(!item||!rule||item.role!==part.role||rule.role!==part.role||rule.worldId!==s.worldId||
        rule.dimensionId!==port.dimensionId||rule.unit!==port.unit||rule.source!==part.source||
        !equal(rule.axes,part.axes)||part.points.length<rule.minPoints||part.points.length>rule.maxPoints||
        Object.keys(part.fields??{}).some(field=>!rule.fields.includes(field)))return r.fail('PART_MISMATCH');
      const files=new Map(assets(s).map(a=>[a.ref,a]));
      for(const file of part.attachments??[]){
        if(files.has(file.ref)&&!equal(files.get(file.ref),file))return r.fail('PART_CONFLICT');
        if(!port.verify(file))return r.missing('DEPENDENCY_MISSING',[file.ref]);
      }
      if(prior){
        if(!acceptedBytes(current)||missing(s,current.originals).length)return r.fail('DEPENDENCY_MISSING');
        if(current.originals[hash]!==raw)return r.fail('PART_CONFLICT');
        return r.ok({kind:'receipt',session:s,part,sha256:hash,replay:true});
      }
      if(s.revision!==expectedRevision||part.baseRevision!==s.revision)return r.fail('STALE_PART');
      writer(session,'acceptPart');
      if(item.state==='confirmed'||item.state==='conflict')return r.fail('PART_CONFLICT');
      const needed=(item.dependsOn??[]).filter(id=>!s.parts.some(p=>p.partId===id&&p.state==='confirmed'));
      if(needed.length)return r.missing('DEPENDENCY_MISSING',needed);
      if(decision==='preview'||decision==='cancel')return r.ok({
        kind:decision==='preview'?'preview':'cancelled',session:s,part,sha256:hash,replay:false});
      if(decision!=='confirm')return r.fail('PART_INVALID');
      const ref=partRef(hash);
      const next=publish(current,{...s,revision:nextRevision(s),
        fields:{...s.fields,...part.fields},geometryRefs:[...s.geometryRefs,ref],
        attachments:[...s.attachments??[],...(part.attachments??[]).filter(a=>!files.has(a.ref))],
        pending:s.pending.filter(id=>id!==part.partId),
        parts:s.parts.map(p=>p===item?{...p,state:'confirmed',geometryRef:ref}:p),
        accepted:[...s.accepted,{resultId:part.resultId,partId:part.partId,sha256:hash}]},
        {...current.originals,[hash]:raw});
      return r.ok({kind:'receipt',session:next,part,sha256:hash,replay:false});
    }catch(e){return r.fail(e instanceof Error?e.message:'PART_INVALID');}
  }
  function undoLast(session:Session,expectedRevision:number,confirmed:boolean):Result<Session>{
    const r=report('acceptPart');
    try{
      const current=writer(session,'acceptPart'),parent=port.previous?.(current);
      if(!confirmed)return r.fail('CANCELLED');
      const old=parent?.session;
      if(session.revision!==expectedRevision||!parent||!old||old.hostId!==host||old.sessionId!==session.sessionId||
        !sameTask(old,session)||old.revision+1!==session.revision||old.accepted.length+1!==session.accepted.length||
        !equal(old.accepted,session.accepted.slice(0,-1))||!acceptedBytes(parent)||missing(old,parent.originals).length)
        return r.fail('STALE_PART');
      // Keep receipts to prevent reapplying an undone result; restore only the business state.
      return r.ok(publish(current,{...old,accepted:session.accepted,revision:nextRevision(session)},current.originals));
    }catch(e){return r.fail(e instanceof Error?e.message:'SESSION_INVALID');}
  }
  function confirmedPart(session:Session,partId:string):Result<Part>{
    const r=report('resume');
    try{
      const current=writer(session,'resume');
      const item=session.parts.find(p=>p.partId===partId);
      const accepted=session.accepted.find(a=>a.partId===partId&&partRef(a.sha256)===item?.geometryRef);
      if(!accepted||item?.state!=='confirmed')return r.missing('DEPENDENCY_MISSING',[partId]);
      const part=readJson(current.originals[accepted.sha256]);
      if(!isPart(part)||part.role!==item.role)return r.fail('PART_MISMATCH');
      return r.ok(part);
    }catch(e){return r.fail(e instanceof Error?e.message:'SESSION_INVALID');}
  }
  return {save,resume,acceptPart,transfer,undoLast,confirmedPart};
}
export const partRef=(sha256:string)=>'parts/'+sha256+'.json';
