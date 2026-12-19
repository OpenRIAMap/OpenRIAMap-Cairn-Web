import assert from 'node:assert/strict';
import {writeRuleWorldCache,readRuleWorldCache,readRuleWorldMeta,pruneRuleWorldCaches,classifyWorldStorageError,persistLegacyRuleWorldCache as persistRuleWorldCache,type RuleCacheScope} from '../../src/components/Rules/data/worldRuleCache';
import type {RuleWorldDataset} from '../../src/components/Rules/data/sourceTypes';
const values=new Map<string,string>();let quota=Infinity,failMeta=false,writes=0;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{get length(){return values.size;},key:(i:number)=>[...values.keys()][i]??null,getItem:(k:string)=>values.get(k)??null,removeItem:(k:string)=>values.delete(k),setItem:(k:string,v:string)=>{
  writes++;if(failMeta&&k.startsWith('ria-rule-meta-v3:'))throw new DOMException('denied','SecurityError');
  const size=[...values].reduce((n,[key,value])=>n+(key===k?0:key.length+value.length),k.length+v.length);
  if(size>quota)throw new DOMException('full','QuotaExceededError');values.set(k,String(v));
}}});
const scope=(releaseId:string,worldId='zth',sourceId='cos'):RuleCacheScope=>({releaseId,worldId,sourceId,transportId:'direct',readerSchemaVersion:'openriamap.formal-release-reader.v2'});
const data=(s:RuleCacheScope,extra=''):RuleWorldDataset=>({worldId:s.worldId,releaseId:s.releaseId,mergeVersion:s.releaseId,loadedAt:1,features:[{ID:extra||s.releaseId}]});
function save(id:string,world='zth',source='cos'){const s=scope(id,world,source);assert.equal(writeRuleWorldCache(s,data(s)).status,'persisted');return s;}
values.set('survey-draft','KEEP');values.set('review-package','KEEP');values.set('user-prefill','KEEP');values.set('unknown-world-cache','KEEP');
for(const id of ['r1','r2','r3','r4'])save(id);
assert.equal(readRuleWorldCache(scope('r1')),null);assert.equal(readRuleWorldCache(scope('r2')),null);assert(readRuleWorldCache(scope('r3')));assert(readRuleWorldCache(scope('r4')));
const otherWorld=save('only','eden'),otherSource=save('only','zth','github');
const s=scope('r4'),oldMeta=readRuleWorldMeta(s)!,before=writes;
assert.deepEqual(writeRuleWorldCache(s,data(s)),{status:'persisted',cachedAt:oldMeta.cachedAt,reused:true});assert.equal(writes,before,'exact cache hit never rewrites payload or timestamp');
quota=[...values].reduce((n,[k,v])=>n+k.length+v.length,0)+10;
const failed=scope('huge'),result=writeRuleWorldCache(failed,data(failed,'x'.repeat(20000)));
assert.equal(result.status,'memory-only');assert(result.status==='memory-only'&&result.code==='quota');assert(readRuleWorldCache(scope('r4')));assert.equal(readRuleWorldCache(failed),null);assert.equal(readRuleWorldMeta(failed),null);
assert(readRuleWorldCache(otherWorld));assert(readRuleWorldCache(otherSource));
quota=Infinity;failMeta=true;
const half=scope('half');assert.equal(writeRuleWorldCache(half,data(half)).status,'memory-only');assert.equal(readRuleWorldCache(half),null,'own orphan removed');
const original=readRuleWorldCache(s)!;assert.equal(writeRuleWorldCache(s,data(s,'changed')).status,'memory-only');assert.deepEqual(readRuleWorldCache(s),original,'same-key metadata failure restores the complete old pair');
failMeta=false;pruneRuleWorldCaches(1);
for(const key of ['survey-draft','review-package','user-prefill','unknown-world-cache'])assert.equal(values.get(key),'KEEP');
assert.equal(classifyWorldStorageError(new DOMException('full','QuotaExceededError')),'quota');assert.equal(classifyWorldStorageError(new DOMException('denied','SecurityError')),'unavailable');assert.equal(classifyWorldStorageError(Error('disk')),'write-failed');
const controller=new AbortController();controller.abort();await assert.rejects(persistRuleWorldCache(s,data(s),controller.signal),{name:'AbortError'});
console.log('world-cache-reliability: retention, unique backups, drafts, bounded quota retry, cache hit, half write, rollback, storage classification and cancellation: PASS');

values.clear();quota=Infinity;
const {worldCacheProof}=await import('../../src/components/Rules/data/worldCacheIntegrity');
for(const id of ['good-old','bad-new']){const s=scope(id),d=data(s);d.cacheProof=await worldCacheProof(d.features,1);assert.equal((await persistRuleWorldCache(s,d)).status,'persisted');}
const badKey=[...values.keys()].find(k=>k.startsWith('ria-rule-cache-v3:')&&k.includes('bad-new'))!;
const damaged=JSON.parse(values.get(badKey)!);damaged.features[0].ID='tampered';values.set(badKey,JSON.stringify(damaged));
const nextScope=scope('verified-next'),next=data(nextScope);next.cacheProof=await worldCacheProof(next.features,1);
assert.equal((await persistRuleWorldCache(nextScope,next)).status,'persisted');
assert(readRuleWorldCache(scope('good-old')),'a newer corrupt pair cannot displace the last verified older copy');assert.equal(readRuleWorldCache(scope('bad-new')),null);
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async()=>{throw new DOMException('lock unavailable','SecurityError');}}}});
assert.equal((await persistRuleWorldCache(nextScope,next)).status,'memory-only');
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});
const storage=globalThis.localStorage;
Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new DOMException('storage denied','SecurityError');}});
const denied=await persistRuleWorldCache(nextScope,next);assert.equal(denied.status,'memory-only');assert(denied.status==='memory-only'&&denied.code==='unavailable');
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
console.log('world-cache verified retention and denied storage/locks: PASS');

values.clear();quota=Infinity;
// Reproduce the pre-c25 accumulation without using the new pruning writer.
for(let i=1;i<=22;i++){
 const sc=scope('legacy-'+i),ds={...data(sc),sourceId:sc.sourceId,transportId:sc.transportId,readerSchemaVersion:sc.readerSchemaVersion};
 const key=[sc.sourceId,sc.transportId,sc.releaseId,sc.worldId,sc.readerSchemaVersion].map(encodeURIComponent).join(':');
 values.set('ria-rule-cache-v3:'+key,JSON.stringify(ds));values.set('ria-rule-meta-v3:'+key,JSON.stringify({...sc,cachedAt:i,schemaVersion:'3.0.0'}));
}
values.set('survey-draft','KEEP');
quota=[...values].reduce((n,[k,v])=>n+k.length+v.length,0)+5;
const upgradedScope=scope('upgraded'),upgraded=data(upgradedScope);upgraded.cacheProof=await worldCacheProof(upgraded.features,1);
assert.equal((await persistRuleWorldCache(upgradedScope,upgraded)).status,'persisted','old snapshots without proofs must not prevent bounded upgrade cleanup');
assert.equal([...values.keys()].filter(k=>k.startsWith('ria-rule-cache-v3:')).length,2);
assert(readRuleWorldCache(scope('legacy-22')),'newest recognizable legacy backup retained');assert(readRuleWorldCache(upgradedScope));assert.equal(values.get('survey-draft'),'KEEP');
Object.defineProperty(globalThis,'window',{configurable:true,value:{}});
const unsupportedBefore=new Map(values);assert.equal((await persistRuleWorldCache(upgradedScope,upgraded)).status,'memory-only');assert.deepEqual(values,unsupportedBefore,'without cross-tab coordination no write or prune occurs');
delete (globalThis as any).window;
console.log('pre-c25 accumulation upgrade and unsupported cross-tab coordination: PASS');
