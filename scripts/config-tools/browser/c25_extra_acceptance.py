"""Production recovery UI and empty-world first paint, using isolated fixtures."""
import json,os,urllib.request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
port=os.environ['CAIRNMAP_CDP_PORT']
page=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=page['id'];b=Browser();checks=[]
def fill(selector,value):
    b.evaluate('(()=>{const e=document.querySelector('+json.dumps(selector)+');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,'+json.dumps(value)+');e.dispatchEvent(new Event("input",{bubbles:true}));})()')
try:
    for scenario in ['c25-origin','c25-origin-old-backend','c25-origin-old-broker']:
        b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/review-ui-controls.html?scenario='+scenario})
        b.wait('document.querySelector("[data-review-package]")!==null',60)
        b.evaluate('document.querySelector("[data-review-package=submission-0]").click()')
        b.click('恢复发布待审')
        selector='input[aria-label="原失败发布 ID submission-0"]'
        b.wait('Boolean(document.querySelector('+json.dumps(selector)+'))')
        assert b.evaluate('c25ReviewDiagnostics().confirms')==0
        fill(selector,'review-original-one');b.click('恢复发布待审')
        if scenario.endswith(('old-backend','old-broker')):
            b.wait('document.body.innerText.includes("服务端尚未支持原失败发布定位")')
            assert b.evaluate('c25ReviewDiagnostics().confirms')==0
            checks.append(scenario+': capability/hint-echo guard blocks confirmation')
        else:
            b.wait('document.body.innerText.includes("确认恢复 1 个包")')
            b.click('确认恢复 1 个包');b.wait('document.body.innerText.includes("submission-0：已恢复待审")')
            assert b.evaluate('c25ReviewDiagnostics().confirms')==1
            checks.append('legacy origin input -> new readonly precheck -> standard confirmation -> one CAS request')
        b.screenshot(scenario+'.png')
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/unpublished-world.html'})
    b.wait('Boolean(window.unpublishedFixture?.dataset?.unpublished)&&!window.unpublishedFixture.loading',60)
    state=b.evaluate('({dataset:unpublishedFixture.dataset,stages:unpublishedFixture.stages,failure:unpublishedFixture.failure,calls:unpublishedFixture.calls})')
    assert state['failure'] is None
    assert state['dataset']['features']==[] and not state['dataset'].get('releaseId') and not state['dataset'].get('cacheProof')
    assert not any('current/worlds/laputa.json' in url for url in state['calls'])
    assert any(row['name']=='world-first-paint' and row['status']=='success' for row in state['stages'])
    checks.append('verified unpublished laputa: real RuleDrivenLayer empty first paint completes, no failure modal or fabricated formal identity')
    b.screenshot('unpublished-first-paint.png')
    b.click('打开未发布世界采集入口');b.wait('document.body.innerText.includes("开始测绘(完整)")')
    b.click('开始测绘(完整)');b.wait('document.body.innerText.includes("要素分类")')
    checks.append('unpublished laputa opens the production full mapping workspace with classification controls')
    b.click('模拟首次发布后重新检查')
    b.wait('window.unpublishedFixture?.dataset?.releaseId==="test-global"',40)
    checks.append('next verified publication replaces the unpublished state and enters normal cache path')
    for scenario in ['invalid','network']:
        b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/unpublished-world.html?scenario='+scenario})
        b.wait('Boolean(window.unpublishedFixture?.failure)',40)
        assert not b.evaluate('Boolean(window.unpublishedFixture.dataset?.unpublished)')
        checks.append(scenario+': not converted into an empty unpublished world')
    (OUT/'c25-extra-results.json').write_text(json.dumps({'checks':checks},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(checks,ensure_ascii=False))
finally:
    b.call('Page.close');b.ws.close()
