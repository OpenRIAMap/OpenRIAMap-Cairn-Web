import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import JSZip from 'jszip';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import {migratePackageToContract,migrationChain} from '../../src/configStudio/contractMigration';
import {buildConfigPackageArchive,readConfigPackage} from '../../src/configStudio/package';
import {libraryOf,bindPreset,owners,checkAuthoring,applyLibrary,portableVisuals,inspectVisualLibrary,runtimeBody,type VisualPreset} from '../../src/configStudio/visualLibrary';
import presets from '../../src/configStudio/visual-presets.json';
import {migrationMinimumRevision} from '../../src/core/foundation/contract';
const hash=(x:Uint8Array)=>createHash('sha256').update(x).digest('hex');
// Bind the r187 comparison to its immutable package, independently of the next published r.
const configSha256='ac0dac7c11fed08005f6ccea1725f4d6cf8a521404d5e1d55c996d145f2c0133';
const current={configSha256,configUrl:'/configuration/releases/'+configSha256+'/config.json'};
const file=fs.readFileSync('public'+current.configUrl);
assert.equal(hash(file),current.configSha256);
const old=JSON.parse(file.toString());
assert.equal(migrationMinimumRevision(),23);
assert.throws(()=>migrationChain(22,28,'package'));
for(let c=23;c<=27;c++)assert.equal(migrationChain(c,28,'package').length,28-c);
const {config:c}=migratePackageToContract(old,28);
assert.equal(old.contractRevision,27);
assert.deepEqual(c.nodes,old.nodes);
assert.equal(c.application!.navigation!.combined!.mainChanges.max,4);
const validate=(x:any)=>{const r=validateConfigPackage(x);assert(r.valid,JSON.stringify(r.issues.filter(i=>i.severity==='error').slice(0,3)));return r};
validate(c);
const all=owners(c);
const key=[...all].find(([,v])=>v.node==='class-bud-nom'&&v.rule.id==='v1-structure-low-point--base')![0];
const preset=presets.find(d=>d.label==='面中点图文') as unknown as VisualPreset;
const image=all.get(key)!.rule.style.pointSymbol.icon.item;
assert.equal(image.sizePx,13);
const change=bindPreset(c,[key],preset,Object.keys(preset.variants)[0],{iconSize:15,offsetX:14});
const updated=owners(change).get(key)!.rule;
assert.equal(updated.style.pointSymbol.icon.item.sizePx,15);
assert.equal(updated.style.pointSymbol.icon.item.id,image.id);
assert.equal(updated.label.offsetX,14);
assert.deepEqual(updated.when,all.get(key)!.rule.when);
assert.equal(libraryOf(change).bindings.length,1);assert.equal(libraryOf(c).bindings.length,0);
assert.equal(libraryOf(bindPreset(c,[key],preset,Object.keys(preset.variants)[0],{},true)).bindings.length,0);
assert.throws(()=>bindPreset(c,[key],preset,'missing',{}));
assert.throws(()=>bindPreset(c,[key],preset,Object.keys(preset.variants)[0],{zoom:4}));
const lib=portableVisuals(libraryOf(change),[key]);lib.bindings.push(lib.bindings[0]);assert.throws(()=>inspectVisualLibrary(lib));
assert.throws(()=>checkAuthoring(runtimeBody(change),true));
const drift=structuredClone(change);owners(drift).get(key)!.rule.label.offsetX=99;assert.throws(()=>checkAuthoring(drift,true));
assert.throws(()=>applyLibrary(c,{...libraryOf(change),definitions:[]}));
const validator=await import(pathToFileURL(path.resolve(process.argv[2]??'vendor','configuration-r11/r11-validation.mjs')).href);
if(!process.argv[2])assert.equal(validator.rulesVersion,'cairnmap-c28-production-1');
const out=process.argv[3];
if(out)fs.mkdirSync(out);
const save=async(c:any,name:string)=>{
 const zip=new Uint8Array(await (await buildConfigPackageArchive(c,validate(c))).arrayBuffer());
 const opened=await readConfigPackage(new File([zip],name+'.zip'));
 assert.deepEqual(JSON.parse(JSON.stringify(opened)),JSON.parse(JSON.stringify(c)));
 const z=await JSZip.loadAsync(zip);
 const raw=await z.file('config.json')!.async('uint8array');
 assert.equal('studioWorking'in JSON.parse(Buffer.from(raw).toString()),false);
 if(validator){
  const read=await validator.validateConfigurationArchive(zip);
  assert.equal(read.rulesVersion,validator.rulesVersion);
  assert.equal(read.configSha256,hash(raw));assert.deepEqual(read.config,opened);
 }
 if(c.studioAuthoring){
  for(const damage of ['omit','corrupt','forged']){
   const broken=await JSZip.loadAsync(zip);
   if(damage==='omit')broken.remove('studio.json');
   else{
    const d=JSON.parse(await broken.file('studio.json')!.async('string'));d.library.bindings[0].fixed.offsetX=13;
    const payload=Buffer.from(JSON.stringify(d));broken.file('studio.json',payload);
    if(damage==='forged'){
     const m=JSON.parse(await broken.file('manifest.json')!.async('string'));
     Object.assign(m.files.find((x:any)=>x.path==='studio.json'),{sha256:hash(payload),byteLength:payload.length});
     broken.file('manifest.json',JSON.stringify(m));
    }
   }
   const data=await broken.generateAsync({type:'uint8array'});
   await assert.rejects(readConfigPackage(new File([data],'damaged.zip')));
   if(validator)await assert.rejects(validator.validateConfigurationArchive(data));
  }
 }
 if(out){fs.writeFileSync(path.join(out,name+'.zip'),zip);fs.writeFileSync(path.join(out,name+'.json'),raw)}
 console.log('Archive roundtrip',name,hash(raw),hash(zip),zip.length);
};
await save(old,'old');await save(change,'first');
const again=structuredClone(change);again.revision++;
again.application!.navigation!.combined!.mainChanges.default=1;
await save(again,'next');
console.log('c28 and B1 roundtrip OK',all.size);


// Use the current selectors and actual Web adapter. No production package or data pointer changes.
import {createNavigationContext} from '../../src/core/project/navigationRuntime';
import {journeyDefaults,journeyPreferences,journeyTotal,solveJourney} from '../../src/core/navigation/crossNetwork';
import {journeyGraph} from '../../packages/core/navigation/route';
import {identifyWorkflowInput} from '../../src/hosts/ria/unfinished';
import {revisionCapabilities} from '../../src/hosts/ria/revisionCapabilities';
import {resolveGeometryProfile} from '../../src/configStudio/runtime';
import {cardLayout} from '../../src/configStudio/cardLayout';
import {createCategoryArtifact,prepareCategoryImport} from '../../src/configStudio/categoryArtifact';
import {rebaseShelf} from '../../src/configStudio/regionShelf';

const body=await createCategoryArtifact(change,'class-bud-nom','node');
assert.equal(body.payload.visuals?.library.bindings.length,1);
assert.deepEqual(libraryOf(prepareCategoryImport(c,body).config),libraryOf(change));
assert.equal((await createCategoryArtifact(change,'class-bud-nom','node',true)).payload.visuals?.library.bindings.length,0);
assert.throws(()=>rebaseShelf({x:[1]},{x:[1,2]},{x:[3]}));
assert.deepEqual(rebaseShelf({a:1,b:1},{a:2,b:1},{a:1,b:2}),{a:2,b:2});
let inherited=0,hidden=0,cardCount=0;
for(const node of c.nodes)for(const kind of ['Point','LineString','Polygon'] as const){
 const raw=node.geometryProfiles[kind]?.zoomPriority?.rules;
 if(raw?.length&&cardLayout(raw))cardCount++;
 const view=resolveGeometryProfile(c,node.path,kind);
 assert.deepEqual(view,resolveGeometryProfile(old,node.path,kind));
 for(const rule of view?.zoomPriority?.rules??[]){inherited++;if(rule.representation==='hidden')hidden++}
}
assert.deepEqual([presets.length,all.size,cardCount,inherited,hidden],[18,358,103,412,132]);
const trunk=[...all].find(([,v])=>v.node==='class-rod-tuk'&&v.rule.id==='v1-road-low--base')![0];
const line=presets.find(d=>d.label==='纯线') as unknown as VisualPreset;
const trunkVariant=Object.keys(line.variants).find(id=>id.startsWith('L2-02'))!;
const roads=bindPreset(c,[trunk],line,trunkVariant,{});
assert.equal(owners(roads).get(trunk)!.rule.logic.templateId,'line-road-path');
validate(roads);
const missing={...line,variantTemplates:{orphan:'line-road-path'}};
assert.throws(()=>bindPreset(c,[trunk],missing,trunkVariant,{}));
const flow='v3-landmark-standard';
assert(revisionCapabilities(c,'web','zth',flow,'A','A').resume);
assert(!revisionCapabilities(c,'web','zth',flow,'A','B').resume);
assert(!revisionCapabilities(c,'rail','zth',flow).edit);
const wire=JSON.parse(fs.readFileSync('scripts/config-tools/fixtures/core-workflow-wire.json','utf8'));
assert.equal(identifyWorkflowInput(JSON.stringify(wire[0].example)),'part');
assert.equal(identifyWorkflowInput(JSON.stringify(wire[1].example)),'session');
assert.equal(identifyWorkflowInput('{}'),'unsupported');
const point=(x:number)=>({x,y:64,z:0});
const ctx=createNavigationContext(c.application!,c);
const policy=ctx.settings.combined!;
const options=journeyDefaults(policy);
assert.equal(journeyTotal(900,3600,1800,7200),1);
assert(!('fly' in journeyPreferences({...options,fly:true})));
const rows=JSON.parse(fs.readFileSync('scripts/config-tools/fixtures/navigation-canonical-records.json','utf8')).map((row:any)=>
 row.Class==='ROD'?row:{...row,Class:['TPP','WRP'].includes(row.Class)?'TPT':'RIL',Kind:row.Class});
const at=(id:string)=>rows.find((r:any)=>r.ID===id);
for(const id of ['a','b']){at('building-'+id).platforms=[{ID:'platform-'+id}];at('platform-'+id).staID='station-'+id}
at('teleport-main').CoordP=[[100,64,0]];
at('road-main').CoordL=[[[1000,64,0],[2000,64,0]]];
options.walk='recorded';
const journey=journeyGraph(rows,ctx,k=>k,options,{start:point(0),end:point(2000),returns:[]});
const plan=(opt=options)=>solveJourney(journey,opt,policy,ctx.settings.common);
const journeyResult=(await plan()).plans[0];
import {planJourney} from '#cairn/navigation';
import {createContext,CONTEXT_API_VERSION} from '#cairn/foundation';
const life=createContext({projectId:c.projectId,environmentId:'offline',locale:'zh',hostApiVersion:CONTEXT_API_VERSION,
 selection:['context.resolveWorld']},{clock:{now:()=>1},worlds:c.application!.worlds,supportedOperations:['context.resolveWorld']});
assert.equal(life.status,'ok');
const scope={projectId:c.projectId,worldId:'zth',snapshotRef:'current',worldVersion:1};
const binding={context:life.value,contextRef:life.value.instanceId};
const view={format:'data.view/1',contextRef:binding.contextRef,snapshotRef:scope.snapshotRef,worldId:'zth',
  worldVersion:1,purpose:'formal',coverageRef:'full',overlayRevision:0} as const;
const input={binding,parameters:ctx,view,records:rows,message:(k:string)=>k};
const request={...scope,start:point(0),end:point(2000),options};
const high=await planJourney(input,request);
assert.deepEqual(high.plans[0],journeyResult);
assert(high.complete);
assert(!JSON.stringify(high).includes('edgesFrom'));
for(const patch of [{worldId:'eden'},{worldVersion:2},{projectId:'other'},{snapshotRef:'other'}])
 await assert.rejects(planJourney(input,{...request,...patch}),/MISMATCH/);
await assert.rejects(planJourney({...input,records:[{World:'eden'}]},request),/WORLD_MISMATCH/);
await assert.rejects(planJourney(input,{...request,returns:[{worldId:'eden',point:point(0),name:'other',id:'P'}]}),/WORLD_MISMATCH/);
await assert.rejects(planJourney({...input,prepared:{...scope,snapshotRef:'wrong',topology:{}}},request),/SNAPSHOT_MISMATCH/);
await assert.rejects(planJourney(input,request,{throwIfAborted(){throw Error('cancelled')}}),/cancelled/);
await assert.rejects(planJourney(input,{...request,budget:{expanded:-1}}),/INVALID_BUDGET/);
const small=await planJourney(input,{...request,budget:{scanned:1}});
assert.deepEqual([small.complete,small.status,small.scanned],[false,'truncated',1]);
assert.deepEqual(journeyResult.legs.flatMap(l=>l.network?[l.network]:[]),['rail','teleport','road']);
assert.equal(journeyResult.changes,2);
assert.equal((await plan({...options,allowTeleport:false})).plans.length,0);
assert.equal((await plan({...options,rail:false})).plans.length,0);
await assert.rejects(solveJourney(journey,options,policy,ctx.settings.common,{throwIfAborted(){throw Error('aborted')}}),/aborted/);
console.log('S13-II local editor, role, reference and journey cases passed');

// Exercise both branches of the same solver. The prepared run deliberately has
// no original rows available to the topology builder.
import {compileWorld,encodePart} from '../ria/browse-compiler';
import {consume,decodePart,identity,generator,packGraph,unpackGraph} from '../../src/hosts/ria/browseWire';
import {indexBrowse,preparedRows,preparedSearch,preparedHint} from '../../src/hosts/ria/browseIndex';
{
 const worldRows=rows.map((r:any)=>({...r,Type:r.Type==='Lines'?'Polyline':r.Type}));
 const t={project:c.projectId,world:'zth',group:'default',release:'local-iii',generator,version:1,binding:1,content:configSha256,
  config:configSha256,gallery:configSha256,contract:28,revision:c.revision,count:worldRows.length};
 const blocks=compileWorld(c,t,worldRows);
 const objects=new Map<string,Buffer>();
 const ref=(item:unknown)=>{
  const bytes=Buffer.from(JSON.stringify(item)),sha256=hash(bytes);
  objects.set(sha256,bytes);return {sha256,bytes:bytes.length};
 };
 const parts=Object.fromEntries(Object.entries(blocks).map(([k,v])=>[k,(v as unknown[]).map(ref)]));
 const manifest=ref({format:'browse/1',target:t,parts});
 const read=async(r:{sha256:string;bytes:number})=>{
  const bytes=objects.get(r.sha256)!;
  assert.equal(hash(bytes),r.sha256);assert.equal(bytes.length,r.bytes);
  return JSON.parse(bytes.toString());
 };
 const compressed=encodePart({value:'设置·'.repeat(5000)}) as any;
 assert.equal(compressed.format,'browse-gzip/1');
 assert.equal((await decodePart(compressed)).value,'设置·'.repeat(5000));
 for(const patch of [{data:'!'}, {size:1}, {size:compressed.size+1}, {size:67108865}, {data:compressed.data.slice(0,-8)}])
  await assert.rejects(decodePart({...compressed,...patch}));
 const encoded=Object.fromEntries(Object.entries(blocks).map(([k,v])=>[k,(v as unknown[]).map(x=>ref(encodePart(x)))]));
 const small=ref({format:'browse/1',target:t,parts:encoded});
 let active=0,peak=0;
 const restored=await consume(t,small,async r=>{
  peak=Math.max(peak,++active);
  try{await new Promise(ok=>setTimeout(ok,1));return await read(r)}finally{active--}
 });
 assert.equal(peak,4);
 const recovered=await consume(t,manifest,read);
 assert.deepEqual(restored.rows,recovered.rows);
 assert.deepEqual(restored.search,recovered.search);
 // hubs contains a fresh query closure. Compare every serializable topology
 // property (including Maps, Sets and shared edges), then solve both graphs.
 const topology=({teleport,...rest}:any)=>packGraph({...rest,teleport:{...teleport,graph:{...teleport.graph,hubs:undefined}}});
 assert.deepEqual(topology(restored.network),topology(recovered.network));
 await assert.rejects(consume({...t,generator:'ria-browse/1.0'},small,read));
 const badLen=ref({format:'browse/1',target:t,parts:{...parts,links:[{...parts.map[0],bytes:1}]}});
 await assert.rejects(consume(t,badLen,read),/browse-length/);
 indexBrowse(recovered);
 assert.equal(preparedRows([...recovered.rows]),recovered);
 assert.equal(preparedRows([...recovered.rows].reverse()),undefined);
 assert.deepEqual(recovered.rows,JSON.parse(JSON.stringify(worldRows)));
 assert.ok(preparedSearch(recovered.rows[0]));
 assert.equal(preparedHint(recovered.rows[0]).rules.length,9);
 for(const manual of [true,false]){
  const query={start:point(0),end:point(2000),returns:[]},o={...options,manual};
  const native=journeyGraph(worldRows,ctx,k=>k,o,query);
  const compact=journeyGraph([],ctx,k=>k,o,query,restored.network);
  const reused=journeyGraph([],ctx,k=>k,o,query,recovered.network);
  assert.deepEqual(await solveJourney(compact,o,policy,ctx.settings.common),await solveJourney(native,o,policy,ctx.settings.common));
  assert.deepEqual(await solveJourney(reused,o,policy,ctx.settings.common),await solveJourney(native,o,policy,ctx.settings.common));
 }
 for(const modified of [{world:'eden'},{binding:2},{release:'other'},{contract:27},{revision:999},{count:0},{config:'4'.repeat(64)}]){
  await assert.rejects(consume({...t,...modified},manifest,read));
 }
 assert.throws(()=>identity({...t,world:'../zth'}));
 const invalid=ref({format:'browse/1',target:t,parts:{...parts,links:[]}});
 await assert.rejects(consume(t,invalid,read));
 const first=parts.map[0];
 objects.set(first.sha256,Buffer.from('{}'));
 await assert.rejects(consume(t,manifest,read));
 const edge={id:'road'},table=unpackGraph(JSON.parse(JSON.stringify(packGraph({edge,list:new Set([edge]),same:new Map([['edge',edge]])}))));
 assert.ok(table.list.has(table.edge)&&table.same.get('edge')===table.edge);
 assert.throws(()=>compileWorld(c,t,worldRows.map((r:any)=>({...r,token:'forbidden'}))));
 console.log('S13-III verified immutable components, input scope, fail closed and restored journey parity');
}

// E09. Reproduce the specialist and the combined route independently. Rebuild
// and read the actual Browse wire data so a native fallback cannot mask a mismatch.
import {parseRoadFromRaw,buildRoadGraph,DEFAULT_EPS,solveRoad} from '../../src/core/navigation/road';
{
 const cases=JSON.parse(fs.readFileSync('scripts/config-tools/fixtures/b250-road-journeys.json','utf8'));
 assert.equal(cases.length,31);
 const road=rows.find((x:any)=>x.Class==='ROD');
 for(const [name,roads,x0,x1,opts,pass,expected,combined,status] of cases){
   const raw=roads.map(([ID,points,Enter,Exit,Level,Oneway,modes]:any[])=>({...road,ID,Name:ID,Type:'Polyline',
    Enter,Exit,Level,Oneway,Mode:modes.map((code:string)=>({code})),CoordL:[points.map(([x,z]:number[])=>[x,64,z])]}));
   const graph=buildRoadGraph(raw.map((r:any)=>parseRoadFromRaw(r,ctx)!),DEFAULT_EPS);
   const q={worldId:'zth',startCoord:point(x0),endCoord:point(x1),defaultSpeed:4.3,travelModeCode:'WALK',useElytra:false,elytraThreshold:50,...opts};
   const specialist=await solveRoad(graph,ctx,q);
   assert.equal(specialist.ok,pass,name+' specialist');
   if(specialist.ok)assert(Math.abs(specialist.totalTimeSeconds-expected)<.002,name+' specialist time');
   const choice={...journeyDefaults(policy),fly:q.useElytra,road:q.travelModeCode,walk:q.allowEstimates===false||q.connect===false?'recorded' as const:'connect' as const};
   const query={start:q.startCoord,end:q.endCoord,returns:[]};
   const native=await solveJourney(journeyGraph(raw,ctx,k=>k,choice,query),choice,policy,ctx.settings.common);
   const plan=native.plans[0];
   assert.equal(native.status,status,name);
   assert.equal(!!plan,!!combined,name);
   if(plan)assert.deepEqual([plan.time,plan.breaks,plan.changes,plan.walk,plan.flight],combined,name);
   const target={project:c.projectId,world:'zth',group:'test',release:'local-journey',generator,version:1,binding:1,content:configSha256,
    config:configSha256,gallery:configSha256,contract:28,revision:c.revision,count:raw.length};
   const built=compileWorld(c,target,raw),content=new Map<string,unknown>();
   const ref=(body:unknown)=>{
    const data=Buffer.from(JSON.stringify(body)),sha256=hash(data);
    content.set(sha256,body);
    return {sha256,bytes:data.length};
   };
   const parts=Object.fromEntries(Object.entries(built).map(([k,values])=>[k,(values as unknown[]).map(x=>ref(encodePart(x)))]));
   const product=await consume(target,ref({format:'browse/1',target,parts}),async x=>content.get(x.sha256));
   for(const prepared of [undefined,{...scope,topology:product.network}]){
     const receipt=await planJourney({...input,records:raw,prepared},{...scope,options:choice,start:query.start,end:query.end});
     assert.deepEqual(receipt,{...native,complete:native.status!=='truncated'},name+' public journey');
   }
   assert.deepEqual(await solveJourney(journeyGraph([],ctx,k=>k,choice,query,product.network),choice,policy,ctx.settings.common),native,name+' restored');
   await assert.rejects(consume({...target,revision:999},ref({format:'browse/1',target,parts}),async x=>content.get(x.sha256)),undefined,name+' stale');
 }
 console.log('E09 passed 31 specialist, native, restored and wrong-version cases');
}

// E10 independent acceptance vectors. Expectations assert the approved rules,
// including the three formerly observed failures, rather than old snapshots.
import type {JourneyGraph,JourneyLeg,JourneyPort,JourneyNetwork,JourneyOptions} from '../../src/core/navigation/crossNetwork';
{
 const port=(id:string,x:number,network:JourneyNetwork,enter:boolean,exit:boolean):JourneyPort=>({id,point:point(x),network,enter,exit,level:0,air:true});
 const leg=(from:string,to:string,network:JourneyNetwork|undefined,code:string|null,distance:number,seconds:number,extra:Partial<JourneyLeg>={}):JourneyLeg=>
  ({from,to,network,code:code??undefined,label:code||network||'transfer',line:code||network,distance,seconds,coords:[],...extra});
 function graph(ports:JourneyPort[],legs:JourneyLeg[],start:number,end:number,returns:JourneyGraph['returns']=[]):JourneyGraph{
  const edges=new Map<string,JourneyLeg[]>();
  for(const e of legs){if(!edges.has(e.from))edges.set(e.from,[]);edges.get(e.from)!.push(e)}
  return {ports,edges,start:point(start),end:point(end),returns};
 }
 const solve=(g:JourneyGraph,patch:Partial<JourneyOptions>={})=>
  solveJourney(g,{...journeyDefaults(policy),...patch},policy,{walkSpeed:4.3,elytraSpeed:30});
 const out=new Map<string,Awaited<ReturnType<typeof solve>>>();
 const run=async(name:string,g:JourneyGraph,patch:Partial<JourneyOptions>)=>out.set(name,await solve(g,patch));
 const plans=(name:string)=>out.get(name)!.plans;
 const horse=graph([port('a',1000,'road',true,false),port('b',11000,'road',false,true)],[leg('a','b','road','HORSE',10000,1000)],0,11000,[{id:'r',name:'home',point:point(1000)}]);
 let conflicts=0;
 for(const mixed of [false,true])for(const continuous of [false,true]){
  const o={road:'HORSE',mixed,continuous};
  await run('foot-'+mixed+'-'+continuous,horse,o);
  assert.equal(plans('foot-'+mixed+'-'+continuous).length,0);
  await run('air-'+mixed+'-'+continuous,horse,{...o,fly:true});
  assert.equal(plans('air-'+mixed+'-'+continuous).length,Number(continuous&&mixed));
  const forced={...o,returnMode:'first' as const,returnId:'r'};
  if(!mixed){await assert.rejects(solve(horse,forced),/混用冲突/);conflicts++}
  else {
   const id='forced-'+mixed+'-'+continuous;
   await run(id,horse,forced);assert.equal(plans(id).length,Number(continuous));
  }
 }
 const rel=graph([port('i',0,'rail',true,false),port('z',10000,'rail',false,true),port('b',10000,'road',false,true)],[
leg('i','change','rail',null,3000,90,{line:'R1'}),leg('change','platform',undefined,null,0,20,{transfers:1}),leg('platform','z','rail',null,7000,220,{line:'R2'}),
leg('i','walk','rail',null,6000,200,{line:'R3'}),leg('walk','b','road','WALK',4000,1000,{line:'LINK'})],0,10000)
await run('rank-time',rel,{walk:'recorded'})
await run('rank-fewer',rel,{walk:'recorded',fewTransfers:true})
const two=graph([port('s',0,'road',true,false),port('r',2000,'road',true,false),port('x',12000,'road',false,true)],
[leg('s','r','road','WALK',2000,500,{line:'R'}),leg('r','x','road','WALK',10000,2500,{line:'R'})],-10000,12000,[{id:'west',name:'west',point:point(0)},{id:'east',name:'east',point:point(2000)}])
for(let id of ['west','east',''])await run('returns-'+id,two,{walk:'recorded',returnMode:'first',returnId:id})
const four=graph([port('i',0,'rail',true,false),...Array.from({length:4},(_,i)=>port('e'+i,10000,'rail',false,true))],Array.from({length:4},(_,i)=>leg('i','e'+i,'rail',null,10000,500+i*10,{line:'R'+i,label:'R'+i})),0,10000)
await run('four',four,{walk:'recorded'})
const both=graph([port('i',0,'road',true,false),port('x',10000,'road',false,true)],[leg('i','x','road','WALK',10000,2500)],0,11000)
await run('all-short',both,{fly:true})
const limit=graph([port('i',512,'road',true,false),port('x',10000,'road',false,true)],[leg('i','x','road','WALK',9488,2372)],0,10000)
await run('end-512',limit,{})
limit.start=point(-1);await run('end-513',limit,{})
await run('end-513-air',limit,{fly:true})

 assert.equal(out.size+conflicts,22);
 assert.deepEqual(plans('rank-time').map(p=>[p.time,p.transfers]),[[330,1],[1200,0]]);
 assert.deepEqual(plans('rank-fewer').map(p=>[p.time,p.transfers]),[[1200,0],[330,1]]);
 assert.deepEqual(plans('returns-').map(p=>p.legs[0].label),['east','west']);
 assert.equal(plans('returns-west')[0].time,3000);assert.equal(plans('returns-east')[0].time,2500);
 assert.deepEqual(plans('four').map(p=>p.time),[500,510,520]);
 assert.equal(plans('all-short')[0].flight,1000);
 assert.equal(plans('end-512')[0].walk,512);
 assert.equal(plans('end-513').length,0);
 assert.equal(plans('end-513-air')[0].flight,513);
 const fixed={road:'HORSE',mixed:false,continuous:true,fly:true,returnMode:'compare' as const};
 for(const d of [512,513]){
  const answer=await solve({...horse,start:point(1000-d)},fixed);
  assert.equal(answer.plans.length,Number(d===512));
  if(d===512)assert.deepEqual(answer.plans.map(p=>[p.flight,p.walk,p.returned]),[[0,512,false]]);
 }
 const tails=[port('a',0,'rail',true,false),port('x',10000,'rail',false,true)];
 const ride=(from:string,to:string,seconds:number,line:string,extra:Partial<JourneyLeg>={})=>leg(from,to,'rail',null,5000,seconds,{line,...extra});
 const simple={walk:'recorded' as const};
 const legs=[
  ride('a','x',50,'Y'),ride('a','split',25,'Y'),ride('split','x',25,'Y'),ride('a','x',50,'Y'),
  ride('a','x',60,'Y',{direction:1}),ride('a','x',60,'Y',{direction:2}),
  ride('a','x',70,'Y',{operation:'turn'}),ride('a','x',40,'Z')];
 const ranked=await solve(graph(tails,legs,0,10000),simple);
 assert.deepEqual(ranked.plans.map(p=>p.time),[40,50,60]);
 assert.equal(ranked.plans[2].legs[1].direction,1);
 assert.deepEqual((await solve(graph(tails,legs.slice(4,7),0,10000),simple)).plans.map(p=>p.legs[1].operation??p.legs[1].direction),[1,2,'turn']);
 const fourFast=graph(tails,[0,1,2,3].map(i=>ride('a','x',i===3?2000:100+i,'R'+i,{transfers:i===3?0:1})),0,10000);
 assert.equal((await solve(fourFast,{...simple,fewTransfers:true})).plans[0].time,2000);
 const estimates=graph(tails,[ride('a','b',20,'R'),...[100,106,800].map(x=>leg('b','c',undefined,null,50,10,
  {estimate:'gap',coords:[point(x),point(x+50)]})),ride('c','x',20,'R')],0,10000);
 assert.equal((await solve(estimates,simple)).plans.length,2);
 const approaches=graph([port('w',256,'rail',true,false),port('e',511,'rail',true,false),tails[1]],
  [ride('w','x',20,'Y'),ride('e','x',20,'Y')],0,10000);
 assert.deepEqual((await solve(approaches)).plans.map(r=>r.walk),[256,511]);
 for(const [transfer,expected] of [[{transfers:0},0],[{transfers:1,auxiliary:true},1],[{alight:true},1]] as const){
  const r=await solve(graph(tails,[ride('a','i',2,'A'),leg('i','o',undefined,null,10,2,transfer),ride('o','x',2,'B')],0,10000),simple);
  assert.equal(r.plans[0].transfers,expected);
 }
 const helper=await solve(graph(tails,[ride('a','i',2,'A'),leg('i','o','road','WALK',512,2),ride('o','x',2,'B')],0,10000),simple);
 assert.deepEqual([helper.plans[0].changes,helper.plans[0].transfers],[0,1]);
 const scarce=await solve({...four,partial:true},simple);
 assert.equal(scarce.status,'truncated');assert.equal(scarce.plans.length,3);
 // Dense repeated parallel edges stress both the yield and the hard edge budget
 // without allocating a different object for each duplicate.
 const invalid=ride('a','x',-1,'invalid');
 const dense=graph(tails,[],0,10000);
 dense.edges.set('a',Array<JourneyLeg>(750002).fill(invalid));
 let cancelled=false;
 await assert.rejects(solveJourney(dense,journeyDefaults(policy),policy,ctx.settings.common,
  {throwIfAborted:()=>{if(cancelled)throw Error('cancelled')},yieldTask:async()=>{cancelled=true}}),/cancelled/);
 const bounded=await solve(dense,simple);assert.equal(bounded.status,'truncated');assert.equal(bounded.expanded,750000);
 const prefs=journeyPreferences({...options,...fixed,flyShortcut:true,flyDirect:true,manual:true,startLevel:2},{SECOND:{continuous:false,mixed:true}});
 assert.equal(prefs.profiles.HORSE.mixed,false);assert(prefs.profiles.SECOND.mixed&&prefs.flyShortcut);
 for(const k of ['fly','flyDirect','manual','returnMode','startLevel','endLevel','direct','mainChanges'])assert(!(k in prefs));
 console.log('E10 passed 22 independent cases plus 512/513, transfer, reset, direction, operation, pruning, budget, yield and preference regressions');
}
