// Runs in the isolated receiver with only Node, npm and a fixed TypeScript toolchain.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
export const hash = b => createHash('sha256').update(b).digest('hex');
export const encode = x => JSON.stringify(x, null, 2) + '\n';
export const digest = x => hash(encode(x));
const get = (dir, file) => fs.readFileSync(path.join(dir, file));
const put = (dir, file, bytes) => {
  const p = path.join(dir, file);
  fs.mkdirSync(path.dirname(p), {recursive: true});
  fs.writeFileSync(p, bytes, {flag: 'wx'});
};
export function regular(p) {
  const s = fs.lstatSync(p);
  assert(!s.isSymbolicLink() && fs.realpathSync.native(p) === path.resolve(p), 'redirected path: ' + p);
  return s;
}
export function files(dir, gitRoot = false) {
  assert(regular(dir).isDirectory(), 'invalid root');
  const result = {};
  function walk(base) {
    const names = fs.readdirSync(path.join(dir, base)).sort();
    if (base) assert(names.length, 'unapproved empty directory: ' + base);
    for (const name of names) {
      const key = base + name;
      const st = regular(path.join(dir, key));
      if (gitRoot && key === '.git') {
        assert(st.isDirectory(), 'receiver must own its git directory');
        continue;
      }
      if (st.isDirectory()) walk(key + '/');
      else {
        assert(st.isFile() && st.nlink === 1, 'linked/non-file: ' + key);
        result[key] = hash(get(dir, key));
      }
    }
  }
  walk('');
  return result;
}
export function scope(manifest) {
  const seen = new Set();
  assert.equal(manifest.source.authority, 'web-0003');
  assert.equal(manifest.source.sequence, 3);
  assert.equal(manifest.source.commit, '0cdd2c44386a555fa7d2053a8a15ee3c782bb6ec');
  assert.equal(manifest.version, '0.1.0-rc.2');
  assert.equal(manifest.authority, 'S13-link');
  assert.equal(manifest.tool.version, '1.0.1');
  assert.equal(manifest.access, 'internal-only');
  assert.equal(manifest.name, '@cairn-local/core');
  assert.match(manifest.version, /^\d+\.\d+\.\d+-rc\.[1-9]\d*$/);
  for (const row of manifest.rows) {
    assert.equal(row.path, row.from, 'no unreviewed transform');
    assert.equal(row.permission, 'local-technical-only');
    assert.equal(row.transform, 'copy-git-blob-v1');
    assert.match(row.sha256, /^[a-f0-9]{64}$/);
    assert.match(row.path, /^(?:packages\/(?:core|studio-core)|src\/core)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.ts$/);
    assert(!/(^|\/)(?:aux|nul|prn|con|lpt\d|com\d)(?:\.|\/)/i.test(row.path), 'device path');
    assert.equal(row.target,'v'+manifest.version+'/source/'+row.path,'unapproved target');
    const folded = row.path.toLowerCase();
    assert(!seen.has(folded), 'path collision');
    seen.add(folded);
  }
  assert.equal(seen.size, 102);
  assert.deepEqual(Object.keys(manifest.entries).sort(), ['configuration','data','dataSourceSelection',
    'display','format','foundation','navigation','studio-core','workflow']);
  for (const file of Object.values(manifest.entries))
    assert(manifest.rows.some(row => row.path === file), 'unmapped public entry');
}
export const sourceFiles = m => Object.fromEntries(m.rows.map(r => [r.path, r.sha256]));
const moduleOptions = {strict:true, target:'ES2022', module:'Node16', moduleResolution:'Node16',
  lib:['ES2022'], types:[], skipLibCheck:false, newLine:'lf'};
const withTemp = fn => {
  const root = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'cm-fixed-'));
  try { return fn(root); }
  finally { fs.rmSync(root, {recursive:true, force:true, maxRetries:3}); }
};
function toolchain(root, compiler) {
  const npm = [
    path.resolve(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),
    path.resolve(path.dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js')
  ].find(p => fs.existsSync(p));
  assert(npm && path.isAbsolute(compiler), 'absolute TypeScript bin/tsc and Node with npm required');
  const env = {PATH:path.dirname(process.execPath), SystemRoot:process.env.SystemRoot || '',
    HOME:root, USERPROFILE:root, TMP:root, TEMP:root, TMPDIR:root, npm_config_cache:path.join(root,'cache'),
    npm_config_userconfig:path.join(root,'empty.npmrc'), npm_config_offline:'true',
    npm_config_ignore_scripts:'true', npm_config_fund:'false', npm_config_audit:'false'};
  const node = (cwd, ...args) => execFileSync(process.execPath,args,
    {cwd,env,encoding:'utf8',timeout:90000,stdio:'pipe',maxBuffer:8*1024*1024});
  const cli = (cwd,...args) => node(cwd,npm,...args,'--offline','--ignore-scripts','--no-audit','--no-fund');
  const versions = {node:process.version, npm:JSON.parse(get(path.dirname(npm),'../package.json')).version,
    typescript:JSON.parse(get(path.dirname(compiler),'../package.json')).version,
    compilerSha256:hash(get(path.dirname(compiler),'../lib/tsc.js'))};
  assert.equal(versions.typescript,'5.6.3');
  return {versions,node,cli,compile:cwd => node(cwd,compiler,'-p','.')};
}
function build(snapshot, manifest, compiler) {
  scope(manifest);
  assert.deepEqual(files(path.join(snapshot,'source')), sourceFiles(manifest), 'source drift');
  return withTemp(root => {
    const tc = toolchain(root,compiler);
    const pkg = path.join(root,'pkg');
    for (const {path:file} of manifest.rows) put(pkg,file,get(snapshot,'source/'+file));
    assert.deepEqual(files(pkg),sourceFiles(manifest));
    const exports = Object.fromEntries(Object.entries(manifest.entries).map(([key,file]) => {
      const base = './lib/'+file.slice(0,-3);
      return ['./'+key,{types:base+'.d.ts',default:base+'.js'}];
    }));
    put(pkg,'package.json',encode({name:manifest.name,version:manifest.version,private:true,
      license:'UNLICENSED',type:'commonjs',exports,files:['lib']}));
    put(pkg,'tsconfig.json',encode({compilerOptions:{...moduleOptions,rootDir:'.',outDir:'lib',declaration:true},
      files:manifest.rows.map(r => r.path)}));
    tc.compile(pkg);
    const [pack] = JSON.parse(tc.cli(pkg,'pack','--json'));
    const expected = ['package.json',...manifest.rows.flatMap(r =>
      ['.d.ts','.js'].map(ext => 'lib/'+r.path.slice(0,-3)+ext))].sort();
    assert.deepEqual(pack.files.map(r=>r.path).sort(),expected,'unexpected npm payload');
    const payload = Object.fromEntries(expected.map(p=>[p,hash(get(pkg,p))]));
    return {archive:get(pkg,pack.filename),payload,versions:tc.versions};
  });
}
function consumer(snapshot, manifest, fixed, compiler) {
  return withTemp(root => {
    const tc = toolchain(root,compiler);
    assert.deepEqual(tc.versions,fixed.tools);
    const host = path.join(root,'host');
    for (const p of ['core.tgz','package.json','package-lock.json']) put(host,p,get(snapshot,p));
    tc.cli(host,'ci');
    const installed = path.join(host,'node_modules',manifest.name);
    assert.deepEqual(files(installed),fixed.payload,'installed files differ');
    const imports = Object.keys(manifest.entries).map((key,i) =>
      "import * as api"+i+" from '"+manifest.name+'/'+key+"';").join('\n');
    put(host,'probe.ts',imports+"\nimport type {ApplicationSettings} from '"+manifest.name+
      "/foundation';\nconst optional: Pick<ApplicationSettings,'review'> = {};\nvoid optional;\n");
    put(host,'tsconfig.json',encode({compilerOptions:{...moduleOptions,noEmit:true},files:['probe.ts']}));
    tc.compile(host);
    put(host,'probe.cjs',get(here,'host.cjs'));
    const output = tc.node(host,'probe.cjs').trim();
    assert.match(output,/Verified workflow-only/);
    return output;
  });
}
export function seal(snapshot, compiler) {
  const manifest = JSON.parse(get(snapshot,'inputs.json'));
  const {archive,payload,versions} = build(snapshot,manifest,compiler);
  assert.equal(hash(archive),manifest.archive,'unexpected package content for a fixed version');
  put(snapshot,'core.tgz',archive);
  const integrity = 'sha512-'+createHash('sha512').update(archive).digest('base64');
  const app = {name:'cairn-offline-consumer',version:'0.0.0',private:true,
    dependencies:{[manifest.name]:'file:core.tgz'}};
  put(snapshot,'package.json',encode(app));
  put(snapshot,'package-lock.json',encode({name:app.name,version:app.version,lockfileVersion:3,requires:true,
    packages:{'':{name:app.name,version:app.version,dependencies:app.dependencies},
      ['node_modules/'+manifest.name]:{version:manifest.version,resolved:'file:core.tgz',integrity,license:'UNLICENSED'}}}));
  const fixed = {schema:'cairn.fixed.v1',name:manifest.name,version:manifest.version,access:manifest.access,
    inputDigest:digest(manifest),sourceTree:digest(sourceFiles(manifest)),source:manifest.source,
    authority:manifest.authority,scaffold:manifest.scaffold,archive:hash(archive),bytes:archive.length,
    tools:versions,capabilities:manifest.capabilities,payload,files:files(snapshot)};
  put(snapshot,'fixed.json',encode(fixed));
  return fixed;
}
export function verify(snapshot, expectedLock, compiler) {
  const bytes = get(snapshot,'fixed.json');
  assert.equal(hash(bytes),expectedLock,'untrusted fixed version');
  const fixed = JSON.parse(bytes);
  assert.deepEqual(files(snapshot),{...fixed.files,'fixed.json':expectedLock},'snapshot drift');
  const manifest = JSON.parse(get(snapshot,'inputs.json'));
  assert.equal(digest(manifest),fixed.inputDigest);
  assert.equal(digest(sourceFiles(manifest)),fixed.sourceTree);
  assert.equal(fixed.archive,manifest.archive,'unapproved archive');
  assert.equal(hash(get(snapshot,'core.tgz')),fixed.archive);
  for (const [file,h] of Object.entries(fixed.scaffold)) assert.equal(hash(get(here,file)),h,'scaffold drift: '+file);
  const rebuilt = build(snapshot,manifest,compiler);
  assert.deepEqual(rebuilt.versions,fixed.tools,'toolchain drift');
  assert.deepEqual(rebuilt.payload,fixed.payload,'rebuild content drift');
  assert.equal(hash(rebuilt.archive),fixed.archive,'rebuild archive drift');
  const output = consumer(snapshot,manifest,fixed,compiler);
  return {version:fixed.version,lock:expectedLock,archive:fixed.archive,reproducible:true,
    entries:Object.keys(manifest.entries),payload:Object.keys(fixed.payload).length,output};
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [dir,lock,tsc] = process.argv.slice(2);
  console.log(JSON.stringify(verify(path.resolve(dir),lock,tsc)));
}
