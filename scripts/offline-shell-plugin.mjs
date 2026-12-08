import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
/** Build output is the authority for shell URLs and content hashes. No API,
 * world data, tiles or information-card photo is in this cache inventory. */
export function offlineShellPlugin(){return {name:'cairn-offline-shell',apply:'build',generateBundle:{order:'post',handler(_options,bundle){
  const index=bundle['index.html'];if(!index||index.type!=='asset')throw Error('Offline shell requires the built index.html');
  const original=String(index.source).replace(/<link\b[^>]*rel=["']manifest["'][^>]*>/g,'');
  const scriptDigest=Object.values(bundle).filter(row=>row.type==='chunk'||/\.css$/.test(row.fileName)).map(row=>[row.fileName,hash(Buffer.from(row.type==='chunk'?row.code:row.source))]).sort();
  const buildId=hash(Buffer.from(JSON.stringify([scriptDigest,original])));
  const entries=[];
  const bytesOf=row=>Buffer.from(row.type==='chunk'?row.code:row.source);
  const add=(url,bytes)=>entries.push({url,sha256:hash(bytes),byteLength:bytes.length});
  for(const mode of ['online','offline']){
    const html=original.replace('</head>',`<meta name="cairn-shell-build" content="${buildId}"><link rel="manifest" href="/pwa/${mode}.webmanifest"></head>`);
    const main=mode==='online'?'index.html':'offline.html';
    if(mode==='online')index.source=html;else this.emitFile({type:'asset',fileName:main,source:html});
    add('/'+main,Buffer.from(html));
    const documentPath=`apps/map-${mode}/index.html`;this.emitFile({type:'asset',fileName:documentPath,source:html});add('/'+documentPath,Buffer.from(html));
    const manifest=JSON.stringify({id:`/apps/map-${mode}`,name:mode==='online'?'CairnMap':'CairnMap 离线',short_name:mode==='online'?'CairnMap':'CairnMap 离线',start_url:mode==='online'?'/':'/?mode=offline',scope:'/',display:'standalone',background_color:'#202020',theme_color:'#202020',icons:[{src:'/manifest-icon-192.png',sizes:'192x192',type:'image/png'},{src:'/manifest-icon-512.png',sizes:'512x512',type:'image/png'}]});
    const manifestPath=`pwa/${mode}.webmanifest`;this.emitFile({type:'asset',fileName:manifestPath,source:manifest});add('/'+manifestPath,Buffer.from(manifest));
  }
  for(const row of Object.values(bundle))if(row.fileName!=='index.html'&&!row.fileName.endsWith('.map')&&!row.fileName.startsWith('.vite/'))add('/'+row.fileName,bytesOf(row));
  for(const name of ['logo.png','favicon-196.png','apple-icon-180.png','manifest-icon-192.png','manifest-icon-512.png']){
    const filename=path.resolve('public',name);if(!fs.existsSync(filename))throw Error('Missing PWA asset '+name);add('/'+name,fs.readFileSync(filename));
  }
  const unique=[...new Map(entries.map(entry=>[entry.url,entry])).values()];
  const required=new Set();
  const visit=name=>{if(required.has(name))return;const row=bundle[name];if(!row)return;required.add(name);
    if(row.type==='chunk'){for(const name of [...row.imports,...row.referencedFiles])visit(name);
      // Vite emits worker URLs as literals, outside the module import graph.
      for(const candidate of Object.keys(bundle))if(/(?:Worker|worker)[-.]/.test(candidate)&&row.code.includes(candidate))visit(candidate);}
  };
  for(const match of original.matchAll(/<script\b[^>]*\bsrc=["']\/([^"']+\.js)["']/g))visit(match[1]);
  for(const row of Object.values(bundle))if(row.type==='chunk'&&/\/offline\/bootstrap\.ts$/.test((row.facadeModuleId??'').replaceAll('\\','/')))visit(row.fileName);
  if(!required.size)throw Error('Cannot identify core application entry');
  const coreFiles=unique.filter(row=>!row.url.startsWith('/assets/')||required.has(row.url.slice(1))||/\.css$/.test(row.url)).map(row=>row.url);
  this.emitFile({type:'asset',fileName:'offline-shell-manifest.json',source:JSON.stringify({schemaVersion:'cairnmap.offline-shell.v1',buildId,files:unique,coreFiles})});
}}};}
