import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {bindWorkflowScope} from '../../src/core/foundation/workflowAvailability';
import {createContext} from '../../src/core/foundation/context';
import type {Result} from '../../src/core/foundation/diagnostics';
import type {ConfigPackageV3} from '../../src/core/foundation/types';
import {createWorkflow,createSessions,createExternal,isSession,isPart,captureDrawingSnapshot,
  type SessionPort,type Stored,type Session,type Task,type Input,type Progress} from '../../src/core/workflow';
import {riaWorkflowRules} from '../../src/hosts/ria/workflow';
import {evaluateV3WorkflowOutputs} from '../../src/configStudio/workflowKernel';
import {prepareNativeWorkflowCommit} from '../../src/configStudio/nativeWorkflowCommit';

const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const fixture=(name:string)=>read('scripts/config-tools/fixtures/'+name+'.json');
const current=read('public/configuration/current.json');
const formal:ConfigPackageV3=read('public'+current.configUrl);
const config=structuredClone(formal);
// Retain legacy assignment coverage under a deliberately enabled local project.
config.application!.workflowAvailability!.zth.push('v3-tpp-sbp','v3-tpp-cmi');
const configText=JSON.stringify(config);
const localRef=createHash('sha256').update(configText).digest('hex');
const ops=['workflow.describe','workflow.evaluate','workflow.complete','workflow.session.save',
  'workflow.session.resume','workflow.session.acceptPart','workflow.external.invoke',
  'workflow.external.resume','workflow.external.describeSupport'];
function ok<T>(result:Result<T>):T{
  if(result.status!=='ok')throw Error(JSON.stringify(result));
  return result.value;
}
function denied(result:Result<unknown>,code:string){
  assert.notEqual(result.status,'ok');
  assert.equal(result.diagnostics[0]?.code,code,JSON.stringify(result));
}
const context=ok(createContext({projectId:config.projectId,environmentId:'test',locale:'zh-CN',
  hostApiVersion:'1.0.0',selection:ops},{clock:{now:()=>0},worlds:config.application!.worlds,supportedOperations:ops}));
const binding={context,contextRef:localRef,worldId:'zth'};
const rows=fixture('core-workflow');
const requests=rows.map((f:any,i:number)=>({
  task:{taskId:'task-'+i,flowRef:f.id,worldId:f.world,intent:'create',contextRef:localRef,
    locale:'zh-CN',evaluationTime:new Date(f.fixed).toISOString()},
  input:{inputs:f.inputs,captures:f.captures,classifications:f.classifications},operation:'complete'
}));
const formalBinding={...binding,contextRef:current.configSha256};
const restricted=createWorkflow(formalBinding,formal,riaWorkflowRules(formal));
const officialRequests=requests.map((r:any)=>({...r,task:{...r.task,contextRef:current.configSha256}}));
for(const i of [2,3,4,5]){
  const {task,input}=officialRequests[i];
  denied(restricted.describe(task.flowRef,'create'),'WORKFLOW_DISABLED');
  denied(restricted.evaluate(task,input),'WORKFLOW_DISABLED');
  denied(restricted.complete(task,input),'WORKFLOW_DISABLED');
}
const originalRun=spawnSync(process.execPath,['--import','tsx','scripts/config-tools/workflow-offline.ts'],
  {input:JSON.stringify(officialRequests),encoding:'utf8',env:{...process.env,TZ:'UTC'}});
assert.equal(originalRun.status,0,originalRun.stderr);
const nativeResults=JSON.parse(originalRun.stdout);
for(const i of [2,3,4,5])denied(nativeResults[i],'WORKFLOW_DISABLED');
for(const i of [0,1,6])assert.deepEqual(nativeResults[i].value.records,rows[i].expectedRecords);
const cli=spawnSync(process.execPath,['--import','tsx','scripts/config-tools/workflow-offline.ts','--local'],
  {input:JSON.stringify({configText,requests}),encoding:'utf8',env:{...process.env,TZ:'UTC'}});
assert.equal(cli.status,0,cli.stderr);
const answers=JSON.parse(cli.stdout);
assert.equal(answers.length,7);
const api=createWorkflow(binding,config,riaWorkflowRules(config));
const trace=[];
for(const [i,f] of rows.entries()){
  const {task,input}=requests[i],flow=config.workflows.find(x=>x.id===f.id)!;
  assert.equal(ok(api.describe(task.flowRef,task.intent)).mode,'composed');
  const form=ok(api.evaluate(task,input));
  const group=ok(api.complete(task,input));
  assert.deepEqual(group,ok(answers[i]));
  assert.deepEqual(group.records,f.expectedRecords);
  assert.equal(group.intent,'create');
  assert.equal(group.groupId,task.taskId);
  assert.deepEqual(group.orderedOutputs.map(x=>x.outputId),form.outputs);
  assert.deepEqual(group.orderedOutputs.map(x=>x.record),group.records);
  for(const out of group.orderedOutputs){
    assert.equal(out.classification.class,out.record.Class);
    assert(out.geometry.parts.length);
  }
  assert.equal(form.flowRef,task.flowRef);
  assert.deepEqual(form.inputs,input.inputs);
  assert.equal(form.sources.World,'input');
  assert.equal(form.effective.World,'zth');
  const snapshot=captureDrawingSnapshot(flow,input.inputs,input.captures);
  const outputs=evaluateV3WorkflowOutputs(flow,snapshot.slots,{config,world:f.world,classifications:f.classifications,
    coordinates:Object.fromEntries(Object.entries(f.captures).map(([k,v]:[string,any])=>[k,v.coordinates])),
    now:new Date(f.fixed)});
  if(i<6)assert.throws(()=>prepareNativeWorkflowCommit(config,flow,structuredClone(outputs),f.world),/上下文/);
  const explicit=prepareNativeWorkflowCommit(config,flow,structuredClone(outputs),f.world,snapshot.slots);
  assert.deepEqual(JSON.parse(JSON.stringify(explicit.map(p=>p.record))),group.records);
  const missing=structuredClone(input);
  const target=Object.keys(missing.captures).find(k=>k.includes('target-point'));
  if(f.mode==='coordinate'){
    delete missing.captures[target!];
    denied(api.complete(task,missing),'DEPENDENCY_MISSING');
    assert.equal(api.evaluate(task,missing).status,'limited');
  }else if(target){
    delete missing.captures[target];
    assert.deepEqual(ok(api.complete(task,missing)),group);
  }
  trace.push([f.id,f.mode,form.pages.map(x=>x.id),group.records.map(r=>r.ID)]);
}
console.log(JSON.stringify({trace}));
const {task,input}:{task:Task;input:Input}=structuredClone(requests.at(-1));
denied(api.complete({...task,contextRef:'other'},input),'WORKFLOW_INVALID');
denied(api.complete(task,input,undefined,{aborted:true}),'CANCELLED');
denied(api.complete(task,{...input,references:{bad:'absent'}}),'DEPENDENCY_MISSING');
const dual=structuredClone(config),flow=dual.workflows.find(x=>x.id===task.flowRef)!;
const output=structuredClone(flow.outputs[0]);
output.id='second';
output.assignments.find(x=>x.target==='ID')!.expression='join("_",WorldPrefix+Kind+Skind+Skind2,"SECOND")';
flow.outputs.push(output);
const geom=structuredClone(flow.steps.at(-1)!);
geom.id='second-step';geom.outputId='second';geom.drawing!.captureSlot='SECOND_POINT';
for(const b of geom.drawing!.bindings??[])b.outputId='second';
flow.steps.push(geom);
const multi=createWorkflow(binding,dual,riaWorkflowRules(dual));
const both=structuredClone(input);
both.classifications.second=Object.values(input.classifications)[0];
denied(multi.complete(task,both),'DEPENDENCY_MISSING');
both.captures.second={coordinates:[{x:1,y:62,z:3}]};
const multiResult=ok(multi.complete(task,both));
assert.deepEqual(multiResult.orderedOutputs.map(o=>o.outputId),[flow.outputs[0].id,'second']);
const records=multiResult.records;
// A consumer has no access to workflow definitions or captures.
function readGroup(group:typeof multiResult){
  const child=spawnSync(process.execPath,['-e',`
    const g=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    const entries=g.orderedOutputs.map(o=>[o.outputId,o]);
    if(entries.some(([id,o])=>!id||!o.classification.class||!o.geometry))process.exit(1);
    const byId=Object.fromEntries(entries);
    if(Object.keys(byId).length!==entries.length)process.exit(1);
    process.stdout.write(JSON.stringify({byId,assets:g.assets,deletes:g.deletes,refs:g.baselineRefs}));
  `],{input:JSON.stringify(group),encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  const result=JSON.parse(child.stdout);
  assert.deepEqual(group.orderedOutputs.map(o=>result.byId[o.outputId].record),group.records);
  assert.deepEqual(result.refs,group.baselineRefs);
  return result;
}
assert.deepEqual(readGroup(multiResult).byId.second.record,records[1]);
{
  // Inserting a disabled output ahead of two same-class outputs cannot shift their IDs.
  const optional=structuredClone(dual),definition=optional.workflows.find(w=>w.id===task.flowRef)!;
  definition.outputs.unshift({...structuredClone(output),id:'not-selected',when:{token:'NEVER_ENTERED',operator:'present'}});
  const filtered=createWorkflow(binding,optional,riaWorkflowRules(optional));
  const evaluated=ok(filtered.evaluate(task,both));
  const result=ok(filtered.complete(task,both));
  assert.deepEqual(evaluated.outputs,[flow.outputs[0].id,'second']);
  assert.deepEqual(Object.keys(readGroup(result).byId),evaluated.outputs);
}
assert.equal(records.length,2);
assert.notEqual(records[0].ID,records[1].ID);
assert.deepEqual(records[1].CoordP,[[1,62,3]]);

import {restoredInput,partDrawing} from '../../src/core/workflow/handoff';
import {createRiaHandoff} from '../../src/hosts/ria/workflowHandoff';
import {appendPlatformRefs,requiredRailParts,invalidatedPart} from '../../src/hosts/ria/workflowParts';
const wire=fixture('core-workflow-wire');
for(const {example,profile,valid,name} of wire)assert.equal(profile==='part'?isPart(example):isSession(example),valid,name);
const base:Session=wire[1].example,part=wire[0].example;
const packets=new Map<string,Stored>(),previous=new Map<Stored,Stored>();
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const assets=new Map<string,string>();
const ref='config/base.json',bytes=readFileSync('public'+current.configUrl,'utf8');
assets.set(ref,bytes);
const snapshot={ref,sha256:hash(bytes),byteLength:Buffer.byteLength(bytes),mediaType:'application/json'};
{
  const withEvidence=(assets:typeof snapshot[],deletes:{originalRef:string;sha256:string}[]=[])=>createWorkflow(binding,
    config,{...riaWorkflowRules(config),evidence:()=>({assets,relations:[],deletes})}).complete(task,input);
  assert.deepEqual(readGroup(ok(withEvidence([snapshot]))).assets,[snapshot]);
  denied(withEvidence([{...snapshot,sha256:'invalid'}]),'WORKFLOW_INVALID');
  denied(withEvidence([], [{originalRef:'orphan.json',sha256:snapshot.sha256}]),'WORKFLOW_INVALID');
}
const port:SessionPort={
  hostId:base.hostId,dimensionId:'overworld',unit:'block',sha256:hash,
  matches:t=>t.worldId==='zth'&&[base.contextRef,task.contextRef].includes(t.contextRef),
  current:id=>packets.get(id),previous:s=>previous.get(s),
  commit(prior,next){
    if(packets.get(next.session.sessionId)!==prior)return false;
    if(prior)previous.set(next,prior);
    packets.set(next.session.sessionId,next);return true;
  },
  verify:a=>assets.has(a.ref)&&hash(assets.get(a.ref)!)===a.sha256&&Buffer.byteLength(assets.get(a.ref)!)===a.byteLength,
  supports:s=>!s.external,resolves:()=>false,
  dispatch(s,id){
    const role=s.parts.find(p=>p.partId===id)?.role;
    if(!role)return;
    return {role,dimensionId:'overworld',unit:'block',axes:['x','y','z'],source:'block-centre',
      fields:[],worldId:'zth',minPoints:role==='marker'?1:2,maxPoints:role==='marker'?1:200};
  }
};
const demo={...binding,contextRef:base.contextRef};
const journal=createSessions(demo,port);
packets.set(base.sessionId,{session:base,originals:{}});
const raw=JSON.stringify(part);
const accept=(s:Session,p:unknown,expected=s.revision)=>journal.acceptPart(s,JSON.stringify(p),expected,'confirm');
assert.equal(ok(journal.acceptPart(base,raw,7,'preview')).kind,'preview');
assert.equal(ok(journal.acceptPart(base,raw,7,'cancel')).kind,'cancelled');
assert.equal(port.current(base.sessionId)?.session.revision,7);
for(const invalid of [{role:'rail-down'},{fields:{hidden:{state:'unset'}}},{points:[[1,2,3]]}]){
  denied(accept(base,{...part,...invalid}),'PART_MISMATCH');
}
denied(accept(base,{...part,contextRef:undefined}),'PART_INVALID');
denied(accept(base,{...part,contextRef:'other'}),'BINDING_MISMATCH');
denied(accept(base,{...part,attachments:[{...snapshot,byteLength:1}]}),'DEPENDENCY_MISSING');
denied(accept(base,part,6),'STALE_PART');
denied(createSessions(demo,{...port,commit:()=>false}).acceptPart(base,raw,7,'confirm'),'STALE_PART');
const receipt=ok(accept(base,part)),s8=receipt.session;
assert.equal(s8.revision,8);
assert.deepEqual(s8.pending,['leg-down']);
assert.equal(receipt.sha256,hash(raw));
assert.deepEqual(partDrawing(ok(journal.confirmedPart(s8,'leg-up'))).coordinates[0],{x:-2.5,y:64,z:4.5});
assert.throws(()=>restoredInput(journal,s8,new Map(),input),/DEPENDENCY/);
assert.equal(ok(accept(base,part)).replay,true);
assert.equal(ok(accept(s8,part)).session.revision,8);
denied(journal.acceptPart(s8,raw+' ',8,'confirm'),'PART_CONFLICT');
denied(accept(s8,{...part,partId:'leg-down',role:'rail-down'}),'PART_CONFLICT');
denied(accept(s8,{...part,resultId:'new'}),'STALE_PART');
denied(journal.transfer(s8,'new-host',8,false),'CANCELLED');
const s9=ok(journal.transfer(s8,'new-host',8,true));
denied(accept(s8,part),'HOST_CHANGED');
const newHost=createSessions(demo,{...port,hostId:'new-host'});
assert.deepEqual(ok(newHost.resume(JSON.stringify(s9),base,'continue')).session,s9);
assert.equal(port.current(base.sessionId)?.originals[hash(raw)],raw);
const old=JSON.stringify({...s9,format:'workflow.session/0'});
denied(newHost.resume(old,base,'continue'),'SESSION_UNSUPPORTED');
const migrate=createSessions(demo,{...port,hostId:'new-host',migratePrevious:raw=>({...JSON.parse(raw),format:'workflow.session/1'})});
const restored=ok(migrate.resume(old,base,'continue'));
assert.equal(restored.original,old);
assert.deepEqual(restored.differences,['MIGRATED_PREVIOUS']);
denied(newHost.resume(JSON.stringify({...s9,format:'workflow.session/2'}),base,'continue'),'SESSION_UNSUPPORTED');
denied(newHost.resume(JSON.stringify(s9),{...base,locale:'en'},'continue'),'BINDING_MISMATCH');
assert.equal(ok(newHost.resume('not-json',base,'archive')).original,'not-json');
// A normal field save must not detach evidence required by a confirmed part.
{
  const root={...base,sessionId:'evidence'};
  packets.set(root.sessionId,{session:root,originals:{}});
  const item={...part,sessionId:root.sessionId,attachments:[snapshot]};
  const accepted=ok(accept(root,item)).session;
  const {sessionId,fields,parts,pending,geometryRefs,referenceRefs}=accepted;
  const next={sessionId,fields,parts,pending,geometryRefs,referenceRefs};
  denied(journal.save(root,next,[],8),'DEPENDENCY_MISSING');
  denied(journal.save(root,next,[{...snapshot,sha256:'a'.repeat(64)}],8),'ATTACHMENT_CONFLICT');
  const kept=ok(journal.save(root,next,undefined,8));
  assert.deepEqual(kept.attachments,[snapshot]);
  assets.clear();
  denied(journal.resume(JSON.stringify(kept),root,'continue'),'DEPENDENCY_MISSING');
  denied(journal.confirmedPart(kept,'leg-up'),'DEPENDENCY_MISSING');
  assets.set(ref,bytes);
  assert.equal(ok(journal.resume(JSON.stringify(kept),root,'continue')).mode,'continue');
  const stored=packets.get(sessionId)!;
  const legacy={...kept,attachments:[]};
  packets.set(sessionId,{...stored,session:legacy});
  denied(journal.resume(JSON.stringify(legacy),root,'continue'),'DEPENDENCY_MISSING');
  denied(journal.confirmedPart(legacy,'leg-up'),'DEPENDENCY_MISSING');
  assert.equal(ok(journal.resume(JSON.stringify(legacy),root,'archive')).original,JSON.stringify(legacy));
  packets.set(sessionId,stored);
  const down={...item,resultId:'two',partId:'leg-down',role:'rail-down',baseRevision:9};
  const shared=ok(accept(kept,down)).session;
  assert.deepEqual(shared.attachments,[snapshot]);
  assert.deepEqual(ok(journal.undoLast(shared,10,true)).attachments,[snapshot]);
}
const sessions=createSessions(binding,port);
const progress:Progress={sessionId:'single',parts:[{partId:'a',role:'marker',state:'open'}],pending:['a'],
  geometryRefs:[],referenceRefs:[],fields:base.fields,configSnapshot:snapshot};
const saved=ok(sessions.save(task,progress));
{
  const disabled=structuredClone(config);
  disabled.application!.workflowAvailability!.zth=disabled.application!.workflowAvailability!.zth.filter(id=>id!==task.flowRef);
  const handle=ok(createContext({projectId:config.projectId,environmentId:'test',locale:'zh-CN',
    hostApiVersion:'1.0.0',selection:ops},{clock:{now:()=>0},worlds:config.application!.worlds,supportedOperations:ops}));
  const scoped=bindWorkflowScope(handle,{worldIds:['zth'],objects:{}},disabled);
  const paused=createSessions({...binding,context:scoped},port);
  const raw=JSON.stringify(saved);
  assert.equal(ok(paused.resume(raw,task,'archive')).original,raw);
  const limited=paused.resume(raw,task,'continue');
  assert(limited.status==='limited'&&limited.value.mode==='read'&&limited.value.original===raw);
  denied(paused.save(task,progress,undefined,0),'DEPENDENCY_MISSING');
  handle.dispose();
}
assert.deepEqual(ok(sessions.resume(JSON.stringify(saved),task,'continue')).session,saved);
assets.clear();
denied(sessions.resume(JSON.stringify(saved),task,'continue'),'DEPENDENCY_MISSING');
assets.set(ref,bytes);
const piece={...part,sessionId:'single',partId:'a',role:'marker',baseRevision:0,contextRef:task.contextRef,points:[[11,64,21]]};
const confirmed=ok(sessions.acceptPart(saved,JSON.stringify(piece),0,'confirm')).session;
const replay=restoredInput(sessions,confirmed,new Map([['a',Object.keys(input.captures)[0]]]),{...input,captures:{}});
assert.deepEqual([replay.inputs.num,replay.inputs.no,replay.inputs.empty,replay.inputs.nullable],[0,false,'',null]);
assert(!Object.hasOwn(replay.inputs,'todo'));
assert.deepEqual(ok(api.complete(task,replay)).records,rows.at(-1).expectedRecords);
const undone=ok(sessions.undoLast(confirmed,1,true));
assert.deepEqual(undone.pending,['a']);assert.equal(undone.revision,2);
assert(ok(sessions.acceptPart(undone,JSON.stringify(piece),2,'confirm')).replay);
denied(sessions.confirmedPart(undone,'a'),'DEPENDENCY_MISSING');
console.log(JSON.stringify({s8,receipt:receipt.sha256,afterTransfer:s9.hostId,afterUndo:undone.revision}));

assert.throws(()=>partDrawing({...part,axes:['x','z'],points:[[0,2]]}),/HEIGHT_REQUIRED/);
assert.deepEqual(partDrawing({...part,axes:['x','z'],points:[[0,2]]},()=>5).point,{x:0,y:5,z:2});
assert.deepEqual(requiredRailParts(false,false,[],'unified'),['dpl','down','up']);
assert.deepEqual(requiredRailParts(true,true,['plf-1']),['sta','pfb','plf-1']);
assert(invalidatedPart('down','dpl','unified',false));
assert(!invalidatedPart('up','dpl','separate',false));
for(const id of ['pfb','plf-2']){
  assert(invalidatedPart(id,'sta',undefined,true));
  assert(!invalidatedPart(id,'sta',undefined,false));
}
const oldRefs=[{ID:'1',unknown:false}];
assert.deepEqual(appendPlatformRefs(oldRefs,'ID',['1','2','2']),[...oldRefs,{ID:'2'}]);
assert.equal(oldRefs.length,1);
const trp=fixture('v1-trp-editing-reference').cases[0],trade=trp.editedValues.Trade;
const pointTask:Task={...task,flowRef:'external-trp-integrated'};
const pointStart=ok(sessions.save(pointTask,{...progress,sessionId:'trp-single'}));
const pointText=JSON.stringify({...piece,sessionId:pointStart.sessionId});
const ext=createRiaHandoff(binding,config,{
  pointSession:t=>t.taskId===pointTask.taskId?{journal:sessions,session:packets.get(pointStart.sessionId)!.session}:undefined,
  group:r=>r.task.flowRef.includes('trp')?[trp.original]:[],
  pending:()=>s8.pending,
  confirmed:(t,state)=>JSON.stringify(state.Trade)===JSON.stringify(trade)&&
    (t.intent==='create'||t.originalRefs?.[0]==='original.json'),
  original:()=>({row:trp.original,others:[],actor:'editing-user'}),
  validate:(_r,rows)=>rows.length===1&&rows[0].Class==='TRP'&&Array.isArray(rows[0].Trade)
});
// Q03-3..5 are the oracle, never derive expected levels from the registrations.
const expected=new Map([
  ['external-railway-integrated',['create','L0 L1','L0 L1','']],
  ['external-station-integrated',['create','L0 L1','L0 L1','']],
  ['external-trp-integrated',['create','L0 L1 L2','L0 L1','L2']],
  ['v3-editor-trp-external',['edit','L0 L2','L0','L2']],
]);
function verifyLevels(flowId:string,direction:string,levels:readonly string[]){
  const oracle=expected.get(flowId);
  const index=['intent','send','receive','takeover'].indexOf(direction);
  assert(oracle&&index>0);
  assert.deepEqual([...levels].sort(),oracle[index].split(' ').filter(Boolean),flowId+' / '+direction);
}
function verifyPoint(step:{kind:string;pending?:string[]}){
  assert.equal(step.kind,'next');
  assert.deepEqual(step.pending,['a']);
}
assert.throws(()=>verifyLevels('external-trp-integrated','send',['L0','L2']),assert.AssertionError);
assert.throws(()=>verifyLevels('external-trp-integrated','receive',['L2']),assert.AssertionError);
assert.throws(()=>verifyLevels('v3-editor-trp-external','send',['L0','L1','L2']),assert.AssertionError);
assert.throws(()=>verifyPoint({kind:'next',pending:[]}),assert.AssertionError);
const matrix=[];
const seen=new Set<string>();
for(const flow of config.workflows.filter(x=>x.mode==='external')){
  const intent=flow.external?.purpose==='edit'?'edit':'create';
  const extTask:Task={...task,flowRef:flow.id,intent,...(intent==='edit'?{originalRefs:['original.json']}:{})};
  const request={task:extTask,direction:'send' as const,level:'L0' as const,input:{Trade:trade}};
  const support=ok(ext.describeSupport(flow.id,intent,'send'));
  const oracle=expected.get(flow.id)!;
  assert(oracle&&!seen.has(flow.id));seen.add(flow.id);
  assert.equal(intent,oracle[0]);
  let index=1;
  for(const direction of ['send','receive','takeover'] as const){
    const actual=ok(ext.describeSupport(flow.id,intent,direction));
    const required=oracle[index++].split(' ').filter(Boolean);
    assert.equal(actual.direction,direction);
    verifyLevels(flow.id,direction,actual.levels);
    for(const level of ['L0','L1','L2','L3'] as const)if(!required.includes(level))
      denied(ext.invoke({...request,direction,level}),'EXTERNAL_STATE_UNSUPPORTED');
    matrix.push(actual);
  }
  denied(ext.describeSupport(flow.id,intent==='edit'?'create':'edit','send'),'EXTERNAL_STATE_UNSUPPORTED');
  denied(ext.invoke({...request,level:'L3'}),'EXTERNAL_STATE_UNSUPPORTED');
  denied(api.complete(extTask,input),'EXTERNAL_STATE_UNSUPPORTED');
  if(flow.id==='external-railway-integrated'||flow.id==='external-station-integrated'){
    assert.deepEqual(ok(ext.invoke({...request,level:'L1',direction:'receive'})),{kind:'next',pending:['leg-down']});
    denied(ext.invoke(request),'DEPENDENCY_MISSING');
    denied(ext.invoke({...request,level:'L2'}),'EXTERNAL_STATE_UNSUPPORTED');
    continue;
  }
  if(intent==='create'){
    const send={...request,level:'L1' as const,input:{partText:pointText}};
    const reply=ok(ext.invoke(send));
    if(reply.kind!=='next')throw Error('point step missing');
    assert.equal(reply.partText,pointText);
    verifyPoint(reply);
    if(process.argv.includes('--send-point')){
      console.log('TRP_PART='+reply.partText);
      process.exit(0);
    }
    const sender=spawnSync(process.execPath,['--import','tsx',process.argv[1],'--send-point'],{encoding:'utf8'});
    assert.equal(sender.status,0,sender.stderr);
    const remote=sender.stdout.split(/\r?\n/).find(line=>line.startsWith('TRP_PART='))?.slice(9);
    assert.equal(remote,pointText);
    const receive={...send,direction:'receive' as const,input:{partText:remote!,decision:'confirm'}};
    for(const bad of [{points:[[1,2,3],[4,5,6]]},{axes:['x','z'],points:[[1,2]]},{role:'rail-up'},
      {contextRef:'other'},{baseRevision:8},{fields:{Trade:{state:'value',value:trade}}}]){
      denied(ext.invoke({...receive,input:{...receive.input,partText:JSON.stringify({...JSON.parse(pointText),...bad})}}),'EXTERNAL_STATE_UNSUPPORTED');
    }
    denied(ext.invoke({...receive,task:{...extTask,worldId:'eden'}}),'EXTERNAL_STATE_UNSUPPORTED');
    denied(ext.invoke(request),'EXTERNAL_STATE_UNSUPPORTED');
    for(const decision of ['preview','cancel']){
      assert.equal(ok(ext.invoke({...receive,input:{...receive.input,decision}})).kind,'next');
      assert.equal(packets.get(pointStart.sessionId)!.session.revision,0);
    }
    for(const replay of [false,true]){
      assert.deepEqual(ok(ext.invoke(receive)),{kind:'next',pending:[],revision:1,replay});
    }
    denied(ext.invoke({...receive,input:{...receive.input,partText:pointText+' '}}),'EXTERNAL_STATE_UNSUPPORTED');
    denied(ext.invoke({...receive,input:{...receive.input,partText:JSON.stringify({...JSON.parse(pointText),resultId:'old'})}}),'EXTERNAL_STATE_UNSUPPORTED');
  }
  assert.equal(ok(ext.invoke(request)).kind,'candidate');
  const complete=ok(createWorkflow(binding,config,riaWorkflowRules(config),ext).complete(extTask,input));
  assert.equal(complete.records.length,1);
  assert.equal(complete.orderedOutputs[0].outputId,'trp-point');
  assert.deepEqual(readGroup(complete).byId['trp-point'].record,complete.records[0]);
  assert.deepEqual(complete.baselineRefs,extTask.originalRefs??[]);
  if(intent==='create')assert.deepEqual(complete.records[0].CoordP,[[11,64,21]]);
  const checkpoint=ok(ext.invoke({...request,level:'L2'}));
  if(checkpoint.kind!=='checkpoint')throw Error('no checkpoint');
  const takeover={...request,level:'L2' as const,direction:'takeover' as const};
  const file=JSON.parse(JSON.stringify({...support,state:checkpoint.state}));
  denied(ext.resume({...file,stateFormat:'ria.trade/2'},takeover),'EXTERNAL_STATE_UNSUPPORTED');
  denied(ext.resume({...file,state:{...file.state,Trade:[]}},takeover),'EXTERNAL_STATE_UNSUPPORTED');
  denied(ext.resume(file,{...takeover,task:{...extTask,taskId:'other'}}),'EXTERNAL_STATE_UNSUPPORTED');
  const step=ok(ext.resume(file,takeover));
  if(step.kind!=='candidate')throw Error('no candidate');
  const row=step.records[0];
  assert.deepEqual(row.opaque,trp.original.opaque);
  assert.deepEqual((row.extensions as any).foreign,trp.original.extensions.foreign);
  assert.deepEqual(row.Trade,trade);
  if(intent==='create')assert.deepEqual(row.CoordP,[[11,64,21]]);
  if(intent==='edit')assert.equal(row.ModifityBy,'editing-user');
}
assert.deepEqual(seen,new Set(expected.keys()));
assert.equal(matrix.length,12);
console.log(JSON.stringify({matrix}));
assert.throws(()=>createExternal(binding,[{} as any],()=>false),/IMPLEMENTATION_CONFLICT/);
ext.dispose();
denied(ext.describeSupport('external-railway-integrated','create','send'),'EXTERNAL_STATE_UNSUPPORTED');
context.dispose();
denied(api.describe(task.flowRef,'create'),'CONTEXT_MISMATCH');
console.log('S05 workflow, offline assembly, file handoff and host support checks passed');
