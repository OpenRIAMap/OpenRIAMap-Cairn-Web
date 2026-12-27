import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createConfigurationRuntime,fieldsAt,isManifest,isPatch,readJson,registry,
  type Base,type Change,type Patch,type Registration,type Scope,type Selection} from '../../src/core/configuration';
import {resolveEffectiveFields,validateConfigPackage} from '../../src/configStudio/runtime';
import {resolveLogicModules} from '../../src/configStudio/c19Render';
import {compose} from '../../src/core/configuration/patches';
import {dependencies} from '../../src/core/configuration/dependencies';
import {riaConfigurationChecks} from '../../src/hosts/ria/configuration';
import type {ConfigPackageV3} from '../../src/core/foundation/types';
import type {Result} from '../../src/core/foundation/diagnostics';

const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const identity=JSON.parse(readFileSync('public/configuration/current.json','utf8'));
const text=readFileSync('public'+identity.configUrl,'utf8');
const original=JSON.parse(text) as ConfigPackageV3;
const base:Base={...identity,text};
const sha256=async(s:string)=>digest(s);
const selection=['workflow.describe','settings.resolveSettings','settings.diff','context.resolveWorld'];
const project={projectId:identity.projectId,environmentId:'isolated',locale:'zh',hostApiVersion:'1.0.0',selection};
const apiRange={minInclusive:'1.0.0',maxExclusive:'2.0.0'};
const flow=(id:string):Registration=>({
  manifest:{format:'module/1',key:'workflow',implementationId:id,implementationVersion:'1.0.0',apiRange,
    supportedOperations:['describe'],requires:[{key:'context',operations:['resolveWorld'],apiRange}],optional:[]},
  handlers:{describe:input=>[id,input]},
});
const clock={now:()=>0};
const host={clock,sha256,registrations:[flow('A'),flow('B')],...riaConfigurationChecks};
const choice:Selection={operations:selection,implementations:{workflow:'A'}};
const scope:Scope={mode:'whole',operations:selection,objects:{'workflow.describe':['v3-rod_road']},worldIds:['zth'],requireCompleteData:false};
const form:Scope={...scope,mode:'partial',operations:['workflow.describe']};
function ok<T>(r:Result<T>):T {
  assert(r.status==='ok'||r.status==='limited',JSON.stringify(r.diagnostics));return r.value;
}
function error(r:Result<unknown>,code:string){
  assert(r.diagnostics.some(x=>x.code===code),JSON.stringify(r.diagnostics));
}
if(process.argv[2]==='--reopen-plan'){
  const other=createConfigurationRuntime(project,host);
  const raw=readFileSync(0,'utf8');
  const reopened=ok(await other.reopenLocalPlan(raw,choice));
  if(process.argv[4]==='update-c'){
    const patches:Patch[]=JSON.parse(raw).patches;
    patches.find(p=>p.packageId==='c')!.operations[0].value='updated';
    const changed=ok(await other.reopenLocalPlan(raw,choice,{base,patches}));
    assert.deepEqual(changed.conflicts.map(x=>[x.path,x.reason]),[['/application/titles/tabTitle','review-required']]);
    assert.equal(changed.effective.application!.titles!.mapTitle,'same');
    assert(!ok(other.inspect(changed,scope)).canActivate);
  }
  assert.equal(reopened.effectiveSha256,process.argv[3]);
  assert.equal(other.current,undefined);
  process.exit(0);
}
function patch(packageId:string,module:Patch['module'],...operations:Change[]):Patch{
  return {format:'config.patch/1',baseSha256:identity.configSha256,projectId:project.projectId,scope:'project',packageId,module,dependsOn:[],operations};
}
const title=(id:string,value:string)=>patch(id,'settings',{op:'set',targetId:'map',path:'/titles/mapTitle',value});
assert.equal(digest(text),identity.configSha256);
for(const malformed of ['{"a":0,"\\u0061":1}','{"n":-0}','[9007199254740992]','1e500'])assert.throws(()=>readJson(malformed));
assert.throws(()=>readJson('{"k":"a\\\\b","nested":[{"a/b":1,"a\\u002fb" \t:2}]}'),/DUPLICATE_JSON_KEY/);
assert.throws(()=>readJson('{"__proto__":0,"__proto__":1}'),/DUPLICATE_JSON_KEY/);
for(const n of ['-0.0e+2','-1e-500','1.2e+500','9.007199254740992e15'])assert.throws(()=>readJson('[true,null,'+n+']'),/NUMBER_INVALID/);
const valid=JSON.stringify([{a:'"\\":1e999[]','a/b':-2.75e-6},{a:'x',n:Number.MAX_SAFE_INTEGER}]);
assert.deepEqual(readJson(valid),JSON.parse(valid));
assert.doesNotThrow(()=>readJson('['.repeat(256)+']'.repeat(256)));
assert.throws(()=>readJson('['.repeat(257)+']'.repeat(257)),/JSON_TOO_DEEP/);
{
  const probe=structuredClone(original),workflow=probe.workflows[0];
  const bad={optionsFieldRef:{nodeId:'__missing',fieldId:'__absent'}};
  Object.assign(workflow,{probe:[{id:'a~/b',branch:[false,bad],optionSource:{registryKey:'__set'},
    'x/optionSource':{registryKey:'__ignored'},legacy:bad,prefillAudit:bad,designNotes:bad}]});
  const graph=dependencies(probe,[]),id='workflow:'+workflow.id;
  assert.deepEqual(graph.faults[id].filter(x=>x.code==='FIELD_MISSING').map(x=>x.path),
    ['/workflows/'+workflow.id+'/probe/a~0~1b/branch/1/optionsFieldRef']);
  assert(graph.forward[id].includes('options:__set')&&!graph.forward[id].includes('options:__ignored'));
}

assert.equal(isPatch({...title('p','text'),extra:false}),false);
assert.equal(isManifest({...flow('A').manifest,implementationVersion:'1.0.0-dev'}),false);
const runtime=createConfigurationRuntime(project,host);
const first=ok(await runtime.prepare(base,[],choice));
const proof=ok(runtime.inspect(first,scope));
assert(proof.canActivate,JSON.stringify(proof.shared.slice(0,2)));
{
  const restricted=createConfigurationRuntime(project,host);
  const config=structuredClone(original);
  config.application!.workflowAvailability!.zth=config.application!.workflowAvailability!.zth.filter(id=>id!=='v3-tpp_teleport');
  const text=JSON.stringify(config);
  const plan=ok(await restricted.prepare({...base,text,configSha256:digest(text)},[],choice));
  const selected=ok(restricted.inspect(plan,{...form,objects:{'workflow.describe':['v3-tpp_teleport']}}));
  assert(!selected.canActivate);
  const all=ok(restricted.inspect(plan,{...form,objects:{}}));
  ok(restricted.activate(plan,all,0));
  error(restricted.invoke('workflow.describe','v3-tpp_teleport'),'WORKFLOW_DISABLED');
  assert.deepEqual(ok(restricted.invoke('workflow.describe','v3-rod_road')),['A','v3-rod_road']);
  restricted.dispose();
}
const changes:string[][]=[];
runtime.subscribe((_,keys)=>changes.push(keys));
const binding=ok(runtime.activate(first,proof,0));
assert.equal(binding.generation,1);
assert.deepEqual(ok(runtime.invoke('workflow.describe','v3-rod_road')),['A','v3-rod_road']);
error(runtime.invoke('workflow.describe','v3-tpp_teleport'),'WORKFLOW_DISABLED');
error(runtime.invoke('workflow.describe',{flowRef:'v3-rod_road',worldId:'eden'}),'WORKFLOW_DISABLED');
assert.equal(ok(runtime.resolveSettings(binding,{map:{dragging:false}})).preferences.map.dragging,false);
assert.equal(ok(runtime.resolveSettings(binding,{map:{logicalInitialZoom:-1}})).warnings.length,1);
assert(!!runtime.current?.settings?.worldId);
assert.equal(changes.length,1);
error(runtime.invoke('workflow.complete',{}),'NOT_SELECTED');
error(runtime.activate(first,proof,1),'STALE_GENERATION');
const other=createConfigurationRuntime(project,host);
error(other.activate(first,proof,0),'INSTANCE_MISMATCH');
other.dispose();
assert.equal((await runtime.prepare(base,[],choice,{},{aborted:true})).status,'cancelled');
error(await runtime.prepare({...base,text:text+' '}),'CONFIG_DIGEST_MISMATCH');
error(await runtime.prepare({...base,text:''}),'ORIGINAL_MISSING');
error(await runtime.prepare(base,[{...title('p','x'),baseSha256:'0'.repeat(64)}],choice),'PATCH_BASE_MISMATCH');
error(await runtime.prepare(base,[patch('p','settings',{op:'set',targetId:'map',path:'/__proto__/x',value:1})],choice),'POINTER_INVALID');
error(await runtime.prepare(base,[patch('p','settings',{op:'set',targetId:'map',path:'/worlds/0/prefix',value:'X'})],choice),'TARGET_NOT_UNIQUE');
error(await runtime.prepare(base,[patch('p','settings',{op:'inherit',targetId:'map',path:'/titles/mapTitle'})],choice),'PARENT_REQUIRED');
error(await runtime.prepare(base,[],{operations:selection}),'IMPLEMENTATION_UNSELECTED');
const cycle=flow('loop');
cycle.manifest.requires=[{key:'workflow',operations:['describe'],apiRange}];
assert.deepEqual(registry([cycle])({operations:['workflow.describe']}).diagnostics[0].dependencyChain,['workflow','workflow']);
const obsolete=flow('old');
obsolete.manifest.apiRange={minInclusive:'0.1.0',maxExclusive:'1.0.0'};
assert.equal(registry([obsolete])({operations:['workflow.describe']}).diagnostics[0].code,'API_INCOMPATIBLE');
assert.equal(runtime.current?.binding,binding);

const left=title('left','same'),right=title('right','same');
const remove=patch('remove','settings',{op:'delete',targetId:'map',path:'/titles/mapTitle'});
const conflict=ok(await runtime.prepare(base,[left,right,remove],choice));
assert.equal(conflict.conflicts.length,1);
assert.equal(conflict.effective.application?.titles?.mapTitle,original.application?.titles?.mapTitle);
const blocked=ok(runtime.inspect(conflict,scope));
assert(!blocked.canActivate);
error(runtime.activate(conflict,blocked,1),'REPORT_INVALID');
const resolved=ok(await runtime.prepare(base,[remove,right,left],choice,{modules:{settings:'left'}}));
assert.deepEqual(resolved.provenance['/application/titles/mapTitle'],['left','right']);
const approved=ok(runtime.inspect(resolved,scope));
assert(approved.canActivate);
assert.deepEqual(ok(runtime.explain(approved,'/application/titles/mapTitle')).sources,['left','right']);
error(runtime.activate(resolved,{...approved},1),'REPORT_INVALID');
error(runtime.activate(conflict,approved,1),'REPORT_INVALID');
const old=runtime.current!.context;
const late=old.begin(()=>{});
const next=ok(runtime.activate(resolved,approved,1));
assert(old.disposed&&!late.finish(()=>assert.fail()));
assert.equal(next.generation,2);
assert.deepEqual(changes[1],['titles']);
assert.equal(runtime.current?.settings?.titles?.mapTitle,'same');
const missing=ok(await runtime.prepare(base,[patch('drop','configuration',{op:'delete',targetId:'table:road-travel-modes',path:''})],choice));
assert(missing.dependencies.affected.includes('navigation.road'));
assert(missing.dependencies.affected.includes('workflow:v3-rod_road'));
assert(!ok(runtime.inspect(missing,form)).canActivate);
const absent=ok(await runtime.prepare(base,[patch('drop','workflow',{op:'delete',targetId:'c27-capture-rle',path:''})],choice));
assert(!ok(runtime.inspect(absent,{...form,objects:{'workflow.describe':['external-railway-integrated']}})).canActivate);
assert.equal(runtime.current?.binding,next);

const broken=JSON.parse(text);
broken.nodes.find((x:any)=>x.nodeId==='node-8341eb57-e237-4f82-a575-4d4c1f207fe9').geometryProfiles.LineString.zoomPriority.rules[0].logic.templateId='missing-template';
const faultyText=JSON.stringify(broken);
const partial=ok(await runtime.prepare({...base,text:faultyText,configSha256:digest(faultyText)},[],choice));
assert(!ok(runtime.inspect(partial,scope)).canActivate);
const limited=ok(runtime.inspect(partial,form));
assert(limited.canActivate&&limited.outside.length&&!limited.formalAdmission);
assert(!ok(runtime.inspect(partial,{...form,requireCompleteData:true})).canActivate);
const local=ok(runtime.activate(partial,limited,2));
assert.deepEqual(local.scope,['workflow.describe']);
error(runtime.invoke('settings.resolveSettings',[]),'NOT_SELECTED');
const restore=ok(await runtime.prepare(base,[],choice));
const restored=ok(runtime.inspect(restore,scope));
assert.equal(ok(runtime.activate(restore,restored,3)).effectiveSha256,identity.configSha256);
assert.equal(runtime.current?.settings?.titles?.mapTitle,original.application?.titles?.mapTitle);
assert.equal(original.revision,identity.revision);

const template='polygon-floor-center';
const pad=(id:string,value:number)=>patch(id,'display.rules',{targetId:template,path:'/modules/collision/collision/paddingPx',op:'set',value});
const floor=original.nodes.find(n=>n.path.kind==='STF')!;
const rules=floor.geometryProfiles.Polygon!.zoomPriority.rules;
const localPad=patch('local','configuration',{op:'set',targetId:floor.nodeId,
  path:'/geometryProfiles/Polygon/zoomPriority/rules/'+rules[0].id+'/logic/overrides/collision/collision/paddingPx',value:2});
const overlays=[pad('large',8),pad('small',6),localPad];
const preview=ok(await runtime.prepare(base,overlays,choice));
assert.equal(preview.conflicts.length,1);
const preferred=ok(await runtime.prepare(base,overlays.reverse(),choice,{modules:{'display.rules':'large'}}));
assert.equal(preferred.conflicts.length,0);
assert(ok(runtime.inspect(preferred,scope)).canActivate);
const values=(c:ConfigPackageV3)=>c.nodes.find(n=>n.nodeId===floor.nodeId)!.geometryProfiles.Polygon!.zoomPriority.rules
  .map(rule=>resolveLogicModules(c,'Polygon',rule).collision?.collision?.paddingPx);
assert.deepEqual(values(preferred.effective).slice(0,2),[2,8]);
assert.deepEqual(values(original).slice(0,2),[4,4]);
const whole=(id:string)=>patch(id,'navigation',{op:'replaceModule',targetId:'navigation',path:'',value:original.application!.navigation});
const speed=patch('speed','navigation',{op:'set',targetId:'navigation',path:'/common/walkSpeed',value:5});
assert(ok(await runtime.prepare(base,[whole('nav'),speed],choice)).conflicts.length);
assert.equal(ok(await runtime.prepare(base,[whole('nav'),{...speed,dependsOn:['nav']}],choice)).effective.application?.navigation?.common.walkSpeed,5);
const unknown=ok(await runtime.prepare(base,[patch('bad','settings',{op:'set',targetId:'map',path:'/unknown',value:true})],choice));
assert(!ok(runtime.inspect(unknown,scope)).canActivate);
const cutoff=ok(await runtime.prepare(base,[patch('cut','configuration',{op:'set',targetId:'class-rod',path:'/inheritDown/fields',value:false})],choice));
assert(!ok(runtime.inspect(cutoff,form)).canActivate);
for(const node of original.nodes)assert.deepEqual(fieldsAt(original,node.path),resolveEffectiveFields(original,node.path));
assert(validateConfigPackage(original).valid);
// Restoration, removal and ordering all use stable identities, never positions.
const undo=title('local-title','temporary');
undo.operations.push({op:'removeOverride',targetId:'map',path:'/titles/mapTitle'});
assert.equal(ok(await runtime.prepare(base,[undo],choice)).effectiveSha256,identity.configSha256);
assert.equal(ok(await runtime.prepare(base,[whole('a'),whole('b')],choice)).conflicts[0].reason,'replacement');
const [wa,wb]=original.workflows;
const move=(item:typeof wa,afterId:string)=>patch(item.id,'workflow',{op:'set',targetId:item.id,path:'',value:item,afterId});
assert.equal(ok(await runtime.prepare(base,[move(wa,wb.id),move(wb,wa.id)],choice)).conflicts[0].reason,'order');
const group=title('group','group');
group.operations[0].groupId='titles';
group.operations.push({op:'set',targetId:'map',path:'/titles/tabTitle',value:'group',groupId:'titles'});
const grouped=ok(await runtime.prepare(base,[group,left],choice,{groups:{titles:'left'}}));
assert.equal(grouped.effective.application?.titles?.tabTitle,original.application?.titles?.tabTitle);
assert.equal(grouped.effective.application?.titles?.mapTitle,'same');
const tab=(id:string,value:string)=>patch(id,'settings',{op:'set',targetId:'map',path:'/titles/tabTitle',value});
const tabC=tab('c','charlie');
{
  const edited=structuredClone(group);edited.operations[1]={...edited.operations[1],value:'changed'};
  const invalidated=ok(await runtime.prepare(base,[edited,left],choice,grouped.decisions));
  assert.equal(invalidated.conflicts[0].reason,'review-required');
  const dependent={...left,dependsOn:['c']};
  const picked=ok(await runtime.prepare(base,[dependent,title('b','other'),tabC],choice,{modules:{settings:'left'}}));
  assert.equal(picked.conflicts.length,0);
  const updated=ok(await runtime.prepare(base,[dependent,title('b','other'),tab('c','changed')],choice,picked.decisions));
  assert.equal(updated.conflicts[0].reason,'review-required');
}
const parent=patch('parent','settings',{op:'set',targetId:'map',path:'/titles',value:{mapTitle:'parent',tabTitle:'parent'}});
const pathMap='/application/titles/mapTitle',pathTab='/application/titles/tabTitle';
const tabCNew=tab('c','updated');
const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
// The three packages have six import orders. Expected results follow the two
// user choices and the indivisibility of "titles", not the conflict traversal.
{
  const titles=original.application!.titles!;
  const sample={projectId:original.projectId,application:{titles}} as ConfigPackageV3;
  const apply=(patches:Patch[],items:Record<string,string>,basis?:Record<string,unknown>)=>
    compose(sample,base.configSha256,patches,{items,basis},{});
  const packs=[group,left,tabC];
  for(const [i,j,k] of permutations){
    const order=[packs[i],packs[j],packs[k]];
    for(const map of ['left','group','$base'])for(const tab of ['c','group','$base']){
      const v=apply(order,{[pathMap]:map,[pathTab]:tab});
      const label=JSON.stringify({map,tab,i,j,k});
      if((map==='group')!==(tab==='group')){
        assert(v.conflicts.some(x=>x.reason==='incompatible-choices'),label);
        continue;
      }
      assert.deepEqual(v.conflicts,[],label);
      assert.deepEqual(v.effective.application!.titles,{
        ...titles,mapTitle:map==='$base'?titles.mapTitle:map==='left'?'same':'group',
        tabTitle:tab==='$base'?titles.tabTitle:tab==='c'?'charlie':'group',
      },label);
      assert.deepEqual(v.provenance[pathMap],map==='$base'?undefined:[map],label);
      assert.deepEqual(v.provenance[pathTab],tab==='$base'?undefined:[tab],label);
      assert.deepEqual(Object.keys(v.basis!).sort(),[pathMap,pathTab],label);
      const items={[pathMap]:map,[pathTab]:tab};
      assert.deepEqual(apply(packs,items,v.basis).conflicts,[],label);
      if(map!=='group'){
        const changed=apply([group,left,tabCNew],items,v.basis);
        assert.deepEqual(changed.conflicts.map(x=>[x.path,x.reason]),[[pathTab,'review-required']],label);
      }
    }
  }
  const parentChoice=apply([parent,left,tabC],{'/application/titles':'parent',[pathMap]:'$base'});
  assert(parentChoice.conflicts.some(x=>x.reason==='incompatible-choices'));
  const keep=apply([parent,left,tabC],{[pathMap]:'$base'});
  assert.deepEqual(keep.conflicts,[]);
  assert.deepEqual(keep.effective.application!.titles,{...titles,tabTitle:'charlie'});
  const absent='/application/titles/optional';
  const add=patch('extra','settings',{op:'set',targetId:'map',path:'/titles/optional',value:null});
  const retained=apply([add],{[absent]:'$base'});
  assert(!('optional' in retained.effective.application!.titles!));
  assert.equal(retained.provenance[absent],undefined);
  assert.deepEqual(apply([left,right],{[pathMap]:'left'}).provenance[pathMap],['left','right']);
  assert.equal(apply([remove],{[pathMap]:'$base'}).effective.application!.titles!.mapTitle,titles.mapTitle);
  assert.equal(apply([undo],{}).effective.application!.titles!.mapTitle,titles.mapTitle);
  assert(apply(packs,{}).conflicts.length>0);
  const byGroup=compose(sample,base.configSha256,packs,{groups:{titles:'$base'}},{});
  assert.deepEqual(byGroup.effective.application!.titles,titles);
  assert.deepEqual(Object.keys(byGroup.basis!).sort(),[pathMap,pathTab]);
  const samePackage={...parent,operations:[...parent.operations,...left.operations]};
  assert(apply([samePackage],{[pathMap]:'parent'}).conflicts.length>0);
  const items={[pathMap]:'left',[pathTab]:'c'};
  const initial=apply(packs,items);
  const disabled=apply([group,left],items,initial.basis);
  assert.deepEqual(disabled.conflicts,[]);
  assert.equal(disabled.effective.application!.titles!.tabTitle,titles.tabTitle);
  assert.deepEqual(apply(packs,items,disabled.basis).conflicts.map(x=>x.path),[pathTab]);
  const revoked=patch('c','settings',{op:'removeOverride',targetId:'map',path:'/titles/tabTitle'});
  const stale=apply([group,left,revoked],items,initial.basis);
  assert.deepEqual(stale.conflicts.map(x=>[x.path,x.reason]),[[pathTab,'review-required']]);
  const changedGroup=structuredClone(group);
  changedGroup.operations[1].value='changed';
  assert.deepEqual(apply([changedGroup,left,tabC],items,initial.basis).conflicts.map(x=>x.path),[pathMap,pathTab]);
  const independent=apply([tabC],{[pathTab]:'c'});
  assert.deepEqual(apply([revoked],{[pathTab]:'c'},independent.basis).conflicts.map(x=>x.reason),['review-required']);
  const changed=apply([tabCNew],{},{}); // An ordinary update without a saved choice remains automatic.
  assert.deepEqual(changed.conflicts,[]);
  assert.equal(changed.effective.application!.titles!.tabTitle,'updated');
  const preferred=compose(sample,base.configSha256,[left,tabC],{modules:{settings:'left'}},{});
  assert.deepEqual(preferred.conflicts,[]);
  assert.equal(preferred.effective.application!.titles!.tabTitle,'charlie');
}
// Losing an atomic group can leave a sole writer. Its explicit selection
// must still have portable evidence, even when the result happens to match.
{
  const source=createConfigurationRuntime(project,host);
  const patches=[group,left,tabC];
  const items={[pathMap]:'left',[pathTab]:'c'};
  const chosen=ok(await source.prepare(base,patches,choice,{items}));
  ok(source.activate(chosen,ok(source.inspect(chosen,scope)),0));
  const raw=source.exportLocalPlan();
  const stored=JSON.parse(raw);
  assert.deepEqual(Object.keys(stored.decisions.basis).sort(),[pathMap,pathTab]);
  const child=spawnSync(process.execPath,['--import','tsx',process.argv[1],'--reopen-plan',chosen.effectiveSha256,'update-c'],{input:raw,encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  delete stored.decisions.basis[pathTab];
  const missing=ok(await source.reopenLocalPlan(JSON.stringify(stored),choice));
  assert.deepEqual(missing.conflicts.map(x=>[x.path,x.reason]),[[pathTab,'review-required']]);
  const report=ok(source.inspect(missing,scope));
  assert(!report.canActivate);
  error(source.activate(missing,report,1),'REPORT_INVALID');
  assert.equal(source.exportLocalPlan(),raw);
  const next=ok(await source.prepare(base,[group,left,tabCNew],choice,{items}));
  assert.equal(next.effective.application!.titles!.tabTitle,'updated');
  ok(source.activate(next,ok(source.inspect(next,scope)),1));
  const rollback=ok(await source.reopenLocalPlan(raw,choice));
  assert.equal(rollback.effectiveSha256,chosen.effectiveSha256);
  ok(source.activate(rollback,ok(source.inspect(rollback,scope)),2));
  const keep=ok(await source.prepare(base,patches,choice,{items:{...items,[pathTab]:'$base'}}));
  ok(source.activate(keep,ok(source.inspect(keep,scope)),3));
  assert.equal(keep.effective.application!.titles!.tabTitle,original.application!.titles!.tabTitle);
  assert.equal(keep.provenance[pathTab],undefined);
  source.dispose();
}
for(const [a,b,c] of permutations){
  const permute=(x:Patch[])=>[x[a],x[b],x[c]];
  const mixed=ok(await runtime.prepare(base,permute([group,left,tabC]),choice,{items:{[pathMap]:'group',[pathTab]:'c'}}));
  assert(mixed.conflicts.length,'contradictory atomic group decisions must block');
  assert(!ok(runtime.inspect(mixed,scope)).canActivate);
  const branch=ok(await runtime.prepare(base,permute([parent,left,tabC]),choice,{modules:{settings:'left'}}));
  assert.equal(branch.conflicts.length,0);
  assert.equal(branch.effective.application!.titles!.tabTitle,'charlie');
  assert.deepEqual(branch.provenance[pathTab],['c']);
  assert.deepEqual(branch.provenance[pathMap],['left']);
}
// Local decisions can be replayed in another runtime, but never as an activation token.
{
  const source=createConfigurationRuntime(project,host);
  const other=createConfigurationRuntime(project,host);
  const pair=[left,title('b','other'),tab('d','original'),tabC];
  const plan=ok(await source.prepare(base,pair,choice,{items:{[pathMap]:'left',[pathTab]:'c'}}));
  ok(source.activate(plan,ok(source.inspect(plan,scope)),0));
  const raw=source.exportLocalPlan();
  const child=spawnSync(process.execPath,['--import','tsx',process.argv[1],'--reopen-plan',plan.effectiveSha256],{input:raw,encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  const again=ok(await other.reopenLocalPlan(raw,choice));
  assert.equal(again.effectiveSha256,plan.effectiveSha256);
  assert.equal(other.current,undefined);
  const changed=[title('left','new'),...pair.slice(1)];
  const review=ok(await other.reopenLocalPlan(raw,choice,{base,patches:changed}));
  assert.deepEqual(review.conflicts.map(x=>[x.path,x.reason]),[[pathMap,'review-required']]);
  assert.equal(review.effective.application!.titles!.tabTitle,'charlie');
  assert(!ok(other.inspect(review,scope)).canActivate);
  assert.equal(ok(await other.prepare(base,changed,choice,plan.decisions)).conflicts.length,1);
  const current=ok(await other.prepare(base,changed,choice,{items:{[pathMap]:'left',[pathTab]:'c'}}));
  assert.equal(current.effective.application!.titles!.mapTitle,'new');
  const upgraded=structuredClone(original);
  upgraded.revision++;
  const upgrade=()=>{const text=JSON.stringify(upgraded),configSha256=digest(text);
    return {base:{...base,text,configSha256,revision:upgraded.revision},patches:pair.map(p=>({...p,baseSha256:configSha256}))};};
  assert.equal(ok(await other.reopenLocalPlan(raw,choice,upgrade())).conflicts.length,0);
  upgraded.application!.titles!.tabTitle='remote';
  assert.deepEqual(ok(await other.reopenLocalPlan(raw,choice,upgrade())).conflicts.map(x=>x.path),[pathTab]);
  assert.equal(ok(await other.reopenLocalPlan(raw,choice,{base,patches:pair.slice(1)})).effective.application!.titles!.mapTitle,'other');
  assert.equal(ok(await other.reopenLocalPlan(raw,choice)).effectiveSha256,plan.effectiveSha256);
  error(await other.reopenLocalPlan(JSON.stringify({...JSON.parse(raw),environmentId:'other'}),choice),'LOCAL_PLAN_INVALID');
  source.dispose();other.dispose();
}
const pending=ok(await runtime.prepare(base,[],choice));
const receipt=ok(runtime.inspect(pending,scope));
runtime.invalidate();
error(runtime.activate(pending,receipt,4),'STALE_GENERATION');
runtime.dispose();
runtime.dispose();
let resource='r1';
const custom=createConfigurationRuntime(project,{clock,sha256,check:()=>[],resourceRef:()=>resource,
  externalWorkflows:host.externalWorkflows,registrations:[flow('X'),{
    manifest:{...flow('custom').manifest,key:'settings',supportedOperations:['resolveSettings','diff']},
    handlers:{resolveSettings:(arg:any)=>({...arg.value,titles:{mapTitle:'host',tabTitle:'host'}}),diff:(arg:any)=>arg.changes},
  }]});
const override=ok(await custom.prepare(base,[],{operations:selection,implementations:{settings:'custom'}}));
const accepted=ok(custom.inspect(override,scope,{resourceRef:resource}));
resource='r2';
error(custom.activate(override,accepted,0),'RESOURCE_CHANGED');
assert.equal(custom.generation,0);
const token=ok(custom.inspect(override,scope,{resourceRef:resource}));
const customBinding=ok(custom.activate(override,token,0));
assert.equal(ok(custom.resolveSettings(customBinding)).titles?.mapTitle,'host');
const delayed=custom.prepare(base);
custom.invalidate();
error(await delayed,'STALE_GENERATION');
const attempted=custom.prepare(base);
custom.dispose();
error(await attempted,'CONTEXT_DISPOSED');
console.log('PASS Core configuration B11–B15, real forms, 4/8/6/2 floor values, field parity, rollback');
