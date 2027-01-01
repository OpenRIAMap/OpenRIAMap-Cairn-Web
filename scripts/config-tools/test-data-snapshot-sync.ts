import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {packGraph,type Ref} from '../../src/hosts/ria/browseWire';
import {browseTargetPath,verifyPublished,type TargetEntry} from '../../src/components/Rules/data/browseTarget';
import type {FormalReleaseSet} from '../../src/components/Rules/data/formalReleaseReader';
import {admittedSequence,admissionState,type SyncAdmission,type DataSyncJob,canUseDataSync,dataSyncCommand,syncRecovery} from '../../src/components/Settings/dataSnapshotSync';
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
const counts={map:1,rail:0,road:0,search:1,teleport:0,links:1};
// Real six-component round trip, with hashes taken over the exact UTF-8 JSON.
const objects=new Map<string,Buffer>();
function save(value:unknown):Ref{
 const body=Buffer.from(JSON.stringify(value)),sha256=createHash('sha256').update(body).digest('hex');
 objects.set(sha256,body);
 return {sha256,bytes:body.length};
}
const part=async(ref:Ref)=>{
 const body=objects.get(ref.sha256);
 assert.ok(body&&body.length===ref.bytes&&createHash('sha256').update(body).digest('hex')===ref.sha256);
 return JSON.parse(body.toString());
};
const rail={graph:{edgesFrom:new Map()},buildingPlatforms:new Map()};
const pieces={
 map:[save({format:'features/1',columns:['ID','World'],cell:'0,0',entries:[[0,[[0,'one'],[1,'zth']],
     {rules:Array(9).fill(null),bounds:[1,2,3,4],order:0,cells:['0,0']}]]})],
 search:[save({format:'search/1',count:1,entries:[{order:0,id:'one',hay:'1',priority:0}]})],
 rail:[save(packGraph({normal:rail,manual:rail}))],
 road:[save(packGraph({nodes:new Map(),edgesFrom:new Map(),segIndex:[]}))],
 teleport:[save(packGraph({graph:{internalNodes:[],neighborIdx:[],teleportEdges:[]},points:[]}))],
 links:[save({format:'links/1',ids:['one'],stations:[],road:[],teleport:[],searchCount:1,cellSize:512})],
};
entry.manifest=save({format:'browse/1',target,parts:pieces});
const row={target,state:'verified',counts,output:entry};
const report={operation:set.releaseId,format:'browse-job/1',state:'verified',sequence:5,worlds:[row]};
const inner=JSON.stringify(['ria','test','zth','review-prev',70,54,h,h,h,27,187,1,'ria-browse/1.1']);
const hash=createHash('sha256').update(JSON.stringify(['browse-target/2','browse/1',inner])).digest('hex');
const key='browse/v2/targets/'+hash+'.json';
assert.equal(await browseTargetPath(target),key);
for(const diff of [{contract:28},{revision:188},{config:'b'.repeat(64)},{group:'different'},{gallery:'b'.repeat(64)},{binding:55}]){
 assert.notEqual(await browseTargetPath({...target,...diff}),key);
}
await verifyPublished(report,set,async path=>{assert.equal(path,key);return entry},part);
for(const [piece] of Object.values(pieces)){
 const old=objects.get(piece.sha256)!;
 objects.delete(piece.sha256);
 await assert.rejects(verifyPublished(report,set,async()=>entry,part));
 objects.set(piece.sha256,Buffer.from(old).reverse());
 await assert.rejects(verifyPublished(report,set,async()=>entry,part));
 objects.set(piece.sha256,old);
}
let fetchedPointer=0;
await assert.rejects(verifyPublished(report,set,async()=>++fetchedPointer===1?entry:{...entry,manifest:pieces.map[0]},part));
await assert.rejects(verifyPublished({...report,worlds:[{...row,counts:{...counts,links:2}}]},set,async()=>entry,part));
for(const diff of [{sequence:0},{operation:'review-foreign'},{worlds:[]},{worlds:[row,row]},
 {worlds:[{...row,counts:{...counts,map:0}}]},{worlds:[{...row,counts:{map:1}}]},
 {worlds:[{...row,target:{...target,binding:55}}]}]){
 await assert.rejects(verifyPublished({...report,...diff},set,async()=>entry,part));
}
await assert.rejects(verifyPublished(report,set,async()=>({...entry,manifest:{...entry.manifest,bytes:4}}),part));
console.log('Recovery states and exact Browse target binding PASS');

const jobId='data-sync-'+'a'.repeat(32),sequence=8;
const accepted={job:{sequence,jobId}};
for(const bad of [null,{}, {job:{}},{job:{sequence:0,jobId}},{job:{jobId:'invalid',sequence}},{job:{jobId,sequence:'8'}}]){
 assert.throws(()=>admittedSequence(bad));
}
assert.equal(admittedSequence(accepted),8);
const acceptedRow:SyncAdmission={requestId:'manual-1',action:'enqueue',state:'confirmed',jobId,sequence,order:1,acceptedAt:1};
const status={current:null,waiting:[],recent:[]};
assert.equal(admissionState({...acceptedRow,sequence:undefined},status),'pending');
assert.equal(admissionState({...acceptedRow,state:'pending'},status),'pending');
assert.equal(admissionState({...acceptedRow,state:'rejected'},status),'rejected');
assert.equal(admissionState(acceptedRow,status),'queued');
for(const state of ['completed','completed-no-change','failed']){
 const recent=[{jobId,sequence,state} as DataSyncJob];
 assert.equal(admissionState(acceptedRow,{...status,recent}),state==='failed'?'failed':'complete');
 assert.equal(admissionState({...acceptedRow,sequence:42},{...status,recent}),'queued');
}
console.log('X03 admission status, ambiguous replies and task identity PASS');

import {SyncObservation} from '../../src/components/Settings/syncObservation';
import type {DataSyncStatus as MirrorView} from '../../src/components/Settings/dataSnapshotSync';
{
  const observed=new SyncObservation();
  const queue=(id:number,revision:number)=>({schemaVersion:'openriamap.data-snapshot-sync-status.v1',
    scope:{projectId:'test',owner:'local',repository:'data',branch:'main',authorityGroupId:'group'},
    stateVersion:revision,current:{jobId:'job-'+id},waiting:[],recent:[]}) as unknown as MirrorView;
  for(const id of [34,35]){
    const number=observed.begin();
    const old=queue(id,id);
    observed.success(number,old,11);
    const problem=Object.assign(new Error('UND_ERR_CONNECT_TIMEOUT'),{
      diagnostic:{id:'fixture-'+id,providerStage:id===35?'github-team':undefined},status:id===34?502:500});
    const view=observed.failure(observed.begin(),problem,12)!;
    assert.equal(view.snapshot,old);assert.equal(view.received,11);assert.equal(view.issue?.diagnosticId,'fixture-'+id);
    const later=observed.begin();
    assert.equal(observed.failure(number,problem),undefined);
    assert.equal(observed.success(number,old),undefined);
    assert.equal(observed.success(later,queue(id,id-1)),undefined);
    assert.throws(()=>observed.success(later,{...old,scope:{...old.scope,branch:'other'}}),/scope-changed/);
    assert.equal(observed.success(observed.begin(),queue(id+1,id))?.issue?.task,'job-'+id);
    const success=observed.success(observed.begin(),queue(id,id+1),13)!;
    assert(!success.issue);assert.equal(success.received,13);
    assert.equal(success.history[0].at,12);assert.equal(success.history[0].diagnosticId,'fixture-'+id);
    observed.failure(observed.begin(),problem);
    assert.equal(observed.success(later,old),undefined);
  }
  assert.equal(observed.failure(observed.begin(),{status:429})?.issue?.transient,false);
  assert(!observed.reopen().issue);
  for(const status of [401,403]){
    observed.success(observed.begin(),queue(35,40));
    const view=observed.failure(observed.begin(),{status});
    assert.deepEqual(view,{history:[]});
  }
}
