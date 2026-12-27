// Read-only preflight. No installed modules or candidate imports are required in plan.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const statePath='.cairn/core-ownership.json';
export const inventoryPath='.cairn/core-inputs.json';
export const guarded=[statePath,inventoryPath,'scripts/ci/core-trust.mjs','scripts/ci/core-boundary.mjs',
  'scripts/ci/core-boundary.test.mjs','scripts/ci/core-consumer.test.mjs','scripts/ci/core-host.cjs',
  ...['AGENTS.md','verify.mjs','sync.mjs','sync.test.mjs'].map(name=>'scripts/ci/candidate/'+name)];
const original='1ca8b18b6b8857047c79ba13c17b532216b42675';
export const source='06513a78aa069aac93896f9c54ab16f5bcd1706c';
const normalize=text=>text.replaceAll('\r\n','\n');
export const digest=text=>createHash('sha256').update(normalize(text)).digest('hex');
const read=path=>normalize(readFileSync(path,'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trimEnd();
export function authorize(state,repo,manifestText) {
  if (!state || state.schema!=='cairnmap.core-ownership.v1' || state.decision!=='V09'
    || state.sequence!==2 || state.handover!=='web-0002' || state.previous!=='b014a88d086570cea1d356c47fad284ad9119c077f4b66ba391a8f12283dfd0d'
    || state.sourceCommit!==source || state.approval?.approvedSource!==source
    || state.toolVersion!=='1.0.0' || state.packageName!=='@cairn-local/core' || state.version!=='0.1.0-rc.1'
    || state.archiveSha256!=='e70cb4d3b219bfef26306b6cac8b279dde422238de15b763b7d41c248c26e2b3'
    || state.phase!=='web' || state.owner!=='Web' || state.scope!=='internal-only'
    || state.direction!=='web-to-local' || state.authority!=='S11-3' || state.branch!=='main'
    || state.repository!=='OpenRIAMap/OpenRIAMap-Cairn-Web' || repo!==state.repository
    || state.base!==original || !Array.isArray(state.targets) || state.targets.length!==1 || state.targets[0]!=='local-isolated-receiver'
    || state.manifestSha256!=='2f2dad641966d96a7563b2bdbfeeda49a02ef22537ce20691ef8aaabca04427a' || state.manifest!==inventoryPath || state.manifestSha256!==digest(manifestText))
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
  // The separately reviewed S11-2 tree remains the only input. No application
  // changes may ride on the initial local-only governance transition.
  if (base===original || base===source) {
    ref=git('rev-list','--reverse','--ancestry-path',source+'..HEAD','--',statePath).split('\n')[0];
    if (!/^[0-9a-f]{40}$/.test(ref) || git('show','-s','--format=%P',ref)!==source)
      throw Error('missing separate governance transition');
    const files=git('diff','--name-only',source,ref).split('\n');
    if(files.some(f=>!guarded.includes(f)&&!['AGENTS.md','.ci/modules.json','scripts/ci/ci.test.mjs'].includes(f)))
      throw Error('governance cannot carry business changes');
  }
  if (digest(git('show',source+':'+statePath)+'\n')!==info.previous) throw Error('invalid predecessor');
  const map=load=>Object.fromEntries(guarded.map(p=>[p,load(p)]));
  compareControls(map(p=>execFileSync('git',['show',ref+':'+p],{encoding:'utf8'})),map(read));
  console.log('Core governance verified at',ref,info.handover);
  return ref;
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) preflight(process.argv[2]);
