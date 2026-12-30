import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {delta,reviewDelta,local,binding} from './sync.mjs';
import {encode,hash,scope,files} from './verify.mjs';

const git=(cwd,...args)=>execFileSync('git',['-c','core.hooksPath=/dev/null',...args],{cwd,encoding:'utf8'}).trim();
const read=p=>fs.readFileSync(p);
const change=(p,action)=>{
  const original=read(p);
  try {action(original);}
  finally {fs.writeFileSync(p,original);}
};
const tmp=fn=>{
  const dir=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'candidate-test-'));
  try {fn(path.join(dir,'sandbox'));}
  finally {fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});}
};
test('approved scope, unchanged host, forbidden removals, collisions, unmapped input and rename',()=>{
  const {manifest:m}=binding();
  for (const patch of [{version:'0.1.0-rc.1'}, {authority:'S11-3'}, {tool:{version:'1.0.0'}},
    ...[{authority:'web-0002'}, {sequence:2}, {commit:'0'.repeat(40)}].map(p=>({source:{...m.source,...p}}))])
    assert.throws(()=>scope({...m,...patch}));
  const same={a:'one',b:'two'};
  assert.deepEqual(delta(same,{...same}),{added:[],modified:[],removed:[],renamed:[]});
  const d=delta(same,{a:'other',c:'two',d:'three'});
  assert.deepEqual(d,{added:['d'],modified:['a'],removed:[],renamed:[{from:'b',to:'c'}]});
  assert.throws(()=>reviewDelta(d),/approval/);
  assert.throws(()=>reviewDelta(delta(same,{})),/approval/);
  assert.throws(()=>reviewDelta({...delta(same,same),unmapped:['audit.ts']}),/approval/);
  for(const bad of ['../x','/root.ts','packages/core/../p.ts','packages/core/con.ts',
    'packages/core/hidden.js','packages/core\\x.ts',m.rows[1].path.replace('.ts','').toUpperCase()
      .replace('PACKAGES/CORE/','packages/core/')+'.ts']) {
    const c=structuredClone(m);
    c.rows[0].from=c.rows[0].path=bad;
    c.rows[0].target='v'+c.version+'/source/'+bad;
    assert.throws(()=>scope(c));
  }
  for(const edit of [r=>r.permission='public',r=>r.from='other',r=>r.target='../other',r=>r.transform='inline']) {
    const c=structuredClone(m);edit(c.rows[0]);assert.throws(()=>scope(c));
  }
  assert.equal(m.capabilities.formalDelivery.enabled,false);
});
test('foreign commit and unconfirmed transaction never advance a local target',()=>tmp(root=>{
  const t=local(root),seed=t.init(),p=t.plan();
  fs.writeFileSync(t.record('pending'),encode({commit:'f'.repeat(40),previous:seed.commit,request:p.request,lock:'x',controlHead:git(process.cwd(),'rev-parse','HEAD')}));
  assert.throws(()=>t.accept('x'),/unknown write/);
  fs.unlinkSync(t.record('pending'));
  git(t.target,'-c','user.name=fixture','-c','user.email=test@invalid.example','-c','commit.gpgSign=false',
    'commit','--allow-empty','-m','unreviewed target');
  const after=git(t.target,'rev-parse','HEAD');
  assert.notEqual(after,seed.commit);
  assert.throws(()=>t.plan(),/advanced/);
  assert.equal(git(t.target,'rev-parse','HEAD'),after);
}));
test('real isolated build, receiver protection, exact package, conditional update, read-back and lost receipt',()=>tmp(root=>{
  const t=local(root),seed=t.init();
  const before=files(t.target,true);
  const plan=t.plan();
  assert.deepEqual(t.plan(),plan);
  assert.equal(fs.existsSync(t.stage),false);
  assert.deepEqual(files(t.target,true),before);
  const receiver=path.join(t.target,'verify.mjs');
  change(receiver,()=>{
    fs.appendFileSync(receiver,'\n// target injection\n');
    assert.throws(()=>t.build(plan.plan),/receiver drift/);
  });
  const extra=path.join(t.target,'other.ts');
  fs.writeFileSync(extra,'manual');
  assert.throws(()=>t.plan(),/other.ts/);
  assert.equal(read(extra).toString(),'manual');
  fs.unlinkSync(extra);
  assert.throws(()=>t.build('different'),/approval mismatch/);
  change(t.record('plan'),b=>{
    const p=JSON.parse(b);p.rows.pop();fs.writeFileSync(t.record('plan'),encode(p));
    assert.throws(()=>t.build(plan.plan),/baseline changed/);
  });
  const result=t.build(plan.plan);
  assert(result.reproducible && result.entries.length===9 && result.payload===205);
  assert.equal(result.archive,JSON.parse(read('.cairn/core-ownership.json')).archiveSha256);
  assert.equal(git(t.target,'rev-parse','HEAD'),seed.commit);
  assert.throws(()=>t.accept('0'.repeat(64)),/lock mismatch/);
  const archive=path.join(t.stage,'core.tgz');
  change(archive,()=>{
    fs.appendFileSync(archive,'changed');
    assert.throws(()=>t.accept(result.lock),/receiver drift/);
  });
  const injected=path.join(t.stage,'source','extra.ts');
  fs.writeFileSync(injected,'export const extra=0;');
  assert.throws(()=>t.accept(result.lock),/extra.ts/);
  fs.unlinkSync(injected);
  assert.deepEqual(files(t.target,true),before);
  const first=t.accept(result.lock);
  assert.equal(first.result,'confirmed');
  assert.equal(first.receipt.from,seed.commit);
  assert.equal(hash(read(path.join(t.dest,'core.tgz'))),result.archive);
  assert.equal(t.accept(result.lock).result,'unchanged');
  fs.unlinkSync(t.record('receipt'));
  assert.deepEqual(t.reconcile(result.lock),first);
  const firstRow=JSON.parse(read(t.record('plan'))).rows[0];
  const p=path.join(t.dest,'source',firstRow.path);
  change(p,()=>{
    fs.appendFileSync(p,'// hand edit');
    assert.throws(()=>t.accept(result.lock),/receiver drift/);
    assert.match(read(p).toString(),/hand edit/);
  });
  assert.equal(t.reconcile(result.lock).result,'unchanged');
  assert.equal(git(t.target,'rev-list','--count','HEAD'),'2');
  assert.equal(git(t.target,'remote'),'');
  console.log('fixed candidate verification',JSON.stringify(result));
}));
