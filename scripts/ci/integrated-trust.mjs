// This approval is additive and confined to the integrated RIA distribution.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const before = 'ea0e389a6754b6f35fa6ed5f6c62d67e0dcd5b70';
const main = '1ca8b18b6b8857047c79ba13c17b532216b42675';
const grant = '.cairn/ria-integrated.json';
const self = 'scripts/ci/integrated-trust.mjs';
const git = (...args) => execFileSync('git', args, { encoding:'utf8', maxBuffer: 8 << 20 }).trimEnd();
const digest = b => createHash('sha256').update(b).digest('hex');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');
export function authorize(bytes, repo, owner, inputs) {
  if (digest(bytes) !== '6536165d88ab08caae4277d6a7de23750766b1116929f2564710f4b8ac556f58' || repo !== 'OpenRIAMap/OpenRIAMap-Cairn-Web'
      || digest(owner) !== JSON.parse(bytes).authority || digest(inputs) !== JSON.parse(owner).manifestSha256)
    throw Error('unapproved RIA integration');
}
export function verify(base, ref) {
  if (![base,ref].every(v => /^[0-9a-f]{40}$/.test(v)) ||
      git('show','-s','--format=%P',ref) !== before ||
      git('merge-base',ref,'HEAD') !== ref ||
      (base !== main && git('merge-base',ref,base)!==ref))
    throw Error('untrusted integration parent');
  const files = git('diff','--name-only',before,ref).split('\n');
  if (files.length !== 3 || files.some(f=>![grant,self,'AGENTS.md'].includes(f)))
    throw Error('unexpected integration control change');
  for (const f of [grant,self,'.cairn/core-local-trust.json']) {
    if (git('show',ref+':'+f)+'\n' !== read(f)) throw Error('control drift: '+f);
  }
  const repo = process.env.GITHUB_REPOSITORY || git('remote','get-url','origin').replace(/^.*github\.com[/:]/,'').replace(/\.git$/,'');
  const inventory = read('.cairn/core-inputs.json');
  authorize(read(grant),repo,read('.cairn/core-ownership.json'),inventory);
  const inputs = JSON.parse(inventory).inputs;
  const source = JSON.parse(read(grant)).source;
  if (inputs.length!==102 || git('diff','--name-only',source,'--',...inputs))
    throw Error('RIA assembly requires the reviewed Web sources');
  console.log('Verified integrated RIA build only',ref,inputs.length);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) verify(...process.argv.slice(2));
