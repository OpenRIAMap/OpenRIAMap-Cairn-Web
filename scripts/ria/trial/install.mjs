import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {binding} from '../../ci/candidate/sync.mjs';
import {hash, digest, files, regular} from '../../ci/candidate/verify.mjs';

export const root = path.resolve(import.meta.dirname, '../../..');
export const lock = JSON.parse(fs.readFileSync(new URL('./fixed.lock.json',import.meta.url)));
const read = p => {assert(regular(p).isFile()); return fs.readFileSync(p);};
export const text = p => read(path.resolve(root,p)).toString().replaceAll('\r\n','\n');

export function verifySnapshot(snapshot, receipt) {
  const manifest = read(path.join(snapshot,'fixed.json'));
  assert.equal(hash(manifest),lock.fixed,'fixed lock mismatch');
  const fixed = JSON.parse(manifest);
  assert.deepEqual(files(snapshot),{...fixed.files,'fixed.json':lock.fixed},'snapshot drift');
  const bytes = read(receipt);
  assert.equal(hash(bytes),lock.receipt,'untrusted receipt');
  const r = JSON.parse(bytes);
  assert.equal(r.to,lock.receiver);
  assert.equal(r.direction,'web-to-local');
  assert.equal(r.lock,lock.fixed);
  assert.equal(r.archive,lock.archive);
  assert.equal(r.offlineLock,lock.offlineLock);
  assert.deepEqual(r.source,lock.source);
  return fixed;
}

// Installation is always from bytes, even for a separately reproduced CI fixture.
export async function installed(snapshot, fixed, fn) {
  const state = binding();
  assert.equal(lock.access,'internal-only');
  assert.equal(lock.project,'openriamap-ria');
  assert.equal(digest(state.manifest),lock.inputs);
  assert.deepEqual(fixed.source,lock.source);
  assert.equal(fixed.inputDigest,lock.inputs);
  assert.equal(digest(fixed.payload),lock.payload);
  assert.equal(fixed.archive,lock.archive);
  assert.equal(fixed.name,lock.name);
  assert.equal(fixed.version,lock.version);
  assert.equal(fixed.access,lock.access);
  assert.equal(hash(text('scripts/ria/frozen/ria-validation.json')),lock.production);
  const host = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'ria-fixed-'));
  try {
    for (const name of ['package.json','package-lock.json','core.tgz']) {
      const bytes = read(path.join(snapshot,name));
      assert.equal(hash(bytes),fixed.files[name],name);
      fs.writeFileSync(path.join(host,name),bytes,{flag:'wx'});
    }
    assert.equal(fixed.files['package-lock.json'],lock.offlineLock);
    assert.equal(fixed.files['core.tgz'],lock.archive);
    const bin = path.dirname(process.execPath);
    const npm = ['node_modules/npm/bin/npm-cli.js','../lib/node_modules/npm/bin/npm-cli.js']
      .map(p=>path.resolve(bin,p)).find(p=>fs.existsSync(p));
    assert(npm,'Node with npm required');
    execFileSync(process.execPath,[npm,'ci','--offline','--ignore-scripts','--no-audit','--no-fund'],{
      cwd:host,timeout:90000,stdio:'pipe',env:{PATH:bin,SystemRoot:process.env.SystemRoot||'',
        HOME:host,USERPROFILE:host,TMP:host,TEMP:host,TMPDIR:host,npm_config_cache:path.join(host,'cache'),
        npm_config_userconfig:path.join(host,'empty.npmrc')}});
    const base = path.join(host,'node_modules',lock.name);
    const check = () => assert.deepEqual(files(base),fixed.payload,'installed package drift');
    check();
    const load = createRequire(path.join(host,'consumer.cjs'));
    const entries = new Map();
    for (const [key,src] of Object.entries(state.manifest.entries)) {
      const spec = lock.name+'/'+key;
      const file = load.resolve(spec);
      assert.equal(file,path.join(base,'lib',src.replace(/\.ts$/,'.js')));
      entries.set(key,{file,symbols:Object.keys(load(spec)).sort()});
    }
    const result = await fn({entries,base,payload:fixed.payload});
    check();
    state.live();
    return result;
  } finally {
    fs.rmSync(host,{recursive:true,force:true,maxRetries:3});
  }
}

export function fromReceiver(snapshot, receipt, fn) {
  return installed(snapshot,verifySnapshot(snapshot,receipt),fn);
}
