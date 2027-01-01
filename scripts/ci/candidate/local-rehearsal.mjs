// Local technical build only. No release, activation, remote or writer change.
// Supply --retain to keep an independently verifiable archive and lock for offline host checks.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,dirname,resolve,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync,realpathSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {checkImports} from './imports.mjs';
import {verifyList} from '../reviewed-inputs.mjs';

const require=createRequire(import.meta.url);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=value=>JSON.stringify(value,null,2)+'\n';
const read=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n');
const get=f=>JSON.parse(read(f));
const write=(dir,f,data)=>{
  const file=join(dir,f);
  assert(resolve(file).startsWith(realpathSync(dir)+sep));
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,data,{flag:'wx'});
};
const git=(...args)=>execFileSync('git',['-c','core.safecrlf=false',...args],{encoding:'utf8',maxBuffer:32<<20}).trimEnd();
const scan=dir=>{
  const rows={};
  for(const p of readdirSync(dir,{recursive:true}).sort()){
    const f=join(dir,p);
    const info=lstatSync(f);
    assert(!info.isSymbolicLink());
    if(info.isFile())rows[p.replaceAll('\\','/')]=hash(readFileSync(f));
  }
  return rows;
};
const src='scripts/ci/candidate/';
const tools=[src+'local-rehearsal.mjs',src+'host-smoke.mjs',src+'imports.mjs',
  'scripts/ci/core-host.cjs','scripts/ci/reviewed-inputs.mjs','scripts/ci/reviewed-pins.json',
  'scripts/samples/moon/assemble.mjs','scripts/samples/moon/record-set.json'];
const source='8317fc743420ab99755c66f4231f231f77bdbd6f';
const controls=['.cairn/core-ownership.json','.cairn/core-inputs.json','.cairn/core-local-trust.json'];
const control=get(controls[0]),list=get(controls[1]),ledger=get('.cairn/local-review.json');
const pins=get('scripts/ci/reviewed-pins.json');
assert.equal(control.handover,'web-0003');
assert.equal(hash(read(controls[1])),control.manifestSha256);
assert.equal(control.sequence,3);
assert.equal(git('merge-base',source,'HEAD'),source);
assert.equal(control.owner,'Web');
assert.equal(control.decision,'V09');
assert.equal(control.packageName,'@cairn-local/core');
assert.equal(ledger.base,source);
assert.equal(hash(read('.cairn/local-review.json')),pins.inputs);
assert.equal(hash(read('scripts/ci/reviewed-inputs.mjs')),pins.tool);
const trustSet=[...controls,...tools,'.cairn/local-review.json',...list.inputs,'package.json','package-lock.json'];
assert.equal(git('status','--porcelain','--',...trustSet),'','uncommitted package input');
for(const f of controls)assert.equal(read(f),git('show',source+':'+f)+'\n');
for(const f of trustSet)assert.equal(realpathSync(f),resolve(f));
verifyList(ledger,list.inputs,read);
assert.equal(Object.values(list.entries).length,9);
assert(Object.values(list.entries).every(f=>list.inputs.includes(f)));
const uses=checkImports(list);
const rev=git('log','-1','--format=%H','--',...trustSet);
const tsroot=dirname(require.resolve('typescript/package.json'));
const compiler=get(join(tsroot,'package.json')).version;
assert.equal(compiler,'5.6.3');
const npm=[join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),
  resolve(dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js')].find(existsSync);
assert(npm);
const home=mkdtempSync(join(realpathSync(tmpdir()),'b250-'));
const removeGenerated=folder=>{
  const path=realpathSync(folder);
  assert.equal(path,resolve(folder));
  assert(path===home||path===join(home,'producer'));
  assert.equal(dirname(home),realpathSync(tmpdir()));
  rmSync(path,{recursive:true,force:true,maxRetries:3});
};
const env={PATH:dirname(process.execPath),SystemRoot:process.env.SystemRoot||'',TMP:home,TEMP:home,TMPDIR:home,
  HOME:home,USERPROFILE:home,npm_config_cache:join(home,'cache'),npm_config_userconfig:join(home,'clean.npmrc'),
  npm_config_offline:'true',npm_config_ignore_scripts:'true',npm_config_fund:'false',npm_config_audit:'false',
  npm_config_update_notifier:'false'};
const node=(cwd,...args)=>{
  try{return execFileSync(process.execPath,args,{cwd,env,timeout:85000,maxBuffer:8<<20,encoding:'utf8'}).trim();}
  catch(e){console.error(e.stdout);throw e;}
};
const put=(folder,file,value)=>write(folder,file,bytes(value));
const make=name=>{const p=join(home,name);mkdirSync(p);return p;};
const sourceLock={source:rev,authority:control.handover,ledger:pins.inputs,inventory:hash(read(controls[1])),
  files:ledger.files,tools:Object.fromEntries(tools.map(f=>[f,hash(read(f))])),
  toolchain:{node:process.version,npm:node(home,npm,'--version'),typescript:compiler,tsc:hash(readFileSync(join(tsroot,'lib/tsc.js')))}};
const name=control.packageName;
const version='0.1.0-rc.3.b250.'+'h'+hash(bytes(sourceLock)).slice(0,16);
const options={strict:true,target:'ES2022',module:'Node16',moduleResolution:'Node16',lib:['ES2022'],
  types:[],skipLibCheck:false,newLine:'lf'};
const run=()=>{
  const tool=make('tsc');
  for(const f of readdirSync(join(tsroot,'lib'))){
    if(/^(?:tsc\.js|lib[.\w]*\.d\.ts)$/.test(f))write(tool,f,readFileSync(join(tsroot,'lib',f)));
  }
  const tsc=dir=>node(dir,join(tool,'tsc.js'),'-p','.');
  const producer=make('producer');
  for(const f of list.inputs)write(producer,f,read(f));
  assert.deepEqual(scan(producer),ledger.files);
  const entries=Object.entries(list.entries);
  const exports=Object.fromEntries(entries.map(([key,f])=>{
    const stem='./lib/'+f.slice(0,-3);
    return ['./'+key,{types:stem+'.d.ts',module:'./modules/'+f.slice(0,-3)+'.js',import:'./esm/'+key+'.mjs',require:stem+'.js',default:stem+'.js'}];
  }));
  put(producer,'package.json',{name,version,private:true,type:'commonjs',sideEffects:false,exports,files:['lib','esm','modules']});
  put(producer,'tsconfig.json',{compilerOptions:{...options,rootDir:'.',outDir:'lib',declaration:true},files:list.inputs});
  tsc(producer);
  // Separate statically linked output for bundlers. No host aliases or sources.
  // Node's ESM loader and require still share the same module instances.
  // The reviewed 102 modules are importable independently. No module registers a host.
  put(producer,'modules/package.json',{type:'module',sideEffects:false});
  put(producer,'tsconfig.bundle.json',{compilerOptions:{...options,module:'ESNext',moduleResolution:'Bundler',
    rootDir:'.',outDir:'modules',declaration:false},files:list.inputs});
  node(producer,join(tool,'tsc.js'),'-p','tsconfig.bundle.json');
  // Both module systems refer to one set of instances, including weak identity bindings.
  for(const [key] of entries){
    const file=exports['./'+key].require;
    const keys=JSON.parse(node(producer,'-p',"JSON.stringify(Object.keys(require("+JSON.stringify(file)+")).sort())"));
    assert(keys.every(k=>/^[A-Za-z_$][\w$]*$/.test(k)));
    write(producer,'esm/'+key+'.mjs',"import api from '."+file+"';\n"+
      keys.map(k=>'export const '+k+'=api.'+k+';\n').join(''));
  }
  const expected={...Object.fromEntries(['lib','esm','modules'].flatMap(d=>Object.entries(scan(join(producer,d))).map(([k,v])=>[d+'/'+k,v]))),
    'package.json':hash(readFileSync(join(producer,'package.json')))};
  assert.equal(Object.keys(expected).length,list.inputs.length*3+entries.length+2);
  const [pack]=JSON.parse(node(producer,npm,'pack','--offline','--ignore-scripts','--json'));
  assert.deepEqual(pack.files.map(f=>f.path).sort(),Object.keys(expected).sort());
  const tgz=readFileSync(join(producer,pack.filename));
  removeGenerated(producer);
  const host=make('consumer');
  write(host,pack.filename,tgz);
  put(host,'package.json',{name:'offline-rehearsal',version:'0.0.0',private:true,
    imports:Object.fromEntries(entries.map(([key])=>['#cairn/'+key,name+'/'+key])),
    dependencies:{[name]:'file:./'+pack.filename}});
  node(host,npm,'install','--offline','--ignore-scripts','--no-audit','--no-fund');
  const lock=get(join(host,'package-lock.json'));
  assert.equal(lock.packages['node_modules/'+name].integrity,pack.integrity);
  assert.deepEqual(Object.keys(lock.packages).sort(),['','node_modules/'+name]);
  assert.deepEqual(scan(join(host,'node_modules',name)),expected);
  for(const [key,f] of entries){
    const item=get(join(host,'node_modules',name,'package.json')).exports['./'+key];
    assert.equal(item.module,'./modules/'+f.slice(0,-3)+'.js');
    assert.ok(expected[item.module.slice(2)]&&expected[item.types.slice(2)]);
  }
  const probe=entries.map(([k],i)=>"import * as api"+i+" from '"+name+"/"+k+"'; void api"+i+";").join('\n')+
    "\n// @ts-expect-error private implementation\nimport type {JourneyGraph} from '@cairn-local/core/lib/src/core/navigation/crossNetwork';\n";
  for(const f of ['probe.mts','probe.cts'])write(host,f,probe);
  // The RIA adapter must narrow the public host contract without resolving package internals.
  write(host,'host.cts',`import type {ApplicationSourceSettings} from '#cairn/foundation';
declare module '#cairn/foundation' { interface ApplicationHost { sourceSettings: { hostReader: 'sample' } } }
declare const sources:ApplicationSourceSettings;
const reader:'sample'=sources.hostReader;
`);
  put(host,'tsconfig.json',{compilerOptions:{...options,noEmit:true},files:['probe.mts','probe.cts','host.cts']});
  tsc(host);
  write(host,'previous.cjs',read('scripts/ci/core-host.cjs').replaceAll('@cairn-local/isolated/','@cairn-local/core/'));
  const previous=node(host,'previous.cjs');
  assert.match(previous,/Verified workflow-only/);
  for(const f of ['assemble.mjs','record-set.json'])write(host,f,read('scripts/samples/moon/'+f));
  write(host,'probe.mjs',read(src+'host-smoke.mjs'));
  const hosts=JSON.parse(node(host,'probe.mjs'));
  const manifest={format:'web.private-rehearsal/1',sourceLock,rev,name,version,archive:pack.filename,sha256:hash(tgz),
    integrity:pack.integrity,files:expected,uses,previous,hosts};
  const receipt={rev,name,version,sha256:manifest.sha256,digest:hash(bytes(manifest)),entries:entries.length,
    inputs:list.inputs.length,files:pack.files.length,uses};
  if(process.argv.includes('--retain')){
    const path=mkdtempSync(join(realpathSync(tmpdir()),'b250-receipt-'));
    write(path,pack.filename,tgz);
    put(path,'manifest.json',manifest);
    put(path,'receipt.json',receipt);
    console.log('Retained in '+path);
  }
  console.log(JSON.stringify(receipt));
};
try{run();}finally{removeGenerated(home);}
