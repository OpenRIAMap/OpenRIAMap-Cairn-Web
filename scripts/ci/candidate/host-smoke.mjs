// Copied to an empty host. It is intentionally unable to import a Web implementation.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {exercise} from './assemble.mjs';
const require=createRequire(import.meta.url);
const entries=['foundation','configuration','data','dataSourceSelection','display','workflow','navigation','studio-core','format'];
const base=realpathSync(resolve('node_modules/@cairn-local/core'))+sep;
const pkg=JSON.parse(readFileSync(base+'package.json'));
assert.equal(pkg.name,'@cairn-local/core');
assert.equal(pkg.private,true);
assert.equal(pkg.sideEffects,false);
assert.equal(JSON.parse(readFileSync(base+'modules/package.json')).sideEffects,false);
assert.deepEqual(Object.keys(pkg.exports).sort(),entries.map(k=>'./'+k).sort());
assert(!pkg.dependencies && !pkg.scripts && !pkg.devDependencies);
const esm={},cjs={},counts={};
for(const k of entries){
  const id=pkg.name+'/'+k;
  assert.ok(realpathSync(require.resolve(id)).startsWith(base));
  esm[k]=await import(id);
  cjs[k]=require(id);
  const keys=Object.keys(cjs[k]).sort();
  assert.deepEqual(Object.keys(esm[k]).sort(),keys);
  for(const key of keys)assert.equal(cjs[k][key],esm[k][key]);
  counts[k]=keys.length;
}
for(const suffix of ['','/package.json','/internal','/navigation/route','/lib/src/core/navigation/crossNetwork.js']){
  const denied=pkg.name+suffix;
  assert.throws(()=>require(denied),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
  await assert.rejects(import(denied),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
}
for(const name of ['react','@cairn-local/isolated','typescript']){
  assert.throws(()=>require.resolve(name),{code:'MODULE_NOT_FOUND'});
}
for(const hidden of ['journeyGraph','solveJourney','journeyTotal'])assert(!Object.hasOwn(esm.navigation,hidden));
assert.equal(typeof esm.navigation.planJourney,'function');
const first=await exercise(esm),second=await exercise(cjs);
assert.equal(first.point,second.point);
assert.equal(first.configSha256,second.configSha256);
assert.equal(Object.keys(first.proof).length,36);
assert.deepEqual(Object.keys(first.proof).sort(),Object.keys(second.proof).sort());
for(const name of Object.keys(require.cache))assert(realpathSync(name).startsWith(base));
console.log(JSON.stringify({version:pkg.version,counts,first,second}));
