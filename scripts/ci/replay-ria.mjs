// Run the original rc.2 trial against its own exact Web revision. Never relax the
// old source lock or route current application calls through its retained files.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, realpathSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';

const base='8317fc743420ab99755c66f4231f231f77bdbd6f';
const test='scripts/ria/trial/trial.test.mjs';
assert.equal(process.argv[2],test);
const git=(...args)=>execFileSync('git',['-c','core.hooksPath=/dev/null','-c','core.longpaths=true',...args],
  {encoding:'utf8',stdio:['ignore','pipe','inherit']}).trimEnd();
assert.equal(git('merge-base',base,'HEAD'),base);
for(const asset of ['scripts/ria/trial','package-lock.json']){
  assert.equal(git('rev-parse','HEAD:'+asset),git('rev-parse',base+':'+asset),'review historical trial changes first: '+asset);
}
const npm=['node_modules/npm/bin/npm-cli.js','../lib/node_modules/npm/bin/npm-cli.js']
  .map(k=>join(dirname(process.execPath),k)).find(existsSync);
assert(npm,'Node with npm is required');
const parent=realpathSync.native(tmpdir());
const home=mkdtempSync(join(parent,'rc2-'));
const cwd=join(home,'web');
git('-c','core.autocrlf=false','-c','core.eol=lf','worktree','add','-q','--detach',cwd,base);
try{
  const env={...process.env,TEMP:home,TMP:home,TMPDIR:home};
  const run=(...args)=>execFileSync(process.execPath,args,{cwd,env,stdio:'inherit'});
  // The preceding package install populated the cache from the identical lock.
  run(npm,'ci','--offline','--ignore-scripts','--no-audit','--no-fund');
  run('--test','--test-isolation=none',test);
  console.log('Verified original RIA trial at',base);
}finally{
  assert.equal(realpathSync(cwd),cwd);
  assert.equal(dirname(cwd),home);
  assert.equal(git('-C',cwd,'rev-parse','HEAD'),base);
  git('worktree','remove','--',cwd);
  assert.equal(realpathSync.native(home),home);
  assert.equal(dirname(home),parent);
  rmSync(home,{recursive:true,maxRetries:3});
}
