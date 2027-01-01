import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const git=(...args)=>{const r=spawnSync('git',args,{encoding:'utf8'});if(r.status!==0)throw Error('git '+args[0]+' failed');return r.stdout.trim();};
export function validate(m){
  if(m.schemaVersion!=='cairnmap.ci.modules.v1'||!['full','auto'].includes(m.rollout))throw Error('invalid registry');
  if(!Array.isArray(m.tests)||!Array.isArray(m.shards)||new Set(m.shards).size!==m.shards.length||!Array.isArray(m.impacts)||!Array.isArray(m.coverage))throw Error('invalid registry collections');
  if(!m.moduleDefinitions?.length||!m.executionDefaults?.isolation)throw Error('missing module and isolation definitions');
  const modules=new Set();
  for(const item of m.moduleDefinitions){if(!item.id||modules.has(item.id)||!item.owner||!item.purpose||!Array.isArray(item.impactPaths)||!Array.isArray(item.sharedDependencies)||!item.selection)throw Error('invalid module definition');modules.add(item.id);}
  for(const rule of m.impacts){new RegExp(rule.pattern);if(!rule.modules?.length||rule.modules.some(id=>id!=='*'&&!modules.has(id)))throw Error('invalid impact rule');}
  const ids=new Set(),commands=new Set();
  for(const t of m.tests){
    if(!t.id||ids.has(t.id)||!m.shards.includes(t.shard)||!Array.isArray(t.command)||!t.command.length||t.command.some(a=>typeof a!=='string')||!t.owner||!t.covers?.length||!t.modules?.length||!t.fixture||!Number.isFinite(t.timeoutSeconds)||t.timeoutSeconds<=0||!Number.isFinite(t.expectedSeconds)||t.expectedSeconds<=0||!Array.isArray(t.artifacts))throw Error('invalid test '+t.id);
    ids.add(t.id);const key=JSON.stringify([t.command,t.environment??{}]);if(commands.has(key))throw Error('duplicate command '+t.id);commands.add(key);
    if(t.modules.some(id=>!modules.has(id))||t.fullRequired!==true||!t.workingDirectory)throw Error('unregistered module or execution scope '+t.id);
    const cwd=path.resolve(t.workingDirectory);if(cwd!==process.cwd()&&!cwd.startsWith(process.cwd()+path.sep)||!fs.statSync(cwd).isDirectory())throw Error('invalid working directory '+t.id);
    if(t.expectedSeconds>60&&!t.longScenarioReason)throw Error('long scenario requires rationale '+t.id);
    if(t.sourcePath&&!fs.existsSync(t.sourcePath))throw Error('missing test '+t.sourcePath);
  }
  for(const t of m.tests)for(const dep of t.after??[])if(!ids.has(dep)||m.tests.find(x=>x.id===dep).shard!==t.shard||m.tests.indexOf(m.tests.find(x=>x.id===dep))>=m.tests.indexOf(t))throw Error('invalid order '+t.id);
  for(const t of m.tests)if(t.coveredBy&&(!ids.has(t.coveredBy)||m.tests.find(x=>x.id===t.coveredBy).coveredBy||m.tests.find(x=>x.id===t.coveredBy).shard!==t.shard))throw Error('invalid embedded coverage '+t.id);
  for(const [alias,list]of Object.entries(m.aliases??{}))if(!list.length||list.some(id=>!ids.has(id)))throw Error('invalid alias '+alias);
  for(const item of m.coverage)if(!ids.has(item.testId)||!fs.existsSync(item.path))throw Error('uncovered baseline '+item.path);
  const registered=new Set(m.tests.map(t=>t.sourcePath));
  for(const file of git('ls-files','scripts','test','tests','src').split('\n').filter(Boolean))if(/(?:^|\/)(?:test[-_].*\.(?:[cm]?js|tsx?)|.*\.(?:test|spec)\.(?:[cm]?js|tsx?)|.*_acceptance\.py|.*-acceptance\.py|(?:test_.*|.*_test)\.py)$/.test(file)&&!registered.has(file)&&!m.exclusions?.[file]&&!(m.repository==='Pipeline'&&file.startsWith('test/')))throw Error('unclassified test file '+file);
  return m;
}
export function select(m,changes,{mode='auto',uncertain=false}={}){
  const docs=changes.length>0&&changes.every(c=>c.status==='M'&&/^(?:docs\/.*\.(?:md|txt)|README\.md|AGENTS\.md|Update_Log\/.*\.md)$/.test(c.path));
  const full=mode==='full'||m.rollout==='full'||uncertain||!changes.length||changes.some(c=>c.status!=='M'||!m.impacts.some(i=>new RegExp(i.pattern).test(c.path))&&!docs);
  const modules=new Set();const reasons=[];
  if(!full&&!docs)for(const c of changes){const rules=m.impacts.filter(i=>new RegExp(i.pattern).test(c.path));for(const r of rules){for(const x of r.modules)modules.add(x);reasons.push(c.path+' -> '+r.modules.join(','));}}
  const global=modules.has('*');
  const tests=docs&&mode!=='full'&&m.rollout!=='full'&&!uncertain?[]:m.tests.filter(t=>full||global||t.baseline||t.modules.some(x=>modules.has(x))).map(t=>t.id);
  const shards=m.shards.filter(s=>m.tests.some(t=>t.shard===s&&tests.includes(t.id)));
  return {mode,selection:full||global?'full':docs?'docs-only':'affected',tests,shards,reasons:full?['full requested, rollout gate, incomplete diff, new/deleted/renamed or unknown dependency']:docs?['only modified documentation']:reasons,skipped:m.tests.filter(t=>!tests.includes(t.id)).map(t=>({id:t.id,reason:docs?'documentation-only':'outside selected dependency scope'}))};
}
export function aggregate(plan,receipts,needs){
  for(const [job,result]of Object.entries(needs))if(!['success','skipped'].includes(result.result))throw Error('upstream '+job+' '+result.result);
  if(Object.keys(needs).length){
    const jobs=new Set(['plan',...plan.shards.map(s=>s.startsWith('code-')?'code':s.startsWith('browser-')?'browser':s==='firefox'?'firefox-symbol-recovery':s==='pipeline'?'service':s)]);
    for(const job of jobs)if(needs[job]?.result!=='success')throw Error('selected job did not succeed '+job);
  }
  const expected=new Set(plan.tests),seen=new Set();
  for(const r of receipts){
    if(r.planDigest!==digest(plan)||r.checkout!==plan.checkout||r.registryDigest!==plan.registryDigest)throw Error('receipt identity mismatch');
    if(!plan.shards.includes(r.shard)||r.status!=='success')throw Error('failed/unplanned shard '+r.shard);
    const shardExpected=plan.tests.filter(id=>plan.testShards[id]===r.shard);
    if(JSON.stringify([...r.tests.map(t=>t.id)].sort())!==JSON.stringify([...shardExpected].sort()))throw Error('incomplete shard '+r.shard);
    for(const t of r.tests){if(!expected.has(t.id)||seen.has(t.id)||t.status!=='success')throw Error('missing, repeated or failed test '+t.id);seen.add(t.id);}
  }
  if(seen.size!==expected.size)throw Error('missing selected test results');
  return {status:'success',executed:seen.size,selection:plan.selection};
}
function write(name,data){fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,JSON.stringify(data,null,2)+'\n');}
function output(key,value){if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`${key}=${value}\n`);}
function execute(m,tests,out,identity){
  const receipt={...identity,startedAt:new Date().toISOString(),status:'running',tests:[]};
  write(out,receipt);
  for(const t of tests){
    if(t.coveredBy&&tests.some(owner=>owner.id===t.coveredBy))continue;
    const start=Date.now();console.log(`::group::${t.id} (${t.expectedSeconds}s budget)`);
    const [bin,...args]=t.command;
    const exe=bin==='node'?process.execPath:bin==='tsx'?process.execPath:bin;
    const argv=bin==='tsx'?['node_modules/tsx/dist/cli.mjs',...args]:args;
    const r=spawnSync(exe,argv,{stdio:'inherit',cwd:t.workingDirectory,env:{...process.env,...t.environment},timeout:t.timeoutSeconds*1000,shell:process.platform==='win32'&&bin==='npm'});
    const result={id:t.id,startedAt:new Date(start).toISOString(),seconds:(Date.now()-start)/1000,status:r.status===0&&!r.error?'success':'failure',exitCode:r.status,error:r.error?.message};
    receipt.tests.push(result);receipt.status=result.status;write(out,receipt);console.log(JSON.stringify(result));console.log('::endgroup::');
    if(result.status!=='success')throw Error('test failed '+t.id);
    for(const child of tests.filter(x=>x.coveredBy===t.id)){receipt.tests.push({id:child.id,status:'success',seconds:0,evidence:'executed by self-contained '+t.id});write(out,receipt);}
  }
  receipt.status='success';receipt.completedAt=new Date().toISOString();write(out,receipt);
}
export async function main(args=process.argv.slice(2)){
  const m=validate(read('.ci/modules.json')),action=args[0];
  if(action==='validate'){console.log(`Registry valid: ${m.tests.length} execution identities, ${m.coverage.length} baseline paths`);return;}
  if(action==='plan'){
    const event=process.env.GITHUB_EVENT_PATH?read(process.env.GITHUB_EVENT_PATH):{};
    const checkout=git('rev-parse','HEAD');let base=event.pull_request?.base.sha,head=event.pull_request?.head.sha,changes=[],uncertain=false;
    try{
      if(!base&&event.inputs?.pr_number){const parents=git('rev-list','--parents','-n','1','HEAD').split(' ');if(parents.length!==3)throw Error('not a PR merge');[base,head]=parents.slice(1);}
      if(base&&head){const mergeBase=git('merge-base',base,head);const raw=spawnSync('git',['diff','--name-status','--no-renames','-z',mergeBase,head],{encoding:'utf8'});if(raw.status!==0)throw Error('diff failed');const parts=raw.stdout.split('\0');for(let i=0;i<parts.length-1;i+=2)changes.push({status:parts[i],path:parts[i+1]});}
      else uncertain=true;
    }catch{uncertain=true;}
    const mode=process.env.CI_MODE||event.inputs?.mode||(process.env.GITHUB_EVENT_NAME==='schedule'?'full':'auto');if(!['auto','full'].includes(mode))throw Error('invalid mode');
    const {preflight}=await import('./core-trust.mjs');
    if((event.pull_request||event.inputs?.pr_number)&&!base)throw Error('missing Core PR base');
    const trustedBase=base||git('rev-parse','origin/main');
    preflight(trustedBase);
    const pins=read('scripts/ci/reviewed-pins.json');
    const reviewed=await import('./reviewed-inputs.mjs');
    await reviewed.verify(trustedBase,pins.tool,pins.inputs);
    const selected=select(m,changes,{mode,uncertain});
    const plan={...selected,repository:process.env.GITHUB_REPOSITORY??m.repository,run:process.env.GITHUB_RUN_ID??'local',attempt:process.env.GITHUB_RUN_ATTEMPT??'1',checkout,base:base??null,head:head??checkout,registryDigest:digest(m),changes,testShards:Object.fromEntries(m.tests.map(t=>[t.id,t.shard]))};
    write('.ci-results/plan.json',plan);output('checkout',checkout);output('code',JSON.stringify(plan.shards.filter(s=>s.startsWith('code-'))));output('browser',JSON.stringify(plan.shards.filter(s=>s.startsWith('browser-'))));for(const s of ['baseline','build','firefox','pipeline'])output(s,String(plan.shards.includes(s)));output('docs',String(!plan.tests.length));
    console.log(JSON.stringify(plan,null,2));return;
  }
  if(action==='run'){
    const plan=read('.ci-results/plan.json');if(plan.checkout!==git('rev-parse','HEAD')||plan.registryDigest!==digest(m))throw Error('stale plan');
    const shard=args[1];if(!plan.shards.includes(shard))throw Error('unselected shard');
    execute(m,m.tests.filter(t=>t.shard===shard&&plan.tests.includes(t.id)),`.ci-results/receipt-${shard}${process.env.CI_RUNTIME??''}.json`,{shard,checkout:plan.checkout,registryDigest:plan.registryDigest,planDigest:digest(plan),runtime:process.version});return;
  }
  if(action==='alias'){
    const ids=m.aliases[args[1]];if(!ids)throw Error('unknown alias');execute(m,ids.map(id=>m.tests.find(t=>t.id===id)),'.ci-results/local-alias.json',{shard:'local',runtime:process.version});return;
  }
  if(action==='verify'){
    const plan=read('.ci-results/plan.json');if(plan.registryDigest!==digest(m)||plan.checkout!==git('rev-parse','HEAD'))throw Error('stale aggregate plan');
    const receipts=[];const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const file=path.join(d,e.name);if(e.isDirectory())walk(file);else if(e.name.startsWith('receipt-')&&e.name.endsWith('.json'))receipts.push(read(file));}};walk('.ci-results');
    if(!process.env.CI_NEEDS)throw Error('aggregation requires explicit upstream job results');
    const needs=JSON.parse(process.env.CI_NEEDS);
    if(m.repository==='Pipeline'&&plan.tests.length){
      for(const runtime of ['20.19.0','24']){const rows=receipts.filter(r=>runtime==='24'?r.runtime.startsWith('v24.'):r.runtime==='v20.19.0');aggregate(plan,rows,needs);}
      if(receipts.length!==2)throw Error('unexpected runtime receipts');
    }else aggregate(plan,receipts,needs);
    const report={selection:plan.selection,checkout:plan.checkout,tests:plan.tests.length,skipped:plan.skipped,shards:receipts.map(r=>({shard:r.shard,runtime:r.runtime,seconds:r.tests.reduce((n,t)=>n+t.seconds,0)}))};write('.ci-results/summary.json',report);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'```json\n'+JSON.stringify(report,null,2)+'\n```\n');console.log(JSON.stringify(report));return;
  }
  throw Error('unknown CI action');
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1]))main().catch(e=>{console.error(e);process.exitCode=1;});
