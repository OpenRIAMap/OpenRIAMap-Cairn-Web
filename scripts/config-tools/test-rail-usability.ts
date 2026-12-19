import assert from 'node:assert/strict';
import {orderFeatureFields} from '../../src/configStudio/featureFieldOrder';
import {railCaptureIdIssues} from '../../src/configStudio/railCaptureIdValidation';
import fs from 'node:fs';
import {buildC27RailConfiguration} from '../../src/configStudio/c27RailConfiguration';
import {buildRailUsabilityConfiguration} from '../../src/configStudio/railUsabilityConfiguration';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import {captureId,captureInitialSlots,captureInputIssues,railCaptureDefinition} from '../../src/configStudio/railCaptureDefinition';
import {FeatureRelationSnapshot} from '../../src/configStudio/featureRelations';
import {materializeFeatureCache} from '../../src/components/Common/featureJsonCacheView';
import {workflowOutputColor,fixedDrawingColor} from '../../src/components/Mapping/core/drawingColor';
import {projectedFeatureCenter} from '../../src/core/geometry/featureFocus';
import {flattenMultipartCoordinates} from '../../src/core/geometry/multipartGeometry';
import type {MountedFeatureRecord} from '../../src/configStudio/types';

const source=buildC27RailConfiguration(JSON.parse(fs.readFileSync('public/configuration/releases/2cf712ab843948a956f7b7fcfeef033fe64653a5fc22435ebe72364b63fdb92a/config.json','utf8'))).config;
const original=structuredClone(source),config=buildRailUsabilityConfiguration(source);
assert.deepEqual(source,original,'Never modify the supplied formal configuration');
assert(validateConfigPackage(config).valid);
assert.equal(config.revision,source.revision+1);assert.equal(config.contractRevision,27);
assert.deepEqual(config.application,source.application);
const owner=config.workflows.find(w=>w.external?.componentKey==='stationWorkflow')!;
const plf=railCaptureDefinition(config,owner,'platform');
assert.equal(config.workflows.length,source.workflows.length,'No creation definition added or retired');
for(const workflow of source.workflows.filter(w=>w.id!==plf.id))assert.deepEqual(config.workflows.find(w=>w.id===workflow.id),workflow,'Other workflows and ordinary editing definitions retained');
for(const node of source.nodes.filter(n=>n.path.class!=='RIL'||n.path.kind!=='PLF'||n.path.skind))assert.deepEqual(config.nodes.find(n=>n.nodeId===node.nodeId),node);
for(const role of ['stationArea','platformFootprint'] as const)assert.deepEqual(railCaptureDefinition(config,owner,role),railCaptureDefinition(source,owner,role),'STA/PFB parameters, defaults and assembly unchanged');
const values=captureInitialSlots(plf,{CAP_BUREAU:'C',CAP_LINE:'1',CAP_STATION:'04',CAP_PLATFORM:'1',CAP_MANUAL_MODE:true,CAP_SUFFIX:'CCA',FIELD_NAME:'测试站台',FIELD_LINES:[{ID:'R',Avaliable:false,getin:false,NextOT:false,stationCode:'004',stationDistance:0}]});
assert.equal(captureId(config,plf,values,'zth'),'ZRC1PLF_04_CCA');
assert.equal(captureId(config,plf,{...values,CAP_SUFFIX:'CCB'},'zth'),'ZRC1PLF_04_CCB');
assert(captureInputIssues(config,plf,{...values,CAP_SUFFIX:''}).length,'Cleared required suffix fails current validation');
assert.deepEqual(captureInputIssues(config,plf,{...values,CAP_SUFFIX:'CCA'}),[],'Retyping valid suffix recovers without stale error');
assert(!plf.steps.some(s=>s.controls?.some(c=>c.slot==='CAP_MANUAL_ID')));
assert.equal(captureId(config,plf,{...values,CAP_MANUAL_MODE:false,CAP_SUFFIX:'D'},'zth'),'ZRC1PLF_04_D');
const prior=source.nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='PLF'&&!n.path.skind)!.fields.find(f=>f.key==='lines')!.valueSchema!.items!.properties!;
const next=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='PLF'&&!n.path.skind)!.fields.find(f=>f.key==='lines')!.valueSchema!.items!.properties!;
for(const key of ['Avaliable','Overtaking','getin','getout','NextOT']){assert.equal(next[key].input,'toggle');assert.equal(next[key].defaultValue,prior[key].defaultValue);}
assert.deepEqual(next.stationCode,prior.stationCode);assert.deepEqual(next.stationDistance,prior.stationDistance);
assert.equal(workflowOutputColor(undefined,'#ff0000','000000'),'#ff0000','Ordinary business color cannot override selected drawing color');
assert.equal(workflowOutputColor('railwayWorkflow','#ff0000','12ab34'),'#12ab34');
assert.equal(workflowOutputColor('stationWorkflow','#ff0000','12ab34','#abcdef'),'#abcdef','Explicit manual selection wins');
assert.equal(workflowOutputColor('other','#123456','000000'),'#123456');
assert.equal(fixedDrawingColor('abc'),'#abc');assert.equal(fixedDrawingColor('invalid'),'#ff0000');
const geometry={type:'LineString' as const,parts:[[{x:0,y:64,z:0},{x:10,y:64,z:10}],[{x:90,y:64,z:90},{x:100,y:64,z:100}]]};
const project=(p:{x:number;z:number})=>({lat:p.z,lng:p.x});
assert.deepEqual(projectedFeatureCenter(flattenMultipartCoordinates(geometry),project),{lat:50,lng:50},'Focus includes every part, not only the first');
assert.equal(projectedFeatureCenter([{x:NaN,z:1}],project),null);
const records:MountedFeatureRecord[]=[
 {World:'zth',Class:'RIL',Kind:'RLE',ID:'R',Name:'线路',color:'abc123',Type:'Polyline',CoordL:[[[0,-64,0],[10,-64,0]]]},
 {World:'zth',Class:'RIL',Kind:'PLF',ID:'P',Name:'站台',Type:'Points',CoordP:[[0.123456789,-64,0]],lines:[{ID:'R',Avaliable:false,stationCode:'004',stationDistance:0}]},
 {World:'zth',Class:'RIL',Kind:'STB',ID:'S',Name:'站体',Type:'Polygon',CoordA:[[[0,-64,0],[10,-64,0],[10,-64,10]]],platforms:[{ID:'P'}]},
];
const before=structuredClone(records),snapshot=new FeatureRelationSnapshot(config,records,'usability','zth');
const view=materializeFeatureCache(snapshot,records[2]);
assert.deepEqual((view.value.platforms as any)[0].ID.lines[0].ID,{ID:'R',Name:'线路',color:'abc123'},'Declared nested inheritance expands through STB → PLF → RLE');
const platformView=materializeFeatureCache(snapshot,records[1]).value;
assert.equal((platformView.lines as any)[0].Avaliable,false);assert.equal((platformView.lines as any)[0].stationDistance,0);
assert.deepEqual(platformView.CoordP,records[1].CoordP,'Cache view never export-rounds coordinates');
assert.deepEqual(records,before,'Cache projection cannot mutate stored IDs or business fields');
const broken=structuredClone(records);(broken[1].lines as any)[0].ID='missing';
const brokenSnapshot=new FeatureRelationSnapshot(config,broken,'missing','zth'),brokenView=materializeFeatureCache(brokenSnapshot,broken[1]);
assert.equal((brokenView.value.lines as any)[0].ID,'missing');assert(brokenView.diagnostics.some(d=>d.code==='missing'));
assert.throws(()=>materializeFeatureCache(snapshot,{...records[1]}),/不属于/,'Never mix a source with another runtime snapshot');
const duplicateSnapshot=new FeatureRelationSnapshot(config,[...records,{...records[0]}],'ambiguous','zth');
assert(materializeFeatureCache(duplicateSnapshot,records[1]).diagnostics.some(d=>d.code==='ambiguous'));
const foreignSnapshot=new FeatureRelationSnapshot(config,[...records,{...records[0],World:'eden',Name:'另一世界同ID'}],'world-boundary','zth');
assert.equal((materializeFeatureCache(foreignSnapshot,records[1]).value.lines as any)[0].ID.Name,'线路','Same ID in another world cannot be selected');
assert.equal(materializeFeatureCache(snapshot,records[0]).expanded,0,'No declaration yields an equivalent read-only cache view');

const cycleConfig=structuredClone(config),cycleNode=cycleConfig.nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='PLF'&&!n.path.skind)!;
const relation=structuredClone(cycleNode.fields.find(f=>f.key==='staID')!);relation.key='loop';relation.inheritanceTarget!.targetScope.rows.forEach(r=>r.path={class:'RIL',kind:'PLF'});relation.inheritanceTarget!.fields=['loop'];cycleNode.fields.push(relation);
const cyclic=[{...records[1],loop:'P'}],cycleView=materializeFeatureCache(new FeatureRelationSnapshot(cycleConfig,cyclic,'cycle','zth'),cyclic[0]);
assert.equal(cycleView.value.loop,'P');assert(cycleView.diagnostics.some(d=>d.code==='cycle'),'A declared recursive projection reports a cycle without writing an invented object');

console.log('Rail usability: narrow configuration retention, suffix repair, color boundary, complete focus, read-only nested cache projection passed');

const mixed={CoordP:[[1.23456789,-64,2]],ModifityTime:'20261219',extra:0,tags:{order:['b','a']},
  Kind:'PLF',Class:'RIL',Name:'中文名称',Type:'Points',World:'zth',ID:'P',OID:'Z42',
  lines:[{ID:'R',Avaliable:false}],CreateBy:'maintainer',CreateTime:'20260101'};
const ordered=orderFeatureFields(mixed,config);
assert.deepEqual(Object.keys(ordered).slice(0,8),['OID','ID','Name','World','Type','Class','Kind','lines']);
assert.deepEqual(ordered,mixed);
assert.equal(ordered.CoordP,mixed.CoordP);
assert.equal(Object.keys(ordered).at(-1),'CoordP');
assert.deepEqual(orderFeatureFields(ordered,config),ordered);
assert(railCaptureIdIssues(plf,{...values,CAP_SUFFIX:'西'}).length);
assert(railCaptureIdIssues(plf,{...values,CAP_SUFFIX:'CCA西'}).length);
assert.equal(railCaptureIdIssues(plf,{...values,CAP_SUFFIX:'CCA'}).length,0);
assert(captureInputIssues(config,plf,{...values,CAP_SUFFIX:'西'},'zth').some(message=>message.includes('后缀')));
console.log('Feature JSON key ordering is lossless and idempotent; Chinese ID suffixes fail before drawing and recover on correction.');
