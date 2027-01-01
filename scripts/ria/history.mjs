// Historical only. A single immutable, non-editable graph backs c27, both
// historical c28 checks and the #126 Browse compiler. Never used by Web or
// an active producer. Dependencies still come from the locked installation.
import {readFile,realpath,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {resolve,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'../..');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const fixture='a217cff05bb337297e3a151e3cbda9dda269d660589dca52b8d0c62e1acf378a';
let cached;
const get=async (name,pin)=>{
  const file=resolve(root,name);
  if(!file.startsWith(root+sep)||file!==await realpath(file))throw Error('redirected historical file '+name);
  const data=await readFile(file);
  if(pin && digest(data)!==pin)throw Error('historical hash mismatch '+name);
  return data;
};
export async function historicInputs(){
  if(!cached){
    const data=await get('scripts/ria/frozen/assembly.json.gz',fixture);
    const value=JSON.parse(gunzipSync(data,{maxOutputLength:8*1024*1024}));
    if(value.format!=='ria-frozen-assembly/1'||value.source!=='597f9529beaaabb8c97f688c2935f79d31817ec9')
      throw Error('unknown historical graph');
    cached=Object.freeze({inputs:Object.freeze(value.inputs),dependencies:Object.freeze(value.dependencies)});
  }
  return cached;
}
async function replay(run){
  const {inputs,dependencies}=await historicInputs();
  const tmp=await mkdtemp(resolve(root,'.ria-replay-'));
  const put=async (name,data)=>{
    const file=resolve(tmp,name);
    if(!file.startsWith(tmp+sep))throw Error('invalid graph path');
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,data,{flag:'wx'});
  };
  try{
    const lock=(await get('package-lock.json')).toString().replaceAll('\r\n','\n');
    if(digest(lock)!=='00f87c6ee9e8433f5a68ac0cae354092127e9b032664a74a68c3dff0d4bbc880')throw Error('historical lock mismatch');
    await put('package-lock.json',lock);
    for(const [name,body] of Object.entries(inputs))await put(name,body);
    for(const [name,pin] of Object.entries(dependencies))await put(name,await get(name,pin));
    return await run(tmp);
  }finally{
    await rm(tmp,{recursive:true,force:true,maxRetries:3});
  }
}
export const historicalValidation=production=>replay(async dir=>{
  const name=production?'production.mjs':'c28-validation.mjs';
  const mod=await import(pathToFileURL(resolve(dir,'scripts/ria',name)));
  return mod.assemble();
});
export const historicalBrowse=out=>replay(async dir=>{
  execFileSync(process.execPath,['scripts/ria/build-browse.mjs',resolve(out)],{cwd:dir});
});
