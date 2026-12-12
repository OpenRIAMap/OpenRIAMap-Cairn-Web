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
 expression="[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+json.dumps(text)+"&&!e.disabled&&e.getBoundingClientRect().height)"
 b.wait('Boolean('+expression+')',20);b.evaluate('('+expression+').click()');time.sleep(.1)
def input_value(selector,value):
 b.evaluate("(()=>{const e=document.querySelector("+json.dumps(selector)+");if(!e)throw Error('Missing input '+"+json.dumps(selector)+");const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()")
 time.sleep(.1)
def selector(kind,slot):return '[data-workflow-control="'+(slot if slot.startswith('CAP_') else 'c27-capture-'+kind+'-'+slot)+'"] input'
def field(kind,slot,value):input_value(selector(kind,slot),value)
def value(kind,slot):return b.evaluate('document.querySelector('+json.dumps(selector(kind,slot))+').value')
def line_item():
 control='[data-workflow-control="c27-capture-plf-FIELD_LINES"]'
 b.evaluate('document.querySelector('+json.dumps(control)+').querySelector("button").click()');time.sleep(.1)
 input_value(control+' input[role="combobox"]','测试线-下行')
 b.wait('Boolean(document.querySelector('+json.dumps(control+' [role="option"]')+'))')
 b.evaluate('document.querySelector('+json.dumps(control+' [role="option"]')+').click()');time.sleep(.1)
 assert b.evaluate('document.querySelector('+json.dumps(control+' [aria-label="已选引用预览"]')+').textContent.includes("测试线-下行")')
def draw():
 click('输入测试几何');click('暂存并下一步')
 message=b.evaluate('document.querySelector("[role=alert]")?.textContent')
 if message:raise RuntimeError(message)
def station_start(abbr):
 click('station');click('新绘车站建筑面');click('下一步');click('下一步')
 assert not b.evaluate("Boolean(document.querySelector('[data-workflow-control*=\"CAP_BUREAU\"]'))")
 input_value('[aria-label="车站共用名称"]','验收车站');field('stb','CAP_ABBR',abbr)
 assert b.evaluate("document.body.innerText.includes('ZSTB_"+abbr+"')")
 click('下一步');draw()
def fill_parameters(kind,station):
 for slot,text in [('CAP_BUREAU','T'),('CAP_LINE','27'),('CAP_STATION',station)]:field(kind,slot,text)
try:
 b.navigate(APP+'/scripts/config-tools/browser/rail-c27-harness.html');b.wait('Boolean(window.railC27Acceptance)')
 click('展示线＋上下行合一绘制');click('下一步');click('下一步')
 for slot,text in [('FIELD_NAME','验收线路'),('FIELD_BUREAU','T'),('FIELD_LINE','27'),('FIELD_COLOR','123456'),('FIELD_STARTPLF','始发'),('FIELD_ENDPLF','终到')]:field('dpl',slot,text)
 click('上一步');click('下一步');assert value('dpl','FIELD_NAME')=='验收线路'
 assert b.evaluate('railC27Acceptance.commits.length')==0
 click('进入绘制');draw();assert b.evaluate('railC27Acceptance.geometry') is None
 assert b.evaluate('railC27Acceptance.commits.length')==0
 click('检查全部');click('下一次批量提交失败');click('一同全部输出')
 b.wait("document.body.innerText.includes('Injected final failure')");assert b.evaluate('railC27Acceptance.commits.length')==0
 click('一同全部输出');b.wait('railC27Acceptance.exited')
 output=b.evaluate('railC27Acceptance.commits[0].writes.map(w=>w.record)')
 assert [r['ID'] for r in output]==['ZRT27','ZRT27_D','ZRT27_U']
 assert output[1]['Name']=='验收线路-下行' and output[2]['Name']=='验收线路-上行'
 assert output[1]['startplf']=='始发' and output[2]['startplf']=='终到'
 checks.append('R2 configured ID/name/endpoints, ordinary back retention, unified reverse geometry, hidden drafts and failed atomic output retry')
 station_start('C27A');click('本次不绘制');click('下一步');click('标准上下行');click('下一步')
 fill_parameters('plf','91');line_item();click('进入绘制');draw()
 assert [value('plf',s) for s in ['CAP_BUREAU','CAP_LINE','CAP_STATION']]==['T','27','91']
 line_item();click('进入绘制');draw();click('检查全部');click('一同全部输出');b.wait('railC27Acceptance.exited')
 output=b.evaluate('railC27Acceptance.commits[1].writes.map(w=>w.record)')
 assert [r['ID'] for r in output]==['ZSTB_C27A','ZRT27PLF_91_D','ZRT27PLF_91_U']
 assert output[0]['platforms']==[{'ID':'ZRT27PLF_91_D'},{'ID':'ZRT27PLF_91_U'}]
 checks.append('new STB without existing station, no S2 railway parameters/icon URL, S10 parameter cache and exact grouped station output')
 station_start('C27B');click('绘制STA和PFB');click('下一步');fill_parameters('sta','92')
 click('进入绘制');draw();assert value('pfb','FIELD_NAME')=='验收车站'
 assert b.evaluate('document.querySelector("[data-workflow-control=\\"c27-capture-pfb-FIELD_STAID\\"] small").textContent.includes("ZRT27STA_92")')
 click('进入绘制');draw();click('标准上下行');click('下一步')
 assert [value('plf',s) for s in ['CAP_BUREAU','CAP_LINE','CAP_STATION']]==['T','27','92']
 line_item();click('进入绘制');draw();line_item();click('进入绘制');draw();click('检查全部');click('一同全部输出');b.wait('railC27Acceptance.exited')
 output=b.evaluate('railC27Acceptance.commits[2].writes.map(w=>w.record)')
 assert [r['Kind'] for r in output]==['STB','STA','PFB','PLF','PLF']
 assert output[2]['staID']==output[1]['ID'] and output[3]['staID']==output[1]['ID']
 checks.append('S5 cached parameters prefill S7/S10 and complete STA/PFB pair stays private until one final output')
 station_start('C27M');click('本次不绘制');click('下一步');click('自行控制数量');click('下一步')
 fill_parameters('plf','93');field('plf','CAP_MANUAL_ID','Z_CUSTOM_PLF');line_item();click('进入绘制');draw();click('检查全部');click('一同全部输出');b.wait('railC27Acceptance.exited')
 assert b.evaluate('railC27Acceptance.commits[3].writes[1].record.ID')=='Z_CUSTOM_PLF'
 checks.append('custom platform count retains the explicitly entered complete ID without inventing a new numbering formula')
 click('ID batch');assert not b.evaluate("document.body.innerText.includes('预检通过')")
 input_value('[aria-label="批量修改的新ID"]','A_RENAMED');click('预检');b.wait("document.body.innerText.includes('预检通过')")
 assert b.evaluate('railC27Acceptance.applied') is None
 click('确认并批量替换');b.wait('Boolean(railC27Acceptance.applied)')
 assert b.evaluate('railC27Acceptance.applied.writes.find(w=>w.before.ID==="A").after.Name')=='未保存名称'
 assert b.evaluate('railC27Acceptance.applied.writes.find(w=>w.before.ID==="P0").after.lines[0].ID')=='A_RENAMED'
 checks.append('ID window independent new-ID input, explicit precheck, exact incoming references and unsaved source fields preserved')
 b.screenshot('rail-c27-'+ENGINE+'.png')
 (OUT/('rail-c27-'+ENGINE+'.json')).write_text(json.dumps({'checks':checks,'scope':'production c27 components and actual immutable configuration with isolated geometry/commit bridge; native full-app STA click separately verified','browser':b.version},ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(checks,ensure_ascii=False))
except Exception:
 print(b.evaluate('document.body.innerText.slice(-6000)'));b.screenshot('rail-c27-failure-'+ENGINE+'.png');raise
finally:b.close()
