import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {encode,regular} from '../../ci/candidate/verify.mjs';
import {lock,root} from './install.mjs';
import {fromReceiver} from './replay-install.mjs';
import {trial,publishLocal,verify} from './assemble.mjs';
import {browser} from './adapter.mjs';
import {exercise} from './exercise.mjs';

export const pins=JSON.parse(fs.readFileSync(new URL('./release.lock.json',import.meta.url)));
export const cache=path.join(root,'.cache');
export function storage() {
  fs.mkdirSync(cache,{recursive:true});
  assert(regular(cache).isDirectory());
  return cache;
}

export async function run(receiver,name) {
  assert(/^[a-z][a-z0-9-]{0,60}$/.test(name),'use a new lowercase trial name');
  const snapshot=path.resolve(receiver,'receiver','v'+lock.version);
  const receipt=path.resolve(receiver,'records/receipt.json');
  const folder=path.join(storage(),name);
  fs.mkdirSync(folder);
  const dir=path.join(folder,'vendor');
  const report=await fromReceiver(snapshot,receipt,async pkg=>{
    const release=publishLocal(await trial(pkg),dir,pins);
    const app=await browser(pkg,path.join(folder,'dist'));
    assert.deepEqual(app.keys,[...pkg.entries.keys()].sort());
    console.log('Vite trial',app.keys,'installed modules',app.loaded);
    await exercise(pkg,folder,dir);
    verify(dir,pins);
    return {trial:name,project:lock.project,scope:release.scope,package:lock.archive,files:pins,app};
  });
  fs.writeFileSync(path.join(folder,'checked.json'),encode(report),{flag:'wx'});
  console.log('RIA Web trial verified',dir,report.files['ria-validation.json']);
}

if (process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.equal(process.argv.length,4,'usage: node scripts/ria/trial/run.mjs <receiver-root> <new-trial-name>');
  await run(process.argv[2],process.argv[3]);
}
