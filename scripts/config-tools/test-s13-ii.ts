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
