// Consumer fixture. Executed from an empty host after the producer is removed.
const assert=require('node:assert/strict');
const loaded=[];
const api=key=>{loaded.push(key);return require('@cairn-local/isolated/'+key);};
const workflow=api('workflow');
assert.equal(typeof workflow.createWorkflow,'function');
assert.doesNotMatch(Object.keys(require.cache).join('\n').replaceAll('\\','/'),
  /\/(studio-core|navigation|display|configStudio|react|leaflet|hosts)\//);
const world={id:'moon',enabled:true,default:true,numericCode:7,prefix:'M',label:{en:'Moon',zh:'月'}};
const operations=['workflow.describe','workflow.evaluate','workflow.complete'];
const {createContext,readJson}=workflow;
function ok(result){
  assert.equal(result.status,'ok',JSON.stringify(result));
  return result.value;
}
const configText=JSON.stringify({schemaVersion:'cairnmap.config-package.v3',projectId:'sample',revision:1,contractRevision:27,
  packageId:'local',application:{worlds:[world],workflowAvailability:{moon:['mark']}},nodes:[],
  workflows:[{id:'mark',mode:'composed',
    steps:[{id:'pin',kind:'geometry',geometry:['Point'],outputId:'spot',controls:[]}],
    outputs:[{id:'spot',classification:{class:'landmark'},geometry:{selected:'Point'},assignments:[]}]}]});
const doc=readJson(configText);
assert.throws(()=>readJson('{"duplicate":1,"duplicate":2}'));
const clock={now:()=>0};
const context=ok(createContext({projectId:doc.projectId,environmentId:'local',locale:'en',
  hostApiVersion:'1.0.0',selection:operations},{worlds:[world],clock,supportedOperations:operations}));
const assembler=workflow.createAssembler({
  now:clock.now,workflowWorld:()=>world,resolveWorkflowFields:(_,flow)=>flow,
  workflowClassificationGroup:()=>({paths:[{class:'landmark'}]}),
  outputAcceptsClassification:(_,output,choice)=>choice.class===output.classification.class,
  recordClassificationEligible:(_,choice,type)=>choice.class==='landmark'&&type==='Point',
  finalizeV3WorkflowRecord:(_,output,record,{geometry})=>({...record,ID:output.id,Type:'Points',
    CoordP:geometry.parts.map(p=>[p.x,p.y,p.z])})
});
const binding={context,worldId:world.id,contextRef:'fixed-local'};
const form=workflow.createWorkflow(binding,doc,{resolve:x=>x,fields:()=>[],records:()=>[],date:x=>new Date(x),
  allowsParts:()=>false,assemble:assembler.assemble,prepare:(_,rows)=>rows.map(row=>row.record)});
const task={worldId:'moon',contextRef:binding.contextRef,intent:'create',taskId:'t1',flowRef:'mark',
  locale:'en',evaluationTime:new Date(0).toISOString()};
const input={inputs:{},captures:{},classifications:{}};
assert.equal(ok(form.describe('mark','create')).steps[0].id,'pin');
const missing=form.complete(task,input);
assert.equal(missing.status,'missing');
assert.equal(missing.diagnostics[0].code,'DEPENDENCY_MISSING');
assert.deepEqual(missing.missing,['spot']);
input.captures.spot={coordinates:[{x:8,y:60,z:-12}]};
ok(form.evaluate(task,input));
const group=ok(form.complete(task,input));
assert.deepEqual(group.records[0].CoordP,[[8,60,-12]]);
assert.equal(group.records[0].World,'moon');
assert.equal(group.records[0].Class,'landmark');
assert.notEqual(form.complete({...task,worldId:'foreign'},input).status,'ok');
assert.notEqual(form.describe('absent','create').status,'ok');
context.dispose();
assert.notEqual(form.describe('mark','create').status,'ok');
assert.deepEqual(loaded,['workflow']);
assert.throws(()=>api('lib/src/core/foundation/context.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
assert.equal(api('foundation').createContext,createContext);
assert.equal(typeof api('data').createViews,'function');
assert.equal(typeof api('navigation').createNavigation,'function');
assert.equal(typeof api('configuration').decodeConfiguration,'function');
assert.equal(typeof api('dataSourceSelection').createDataSourceSelectionController,'function');
const plan=api('display').chooseDisplaySource;
const available={signature:'s',complete:true};
assert.equal(plan('browse',true,'s',available),'plan');
assert.equal(plan('browse',false,'s',available),'native');
assert.equal(plan('edit',true,'s',available),'native');
assert.equal(plan('browse',true,'other',available),'native');
assert.equal(api('format').format({en:'Hi {id}',zh:'你好'},'en',{id:7}),'Hi 7');
const studio=api('studio-core');
const address={projectId:'sample',environmentId:'local',workspaceId:'draft'};
const editor=studio.createEditor(studio.openWorkspace(address,doc,['workflow']));
editor.applyChange(0,{buffers:{field:'unsaved'}});
assert.equal(studio.exportDraft(editor.read()).buffers.field,'unsaved');
assert.throws(()=>editor.exportCandidate(1,()=>({valid:true,issues:[]})),/UNFINISHED/);
console.log('Verified workflow-only form, point assembly, missing data, world, presentation, editor and entry boundaries.');
