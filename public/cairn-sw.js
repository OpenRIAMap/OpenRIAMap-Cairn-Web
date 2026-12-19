/* App-shell cache only. Map symbols use their verified IndexedDB store; APIs,
 * world versions, tiles, uploads and information-card photos stay outside. */
const PREFIX='cairn-shell-v1:',MARKER='/__cairn_shell_complete__',CORE_MARKER='/__cairn_shell_core__';
const offlineClients=new Set();
const digest=async body=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),n=>n.toString(16).padStart(2,'0')).join('');
self.addEventListener('install',()=>{});
// Do not skipWaiting, claim existing clients or delete old lazy code builds.
async function readSnapshotContext(name){
  return new Promise(resolve=>{
    const request=indexedDB.open(name);let completed=false;
    const finish=value=>{if(!completed){completed=true;resolve(value);}};
    request.onupgradeneeded=()=>{request.transaction.abort();finish(undefined);};
    request.onerror=request.onblocked=()=>finish(undefined);
    request.onsuccess=()=>{
      const db=request.result;
      if(!db.objectStoreNames.contains('pointers')||!db.objectStoreNames.contains('snapshots')){db.close();finish(undefined);return;}
      const tx=db.transaction(['pointers','snapshots'],'readonly'),pointer=tx.objectStore('pointers').get('latest');
      pointer.onsuccess=()=>{if(!pointer.result){finish(undefined);return;}const row=tx.objectStore('snapshots').get(pointer.result);row.onsuccess=()=>finish(row.result?.buildId?{buildId:row.result.buildId,scope:row.result.scope}:undefined);row.onerror=()=>finish(undefined);};
      pointer.onerror=()=>finish(undefined);tx.oncomplete=tx.onabort=()=>db.close();
    };
    setTimeout(()=>finish(undefined),2000);
  });
}
async function snapshotContext(){
  return await readSnapshotContext('cairnmap-world-storage-v1')??await readSnapshotContext('cairnmap-offline-snapshots-v1');
}
function validManifest(value,name){return value?.schemaVersion==='cairnmap.offline-shell.v1'&&name===PREFIX+value.buildId&&/^[a-f0-9]{64}$/.test(value.buildId)&&Array.isArray(value.files)&&value.files.length>0&&value.files.length<1000&&new Set(value.files.map(f=>f.url)).size===value.files.length&&value.files.every(f=>typeof f.url==='string'&&f.url.startsWith('/')&&!f.url.startsWith('//')&&!f.url.includes('..')&&!/^\/(api|configuration|data|pictures|icons)\//.test(f.url)&&/^[a-f0-9]{64}$/.test(f.sha256)&&Number.isSafeInteger(f.byteLength)&&f.byteLength>0&&f.byteLength<=20*1048576)&&value.files.reduce((n,f)=>n+f.byteLength,0)<=64*1048576;}
function validType(file,response){const type=response.headers.get('content-type')?.toLowerCase()??'';return /\.js$/.test(file.url)?/javascript/.test(type):/\.css$/.test(file.url)?type.startsWith('text/css'):/\.html$/.test(file.url)?type.startsWith('text/html'):/\.png$/.test(file.url)?type.startsWith('image/png'):/\.webmanifest$/.test(file.url)?/json/.test(type):!type.startsWith('text/html');}
async function verifiedFile(cache,file){
  const response=await cache.match(file.url);if(!response?.ok||!validType(file,response))return;
  const bytes=await response.clone().arrayBuffer();if(bytes.byteLength===file.byteLength&&await digest(bytes)===file.sha256)return response;
}
async function inventories(preferredBuild){
  const names=(await caches.keys()).filter(name=>name.startsWith(PREFIX)).reverse(),result=[];
  for(const name of names){
    if(preferredBuild&&name!==PREFIX+preferredBuild)continue;
    const cache=await caches.open(name),complete=await cache.match(MARKER),marker=complete??await cache.match(CORE_MARKER);if(!marker)continue;
    try{const manifest=await marker.json();
      if(!validManifest(manifest,name)||manifest.coreFiles!==undefined&&(!Array.isArray(manifest.coreFiles)||!manifest.coreFiles.length||new Set(manifest.coreFiles).size!==manifest.coreFiles.length||manifest.coreFiles.some(url=>!manifest.files.some(file=>file.url===url))))continue;
      const files=complete||!manifest.coreFiles?manifest.files:manifest.files.filter(file=>manifest.coreFiles.includes(file.url));
      result.push({cache,manifest,files,complete:Boolean(complete)});
    }catch{}
  }
  return result.sort((a,b)=>Number(b.complete)-Number(a.complete));
}
async function cachedFile(path,preferredBuild){
  for(const {cache,files} of await inventories(preferredBuild)){
    const file=files.find(file=>file.url===path);if(file){const result=await verifiedFile(cache,file);if(result)return result;}
  }
}
function recoveryPage(url){
  const online=new URL(url);online.searchParams.delete('mode');online.searchParams.delete('install');
  const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>离线缓存尚不可用</title><style>body{margin:0;background:#202020;color:#eee;font:16px system-ui;display:grid;min-height:100dvh;place-items:center}main{max-width:32em;padding:2em}a{display:inline-block;color:#acd4ff;border:1px solid;padding:.7em;margin:.5em .5em 0 0;border-radius:.5em}</style><main><h1>离线缓存尚不可用</h1><p>应用代码缓存缺失或损坏。请进入联网地图完成缓存，再使用离线模式。</p><a href="${safe(url)}">重试本地读取</a><a href="${safe(online.href)}">进入联网模式缓存</a></main></html>`,{status:503,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store'}});
}
async function offlineDocument(url){
  const snapshot=await snapshotContext().catch(()=>undefined);
  for(const {cache,files,complete:full} of await inventories(snapshot?.buildId)){
    // Full snapshots keep their complete-code promise. Ordinary cached world
    // recovery may bootstrap from the verified core without optional editors.
    if(!full&&snapshot&&snapshot.scope!=='world-recovery')continue;
    let complete=true;for(const file of files)if(!await verifiedFile(cache,file)){complete=false;break;}
    if(complete){const path=url.searchParams.get('mode')==='offline'?'/offline.html':'/index.html';const file=files.find(f=>f.url===path);if(file){const response=await verifiedFile(cache,file);if(response)return response;}}
  }
  return recoveryPage(url.href);
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||/^\/(api|configuration|data|pictures|icons)\//.test(url.pathname))return;
  if(request.mode==='navigate'){
    if(event.resultingClientId){if(url.searchParams.get('mode')==='offline')offlineClients.add(event.resultingClientId);else offlineClients.delete(event.resultingClientId);}
    if(offlineClients.size>512)offlineClients.delete(offlineClients.values().next().value);
    event.respondWith((async()=>{
      const offline=url.searchParams.get('mode')==='offline';
      if(!offline){try{const response=await fetch(request);if(response.ok&&response.headers.get('content-type')?.includes('text/html'))return response;}catch{}}
      return offlineDocument(url).catch(()=>recoveryPage(url.href));
    })());return;
  }
  // Only inventory-listed immutable code/brand resources can hit this path.
  if(url.pathname.startsWith('/assets/')||/\.(?:png|webmanifest)$/.test(url.pathname))event.respondWith((async()=>{
    const cached=await cachedFile(url.pathname);if(cached)return cached;
    const client=event.clientId?await self.clients.get(event.clientId):undefined;
    if(offlineClients.has(event.clientId)||client&&new URL(client.url).searchParams.get('mode')==='offline')return new Response('offline-shell-resource-missing',{status:503});
    return fetch(request);
  })());
});
