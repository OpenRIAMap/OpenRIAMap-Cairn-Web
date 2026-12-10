import {prepareIdBatch,assertIdBatchCurrent,inspectIdAssociations} from '../../src/configStudio/idBatchTransaction';
import assert from 'node:assert/strict';
import {FeatureRelationSnapshot,relationSnapshot,relationMetrics,parseFieldPath,rawFieldValue} from '../../src/configStudio/featureRelations';
import {c26ConfigurationProblems} from '../../src/configStudio/c26Validation';
import {collectCapsules} from '../../src/configStudio/capsuleCollection';
import type {ConfigPackageV3,FieldDefinition,InheritanceTarget,MountedFeatureRecord,ValueSchema} from '../../src/configStudio/types';
const target=(kind:string,fields:string[]):InheritanceTarget=>({targetScope:{rows:[{id:kind,condition:'include',path:{class:'RIL',kind}}]},matchField:'ID',fields});
const field=(key:string,valueSchema?:ValueSchema,inheritanceTarget?:InheritanceTarget):FieldDefinition=>({fieldId:key,key,type:valueSchema?'nested':'string',input:valueSchema?'nested':'text',cardinality:'single',labels:{zh:key,en:''},description:{zh:'',en:''},...(valueSchema?{valueSchema}:{}),...(inheritanceTarget?{inheritanceTarget,format:'inheritanceTarget'}:{})});
const node=(kind:string,fields:FieldDefinition[])=>({nodeId:kind,path:{class:'RIL',kind},fields,geometryProfiles:{},inheritDown:{fields:true,display:true,card:true}});
const config={
 contractRevision:26,
 nodes:[
  node('DPL',[field('color')]),
  node('STA',[field('DPLID',undefined,target('DPL',['ID','Name','color']))]),
  node('PLF',[
   field('staID',undefined,target('STA',['ID','DPLID.color'])),
   field('lines',{type:'array',items:{type:'object',properties:{
    ID:{type:'string',inheritanceTarget:target('RLE',['ID','Name','color'])},
    Avaliable:{type:'boolean'}
   },required:['ID']}})
  ]),
  node('RLE',[field('color')]),
  node('STB',[field('platforms',{type:'array',items:{type:'object',properties:{
   ID:{type:'string',inheritanceTarget:target('PLF',['ID','staID.DPLID.color','lines[*].ID'])}
  },required:['ID']}})])
 ],
 application:{preferences:{},worlds:[
  {id:'zth',prefix:'Z',numericCode:0,label:{zh:'零洲',en:'ZTH'}},
  {id:'eden',prefix:'E',numericCode:1,label:{zh:'伊甸',en:'Eden'}}
 ]}
} as unknown as ConfigPackageV3;
const records=[
 {World:'zth',Class:'RIL',Kind:'DPL',ID:'D',Name:'展示线',color:'#123456'},
 {World:'zth',Class:'RIL',Kind:'STA',ID:'S',DPLID:'D'},
 {World:'zth',Class:'RIL',Kind:'RLE',ID:'L',Name:'运行线',color:'#f00'},
 {World:'eden',Class:'RIL',Kind:'RLE',ID:'L',Name:'另一个世界',color:'#fff'},
 {World:'zth',Class:'RIL',Kind:'PLF',ID:'P',staID:'S',lines:[{ID:'L',Avaliable:false}]},
 {World:'zth',Class:'RIL',Kind:'STB',ID:'B',platforms:[{ID:'P'}],Notes:'文本中有 P 也不应改写'},
] as MountedFeatureRecord[];
const before=JSON.stringify(records),s=relationSnapshot(config,records,'v1','zth');
assert.equal(s.read(records[4],'staID','raw'),'S');
assert.equal(s.read(records[4],'staID','auto'),'S');
assert.equal(s.read(records[4],'staID.DPLID.color'),'#123456');
assert.deepEqual(s.read(records[4],'staID.DPLID'),{color:'#123456'});
assert.deepEqual(s.read(records[5],'platforms[*].ID.lines[*].ID.Name'),[['运行线']]);
assert.deepEqual(s.read(records[4],'lines[*].ID','raw'),['L']);
assert.equal(s.read(records[4],'lines[0].Avaliable'),false);
assert.equal(rawFieldValue({a:[{n:0}]},'a[*].n') instanceof Array,true);
assert.equal(s.incoming(records[4]).length,1);
assert.equal(s.slots.some(slot=>slot.path[0]==='Notes'),false);
assert.equal(JSON.stringify(records),before,'Raw records must not acquire projected objects');
const counts={...relationMetrics};
assert.equal(relationSnapshot(config,[...records],'v1','zth'),s);
for(let zoom=0;zoom<100;zoom++)assert.equal(s.read(records[4],'staID.DPLID.color'),'#123456');
assert.equal(relationMetrics.snapshots,counts.snapshots,'Viewport operations must reuse the snapshot');
assert.equal(relationMetrics.reads,counts.reads);
assert.equal(s.validate().filter(i=>i.severity==='error').length,0);
assert.throws(()=>parseFieldPath('constructor.prototype'));
assert.throws(()=>parseFieldPath('lines[evil].ID'));
const missing=new FeatureRelationSnapshot(config,records.filter(r=>r.ID!=='L'),'missing');
assert.equal(missing.validate('warning').some(i=>i.code==='missing'&&i.severity==='warning'),true);
const ambiguous=new FeatureRelationSnapshot(config,[...records,{...records[2],Name:'冲突'}],'ambiguous');
assert.equal(ambiguous.validate('warning').some(i=>i.code==='ambiguous'&&i.severity==='error'),true);
const cycleConfig={...config,nodes:[node('A',[field('back',undefined,target('B',['back']))]),node('B',[field('back',undefined,target('A',['back']))])]} as ConfigPackageV3;
const cyclic=[{World:'zth',Class:'RIL',Kind:'A',ID:'A',back:'B'},{World:'zth',Class:'RIL',Kind:'B',ID:'B',back:'A'}] as MountedFeatureRecord[];
assert.equal(new FeatureRelationSnapshot(cycleConfig,cyclic,'cycle').validate().some(i=>i.code==='cycle'),true);
assert.equal(c26ConfigurationProblems(cycleConfig).some(i=>i.message.includes('展开循环')),true);
const finite={...config,nodes:[node('A',[field('back',undefined,target('B',['back.ID']))]),node('B',[field('back',undefined,target('A',['back.ID']))])]} as ConfigPackageV3;
assert.equal(c26ConfigurationProblems(finite).some(i=>i.message.includes('展开循环')),false,'Relation cycles with finite scalar projections are allowed');
assert.equal(new FeatureRelationSnapshot(finite,cyclic,'finite').validate().some(i=>i.code==='cycle'),false);
const terminals=collectCapsules(records[5],{sources:['platforms[*].ID'],sourceMode:'inherited',collection:'terminalTargets',terminalScope:target('RLE',[]).targetScope,nameField:'Name',colorField:'color',deduplicate:'first',missing:'hide',clickable:true},s);
assert.equal(terminals.groups.flatMap(g=>g.items).length,1);
assert.deepEqual(terminals.groups.flatMap(g=>g.items).map(v=>[v.name,v.color,v.targetId]),[['运行线','#f00','L']]);
const rawChips={...records[5],chips:[{Name:'A',color:'#f00',ID:'a1'},{Name:'B',color:'#00f',ID:'b'},{Name:'A',color:'#0f0',ID:'a2'}]} as MountedFeatureRecord;
const settings={sources:['chips'],sourceMode:'raw' as const,collection:'values' as const,nameField:'Name',colorField:'color',deduplicate:'last' as const,missing:'hide' as const};
assert.deepEqual(collectCapsules(rawChips,settings).groups.flatMap(g=>g.items).map(v=>[v.name,v.color]),[['B','#00f'],['A','#0f0']],'Last dedupe retains original order and winning color');
assert.deepEqual(collectCapsules(rawChips,{...settings,deduplicate:'first'}).groups.flatMap(g=>g.items).map(v=>[v.name,v.color]),[['A','#f00'],['B','#00f']]);
assert.equal(collectCapsules(rawChips,{...settings,deduplicate:'none'}).groups.flatMap(g=>g.items).length,3);
assert.equal(collectCapsules({...rawChips,chips:[{Name:'A'}]},settings).groups.length,0,'No implicit fallback color');
assert.equal(collectCapsules({...rawChips,chips:[{Name:'A'}]},{...settings,missing:'fallback',fallbackColor:'#888'}).groups[0].items[0].color,'#888');
console.log('Feature relations: raw/projection isolation, nested grouping, false/0, world identity, exact slots, cycles and viewport reuse passed.');

const batchSnapshot={config,records,world:'zth',revision:'local-v1'};
const batch=await prepareIdBatch(batchSnapshot,'L',{...records[2],ID:'L_NEW',Name:'已编辑运行线'});
assert.equal(inspectIdAssociations(batchSnapshot,'L').length,1);
assert.equal(batch.writes.length,2);
assert.equal(batch.writes.find(w=>w.before.ID==='P')!.after.lines[0].ID,'L_NEW');
assert.equal(batch.writes.find(w=>w.before.ID==='P')!.after.lines[0].Avaliable,false);
assert.equal(batch.writes.find(w=>w.before.ID==='L')!.after.Name,'已编辑运行线');
assert.equal(records[4].lines[0].ID,'L','Preflight must not mutate data');
assert.equal(batch.deleteOriginal.ID,'L');
assert.doesNotThrow(()=>assertIdBatchCurrent(batch,batchSnapshot));
assert.throws(()=>assertIdBatchCurrent(batch,{...batchSnapshot,revision:'other-window'}),/重新预检/);
assert.throws(()=>assertIdBatchCurrent(batch,{...batchSnapshot,records:[...records,{...records[2],ID:'other'}]}),/重新预检/);
await assert.rejects(prepareIdBatch(batchSnapshot,'L',{...records[2],ID:'P'}),/占用/);
const controller=new AbortController();controller.abort();
await assert.rejects(prepareIdBatch(batchSnapshot,'L',{...records[2],ID:'NEW'},{signal:controller.signal}),{name:'AbortError'});
assert.equal(JSON.stringify(records),before,'Cancellation and preflight preserve all raw records');
console.log('ID batch: exact nested patches, false/unknown preservation, stale precondition, duplicate rejection and cancellation passed.');
