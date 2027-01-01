import {
  createSessions, isSession, isPart, readJson, partDrawing, type Input, type Task,
  type Session, type Stored, type Binding, type SessionPort, type Provider, createWorkflow,
  type Attachment,
} from '#cairn/workflow';
import {riaWorkflowRules} from './workflow';
import {revisionCapabilities} from './revisionCapabilities';
import type {ConfigPackageV3} from '../../configStudio/types';
import {equal, copyPortableValue as copy} from '#cairn/configuration';

export interface Receipt {
 sourceHost:string;targetHost:string;priorRevision:number;sessionId:string;digest:string;released:boolean;
 stored:Stored;
}
export interface IntakePort extends SessionPort {
 // Only the original journal or a verified out-of-band transfer may grant a lease.
 released?(id:string,sha256:string):Receipt|undefined;
 original(task:Task):Input;
 target(session:Session,partId:string):string|undefined;
 restoreExternal?(session:Session,input:Input):Input;
}
type Outcome={kind:'session'|'part'|'attachment'|'complete'|'unsupported';sha256:string;problems:string[];
 session?:Session;preview?:Input;missing?:string[];source?:string;canConfirm:boolean};
export function identifyWorkflowInput(raw:string|Uint8Array){
 if(typeof raw!=='string')return raw[0]===80&&raw[1]===75&&raw[2]===3&&raw[3]===4?'complete':'attachment';
 try{
  const value=readJson(raw);
  return isSession(value)?'session':isPart(value)?'part':'unsupported';
 }catch{return 'unsupported'}
}
export function openWorkflowIntake(config:ConfigPackageV3,binding:Binding,task:Task,port:IntakePort,view?:Provider){
 const api=createSessions(binding,port),workflow=createWorkflow(binding,config,riaWorkflowRules(config));
 const tickets=new WeakMap<Outcome,{raw:string;hash:string;revision:number}>();
 const verifyTarget=(s:Session)=>{
  if(s.taskId!==task.taskId||s.flowRef!==task.flowRef||s.intent!==task.intent||s.worldId!==task.worldId||
    s.contextRef!==task.contextRef||s.locale!==task.locale||s.evaluationTime!==task.evaluationTime||!port.matches(s))throw Error('BINDING_MISMATCH');
  const cap=revisionCapabilities(config,'web',s.worldId,s.flowRef,binding.contextRef,s.contextRef);
  if(!cap.resume)throw Error(cap.reasons.join('、'));
 };
 function check(raw:string,confirm=false):Outcome{
  const sha256=port.sha256(raw),kind=identifyWorkflowInput(raw);
  const result:Outcome={kind,sha256,canConfirm:false,problems:[]};
  try{
   if(kind!=='part'&&kind!=='session')throw Error('UNSUPPORTED_INPUT');
   const item=readJson(raw);
   if(!isPart(item)&&!isSession(item))throw Error('INVALID');
   const record=port.current(item.sessionId);
   let s:Session;
   if(isPart(item)){
    if(!record)throw Error('HOST_MISSING');
    verifyTarget(record.session);
    const receipt=api.acceptPart(record.session,raw,item.baseRevision,confirm?'confirm':'preview');
    if(receipt.status!=='ok'||receipt.value.replay)throw Error(receipt.status==='ok'?'PART_REPLAY':receipt.diagnostics[0]?.code);
    s=receipt.value.session;
    result.source=item.source;
   }else{
    s=item;verifyTarget(s);
    const receipt=!record?port.released?.(s.sessionId,sha256):undefined;
    if(!record&&(!receipt||receipt.targetHost!==port.hostId||receipt.sourceHost===port.hostId||!receipt.released||
      receipt.digest!==sha256||receipt.sessionId!==s.sessionId||receipt.priorRevision+1!==s.revision||
      !equal(receipt.stored.session,s)))throw Error('RELEASE_EVIDENCE_REQUIRED');
    const store=record??receipt!.stored;
    const reader=record?api:createSessions(binding,{...port,current:id=>id===s.sessionId?store:undefined,commit:()=>false});
    const recovery=reader.resume(raw,task,'continue');
    if(recovery.status!=='ok'||recovery.value.mode!=='continue')throw Error(recovery.diagnostics[0]?.code??'READ_ONLY');
    result.source=receipt?.sourceHost??s.hostId;
    const input=copy(port.original(task));
    for(const [k,v]of Object.entries(s.fields)){
     if(v.state==='unset')delete input.inputs[k];else input.inputs[k]=copy(v.value);
    }
    for(const part of s.parts.filter(v=>v.state==='confirmed')){
     const accepted=reader.confirmedPart(s,part.partId),key=port.target(s,part.partId);
     if(!key||['constructor','prototype','__proto__'].includes(key)||accepted.status!=='ok')throw Error('PART_UNRESOLVED');
     input.captures[key]=partDrawing(accepted.value);
    }
    const external=config.workflows.find(f=>f.id===s.flowRef)?.mode==='external';
    if(external){
     if(!s.external||!port.restoreExternal)throw Error('SAVE_POINT_REQUIRED');
     result.preview=port.restoreExternal(s,input);
    }else{
     const evaluated=workflow.evaluate(task,input,view);
     if(evaluated.status!=='ok')throw Error(evaluated.diagnostics[0]?.code??'DEPENDENCY_MISSING');
     result.preview=input;
    }
    if(confirm&&receipt&&!port.commit(undefined,copy(store)))throw Error('CONCURRENT_EDIT');
   }
   result.session=copy(s);result.missing=copy(s.pending);
   result.canConfirm=!confirm;
   if(!confirm)tickets.set(result,{raw,hash:sha256,revision:s.revision});
  }catch(err){result.problems.push(err instanceof Error?err.message:String(err))}
  return result;
 }
 function confirm(preview:Outcome){
  const t=tickets.get(preview);tickets.delete(preview);
  if(!t||t.hash!==port.sha256(t.raw)||preview.session?.revision!==t.revision)throw Error('STALE_PREVIEW');
  return check(t.raw,true);
 }
 function attachment(file:Attachment){return {kind:'attachment',ref:file.ref,verified:port.verify(file)}}
 return {preview:(raw:string)=>check(raw),confirm,cancel:(p:Outcome)=>tickets.delete(p),attachment,
   release:(s:Session,to:string,revision:number,confirmed:boolean)=>api.transfer(s,to,revision,confirmed),
   complete:(input:Input)=>workflow.complete(task,input,view)};
}
