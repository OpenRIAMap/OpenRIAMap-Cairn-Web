import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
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
const config:ConfigPackageV3=read('public'+current.configUrl);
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
const binding={context,contextRef:current.configSha256,worldId:'zth'};
const rows=fixture('core-workflow');
const requests=rows.map((f:any,i:number)=>({
  task:{taskId:'task-'+i,flowRef:f.id,worldId:f.world,intent:'create',contextRef:current.configSha256,
    locale:'zh-CN',evaluationTime:new Date(f.fixed).toISOString()},
  input:{inputs:f.inputs,captures:f.captures,classifications:f.classifications},operation:'complete'
}));
const cli=spawnSync(process.execPath,['--import','tsx','scripts/config-tools/workflow-offline.ts'],
  {input:JSON.stringify(requests),encoding:'utf8',env:{...process.env,TZ:'UTC'}});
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
const records=ok(multi.complete(task,both)).records;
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
const sessions=createSessions(binding,port);
const progress:Progress={sessionId:'single',parts:[{partId:'a',role:'marker',state:'open'}],pending:['a'],
  geometryRefs:[],referenceRefs:[],fields:base.fields,configSnapshot:snapshot};
const saved=ok(sessions.save(task,progress));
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
const ext=createRiaHandoff(binding,config,{
  group:r=>r.task.flowRef.includes('trp')?[trp.original]:[],
  pending:()=>s8.pending,
  confirmed:(t,state)=>JSON.stringify(state.Trade)===JSON.stringify(trade)&&
    (t.intent==='create'||t.originalRefs?.[0]==='original.json'),
  original:()=>({row:trp.original,others:[],actor:'editing-user'}),
  validate:(_r,rows)=>rows.length===1&&rows[0].Class==='TRP'&&Array.isArray(rows[0].Trade)
});
const matrix=[];
for(const flow of config.workflows.filter(x=>x.mode==='external')){
  const intent=flow.external?.purpose==='edit'?'edit':'create';
  const extTask:Task={...task,flowRef:flow.id,intent,...(intent==='edit'?{originalRefs:['original.json']}:{})};
  const request={task:extTask,direction:'send' as const,level:'L0' as const,input:{Trade:trade}};
  const support=ok(ext.describeSupport(flow.id,intent,'send'));
  for(const direction of ['send','receive','takeover'] as const){
    matrix.push(ok(ext.describeSupport(flow.id,intent,direction)));
  }
  denied(ext.describeSupport(flow.id,intent==='edit'?'create':'edit','send'),'EXTERNAL_STATE_UNSUPPORTED');
  denied(ext.invoke({...request,level:'L3'}),'EXTERNAL_STATE_UNSUPPORTED');
  denied(api.complete(extTask,input),'EXTERNAL_STATE_UNSUPPORTED');
  if(support.levels.includes('L1')){
    assert.deepEqual(ok(ext.invoke({...request,level:'L1',direction:'receive'})),{kind:'next',pending:['leg-down']});
    denied(ext.invoke(request),'DEPENDENCY_MISSING');
    denied(ext.invoke({...request,level:'L2'}),'EXTERNAL_STATE_UNSUPPORTED');
    continue;
  }
  assert.equal(ok(ext.invoke(request)).kind,'candidate');
  assert.equal(ok(createWorkflow(binding,config,riaWorkflowRules(config),ext).complete(extTask,input)).records.length,1);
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
  if(intent==='edit')assert.equal(row.ModifityBy,'editing-user');
}
assert.equal(matrix.length,12);
console.log(JSON.stringify({matrix}));
assert.throws(()=>createExternal(binding,[{} as any],()=>false),/IMPLEMENTATION_CONFLICT/);
ext.dispose();
denied(ext.describeSupport('external-railway-integrated','create','send'),'EXTERNAL_STATE_UNSUPPORTED');
context.dispose();
denied(api.describe(task.flowRef,'create'),'CONTEXT_MISMATCH');
console.log('S05 workflow, offline assembly, file handoff and host support checks passed');
