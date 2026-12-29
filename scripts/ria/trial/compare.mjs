import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {validateConfigPackage} from '../../../src/configStudio/runtime';
import {riaConfigurationChecks} from '../../../src/hosts/ria/configuration';
import {runRiaValidation} from '../../../src/hosts/ria/validation';

const candidate=await import(pathToFileURL(process.argv[2]));
const production=await import(pathToFileURL(process.argv[3]));
const reference=await import(pathToFileURL(process.argv[4]));
assert.deepEqual(Object.keys(candidate),Object.keys(production));
assert.deepEqual(Object.keys(candidate),Object.keys(reference));
assert.deepEqual(candidate.CONTRACT_CAPABILITIES,reference.CONTRACT_CAPABILITIES);
assert.equal(candidate.rulesVersion,reference.rulesVersion);
assert.equal(candidate.rulesVersion,'cairnmap-c28-candidate-1');
assert.equal(production.rulesVersion,'cairnmap-c27-production-5');
assert.equal(production.CONTRACT_CAPABILITIES.latest,27);
assert.equal(candidate.CONTRACT_CAPABILITIES.latest,28);
for(const key of ['publication','native','activation','category','workflow'])
  assert.deepEqual(candidate.CONTRACT_CAPABILITIES[key],[...production.CONTRACT_CAPABILITIES[key],28]);
const results=[];
const errors=r=>r.issues.filter(i=>i.severity==='error').map(i=>[i.code,i.path]).sort();
function check(config,revision) {
  const actual=candidate.validateConfiguration(config);
  const previous=production.validateConfiguration(config);
  const direct=reference.validateConfiguration(config);
  for(const report of [previous,actual,direct]) {
    assert.equal(new Date(report.createdAt).toISOString(),report.createdAt);
    delete report.createdAt;
  }
  assert.deepEqual(actual,direct);
  assert.deepEqual(actual,previous);
  const expected=errors(actual);
  const web=validateConfigPackage(config);
  assert.equal(web.valid,actual.valid);
  assert.deepEqual(errors(web),expected);
  if (revision>=186) assert.deepEqual(riaConfigurationChecks.check(config).map(i=>[i.code,i.path.slice(1)]).sort(),expected);
  results.push({revision,valid:actual.valid,errors:expected.length});
  return expected;
}
const folder='public/configuration/releases/';
for (const name of fs.readdirSync(folder).sort()) {
  const prefix=folder+name+'/';
  const {revision}=JSON.parse(fs.readFileSync(prefix+'manifest.json'));
  if (![13,92,161,178,186,187].includes(revision)) continue;
  const bytes=fs.readFileSync(prefix+'config.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),name);
  const source=JSON.parse(bytes);
  const problems=check(source,revision);
  if(revision===187) {
    assert.equal(problems.length,0);
    source.nodes.find(n=>n.nodeId==='node-8341eb57-e237-4f82-a575-4d4c1f207fe9')
      .geometryProfiles.LineString.zoomPriority.rules[0].logic.templateId='missing-template';
    assert(check(source,revision).some(([code])=>code==='render-template-reference'));
  }
}
assert.equal(results.length,7);
const scope={module:'validation',operation:'validation.inspect',contextRef:'local-review'};
let sends=0;
const pending=await runRiaValidation({requestId:'p',scope,effect:'submit',operationRef:'job'},async()=>{
  sends++; throw Error('timeout');
});
assert.equal(sends,1);
assert.equal(pending.status,'pending');
assert.equal(pending.operationRef,'job');
assert.equal(pending.diagnostics[0].recoverability,'observe');
console.log(JSON.stringify({results,scope:'local',pending:pending.status,sends}));
