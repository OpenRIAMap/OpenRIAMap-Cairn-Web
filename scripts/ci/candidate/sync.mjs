// S13 validation is deliberately a local-only transport. There is no push, fetch or Web write.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {authorize,source,preflight,statePath,inventoryPath,guarded} from '../core-trust.mjs';
import {check} from '../core-boundary.mjs';
import {encode,digest,hash,files,regular,scope,sourceFiles,seal} from './verify.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here,'../../..');
const compiler = createRequire(import.meta.url).resolve('typescript/bin/tsc');
const read = p => fs.readFileSync(p);
const json = p => JSON.parse(read(p));
const save = (p,x) => fs.writeFileSync(p,encode(x),{flag:'wx'});
const parse = s => s.toString('utf8').trimEnd();
const current = 'refs/heads/candidate';
const zero = '0'.repeat(40);
const env = {PATH:process.env.PATH,SystemRoot:process.env.SystemRoot||'',TEMP:os.tmpdir(),TMP:os.tmpdir()};
Object.assign(env,{GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',
  GIT_AUTHOR_NAME:'CairnMap local receiver',GIT_COMMITTER_NAME:'CairnMap local receiver',
  GIT_AUTHOR_EMAIL:'local@invalid.example',GIT_COMMITTER_EMAIL:'local@invalid.example',
  GIT_AUTHOR_DATE:'2000-01-01T00:00:00Z',GIT_COMMITTER_DATE:'2000-01-01T00:00:00Z'});
function gitBytes(dir,args,input) {
  return execFileSync('git',['-c','core.autocrlf=false','-c','core.hooksPath=/dev/null',...args],
    {cwd:dir,env,input,maxBuffer:32*1024*1024,stdio:'pipe'});
}
const git = (dir,...args) => parse(gitBytes(dir,args));
const show = (ref,p) => gitBytes(web,['show',ref+':'+p]);
const relative = (root,child) => {
  const d = path.relative(root,child);
  return !d.startsWith('..'+path.sep) && d !== '..' && !path.isAbsolute(d);
};
const hashes = data => Object.fromEntries(Object.entries(data).map(([p,b])=>[p,hash(b)]));
const equal = (a,b,label) => assert.equal(a,b,label);
function frozenInputs(list) {
  const requested = new Set(list.inputs);
  const entries = git(web,'ls-tree','-r','-z',source,'--','packages','src/core').split('\0')
    .map(line=>line.split('\t')).filter(([,p])=>requested.has(p));
  equal(entries.length,requested.size,'missing source');
  const blobs = entries.map(([info])=>{
    assert.match(info,/^100644 blob [a-f0-9]{40}$/,'not a regular Git source');
    return info.split(' ')[2];
  });
  const batch = gitBytes(web,['cat-file','--batch'],blobs.join('\n')+'\n');
  const bytes = {};
  let offset = 0;
  for (const [i,[,file]] of entries.entries()) {
    const end = batch.indexOf(10,offset);
    const [key,type,n] = batch.toString('ascii',offset,end).split(' ');
    assert(key===blobs[i] && type==='blob' && /^\d+$/.test(n),'unverified blob');
    const next = end+1+Number(n);
    bytes[file] = batch.subarray(end+1,next);
    equal(batch[next],10);
    offset = next+1;
  }
  equal(offset,batch.length);
  return bytes;
}
export function binding() {
  equal(path.resolve(process.cwd()),web,'start at Web root');
  const state = json(statePath);
  const approved = json('.cairn/core-local-trust.json');
  equal(approved.source,source);
  equal(approved.authority,hash(read(statePath)));
  const ref = preflight(source);
  equal(ref,approved.governance,'governance not pinned');
  equal(git(web,'rev-parse',ref+'^'),source);
  equal(git(web,'status','--porcelain','--','.cairn','scripts/ci','packages','src/core','src/studioCore'),'','dirty controls or inputs');
  const {list} = check();
  const data = frozenInputs(list);
  const from = {repository:state.repository,commit:source,tree:git(web,'rev-parse',source+'^{tree}'),
    authority:state.handover,sequence:state.sequence,control:ref,state:approved.authority,
    previous:state.previous,inventory:state.manifestSha256};
  const tool = {version:state.toolVersion,digest:digest(hashes(Object.fromEntries(
    guarded.filter(p=>p.startsWith('scripts/')).map(p=>[p,read(p)]))))};
  const scaffold = {'AGENTS.md':read(path.join(here,'AGENTS.md')),
    'verify.mjs':read(path.join(here,'verify.mjs')),
    'host.cjs':Buffer.from(show(source,'scripts/ci/core-host.cjs').toString('utf8')
      .replaceAll('@cairn-local/isolated',state.packageName)),
    'origin.json':Buffer.from(encode({readOnly:true,from,tool}))};
  const manifest = {schema:'cairn.inputs.v1',source:from,authority:state.authority,tool,
    scaffold:hashes(scaffold),name:state.packageName,version:state.version,access:state.scope,archive:state.archiveSha256,
    capabilities:{
      read:{verified:'fictional v3 JSON, c27 minimal fixture',unverified:'other versions and real projects'},
      edit:{verified:'StudioCore draft and unfinished buffer protection',unverified:'complete Studio host'},
      execute:{verified:'workflow single entry: point capture, evaluate, assemble, diagnostics',
        unverified:'MC, cross-host and project-specific extensions'},
      formalDelivery:{enabled:false,reason:'no production RIA adoption in this local trial'}
    },entries:list.entries,rows:list.inputs.map(file=>({from:file,path:file,sha256:hash(data[file]),
      target:'v'+state.version+'/source/'+file,
      purpose:file.startsWith('packages/studio-core/')?'editor':'runtime',
      origin:list.held.includes(file)?'held-in-web':'isolated',
      permission:'local-technical-only',transform:'copy-git-blob-v1'}))};
  scope(manifest);
  const head = git(web,'rev-parse','HEAD');
  function live() {
    equal(git(web,'rev-parse','HEAD'),head,'Web advanced');
    equal(hash(read(statePath)),from.state,'state changed');
    authorize(json(statePath),from.repository,read(inventoryPath).toString());
    equal(git(web,'status','--porcelain','--','.cairn','scripts/ci','packages','src/core','src/studioCore'),'','Web drift');
    for (const file of list.inputs) {
      const bytes = read(file);
      // CRLF checkout is allowed. Only the approved Git bytes are exported.
      equal(hash(Buffer.from(bytes.toString('utf8').replaceAll('\r\n','\n'))),hash(data[file]),'source drift '+file);
    }
  }
  live();
  return {manifest,scaffold,data,live,head};
}

// One version is immutable. Diff classification also works for a later reviewed source.
export function delta(oldMap,nextMap) {
  const keys = x=>Object.keys(x).sort();
  const added=keys(nextMap).filter(p=>!Object.hasOwn(oldMap,p));
  const removed=keys(oldMap).filter(p=>!Object.hasOwn(nextMap,p));
  const modified=keys(nextMap).filter(p=>Object.hasOwn(oldMap,p)&&oldMap[p]!==nextMap[p]);
  const renamed=[];
  for (const from of [...removed]) {
    const to=added.find(p=>oldMap[from]===nextMap[p]);
    if (!to) continue;
    renamed.push({from,to});
    removed.splice(removed.indexOf(from),1);
    added.splice(added.indexOf(to),1);
  }
  return {added,modified,removed,renamed};
}
export function reviewDelta(diff) {
  assert(!diff.removed.length&&!diff.renamed.length&&!diff.unmapped?.length,'removal, rename or unmapped input needs approval');
}
const clean = diff=>Object.values(diff).every(x=>!x.length);
function auditTree(expected,actual) {
  const diff=delta(expected,actual);
  if (!clean(diff)) throw Object.assign(Error('receiver drift '+JSON.stringify(diff)),{diff});
}
function project(target,ref) {
  const lines=git(target,'ls-tree','-r','-z',ref).split('\0').filter(Boolean);
  return Object.fromEntries(lines.map(line=>{
    const [info,p]=line.split('\t');
    assert.match(info,/^100644 blob [0-9a-f]{40}$/);
    return [p,info.split(' ')[2]];
  }));
}
function assertCommitted(target,ref,expected) {
  const tree=project(target,ref);
  assert.deepEqual(Object.keys(tree).sort(),Object.keys(expected).sort(),'unexpected committed paths');
  const batch=gitBytes(target,['cat-file','--batch'],Object.values(tree).join('\n')+'\n');
  let offset=0;
  for(const [p,oid] of Object.entries(tree)) {
    const end=batch.indexOf(10,offset);
    const [key,type,length]=batch.toString('ascii',offset,end).split(' ');
    assert(key===oid && type==='blob' && /^\d+$/.test(length),'invalid target object');
    const next=end+1+Number(length);
    equal(hash(batch.subarray(end+1,next)),expected[p],'committed drift '+p);
    equal(batch[next],10);
    offset=next+1;
  }
  equal(offset,batch.length);
}
function stamp(target,message,previous) {
  const tree=git(target,'write-tree');
  const commit=git(target,'commit-tree',tree,...(previous===zero?[]:['-p',previous]),'-m',message);
  return {commit,tree};
}
function advance(target,commit,previous) {
  git(target,'update-ref',current,commit,previous);
  equal(git(target,'rev-parse','HEAD'),commit,'unknown ref write');
}
function repository(target) {
  assert(regular(target).isDirectory() && regular(path.join(target,'.git')).isDirectory());
  equal(git(target,'remote'),'','receiver has remote');
  equal(git(target,'symbolic-ref','HEAD'),current,'unexpected branch');
  equal(fs.realpathSync.native(git(target,'rev-parse','--show-toplevel')),target,'unexpected receiver root');
  return git(target,'rev-parse','HEAD');
}
function baseline(target,expected,at) {
  const head=repository(target);
  auditTree(expected,files(target,true));
  equal(head,at,'receiver advanced');
  equal(git(target,'status','--porcelain','--ignored','--untracked-files=all'),'','index or receiver drift');
  assertCommitted(target,at,expected);
}

export function local(root) {
  const ctx=binding();
  root=path.resolve(root);
  assert(!relative(web,root)&&!relative(root,web),'use an isolated receiver outside Web');
  const {manifest,scaffold,data,live,head}=ctx;
  const target=path.join(root,'receiver'), stage=path.join(root,'build');
  const snapshot='v'+manifest.version, dest=path.join(target,snapshot);
  const book=path.join(root,'records');
  const record=name=>path.join(book,name+'.json');
  const exists=name=>fs.existsSync(record(name));
  const readRecord=name=>{assert(regular(record(name)).isFile());return json(record(name));};
  const saveRecord=(name,x)=>save(record(name),x);
  function init() {
    live();
    assert(regular(path.dirname(root)).isDirectory());
    fs.mkdirSync(root);
    fs.mkdirSync(book);
    fs.mkdirSync(target);
    git(target,'init','--quiet','-b','candidate','--object-format=sha1');
    for (const [p,b] of Object.entries(scaffold)) fs.writeFileSync(path.join(target,p),b,{flag:'wx'});
    git(target,'add','--',...Object.keys(scaffold));
    const seed=stamp(target,'S13 local-only local receiver infrastructure',zero);
    advance(target,seed.commit,zero);
    baseline(target,manifest.scaffold,seed.commit);
    const first={...seed,files:manifest.scaffold,source:manifest.source,previousReceipt:null};
    saveRecord('base',first);
    return first;
  }
  function context() {
    live();
    assert(regular(root).isDirectory() && regular(book).isDirectory());
    repository(target);
    const seed=readRecord('base');
    assert.deepEqual(seed.files,manifest.scaffold);
    assert.deepEqual(seed.source,manifest.source);
    equal(seed.previousReceipt,null,'only first approved receiver is in scope');
    assert.match(seed.commit,/^[a-f0-9]{40}$/);
    equal(git(target,'show','-s','--format=%P',seed.commit),'','unapproved target history');
    equal(git(target,'rev-parse',seed.commit+'^{tree}'),seed.tree,'seed tree drift');
    return seed;
  }
  function preview(seed) {
    const diff={...delta({},sourceFiles(manifest)),unmapped:[]};
    reviewDelta(diff);
    return {source:manifest.source,tool:manifest.tool,previousReceipt:null,base:seed,
      request:digest({source:manifest.source,inputs:digest(manifest),tool:manifest.tool,base:seed.commit}),
      inputDigest:digest(manifest),name:manifest.name,version:manifest.version,diff,rows:manifest.rows};
  }
  function plan() {
    const seed=context();
    if (exists('pending') || exists('receipt')) throw Error('read back transaction before planning');
    baseline(target,manifest.scaffold,seed.commit);
    if(fs.existsSync(stage)) throw Error('build exists; inspect before proceeding');
    const p=preview(seed);
    if (exists('plan')) assert.deepEqual(readRecord('plan'),p);
    else saveRecord('plan',p);
    return {base:seed.commit,request:p.request,plan:digest(p),inputs:p.rows.length,tree:digest(sourceFiles(manifest))};
  }
  function approved(seed) {
    const p=readRecord('plan');
    assert.deepEqual(p,preview(seed),'input or target baseline changed');
    return p;
  }
  function build(expected) {
    const seed=context();
    const p=approved(seed);
    equal(digest(p),expected,'plan approval mismatch');
    assert(!exists('pending')&&!exists('receipt'),'inspect previous result');
    baseline(target,manifest.scaffold,seed.commit);
    fs.mkdirSync(stage);
    save(path.join(stage,'inputs.json'),manifest);
    for (const row of p.rows) {
      const file=path.join(stage,'source',row.path);
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,data[row.from],{flag:'wx'});
    }
    const fixed=seal(stage,compiler);
    equal(fixed.archive,manifest.archive,'immutable release byte mismatch');
    const lock=digest(fixed);
    const validation=standalone(stage,lock);
    live();
    baseline(target,manifest.scaffold,seed.commit);
    saveRecord('validation',{plan:expected,lock,validation});
    return validation;
  }
  function standalone(dir,lock) {
    // Run only a fresh copy of approved receiver infrastructure, outside both projects.
    const tmp=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'cm-receive-'));
    try {
      for(const [p,bytes] of Object.entries(scaffold)) fs.writeFileSync(path.join(tmp,p),bytes,{flag:'wx'});
      auditTree(manifest.scaffold,files(tmp));
      const result=execFileSync(process.execPath,['verify.mjs',dir,lock,compiler],{
        cwd:tmp,encoding:'utf8',timeout:180000,stdio:'pipe',
        env:{PATH:path.dirname(process.execPath),SystemRoot:process.env.SystemRoot||'',
          HOME:tmp,USERPROFILE:tmp,TEMP:tmp,TMP:tmp,TMPDIR:tmp}});
      return JSON.parse(result);
    } finally {fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3});}
  }
  function inspect(dir,lock) {
    assert(regular(dir).isDirectory());
    const bytes=read(path.join(dir,'fixed.json'));
    equal(hash(bytes),lock,'lock mismatch');
    const fixed=JSON.parse(bytes);
    equal(fixed.inputDigest,digest(manifest),'wrong approved manifest');
    equal(fixed.sourceTree,digest(sourceFiles(manifest)),'wrong source tree');
    assert.deepEqual(fixed.source,manifest.source);
    assert.deepEqual(fixed.scaffold,manifest.scaffold);
    assert.deepEqual(fixed.capabilities,manifest.capabilities);
    equal(fixed.archive,manifest.archive,'unapproved package digest');
    equal(fixed.name,manifest.name);
    equal(fixed.version,manifest.version);
    const dataFiles=files(dir);
    auditTree({...fixed.files,'fixed.json':lock},dataFiles);
    equal(dataFiles['core.tgz'],fixed.archive);
    equal(dataFiles['inputs.json'],fixed.inputDigest);
    assert.deepEqual(files(path.join(dir,'source')),sourceFiles(manifest));
    return {fixed,dataFiles,whole:{...manifest.scaffold,...Object.fromEntries(
      Object.entries(dataFiles).map(([file,h])=>[snapshot+'/'+file,h]))}};
  }
  function reconcile(lock) {
    const seed=context(), p=approved(seed);
    const pending=readRecord('pending');
    assert.equal(pending.lock,lock,'receipt lock mismatch');
    equal(pending.request,p.request,'unexpected request');
    assert.match(pending.controlHead,/^[a-f0-9]{40}$/);
    equal(git(web,'merge-base',pending.controlHead,head),pending.controlHead,'wrong control history');
    equal(pending.previous,seed.commit,'unknown predecessor');
    assert.match(pending.commit,/^[a-f0-9]{40}$/);
    if(repository(target)!==pending.commit) throw Error('unknown write or target advanced; inspect without retry');
    const {fixed,whole}=inspect(dest,lock);
    baseline(target,whole,pending.commit);
    equal(git(target,'show','-s','--format=%P',pending.commit),seed.commit,'wrong parent');
    equal(git(target,'rev-parse',pending.commit+'^{tree}'),pending.tree);
    equal(git(target,'show','-s','--format=%s',pending.commit),'Receive '+p.request+' '+lock);
    const validation=readRecord('validation');
    equal(validation.plan,digest(p));
    equal(validation.lock,lock);
    equal(validation.validation.lock,lock);
    equal(validation.validation.version,fixed.version);
    assert(validation.validation.reproducible && validation.validation.archive===fixed.archive);
    const receipt={schema:'cairn.receipt.v1',request:p.request,plan:digest(p),lock,
      source:p.source,tool:p.tool,controlHead:pending.controlHead,inventory:fixed.inputDigest,
      content:fixed.sourceTree,from:seed.commit,fromTree:seed.tree,to:pending.commit,toTree:pending.tree,
      name:fixed.name,version:fixed.version,archive:fixed.archive,tools:fixed.tools,
      offlineLock:fixed.files['package-lock.json'],consumption:validation.validation,capabilities:fixed.capabilities,
      previousReceipt:null,fallback:source,direction:'web-to-local',remote:false};
    if (exists('receipt')) {
      assert.deepEqual(readRecord('receipt'),receipt,'receipt drift');
      return {result:'unchanged',receipt};
    }
    assert.deepEqual(standalone(dest,lock),validation.validation,'target readback mismatch');
    live();
    baseline(target,whole,pending.commit);
    equal(repository(target),pending.commit,'target changed during recovery');
    saveRecord('receipt',receipt);
    return {result:'confirmed',receipt};
  }
  function accept(lock) {
    const seed=context(),p=approved(seed);
    if(exists('pending'))return reconcile(lock);
    assert(!exists('receipt'),'missing transaction evidence');
    baseline(target,manifest.scaffold,seed.commit);
    const {whole,dataFiles,fixed}=inspect(stage,lock);
    const evidence=readRecord('validation');
    equal(evidence.plan,digest(p));equal(evidence.lock,lock);
    assert.equal(evidence.validation.archive,fixed.archive);
    assert.equal(evidence.validation.reproducible,true);
    assert.deepEqual(standalone(stage,lock),evidence.validation,'independent acceptance failed');
    // Create Git objects using a separate index. Neither the branch nor the receiver
    // working files change until the durable intent has been recorded.
    const rootIndex=path.join(book,'prepared.index');
    assert(!fs.existsSync(rootIndex),'unresolved preparation');
    const extra={...env,GIT_INDEX_FILE:rootIndex};
    const index=(...args)=>parse(execFileSync('git',['-c','core.autocrlf=false','-c','core.hooksPath=/dev/null',...args],
      {cwd:target,env:extra,stdio:'pipe'}));
    index('read-tree','--empty');
    execFileSync('git',['-c','core.autocrlf=false','-c','core.hooksPath=/dev/null',
      '--git-dir='+path.join(target,'.git'),'--work-tree='+stage,'add','-f','--all'],
      {cwd:stage,env:extra,stdio:'pipe'});
    // A temporary index rooted at the source only. Graft that tree beneath the version.
    const contentTree=index('write-tree');
    index('read-tree',seed.commit);
    index('read-tree','--prefix='+snapshot+'/',contentTree);
    const tree=index('write-tree');
    assertCommitted(target,tree,whole);
    const commit=git(target,'commit-tree',tree,'-p',seed.commit,'-m','Receive '+p.request+' '+lock);
    live();
    baseline(target,manifest.scaffold,seed.commit);
    saveRecord('pending',{request:p.request,lock,previous:seed.commit,tree,commit,controlHead:head});
    fs.mkdirSync(dest);
    for(const file of Object.keys(dataFiles)) {
      const to=path.join(dest,file);
      fs.mkdirSync(path.dirname(to),{recursive:true});
      fs.copyFileSync(path.join(stage,file),to,fs.constants.COPYFILE_EXCL);
    }
    auditTree(whole,files(target,true));
    live();
    equal(repository(target),seed.commit,'receiver advanced');
    equal(git(target,'write-tree'),seed.tree,'unexpected index change');
    git(target,'add','-f','--',snapshot);
    equal(git(target,'write-tree'),tree,'unexpected prepared content');
    auditTree(whole,files(target,true));
    advance(target,commit,seed.commit);
    return reconcile(lock);
  }
  return {init,plan,build,accept,reconcile,target,stage,dest,record};
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [action,folder,expected]=process.argv.slice(2);
  assert(['init','plan','build','accept','reconcile'].includes(action)&&folder,'action and new local workspace required');
  if(!['init','plan'].includes(action))assert.match(expected||'',/^[a-f0-9]{64}$/);
  try {
    const task=local(folder);
    console.log(JSON.stringify(task[action](expected)));
  } catch(error) {
    console.error(JSON.stringify({action,reason:error.message,diff:error.diff||null}));
    process.exitCode=1;
  }
}
