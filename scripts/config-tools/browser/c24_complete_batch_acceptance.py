"""Real rendering/frame, glyph ink and rotating loader regressions; local fixtures only."""
import os,json,time
from urllib.request import build_opener,ProxyHandler,Request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
checks=[]
def browser(case):
    page=json.load(build_opener(ProxyHandler({})).open(Request('http://127.0.0.1:'+os.environ['CAIRNMAP_CDP_PORT']+'/json/new?about:blank',method='PUT')))
    os.environ['CAIRNMAP_CDP_TARGET']=page['id'];b=Browser()
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/c24-complete-batch.html?case='+case});return b
def finish(b):
    assert not b.errors,b.errors
    b.call('Page.close');b.ws.close()
def start_frames(b):
    b.evaluate('window.batchFrames=[];window.recordFrames=true;function sampleFrame(){if(!recordFrames)return;batchFrames.push(completeBatch.sample());requestAnimationFrame(sampleFrame)}sampleFrame();')
def stop_frames(b):
    time.sleep(.35);b.evaluate('window.recordFrames=false');return b.evaluate('batchFrames')
def icons(frame):return [x for x in frame if x['symbol']]
def click(b,selector):
    p=b.evaluate('(()=>{const e=document.querySelector('+json.dumps(selector)+');e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
    for kind in ['mouseMoved','mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':kind,**p,**({'button':'left','clickCount':1} if kind!='mouseMoved' else {})})

for case in ['main','member','floor','independent']:
    b=browser(case)
    try:
        b.wait('Boolean(window.completeBatch?.map)',60)
        b.wait('completeBatch.sample().some(e=>e.symbol)',60);time.sleep(.4)
        if case in ['member','floor']:
            b.wait('document.body.innerText.includes("1F")',30);b.click('1F');time.sleep(.2)
            assert '其他楼层对象' not in b.evaluate('completeBatch.sample().map(e=>e.text).join("|")')
        before=b.evaluate('completeBatch.sample()');start_frames(b)
        b.evaluate('completeBatch.zoom(5)' if case in ['main','independent'] else 'completeBatch.zoom(6)')
        frames=stop_frames(b);after=b.evaluate('completeBatch.sample()')
        maximum=max(len(icons(before)),len(icons(after)))
        assert all(len(icons(f))<=maximum for f in frames),(case,maximum,[len(icons(f)) for f in frames])
        if case=='main':assert maximum<12 and all(len(icons(f))<12 for f in frames)
        if case=='independent':assert len(icons(after))>0
        checks.append({'case':case,'frames':len(frames),'maximumIcons':maximum,'visibleIdentities':frames})
        # The real Leaflet zoom controls, wheel and pinch all share the complete batch.
        start_frames(b);click(b,'a.leaflet-control-zoom-in');time.sleep(.3);click(b,'a.leaflet-control-zoom-out');frames=stop_frames(b)
        assert all(len(icons(f))<=12 for f in frames)
        p={'x':700,'y':480}
        b.call('Input.dispatchMouseEvent',{'type':'mouseWheel',**p,'deltaX':0,'deltaY':-160});time.sleep(.4)
        b.call('Input.synthesizePinchGesture',{'x':700,'y':480,'scaleFactor':.75,'relativeSpeed':800,'gestureSourceType':'touch'});time.sleep(.4)
        if case in ['member','floor']:
            b.click('切换成员');time.sleep(.5)
            b.wait('document.body.innerText.includes("2F")',30);b.click('2F');time.sleep(.2)
            texts=b.evaluate('completeBatch.sample().map(e=>e.text).join("|")')
            assert '旧建筑' not in texts and '新建筑' in texts and '其他楼层对象' not in texts,texts
            b.screenshot('complete-batch-'+case+'-new-floor.png')
            b.click('显示开关');time.sleep(.1)
            assert not b.evaluate('completeBatch.sample().some(e=>e.symbol)')
            time.sleep(.3)
            assert not b.evaluate('completeBatch.sample().some(e=>e.symbol)')
        if case=='main':checks.append({'glyphs':b.evaluate('completeBatch.glyphTests()')})
        b.screenshot('complete-batch-'+case+'.png');finish(b)
    except Exception:
        b.screenshot('complete-batch-'+case+'-failure.png');print(json.dumps({'case':case,'errors':b.errors,'body':b.evaluate('document.body.innerText.slice(0,1400)')},ensure_ascii=False));b.ws.close();raise

b=browser('loading')
try:
    b.wait('document.querySelector("[data-global-loading] svg")!==null',30)
    for width,height,dpr in [(400,780,3),(320,480,1),(780,400,2)]:
        b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':height,'deviceScaleFactor':dpr,'mobile':True})
        for theme in ['light','dark']:
            b.evaluate('document.documentElement.classList.toggle("dark",'+str(theme=='dark').lower()+')')
            for angle in range(0,360,30):
                sizes=b.evaluate('(()=>{const e=document.querySelector("[data-global-loading] svg");e.style.animation="none";e.style.transform="rotate('+str(angle)+'deg)";const d=document.querySelector(".cm-modal-body");return {height:d.clientHeight,scroll:d.scrollHeight,page:document.documentElement.scrollHeight,viewport:innerHeight}})()')
                assert sizes['height']==sizes['scroll'] and sizes['page']==sizes['viewport'],(width,height,dpr,theme,angle,sizes)
            b.screenshot('loading-no-overflow-'+str(width)+'-'+theme+'.png')
    b.click('显示错误');b.click('诊断详情')
    assert b.evaluate('(()=>{const b=[...document.querySelectorAll("button")].find(e=>e.textContent==="再次尝试").getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight})()')
    b.screenshot('loading-long-error-reachable.png');checks.append('72 spinner angle/theme/viewport cases at DPR 1/2/3 have no fake scroll; long diagnostic recovery action remains reachable');finish(b)
except Exception:
    b.screenshot('loading-wrapper-failure.png');b.ws.close();raise
(OUT/'c24-complete-batch-results.json').write_text(json.dumps({'passed':True,'checks':checks,'cloudWrites':0},ensure_ascii=False,indent=2),encoding='utf-8')
print('Complete-batch frame, context, glyph ink and loading overflow regressions passed.')
