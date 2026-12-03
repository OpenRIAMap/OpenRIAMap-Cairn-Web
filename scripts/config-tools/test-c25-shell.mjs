import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve('dist'),manifest=JSON.parse(fs.readFileSync(path.join(root,'offline-shell-manifest.json'),'utf8'));
assert.equal(manifest.schemaVersion,'cairnmap.offline-shell.v1');assert.match(manifest.buildId,/^[a-f0-9]{64}$/);
assert.equal(new Set(manifest.files.map(row=>row.url)).size,manifest.files.length);
for(const row of manifest.files){
  assert(row.url.startsWith('/')&&!row.url.includes('..')&&!/^\/(api|configuration|data|pictures|icons)\//.test(row.url));
  const bytes=fs.readFileSync(path.join(root,row.url));assert.equal(bytes.length,row.byteLength,row.url);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),row.sha256,row.url);
}
const manifests=['online','offline'].map(mode=>JSON.parse(fs.readFileSync(path.join(root,'pwa',mode+'.webmanifest'),'utf8')));
assert.notEqual(manifests[0].id,manifests[1].id);assert.equal(manifests[0].start_url,'/');assert.equal(manifests[1].start_url,'/?mode=offline');
for(const [index,mode]of ['online','offline'].entries()){
  const document=fs.readFileSync(path.join(root,index?'offline.html':'index.html'),'utf8');assert(document.includes(manifest.buildId));assert(document.includes('/pwa/'+mode+'.webmanifest'));
  const install=fs.readFileSync(path.join(root,'apps','map-'+mode,'index.html'),'utf8');assert(install.includes('/pwa/'+mode+'.webmanifest'));
  for(const icon of manifests[index].icons){const bytes=fs.readFileSync(path.join(root,icon.src)),[width,height]=icon.sizes.split('x').map(Number);assert.equal(bytes.readUInt32BE(16),width);assert.equal(bytes.readUInt32BE(20),height);}
}
assert(manifest.files.some(row=>row.url.includes('MeasuringModule')),'local drawing module belongs to the complete shell');
assert(manifest.files.some(row=>row.url.includes('configurationEntry')),'local Studio/lab module belongs to the complete shell');
console.log(`c25 built shell: ${manifest.files.length} exact hashes, both identities/entry documents/icons, lazy modules passed`);
