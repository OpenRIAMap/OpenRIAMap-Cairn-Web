import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildC26RailConfiguration} from '../../src/configStudio/c26RailConfiguration';
import {migratePackageToContract} from '../../src/configStudio/contractMigration';
import {validateConfigPackage,resolveZoomRule} from '../../src/configStudio/runtime';
import {createNavigationContext} from '../../src/core/project/navigationRuntime';
import {compileRailSnapshot} from '../../src/components/Navigation/Navigation_RailNewIntegrated';
import {compileWorkflowEditPlan,hydrateWorkflowEdit} from '../../src/configStudio/workflowEditing';
import {prepareNativeWorkflowEdit} from '../../src/configStudio/workflowEditCommit';
import {confirmTurnoutLocation} from '../../src/configStudio/turnoutDraft';
import {planRailwayMigration} from '../../src/configStudio/railwayMigration';
import {c26RelationIssues} from '../../src/configStudio/c26Validation';
import type {MountedFeatureRecord} from '../../src/configStudio/types';
const source=JSON.parse(fs.readFileSync('public/configuration/releases/b745d7e4567b97eacb2c493309985f76954e11350cdc6259e5ea4211962d38a4/config.json','utf8'));
const {config}=buildC26RailConfiguration(source),report=validateConfigPackage(config);assert.equal(report.valid,true,JSON.stringify(report.issues.filter(i=>i.severity==='error')));
const generic=migratePackageToContract(source,26).config;assert.equal(validateConfigPackage(generic).valid,true,'General c26 upgrade with legacy railway model must remain valid without optional v2 scopes');
assert.deepEqual(config.nodes.filter(n=>n.path.class!=='RIL'),generic.nodes.filter(n=>n.path.class!=='RIL'),'Rail candidate must not change unrelated categories beyond declared contract migration');
for(const w of source.workflows.filter(w=>!w.id.startsWith('v3-editor-')&&!w.external))assert.deepEqual(config.workflows.find(c=>c.id===w.id),generic.workflows.find(c=>c.id===w.id));
const line=(id:string,points:number[][])=>({World:'zth',Class:'RIL',Kind:'RLE',ID:id,Name:id,Type:'Polyline',direction:0,color:'#123456',startplf:'起点',endplf:'终点',CoordL:[points]});
const platform=(id:string,x:number,z:number,lid:string)=>({World:'zth',Class:'RIL',Kind:'PLF',ID:id,Name:id,Type:'Points',Situation:true,Connect:true,CoordP:[[x,-64,z]],lines:[{ID:lid,Avaliable:true,Overtaking:false,getin:true,getout:true}]});
const building=(id:string,pid:string,x:number,z:number)=>({World:'zth',Class:'RIL',Kind:'SBP',ID:id,Name:id,Type:'Points',CoordP:[[x,-64,z]],platforms:[{ID:pid}]});
const turnout={World:'zth',Class:'RIL',Kind:'TOJ',ID:'T',Name:'道岔',Type:'Points',CoordP:[[50,-64,0]],Situation:true,Auto:false,Default:'B',Control:'先解锁\n再扳动',lines:[{ID:'A',IOMode:0},{ID:'B',IOMode:2}]} as MountedFeatureRecord;
const records=[line('A',[[0,-64,0],[100,-64,0]]),line('B',[[50,-64,0],[50,-64,100]]),platform('PA',0,0,'A'),platform('PB',100,0,'A'),platform('PC',50,100,'B'),building('S','PA',0,0),building('E','PB',100,0),building('EB','PC',50,100),turnout] as MountedFeatureRecord[];
const context=createNavigationContext(config.application!,config),closed=compileRailSnapshot(records,context,false),manual=compileRailSnapshot(records,context,true);
function reachable(graph:typeof closed.graph,from:string,to:string){const seen=new Set<string>(),queue=[from];while(queue.length){const node=queue.shift()!;if(node===to)return true;if(seen.has(node))continue;seen.add(node);for(const edge of graph.edgesFrom.get(node)??[])queue.push(edge.to);}return false;}
assert.equal(reachable(closed.graph,'P:PA','P:PB'),false,'The same RLE continuation must be cut by the Default=B policy');
assert.equal(reachable(closed.graph,'P:PA','P:PC'),true);
assert.equal(reachable(manual.graph,'P:PA','P:PB'),true);
assert.equal(reachable(manual.graph,'P:PB','P:PA'),false,'No reverse edge or inlet hub U-turn');
const ops=[...manual.graph.edgesFrom.values()].flat().filter(e=>e.turnoutOperation);assert.equal(ops.length,2);assert.equal(ops.every(e=>e.distance===0&&e.timeSeconds===0&&e.transferInc===0),true);
assert.equal(ops[0].turnoutOperation?.control,'先解锁\n再扳动');
const disabled=compileRailSnapshot(records.map(r=>r.ID==='T'?{...r,Situation:false}:r),context,false);assert.equal(reachable(disabled.graph,'P:PA','P:PB'),false,'Disabled TOJ cannot leave a straight bypass');
assert.equal(c26RelationIssues(config,records).some(i=>i.severity==='error'),false);
const location=confirmTurnoutLocation(config,turnout,{type:'Point',parts:[{x:50,y:-64,z:0}]},records);assert.equal(location.defaultLine,'A');assert.deepEqual(location.exits,['A','B']);
const edit=config.workflows.find(w=>w.id==='v3-editor-toj')!,plan=compileWorkflowEditPlan(edit,config),draft=hydrateWorkflowEdit(plan,turnout);
const result=prepareNativeWorkflowEdit(config,edit,turnout,draft,{type:'Point',parts:[{x:50,y:-64,z:0}]},'zth','tester',records.filter(r=>r!==turnout));assert.equal(result.Auto,false);assert.deepEqual(result.lines,turnout.lines);
const display=config.nodes.find(n=>n.path.kind==='DPL')!;assert.equal(display.fields.some(f=>f.key==='direction'),false);for(let zoom=0;zoom<=8;zoom++)assert.ok(resolveZoomRule(display.geometryProfiles.LineString!,zoom,()=>undefined));
console.log('Real c26 package, non-RIL preservation, directed graph reachability, no bypass/U-turn, zero-cost operations and editor roundtrip passed.');

const legacy=[line('A',[[0,-64,0],[100,-64,0]]),line('B',[[50,-64,0],[50,-64,100]]),{...line('D',[[0,-64,0],[100,-64,0]]),direction:3},
 {...platform('PA',0,0,'A'),staID:'AREA'},
 {World:'zth',Class:'RIL',Kind:'PFB',ID:'FOOT',Name:'轮廓',Type:'Polygon',CoordA:[[[0,-64,0],[2,-64,0],[2,-64,2]]],LineID:'D'},
 {World:'zth',Class:'RIL',Kind:'STA',ID:'AREA',Name:'场',Type:'Points',CoordP:[[0,-64,0]],platforms:[{ID:'PA'}],PFBID:'FOOT',STBuilding:'S'},
 {...building('S','PA',0,0),platforms:[{ID:'PA',unknown:'preserve'}],Stations:[{ID:'AREA'}]},
 {...turnout,Kind:'PLF',Connect:false,lines:[{ID:'A',IOMode:0,Overtaking:false,getin:false,getout:false,NextOT:true},{ID:'B',IOMode:2}]},
 {World:'zth',Class:'ROD',Kind:'road',ID:'UNRELATED',Name:'不变',Stations:['text'],LineID:'keep'}] as MountedFeatureRecord[];
const original=structuredClone(legacy),blocked=planRailwayMigration(source,config,legacy,'zth');assert.equal(blocked.ready,false);assert.ok(blocked.issues.some(i=>i.code==='turnout-policy-required'));
const migrated=planRailwayMigration(source,config,legacy,'zth',{turnouts:{T:{Auto:false,Default:'B'}}});
assert.equal(migrated.ready,true,JSON.stringify(migrated.issues));assert.deepEqual(legacy,original,'Readonly migration cannot mutate history');
const byId=new Map(migrated.records.map(r=>[r.ID,r]));assert.equal(byId.get('D')?.Kind,'DPL');assert.equal('direction' in byId.get('D')!,false);assert.equal(byId.get('FOOT')?.staID,'AREA');assert.equal('LineID' in byId.get('FOOT')!,false,'Footprint conversion must not depend on record order');
assert.equal(byId.get('AREA')?.DPLID,'D');assert.equal('platforms' in byId.get('AREA')!,false);assert.equal(byId.get('T')?.Kind,'TOJ');assert.deepEqual(byId.get('S')?.platforms,[{ID:'PA',unknown:'preserve'}]);assert.deepEqual(byId.get('UNRELATED'),original.at(-1));
const reordered=planRailwayMigration(source,config,[...legacy].reverse(),'zth',{turnouts:{T:{Auto:false,Default:'B'}}});assert.equal(reordered.ready,true,JSON.stringify(reordered.issues));for(const record of reordered.records)assert.deepEqual(record,byId.get(record.ID));
console.log('Readonly exact railway migration, explicit turnout mapping, order independence and unknown/non-RIL preservation passed.');

const turnoutProfile=config.nodes.find(n=>n.path.kind==='TOJ')!.geometryProfiles.Point!;for(let zoom=0;zoom<=8;zoom++)assert.equal(resolveZoomRule(turnoutProfile,zoom)?.representation,'hidden','Migrated ghost TOJ visibility must remain explicit at every zoom');

// TOJ follow-up uses the actual current c27 baseline and only the two existing definitions.
const {buildTurnoutCaptureConfiguration}=await import('../../src/configStudio/turnoutCaptureConfiguration');
const {resolveWorkflowFields}=await import('../../src/configStudio/fieldReuse');
const {capturePreview,buildRailCapture}=await import('../../src/configStudio/railCaptureDefinition');
const {coerceWorkflowValues}=await import('../../src/configStudio/workflowValues');
const current=JSON.parse(fs.readFileSync('public/configuration/releases/13bfbae972feefaf49e04ee2ef2adfb31b620405c87d5968d8e024bf9920d73a/config.json','utf8'));
const untouched=structuredClone(current),candidate=buildTurnoutCaptureConfiguration(current),checked=validateConfigPackage(candidate);
assert.equal(checked.valid,true,JSON.stringify(checked.issues.filter(i=>i.severity==='error')));assert.deepEqual(current,untouched);
assert.equal(candidate.contractRevision,current.contractRevision);assert.equal(candidate.workflows.length,current.workflows.length);
for(const w of current.workflows.filter(w=>!['c26-create-toj','v3-editor-toj'].includes(w.id)))assert.deepEqual(candidate.workflows.find(c=>c.id===w.id),w);
for(const n of current.nodes.filter(n=>n.path.kind!=='TOJ'))assert.deepEqual(candidate.nodes.find(c=>c.nodeId===n.nodeId),n);
for(const [world,ids] of Object.entries(candidate.application!.workflowAvailability!)){
 const before=current.application.workflowAvailability[world];assert.deepEqual([...ids].sort(),[...before].sort());if(ids.includes('c26-create-toj'))assert.equal(ids.indexOf('c26-create-toj')+1,ids.indexOf('external-trp-integrated'));
}
const capture=resolveWorkflowFields(candidate,candidate.workflows.find(w=>w.id==='c26-create-toj')!),path={class:'RIL',kind:'TOJ'};
const slots={TOJ_CAT_ABBR:'HHBE',TOJ_ABBR:'CDA',F1:'测试道岔',F3:true,F4:[{ID:'A',Avaliable:false,IOMode:'0',unknown:'keep'},{ID:'B',Avaliable:true,IOMode:'2'}],F5:false,F6:'B',F7:false};
const coerced=coerceWorkflowValues(capture,slots);assert.equal((coerced.F4 as any[])[0].IOMode,0);assert.equal((coerced.F4 as any[])[0].Avaliable,false);assert.equal((coerced.F4 as any[])[0].unknown,'keep');
assert.equal(capturePreview(candidate,capture,path,slots,'zth').ID,'ZTOJ_HHBE_CDA');assert.equal(capturePreview(candidate,capture,path,{...slots,TOJ_CAT_ABBR:''},'eden').ID,'ETOJ_CDA');
const built=buildRailCapture(candidate,capture,path,slots,{type:'Point',parts:[{x:50,y:-64,z:0}]},'zth','tester',records.filter(r=>r.ID!=='T'));
assert.equal(built.ID,'ZTOJ_HHBE_CDA');assert.equal('TOJ_ABBR' in built,false);assert.equal(built.Auto,false);
assert.throws(()=>buildRailCapture(candidate,capture,path,slots,{type:'Point',parts:[{x:50,y:-64,z:0}]},'zth','tester',[...records,built]),/ID.*存在/);
assert.throws(()=>buildRailCapture(candidate,capture,path,{...slots,TOJ_ABBR:''},{type:'Point',parts:[{x:50,y:-64,z:0}]},'zth','tester',records),/字符简称/);
assert.equal(buildRailCapture(candidate,capture,path,{...slots,TOJ_ABBR:'new'},{type:'Point',parts:[{x:50,y:-64,z:0}]},'zth','tester',records).ID,'ZTOJ_HHBE_new');
console.log('TOJ c27 formula context, numeric/boolean rows, unknown keys, duplicate rejection, empty/refill recovery and unrelated config preservation passed.');
