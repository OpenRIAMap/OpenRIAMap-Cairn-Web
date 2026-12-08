export type ShellFile={url:string;sha256:string;byteLength:number};
export type ShellManifest={schemaVersion:'cairnmap.offline-shell.v1';buildId:string;files:ShellFile[];coreFiles?:string[]};
export const SHELL_CACHE_PREFIX='cairn-shell-v1:';
const marker='/__cairn_shell_complete__',coreMarker='/__cairn_shell_core__';
export const currentShellBuild=()=>document.querySelector<HTMLMetaElement>('meta[name="cairn-shell-build"]')?.content??'';
const digest=async(body:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),n=>n.toString(16).padStart(2,'0')).join('');
function assertManifest(value:ShellManifest,buildId:string){
  if(value?.schemaVersion!=='cairnmap.offline-shell.v1'||value.buildId!==buildId||!Array.isArray(value.files)||!value.files.length
    ||new Set(value.files.map(row=>row.url)).size!==value.files.length||value.files.some(row=>!row.url.startsWith('/')||row.url.startsWith('//')||row.url.includes('..')
      ||/^\/(api|configuration|data|pictures|icons)\//.test(row.url)||!/^[a-f0-9]{64}$/.test(row.sha256)||!Number.isSafeInteger(row.byteLength)||row.byteLength<1||row.byteLength>20*1048576)
    ||value.coreFiles!==undefined&&(!Array.isArray(value.coreFiles)||!value.coreFiles.length||value.coreFiles.some(url=>!value.files.some(row=>row.url===url)))
    ||value.files.reduce((n,row)=>n+row.byteLength,0)>64*1048576)throw Error('当前应用壳清单不完整或与页面版本不一致，请重新打开联网地图后缓存。');
}
function contentTypeMatches(file:ShellFile,response:Response):boolean{
  const type=response.headers.get('content-type')?.toLowerCase()??'';
  return /\.js$/.test(file.url)?/javascript/.test(type):/\.css$/.test(file.url)?type.startsWith('text/css'):/\.html$/.test(file.url)?type.startsWith('text/html'):/\.png$/.test(file.url)?type.startsWith('image/png'):/\.webmanifest$/.test(file.url)?/json/.test(type):!type.startsWith('text/html');
}
async function verified(file:ShellFile,response:Response|undefined){
  if(!response?.ok||!contentTypeMatches(file,response))return false;
  const bytes=await response.arrayBuffer();return bytes.byteLength===file.byteLength&&await digest(bytes)===file.sha256;
}
export async function readShellManifest(buildId=currentShellBuild()):Promise<ShellManifest>{
  if(!buildId)throw Error('当前为开发页面，离线应用需要构建后的正式应用壳。');
  const cache=await caches.open(SHELL_CACHE_PREFIX+buildId),stored=await cache.match(marker)??await cache.match(coreMarker);
  if(stored){const value=await stored.json() as ShellManifest;assertManifest(value,buildId);return value;}
  const response=await fetch('/offline-shell-manifest.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('应用壳清单读取失败。');const value=await response.json() as ShellManifest;assertManifest(value,buildId);return value;
}
const preparations=new Map<string,Promise<ShellManifest>>();
export function prepareApplicationShell(onProgress?:(done:number,total:number)=>void,mode:'core'|'full'='full',signal?:AbortSignal):Promise<ShellManifest>{
  const buildId=currentShellBuild(),key=buildId+':'+mode;let flight=preparations.get(key);if(flight)return flight;
  flight=(async()=>{
    const manifest=await readShellManifest(buildId),cache=await caches.open(SHELL_CACHE_PREFIX+buildId);
    let done=0;
    const files=mode==='core'&&manifest.coreFiles?manifest.files.filter(row=>manifest.coreFiles!.includes(row.url)):manifest.files;
    for(const file of files){
      signal?.throwIfAborted();
      const stored=await cache.match(file.url);
      if(!await verified(file,stored?.clone())){
        const response=await fetch(file.url,{cache:'reload',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)});
        if(!await verified(file,response.clone()))throw Error('应用代码或资源校验失败：'+file.url);
        await cache.put(file.url,response);
      }
      onProgress?.(++done,files.length);
    }
    // Complete marker is written only after all exact hashes have passed.
    await cache.put(mode==='core'?coreMarker:marker,new Response(JSON.stringify(manifest),{headers:{'content-type':'application/json'}}));
    return manifest;
  })().finally(()=>preparations.delete(key));preparations.set(key,flight);return flight;
}
export async function verifyApplicationShell(buildId=currentShellBuild(),coreOnly=false):Promise<void>{
  const cache=await caches.open(SHELL_CACHE_PREFIX+buildId),markerResponse=await cache.match(marker)??(coreOnly?await cache.match(coreMarker):undefined);
  if(!markerResponse)throw Error('应用代码尚未完成离线缓存，请联网缓存一次。');
  const manifest=await markerResponse.json() as ShellManifest;assertManifest(manifest,buildId);
  const files=coreOnly&&manifest.coreFiles?manifest.files.filter(row=>manifest.coreFiles!.includes(row.url)):manifest.files;
  for(const file of files)if(!await verified(file,(await cache.match(file.url))?.clone()))throw Error('应用代码缓存不完整：'+file.url+'，请联网重新缓存。');
}
export async function registerMapServiceWorker():Promise<ServiceWorkerRegistration>{
  if(!('serviceWorker' in navigator))throw Error('此浏览器未提供 Service Worker，无法建立可关闭后重新打开的离线应用。');
  // Browser default waiting/activation rules protect open editors. No forced
  // activation, automatic reload, or deletion of previous build caches.
  return navigator.serviceWorker.register('/cairn-sw.js',{scope:'/',updateViaCache:'none'});
}
