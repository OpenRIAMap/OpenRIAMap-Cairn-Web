// RIA keeps two independently pinned graphs. No Git checkout, network, receiver
// or writable production vendor is required by the production prebuild.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir, mkdtemp, realpath, rm} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {historicInputs,historicalValidation} from './history.mjs';

const root = resolve(import.meta.dirname,'../..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const releaseKey = 'ria-validation.json';
const manifestKey = 'configuration-r11/manifest.json';
const productionPin = '5129633c7fabae036f9c19179ea8474ba7a3ae4e547ffbc5f0e4cabe7ff61b68';
const candidatePin = '6fd664c87ca81da773b8fe25235ed7ebc2a6623f50ecf1b86046980c58e797da';
const read = async key => {
  const file = join(root,key);
  assert.equal(await realpath(file),file,'redirected RIA input '+key);
  return readFile(file);
};
const lf = async key => (await read(key)).toString().replaceAll('\r\n','\n');
const match = (bytes,pin,name) => {
  assert.equal(sha(bytes),pin,'RIA identity mismatch '+name);
  return bytes;
};

// The five archived inputs are data, not a second source of Core edits.
// Execute only the exact original assembler bound by the production release.
// Its real esbuild output, original LF sources and project pins must all match.
async function rebuildOriginal() {
  const old = JSON.parse(match(await read('scripts/ria/frozen/'+releaseKey),productionPin,releaseKey));
  const manifest = JSON.parse(match(await read('scripts/ria/frozen/manifest.json'),old.validator.manifestSha256,manifestKey));
  const {inputs}=await historicInputs();
  const snapshot = JSON.parse(await lf('scripts/ria/frozen/c27-inputs.json'));
  const assembler = match(await lf('scripts/ria/frozen/c27-assembler.mjs.txt'),
    old.build.assemblerSha256,'c27 assembler');
  const lock = match(await lf('scripts/ria/validation.lock.json'),old.build.adoptionSha256,'c27 lock');
  assert.equal(Object.keys(manifest.sources).length,old.build.inputCount);
  assert.deepEqual(Object.keys(snapshot).sort(),[
    'scripts/config-tools/server-validation-entry.ts','src/configStudio/native-contract-schema.generated.json',
    'src/configStudio/nativeArchive.ts','src/configStudio/nativeContractValidation.ts','src/core/foundation/contract.ts'
  ]);
  const tmp = await mkdtemp(join(root,'.ria-c27-'));
  const write = async (key,bytes) => {
    const file = join(tmp,key);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,bytes,{flag:'wx'});
  };
  try {
    const packages = new Set();
    for (const [key,pin] of Object.entries(manifest.sources)) {
      const bytes = Object.hasOwn(snapshot,key) ? snapshot[key] : key.startsWith('node_modules/') ? await lf(key) : inputs[key];
      match(bytes,pin,key);
      await write(key,bytes);
      if (key.startsWith('node_modules/')) packages.add(key.split('/')[1]);
    }
    for (const pkg of packages) {
      const name = 'node_modules/'+pkg+'/package.json';
      await write(name,await read(name));
    }
    for (const key of ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json'])
      await write(key,await read(key));
    await write('scripts/ria/validation.lock.json',lock);
    const entry = 'scripts/ria/assemble-validation.mjs';
    await write(entry,assembler);
    const original = await import(pathToFileURL(join(tmp,entry)));
    const files = await original.assemble();
    match(files.get(releaseKey),productionPin,'rebuilt c27');
    return files;
  } finally {
    await rm(tmp,{recursive:true,force:true,maxRetries:3});
  }
}

export function verifyPair(production,current) {
  match(production.get(releaseKey),productionPin,'c27');
  match(current.get(releaseKey),candidatePin,'c28');
  const old = JSON.parse(production.get(releaseKey));
  const next = JSON.parse(current.get(releaseKey));
  assert.equal(next.previousRelease,productionPin);
  assert.equal(next.scope,'s13-link-local');
  assert.deepEqual(next.projectInputs,old.projectInputs);
  assert.equal(next.projectId,old.projectId);
  assert.deepEqual(next.audit,old.audit);
  assert.equal(next.build.lockSha256,old.build.lockSha256);
  assert.equal(old.validator.rulesVersion,'cairnmap-c27-production-5');
  assert.equal(next.validator.rulesVersion,'cairnmap-c28-candidate-1');
  for (const [files,r] of [[production,old],[current,next]]) {
    assert.equal(files.size,5);
    for (const [file,manifest,pin] of [['configuration-r11/r11-validation.mjs',manifestKey,r.validator],
      ['contribution-audit/contributionContract.mjs','contribution-audit/manifest.json',r.audit]]) {
      match(files.get(file),pin.sha256,file);
      const m=JSON.parse(match(files.get(manifest),pin.manifestSha256,manifest));
      assert.equal(m.sha256,pin.sha256);
      assert.equal(m.rulesVersion,pin.rulesVersion);
    }
  }
}

export async function paired() {
  const production = await rebuildOriginal();
  const current = await historicalValidation(false);
  verifyPair(production,current);
  return {production,current};
}

export async function assemble() {
  const {production,current} = await paired();
  const files = await historicalValidation(true);
  const value = JSON.parse(match(files.get(releaseKey),'01ee0e338665c0fdc99a4749c5bd04aa8c7a0081d5b6138009c2f250f7ae4838','integrated RIA'));
  assert.equal(value.scope,'ria-integrated');
  assert.equal(value.previousRelease,productionPin);
  assert.equal(value.validator.rulesVersion,'cairnmap-c28-production-1');
  const local = JSON.parse(current.get(releaseKey));
  assert.deepEqual(value.core,local.core);
  assert.deepEqual(value.projectInputs,local.projectInputs);
  assert.deepEqual(value.audit,JSON.parse(production.get(releaseKey)).audit);
  return files;
}
const auditPath = 'src/core/audit/contributionContract.mjs';
const digest = sha;
const fail = message => { throw Error('RIA validation: ' + message); };

export async function checkWeb() {
  const files = await assemble();
  for (const [key, data] of files) {
    if (key === 'contribution-audit/manifest.json') continue; // Bound in the release, no second Web audit source.
    const path = key.startsWith('contribution-audit/') ? auditPath : 'vendor/' + key;
    if (!data.equals(await readFile(resolve(root, path)))) fail('consumer mismatch: ' + path);
  }
  const {rulesVersion} = await import('../../vendor/configuration-r11/r11-validation.mjs');
  const {AUDIT_RULES_VERSION} = await import('../../src/core/audit/contributionContract.mjs');
  const release = JSON.parse(files.get('ria-validation.json'));
  if (rulesVersion !== release.validator.rulesVersion || AUDIT_RULES_VERSION !== release.audit.rulesVersion)
    fail('rule identity mismatch');
  console.log('RIA Web verified', rulesVersion, release.build.inputCount, digest(files.get('ria-validation.json')));
}

async function main(args) {
  if (args.length === 1 && args[0] === '--check') return checkWeb();
  if (args.length !== 2 || args[0] !== '--out' || !args[1]) fail('expected --check or --out <new-directory>');
  const files = await assemble();
  const target = resolve(args[1]);
  await mkdir(target); // Exclusive. Existing candidates, including vendor, must never be overwritten.
  for (const [key, data] of files) {
    const path = resolve(target, key);
    await mkdir(dirname(path), {recursive:true});
    await writeFile(path, data, {flag:'wx'});
  }
  console.log('RIA candidate', target, digest(files.get('ria-validation.json')));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await main(process.argv.slice(2));
