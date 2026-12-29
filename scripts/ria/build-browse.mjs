// Local, separately pinned RIA producer. Not part of the public Core package.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const base=resolve(import.meta.dirname,'../..'),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const result=await build({absWorkingDir:base,entryPoints:['scripts/ria/browse-compiler.ts'],bundle:true,
 platform:'node',target:'node20',format:'cjs',metafile:true,write:false,
 alias:{'@':resolve(base,'src')},define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'}});
const sources={};
for(const k of Object.keys(result.metafile.inputs).sort()){
 if(k==='<define:import.meta.env>')continue;
 if(k.startsWith('..')||k.startsWith('/'))throw Error('producer-source');
 sources[k]=sha(readFileSync(join(base,k)));
}
const b=result.outputFiles[0].contents;
mkdirSync(out);
writeFileSync(join(out,'browse.cjs'),b,{flag:'wx'});
const id=sha(b);writeFileSync(join(out,'manifest.json'),JSON.stringify({schema:'ria-browse-compiler/1',sha256:id,sources},null,2)+'\n',{flag:'wx'});
console.log(id,Object.keys(sources).length,b.length);
