// Read-only preflight. No installed modules or candidate imports are required in plan.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const statePath='.cairn/core-ownership.json';
export const inventoryPath='.cairn/core-inputs.json';
export const guarded=[statePath,inventoryPath,'scripts/ci/core-trust.mjs','scripts/ci/core-boundary.mjs',
  'scripts/ci/core-boundary.test.mjs','scripts/ci/core-consumer.test.mjs'];
const original='1ca8b18b6b8857047c79ba13c17b532216b42675';
const normalize=text=>text.replaceAll('\r\n','\n');
export const digest=text=>createHash('sha256').update(normalize(text)).digest('hex');
const read=path=>normalize(readFileSync(path,'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trimEnd();
export function authorize(state,repo,manifestText) {
  if (!state || state.schema!=='cairnmap.core-ownership.v1' || state.decision!=='V09'
    || state.sequence!==1 || state.handover!=='web-0001' || state.previous!==null
    || state.phase!=='web' || state.owner!=='Web' || state.scope!=='internal-only'
    || state.direction!=='none' || state.authority!=='S11-2' || state.branch!=='main'
    || state.repository!=='OpenRIAMap/OpenRIAMap-Cairn-Web' || repo!==state.repository
    || state.base!==original || !Array.isArray(state.targets) || state.targets.length
    || state.manifest!==inventoryPath || state.manifestSha256!==digest(manifestText))
    throw Error('untrusted or frozen Core ownership');
}
export function compareControls(expected,actual) {
  for (const p of guarded) if (!expected[p] || normalize(expected[p])!==normalize(actual[p]))
    throw Error('Core governance drift: '+p);
}
export function preflight(base) {
  const info=JSON.parse(read(statePath));
  const repo=process.env.GITHUB_REPOSITORY || git('remote','get-url','origin')
    .replace(/^.*github\.com[/:]/,'').replace(/\.git$/,'');
  authorize(info,repo,read(inventoryPath));
  if (!/^[0-9a-f]{40}$/.test(base)) throw Error('missing trusted base');
  let ref=base;
  // First introduction only: require a separate governance commit immediately after
  // the recorded main. A second rollout cannot re-bootstrap against a later main.
  if (base===original) {
    const history=git('rev-list','--reverse','--ancestry-path',original+'..HEAD','--',statePath);
    ref=history.split('\n')[0];
    if (!/^[0-9a-f]{40}$/.test(ref) || git('rev-parse',ref+'^')!==original)
      throw Error('missing separate governance bootstrap');
    const files=git('diff','--name-only',original,ref).split('\n');
    if(files.some(f=>!guarded.includes(f)&&!['AGENTS.md','.ci/modules.json','scripts/ci/ci.mjs','scripts/ci/ci.test.mjs','.github/workflows/config-v32.yml'].includes(f)))
      throw Error('bootstrap must not carry business changes');
  }
  const map=load=>Object.fromEntries(guarded.map(p=>[p,load(p)]));
  compareControls(map(p=>execFileSync('git',['show',ref+':'+p],{encoding:'utf8'})),map(read));
  console.log('Core governance verified at',ref,info.handover);
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) preflight(process.argv[2]);
