import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import ts from 'typescript';
import {openWorkspace,applyChange,exportDraft,exportRuntime,exportWorkspace,exportCandidate,importWorkspace,
  createEditor,createDelivery,preview,previewFrames,workspaceStore,compare,migrateCopy,rebaseCopy,
  nextToken,type Config,type Validator} from '../../src/studioCore';
import {migratePackageToContract} from '../../src/configStudio/contractMigration';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import {portableCopy,restorePortable} from '../../src/hosts/ria/studioFiles';
import {createWorkflow} from '../../src/core/workflow';
import {riaWorkflowRules} from '../../src/hosts/ria/workflow';

const compilation=ts.createProgram(['src/studioCore/index.ts'],{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,
  moduleResolution:ts.ModuleResolutionKind.Bundler,lib:['lib.es2022.d.ts'],types:[],strict:true,noEmit:true,skipLibCheck:true});
assert.deepEqual(ts.getPreEmitDiagnostics(compilation).map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[]);
const sources=compilation.getSourceFiles().filter(p=>!p.isDeclarationFile);
const allowedSources=new Set<string>(JSON.parse(readFileSync('.cairn/core-inputs.json','utf8')).inputs);
for(const source of sources){
  const p=source.fileName.replaceAll('\\','/').replace(process.cwd().replaceAll('\\','/')+'/','');
  assert.ok(p==='src/studioCore/index.ts'||allowedSources.has(p),p);
}
const hash=async(text:string)=>({sha256:createHash('sha256').update(text).digest('hex'),byteLength:Buffer.byteLength(text)});
const address={projectId:'demo',environmentId:'local',workspaceId:'one'};
const doc={schemaVersion:'cairnmap.config-package.v3',projectId:'demo',packageId:'local',nodes:[],workflows:[],contractRevision:27,revision:1} as unknown as Config;
const pass:Validator=()=>({valid:true,issues:[]});
const editor=createEditor(openWorkspace(address,doc,['workflow']));
const incomplete=editor.applyChange(0,{buffers:{'area/name':'部分…'},resources:{gallery:'local:abc'}});
assert.throws(()=>editor.applyChange(0,{}));
assert.throws(()=>exportRuntime(incomplete,pass),/UNFINISHED/);
assert.equal(exportDraft(incomplete).buffers['area/name'],'部分…');
editor.undo(1);editor.redo(2);
assert.equal(editor.read().buffers['area/name'],'部分…');
editor.applyChange(3,{buffers:{},session:null});
const frozen=editor.exportCandidate(4,pass);
const later=editor.applyChange(4,{buffers:{field:'after'}});
assert.equal(later.frozenCandidate?.generation,4);
assert.throws(()=>exportCandidate(frozen,()=>({valid:false,issues:['reject']})));
const large=applyChange(later,5,{buffers:{escaped:'"\\'.repeat(1024*1024)}});
const huge=await exportWorkspace(large,hash);
assert.equal((await importWorkspace(JSON.stringify(huge),hash)).buffers.escaped,large.buffers.escaped);
const packet=await exportWorkspace(later,hash);
const text=JSON.stringify(packet);
assert.deepEqual(await importWorkspace(text,hash,address),later);
await assert.rejects(importWorkspace(text,hash,{...address,environmentId:'other'}));
for(const file of Object.keys(packet.files)){
  const broken=structuredClone(packet);
  broken.files[file]+=' ';
  await assert.rejects(importWorkspace(JSON.stringify(broken),hash),/DIGEST/);
}
await assert.rejects(importWorkspace(text.replace('studio.workspace/1','studio.workspace/9'),hash));
await assert.rejects(exportWorkspace({...later,session:{authorization:'never'}},hash));
assert.throws(()=>migrateCopy(later,'one',27,x=>x),/COPY_REQUIRED/);
const migrated=migrateCopy(later,'copy',27,x=>x);
assert.equal(migrated.buffers.field,'after');
assert.equal(migrated.frozenCandidate?.generation,4);
const rows=new Map<string,{token:number;text:string}>();
const store=workspaceStore({
  async read(k){return rows.get(k);},
  async replace(k,expected,text){const token=nextToken(rows.get(k)?.token??0,expected);rows.set(k,{token,text});return token;}
},hash);
assert.equal(await store.save(frozen,0),1);
await assert.rejects(store.save(later,0));
assert.equal((await store.read(address))!.workspace.generation,4);
assert.equal(await store.read({...address,environmentId:'another'}),undefined);
// A restarted client may know the right token without understanding the stored file.
const [[key,original]]=rows;
const future=JSON.parse(original.text);
future.manifest.format='studio.workspace/2';
future.manifestSha256=(await hash(JSON.stringify(future.manifest))).sha256;
const unreadable=JSON.stringify(future);
const damaged=JSON.parse(original.text);
damaged.files.working+=' ';
for(const [raw,reason] of [[unreadable,/MANIFEST/],[JSON.stringify(damaged),/DIGEST/]] as const){
  rows.set(key,{token:2,text:raw});
  await assert.rejects(store.read(address),reason);
  await assert.rejects(store.save(later,2),reason);
  assert.deepEqual(rows.get(key),{token:2,text:raw});
}
rows.set(key,original);
const racing=workspaceStore({
  async read(k){return rows.get(k);},
  async replace(k,expected){
    rows.set(k,{token:2,text:unreadable});
    return nextToken(rows.get(k)!.token,expected);
  }
},hash);
await assert.rejects(racing.save(later,1),/另一窗口/);
assert.deepEqual(rows.get(key),{token:2,text:unreadable});
// The incompatible file stays in place. A separate address can still hold the edits.
const separate={...later,workspaceId:'recovery'};
assert.equal(await store.save(separate,0),1);
assert.deepEqual((await store.read(separate))!.workspace,separate);
assert.equal(rows.get(key)!.text,unreadable);
rows.set(key,original);
assert.equal(await store.save(later,1),2);
assert.deepEqual((await store.read(address))!.workspace,later);
const actions:string[]=[];
const delivery=createDelivery({target:address,checkBaseline:async()=>{actions.push('check');return 'base';},
  submit:async r=>{actions.push('send');return {requestId:r.requestId,jobId:'j1',state:'pending'};},
  resume:async job=>{actions.push('resume');return {...job,state:'done'};}});
await assert.rejects(delivery.submit(frozen,'a','base',false),/FORBIDDEN/);
await assert.rejects(delivery.submit(frozen,'a','old',true),/BASELINE/);
const job=await delivery.submit(frozen,'a','base',true);
await assert.rejects(delivery.submit(frozen,'a','base',true),/OBSERVE/);
await assert.rejects(delivery.observe(job),/UNAVAILABLE/);
await assert.rejects(delivery.resume(job,false));
assert.equal(delivery.accepts(frozen,{...job,jobId:'unrelated'}),false);
await assert.rejects(delivery.resume({...job,jobId:'unrelated'},true),/MISMATCH/);
assert.equal(delivery.accepts(later,await delivery.resume(job,true)),false);
assert.deepEqual(actions,['check','check','send','resume']);
let sends=0;
const interrupted=createDelivery({target:address,checkBaseline:async()=>'base',
  async submit(){sends++;throw Error('RESPONSE_LOST');},
  resume:async prior=>({...prior,jobId:'recovered',state:'complete'})});
await assert.rejects(interrupted.submit(frozen,'b','base',true),/LOST/);
await assert.rejects(interrupted.submit(frozen,'b','base',true),/OBSERVE/);
assert.equal((await interrupted.resume({jobId:'',requestId:'b',state:'pending'},true)).jobId,'recovered');
assert.equal(sends,1);
const frames=previewFrames<{dispose():void}>();let disposed=0;
const old=frames.begin(),fresh=frames.begin();
assert(!frames.replace(old,{dispose(){disposed++;}}));
frames.replace(fresh,{dispose(){disposed++;}});frames.close();assert.equal(disposed,2);

const read=(file:string)=>JSON.parse(readFileSync(file,'utf8'));
const dir='public/configuration/releases/';
function release(prefix:string):Config{return read(dir+readdirSync(dir).find(d=>d.startsWith(prefix))+'/config.json');}
const base=release('19bd995d24'),remote=release('32f1503f89'),latest=release('ac0dac7c11');
assert.deepEqual([base.revision,remote.revision,latest.revision],[185,186,187]);
function collision(c:any){return c.nodes.find((n:any)=>n.path.class==='RIL'&&n.path.kind==='STA')
  .geometryProfiles.Point.zoomPriority.rules.find((r:any)=>r.id==='render-26d9d6e1-f999-4176-8bdd-d1d3df2702c0').logic.overrides.collision.collision;}
const edited=structuredClone(base);collision(edited).paddingPx=8;
const draft=applyChange(openWorkspace({...address,projectId:base.projectId},base),0,{config:edited,buffers:{control:'12.'}});
const validate:Validator=c=>validateConfigPackage(c,[]);
const combined=rebaseCopy(draft,base,remote,'merged',validate);
assert.deepEqual(collision(combined.config),{...collision(remote),paddingPx:8});
assert(collision(combined.config).collideWith.includes('symbol'));
assert.equal(collision(base).paddingPx,6);assert.equal(combined.buffers.control,'12.');
assert.throws(()=>compare(draft,latest,remote,pass),/COMMON/);
assert.throws(()=>rebaseCopy(draft,base,remote,'other',()=>({valid:false,issues:[]})),/UNRESOLVED/);
const overlap=structuredClone(remote);collision(overlap).paddingPx=10;
const conflicts=compare(draft,base,overlap,pass).conflicts;
assert.equal(conflicts.length,1);
assert.equal(collision(compare(draft,base,overlap,pass,{[conflicts[0].path]:'remote'}).merged).paddingPx,10);
const removed=structuredClone(remote);removed.nodes=removed.nodes.filter(n=>n.path.kind!=='STA');
assert(compare(draft,base,removed,pass).conflicts.some(c=>c.reason==='delete-edit'));
const ancient=release('11922e9eff');
if(ancient.contractRevision<22)assert.throws(()=>migrateCopy(openWorkspace({...address,projectId:ancient.projectId},ancient),'old',27,
  (c,t)=>migratePackageToContract(c,t).config));
// Resolving a delete/edit must not move the surviving rule to the end.
{
  const rules=(c:any):any[]=>c.nodes.find((n:any)=>n.path.class==='RIL'&&n.path.kind==='STA')
    .geometryProfiles.Point.zoomPriority.rules;
  const ids=(c:any)=>rules(c).map(x=>x.id);
  const drop=structuredClone(base);
  rules(drop).splice(1,1);
  for(const [mine,theirs,side] of [[edited,drop,'local'],[drop,edited,'remote']] as const){
    const copy=applyChange(openWorkspace({...address,projectId:base.projectId},base),0,{config:mine,buffers:{raw:'12.'}});
    const [conflict]=compare(copy,base,theirs,validate).conflicts;
    assert.equal(conflict.reason,'delete-edit');
    const result=rebaseCopy(copy,base,theirs,'copy',validate,{[conflict.path]:side});
    assert.deepEqual(ids(result.config),ids(base));
    assert.equal(collision(result.config).paddingPx,8);
    assert.equal(result.buffers.raw,'12.');
  }
}
import {mergeDocuments} from '../../src/studioCore/merge';
{
  const doc=(s:string)=>[...s].map(ch=>({id:ch.toUpperCase(),value:ch}));
  for(const [edited,removed] of [['aBC','BC'],['ABc','AB'],['abC','C']]){
    const choice=Object.fromEntries([...edited].map(id=>['/@'+id.toUpperCase(),'local' as const]));
    assert.deepEqual(mergeDocuments(doc('ABC'),doc(edited),doc(removed),choice).merged,doc(edited));
  }
  assert.equal(mergeDocuments(doc('ABC'),doc('AXBC'),doc('ABYC')).conflicts[0].reason,'order');
  assert.equal(mergeDocuments(doc('ABC'),doc('CAB'),doc('BCA')).conflicts[0].reason,'order');
  assert.equal(mergeDocuments(doc('ABC'),doc('AbC'),doc('CA'),{'/@B':'local'}).conflicts[0].reason,'order');
}
const input={schemaVersion:'cairnmap.studio-workspace.v1' as const,generation:3,updatedAt:'2026-12-26T00:00:00Z',
  config:edited,baselineConfig:base,inputBuffers:{raw:'6.'}};
const oldFile=await portableCopy(input,'ria-workshop');
const restored=await restorePortable(JSON.stringify(oldFile));
assert.equal(restored.inputBuffers!.raw,'6.');assert.equal(collision(restored.config).paddingPx,8);
assert.equal(collision(restored.baselineConfig).paddingPx,6);
assert.equal(restored.validation,undefined);
const flow=read('scripts/config-tools/fixtures/core-workflow.json')[0];
const test=openWorkspace({...address,projectId:latest.projectId},latest);
let contextReleased=()=>false;
const simulation=await preview(test,['workflow.describe','workflow.evaluate','workflow.complete'],(context,c)=>{
  contextReleased=()=>context.disposed;
  const contextRef=read('public/configuration/current.json').configSha256;
  const api=createWorkflow({context,contextRef,worldId:flow.world},c,riaWorkflowRules(c));
  const task={taskId:'offline',flowRef:flow.id,worldId:flow.world,intent:'create' as const,contextRef,
    locale:'zh-CN',evaluationTime:new Date(flow.fixed).toISOString()};
  return api.evaluate(task,{inputs:flow.inputs,captures:flow.captures,classifications:flow.classifications});
});
assert.equal(simulation.status,'ok');assert(contextReleased());
console.log(JSON.stringify({sources:sources.map(s=>s.fileName.split('src/').pop()),collision:collision(combined.config),
  conflicts:conflicts.map(c=>c.path),simulation:simulation.status,actions,workspace:oldFile.manifest}));
