import assert from 'node:assert/strict';
import {createSymbolObjectUrl,releaseSymbolObjectUrl,ownSymbolObjectUrl,releaseSymbolObjectOwner,trackSymbolImage,untrackSymbolImage,rebindSymbolImages,setSymbolImageRecoveryHandler,symbolObjectUrlStats,symbolBindingStatus} from '../../src/components/Rules/rendering/symbolObjectUrls.ts';
class ImageTarget extends EventTarget{
  src='';alt='';dataset:Record<string,string>={};complete=false;naturalWidth=0;isConnected=false;
}
const img=new ImageTarget(),owner={};
const first=createSymbolObjectUrl(new Blob(['one']),'https://example.test/symbol.png');
ownSymbolObjectUrl(owner,first);trackSymbolImage(img as unknown as HTMLImageElement,first,owner);
releaseSymbolObjectUrl(first);await Promise.resolve();
assert.equal(symbolObjectUrlStats().urls,1,'staged/disconnected icon must retain URL');
img.naturalWidth=10;img.dispatchEvent(new Event('load'));assert.equal(symbolBindingStatus().ready,1);
let failures=0;setSymbolImageRecoveryHandler(()=>failures++);
img.dispatchEvent(new Event('error'));assert.equal(failures,1);assert.equal(symbolBindingStatus().failed,1);
const second=createSymbolObjectUrl(new Blob(['two']),'https://example.test/symbol.png');
rebindSymbolImages('https://example.test/symbol.png',second);assert.equal(img.src,second);
img.naturalWidth=12;img.dispatchEvent(new Event('load'));assert.equal(symbolBindingStatus().failed,0);
// Remounting the old icon chooses the repaired source and renews ownership.
trackSymbolImage(img as unknown as HTMLImageElement,first,owner);assert.equal(img.src,second);
untrackSymbolImage(img as unknown as HTMLImageElement);releaseSymbolObjectOwner(owner);releaseSymbolObjectUrl(second);
assert.deepEqual(symbolObjectUrlStats(),{urls:0,imageReferences:0});
// Keep stale nodes reachable. A retired icon must not depend on GC, steal a
// peer's shared URL or subscribe to the next repair of the same source.
const source='https://example.test/shared.png';
const nodes=[new ImageTarget(),new ImageTarget(),new ImageTarget()];
const shared=createSymbolObjectUrl(new Blob(['shared']),source);
const a={options:{iconUrl:shared}},b={options:{iconUrl:shared}};
for (const [index,node] of nodes.entries()) {
  trackSymbolImage(node as unknown as HTMLImageElement,shared,index===2?b:a);
}
releaseSymbolObjectUrl(shared);
const repaired=createSymbolObjectUrl(new Blob(['fixed']),source);
rebindSymbolImages(source,repaired);
releaseSymbolObjectUrl(repaired);
assert.deepEqual(symbolObjectUrlStats(),{urls:1,imageReferences:3});
releaseSymbolObjectOwner(a);
releaseSymbolObjectOwner(a);
assert.deepEqual(symbolObjectUrlStats(),{urls:1,imageReferences:1});
const next=createSymbolObjectUrl(new Blob(['next']),source);
rebindSymbolImages(source,next);
assert.equal(a.options.iconUrl,repaired);
assert.equal(nodes[0].src,repaired);
assert.equal(nodes[2].src,next);
nodes[0].dispatchEvent(new Event('error'));
assert.equal(failures,1,'retired listeners are detached');
releaseSymbolObjectUrl(next);
releaseSymbolObjectOwner(b);
assert.deepEqual(symbolObjectUrlStats(),{urls:0,imageReferences:0});
console.log('c25 symbol lifecycle: pass (detached ownership, real load/error, local rebind, remount, disposal)');
