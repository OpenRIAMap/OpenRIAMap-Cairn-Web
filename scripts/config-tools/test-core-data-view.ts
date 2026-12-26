import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext} from '../../src/core/foundation/context';
import type {Result} from '../../src/core/foundation/diagnostics';
import {createViews,createReader,isSlice,isViewIdentity,selectEdits,type DataSlice,type Row,type ReaderPort} from '../../src/core/data';
import {ruleView} from '../../src/components/Rules/data/ruleView';
import {clearTemporaryRuleSession,writeTemporaryRuleDeleteIds,writeTemporaryRuleSources} from '../../src/components/Rules/data/temporaryRuleSession';
import {buildRecordsFromJson} from '../../src/components/Rules/data/buildRecordsFromJson';
import {roadNetworkFromRecords} from '../../src/core/project/roadNetwork';
import {createNavigationContext} from '../../src/core/project/navigationRuntime';
import {getRuleSearchPool,releaseRuleSearchPool,setRuleSearchPool} from '../../src/components/Rules/search/ruleSearchRegistry';
import {effectiveMappingRecords} from '../../src/components/Mapping/Workflow/effectiveMappingRecords';

function ok<T>(result:Result<T>):T{
  if(result.status==='ok'||result.status==='limited')return result.value;
  throw Error(JSON.stringify(result));
}
function rejected(result:Result<unknown>,code:string){
  assert(['unavailable','cancelled','missing'].includes(result.status));
  assert.equal(result.diagnostics[0].code,code);
  assert(!('value'in result));
}
const operations=['data.view.openView','data.view.query','data.view.lookup','data.view.close','data.reader.read'];
function project(id:string,selection=operations){
  return ok(createContext({projectId:id,hostApiVersion:'1.0.0',environmentId:'test',locale:'zh',selection},
    {clock:{now:()=>0},supportedOperations:selection,worlds:[{id:'zth',prefix:'Z',numericCode:1,enabled:true,label:{zh:'零洲'}}]}));
}
const context=project('a'),binding={context,contextRef:context.instanceId};
const describe=(row:Row,world:string)=>({worldId:String(row.World??world),id:String(row.ID??''),category:String(row.Class),
  label:String(row.Name),...(row.OID?{oid:String(row.OID)}:{}),references:row.link?[String(row.link)]:[]});
const views=createViews(binding,describe);
const road=JSON.parse(readFileSync('scripts/config-tools/fixtures/navigation-canonical-records.json','utf8'))
  .find((r:Row)=>r.ID==='road-main');
const source:DataSlice={format:'data.slice/1',contextRef:binding.contextRef,worldId:'zth',sourceRef:'origin',snapshotRef:'release73',
  scope:'roads',worldVersion:69,coverage:'complete',truncated:false,evidenceRefs:['local-proof'],
  records:[{...road,OID:'Z1'},{ID:'b',Class:'ROD',link:'road-main'},{ID:'a',Class:'STN'}]};
const empty={...source,records:[]};
const partial={...empty,coverage:'partial' as const,evidenceRefs:[],truncated:true};
assert(isSlice(source)&&isSlice(partial));
for(const invalid of [{...source,truncated:true},{...source,evidenceRefs:[]},{...source,nextCursor:'x'},
  {...source,unexpected:1},{...source,worldVersion:null},{...source,worldVersion:-1}])assert(!isSlice(invalid));
assert(!isViewIdentity({...source,format:'data.view/1'}));
const formal=ok(views.openView(source,undefined,'formal'));
assert(isViewIdentity(formal.identity));
assert(!isViewIdentity({...formal.identity,overlayId:'rogue'}));
assert.equal(ok(formal.lookup({oid:'Z1'})).record?.ID,'road-main');
assert(Object.isFrozen(ok(formal.lookup({oid:'Z1'})).record?.CoordL));
assert(!Object.isFrozen(road.CoordL));
assert.equal(ok(formal.query({references:'road-main'})).records[0].ID,'b');
const first=ok(formal.query({order:'id',limit:1}));
assert.equal(first.records[0].ID,'a');
assert.equal(ok(formal.query({order:'id',limit:1},first.nextCursor)).records[0].ID,'b');
rejected(formal.query({limit:1},first.nextCursor),'VIEW_STALE');
const overlay={base:{contextRef:source.contextRef,worldId:'zth',sourceRef:'origin',snapshotRef:'release73',
  scope:'roads',worldVersion:69},id:'draft',revision:1,remove:[{id:'road-main',oid:'Z1'}],replace:[],records:[]};
rejected(views.openView(source,overlay,'formal'),'VIEW_INVALID');
for(const drift of [{sourceRef:'backup'},{worldVersion:70},{scope:'other'},{snapshotRef:'release74'},
  {worldId:'eden'},{contextRef:'other'}])
  rejected(views.openView(source,{...overlay,base:{...overlay.base,...drift}},'preview'),'SNAPSHOT_MISMATCH');
const preview=ok(views.openView(source,overlay,'preview'));
assert(ok(preview.lookup({oid:'Z1'})).deleted);
assert.equal(ok(preview.query({search:'测试道路'})).records.length,0);
assert.notEqual(formal.key,preview.key);
rejected(preview.query({order:'id',limit:1},first.nextCursor),'VIEW_STALE');
for(const invalid of [[...source.records,{ID:'b'}],[{ID:'a',OID:'Z1'},{ID:'c',OID:'Z1'}],[{ID:'x',World:'other'}]])
  rejected(views.openView({...source,records:invalid},undefined,'preview'),'IDENTITY_CONFLICT');
rejected(views.openView(source,{...overlay,revision:0},'preview'),'VIEW_INVALID');
rejected(views.openView(source,{...overlay,remove:[{id:'b',oid:'Z1'}]},'preview'),'IDENTITY_CONFLICT');
assert(!preview.closed);
const changed=ok(views.openView(source,{...overlay,revision:2,remove:[],replace:[{oid:'Z1'}],records:[{ID:'new',OID:'Z1'}]},'preview'));
assert.equal(ok(changed.lookup({oid:'Z1'})).record?.ID,'new');
rejected(preview.query(),'VIEW_STALE');
assert(!formal.closed);
const initial=ok(views.openView(partial,undefined,'review'));
rejected(initial.lookup({id:'station'}),'COVERAGE_INCOMPLETE');
assert.equal(initial.query().status,'missing');
assert.equal(ok(views.openView(empty,undefined,'edit')).query().status,'ok');
const denied=createViews({context:project('denied',[]),contextRef:binding.contextRef},describe);
rejected(denied.openView(empty,undefined,'formal'),'SOURCE_DENIED');
denied.dispose();
const other=project('b'),independent=createViews({context:other,contextRef:other.instanceId},describe);
rejected(independent.openView(source,undefined,'formal'),'SNAPSHOT_MISMATCH');
const independentView=ok(independent.openView({...source,contextRef:other.instanceId},undefined,'formal'));
assert.notEqual(independentView.key,formal.key);
const aborted=new AbortController();aborted.abort();
rejected(views.openView(empty,undefined,'formal',aborted.signal),'CANCELLED');
assert(!formal.closed);
for(const drift of [{scope:'other'},{worldVersion:70},{sourceRef:'other'},{worldId:'other'},{snapshotRef:'other'},{contextRef:'other'}])
  rejected(views.supplement(initial,{...source,...drift}),'SNAPSHOT_MISMATCH');
assert(!initial.closed);
const firstSlice=ok(views.supplement(initial,{...partial,records:[{ID:'a',Class:'STN'}]}));
assert.equal(firstSlice.query().status,'limited');
rejected(views.supplement(firstSlice,{...partial,records:[{ID:'b'},{ID:'b'}]}),'IDENTITY_CONFLICT');
rejected(views.supplement(firstSlice,empty),'COVERAGE_CONFLICT');
rejected(views.supplement(firstSlice,{...partial,records:[{ID:'a',Class:'other'}]}),'IDENTITY_CONFLICT');
let starts=0,aborts=0,allowed=false;
const grant={},isolated:unknown[]=[];
let complete:(value:unknown)=>void=()=>{},expire=()=>{};
const port:ReaderPort={approvedSource:grant,allows:s=>allowed&&s.scope==='roads'&&s.sourceRef==='origin',
  start(){starts++;return {response:new Promise(resolve=>{complete=resolve;}),abort(){aborts++;}};},
  deadline(fn){expire=fn;return ()=>{};},isolate(value){isolated.push(value);}};
const reader=createReader(binding,port);
const read=(s=source,signal?:AbortSignal)=>reader.read(grant,'roads',s,signal);
rejected(await read(),'SOURCE_DENIED');
allowed=true;
rejected(await reader.read({},'roads',source),'SOURCE_DENIED');
rejected(await read({...source,sourceRef:'other'}),'SOURCE_DENIED');
rejected(await read(source,aborted.signal),'CANCELLED');
assert.equal(starts,0);
for(const variant of [{worldVersion:70},{snapshotRef:'other'},{worldVersion:null},{worldId:'other'},{scope:'other'},{sourceRef:'other'}]){
  const promise=read();complete({...source,...variant});rejected(await promise,'SNAPSHOT_MISMATCH');
}
assert.equal(isolated.length,6);
let request=read();expire();complete(source);rejected(await request,'READ_TIMEOUT');
const cancel=new AbortController();
request=read(source,cancel.signal);cancel.abort();complete(source);rejected(await request,'CANCELLED');
request=read();allowed=false;complete(source);rejected(await request,'SOURCE_DENIED');
allowed=true;
request=read();complete(source);
const supplied=ok(await request);
assert(!firstSlice.closed);
rejected(views.supplement(initial,supplied),'VIEW_STALE');
const upgraded=ok(views.supplement(firstSlice,supplied));
assert(initial.closed);
assert.equal(ok(upgraded.query()).records.length,3);
assert.equal(context.resources().requests,0);
assert(!formal.closed);
upgraded.close();upgraded.close();rejected(upgraded.query(),'VIEW_STALE');
request=read();context.dispose();complete(source);rejected(await request,'CANCELLED');
assert.equal(aborts,3);assert(formal.closed&&changed.closed&&!independentView.closed);
assert.deepEqual(context.resources(),{requests:0,subscriptions:0});
other.dispose();reader.dispose();

const config=JSON.parse(readFileSync('public'+JSON.parse(readFileSync('public/configuration/current.json','utf8')).configUrl,'utf8'));
const navigation=createNavigationContext(config.application,config);
const dataset={worldId:'zth',sourceId:'cos',transportId:'local',releaseId:'73',formalVersion:69,features:[road]};
const opened=ruleView(dataset,'zth','formal');
const build=(view:typeof opened)=>roadNetworkFromRecords(view.identity.purpose+':zth',view.records,navigation,view.key);
const graph=build(opened);
assert(graph.segIndex.length>0);
try{
  writeTemporaryRuleSources({zth:[{worldId:'zth',uid:'draft',enabled:true,items:[]}]});
  writeTemporaryRuleDeleteIds({zth:['road-main']});
  const active=ruleView(dataset,'zth');
  assert.equal(active.identity.purpose,'preview');
  assert.equal(active.records.length,0);
  const rendered=buildRecordsFromJson(active.records,'preview');
  assert.equal(rendered.length,0);
  const original=buildRecordsFromJson(opened.records,'formal');
  assert.equal(original.length,1);
  setRuleSearchPool('zth',original,opened.key);
  setRuleSearchPool('zth',rendered,active.key);
  releaseRuleSearchPool('zth',original);
  assert.equal(getRuleSearchPool('zth').length,0);
  const edited=effectiveMappingRecords(config,[road],[],[{worldId:'zth',ID:'road-main',classCode:'ROD'}]);
  assert.equal(edited.length,0);
  const renamed=selectEdits(String,[{...road,OID:'Z1'}],[{...road,ID:'new',OID:'Z1'}]);
  assert.deepEqual(renamed.map(x=>x.ID),['new']);
  assert.equal(build(active).segIndex.length,0);
  assert.equal(build(ruleView(dataset,'zth','formal')),graph);
  assert.notEqual(ruleView({...dataset,sourceId:'mirror'},'zth').key,active.key);
  assert.notEqual(ruleView({...dataset,releaseId:'new'},'zth').key,active.key);
  releaseRuleSearchPool('zth',rendered);
}finally{clearTemporaryRuleSession();}
assert.equal(ruleView(dataset,'zth').key,opened.key);
console.log(JSON.stringify({starts,aborts,isolated:isolated.length,segments:graph.segIndex.length,previewSegments:0}));
