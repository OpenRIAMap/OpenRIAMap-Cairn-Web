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
console.log('c25 symbol lifecycle: pass (detached ownership, real load/error, local rebind, remount, disposal)');
