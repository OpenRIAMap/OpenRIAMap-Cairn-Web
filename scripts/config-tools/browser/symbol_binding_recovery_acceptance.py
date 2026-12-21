"""Real Firefox BiDi / Chromium CDP image error recovery. Local fixtures only.

The real bound IMG and product listeners remain intact: inject one invalid
final display handle after genuine preloading, then require local reconstruction
and real red pixels. No arbitrary DOM replacement or fake success callback.
"""
import base64,io,json,os,pathlib,sys,threading,time,urllib.request,websocket
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')
OUT=pathlib.Path(os.environ.get('CAIRNMAP_ACCEPTANCE_OUT','artifacts/symbol-binding'));OUT.mkdir(parents=True,exist_ok=True)
APP=os.environ.get('CAIRNMAP_APP_URL','http://127.0.0.1:6176').rstrip('/')
ENGINE=os.environ.get('CAIRNMAP_BROWSER_PROTOCOL','bidi');PORT=int(os.environ.get('CAIRNMAP_BROWSER_PORT','9527'))
assert APP.startswith('http://127.0.0.1:')
data=io.BytesIO();Image.new('RGB',(28,22),'red').save(data,format='PNG');PNG=data.getvalue()
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        body=PNG+(b'\0'*1024 if '/mutable.png' in self.path else b'');
        self.send_response(200);self.send_header('Content-Type','image/png');self.send_header('Access-Control-Allow-Origin','*');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
class Driver:
    def __init__(self):
        self.seq=0;self.blocked=0;self.errors=[]
        if ENGINE=='bidi':
            self.ws=websocket.create_connection(f'ws://127.0.0.1:{PORT}/session',suppress_origin=True,timeout=45)
            self.version=self.call('session.new',{'capabilities':{}})['capabilities']
            self.context=self.call('browsingContext.create',{'type':'tab'})['context']
        else:
            target=json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PORT}/json/new?about:blank',method='PUT')))
            self.ws=websocket.create_connection(target['webSocketDebuggerUrl'],suppress_origin=True,timeout=45)
            self.call('Page.enable');self.call('Runtime.enable');self.call('Emulation.setFocusEmulationEnabled',{'enabled':True})
            self.version=self.call('Browser.getVersion')
        # This is a native browser command. Unsupported parameters fail the test.
        if ENGINE=='bidi':self.call('network.setCacheBehavior',{'cacheBehavior':'bypass','contexts':[self.context]})
        else:self.call('Network.enable');self.call('Network.setCacheDisabled',{'cacheDisabled':True})
    def call(self,method,params=None):
        self.seq+=1;ident=self.seq;self.ws.send(json.dumps({'id':ident,'method':method,'params':params or {}}))
        while True:
            value=json.loads(self.ws.recv())
            if value.get('method')=='network.beforeRequestSent' and value['params'].get('isBlocked'):
                self.seq+=1;self.blocked+=1;self.ws.send(json.dumps({'id':self.seq,'method':'network.failRequest','params':{'request':value['params']['request']['request']}}))
            if value.get('id')!=ident:continue
            if value.get('type')=='error' or 'error' in value:raise RuntimeError(value)
            return value.get('result',{})
    def evaluate(self,expression):
        if ENGINE=='bidi':
            result=self.call('script.callFunction',{'functionDeclaration':'async()=>JSON.stringify(await ('+expression+'))','target':{'context':self.context},'awaitPromise':True})
            if result.get('type')=='exception':raise RuntimeError(result)
            return json.loads(result['result'].get('value','null'))
        result=self.call('Runtime.evaluate',{'expression':'JSON.stringify(await ('+expression+'))','replMode':True,'awaitPromise':True,'returnByValue':True})
        if result.get('exceptionDetails'):raise RuntimeError(result)
        return json.loads(result['result'].get('value','null'))
    def navigate(self,url):
        if ENGINE=='bidi':self.call('browsingContext.navigate',{'context':self.context,'url':url,'wait':'complete'})
        else:self.call('Page.navigate',{'url':url})
    def wait(self,expression,seconds=75):
        end=time.time()+seconds
        while time.time()<end:
            try:
                if self.evaluate(expression):return
            except RuntimeError as error:
                if not any(x in str(error) for x in ['context','realm','navigat']):raise
            time.sleep(.15)
        raise RuntimeError('Timed out: '+expression)
    def screenshot(self,name):
        if ENGINE=='bidi':result=self.call('browsingContext.captureScreenshot',{'context':self.context,'origin':'viewport','format':{'type':'image/png'}})
        else:result=self.call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})
        (OUT/name).write_bytes(base64.b64decode(result['data']))
    def close(self):
        try:
            if ENGINE=='bidi':self.call('session.end')
            else:self.call('Page.close')
        finally:self.ws.close()

b=None;checks=[];servers=[]
try:
    b=Driver()
    for mode in ['basic','nohalo']:
        # Each mode warms its own cached resource. Reusing the first mode's
        # image can make the second check start during background revalidation.
        server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        servers.append(server)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        asset_base='http://127.0.0.1:'+str(server.server_port)
        b.navigate(APP+'/scripts/browser/fixtures/map-symbol-cache.html?server='+asset_base+'&mode='+mode)
        b.wait('Boolean(window.symbolTest?.map)&&symbolTest.symbolCacheStatus("zth").ready')
        b.wait('[...document.images].filter(e=>e.isConnected&&e.dataset.mapSymbolSource?.endsWith("/mutable.png")&&e.naturalWidth>0).length>=2')
        if ENGINE=='bidi':
            b.call('session.subscribe',{'events':['network.beforeRequestSent']})
            intercept=b.call('network.addIntercept',{'phases':['beforeRequestSent'],'urlPatterns':[{'type':'pattern','protocol':'http','hostname':'127.0.0.1','port':str(server.server_port)}]})['intercept']
        else:b.call('Network.setBlockedURLs',{'urls':[asset_base+'/*',APP+'/icons/pinhead/*']})
        # Only the local resource boundary is perturbed. Preloading still uses
        # a real Blob and genuine decoding; the final bound IMG receives a
        # one-time invalid handle. Its normal load/error listeners stay intact.
        b.evaluate("""(()=>{
          const NativeImage=window.Image,descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src'),nativeCreate=URL.createObjectURL.bind(URL),mapped=new Map();let armed=true;
          window.Image=new Proxy(NativeImage,{construct(target,args){const image=Reflect.construct(target,args);image.__c25Preload=true;return image;}});
          Object.defineProperty(HTMLImageElement.prototype,'src',{...descriptor,set(value){descriptor.set.call(this,this.__c25Preload&&mapped.has(value)?mapped.get(value):value);}});
          URL.createObjectURL=blob=>{const actual=nativeCreate(blob);if(armed&&blob.size==="""+str(len(PNG)+1024)+"""){armed=false;const invalid=actual+'-final-invalid';mapped.set(invalid,actual);window.badBindingUrl=invalid;return invalid;}return actual;};
          window.bindingFailures=[];
          const rememberFailure=event=>{if(event.target instanceof HTMLImageElement&&event.target.src===window.badBindingUrl)queueMicrotask(()=>{
            const status=symbolTest.symbolCacheStatus('zth');bindingFailures.push({url:badBindingUrl,count:[...document.images].filter(e=>e.src===badBindingUrl).length,failed:status.failed,ready:status.ready});
          });};
          document.addEventListener('error',rememberFailure,true);
          window.restoreBindingBoundary=()=>{window.Image=NativeImage;Object.defineProperty(HTMLImageElement.prototype,'src',descriptor);URL.createObjectURL=nativeCreate;document.removeEventListener('error',rememberFailure,true);};
          symbolTest.repairSymbolBindings();return true;
        })()""")
        # Persist a genuine DOM error/status observation: fast local recovery
        # must not make a remote polling client miss the transient failed state.
        b.wait('bindingFailures.some(row=>row.failed>0&&!row.ready&&row.count>=2)',10)
        damaged=b.evaluate('bindingFailures.find(row=>row.failed>0&&!row.ready&&row.count>=2)');assert damaged['count']>=2,damaged
        b.wait('''(()=>{const images=[...document.images].filter(e=>e.isConnected&&e.dataset.mapSymbolSource?.endsWith('/mutable.png'));return images.length>=2&&images.every(e=>e.src!==badBindingUrl&&e.src.startsWith('blob:')&&e.complete&&e.naturalWidth===28)&&symbolTest.symbolCacheStatus('zth').ready})()''',30)
        pixel=b.evaluate('''(()=>{const e=[...document.images].find(e=>e.dataset.mapSymbolSource?.endsWith('/mutable.png'));const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(e,0,0,1,1);return [...x.getImageData(0,0,1,1).data]})()''')
        assert pixel==[255,0,0,255],pixel
        b.screenshot('binding-repaired-'+mode+'.png');checks.append({'mode':mode,'case':'verifiedOnline retained through local invalid binding and automatic repair','damaged':damaged,'pixel':pixel,'status':b.evaluate('symbolTest.symbolCacheStatus("zth")')})
        b.evaluate('(()=>{restoreBindingBoundary();return true})()')
        if ENGINE=='bidi':b.call('network.removeIntercept',{'intercept':intercept})
        else:b.call('Network.setBlockedURLs',{'urls':[]})
    (OUT/'symbol-binding-recovery.json').write_text(json.dumps({'passed':True,'protocol':ENGINE,'browser':b.version,'checks':checks,'cloudWrites':0},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'passed':True,'engine':ENGINE,'checks':len(checks)}))
except Exception:
    if b:
        detail=b.evaluate("({status:symbolTest.symbolCacheStatus('zth'),injectedUrl:window.badBindingUrl,observations:window.bindingFailures,visibility:document.visibilityState,images:[...document.images].filter(e=>e.dataset.mapSymbolSource).map(e=>({src:e.src,source:e.dataset.mapSymbolSource,complete:e.complete,width:e.naturalWidth}))})")
        (OUT/'failure.json').write_text(json.dumps(detail,ensure_ascii=False,indent=2),encoding='utf-8')
        b.screenshot('failure.png')
    raise
finally:
    if b:b.close()
    for server in servers:
        server.shutdown()
        server.server_close()
