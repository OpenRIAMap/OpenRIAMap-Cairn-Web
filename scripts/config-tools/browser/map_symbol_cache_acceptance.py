"""Real IndexedDB, marker Blob URLs and offline/recovery tests; localhost resources only."""
import io,json,os,threading,time
from collections import Counter
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.request import build_opener,ProxyHandler,Request
from urllib.parse import urlencode,urlparse
from PIL import Image
from browser_check import Browser,APP_URL,OUT

assert APP_URL.startswith('http://127.0.0.1:')
state={'version':1,'requests':Counter()}
def png(color):
    data=io.BytesIO();Image.new('RGB',(28,22),color).save(data,format='PNG');return data.getvalue()
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        path=urlparse(self.path).path;state['requests'][path]+=1
        if path=='/bad.png':data=b'<!doctype html><title>not an image</title>';mime='text/html'
        else:
            data=png('green' if state['version']==2 and path=='/mutable.png' else 'red');mime='image/png'
            if path=='/large.png':data+=b'\0'*(8*1024*1024+1)
        etag='"'+str(state['version'] if path=='/mutable.png' else 1)+'"'
        if self.headers.get('If-None-Match')==etag:self.send_response(304);data=b''
        else:self.send_response(200)
        if path!='/no-cors.png':self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Expose-Headers','ETag,Last-Modified')
        self.send_header('Content-Type',mime);self.send_header('ETag',etag);self.send_header('Cache-Control','no-cache');self.send_header('Content-Length',str(len(data)));self.end_headers()
        try:self.wfile.write(data)
        except (BrokenPipeError,ConnectionResetError):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
opener=build_opener(ProxyHandler({}));port=os.environ['CAIRNMAP_CDP_PORT'];checks=[]
def page(mode='basic',block=False,denied=False):
    target=json.load(opener.open(Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
    os.environ['CAIRNMAP_CDP_TARGET']=target['id'];b=Browser();b.call('Network.enable');b.call('Network.setCacheDisabled',{'cacheDisabled':True})
    if block:b.call('Network.setBlockedURLs',{'urls':[base+'/*',APP_URL+'/icons/pinhead/*',APP_URL+'/image-library/*']})
    if denied:b.call('Page.addScriptToEvaluateOnNewDocument',{'source':"{const original=indexedDB.open.bind(indexedDB);indexedDB.open=(name,...args)=>{if(name==='cairnmap-map-symbol-assets-v1')throw Error('acceptance storage denied');return original(name,...args)}}"})
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/map-symbol-cache.html?'+urlencode({'server':base,'mode':mode})})
    b.wait('Boolean(window.symbolTest?.map)',60);return b
def close(b):b.call('Page.close');b.ws.close()
def status(b):return b.evaluate('symbolTest.symbolCacheStatus("zth")')
def ready(b):b.wait('symbolTest.symbolCacheStatus("zth").ready',60)
def visible(b):return b.evaluate('[...document.querySelectorAll(".leaflet-marker-icon img,img.leaflet-marker-icon")].filter(e=>e.isConnected&&e.naturalWidth>0).map(e=>({url:e.src,w:e.naturalWidth,h:e.naturalHeight}))')
def image_hash(b,url):return b.evaluate('(async()=>{const d=await symbolTest.symbolDiskInventory();return [...d.heads.values()].find(x=>x.url==='+json.dumps(url)+')?.sha256})()')
def confirm_clear(b):
    b.wait('Boolean(document.querySelector("[role=dialog] .cm-modal-actions button:last-child"))')
    p=b.evaluate('(()=>{const r=document.querySelector("[role=dialog] .cm-modal-actions button:last-child").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
    for kind in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':kind,'button':'left','clickCount':1,**p})

b=None
try:
    b=page();ready(b);b.wait('[...document.images].filter(e=>e.src.startsWith("blob:")&&e.closest(".leaflet-container")).length>=5',30)
    assert all(x['url'].startswith(('blob:','data:image/svg+xml')) for x in visible(b)),visible(b)
    b.wait('Boolean(symbolTest.pinheadPath("anchor").persisted)&&[...document.images].some(e=>e.src.startsWith("data:image/svg+xml")&&e.naturalWidth>0)',30)
    first=status(b);assert first['required']>=35 and first['cached']==first['required'],first
    awaiting=b.evaluate('(()=>{const release=symbolTest.registerSymbolScope("unloaded-world-test",{world:"unloaded-world",preview:true,configuration:"pending",complete:false,resources:[{kind:"icon",id:"anchor"}],problems:[]});const value=symbolTest.symbolCacheStatus("unloaded-world");release();return value})()')
    assert awaiting['awaitingWorld'] and not awaiting['ready'],awaiting
    checks.append('cached static icons do not claim complete readiness before world-dependent image URLs can be resolved')
    old_hash=image_hash(b,base+'/mutable.png');assert old_hash
    checks.append({'case':'online resources persisted with real marker Blob URLs','status':first,'markers':visible(b)})
    b.screenshot('symbol-cache-online.png');b.click('打开信息卡图片');time.sleep(.3)
    assert b.evaluate('(async()=>![...(await symbolTest.symbolDiskInventory()).heads.values()].some(x=>x.url.endsWith("/card-only.png")))()')
    checks.append('card-only image is never admitted to map resource storage')
    before=state['requests'].copy();close(b);b=page(block=True);ready(b)
    b.wait('[...document.images].filter(e=>e.src.startsWith("blob:")&&e.closest(".leaflet-container")).length>=5',30)
    assert b.evaluate('symbolTest.pinheadPath("anchor").persisted&&[...document.images].some(e=>e.src.startsWith("data:image/svg+xml")&&e.naturalWidth>0)')
    assert state['requests']==before,(before,state['requests'])
    b.evaluate('symbolTest.zoom(8)');b.wait('[...document.images].filter(e=>e.src.startsWith("blob:")&&e.closest(".leaflet-container")).length>=6',30)
    checks.append({'case':'new document, ordinary HTTP cache disabled and every symbol network URL blocked; future Zoom resource works','markers':visible(b)})
    b.screenshot('symbol-cache-offline-zoom8.png')
    b.evaluate('symbolTest.replaceImage()');b.wait('symbolTest.symbolCacheStatus("zth").failed>0',30)
    assert not image_hash(b,base+'/replacement.png')
    assert image_hash(b,base+'/mutable.png')==old_hash
    checks.append('new configuration cannot claim a missing image is cached; prior successful content retained')
    b.call('Network.setBlockedURLs',{'urls':[]})
    b.call('Network.emulateNetworkConditions',{'offline':True,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1});time.sleep(.1)
    b.call('Network.emulateNetworkConditions',{'offline':False,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1});ready(b)
    assert image_hash(b,base+'/replacement.png')
    checks.append('native browser online event repairs failures without page reload')
    state['version']=2;b.evaluate('symbolTest.touchConfiguration()');b.wait('(async()=>'+json.dumps(old_hash)+'!==(await symbolTest.symbolDiskInventory()).heads.get('+json.dumps('image:'+base+'/mutable.png')+')?.sha256)()',30);ready(b)
    b.wait('(()=>{const e=[...document.images].find(e=>e.dataset.mapSymbolSource==='+json.dumps(base+'/mutable.png')+');if(!e||!e.naturalWidth)return false;const c=document.createElement("canvas");c.width=c.height=1;const x=c.getContext("2d");x.drawImage(e,0,0,1,1);const p=x.getImageData(0,0,1,1).data;return p[1]>100&&p[0]===0})()',30)
    checks.append('configuration change automatically revalidates same URL mutable image and updates its content hash and displayed Blob')
    b.evaluate('localStorage.setItem("symbol-cache-world-sentinel","retain")')
    b.click('清除地图符号缓存');b.click('取消');assert status(b)['cached']>0
    b.click('清除地图符号缓存');confirm_clear(b)
    b.wait('symbolTest.symbolCacheStatus("zth").paused&&symbolTest.symbolCacheStatus("zth").cached===0',30)
    assert len(visible(b))>=5,visible(b)
    assert b.evaluate('localStorage.getItem("symbol-cache-world-sentinel")')=='retain'
    requests=state['requests'].copy();time.sleep(.5);assert requests==state['requests']
    checks.append('cancel is reversible; confirmed clear leaves live images and unrelated data intact, does not refill itself')
    b.click('补齐资源');ready(b)
    # A devtools selection or a detached node may outlive its marker. Hold
    # the actual images through hide, show and unmount to rule out GC cleanup.
    b.wait('[...document.images].filter(e=>e.src.startsWith("blob:")&&e.closest(".leaflet-container")&&e.naturalWidth>0).length>=5',30)
    assert b.evaluate('(()=>{window.retainedSymbols=Array.from(document.querySelectorAll(".leaflet-container img")).filter(e=>e.src.startsWith("blob:"));return retainedSymbols.length})()')>=5
    b.click('显示开关')
    b.wait('retainedSymbols.every(e=>!e.isConnected)',30)
    assert b.evaluate('symbolTest.symbolObjectUrlStats().imageReferences')>=5
    b.click('显示开关')
    b.wait('[...document.images].filter(e=>e.src.startsWith("blob:")&&e.closest(".leaflet-container")&&e.naturalWidth>0).length>=5',30)
    held=b.evaluate('retainedSymbols.push(...Array.from(document.querySelectorAll(".leaflet-container img")).filter(e=>e.src.startsWith("blob:")))')
    started=time.monotonic()
    b.click('挂载开关');b.wait('symbolTest.symbolObjectUrlStats().imageReferences===0',30)
    elapsed=time.monotonic()-started
    assert b.evaluate('retainedSymbols.every(e=>!e.isConnected)')
    checks.append({'case':'hidden symbols survive and permanently unmounted images release even while reachable','held':held,'seconds':elapsed,'after':b.evaluate('symbolTest.symbolObjectUrlStats()')})
    b.evaluate('delete window.retainedSymbols')
    b.click('挂载开关');b.wait('[...document.images].filter(e=>e.src.startsWith("blob:")&&e.closest(".leaflet-container")).length>=5',30)
    b.click('切换主题');b.screenshot('symbol-cache-dark.png')
    checks.append('image DOM ownership releases on unmount and reattaches without premature Blob revocation')
    # Exercise actual quota pruning without allocating 128 MiB of test data.
    budget=b.evaluate('''(async()=>{
      const inventory=await symbolTest.symbolDiskInventory(),head=[...inventory.heads.values()].find(x=>x.kind==='image'&&x.bytes<1000),sample=await symbolTest.readStoredSymbolVersion(head.key,head.sha256);
      const epoch=symbolTest.symbolStorageGeneration(),disk=await symbolTest.symbolDiskGeneration();
      const put=async(key,blob=sample.blob)=>symbolTest.writeStoredSymbol({...sample,key,url:key,blob,bytes:blob.size,sha256:await symbolTest.symbolDigest(await blob.arrayBuffer()),checkedAt:Date.now(),usedAt:key==='budget-old'?0:Date.now()},epoch,disk);
      await put('budget-old');await put('budget-pinned');
      await symbolTest.rememberSymbolReferences({scope:'budget-test',configuration:'v1',preview:false,updatedAt:Date.now(),keys:['budget-pinned','budget-new']});
      const estimate=navigator.storage.estimate.bind(navigator.storage);navigator.storage.estimate=async()=>({quota:0,usage:0});
      try{await put('budget-new');const old=await symbolTest.readStoredSymbol('budget-old'),pinned=await symbolTest.readStoredSymbol('budget-pinned');
        let rejected=false;try{await put('budget-too-large',new Blob([sample.blob,new Uint8Array(600000)],{type:sample.mime}))}catch{rejected=true}
        return {oldRemoved:!old,pinnedRetained:Boolean(pinned),rejected,newRetained:Boolean(await symbolTest.readStoredSymbol('budget-new'))};
      }finally{navigator.storage.estimate=estimate}
    })()''')
    assert all(budget.values()),budget
    checks.append({'case':'real quota transactions prune unreferenced bytes, protect active keys and reject impossible writes atomically','result':budget})
    # Real storage transaction: a delayed writer from before a clear is rejected.
    test=b.evaluate('''(async()=>{const disk=await symbolTest.symbolDiskGeneration();await symbolTest.clearStoredSymbols();const blob=new Blob(['late'],{type:'image/png'});try{await symbolTest.writeStoredSymbol({key:'late-test',kind:'image',url:'late-test',version:'v1',blob,sha256:await symbolTest.symbolDigest(await blob.arrayBuffer()),mime:blob.type,bytes:blob.size,checkedAt:Date.now(),usedAt:Date.now()},symbolTest.symbolStorageGeneration(),disk);return false}catch{return !(await symbolTest.readStoredSymbol('late-test'))}})()''')
    assert test;checks.append('pre-clear writer cannot recreate resource contents after clear')
    assert not b.errors,b.errors;close(b);b=None
    b=page('cors');b.wait('symbolTest.symbolCacheStatus("zth").uncacheable===1',60)
    assert not image_hash(b,base+'/no-cors.png')
    assert any(x['url']==base+'/no-cors.png' for x in visible(b)),visible(b)
    checks.append({'case':'no-CORS source remains visible online with accurate uncacheable status','status':status(b)})
    close(b);b=page('bad');b.wait('symbolTest.symbolCacheStatus("zth").failed>0',30)
    assert not image_hash(b,base+'/bad.png');checks.append('HTML fallback is rejected and never counted as a cached image')
    close(b);b=page('large');b.wait('symbolTest.symbolCacheStatus("zth").uncacheable>0',60)
    assert not image_hash(b,base+'/large.png');assert any('8 MiB' in x for x in status(b)['details']),status(b)
    checks.append('valid oversized image displays online but stays outside the 8 MiB file budget')
    close(b);b=page();ready(b)
    # Destroy the live runtime before injecting corrupt disk bytes.
    b.call('Page.navigate',{'url':APP_URL+'/configuration/current.json'})
    b.wait('location.pathname==="/configuration/current.json"&&typeof symbolTest==="undefined"')
    corrupt=b.evaluate('''(async()=>{const key='image:'+'''+json.dumps(base+'/mutable.png')+''';const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('cairnmap-map-symbol-assets-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});let expected;await new Promise((resolve,reject)=>{const tx=db.transaction(['heads','assets'],'readwrite');const h=tx.objectStore('heads').get(key);h.onsuccess=()=>{const r=tx.objectStore('assets').get(h.result.id);r.onsuccess=()=>{expected=r.result.sha256;tx.objectStore('assets').put({...r.result,blob:new Blob(['corrupt'],{type:'image/png'})})}};tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)});const actual=await new Promise((resolve,reject)=>{const tx=db.transaction(['heads','assets'],'readonly');const h=tx.objectStore('heads').get(key);h.onsuccess=()=>{const r=tx.objectStore('assets').get(h.result.id);r.onsuccess=()=>resolve(r.result.blob);r.onerror=()=>reject(r.error)}});db.close();const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await actual.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');return {expected,actual:digest,bytes:actual.size}})()''')
    assert corrupt['expected']!=corrupt['actual'] and corrupt['bytes']==7,corrupt
    print(json.dumps({'corruptionSetup':corrupt}),flush=True)
    close(b);b=page(block=True);b.wait('symbolTest.symbolCacheStatus("zth").failed>0',30)
    assert not status(b)['ready'];checks.append('corrupted persistent bytes fail integrity checking and are never reported ready')
    b.call('Network.setBlockedURLs',{'urls':[]});b.click('补齐资源');ready(b);checks.append('online repair replaces corrupted bytes with verified content')
    # Storage rejection and the fallback images decoding are independent.
    close(b);b=page(denied=True);b.wait('symbolTest.symbolCacheStatus("zth").uncacheable>0&&Boolean(symbolTest.symbolCacheStatus("zth").error)&&[...document.querySelectorAll(".leaflet-marker-icon img,img.leaflet-marker-icon")].filter(e=>e.isConnected&&e.naturalWidth>0).length>=5',60)
    assert not status(b)['ready'];assert len(visible(b))>=5
    checks.append('denied IndexedDB retains online display and reports unavailable storage without false readiness')
    b.screenshot('symbol-cache-storage-denied.png');assert not b.errors,b.errors;close(b);b=None
    (OUT/'map-symbol-cache-results.json').write_text(json.dumps({'passed':True,'checks':checks,'requests':state['requests'],'cloudWrites':0},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'passed':True,'checks':len(checks)},ensure_ascii=False))
except Exception:
    if b:
        b.screenshot('symbol-cache-failure.png');print(json.dumps({'status':status(b),'errors':b.errors,'body':b.evaluate('document.body.innerText')},ensure_ascii=False))
    raise
finally:
    if b:b.ws.close()
    server.shutdown();server.server_close()
