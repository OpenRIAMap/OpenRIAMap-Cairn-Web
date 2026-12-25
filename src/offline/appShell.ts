import {webMessage} from '../i18n/web';
import {SHELL_LIMITS,ShellTransferError,ShellPause,checkShellSignal,abortableShell,shellDeadline,shellWait,retrieveShell,sharedShellFile,foregroundShell,shellForegroundActive,shellCanRetry,shellRetryDelay} from './shellTransfer';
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
    ||value.files.reduce((n,row)=>n+row.byteLength,0)>64*1048576)throw Error(webMessage('web.appShell.7447cef31e9a'));
}
function contentTypeMatches(file:ShellFile,response:Response):boolean{
  const type=response.headers.get('content-type')?.toLowerCase()??'';
  return /\.js$/.test(file.url)?/javascript/.test(type):/\.css$/.test(file.url)?type.startsWith('text/css'):/\.html$/.test(file.url)?type.startsWith('text/html'):/\.png$/.test(file.url)?type.startsWith('image/png'):/\.webmanifest$/.test(file.url)?/json/.test(type):!type.startsWith('text/html');
}
async function verified(file:ShellFile,response:Response|undefined){
  if(!response?.ok||!contentTypeMatches(file,response))return false;
  const bytes=await response.arrayBuffer();return bytes.byteLength===file.byteLength&&await digest(bytes)===file.sha256;
}
export async function readShellManifest(buildId=currentShellBuild(),signal?:AbortSignal):Promise<ShellManifest>{
  if(!buildId)throw Error(webMessage('web.appShell.185dde9c0f3d'));
  const budget=shellDeadline(SHELL_LIMITS.manifest,signal);
  try{
    const cache=await abortableShell(caches.open(SHELL_CACHE_PREFIX+buildId),budget.signal),stored=await abortableShell(cache.match(marker),budget.signal)??await abortableShell(cache.match(coreMarker),budget.signal);
    if(stored){try{const value=await abortableShell(stored.json(),budget.signal) as ShellManifest;assertManifest(value,buildId);return value;}catch{budget.signal.throwIfAborted();/* Preserve snapshots until a valid replacement passes. */}}
    const response=await abortableShell(fetch('/offline-shell-manifest.json',{cache:'no-store',signal:budget.signal}),budget.signal);
    if(!response.ok)throw new ShellTransferError('应用壳清单读取失败。',[408,429,500,502,503,504].includes(response.status));
    const value=await abortableShell(response.json(),budget.signal) as ShellManifest;assertManifest(value,buildId);return value;
  }catch(error){if(signal?.aborted)throw signal.reason;if(error instanceof ShellTransferError)throw error;throw new ShellTransferError(webMessage('web.appShell.5724df663678')+String(error),error instanceof TypeError||error instanceof DOMException&&error.name==='TimeoutError');}
  finally{budget.close();}
}
export async function prepareApplicationShell(onProgress?:(done:number,total:number)=>void,mode:'core'|'full'='full',signal?:AbortSignal,options:{background?:boolean}={}):Promise<ShellManifest>{
  const buildId=currentShellBuild(),started=Date.now(),budget=shellDeadline(options.background?SHELL_LIMITS.background:SHELL_LIMITS.explicit,signal);
  const release=options.background?undefined:foregroundShell();
  try{
    const manifest=await abortableShell(readShellManifest(buildId,budget.signal),budget.signal),cache=await abortableShell(caches.open(SHELL_CACHE_PREFIX+buildId),budget.signal);
    const files=mode==='core'&&manifest.coreFiles?manifest.files.filter(row=>manifest.coreFiles!.includes(row.url)):manifest.files;
    let done=0,index=0;
    const worker=async()=>{for(;;){
      checkShellSignal(budget.signal);
      const file=files[index++];if(!file)return;
      if(options.background&&shellForegroundActive())throw new ShellPause('后台代码缓存让出资源，手动准备继续复用已校验文件。');
      if(options.background&&Date.now()-started>=SHELL_LIMITS.soft)throw new ShellPause('后台代码缓存已暂停，将在下次合适时继续。');
      await sharedShellFile(buildId+':'+file.url,async fileSignal=>{
        const stored=await cache.match(file.url);
        if(await verified(file,stored?.clone()))return;
        for(let attempt=0;attempt<2;attempt++){
          checkShellSignal(fileSignal);
          let response:Response;
          try{response=await retrieveShell(file.url,attempt===0?'default':'reload',fileSignal);}
          catch(error){
            if(attempt||!shellCanRetry(error))throw error;
            await shellWait(shellRetryDelay(error),fileSignal);continue;
          }
          if(!await verified(file,response.clone())){
            if(!attempt)continue; // One forced retrieval may repair a stale HTTP cache entry.
            throw new ShellTransferError(webMessage('web.appShell.4969f100f9ca')+file.url);
          }
          checkShellSignal(fileSignal);await cache.put(file.url,response);return;
        }
      },budget.signal);
      checkShellSignal(budget.signal);onProgress?.(++done,files.length);
    }};
    await Promise.all(Array.from({length:options.background?1:2},worker));
    // Idempotent commit: valid current marker is retained. No delete-before-put.
    checkShellSignal(budget.signal);
    const key=mode==='core'?coreMarker:marker;
    await sharedShellFile(buildId+':'+key,async commitSignal=>{
      const existing=await cache.match(key);
      let same=false;try{same=Boolean(existing&&JSON.stringify(await existing.json())===JSON.stringify(manifest));}catch{/* repair only the invalid marker */}
      checkShellSignal(commitSignal);
      if(!same)await cache.put(key,new Response(JSON.stringify(manifest),{headers:{'content-type':'application/json'}}));
    },budget.signal);
    checkShellSignal(budget.signal);return manifest;
  }finally{budget.cancel();budget.close();release?.();}
}
export async function verifyApplicationShell(buildId=currentShellBuild(),coreOnly=false):Promise<void>{
  const cache=await caches.open(SHELL_CACHE_PREFIX+buildId),markerResponse=await cache.match(marker)??(coreOnly?await cache.match(coreMarker):undefined);
  if(!markerResponse)throw Error(webMessage('web.appShell.74decd616029'));
  const manifest=await markerResponse.json() as ShellManifest;assertManifest(manifest,buildId);
  const files=coreOnly&&manifest.coreFiles?manifest.files.filter(row=>manifest.coreFiles!.includes(row.url)):manifest.files;
  for(const file of files)if(!await verified(file,(await cache.match(file.url))?.clone()))throw Error(webMessage('web.appShell.79541f07b2e5')+file.url+webMessage('web.appShell.a65a20be1a46'));
}
export async function registerMapServiceWorker():Promise<ServiceWorkerRegistration>{
  if(!('serviceWorker' in navigator))throw Error(webMessage('web.appShell.d8b1165a51d0'));
  // Browser default waiting/activation rules protect open editors. No forced
  // activation, automatic reload, or deletion of previous build caches.
  return navigator.serviceWorker.register('/cairn-sw.js',{scope:'/',updateViaCache:'none'});
}
