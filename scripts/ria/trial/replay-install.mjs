// Run the exact, pinned installer under a temporary c27 root. The current Web
// vendor must remain integrated. Neither the source receipt nor the rc.2
// installer can be changed to make a historical test pass.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {lock,root,text,verifySnapshot} from './install.mjs';
import {hash} from '../../ci/candidate/verify.mjs';

export async function installed(snapshot,fixed,fn) {
  const archived=text('scripts/ria/frozen/ria-validation.json');
  assert.equal(hash(archived),lock.production);
  const dir=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'ria-history-'));
  const create=(name,data)=>{
    const file=path.join(dir,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,data,{flag:'wx'});
    return file;
  };
  try {
    create('vendor/ria-validation.json',archived);
    for(const name of ['verify','sync']){
      const key='scripts/ci/candidate/'+name+'.mjs';
      create(key,'export * from '+JSON.stringify(pathToFileURL(path.join(root,key)).href)+';\n');
    }
    const prefix='scripts/ria/trial/';
    create(prefix+'fixed.lock.json',text(prefix+'fixed.lock.json'));
    const entry=create(prefix+'install.mjs',text(prefix+'install.mjs'));
    const original=await import(pathToFileURL(entry));
    return await original.installed(snapshot,fixed,fn);
  } finally {
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
  }
}
export function fromReceiver(snapshot,receipt,fn) {
  return installed(snapshot,verifySnapshot(snapshot,receipt),fn);
}
