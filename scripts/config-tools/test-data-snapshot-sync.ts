import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {browseTargetPath,verifyPublished,type TargetEntry} from '../../src/components/Rules/data/browseTarget';
import type {FormalReleaseSet} from '../../src/components/Rules/data/formalReleaseReader';
import {canUseDataSync,dataSyncCommand,syncRecovery} from '../../src/components/Settings/dataSnapshotSync';
import {getApplicationDefinition,applyApplicationSettings} from '../../src/core/project/applicationRuntime';
import {migrateApplicationResources} from '../../src/core/project/applicationResources';
const session={status:'authenticated' as const,principalId:'Maintainer',roles:['maintainer']};
for(const role of ['reviewer','maintainer','admin'])assert.equal(canUseDataSync({...session,roles:[role]},'zth'),role==='maintainer');
for(const status of ['anonymous','expired','unavailable'] as const)assert(!canUseDataSync({...session,status},'zth'));
assert(!canUseDataSync({...session,roles:['contributor']},'zth'));
const application=migrateApplicationResources(getApplicationDefinition());
if(application.sources.kind!=='world-groups')throw Error('fixture groups required');
application.sources.groups.push({...structuredClone(application.sources.groups[0]),id:'unbound',label:{zh:'未绑定测试组',en:''}});
const unbound=application.sources.groups.at(-1)!;unbound.sources.storageKey+=':unbound';unbound.sources.linkModes.storageKey+=':unbound';unbound.sources.linkModes.legacyStorageKeys=[];
application.sources.bindings.zth='unbound';applyApplicationSettings(application);
assert(!canUseDataSync(session,'zth'));
let fetched=false;globalThis.fetch=async()=>{fetched=true;return new Response('{}');};
await assert.rejects(dataSyncCommand('zth',{action:'inspect'}),/尚未绑定审核服务/);assert.equal(fetched,false);
console.log('Data snapshot sync permission, source binding and no accidental remote requests: PASS');

assert.equal(syncRecovery({state:'retry-wait',errorCategory:'transient'}),'retry');
assert.equal(syncRecovery({state:'retry-wait',errorCategory:'continuation'}),'continuation');
assert.equal(syncRecovery({state:'reconciling',errorCategory:'ref-uncertain',recovery:'retry'}),'checking');
assert.equal(syncRecovery({state:'reconciling',errorCategory:'ref-uncertain',recovery:'attention'}),'attention');
assert.equal(syncRecovery({state:'failed',errorCategory:'permanent'}),'attention');
assert.equal(syncRecovery({state:'completed',errorCategory:null,recovery:'attention'}),undefined);
const h='a'.repeat(64),target={project:'ria',group:'test',world:'zth',release:'review-prev',version:70,binding:54,content:h,config:h,gallery:h,contract:27,revision:187,count:1,generator:'ria-browse/1.1'};
const binding={worldId:'zth',dataReleaseId:'review-prev',worldVersion:70,bindingRevision:54,contentSha256:h};
const set={schemaVersion:'openriamap.current-release-set.v3',releaseId:'review-current',worlds:['zth'],worldBindings:[binding]} as FormalReleaseSet;
const entry:TargetEntry={format:'browse-current/2',target,manifest:{sha256:h,bytes:3}};
const counts={map:1,rail:0,road:0,search:1,teleport:0,links:0};
const row={target,state:'verified',counts,output:entry};
const report={operation:set.releaseId,format:'browse-job/1',state:'verified',sequence:5,worlds:[row]};
const inner=JSON.stringify(['ria','test','zth','review-prev',70,54,h,h,h,27,187,1,'ria-browse/1.1']);
const hash=createHash('sha256').update(JSON.stringify(['browse-target/2','browse/1',inner])).digest('hex');
const key='browse/v2/targets/'+hash+'.json';
assert.equal(await browseTargetPath(target),key);
for(const diff of [{contract:28},{revision:188},{config:'b'.repeat(64)},{group:'different'},{gallery:'b'.repeat(64)},{binding:55}]){
 assert.notEqual(await browseTargetPath({...target,...diff}),key);
}
await verifyPublished(report,set,async path=>{assert.equal(path,key);return entry});
for(const diff of [{sequence:0},{operation:'review-foreign'},{worlds:[]},{worlds:[row,row]},
 {worlds:[{...row,counts:{...counts,map:0}}]},{worlds:[{...row,counts:{map:1}}]},
 {worlds:[{...row,target:{...target,binding:55}}]}]){
 await assert.rejects(verifyPublished({...report,...diff},set,async()=>entry));
}
await assert.rejects(verifyPublished(report,set,async()=>({...entry,manifest:{...entry.manifest,bytes:4}})));
console.log('Recovery states and exact Browse target binding PASS');
