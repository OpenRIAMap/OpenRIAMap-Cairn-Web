"""Local-only gestures against actual RuleDrivenLayer, dialogs and startup loader."""
import os,json,time
from urllib.request import build_opener,ProxyHandler,Request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
port=os.environ['CAIRNMAP_CDP_PORT']
checks=[]
def browser(path):
    page=json.load(build_opener(ProxyHandler({})).open(Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
    os.environ['CAIRNMAP_CDP_TARGET']=page['id']
    b=Browser();b.call('Page.navigate',{'url':APP_URL+path});return b
def click_point(b,p):
    for kind in ['mouseMoved','mousePressed','mouseReleased']:
        b.call('Input.dispatchMouseEvent',{'type':kind,'x':p['x'],'y':p['y'],**({'button':'left','clickCount':1} if kind!='mouseMoved' else {})})
        if kind=='mouseMoved':time.sleep(.2)
def finish(b):
    assert not b.errors,b.errors
    b.call('Page.close');b.ws.close()

b=browser('/scripts/browser/fixtures/c24-stability.html')
try:
    b.wait('Boolean(window.stability?.map)&&document.querySelectorAll("[data-road-ink]").length>0',60)
    time.sleep(.4);b.evaluate('stability.capture()');time.sleep(.1)
    before_selection=b.evaluate('stability.metrics()')
    p=b.evaluate('stability.point(-80,0)');click_point(b,p)
    b.wait('document.querySelector(".leaflet-ria-overlay-top-pane path")!==null',30)
    time.sleep(.25)
    assert b.evaluate('stability.retained()'),'selection/hover rebuilt the road SVG'
    after_selection=b.evaluate('stability.metrics()')
    assert after_selection==before_selection,(before_selection,after_selection)
    checks.append({'case':'actual feature selection and hover retain SVG with zero road draws, plan rebuilds and disposals','before':before_selection,'after':after_selection})
    b.screenshot('selection-retains-road.png')
    b.evaluate('stability.close();stability.capture()');time.sleep(.15)
    # Observe every visible animation frame, not only a final screenshot.
    b.evaluate('''window.zoomFrames=[];window.recordZoom=true;function sample(){if(!window.recordZoom)return;zoomFrames.push([...document.querySelectorAll('[data-road-continuity]')].map(e=>({visibility:getComputedStyle(e).visibility,display:getComputedStyle(e).display,transform:e.style.transform})));requestAnimationFrame(sample);}sample();stability.zoom(7);''')
    time.sleep(.65);b.evaluate('window.recordZoom=false')
    frames=b.evaluate('zoomFrames');assert frames and all(frame and all(x['visibility']!='hidden' and x['display']!='none' for x in frame) for frame in frames),frames
    checks.append({'case':'continuous SVG remains visible throughout zoom animation','frames':len(frames)})
    b.evaluate('stability.zoom(5)');time.sleep(.6)
    # Select the actual polygon through its visible label.
    click_point(b,b.evaluate('stability.point(0,45)'));b.wait('document.querySelector(".leaflet-ria-overlay-top-pane path")!==null')
    b.evaluate('window.selectedPaths=[...document.querySelectorAll(".leaflet-ria-overlay-top-pane path")]');
    assert b.evaluate('selectedPaths.some(e=>(e.getAttribute("d").match(/M/g)||[]).length>=3)'), 'multipart outline or hole was lost'
    b.evaluate('stability.zoom(4)');time.sleep(.6)
    assert b.evaluate('selectedPaths.length>0&&selectedPaths.every(e=>e.isConnected)'),'selected polygon disappeared outside the ordinary zoom interval'
    b.screenshot('selection-below-zoom.png')
    b.evaluate('stability.zoom(5)');time.sleep(.6)
    assert b.evaluate('selectedPaths.every(e=>e.isConnected)'),'unchanged selection was replaced on zoom re-entry'
    b.evaluate('stability.close()');b.wait('document.querySelectorAll(".leaflet-ria-overlay-top-pane path").length===0')
    checks.append('polygon selection survives 5 -> 4 -> 5 and clears on closing its card')
    for dark in [False,True]:
        b.evaluate('document.documentElement.dataset.colorScheme='+json.dumps('dark' if dark else 'light'))
        b.click('整包测试长报告');b.wait('document.querySelector(".cm-dialog-body")!==null')
        before=b.evaluate('document.querySelector(".cm-dialog-heading").getBoundingClientRect().top')
        rect=b.evaluate('(()=>{const r=document.querySelector(".cm-dialog-body").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()')
        b.call('Input.dispatchMouseEvent',{'type':'mouseWheel','x':rect['x'],'y':rect['y'],'deltaX':0,'deltaY':800})
        time.sleep(.2)
        metrics=b.evaluate('(()=>{const h=document.querySelector(".cm-dialog-heading"),d=document.querySelector(".cm-dialog-body"),r=h.getBoundingClientRect();return {top:r.top,scroll:d.scrollTop,headerOwnsTop:h.contains(document.elementFromPoint(r.x+5,r.y+3)),horizontal:d.scrollWidth-d.clientWidth};})()')
        assert abs(metrics['top']-before)<1 and metrics['scroll']>0 and metrics['headerOwnsTop'] and metrics['horizontal']<=1,metrics
        b.screenshot('config-dialog-'+('dark' if dark else 'light')+'.png');b.click('关闭')
    checks.append('physical wheel scrolling keeps a sealed, stationary configuration dialog heading in both themes')
    b.click('模拟新导入');b.wait('document.querySelector("[aria-label=收起迁移提示]")!==null')
    original=b.evaluate('JSON.stringify(stability.migration())')
    height=b.evaluate('document.querySelector("[aria-label=迁移处理提示]").getBoundingClientRect().height')
    b.click('收起迁移提示')
    assert b.evaluate('document.querySelector("[aria-label=迁移处理提示]").getBoundingClientRect().height')<height
    b.click('关闭迁移提示')
    assert b.evaluate('document.querySelector("[aria-label=迁移处理提示]")===null')
    assert b.evaluate('JSON.stringify(stability.migration())')==original
    b.click('异步补齐摘要');time.sleep(.1)
    assert b.evaluate('document.querySelector("[aria-label=迁移处理提示]")===null')
    b.click('迁移提示');b.wait('document.querySelector("[aria-label=收起迁移提示]")!==null')
    (OUT/'downloads').mkdir(exist_ok=True)
    b.call('Browser.setDownloadBehavior',{'behavior':'allow','downloadPath':str(OUT/'downloads')})
    b.click('下载导入原件')
    until=time.time()+10
    while time.time()<until and not (OUT/'downloads/original.zip').exists():time.sleep(.1)
    assert (OUT/'downloads/original.zip').read_bytes()==bytes([1,2,3,4])
    b.screenshot('migration-reopened.png')
    checks.append('migration collapse/close leave attachment intact; metadata update stays closed; reopening downloads identical original bytes')
    finish(b)
except Exception:
    b.screenshot('stability-failure.png');print(json.dumps({'errors':b.errors,'text':b.evaluate('document.body.innerText.slice(0,1800)')},ensure_ascii=False));b.ws.close();raise

for case in ['same','updated','storage','offline','badHash','unsupported','nocache','offline&dataFailure=1']:
    b=browser('/scripts/browser/fixtures/c24-startup.html?case='+case)
    try:
        b.wait('Boolean(window.startup)',45)
        name=case.split('&')[0]
        if name in ['same','updated','storage']:
            b.wait('startup.events.some(e=>e.name==="first-frame")',45)
            events=b.evaluate('startup.events');active=next(e for e in events if e['name']=='configuration-activated')
            expected=b.evaluate('startup.identity.revision' if name=='same' else 'startup.target.revision')
            assert active['revision']==expected,events
            assert sum(e['name']=='configuration-activated' for e in events)==1
            assert (sum(e['name']=='configuration-download' for e in events)==0)==(name=='same')
            assert not b.evaluate('Boolean(document.querySelector("[data-global-loading]"))')
            checks.append({'case':'startup '+case,'events':events})
        else:
            b.wait('document.body.innerText.includes("配置加载失败")',45)
            assert not b.evaluate('Boolean(document.querySelector("[data-map-mounted]"))')
            assert not b.evaluate('document.body.innerText.includes("运行数据读取失败")')
            disabled=b.evaluate('[...document.querySelectorAll("button")].find(e=>e.textContent.includes("确认，使用本地配置")).disabled')
            assert disabled==(name=='nocache')
            b.screenshot('startup-'+case.replace('&','-').replace('=','-')+'.png')
            if not disabled:
                b.click('确认，使用本地配置')
                if 'dataFailure' in case:b.wait('document.body.innerText.includes("运行数据读取失败")',30)
                else:b.wait('startup.events.some(e=>e.name==="first-frame")',30)
                assert b.evaluate('startup.snapshot().identity.revision===startup.identity.revision')
            else:
                attempt=b.evaluate('startup.attempt')
                b.call('Input.dispatchKeyEvent',{'type':'keyDown','key':'Escape','code':'Escape','windowsVirtualKeyCode':27})
                assert not b.evaluate('Boolean(document.querySelector("[data-map-mounted]"))')
                b.click('再次尝试')
                b.wait('Boolean(window.startup)&&startup.attempt>'+str(attempt),45)
                b.wait('document.body.innerText.includes("配置加载失败")',45)
                assert b.evaluate('startup.attempt')==attempt+1
                checks.append('retry button performs one real page reload; absent cache cannot be accepted or dismissed')
            checks.append('explicit configuration recovery and failure priority: '+case)
        finish(b)
    except Exception:
        b.screenshot('startup-failure.png');print(json.dumps({'case':case,'errors':b.errors,'text':b.evaluate('document.body.innerText.slice(0,1800)')},ensure_ascii=False));b.ws.close();raise

report={'passed':True,'checks':checks,'liveCloudWrites':0}
(OUT/'c24-stability-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))
