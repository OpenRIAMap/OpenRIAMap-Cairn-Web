import {createFrameDisplayPlanResolver,resolveFeatureDisplayPlan} from '../../src/components/Rules/rendering/display/displayRuleResolver';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import {applyPreviewPatches,previewPatches} from '../../src/configStudio/previewValidation';
import type {ConfigPackageV3} from '../../src/configStudio/types';
const pointer=JSON.parse(fs.readFileSync('public/configuration/current.json','utf8'));
const config=JSON.parse(fs.readFileSync('public'+pointer.configUrl,'utf8')) as ConfigPackageV3;
const next={...config,nodes:config.nodes.map((node,i)=>i===0?{...node,labels:{zh:'changed',en:'changed'}}:node)};
const patches=previewPatches(config,next);
assert.equal(patches.length,1);assert('index' in patches[0]);
const staged=applyPreviewPatches(config,patches);assert.deepEqual(staged,next);assert.notEqual(staged.nodes,config.nodes);
assert.equal(staged.nodes[1],config.nodes[1]);assert.notDeepEqual(staged.nodes[0],config.nodes[0]);
const report=(value:ReturnType<typeof validateConfigPackage>)=>{const {createdAt:_time,...rest}=value;return rest;};
const before=JSON.stringify(config),start=performance.now();
const indexed=report(validateConfigPackage(config)),indexedMs=performance.now()-start;
assert.equal(JSON.stringify(config),before);assert(!Object.isFrozen(config.nodes[0].fields));
const referenceStart=performance.now(),reference=report(validateConfigPackage(config,[],{resolutionCache:false}));
assert.deepEqual(indexed,reference,'complete ordered diagnostics must match reference validation');
const referenceMs=performance.now()-referenceStart;
// A later in-place change must never inherit the prior validation's index.
config.nodes[0].fields.push({...config.nodes[0].fields[0],fieldId:'duplicate-key-test'});
assert.deepEqual(report(validateConfigPackage(config)),report(validateConfigPackage(config,[],{resolutionCache:false})));
const batches=JSON.parse(fs.readFileSync('src/offline/symbol-batches.generated.json','utf8'));
const pinned=JSON.parse(fs.readFileSync('src/configStudio/pinhead-manifest.generated.json','utf8'));
const sha=(data:string|Buffer)=>createHash('sha256').update(data).digest('hex'),seen=new Set();
assert.equal(batches.manifestSha256,pinned.manifestSha256);
for(const chunk of batches.chunks){const bytes=fs.readFileSync('public'+chunk.url);assert.equal(bytes.length,chunk.byteLength);assert.equal(sha(bytes),chunk.sha256);
  const value=JSON.parse(bytes.toString());assert.deepEqual(value.entries.map((entry:{id:string})=>entry.id),chunk.ids);assert(value.entries.length<=128);
  for(const entry of value.entries){assert(!seen.has(entry.id));seen.add(entry.id);assert.equal(sha(entry.svg),pinned.files[entry.id]);assert.equal(Buffer.byteLength(entry.svg),entry.byteLength);}}
assert.deepEqual([...seen],Object.keys(pinned.files));
console.log(JSON.stringify({passed:true,indexedMs,referenceMs,icons:seen.size,chunks:batches.chunks.length}));

const resolveFrame=createFrameDisplayPlanResolver();
for(const Class of ['ROD','BUD'])for(const mode of ['normal','editing'])for(let mask=0;mask<32;mask++){
  const feature={uid:Class,meta:{Class},type:'Polyline',featureInfo:{}} as any,context={zoomLevel:6,mode} as any;
  const states={selected:Boolean(mask&1),searchResult:Boolean(mask&2),hovered:Boolean(mask&4),editing:Boolean(mask&8),deletionMarked:Boolean(mask&16)};
  for(const options of [{},{...states,editing:undefined},states])assert.deepEqual(resolveFrame(feature,null,context,undefined,options),resolveFeatureDisplayPlan(feature,null,context,undefined,options));
}
