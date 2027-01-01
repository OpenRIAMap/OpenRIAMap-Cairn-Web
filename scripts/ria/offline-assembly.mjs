// Verify a project-only installation. Never accepts the integrated or rc.2 source tree.
// Host scope digest is supplied outside the consumer. This cannot replace an adoption lock.
import assert from 'node:assert/strict';
import {build,version} from 'esbuild';
import {createHash} from 'node:crypto';
import {isBuiltin} from 'node:module';
import {existsSync,mkdirSync,realpathSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

const root=realpathSync(process.cwd());
const hash=b=>createHash('sha256').update(b).digest('hex');
const bytes=obj=>Buffer.from(JSON.stringify(obj,null,2)+'\n');
const home=dirname(root);
assert(!existsSync(join(root,'packages')),'requires an isolated package-only host');
const parent=resolve(home,'scope.json');
const text=readFileSync(parent);
assert.equal(hash(text),process.argv[3]);
const scope=JSON.parse(text);
assert.equal(scope.format,'ria-offline/1');
assert.equal(scope.onlyLocal,true);
assert.equal(scope.removed.length,152);
assert.equal(new Set(scope.removed).size,152);
for(const key of [...scope.removed,'packages','.git','scripts/ria/trial','scripts/ria/frozen'])assert(!existsSync(join(root,key)),key);
const target=resolve(process.argv[2]);
assert.equal(dirname(target),home);
assert(!existsSync(target));
const get=key=>{
  assert(!key.startsWith('/')&&!key.includes('\\')&&!key.split('/').some(k=>!k||k==='.'||k==='..'||k.includes(':')));
  const file=join(root,key);
  assert.equal(realpathSync(file),file);
  const data=readFileSync(file);
  if(!key.startsWith('node_modules/'))assert.equal(hash(data),key==='package-lock.json'?scope.lock:
    key==='package.json'?scope.host:scope.sources[key],key);
  return data;
};
const json=key=>JSON.parse(get(key));
const name='@cairn-local/core';
const dep='node_modules/'+name+'/';
const installed=json(dep+'package.json');
assert.equal(installed.version,scope.package);
assert.equal(installed.private,true);
assert.equal(installed.name,name);
assert.equal(Object.keys(installed.exports).length,9);
const receipt=readFileSync(join(home,'package-manifest.json'));
assert.equal(hash(receipt),scope.packageReceipt);
const verified=JSON.parse(receipt);
assert.equal(verified.rev,scope.packageSource);
assert.equal(verified.sha256,scope.sha256);
for(const [path,digest] of Object.entries(verified.files))assert.equal(hash(get(dep+path)),digest,path);
const pkg=json('package.json');
const lock=json('package-lock.json').packages[dep.slice(0,-1)];
assert.equal(lock.version,scope.package);
assert.equal(lock.resolved,pkg.dependencies[name]);
assert(lock.resolved.startsWith('file:'));
assert.equal(lock.resolved,'file:'+verified.archive);
const archive=readFileSync(join(root,verified.archive));
assert.equal(hash(archive),scope.sha256);
assert.equal('sha512-'+createHash('sha512').update(archive).digest('base64'),lock.integrity);
assert.deepEqual(pkg.imports,scope.entries);
for(const entry of Object.keys(installed.exports))assert.equal(pkg.imports['#cairn'+entry.slice(1)],name+entry.slice(1));
const ref=json('scripts/ria/production.lock.json');
assert.equal(ref.esbuild,version);
assert.equal(ref.rulesVersion,'cairnmap-c28-production-1');
const input='scripts/config-tools/production-entry.ts';
const auditPath='src/core/audit/contributionContract.mjs';
const res=await build({absWorkingDir:root,entryPoints:[input],outfile:'r11-validation.mjs',bundle:true,
  format:'esm',preserveSymlinks:true,platform:'node',target:'node20',packages:'bundle',metafile:true,write:false,
  alias:{'@':resolve(root,'src')}});
const outputs=Object.values(res.metafile.outputs);
assert.equal(outputs.length,1);
assert(!res.warnings.length&&outputs[0].imports.every(x=>isBuiltin(x.path)));
const sources={};
for(const path of Object.keys(res.metafile.inputs).sort()){
  assert(!/^(react|react-dom|zustand|leaflet)$/.test(path.split('/')[1]));
  if(path.startsWith(dep))assert(path.startsWith(dep+'modules/')&&verified.files[path.slice(dep.length)],path);
  sources[path]=hash(get(path));
}
const modules=Object.keys(sources).filter(key=>key.startsWith(dep));
assert(modules.length>0);
assert.equal(Object.keys(ref.projectInputs).length,4);
for(const {path,sha256} of Object.values(ref.projectInputs))assert.equal(sources[path],sha256,path);
const validator=Buffer.from(res.outputFiles[0].contents);
const manifest=bytes({schemaVersion:'cairnmap.validation-kernel.v1',rulesVersion:ref.rulesVersion,
  sha256:hash(validator),sourceTextEol:'LF',sources});
const audit=get(auditPath);
assert.equal(sources[auditPath],hash(audit));
const auditMeta=bytes({schemaVersion:'ria-contribution-audit-source.v1',rulesVersion:ref.auditRulesVersion,
  source:'OpenRIAMap-Cairn-Web/'+auditPath,sha256:hash(audit)});
assert.equal(hash(auditMeta),ref.auditManifestSha256);
const release={schemaVersion:'ria.local-rehearsal/1',scope:'package-only',deployable:false,
  projectId:ref.projectId,projectInputs:ref.projectInputs,
  core:{name,version:installed.version,archive:scope.sha256,manifest:scope.packageReceipt,source:scope.packageSource},
  build:{entry:input,source:scope.base,assembler:hash(get('scripts/ria/offline-assembly.mjs')),scope:hash(text),
    lockSha256:scope.lock,esbuild:version,target:'node20',inputCount:Object.keys(sources).length,coreInputs:modules.length},
  validator:{rulesVersion:ref.rulesVersion,sha256:hash(validator),manifestSha256:hash(manifest)},
  audit:{rulesVersion:ref.auditRulesVersion,sha256:hash(audit),manifestSha256:hash(auditMeta)}};
mkdirSync(target);
for(const [key,data] of [
  ['configuration-r11/r11-validation.mjs',validator],['configuration-r11/manifest.json',manifest],
  ['contribution-audit/contributionContract.mjs',audit],['contribution-audit/manifest.json',auditMeta],
  ['ria-validation.json',bytes(release)]]){
  const file=join(target,key);
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,data,{flag:'wx'});
}
console.log(JSON.stringify({localValidation:hash(bytes(release)),...release.build,...release.validator}));
