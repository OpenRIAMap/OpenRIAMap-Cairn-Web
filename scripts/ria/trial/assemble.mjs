// RIA alone builds the trial. No production vendor or receiver writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {isBuiltin} from 'node:module';
import {build,version} from 'esbuild';
import {paired} from '../assemble-validation.mjs';
import {hash,encode,files} from '../../ci/candidate/verify.mjs';
import {lock,root,text} from './install.mjs';
import {adapter} from './adapter.mjs';

const json = value => Buffer.from(encode(value));
const sort = obj => Object.fromEntries(Object.entries(obj).sort(([a],[b])=>a<b?-1:a>b?1:0));
const tool = name => hash(text('scripts/ria/trial/'+name));
const releaseName='ria-validation.json';
export const kernelName='configuration-r11/r11-validation.mjs';
const manifestName='configuration-r11/manifest.json';
export const digests = buffers => sort(Object.fromEntries([...buffers].map(([k,v])=>[k,hash(v)])));

export async function trial(installation) {
  // Rebuild the adopted baseline using its original toolchain and project pins.
  const {production, current: baseline} = await paired();
  assert.equal(hash(production.get(releaseName)),lock.production);
  assert.equal(hash(baseline.get(releaseName)),lock.candidate);
  const current = JSON.parse(baseline.get(releaseName));
  const original = JSON.parse(baseline.get(manifestName)).sources;
  const used = {};
  const result = await build({
    absWorkingDir:root,entryPoints:[current.build.entry],outfile:'r11-validation.mjs',
    write:false,bundle:true,preserveSymlinks:true,format:'esm',platform:'node',
    target:'node20',packages:'bundle',alias:{'@':path.resolve(root,'src')},metafile:true,
    plugins:[adapter(installation,used)],
  });
  const outputs=Object.values(result.metafile.outputs);
  assert.equal(outputs.length,1);
  assert.equal(result.warnings.length,0);
  assert(outputs[0].imports.every(x=>isBuiltin(x.path)));
  const sources={};
  for (const name of Object.keys(result.metafile.inputs).sort()) {
    const key=name.replaceAll('\\','/');
    if (key.startsWith('fixed:')) {
      const pin=installation.payload[key.slice(6)];
      assert(pin,'unbound installed input '+key);
      sources[key]=pin;
    } else if (key.startsWith('public-core:')) {
      const api=installation.entries.get(key.slice(12));
      assert(api);
      sources[key]=hash(encode(api.symbols));
    } else {
      const local=key.replace(/^legacy:/,'');
      const d=hash(text(local));
      assert.equal(d,original[local],'foreign RIA input '+local);
      sources[key]=d;
    }
  }
  for (const {path:p,sha256} of Object.values(current.projectInputs))
    assert.equal(sources[p],sha256,'project input mismatch '+p);
  const entrypoints=Object.keys(sources).filter(p=>p.startsWith('public-core:')).map(k=>k.slice(12));
  assert.deepEqual(entrypoints,['configuration','foundation','studio-core','workflow']);
  for (const key of entrypoints) {
    const file='fixed:'+path.relative(installation.base,installation.entries.get(key).file).split(path.sep).join('/');
    assert(outputs[0].inputs[file]?.bytesInOutput>0,'unused package entry '+key);
  }
  const body=Buffer.from(result.outputFiles[0].contents);
  assert.notEqual(hash(body),current.validator.sha256);
  assert.equal(sources['src/core/audit/contributionContract.mjs'],current.audit.sha256);
  const manifest=json({schemaVersion:'cairnmap.validation-kernel.v1',
    rulesVersion:current.validator.rulesVersion,sha256:hash(body),sourceTextEol:'LF',sources});
  const release=json({...current,scope:'local-trial',previousRelease:lock.production,referenceRelease:lock.candidate,
    core:{kind:'fixed-package',name:lock.name,version:lock.version,archive:lock.archive,
      source:lock.source,inputs:lock.inputs,offlineLock:lock.offlineLock,payload:lock.payload,
      receipt:lock.receipt,fixed:lock.fixed,receiver:lock.receiver,entries:entrypoints,bindings:sort(used)},
    build:{...current.build,adoptionSha256:tool('fixed.lock.json'),assemblerSha256:tool('assemble.mjs'),
      adapterSha256:tool('adapter.mjs'),installerSha256:tool('install.mjs'),esbuild:version,
      inputCount:Object.keys(sources).length},
    validator:{...current.validator,sha256:hash(body),manifestSha256:hash(manifest)}});
  return new Map([...baseline,[kernelName,body],[manifestName,manifest],[releaseName,release]]);
}

export function verify(dir,expected) {
  assert.deepEqual(files(dir),expected,'unapproved RIA output');
  const release=JSON.parse(fs.readFileSync(path.join(dir,releaseName)));
  assert.equal(release.scope,'local-trial');
  assert.equal(release.projectId,lock.project);
  assert.equal(release.core.archive,lock.archive);
  assert.equal(release.previousRelease,lock.production);
  assert.equal(release.validator.sha256,expected[kernelName]);
  assert.equal(release.validator.manifestSha256,expected[manifestName]);
  return release;
}

export function publishLocal(buffers,dir,expected) {
  assert.deepEqual(digests(buffers),expected,'trial differs from reviewed pins');
  fs.mkdirSync(dir); // new leaf only, never replace files or repair a partial set
  for (const [key,bytes] of buffers) {
    const p=path.join(dir,key);
    fs.mkdirSync(path.dirname(p),{recursive:true});
    fs.writeFileSync(p,bytes,{flag:'wx'});
  }
  return verify(dir,expected);
}
