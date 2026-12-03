import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {createOfflineSnapshot,verifyOfflineSnapshot} from '../../src/offline/snapshotStore';
import {modeFromUrl,mapModeUrl} from '../../src/offline/mode';
import {worldCacheProof,verifyWorldCacheProof} from '../../src/components/Rules/data/worldCacheIntegrity';

const bytes=new Uint8Array(fs.readFileSync('public/configuration/releases/a5e596f1d02169f0aeb4e8f74be4b9eb39de4f38924f1063434284b8457939c1/config.json'));
const source={sourceId:'cos',transportId:'direct',readerSchemaVersion:'formal-release-v2',worldId:'zth'};
const features=[{ID:'one',World:'zth',Name:'完整内容'}],dataset={worldId:'zth',releaseId:'release-one',...source,features,cacheProof:await worldCacheProof(features,1)};
const config={identity:{configSha256:createHash('sha256').update(bytes).digest('hex')},bytes};
const input={scope:'world-recovery',buildId:'a'.repeat(64),configuration:config,worlds:[dataset],sources:{zth:source},symbols:[],enabledWorlds:['zth']} as any;
const snapshot=await createOfflineSnapshot(input);await verifyOfflineSnapshot(snapshot,input.buildId);
assert(await verifyWorldCacheProof(dataset as any));
for(const corrupt of [
  (x:any)=>{x.worlds[0].dataset.features[0].Name='changed';},
  (x:any)=>{x.worlds[0].source.sourceId='other';},
  (x:any)=>{x.configuration.bytes[0]^=1;},
  (x:any)=>{x.enabledWorlds.push('eden');},
  (x:any)=>{x.buildId='other';},
]){const value=structuredClone(snapshot);corrupt(value);await assert.rejects(verifyOfflineSnapshot(value,input.buildId));}
const changed=structuredClone(dataset);changed.features[0].Name='damaged';assert.equal(await verifyWorldCacheProof(changed as any),false);
await assert.rejects(createOfflineSnapshot({...input,scope:'full'}));
await assert.rejects(createOfflineSnapshot({...input,worlds:[dataset,dataset]}));
await assert.rejects(createOfflineSnapshot({...input,sources:{zth:{...source,transportId:'mirror'}}}));
assert.equal(modeFromUrl('https://example.test/?mode=offline#/eden/a%2Fb'),'offline');
assert.equal(modeFromUrl('https://example.test/#/?mode=offline'),'online');
const next=mapModeUrl('offline','https://example.test/?workspace=config-lab#/eden/a%2Fb');
assert.equal(next,'https://example.test/?workspace=config-lab&mode=offline#/eden/a%2Fb');
assert.equal(mapModeUrl('online',next),'https://example.test/?workspace=config-lab#/eden/a%2Fb');
console.log('c25 offline: pass (mode, source/build/config/world integrity, full versus world recovery scope)');
