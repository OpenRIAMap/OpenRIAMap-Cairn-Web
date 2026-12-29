import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {paired,verifyPair} from '../assemble-validation.mjs';
import {binding} from '../../ci/candidate/sync.mjs';
import {seal,encode,hash} from '../../ci/candidate/verify.mjs';
import {lock,root,verifySnapshot} from './install.mjs';
import {installed} from './replay-install.mjs';
import {routes} from './adapter.mjs';
import {trial,publishLocal,verify,kernelName} from './assemble.mjs';
import {pins,storage} from './run.mjs';
import {exercise} from './exercise.mjs';

test('trial keeps production, authority and public routing distinct',()=>{
  assert.equal(lock.production,hash(fs.readFileSync('scripts/ria/frozen/ria-validation.json')));
  assert.notEqual(lock.production,pins['ria-validation.json']);
  assert.equal(routes('packages/core/navigation/index.ts'),'navigation');
  assert.throws(()=>routes('src/core/project/applicationRuntime.ts'),/unregistered/);
  assert.throws(()=>verifySnapshot('vendor','package.json'));
});

// CI never needs an adjacent checkout or uploads a package. Reproduce the
// locked npm bytes as a fixture. This cannot certify the physical receipt.
test('offline package trial, fixed RIA output, rollback and drift guards',async()=>{
  const {production,current}=await paired();
  assert.equal(hash(current.get('ria-validation.json')),lock.candidate);
  for (const key of ['ria-validation.json','configuration-r11/manifest.json',kernelName]) {
    assert.throws(()=>verifyPair(production,new Map(current).set(key,production.get(key))),/identity mismatch/);
    assert.throws(()=>verifyPair(new Map(production).set(key,current.get(key)),current),/identity mismatch/);
  }
  assert.throws(()=>verifyPair(production,new Map(current).set('unexpected',Buffer.alloc(0))));
  const dir=fs.mkdtempSync(path.join(storage(),'ci-ria-'));
  const snapshot=path.join(dir,'fixture');
  const dest=path.join(dir,'vendor');
  try {
    const {manifest,data}=binding();
    for(const [file,body] of Object.entries(data)) {
      const target=path.join(snapshot,'source',file);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,body,{flag:'wx'});
    }
    fs.writeFileSync(path.join(snapshot,'inputs.json'),encode(manifest));
    const fixed=seal(snapshot,path.join(root,'node_modules/typescript/bin/tsc'));
    assert.equal(fixed.archive,lock.archive);
    assert.equal(fixed.files['package-lock.json'],lock.offlineLock);
    await assert.rejects(installed(snapshot,{...fixed,version:'latest'},assert.fail));
    const archive=path.join(snapshot,'core.tgz');
    const good=fs.readFileSync(archive);
    fs.appendFileSync(archive,'drift');
    await assert.rejects(installed(snapshot,fixed,assert.fail),/core.tgz/);
    fs.writeFileSync(archive,good);
    await installed(snapshot,fixed,async pkg=>{
      const bytes=await trial(pkg);
      publishLocal(bytes,dest,pins);
      assert.throws(()=>publishLocal(bytes,dest,pins),/EEXIST/);
      await exercise(pkg,dir,dest);
      fs.appendFileSync(path.join(dest,kernelName),'// changed');
      assert.throws(()=>verify(dest,pins),/unapproved/);
      assert.equal(hash(fs.readFileSync('scripts/ria/frozen/ria-validation.json')),lock.production);
    });
  } finally {
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
  }
});
