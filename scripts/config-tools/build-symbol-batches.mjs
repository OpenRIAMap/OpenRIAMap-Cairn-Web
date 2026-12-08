import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'../..');
const sha=value=>createHash('sha256').update(value).digest('hex');
const pinned=JSON.parse(fs.readFileSync(path.join(root,'src/configStudio/pinhead-manifest.generated.json'),'utf8'));
const directory=path.join(root,'public/icons/pinhead/v'+pinned.version,'batches');
const chunks=[],ids=Object.keys(pinned.files);
const check=process.argv.includes('--check');
function emit(file,text){if(check){if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==text)throw Error('Symbol batch must be regenerated: '+file);}
  else{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text);}}
for(let i=0;i<ids.length;i+=128){
  const name=String(i/128).padStart(2,'0')+'.json';
  const existing=check?JSON.parse(fs.readFileSync(path.join(directory,name),'utf8')).entries:undefined;
  const entries=ids.slice(i,i+128).map((id,index)=>{const svg=check?existing?.[index]?.svg:fs.readFileSync(path.join(directory,'..',id+'.svg'),'utf8');
    if(typeof svg!=='string')throw Error('Missing batched SVG '+id);
    if(sha(svg)!==pinned.files[id])throw Error('Unpinned SVG '+id);
    return {id,sha256:pinned.files[id],byteLength:Buffer.byteLength(svg),svg};});
  const text=JSON.stringify({library:pinned.library,version:pinned.version,manifestSha256:pinned.manifestSha256,entries});
  if(Buffer.byteLength(text)>2*1048576)throw Error('Symbol chunk too large');
  emit(path.join(directory,name),text);
  chunks.push({url:'/icons/pinhead/v'+pinned.version+'/batches/'+name,sha256:sha(text),byteLength:Buffer.byteLength(text),ids:entries.map(row=>row.id)});
}
emit(path.join(root,'src/offline/symbol-batches.generated.json'),JSON.stringify({schemaVersion:1,library:pinned.library,version:pinned.version,manifestSha256:pinned.manifestSha256,catalogueSha256:pinned.catalogueSha256,chunks})+'\n');
console.log(`Symbol batches: ${ids.length} pinned icons in ${chunks.length} chunks ${check?'verified':'generated'}.`);
