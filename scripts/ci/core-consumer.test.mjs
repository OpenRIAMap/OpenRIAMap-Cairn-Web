import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {check} from './core-boundary.mjs';
const require=createRequire(import.meta.url);
const tsc=require.resolve('typescript/bin/tsc');
const npm=process.env.npm_execpath || [
  path.resolve(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),
  path.resolve(path.dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js')
].find(p=>fs.existsSync(p));
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const name='@cairn-local/isolated';
const compilerOptions={strict:true,target:'ES2022',module:'Node16',moduleResolution:'Node16',
  lib:['ES2022'],types:[],skipLibCheck:false,noImplicitAny:true};
test('standalone producer, actual offline archive and unrelated typed host',()=>{
  const {list}=check();
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'cairn-s112-'));
  // mkdirSync(recursive) can return a Windows extended path that npm rejects as a file URL.
  const dir=n=>{
    const p=path.join(home,n);
    fs.mkdirSync(p,{recursive:true});
    return p;
  };
  const producer=dir('producer'),consumer=dir('host');
  const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot||'',HOME:home,USERPROFILE:home,
    TMP:home,TEMP:home,TMPDIR:home,npm_config_cache:path.join(home,'cache'),
    npm_config_userconfig:path.join(home,'empty.npmrc'),npm_config_offline:'true',
    npm_config_ignore_scripts:'true',npm_config_fund:'false',npm_config_audit:'false'};
  function node(cwd,...args){
    try{return execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',timeout:80000,stdio:'pipe'});}
    catch(error){console.error(error.stdout,error.stderr);throw error;}
  }
  try{
    assert.ok(npm,'npm CLI not found');
    for(const file of list.inputs){
      const target=path.join(producer,file);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.copyFileSync(file,target);
    }
    const exports=Object.fromEntries(Object.entries(list.entries).map(([key,p])=>{
      const base='./lib/'+p.slice(0,-3);
      return ['./'+key,{types:base+'.d.ts',default:base+'.js'}];
    }));
    write(path.join(producer,'tsconfig.json'),{compilerOptions:{...compilerOptions,rootDir:'.',outDir:'lib',declaration:true},
      files:list.inputs});
    write(path.join(producer,'package.json'),{name,version:'0.0.0-local',private:true,type:'commonjs',exports,files:['lib']});
    node(producer,tsc,'-p','.');
    const [pack]=JSON.parse(node(producer,npm,'pack','--offline','--ignore-scripts','--json'));
    const expected=['package.json',...list.inputs.flatMap(file=>['.js','.d.ts'].map(s=>'lib/'+file.slice(0,-3)+s))];
    assert.deepEqual(pack.files.map(f=>f.path).sort(),expected.sort());
    for(const file of expected.filter(f=>f.endsWith('.d.ts'))){
      const s=fs.readFileSync(path.join(producer,file),'utf8');
      assert.doesNotMatch(s,/github-cookie|openriamap-review|github-raw-compatible|browserStorage|src\/hosts|node_modules|reference types=/);
    }
    const archive=path.join(home,'input.tgz');
    fs.renameSync(path.join(producer,pack.filename),archive);
    fs.rmSync(producer,{recursive:true});
    write(path.join(consumer,'package.json'),{private:true});
    node(consumer,npm,'install','--offline','--ignore-scripts','--no-save','--no-audit','--no-fund',archive);
    const api=Object.keys(list.entries).map((key,i)=>"import * as m"+i+" from '"+name+"/"+key+"';").join('\n');
    fs.writeFileSync(path.join(consumer,'usage.ts'),api+"\nimport type {ApplicationSettings} from '"+name+"/foundation';\n"+
      "const noAuth: Pick<ApplicationSettings,'review'> = {};\nvoid noAuth;\n");
    write(path.join(consumer,'tsconfig.json'),{compilerOptions:{...compilerOptions,noEmit:true},files:['usage.ts']});
    node(consumer,tsc,'-p','.');
    fs.copyFileSync('scripts/ci/core-host.cjs',path.join(consumer,'host.cjs'));
    console.log(node(consumer,'host.cjs').trim());
    console.log('Offline scoped install:',expected.length,'files;',pack.size,'packed bytes');
  }finally{fs.rmSync(home,{recursive:true,force:true,maxRetries:3});}
});
