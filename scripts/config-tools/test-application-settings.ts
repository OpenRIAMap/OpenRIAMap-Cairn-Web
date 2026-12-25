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
