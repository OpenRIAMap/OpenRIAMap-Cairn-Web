"""Real Chromium/Firefox DOM of shared production components; isolated local bridge fixture only."""
import base64,json,os,pathlib,sys,time,urllib.request,websocket
sys.stdout.reconfigure(encoding='utf-8')
OUT=pathlib.Path(os.environ.get('CAIRNMAP_ACCEPTANCE_OUT','artifacts/rail-c27'));OUT.mkdir(parents=True,exist_ok=True)
APP=os.environ.get('CAIRNMAP_APP_URL','http://127.0.0.1:5298').rstrip('/')
ENGINE=os.environ.get('CAIRNMAP_BROWSER_PROTOCOL','cdp');PORT=int(os.environ.get('CAIRNMAP_BROWSER_PORT',os.environ.get('CAIRNMAP_CDP_PORT','9502')))
class Driver:
    def __init__(self):
        self.seq=0;self.blocked=0;self.errors=[]
        if ENGINE=='bidi':
            self.ws=websocket.create_connection(f'ws://127.0.0.1:{PORT}/session',suppress_origin=True,timeout=45)
            self.version=self.call('session.new',{'capabilities':{}})['capabilities']
            self.context=self.call('browsingContext.create',{'type':'tab'})['context']
            self.call('session.subscribe',{'events':['log.entryAdded'],'contexts':[self.context]})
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
            if value.get('method')=='Runtime.exceptionThrown':self.errors.append(value['params'])
            if value.get('method')=='log.entryAdded' and value['params'].get('type')=='javascript' and value['params'].get('level')=='error':self.errors.append(value['params'])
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
                if self.evaluate('document.body !== null && ('+expression+')'):return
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
