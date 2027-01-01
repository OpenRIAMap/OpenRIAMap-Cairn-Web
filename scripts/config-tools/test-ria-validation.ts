import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runRiaValidation} from '../../src/hosts/ria/validation';
import {riaConfigurationChecks} from '../../src/hosts/ria/configuration';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import {validateConfiguration, rulesVersion} from '../../vendor/configuration-r11/r11-validation.mjs';
import {readFormalRelayContext} from '../relay/formal-configuration-context.mjs';

const hash=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex');
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'));
const identity=read('public/configuration/current.json');
const source=read('public'+identity.configUrl);
const release=read('vendor/ria-validation.json');
const relay=readFormalRelayContext(identity.projectId);
assert.equal(release.scope,'ria-integrated');
assert.equal(release.build.grantSha256,hash('.cairn/ria-integrated.json'));
assert.equal(release.previousRelease,hash('scripts/ria/frozen/ria-validation.json'));
assert.equal(release.validator.rulesVersion,'cairnmap-c28-production-1');
assert.equal(relay.validationRelease,hash('vendor/ria-validation.json'));
assert.equal(hash('vendor/configuration-r11/manifest.json'),release.validator.manifestSha256);
assert.equal(hash('vendor/configuration-r11/r11-validation.mjs'),release.validator.sha256);
assert.equal(hash('src/core/audit/contributionContract.mjs'),release.audit.sha256);
assert.equal(release.validator.rulesVersion,rulesVersion);
assert.equal(relay.rulesVersion,rulesVersion);
assert.equal(relay.configurationIdentity.configSha256,identity.configSha256);
assert.notEqual(identity.manifestSha256,release.validator.manifestSha256);

const scope={module:'validation',operation:'validation.inspect',contextRef:'local-review'};
let sends=0;
const pending=await runRiaValidation({requestId:'write-1',scope,effect:'submit',operationRef:'job-1'},async()=>{
  sends++; throw new Error('timeout');
});
assert.equal(pending.status,'pending');
assert.equal(pending.operationRef,'job-1');
assert.equal(pending.diagnostics[0].recoverability,'observe');
assert.equal(sends,1);
const cancelled=await runRiaValidation({requestId:'read-1',scope,effect:'read'},async()=>{
  throw Object.assign(new Error('cancelled'),{name:'AbortError'});
});
assert.equal(cancelled.status,'cancelled');
assert(!('operationRef' in cancelled));
assert.equal((await runRiaValidation({requestId:'read-2',scope,effect:'read'},async()=>false)).status,'ok');
assert.equal((await runRiaValidation({requestId:'read-3',scope,effect:'read'},async()=>{throw Error()})).status,'unavailable');

function compare(config:typeof source, valid:boolean) {
  const web=validateConfigPackage(config);
  const program=validateConfiguration(config);
  assert.equal(web.valid,valid);
  assert.equal(program.valid,valid);
  const keys=(issues:typeof web.issues)=>issues.filter(i=>i.severity==='error').map(i=>[i.code,i.path]).sort();
  const errors=keys(web.issues);
  assert.deepEqual(keys(program.issues),errors);
  assert.deepEqual(riaConfigurationChecks.check(config).map(i=>[i.code,i.path.slice(1)]).sort(),errors);
  if(!valid)assert(errors.length>0);
  return errors;
}
compare(source,true);
const bad=structuredClone(source);
bad.nodes.find((n:any)=>n.nodeId==='node-8341eb57-e237-4f82-a575-4d4c1f207fe9').geometryProfiles.LineString.zoomPriority.rules[0].logic.templateId='missing-template';
const errors=compare(bad,false);
assert(errors.some(([code])=>code==='render-template-reference'));
console.log(JSON.stringify({pending,cancelled,errors,validationRelease:relay.validationRelease}));

// Portable hosts can omit review, but RIA must keep the same required c27 fields.
const schema=JSON.parse(readFileSync('src/configStudio/native-contract-schema.generated.json','utf8'));
const objects=Object.values(schema.definitions) as {properties:Record<string,{ref:string}>;required:string[]}[];
const settings=objects.find(t=>t.properties.preferences&&t.properties.worlds&&t.properties.sources);
assert.ok(settings?.required.includes('review'));
const review=schema.definitions[settings!.properties.review.ref];
assert.equal(review.properties.provider.const,'github-cookie');
assert.equal(review.properties.protocol.const,'openriamap-review-v1');
assert.ok(review.required.includes('serverReferences'));

// Verify the compiler independently of Pipeline, including its source inventory.
const {execFileSync}=await import('node:child_process');
const {mkdtempSync,rmSync}=await import('node:fs');
const {join}=await import('node:path');
const {tmpdir}=await import('node:os');
const dir=mkdtempSync(join(tmpdir(),'ria-compiler-'));
try {
 const {spawnSync}=await import('node:child_process');
 const refused=spawnSync(process.execPath,['scripts/ria/offline-assembly.mjs',join(dir,'forbidden')],{encoding:'utf8'});
 assert.notEqual(refused.status,0);
 assert.match(refused.stderr,/requires an isolated package-only host/);
 const out=join(dir,'producer');
 const pin=read('scripts/ria/browse.lock.json');
 const textHash=(p:string)=>createHash('sha256').update(readFileSync(p,'utf8').replaceAll('\r\n','\n')).digest('hex');
 assert.equal(pin.build,textHash('scripts/ria/build-browse.mjs'));
 assert.equal(pin.lock,textHash('package-lock.json'));
 assert.equal(pin.release,relay.validationRelease);
 const {historicalBrowse}=await import('../ria/history.mjs');
 await historicalBrowse(out);
 assert.equal(hash(join(out,'browse.cjs')),pin.compiler);
 assert.equal(hash(join(out,'manifest.json')),pin.manifest);
 assert.equal(Object.keys(read(join(out,'manifest.json')).sources).length,pin.inputs);
 // The historical result does not stand in for a live candidate.
 const candidate=read('scripts/ria/candidate-browse.json');
 const live=join(dir,'candidate');
 execFileSync(process.execPath,['scripts/ria/build-browse.mjs',live]);
 assert.equal(hash(join(live,'browse.cjs')),candidate.compiler);
 assert.equal(hash(join(live,'manifest.json')),candidate.manifest);
 assert.equal(Object.keys(read(join(live,'manifest.json')).sources).length,candidate.inputs);
} finally {rmSync(dir,{recursive:true,force:true})}
