import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {select,aggregate,digest,validate} from './ci.mjs';
const actual=JSON.parse(fs.readFileSync('.ci/modules.json','utf8'));
const small={...actual,rollout:'auto',tests:[{id:'safe',shard:'baseline',baseline:true,modules:['security']},{id:'render',shard:'code-render',modules:['render']},{id:'other',shard:'code-other',modules:['review']}],shards:['baseline','code-render','code-other'],impacts:[{pattern:'^src/render/',modules:['render']},{pattern:'^src/shared/',modules:['*']}]};
test('real registry has complete immutable baseline coverage and distinct canonical mode',()=>{
 validate(actual);
 if(actual.repository==='Web'){
  // Keep the original coverage plus registered snapshot, resource-performance
  // and c26/c27 railway, studio/publication and teleport-ID/STA suites,
  // plus the bounded shell, fixed station DOM and joint editor/auth/symbol/search regressions.
  // Distinct browser engines share one source path.
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='studio-desk-browser').map(x=>x.path),['scripts/config-tools/browser/studio_desk_acceptance.py']);
  assert(select(actual,[{status:'M',path:'scripts/config-tools/browser/studio_desk_acceptance.py'}]).tests.includes('studio-desk-browser'));
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='studio-layout-transaction').map(x=>x.path),['scripts/config-tools/test-studio-transaction.ts']);
  assert(select(actual,[{status:'M',path:'scripts/config-tools/test-studio-transaction.ts'}]).tests.includes('studio-layout-transaction'));
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='workspace-exchange').map(x=>x.path),['scripts/config-tools/test-workspace-exchange.ts']);
  assert(select(actual,[{status:'M',path:'scripts/config-tools/test-workspace-exchange.ts'}]).tests.includes('workspace-exchange'));
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='workspace-exchange-browser').map(x=>x.path),['scripts/config-tools/browser/workspace_exchange_acceptance.py']);
  assert(select(actual,[{status:'M',path:'scripts/config-tools/browser/workspace_exchange_acceptance.py'}]).tests.includes('workspace-exchange-browser'));
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='core-operation-results').map(x=>x.path),['scripts/config-tools/test-core-operation-results.ts']);
  assert(select(actual,[{status:'M',path:'scripts/config-tools/test-core-operation-results.ts'}]).tests.includes('core-operation-results'));
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='core-assembly').map(x=>x.path),['scripts/config-tools/test-core-assembly.ts']);
  assert(select(actual,[{status:'M',path:'scripts/config-tools/test-core-assembly.ts'}]).tests.includes('core-assembly'));
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='core-local-rehearsal').map(x=>x.path),['scripts/ci/candidate/local-rehearsal.mjs']);
  assert(select(actual,[{status:'M',path:'scripts/ci/candidate/local-rehearsal.mjs'}]).tests.includes('core-local-rehearsal'));
  const historical=actual.coverage.filter(x=>x.path.endsWith('.py')&&!['journey-results-browser','workspace-exchange-browser','studio-desk-browser','browse-mode-browser'].includes(x.testId));
  assert.equal(new Set(historical.map(x=>x.path)).size,44);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='browse-mode-browser').map(x=>x.path),
    ['scripts/config-tools/browser/browse_mode_acceptance.py']);
  for(const path of ['src/components/Settings/MapMode.tsx','src/store/ruleDataStore.ts',
    'src/components/Rules/data/browseReader.ts','src/components/Rules/data/worldRuleDatasetLoader.ts',
    'scripts/browser/fixtures/data-sync-settings.tsx','scripts/browser/fixtures/browse-mode.ts',
    'scripts/config-tools/browser/browse_mode_acceptance.py']){
    assert(select(actual,[{status:'M',path}]).tests.includes('browse-mode-browser'),path);
  }
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='journey-results-browser').map(x=>x.path),
    ['scripts/config-tools/browser/journey_results_acceptance.py']);
  for(const path of ['src/components/Navigation/NavigationPanel.tsx','src/components/Navigation/Journey.tsx',
    'src/components/Map/MapContainer.tsx','src/components/Map/RouteHighlightLayer.tsx',
    'src/components/Map/navigationPadding.ts','src/components/Mobile/MobileBottomSheet.tsx',
    'scripts/browser/fixtures/journey-results.html',
    'scripts/browser/fixtures/journey-results.tsx','scripts/config-tools/browser/journey_results_acceptance.py']){
    assert(select(actual,[{status:'M',path}]).tests.includes('journey-results-browser'),path);
  }
  assert.equal(actual.coverage.filter(x=>x.testId==='test-native-c28').length,1);
  const original=actual.coverage.filter(x=>!['test-native-c28','core-local-rehearsal','core-assembly','core-operation-results','workspace-exchange','studio-layout-transaction','test-core-configuration','test-core-data-view','test-core-workflow','test-core-display','test-core-navigation','test-studio-core','test-ria-validation','core-boundaries','core-isolated-consumer','core-fixed-candidate','ria-fixed-trial'].includes(x.testId));
  assert.equal(new Set(original.filter(x=>!x.path.endsWith('.py')).map(x=>x.path)).size,171);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-core-configuration').map(x=>x.path),
    ['scripts/config-tools/test-core-configuration.ts']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-core-data-view').map(x=>x.path),
    ['scripts/config-tools/test-core-data-view.ts']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-core-workflow').map(x=>x.path),
    ['scripts/config-tools/test-core-workflow.ts']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-core-display').map(x=>x.path),
    ['scripts/config-tools/test-core-display.ts']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-core-navigation').map(x=>x.path),
    ['scripts/config-tools/test-core-navigation.ts']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-studio-core').map(x=>x.path),['scripts/config-tools/test-studio-core.ts']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='test-ria-validation').map(x=>x.path),['scripts/config-tools/test-ria-validation.ts']);
  assert.deepEqual(actual.coverage.filter(x=>['core-boundaries','core-isolated-consumer'].includes(x.testId)).map(x=>x.path),
    ['scripts/ci/core-boundary.test.mjs','scripts/ci/core-consumer.test.mjs']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='core-fixed-candidate').map(x=>x.path),
    ['scripts/ci/candidate/sync.test.mjs']);
  assert.deepEqual(actual.coverage.filter(x=>x.testId==='ria-fixed-trial').map(x=>x.path),
    ['scripts/ria/trial/trial.test.mjs']);
  assert.deepEqual(actual.tests.find(t=>t.id==='ria-fixed-trial').command,
    ['node','scripts/ci/replay-ria.mjs','scripts/ria/trial/trial.test.mjs']);
  for(const path of ['scripts/ci/replay-ria.mjs','scripts/ria/trial/adapter.mjs','scripts/ria/trial/release.lock.json','scripts/ci/candidate/sync.mjs','scripts/ci/candidate/verify.mjs','packages/core/display/index.ts','packages/studio-core/index.ts','.cairn/core-inputs.json',
    '.cairn/core-ownership.json','scripts/ci/core-consumer.test.mjs','scripts/ci/core-host.cjs','scripts/ria/validation.lock.json','scripts/ria/assemble-validation.mjs','src/hosts/ria/validation.ts','scripts/config-tools/test-ria-validation.ts','src/core/audit/contributionContract.mjs','src/studioCore/model.ts','src/hosts/ria/studioFiles.ts','scripts/config-tools/test-studio-core.ts','src/core/navigation/index.ts','src/hosts/ria/navigation.ts','scripts/config-tools/test-core-navigation.ts','src/core/display/solver.ts','src/hosts/ria/display.ts','scripts/config-tools/test-core-display.ts','src/core/workflow/runtime.ts','src/hosts/ria/workflowParts.ts','scripts/config-tools/fixtures/core-workflow.json','src/core/data/view.ts','src/core/configuration/runtime.ts','src/core/foundation/context.ts']){
    const plan=select(actual,[{status:'M',path}]);
    assert.equal(plan.tests.length,actual.tests.length);
  }
  for(const id of ['data-snapshot-sync-contract','data-snapshot-sync-browser'])assert(actual.tests.some(t=>t.id===id));
  const modes=actual.tests.filter(x=>x.sourcePath==='scripts/config-tools/test-navigation-runtime-r13.ts');assert.equal(modes.length,2);assert(modes.some(x=>x.command.includes('--canonical-only')));
 }
});
test('auto selects baseline and affected tests; unrelated modules get explicit skip reasons',()=>{
 const p=select(small,[{status:'M',path:'src/render/labels.ts'}]);assert.deepEqual(p.tests,['safe','render']);assert.equal(p.skipped[0].id,'other');
});
test('unknown/new/deleted/renamed/shared/incomplete/empty diff and full force all',()=>{
 for(const status of ['A','D','R'])assert.equal(select(small,[{status,path:'src/render/a.ts'}]).tests.length,3);
 for(const path of ['unknown/file','src/shared/types.ts'])assert.equal(select(small,[{status:'M',path}]).tests.length,3);
 assert.equal(select(small,[],{uncertain:true}).tests.length,3);
 assert.equal(select(small,[{status:'M',path:'README.md'}],{mode:'full'}).tests.length,3);
 assert.equal(select({...small,rollout:'full'},[{status:'M',path:'README.md'}]).tests.length,3);
});
test('modified docs only has an explicit empty successful plan, never masquerading as tests',()=>{
 const p=select(small,[{status:'M',path:'docs/manual.md'}]);assert.equal(p.selection,'docs-only');assert.deepEqual(p.tests,[]);assert.equal(p.skipped.length,3);
 assert.equal(select(small,[{status:'M',path:'docs/fixture.md.ts'}]).selection,'full','executable files may not use the documentation exception');
});
test('aggregator refuses missing, failed, duplicate, stale, unplanned and cancelled results',()=>{
 const p={tests:['safe'],shards:['baseline'],checkout:'a',registryDigest:'r',testShards:{safe:'baseline'}};
 const r={shard:'baseline',status:'success',checkout:'a',registryDigest:'r',planDigest:digest(p),tests:[{id:'safe',status:'success'}]};
 assert.equal(aggregate(p,[r],{}).executed,1);
 for(const receipts of [[],[r,r],[{...r,checkout:'b'}],[{...r,tests:[]}],[{...r,tests:[{id:'safe',status:'failure'}]}],[{...r,status:'failure'}],[{...r,shard:'other'}]])assert.throws(()=>aggregate(p,receipts,{}));
 for(const result of ['failure','cancelled'])assert.throws(()=>aggregate(p,[r],{job:{result}}));
  for(const result of ['skipped','timed_out',undefined])assert.throws(()=>aggregate(p,[r],{plan:{result:'success'},baseline:{result}}));
  assert.throws(()=>aggregate(p,[r],{plan:{result:'success'}}),'selected job may not be absent');
 assert.equal(aggregate({tests:[],shards:[],testShards:{}},[],{}).executed,0);
});
test('scoped hidden receipt directories are included in artifact uploads',()=>{
 const file=actual.repository==='Web'?'.github/workflows/config-v32.yml':'.github/workflows/verify.yml';
 const text=fs.readFileSync(file,'utf8');
 for(const step of text.split(/\n      - /))if(step.includes('actions/upload-artifact@')&&step.includes('path: .ci-results/\n'))assert(step.includes('include-hidden-files: true'),'receipts must not disappear with hidden-directory filtering');
 for(const step of text.split(/\n      - /))if(step.includes('actions/upload-artifact@')||step.includes('actions/download-artifact@'))assert(step.includes('github.run_attempt'),'artifacts may not mix attempts');
});
test('registry rejects duplicate and missing registered commands',()=>{
 const x=structuredClone(actual);x.tests.push(x.tests[0]);assert.throws(()=>validate(x));
 const y=structuredClone(actual);y.coverage.push({path:'missing',testId:'not-registered'});assert.throws(()=>validate(y));
 const z=structuredClone(actual);z.tests[0].modules=['not-a-registered-module'];assert.throws(()=>validate(z));
});

test('mixed historical source coverage follows its actual runtime modules',()=>{
 if(actual.repository!=='Web')return;
 const m={...actual,rollout:'auto'};
 const selected=select(m,[{status:'M',path:'src/components/Rules/rendering/label/polygonLabelBounds.ts'}]);
 for(const source of ['scripts/config-tools/test-layout-performance.ts','scripts/config-tools/test-c24.ts','scripts/config-tools/test-c25-typography.ts']){
  assert(selected.tests.includes(actual.tests.find(t=>t.sourcePath===source).id),source+' must follow rendering changes');
 }
});

test('integrated Web grant cannot authorize another owner, inventory or distribution',async()=>{
 const {authorize}=await import('./integrated-trust.mjs');
 const [approval,state,inputs]=['ria-integrated','core-ownership','core-inputs'].map(k=>fs.readFileSync('.cairn/'+k+'.json','utf8').replaceAll('\r\n','\n'));
 const repo=JSON.parse(state).repository;
 authorize(approval,repo,state,inputs);
 for(const args of [[approval.replace('false','true'),repo,state,inputs],[approval,repo+'/fork',state,inputs],
   [approval,repo,state.replace('web-0003','web-0004'),inputs],[approval,repo,state,inputs+' ']])
   assert.throws(()=>authorize(...args),/unapproved/);
});

test('B250 has two independently pinned checks and rejects a changed input, missing input or transfer',async()=>{
 const {verifyList}=await import('./reviewed-inputs.mjs');
 const {createHash}=await import('node:crypto');
 const text=p=>fs.readFileSync(p,'utf8').replaceAll('\r\n','\n');
 const pins=JSON.parse(text('scripts/ci/reviewed-pins.json'));
 const workflow=text('.github/workflows/config-v32.yml');
 for(const [key,file] of [['tool','scripts/ci/reviewed-inputs.mjs'],['inputs','.cairn/local-review.json']]){
   assert.equal(createHash('sha256').update(text(file)).digest('hex'),pins[key]);
   assert(workflow.includes(pins[key]));
 }
 const review=JSON.parse(text('.cairn/local-review.json'));
 const {inputs}=JSON.parse(text('.cairn/core-inputs.json'));
 verifyList(review,inputs,text);
 assert.throws(()=>verifyList({...review,transfer:true},inputs,text),/scope/);
 assert.throws(()=>verifyList(review,inputs.slice(1),text),/inventory/);
 assert.throws(()=>verifyList(review,inputs,f=>text(f)+' '),/mismatch/);
 for(const path of ['scripts/ci/reviewed-inputs.mjs','.cairn/local-review.json','scripts/ria/frozen/assembly.json.gz']){
   assert.equal(select(actual,[{status:'M',path}],{mode:'auto'}).selection,'full');
 }
});
