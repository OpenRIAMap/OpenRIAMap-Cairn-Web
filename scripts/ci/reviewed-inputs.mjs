// Separate local technical approval. No receiver, consumer or ownership changes.
// The planning job pins this file and the exact LF source review independently.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmdirSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';

export const baseline='8317fc743420ab99755c66f4231f231f77bdbd6f';
const grant='5e7a126211d1d32b6021f493b8f8d1b35007ece7';
const ledger='.cairn/local-review.json';
const self='scripts/ci/reviewed-inputs.mjs';
const old='scripts/ci/integrated-trust.mjs';
const git=(...args)=>execFileSync('git',['-c','core.hooksPath=/dev/null',...args],{
  encoding:'utf8',maxBuffer:16<<20,stdio:['ignore','pipe','inherit']}).trimEnd();
const hash=text=>createHash('sha256').update(text).digest('hex');
function read(file) {
  if(lstatSync(file).isSymbolicLink()||realpathSync(file)!==resolve(file))throw Error('redirected review input '+file);
  return readFileSync(file,'utf8').replaceAll('\r\n','\n');
}
function requireThat(ok,what){if(!ok)throw Error('Core review mismatch: '+what);}
const ancestor=(a,b)=>git('merge-base',a,b)===a;
export function verifyList(info,inputs,load){
  requireThat(info.format==='web.local-review/1' && info.base===baseline &&
    info.handover==='web-0003' && info.owner==='Web' && info.decision==='V09' &&
    info.stage==='250-v1.1' && info.scope==='local-only' && info.transfer===false &&
    info.publish===false && info.deploy===false && info.adopt===false,'scope');
  requireThat(inputs.length===102 && new Set(inputs).size===102 &&
    JSON.stringify(Object.keys(info.files))===JSON.stringify(inputs),'inventory');
  for(const file of inputs)requireThat(hash(load(file))===info.files[file],file);
}

// Use the unchanged rc.2 tooling only against its own historical sources.
// A failed or dirty checkout is retained for diagnosis, never forcibly removed.
function replay(legacy){
  const parent=resolve('.ci-results');
  mkdirSync(parent,{recursive:true});
  requireThat(realpathSync(parent)===parent,'output');
  const home=mkdtempSync(join(parent,'review-'));
  const cwd=join(home,'base');
  git('-c','core.autocrlf=false','-c','core.eol=lf','worktree','add','-q','--detach',cwd,baseline);
  const run=(...args)=>execFileSync(process.execPath,args,{cwd,stdio:'inherit'});
  try{
    run(old,baseline,grant);
    if(legacy)run('--test','--test-isolation=none','scripts/ci/candidate/sync.test.mjs');
  }finally{
    requireThat(dirname(cwd)===home && realpathSync(cwd)===cwd &&
      git('-C',cwd,'rev-parse','HEAD')===baseline,'temporary worktree');
    git('worktree','remove','--',cwd);
    rmdirSync(home);
  }
}
export async function verify(base,scriptHash,ledgerHash,legacy=false) {
  requireThat(/^[0-9a-f]{40}$/.test(base)&&ancestor(baseline,base)&&ancestor(base,'HEAD'),'base and HEAD');
  requireThat(hash(read(self))===scriptHash && hash(read(ledger))===ledgerHash,'control pins');
  const controls=['.cairn/core-ownership.json','.cairn/core-inputs.json','.cairn/core-local-trust.json',
    '.cairn/ria-integrated.json',old,'scripts/ci/core-trust.mjs'];
  for(const f of controls)requireThat(read(f)===git('show',baseline+':'+f)+'\n',f);
  const trust=await import(pathToFileURL(resolve('scripts/ci/core-trust.mjs')));
  trust.preflight(base);
  const inputs=JSON.parse(read(controls[1])).inputs;
  const snapshot=JSON.parse(read(ledger));
  requireThat(!git('diff','--name-only',trust.source,baseline,'--',...inputs),'historical sources');
  verifyList(snapshot,inputs,read);
  requireThat(!git('diff','--name-only','HEAD','--',...inputs,self,ledger,...controls),'uncommitted inputs');
  replay(legacy);
  console.log('Local source review',snapshot.stage,snapshot.handover,inputs.length,ledgerHash);
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[2]==='legacy'){
    const pins=JSON.parse(read('scripts/ci/reviewed-pins.json'));
    await verify(baseline,pins.tool,pins.inputs,true);
  }else await verify(...process.argv.slice(2));
}
