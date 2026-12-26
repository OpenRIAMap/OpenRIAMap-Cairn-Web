import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultApplicationSettings} from '../../src/core/project/applicationDefaults';
import {validateApplication} from '../../src/core/project/applicationValidation';
import {applyApplicationSettings,enabledApplicationWorldId,applicationWorldCodeMap,applicationWorldPrefixMap,getApplicationGeneration,getApplicationSettings,registerApplicationGuard,checkApplicationTransition,reviewEndpoint} from '../../src/core/project/applicationRuntime';
import {getOpenRIAMapWorldsConfig,getOpenRIAMapRuleButtonsConfig,getOpenRIAMapFormalDataSourceRuntimeConfig} from '../../src/core/project/openriamapRiaEnvironment';
import {transitionApplicationButtons} from '../../src/core/project/applicationButtons';
import {mergeApplicationSection,applicationIdentityImpact} from '../../src/core/project/applicationCommit';
import {toZoomLevel,toLeafletZoom} from '../../src/lib/mapZoom';
import {openriamapGithubReviewAuth} from '../../src/components/Review/openriamapReviewAuth';
import {createRiaReviewWorkflowTransport} from '../../src/components/Review/riaReviewWorkflowAdapter';
import {getRuleDataSourceSelectionController,getRuleDataSourceSnapshot,retiredSourceNotice} from '../../src/components/Rules/data/formalDataSourceRuntime';
import {readRuleWorldCache,writeRuleWorldCache} from '../../src/components/Rules/data/worldRuleCache';
import {migrateConfigToR10} from '../../src/configStudio/r10Migration';
import {buildConfigPackageArchive,readConfigPackage} from '../../src/configStudio/package';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import * as core from '../../src/core/foundation';
import {createApplicationRuntime} from '../../src/core/project/applicationInstance';
import {blockCentre, blockIndex} from '../../src/hosts/ria/blockCoordinates';
import {riaHost} from '../../src/hosts/ria/host';
import {evaluateV3WorkflowOutputs} from '../../src/configStudio/workflowKernel';

// S01 B01–B03. Use the actual RIA assembly, not a simulated ID generator.
{
  const path = 'public/configuration/releases/ac0dac7c11fed08005f6ccea1725f4d6cf8a521404d5e1d55c996d145f2c0133/config.json';
  const a:core.ConfigPackageV3 = JSON.parse(fs.readFileSync(path,'utf8'));
  const b = structuredClone(a);
  b.projectId = 'secondary';
  b.application!.worlds.find(w => w.id === 'zth')!.prefix = 'Q';
  const pageGeneration = getApplicationGeneration();
  const one = createApplicationRuntime({...riaHost,projectId:a.projectId,clock:{now:()=>new Date(2026,9,7).getTime()}},a.application);
  let day = 8;
  const two = createApplicationRuntime({...riaHost,environmentId:'preview',projectId:b.projectId,
    clock:{now:()=>new Date(2026,9,day).getTime()}},b.application);
  let aEvents = 0, bEvents = 0, cancelled = 0, released = 0;
  one.subscribeApplication(() => aEvents++);
  two.subscribeApplication(() => bEvents++);
  two.registerApplicationGuard(async () => false);
  function run(config:core.ConfigPackageV3, context?:core.ContextHandle) {
    const workflow = config.workflows.find(w => w.id === 'v3-landmark-standard')!;
    const output = workflow.outputs[0].id;
    const slots = {actor:'demo',H:'DEMO',B:'demo',SOURCE_ELEVATION:0};
    return evaluateV3WorkflowOutputs(workflow,slots,{config,context,world:'zth',
      coordinates:{[output]:[{x:-2.5,y:64,z:4.5}]},
      classifications:{[output]:{class:'TPT',kind:'WRP',skind:'ZTH',skind2:'LAKz'}}})[0].record;
  }
  const sample = (c:core.ConfigPackageV3, app:typeof one) => {
    const record = run(c,app.getContext());
    return [record.ID,record.CreateTime];
  };
  const snapshot = [sample(a,one),sample(b,two),sample(a,one)];
  assert.deepEqual(snapshot,[['ZWRPZTHLAKz_DEMO','20261007'],['QWRPZTHLAKz_DEMO','20261008'],['ZWRPZTHLAKz_DEMO','20261007']]);
  assert.equal(run(b).ID,snapshot[1][0]);
  assert.throws(()=>run(b,one.getContext()),/CONTEXT_MISMATCH/);
  const old = two.getContext();
  assert.notEqual(one.getContext().instanceId,old.instanceId);
  const late = old.begin(()=>cancelled++);
  day++;
  b.application!.preferences.language = 'en';
  b.application!.worlds[0].label.en = 'Other';
  const next = b.application!;
  await assert.rejects(two.checkApplicationTransition(next));
  await one.checkApplicationTransition(next);
  assert.equal(old.disposed,false);
  two.applyApplicationSettings(next);
  two.applyApplicationSettings(structuredClone(next));
  assert.equal(old.disposed,true);
  assert.equal(two.getContext().generation,1);
  assert.equal(two.getContext().instanceId,old.instanceId);
  assert.equal(two.getContext().locale,'en');
  assert.deepEqual(sample(b,two),[snapshot[1][0],'20261009']);
  assert.deepEqual(sample(a,one),snapshot[0]);
  assert.equal(late.finish(()=>aEvents++),false);
  const invalid = structuredClone(next);
  invalid.worlds[1].prefix = invalid.worlds[0].prefix;
  assert.throws(()=>two.applyApplicationSettings(invalid));
  assert.equal(two.getContext().generation,1);
  assert.equal(two.applicationWorld('zth').prefix,'Q');
  const closing = two.getContext();
  closing.onDispose(()=>released++);
  const task = closing.begin(()=>cancelled++);
  const completed = closing.begin(()=>assert.fail('completed task cancelled'));
  assert.equal(completed.finish(()=>{}),true);
  assert.equal(completed.finish(()=>assert.fail('duplicate')),false);
  const before = two.resources();
  two.dispose();
  two.dispose();
  assert.equal(task.finish(()=>bEvents++),false);
  assert.equal(closing.resolveWorld({by:'default'},'read').diagnostics[0].code,'CONTEXT_DISPOSED');
  assert.throws(()=>two.getContext(),/CONTEXT_DISPOSED/);
  assert.deepEqual(two.resources(),{subscriptions:0,requests:0,listeners:0,guards:0});
  assert.deepEqual([aEvents,bEvents,cancelled,released],[0,1,2,1]);
  assert.equal(getApplicationGeneration(),pageGeneration);
  assert.deepEqual(sample(a,one),snapshot[0]);
  console.log('Project isolation',JSON.stringify({snapshot,before,after:two.resources(),aEvents,bEvents,cancelled,released}));
  one.dispose();
}

// B04–B10. The public resolver performs exact, typed selection. No implicit fallback.
{
  const project = {projectId:'p',environmentId:'isolated',hostApiVersion:core.CONTEXT_API_VERSION,locale:'zh',selection:['context.resolveWorld','other']};
  const world = {id:'zth',prefix:'Z',numericCode:0,label:{zh:'零'},enabled:true,default:true};
  const bindings = {clock:{now:()=>0},worlds:[world,{...world,id:'two',prefix:'T',numericCode:1,enabled:false,default:false}],
    dimensions:{'p:main':'zth'},supportedOperations:['context.resolveWorld']};
  assert.equal(core.createContext({...project,hostApiVersion:'2'},bindings).status,'unavailable');
  const opened = core.createContext(project,bindings);
  assert.equal(opened.status,'ok');
  const ctx = opened.value;
  const report = ctx.describeCapabilities();
  assert.deepEqual(report.allowedOperations,['context.resolveWorld']);
  assert.equal(ctx.resolveWorld(undefined,'read').status,'missing');
  assert.equal(ctx.resolveWorld({by:'dimension',value:'missing'},'read').diagnostics[0].code,'WORLD_UNKNOWN');
  assert.equal(ctx.resolveWorld({by:'label',value:'零',locale:'zh'},'read').diagnostics[0].code,'WORLD_AMBIGUOUS');
  assert.equal(ctx.resolveWorld({by:'id',value:'ZTH'},'read').status,'unavailable');
  assert.equal(ctx.resolveWorld({by:'id',value:'two'},'capture').diagnostics[0].code,'WORLD_DISABLED');
  assert.equal(ctx.resolveWorld({by:'id',value:'two'},'history').status,'ok');
  world.prefix = 'Q';
  for (const selector of [{by:'dimension',value:'p:main'},{by:'prefix',value:'Z'},{by:'numericCode',value:0},{by:'default'}] as const) {
    const r = ctx.resolveWorld(selector,'read');
    assert.equal(r.status,'ok');
    assert.deepEqual(r.value,{projectId:'p',worldId:'zth',prefix:'Z',numericCode:0});
  }
  let cleaned = false;
  ctx.onDispose(()=>{throw Error('test release');});
  ctx.begin(()=>{cleaned=true;});
  assert.throws(()=>ctx.dispose(),/CONTEXT_RELEASE_FAILED/);
  ctx.dispose();
  assert.equal(cleaned,true);
  const point = blockCentre(-3,4);
  assert.equal(point.x,-2.5);
  assert.equal(blockIndex(-0.01),-1);
  assert.deepEqual(core.worldPoint(['x','z'],[point.x,point.z]),point);
  assert.equal(core.requireHeight(point).status,'missing');
  for (const y of [0,-64]) assert.deepEqual(core.requireHeight(core.worldPoint(['x','y','z'],[1,y,3])),{status:'ok',value:y});
  assert.throws(()=>core.worldPoint(['z','x'],[1,2]));
  assert.throws(()=>core.worldPoint(['x','z'],[Infinity,2]));
  assert.throws(()=>core.fieldState(null));
  const states = [undefined,'',null,false,0,[]].map(v=>core.fieldState(v,true));
  assert.deepEqual(JSON.parse(JSON.stringify(states)),states);
  assert.equal(new Set(states.map(v=>JSON.stringify(v))).size,6);
  assert.equal(core.safeInteger(Number.MAX_SAFE_INTEGER),Number.MAX_SAFE_INTEGER);
  for (const n of [-0,Number.MAX_SAFE_INTEGER+1,Infinity]) assert.throws(()=>core.safeInteger(n));
  assert.throws(()=>core.utcInstant('2026-12-25T12:00:00.000'));
  assert.throws(()=>core.utcInstant('2026-02-29T12:00:00.000Z'));
  assert.equal(core.utcInstant('2026-12-25T12:00:00.000Z'),'2026-12-25T12:00:00.000Z');
  assert.ok(core.compareStableId('\uE000','\u{10000}')<0);
  assert.throws(()=>core.compareStableId('\uD800','x'));
  assert.equal(core.pointer('a/b','~0',0),'/a~1b/~00/0');
  assert.deepEqual(core.rawFieldValue({rows:[{i:0},{i:false}]},'rows[*].i'),[0,false]);
  assert.throws(()=>core.parseFieldPath('a.__proto__'));
  assert.deepEqual(core.effectiveOptionTable({},{}),{valueType:'string',rows:[]});
}

const storage=new Map<string,string>();Object.assign(globalThis,{localStorage:{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>storage.set(key,value),removeItem:(key:string)=>storage.delete(key),key:(index:number)=>[...storage.keys()][index],get length(){return storage.size;}}});
const defaults=defaultApplicationSettings();assert.deepEqual(validateApplication(defaults),[]);assert.equal(defaults.modules.players.mode,'proxy');assert(!defaults.sources.items.some(item=>item.id==='legacy-github'));
const application=structuredClone(defaults);application.worlds[0].label.zh='测试世界';application.preferences.map.leafletOffset=-2;application.worlds.forEach(world=>world.tiles.minNativeZoom=-2);application.buttons.items[0].names.zh='测试按钮';
const epoch=getApplicationGeneration();applyApplicationSettings(application);assert.equal(getApplicationGeneration(),epoch+1);applyApplicationSettings(application);assert.equal(getApplicationGeneration(),epoch+1);assert.equal(getOpenRIAMapWorldsConfig().items[0].label,'测试世界');assert.equal(getOpenRIAMapRuleButtonsConfig().items[0].label,'测试按钮');for(let zoom=0;zoom<=8;zoom++)assert.equal(toZoomLevel(toLeafletZoom(zoom)),zoom);
const module=mergeApplicationSection(application,'preferences',{...application.preferences,language:'en'},JSON.stringify(application.preferences));assert.deepEqual(module.worlds,application.worlds);assert.throws(()=>mergeApplicationSection(module,'preferences',application.preferences,JSON.stringify(application.preferences)),/变化/);
const unguard=registerApplicationGuard(async()=>false);await assert.rejects(checkApplicationTransition(module),/取消/);assert.equal(getApplicationGeneration(),epoch+1);unguard();
const ids=application.buttons.items.map(item=>item.id),model=structuredClone(application.buttons);model.maxActive=2;model.items[0].behavior={exclusiveWith:[ids[1]],enableWhenEnabled:[ids[2]]};assert.deepEqual(transitionApplicationButtons([ids[1]],ids[0],model),[ids[0],ids[2]]);
const bad=structuredClone(application);bad.worlds[1].numericCode=bad.worlds[0].numericCode;bad.buttons.items[0].behavior={enableWhenEnabled:[ids[1]]};bad.buttons.items[1].behavior={enableWhenEnabled:[ids[0]]};assert(validateApplication(bad).some(issue=>issue.message.includes('循环')));assert(validateApplication(bad).some(issue=>issue.message.includes('编号')));assert.throws(()=>applyApplicationSettings(bad));
const renamed=structuredClone(application);renamed.worlds[0].prefix='X';assert(applicationIdentityImpact(application,renamed).some(message=>message.includes('已有 record')));
const disabled=structuredClone(application);disabled.review.enabled=false;disabled.review.auth={start:'',session:'',logout:''};disabled.review.control='';disabled.review.workflow='';disabled.review.publicReleases='';assert.deepEqual(validateApplication(disabled),[]);applyApplicationSettings(disabled);
let requests=0;globalThis.fetch=async()=>{requests++;throw Error('unexpected request');};assert.equal((await openriamapGithubReviewAuth.getSession()).status,'unavailable');await assert.rejects(openriamapGithubReviewAuth.beginLogin());await assert.rejects(openriamapGithubReviewAuth.logout());await assert.rejects(createRiaReviewWorkflowTransport().getStatus('test',{} as never));assert.throws(()=>reviewEndpoint('publicReleases'));assert.equal(requests,0,'disabled/empty endpoints never fall through to same-origin fetch');
storage.set(disabled.sources.storageKey,JSON.stringify({sourceId:'legacy-github'}));applyApplicationSettings({...disabled,preferences:{...disabled.preferences,language:'en'}});assert.equal(getRuleDataSourceSelectionController().getState().sourceId,'formal-cos');assert(retiredSourceNotice());assert(!getRuleDataSourceSelectionController().getSources().some(item=>item.id==='legacy-github'));
const scope={sourceId:'legacy-github',transportId:'direct:old',worldId:'zth',releaseId:'1',readerSchemaVersion:'openriamap.legacy-merge-reader.v1'};writeRuleWorldCache(scope,{...scope,mergeVersion:'1',loadedAt:Date.now(),features:[{ID:'legacy'}]});assert.equal(readRuleWorldCache(scope),null);assert.equal(readRuleWorldCache('zth'),null);
const perWorld=structuredClone(defaults);perWorld.worlds[0].dataSourceId='formal-github';applyApplicationSettings(perWorld);assert.equal(getRuleDataSourceSnapshot('zth').sourceId,'formal-github');assert.equal(getRuleDataSourceSnapshot('eden').sourceId,'formal-cos');assert(getOpenRIAMapFormalDataSourceRuntimeConfig().bindings.every(binding=>binding.readerKind==='formal-release-v2'));
const worlds=structuredClone(defaults);worlds.worlds.push({...structuredClone(worlds.worlds[0]),id:'custom',numericCode:22,prefix:'X',default:false});worlds.worlds[0].enabled=false;worlds.worlds[1].default=true;applyApplicationSettings(worlds);assert.equal(enabledApplicationWorldId('zth'),worlds.worlds[1].id);assert.equal(applicationWorldCodeMap().custom,22);assert.equal(applicationWorldCodeMap().X,22);assert.equal(applicationWorldPrefixMap()[22],'X');
applyApplicationSettings(defaults);const config=migrateConfigToR10(JSON.parse(fs.readFileSync('src/configStudio/defaults/r9-r5.config.json','utf8'))).config,blob=await buildConfigPackageArchive(config,validateConfigPackage(config));assert.deepEqual((await readConfigPackage(blob)).application,config.application);

{
  const originalFetch=globalThis.fetch;
  const calls:string[]=[];
  const auth=openriamapGithubReviewAuth;
  const reply=()=>Response.json({status:'authenticated',principalId:'fixture',authorization:'granted',roles:['maintainer']});
  try {
    globalThis.fetch=async input=>{
      const path=String(input);
      calls.push(path);
      return path.includes('includeRoles=0')?Response.json({status:'authenticated',authorization:'not-checked',roles:[]}):reply();
    };
    const [a,b,fast]=await Promise.all([auth.getSession(),auth.getSession({includeRoles:true}),auth.getSession({includeRoles:false})]);
    assert.equal(a.authorization,'granted');
    assert.deepEqual(a,b);
    assert.equal(fast.authorization,'not-checked');
    assert.equal(calls.length,2);
    await auth.getSession();
    assert.equal(calls.length,3,'settled identities must never be reused');
    let release!:(response:Response)=>void;
    globalThis.fetch=async (_url,options)=>options?.method==='POST'?Response.json({}):new Promise<Response>(resolve=>{release=resolve;});
    const stale=auth.getSession();
    await auth.logout();
    release(reply());
    assert.equal((await stale).status,'anonymous');
    globalThis.fetch=async()=>Response.json({status:'authenticated',authorization:'failed',roles:['maintainer']});
    assert.deepEqual((await auth.getSession()).roles,[]);
  } finally { globalThis.fetch=originalFetch; }
}
console.log('application-settings: six typed modules, actual adapters/Zoom/world source routing, shared button policy, isolated save/conflicts/impact, rejected active draft, retired source/cache blocking, disabled auth/workflow/public endpoints produce zero requests, full application ZIP roundtrip passed');
