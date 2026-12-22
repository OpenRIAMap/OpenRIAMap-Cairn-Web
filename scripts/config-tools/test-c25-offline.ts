import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import {createOfflineSnapshot,verifyOfflineSnapshot} from '../../src/offline/snapshotStore';
import {modeFromUrl,mapModeUrl} from '../../src/offline/mode';
import {applicationWorldDataset,worldDatasetForSnapshot} from '../../src/components/Rules/data/worldRuleDatasetLoader';
import type {RuleDataSourceSnapshot} from '../../src/components/Rules/data/formalDataSourceRuntime';
import type {RuleWorldDataset} from '../../src/components/Rules/data/sourceTypes';
import {setRuntimeConfiguration} from '../../src/configRuntime/runtimeDataView';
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
// Visible classifications and application-world aliases can both change a display view.
const configuration=JSON.parse(new TextDecoder().decode(bytes));
setRuntimeConfiguration(configuration);
const path=configuration.nodes[0].path;
const rawFeatures=[
  {ID:'same', World:'remote-zth', Class:path.class, Kind:path.kind, SKind:path.skind, SKind2:path.skind2},
  {ID:'unconfigured', World:'remote-zth', Class:'UNCONFIGURED-FIXTURE'},
];
const projectedSource={...source, resourceGroupId:'fixture', remoteWorldId:'remote-zth'} as RuleDataSourceSnapshot;
const original={...dataset,features:rawFeatures,cacheProof:await worldCacheProof(rawFeatures,2)} as RuleWorldDataset;
const view=applicationWorldDataset(original, projectedSource, 'zth');
assert.equal(view.features.length,1);
assert.equal(view.features[0].World,'zth');
assert.equal(await verifyWorldCacheProof(view),false);
const forSnapshot=worldDatasetForSnapshot(view);
assert.deepEqual(forSnapshot.features,rawFeatures);
assert.equal(await verifyWorldCacheProof(forSnapshot),true);
await verifyOfflineSnapshot(await createOfflineSnapshot({...input,worlds:[forSnapshot],sources:{zth:projectedSource}}),input.buildId);
const changed=structuredClone(dataset);changed.features[0].Name='damaged';assert.equal(await verifyWorldCacheProof(changed as any),false);
await assert.rejects(createOfflineSnapshot({...input,scope:'full'}));
await assert.rejects(createOfflineSnapshot({...input,worlds:[dataset,dataset]}));
await assert.rejects(createOfflineSnapshot({...input,sources:{zth:{...source,transportId:'mirror'}}}));
assert.equal(modeFromUrl('https://example.test/?mode=offline#/eden/a%2Fb'),'offline');
assert.equal(modeFromUrl('https://example.test/#/?mode=offline'),'online');
const next=mapModeUrl('offline','https://example.test/?workspace=config-lab#/eden/a%2Fb');
assert.equal(next,'https://example.test/?workspace=config-lab&mode=offline#/eden/a%2Fb');
assert.equal(mapModeUrl('online',next),'https://example.test/?workspace=config-lab#/eden/a%2Fb');
// Exercise the actual SW shell admission code. IndexedDB snapshot identity is
// tested above; this small boundary supplies only its already-read scope.
const build='b'.repeat(64),root='https://map.test',rows=new Map<string,Response>();
const hash=(body:string)=>createHash('sha256').update(body).digest('hex');
const shellFiles=[['/index.html','<title>online</title>','text/html'],['/offline.html','<title>offline</title>','text/html'],['/assets/core.js','core()','text/javascript'],['/assets/editor.js','editor()','text/javascript']].map(([url,body,type])=>({url,body,type,sha256:hash(body),byteLength:Buffer.byteLength(body)}));
const manifest={schemaVersion:'cairnmap.offline-shell.v1',buildId:build,files:shellFiles.map(({body:_body,type:_type,...file})=>file),coreFiles:shellFiles.slice(0,3).map(file=>file.url)};
for(const file of shellFiles.slice(0,3))rows.set(file.url,new Response(file.body,{headers:{'content-type':file.type}}));
rows.set('/__cairn_shell_core__',Response.json(manifest));
const cache={match:async(path:string)=>rows.get(path)?.clone()};
const realm=vm.createContext({self:{location:{origin:root},addEventListener:()=>{}},caches:{keys:async()=>['cairn-shell-v1:'+build],open:async()=>cache},crypto:globalThis.crypto,Response,URL,setTimeout,clearTimeout,console});
vm.runInContext(fs.readFileSync('public/cairn-sw.js','utf8'),realm);
vm.runInContext('snapshotContext=async()=>globalThis.auditSnapshot',realm);
const documentResponse=()=>vm.runInContext('offlineDocument(new URL("https://map.test/?mode=offline"))',realm) as Promise<Response>;
assert.equal((await documentResponse()).status,200); // ordinary cached-world bootstrap
realm.auditSnapshot={buildId:build,scope:'world-recovery'};assert.equal((await documentResponse()).status,200);
assert.equal(await vm.runInContext('cachedFile("/assets/editor.js")',realm),undefined);
realm.auditSnapshot={buildId:build,scope:'full'};assert.equal((await documentResponse()).status,503);
rows.set('/__cairn_shell_complete__',Response.json(manifest));assert.equal((await documentResponse()).status,503); // incomplete full marker cannot downgrade
const optional=shellFiles.at(-1)!;rows.set(optional.url,new Response(optional.body,{headers:{'content-type':optional.type}}));assert.equal((await documentResponse()).status,200);
rows.set('/assets/core.js',new Response('corrupt',{headers:{'content-type':'text/javascript'}}));assert.equal((await documentResponse()).status,503);
console.log('c25 offline: pass (mode, source/build/config/world integrity, full versus world recovery scope, actual SW core/full admission and corruption)');
