"""Real Chromium/Firefox DOM of shared production components; isolated local bridge fixture only."""
import base64,json,os,pathlib,sys,time,urllib.request,websocket
sys.stdout.reconfigure(encoding='utf-8')
OUT=pathlib.Path(os.environ.get('CAIRNMAP_ACCEPTANCE_OUT','artifacts/rail-v2'));OUT.mkdir(parents=True,exist_ok=True)
APP=os.environ.get('CAIRNMAP_APP_URL','http://127.0.0.1:5298').rstrip('/')
ENGINE=os.environ.get('CAIRNMAP_BROWSER_PROTOCOL','cdp');PORT=int(os.environ.get('CAIRNMAP_BROWSER_PORT',os.environ.get('CAIRNMAP_CDP_PORT','9502')))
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

b=Driver();checks=[]
def click(text):
 expr="[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+json.dumps(text)+"&&!e.disabled)"
 b.wait('Boolean('+expr+')');b.evaluate('('+expr+').click()');time.sleep(.15)
def set_field(label,value):
 b.evaluate("(()=>{const e=document.querySelector('[aria-label=\""+label+"\"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));})()")
try:
 b.navigate(APP+'/scripts/config-tools/browser/rail-v2-harness.html');b.wait('Boolean(window.railAcceptance)')
 assert b.evaluate('railAcceptance.value[0].Avaliable') is False
 assert b.evaluate('railAcceptance.value[0].IOMode')==0
 click('添加一项');b.wait('railAcceptance.value.length===2');click('删除第 2 项');assert b.evaluate('railAcceptance.value[0].unknown')=='keep';checks.append('nested false/zero and unknown fields survive real add/remove controls')
 click('turnout');b.wait("document.body.innerText.includes('道岔 1/3')");click('确认信息并绘制');click('输入测试几何');click('确认位置并设置 Default');b.wait("document.body.innerText.includes('道岔 3/3')");assert b.evaluate("railAcceptance.draft.slots[Object.keys(railAcceptance.draft.slots).find(k=>railAcceptance.draft.slots[k]==='A')]")=='A';click('确认并保存');b.wait('railAcceptance.saved');checks.append('TOJ three pages, false Auto, endpoint geometry and unique default prefill')
 click('railway');assert b.evaluate("[...document.querySelectorAll('section[aria-label=\"铁路任务选择\"] button')].length")==5
 click('单独绘制展示线');click('绘制 展示线');b.wait('Boolean(document.querySelector(\'[aria-label="私有要素 ID"]\'))');set_field('私有要素 ID','D_TEST')
 # Return to task summary and revisit without submitting: the real component
 # must retain partially filled information while public output stays empty.
 click('返回');click('绘制 展示线');b.wait("document.querySelector('[aria-label=\"私有要素 ID\"]').value==='D_TEST'");assert b.evaluate('railAcceptance.commits.length')==0;checks.append('private page ordinary back/revisit preserves unsaved information without public output')

 def form_value(label,value):
  b.evaluate("(()=>{const l=[...document.querySelectorAll('label')].find(e=>e.textContent.includes("+json.dumps(label)+"));if(!l)throw Error('Missing form label');const e=l.querySelector('input,textarea');Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()")
  time.sleep(.1)
 for label,value in [('线路名','测试展示线'),('标准色号','#123456'),('起点站台名','起点'),('终点站台名','终点')]:form_value(label,value)
 click('进入绘制');click('输入测试几何');click('确认并暂存');b.wait("document.body.innerText.includes('已暂存 · 返回修改')");assert b.evaluate('railAcceptance.commits.length')==0
 assert b.evaluate('railAcceptance.geometry') is None
 click('下一次批量提交失败');click('一同全部输出');b.wait("document.body.innerText.includes('Injected batch failure')");assert b.evaluate('railAcceptance.commits.length')==0
 click('一同全部输出');b.wait('railAcceptance.exited');assert b.evaluate('railAcceptance.commits.length')==1;assert b.evaluate('railAcceptance.commits[0].writes[0].record.Kind')=='DPL';checks.append('completed private geometry hides, failed final batch retains drafts, retry outputs exactly one DPL')
 # Current TOJ creation host, own c27 formula and real configured controls.
 click('toj-create');b.wait("document.body.innerText.includes('道岔 1/3')")
 def control_value(control,value,tag='input'):
  selector='[data-workflow-control="'+control+'"] '+tag
  b.evaluate("(()=>{const e=document.querySelector("+json.dumps(selector)+");if(!e)throw Error('Missing configured control');Object.getOwnPropertyDescriptor("+('HTMLSelectElement' if tag=='select' else 'HTMLInputElement')+".prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event("+json.dumps('change' if tag=='select' else 'input')+",{bubbles:true}));})()")
 def toggle_control(control,text):
  b.evaluate("[...document.querySelectorAll('[data-workflow-control=\""+control+"\"] button')].find(e=>e.textContent.trim()==="+json.dumps(text)+").click()")
 control_value('c26-create-toj-0','测试道岔');control_value('toj-category-abbr','HHBE');control_value('toj-abbr','CDA')
 toggle_control('c26-create-toj-2','是');toggle_control('c26-create-toj-4','否')
 click('添加运行线')
 def choose_line(index,name):
  b.evaluate("(()=>{const e=document.querySelectorAll('[data-workflow-control=\"c26-create-toj-3\"] input[role=combobox]')["+str(index)+"];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(name)+");e.dispatchEvent(new Event('input',{bubbles:true}));})()")
  b.wait("Boolean(document.querySelector('[role=option]'))");b.evaluate("document.querySelector('[role=option]').click()")
 choose_line(0,'A');click('添加运行线');choose_line(1,'B')
 b.evaluate("(()=>{const e=document.querySelectorAll('[data-workflow-control=\"c26-create-toj-3\"] select')[1];Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'2');e.dispatchEvent(new Event('change',{bubbles:true}));})()")
 b.wait("document.querySelector('[aria-label=\"道岔 ID 预览\"]').textContent.includes('ZTOJ_HHBE_CDA')")
 control_value('toj-abbr','');click('下一步：定位道岔');b.wait("document.querySelector('[role=alert]')?.textContent.includes('字符简称')")
 control_value('toj-abbr','CDA');click('下一步：定位道岔');click('输入测试几何');click('确认位置')
 b.wait("document.body.innerText.includes('道岔 3/3')")
 assert b.evaluate("document.querySelector('[aria-label=\"道岔默认出口\"]').value")=='A'
 assert b.evaluate("document.querySelector('[aria-label=\"道岔默认出口\"]').textContent.includes('B (B)')")
 click('返回定位');b.wait('railAcceptance.geometry?.parts[0].x===50');click('确认位置')
 click('下一次批量提交失败');click('输出道岔');b.wait("document.querySelector('[role=alert]')?.textContent.includes('Injected turnout failure')")
 assert b.evaluate('railAcceptance.created') is None
 click('输出道岔');b.wait('Boolean(railAcceptance.created)')
 assert b.evaluate('railAcceptance.created[0].record.ID')=='ZTOJ_HHBE_CDA'
 assert b.evaluate('railAcceptance.created[0].record.Auto') is False
 assert b.evaluate('railAcceptance.created[0].record.lines[0].IOMode')==0
 assert b.evaluate('railAcceptance.created[0].record.lines[1].IOMode')==2
 assert b.evaluate('railAcceptance.created[0].record.TOJ_ABBR') is None
 checks.append('current TOJ three-page creation: own ID formula, clear/refill, real RLE search, Chinese numeric modes, unique default, restored point and failure retry')
 b.screenshot('rail-v2-'+ENGINE+'.png')
 (OUT/('rail-v2-'+ENGINE+'.json')).write_text(json.dumps({'checks':checks,'scope':'shared production React controls with isolated geometry/commit bridge; directed routing and atomic owner checks are separate tests','browser':b.version},ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(checks,ensure_ascii=False))
except Exception:
 print(b.evaluate("[...document.querySelectorAll('label')].map(e=>e.textContent)"));b.screenshot('rail-v2-failure-'+ENGINE+'.png');raise
finally:b.close()
