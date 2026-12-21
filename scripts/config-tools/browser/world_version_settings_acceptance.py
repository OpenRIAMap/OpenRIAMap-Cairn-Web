"""Use the real Settings card and modal; delay remote status after a local refresh."""
import json,os,urllib.request
from browser_check import Browser, APP_URL, OUT

assert APP_URL.startswith('http://127.0.0.1:')
checks=[]
for scenario in ['persisted','memory-only']:
 target=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+os.environ['CAIRNMAP_CDP_PORT']+'/json/new?about:blank',method='PUT')))
 os.environ['CAIRNMAP_CDP_TARGET']=target['id'];b=Browser()
 b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/world-version-settings.html?scenario='+scenario})
 b.wait('Boolean(window.worldVersionSettingsFixture)',40)
 b.click('数据和符号资源')
 assert b.evaluate("document.body.innerText.includes('世界数据版本')")
 card="[...document.querySelectorAll('details')].find(e=>e.querySelector(':scope>summary')?.textContent==='数据发布身份'&&e.textContent.includes('data-eden-first')).parentElement"
 versions="[...("+card+").querySelectorAll('span[title^=\"正式版本：\"]')].map(e=>e.textContent.trim())"
 b.wait('(()=>{try{return JSON.stringify('+versions+')===JSON.stringify(["24","24"])}catch{return false}})()',40)
 b.evaluate("("+card+").querySelector('details').open=true")
 b.wait("[...("+card+").querySelectorAll('button')].some(e=>e.textContent==='调拨当前版本')")
 b.click('调拨当前版本')
 b.wait("Boolean(document.querySelector('[aria-label=\"世界版本管理\"]'))")
 b.evaluate("(()=>{const e=document.querySelector('textarea[aria-label=\"调整原因\"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'首次采集编号修正');e.dispatchEvent(new Event('input',{bubbles:true}));})()")
 b.click('预检')
 b.wait("[...document.querySelectorAll('button')].some(e=>e.textContent==='确认执行'&&!e.disabled)")
 b.click('确认执行')
 b.wait("document.body.innerText.includes('确认调拨世界版本')")
 b.evaluate("[...document.querySelectorAll('button')].filter(e=>e.textContent==='确认执行'&&!e.disabled).at(-1).click()")
 b.wait("document.body.innerText.includes('已排队')")
 b.click('查询进度')
 b.wait("document.body.innerText.includes('任务已完成')",40)
 expected=['1','24'] if scenario=='memory-only' else ['1','1']
 b.wait('JSON.stringify('+versions+')===JSON.stringify('+json.dumps(expected)+')',40)
 result={'scenario':scenario,'versions':b.evaluate(versions),'localStoreVersion':b.evaluate('window.worldVersionSettingsFixture.localVersion()'),'loadingWorld':b.evaluate('window.worldVersionSettingsFixture.loadingWorld()'),'runtimeErrors':b.errors,'cardText':b.evaluate('('+card+').innerText')}
 assert result['localStoreVersion']==1 and result['versions']==expected and result['loadingWorld'] is None,result
 assert '当前显示版本：1' in result['cardText'],result
 if scenario=='memory-only':assert '在线可用' in result['cardText'] and '未保存' in result['cardText'],result
 assert not b.errors,b.errors
 checks.append(result)
 b.screenshot('world-version-settings-'+scenario+'.png');b.call('Page.close');b.ws.close()
(OUT/'world-version-settings-result.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
print('PASS actual Settings: delayed persisted version updates; quota retains persisted24 while verified memory shows1')
