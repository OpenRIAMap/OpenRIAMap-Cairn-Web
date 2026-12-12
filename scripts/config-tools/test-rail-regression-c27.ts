import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildC27RailConfiguration,seedStationDisplayLists} from '../../src/configStudio/c27RailConfiguration';
import {capsuleNames,deduplicateCapsules} from '../../src/configStudio/capsuleDeduplication';
import {collectCapsules} from '../../src/configStudio/capsuleCollection';
import {FeatureRelationSnapshot} from '../../src/configStudio/featureRelations';
import {normalizeCssColor} from '../../src/configStudio/cssColor';
import {validateConfigPackage,resolveRenderExtensions} from '../../src/configStudio/runtime';
import {c27ConfigurationProblems} from '../../src/configStudio/c27Validation';
import {FeatureStore} from '../../src/components/Rules/data/featureStore';
import {resolveConfigRuntimeRule,resolveColor} from '../../src/components/Rules/configRuntime/configPackageAdapter';
import {buildRailCapture,captureFieldSlot as field,captureInitialSlots,captureId,railCaptureDefinition,projectRailCaptureSlots,precheckRailCaptureBatch} from '../../src/configStudio/railCaptureDefinition';
import type {CapsuleCollection,MountedFeatureRecord} from '../../src/configStudio/types';
import {runtimeCapabilityBytes} from '../runtime-capabilities-plugin.mjs';
import {initializeCategory} from '../../src/configStudio/categoryInitialization';
import {createCategoryArtifact,categoryArtifactBlob,readCategoryArtifact,prepareCategoryImport} from '../../src/configStudio/categoryArtifact';
import JSZip from 'jszip';

const source=JSON.parse(fs.readFileSync('public/configuration/releases/2cf712ab843948a956f7b7fcfeef033fe64653a5fc22435ebe72364b63fdb92a/config.json','utf8'));
const before=structuredClone(source),{config,report}=buildC27RailConfiguration(source);
assert.deepEqual(JSON.parse(runtimeCapabilityBytes().toString()).configurationContracts,[26,27],'The deployed capability document must advertise both the current c27 app and existing c26 railway data');
assert.deepEqual(source,before,'Candidate generation never mutates the production source');
assert.equal(report.migratorVersion,'c27-1');assert.equal(validateConfigPackage(config).valid,true);
assert.deepEqual(config.nodes.filter(n=>n.path.class!=='RIL'),source.nodes.filter((n:any)=>n.path.class!=='RIL'));
for(const prior of source.workflows.filter((w:any)=>w.editor?.enabled&&w.id!=='v3-editor-sta'))assert.deepEqual(config.workflows.find(w=>w.id===prior.id),prior,'Keep existing editing definitions: '+prior.id);
for(const template of [source,config]){
 const plf=template.nodes.find((n:any)=>n.path.class==='RIL'&&n.path.kind==='PLF'&&!n.path.skind)!;
 const request={code:'C27_NESTED_COPY',labels:{zh:'嵌套引用模板验收',en:''},mode:'template' as const,sourceId:plf.nodeId,sync:{fields:true,geometry:true,display:true,card:true,search:true},geometry:'Point' as const,multiple:false,anchor:'featureBbox' as const};
 const copy=initializeCategory(template,request);
 assert(copy.node.fields.some(f=>f.key==='lines'&&f.valueSchema?.items?.properties?.ID),'Declared nested ID slot copies successfully');
 const snapshot=structuredClone(copy.config),artifact=await createCategoryArtifact(copy.config,copy.node.nodeId,'classTree'),blob=await categoryArtifactBlob(artifact),file=new File([blob],'category.zip');
 const zip=await JSZip.loadAsync(await blob.arrayBuffer());
 assert.deepEqual(Object.keys(zip.files).sort(),['category.json','manifest.json'],'Category archive format stays unchanged');
 assert.deepEqual(Object.keys(artifact).sort(),['payload','sha256'],'Validation context is never serialized');
 assert.deepEqual(JSON.parse(await zip.file('category.json')!.async('string')),JSON.parse(JSON.stringify(artifact.payload)));
 const imported=await readCategoryArtifact(file,copy.config),prepared=prepareCategoryImport(copy.config,imported);
 assert(prepared.report.valid,JSON.stringify(prepared.report.issues.filter(i=>i.severity==='error')));
 assert.deepEqual(prepared.config.nodes.filter(n=>n.path.class!=='C27_NESTED_COPY'),copy.config.nodes.filter(n=>n.path.class!=='C27_NESTED_COPY'),'Import cannot overwrite external target classes');
 const missing={...copy.config,nodes:copy.config.nodes.filter(n=>n.path.class!=='RIL'||n.path.kind!=='RLE')};
 await assert.rejects(()=>readCategoryArtifact(file,missing),/分类路径不存在|范围不能为空/,'Actual missing external targets still reject');
 assert.throws(()=>prepareCategoryImport(missing,imported),/分类路径不存在|范围不能为空/,'Destination validation never borrows the remembered source context');
 const malformed=structuredClone(artifact);(malformed.payload.nodes[0] as any).unrecognized=true;
 assert.throws(()=>prepareCategoryImport(copy.config,malformed),/未知或不安全/,'Context cannot relax the category payload shape');
 const badHash=new File([JSON.stringify({...artifact,sha256:'0'.repeat(64)})],'category.json');
 await assert.rejects(()=>readCategoryArtifact(badHash,copy.config),/摘要不一致/);
 assert.deepEqual(copy.config,snapshot,'Export/read/preparation never mutates the complete source');
 if(template.contractRevision===26){const cross=prepareCategoryImport(config,imported);assert(cross.report.valid,JSON.stringify(cross.report.issues.filter(i=>i.severity==='error')));}
 const invalid=structuredClone(template),node=invalid.nodes.find((n:any)=>n.nodeId===plf.nodeId)!;
 if(node.card?.mode==='fields')node.card.items[0].source='lines[*].DOES_NOT_EXIST';
 assert.throws(()=>initializeCategory(invalid,request),/未同步依赖字段 lines\[\*\]\.DOES_NOT_EXIST/,'Existing root does not authorize unknown nested children');
}
const fixed:CapsuleCollection={sources:['lines[*].ID'],sourceMode:'inherited',collection:'values',nameField:'Name',colorField:'color',deduplicate:'first',deduplication:{mode:'fixed',position:'end',structures:['-上行','-下行']},missing:'hide',clickable:true};
const values=['溯铁xx线-上行','溯铁xx线-下行','溯铁yy线-上行','溯铁yy线-下行','其他线'];
const items=values.map((name,index)=>({name,color:'#'+String(index).repeat(6),targetId:'R'+index,source:index}));
assert.deepEqual(deduplicateCapsules(items,fixed).map(x=>[x.name,x.targetId,x.color]),[['溯铁xx线','R0','#000000'],['溯铁yy线','R2','#222222'],['其他线','R4','#444444']]);
assert.deepEqual(deduplicateCapsules(items,{...fixed,deduplicate:'last'}).map(x=>[x.name,x.source]),[['溯铁xx线',1],['溯铁yy线',3],['其他线',4]]);
assert.deepEqual(capsuleNames(['甲-上行','甲-上行','乙-下行','东支线','西支线'],fixed),['甲-上行','甲-上行','乙-下行','东支线','西支线']);
assert.deepEqual(deduplicateCapsules(items,{...fixed,deduplicate:'none'}),items);
assert.deepEqual(capsuleNames(values,{...fixed,deduplication:undefined}),values,'Historical exact-name behavior stays unchanged');
assert.deepEqual(capsuleNames(['上行-甲','下行-甲','上行-乙'],{...fixed,deduplication:{mode:'fixed',position:'start',structures:['上行-','下行-']}}),['甲','甲','上行-乙']);
assert.deepEqual(capsuleNames(['线路-上行','线路-下行','上行'],{...fixed,deduplication:{mode:'fixed',position:'end',structures:['上行','-上行','-下行']}}),['线路','线路','上行']);
const general={...fixed,deduplication:{mode:'general' as const}};
assert.deepEqual(deduplicateCapsules(items,general).map(x=>x.name),['溯铁xx线','溯铁yy线','其他线']);
assert.deepEqual(capsuleNames([...values].reverse(),general).reverse(),capsuleNames(values,general),'Grouping independent of source iteration');
assert.equal(normalizeCssColor('1a2B3c'),'#1a2B3c');assert.equal(normalizeCssColor('abc'),'#abc');assert.equal(normalizeCssColor('invalid'),undefined);

const line=(ID:string,Name:string,color:string)=>({World:'zth',Class:'RIL',Kind:'RLE',ID,Name,color,direction:0,startplf:'起',endplf:'终',Type:'Polyline',CoordL:[[[0,-64,0],[20,-64,0]]]} as MountedFeatureRecord);
const records:MountedFeatureRecord[]=[line('A','线路-上行','123456'),line('B','线路-下行','#abcdef'),{World:'zth',Class:'RIL',Kind:'DPL',ID:'D',Name:'展示线',color:'654321',Type:'Polyline',CoordL:[[[0,-64,0],[20,-64,0]]]},
 {World:'zth',Class:'RIL',Kind:'STA',ID:'STA',Name:'站场',Type:'Points',CoordP:[[0,-64,0]],DPLID:'D'},
 {World:'zth',Class:'RIL',Kind:'PLF',ID:'PLF',Name:'站台',Type:'Points',CoordP:[[0,-64,0]],Situation:true,Connect:true,lines:[{ID:'A',Avaliable:true},{ID:'B',Avaliable:true}]},
 {World:'zth',Class:'RIL',Kind:'STB',ID:'STB',Name:'车站',Type:'Polygon',CoordA:[[[0,-64,0],[1,-64,0],[1,-64,1]]],platforms:[{ID:'PLF'}]}];
const seeded=seedStationDisplayLists(records) as MountedFeatureRecord[],snapshot=new FeatureRelationSnapshot(config,seeded,'test','zth');
assert.equal(records[3].DPLALL,undefined);assert.deepEqual(seeded[3].DPLALL,[{ID:'D'}]);
for(const kind of ['PLF','STB','STA']){
 const row=seeded.find(r=>r.Kind===kind)!,node=config.nodes.find(n=>n.path.kind===kind&&n.path.class==='RIL')!;
 const capsules=node.card!.mode==='fields'?node.card!.items.filter(i=>i.renderer==='capsules').flatMap(i=>collectCapsules(row,i.capsules!,snapshot).groups.flatMap(g=>g.items)):[];
 assert.equal(capsules.length,1,kind+' capsule must come from its declared native relations');assert.equal(capsules[0].name,kind==='STA'?'展示线':'线路');
 assert.equal(capsules[0].color,kind==='STA'?'#654321':'#123456');
}
assert.equal(collectCapsules({} as MountedFeatureRecord,{...fixed,sources:['values'],sourceMode:'raw',collection:'values'},undefined).groups.length,0);
const wrap=seeded.map(r=>({uid:String(r.ID),featureInfo:r,type:r.Type,p3:r.CoordP?.[0]?{x:(r.CoordP as number[][])[0][0],y:-64,z:(r.CoordP as number[][])[0][2]}:undefined,coords3:[],meta:{Class:r.Class,idValue:r.ID,signatureKey:r.ID,sig:{Class:r.Class,Kind:r.Kind},groups:{}}}));
const store=new FeatureStore(wrap as any,{configuration:config,railwaySelectors:config.application!.preferences.railwayRoles!.selectors});
const context:any={worldId:'zth',zoomLevel:8,leafletZoom:5,inFloorView:false,activeBuildingUid:null,activeFloorSelector:null,activeBuildingFloorRefSet:new Set()};
const platform=wrap.find(r=>r.featureInfo.Kind==='PLF')!;
assert.doesNotThrow(()=>resolveConfigRuntimeRule(config,platform as any,context,null,store)?.visible?.(platform as any,context,store),'Unfiltered coincident STA comparison cannot read an empty path');
assert.throws(()=>snapshot.read(seeded[3],''),/字段路径/,'Path safety remains strict outside that specific optional filter');
const staNode=config.nodes.find(n=>n.path.kind==='STA')!,binding=staNode.geometryProfiles.Point!.zoomPriority!.rules.find(r=>r.when?.zoom?.min===4)!.style!.pointSymbol!.shape!.fill;
assert.equal(resolveColor(wrap.find(r=>r.featureInfo.Kind==='STA') as any,binding,'#f00',store),'#654321');

const railway=config.workflows.find(w=>w.external?.componentKey==='railwayWorkflow')!,station=config.workflows.find(w=>w.external?.componentKey==='stationWorkflow')!;
const dpl=railCaptureDefinition(config,railway,'displayLine'),rle=railCaptureDefinition(config,railway,'railLine');
const slots=captureInitialSlots(dpl,{FIELD_NAME:'测试',FIELD_BUREAU:'T',FIELD_LINE:'01',CAP_SECTION:'02',FIELD_COLOR:'123456',FIELD_STARTPLF:'起点',FIELD_ENDPLF:'终点'});
assert.equal(captureId(config,dpl,slots,'zth'),'ZRT01_02');
const down=projectRailCaptureSlots(dpl,rle,slots);Object.assign(down,{FIELD_DIRECTION:0,CAP_SUFFIX:'D',CAP_NAME_SUFFIX:'-下行'});
assert.equal(captureId(config,rle,down,'zth'),'ZRT01_02_D');
const geometry={type:'LineString' as const,parts:[[{x:1,y:-64,z:1},{x:2,y:-64,z:2}]]};
const created=buildRailCapture(config,rle,{class:'RIL',kind:'RLE'},down,geometry,'zth','tester',[]);
assert.equal(created.Name,'测试-下行');assert.equal(created.direction,0);assert.equal(created.color,'123456');
precheckRailCaptureBatch(config,railway,'zth',[{role:'railLine',record:created,geometry}],[]);
assert.throws(()=>precheckRailCaptureBatch(config,railway,'zth',[{role:'railLine',record:created,geometry}], [created]),/已存在/);
const stb=railCaptureDefinition(config,station,'stationBuilding'),sbp=railCaptureDefinition(config,station,'stationBuildingPoint');
assert.equal(captureId(config,stb,{CAP_ABBR:'NLGC'},'zth'),'ZSTB_NLGC');assert.equal(captureId(config,sbp,{CAP_ABBR:'NLGC'},'zth'),'ZSBP_NLGC');
for(const w of [stb,sbp])assert.equal(w.steps.flatMap(s=>s.controls??[]).some(c=>c.slot?.startsWith('CAP_')&&c.slot!=='CAP_ABBR'),false);
assert.equal(sbp.outputs[0].assignments.some(a=>a.target==='iconUrl'),false);
const bad=structuredClone(config);bad.workflows.find(w=>w.id===station.id)!.external!.roleBindings![0].captureWorkflowId='v3-editor-sta';assert.ok(c27ConfigurationProblems(bad).length);
const legacy=structuredClone(config);legacy.contractRevision=26;assert.ok(c27ConfigurationProblems(legacy).length);
console.log('c27 exact scope retention, capsule sources/colors/grouping/identity, STA coincident visibility, configured creation IDs and read-only batch validation passed.');

const plfCapture=railCaptureDefinition(config,station,'platform');
assert.equal(captureId(config,plfCapture,{CAP_BUREAU:'T',CAP_LINE:'1',CAP_STATION:'02',CAP_PLATFORM:'1',CAP_SUFFIX:'D',CAP_MANUAL_MODE:false},'zth'),'ZRT1PLF_02_D');
assert.equal(captureId(config,plfCapture,{CAP_MANUAL_MODE:true,CAP_MANUAL_ID:'Z_PLF_EXPLICIT'},'zth'),'Z_PLF_EXPLICIT','Custom count retains explicit complete IDs rather than inventing a numbering formula');
