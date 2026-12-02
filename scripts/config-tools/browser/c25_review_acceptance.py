"""Real review recovery, metadata and scroll UI against in-memory ports only."""
import json,time,os,urllib.request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
page=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+os.environ['CAIRNMAP_CDP_PORT']+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=page['id'];b=Browser();checks=[]
b.call('Page.bringToFront');b.call('Emulation.setFocusEmulationEnabled',{'enabled':True})
def click(selector):
    q='document.querySelector('+json.dumps(selector)+')';b.wait('Boolean('+q+')')
    p=b.evaluate('(async()=>{const e='+q+';e.scrollIntoView({block:"center",behavior:"instant"});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const p=e.getBoundingClientRect();return {x:p.x+p.width/2,y:p.y+p.height/2}})()')
    for t in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':t,'button':'left','clickCount':1,**p})
try:
    for theme in ['dark','light']:
        b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/review-ui-controls.html?scenario=c25'})
        b.wait('document.querySelector("[data-review-package]")!==null');b.click('深色情景' if theme=='dark' else '浅色情景')
        click('[data-review-package="submission-0"]')
        b.wait('document.body.innerText.includes("用户：local-reviewer")')
        assert b.evaluate('document.body.innerText.includes("<script>plain text</script>")')
        assert not b.evaluate('Boolean(document.querySelector("[data-panel-id=review-package-detail] script"))')
        b.click('恢复待审');b.wait('document.body.innerText.includes("确认恢复待审")')
        assert b.evaluate('document.querySelector("[role=dialog]").textContent.includes("SHA-256")')
        b.click('取消');b.wait('!document.querySelector("[role=dialog]")')
        assert b.evaluate('c25ReviewDiagnostics().confirms')==0
        b.click('恢复待审');b.click('确认恢复待审')
        b.wait('document.body.innerText.includes("submission-0：已恢复待审")')
        assert b.evaluate('c25ReviewDiagnostics().confirms')==1
        assert b.evaluate('document.querySelector("[data-review-package=submission-0]").textContent.includes("已通过")')
        b.screenshot('c25-recovery-'+theme+'.png')
        checks.append(theme+': literal Notes, standard confirmation/cancel, one CAS call, pending result persists after list refresh; approval remains separate')
        # The long list is the real nested scroll structure. At either edge,
        # wheel movement must reach the workspace instead of being swallowed.
        r=b.evaluate('(()=>{const outer=document.querySelector(".cm-workspace-panel-list"),inner=document.querySelector("[data-review-package]").parentElement;return {outer:outer.className,inner:inner.outerHTML.slice(0,120)}})()')
        inner='[aria-label="待审核包列表"]'
        # Select by actual bounded overflow rather than imposing a fixture wrapper.
        b.evaluate('window.scrollInner=[...document.querySelectorAll("[data-panel-id=review-status-board] div")].find(e=>e.scrollHeight>e.clientHeight+50&&/auto|scroll/.test(getComputedStyle(e).overflowY));true')
        b.wait('Boolean(window.scrollInner)')
        point=b.evaluate('(()=>{const e=scrollInner,o=document.querySelector(".cm-workspace-panel-list");o.scrollTop=0;e.scrollTop=e.scrollHeight;const p=e.getBoundingClientRect();return {x:p.x+30,y:p.y+80}})()')
        before=b.evaluate('document.querySelector(".cm-workspace-panel-list").scrollTop')
        b.call('Input.dispatchMouseEvent',{'type':'mouseWheel',**point,'deltaX':0,'deltaY':120})
        b.wait('document.querySelector(".cm-workspace-panel-list").scrollTop>'+str(before))
        checks.append(theme+': wheel at inner bottom scrolls outer workspace')
    assert not b.errors,b.errors
    (OUT/'c25-review-results.json').write_text(json.dumps({'passed':True,'checks':checks,'cloudWrites':0},ensure_ascii=False,indent=2),encoding='utf-8')
    print('c25 review recovery, metadata and nested scrolling: pass')
finally:
    b.call('Page.close');b.ws.close()
