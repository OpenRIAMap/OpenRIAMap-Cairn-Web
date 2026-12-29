import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {paired} from '../assemble-validation.mjs';
import {root} from './install.mjs';
import {adapter} from './adapter.mjs';
import {kernelName} from './assemble.mjs';

// Execute the real host-side suites through the same installed public exports.
export async function exercise(pkg, folder, dir) {
  const keys=new Set();
  const ref=path.join(folder,'c28-reference.mjs');
  const {production,current}=await paired();
  const old=path.join(folder,'c27-reference.mjs');
  fs.writeFileSync(old,production.get(kernelName),{flag:'wx'});
  fs.writeFileSync(ref,current.get(kernelName),{flag:'wx'});
  const checks=['core-configuration','core-data-view','core-workflow','core-display','core-navigation','studio-core','compare'];
  for(const name of checks) {
    const used={};
    const entry=name==='compare'?'scripts/ria/trial/compare.mjs':'scripts/config-tools/test-'+name+'.ts';
    const outfile=path.join(folder,name+'.mjs');
    await build({entryPoints:[entry],platform:'node',target:'node24',format:'esm',
      bundle:true,packages:'external',outfile,plugins:[adapter(pkg,used)],alias:{'@':path.resolve(root,'src')}});
    const output=execFileSync(process.execPath,[outfile,path.join(dir,kernelName),
      old,ref],{encoding:'utf8',stdio:'pipe',timeout:120000});
    for(const k of Object.values(used)) if(k!=='ria-retained') keys.add(k);
    console.log(name,output.trim().slice(-1250));
  }
  assert.deepEqual([...keys].sort(),[...pkg.entries.keys()].sort());
  console.log('Trial host coverage',JSON.stringify([...keys].sort()));
}
