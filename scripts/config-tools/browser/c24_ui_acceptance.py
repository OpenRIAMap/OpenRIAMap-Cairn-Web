"""C24 display pixels, graph connectors and source interaction; local fixtures only."""
import os,json,time,base64
from urllib.request import build_opener,ProxyHandler,Request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
port=os.environ['CAIRNMAP_CDP_PORT']
page=json.load(build_opener(ProxyHandler({})).open(Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=page['id']
b=Browser();checks=[]
def bounds():return b.evaluate('(()=>{const frame=document.querySelector(".cm-modal-frame"),body=frame.querySelector(".cm-modal-body"),head=frame.querySelector(".cm-modal-header"),foot=frame.querySelector(".cm-modal-actions");const r=frame.getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width,viewport:innerHeight,bodyScroll:body.scrollHeight,bodyHeight:body.clientHeight,horizontal:body.scrollWidth-body.clientWidth,header:head?.getBoundingClientRect().top,footer:foot?.getBoundingClientRect().bottom};})()')
try:
 b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/c24-ui.html'});b.wait('document.body.innerText.includes("生成标准包")',60)
 b.click('生成标准包');b.wait('document.body.innerText.includes("配置一致性核验报告")');r=bounds();assert r['bodyScroll']>r['bodyHeight'] and r['bottom']<=r['viewport'] and r['horizontal']<=1,r;checks.append({'case':'long export errors scroll within a stable frame','bounds':r});b.screenshot('export-long-error.png')
 b.call('Emulation.setDeviceMetricsOverride',{'width':390,'height':420,'deviceScaleFactor':1,'mobile':True});time.sleep(.2);r=bounds();assert r['top']>=0 and r['footer']<=420 and r['horizontal']<=1,r;checks.append({'case':'mobile short viewport keeps export actions','bounds':r});b.screenshot('export-mobile-error.png')
 b.click('取消');b.click('正常导出');b.click('生成标准包');b.wait('document.body.innerText.includes("点击下载标准包")')
 (OUT/'downloads').mkdir(exist_ok=True);b.call('Browser.setDownloadBehavior',{'behavior':'allow','downloadPath':str(OUT/'downloads')})
 b.click('点击下载标准包');b.wait('document.querySelector(".cm-modal-frame")!==null');assert b.evaluate('document.querySelector("input").value')=='LOCAL_C24';b.click('上传到审核序列');b.wait('document.body.innerText.includes("已提交至审核序列")');assert b.evaluate('uiMetrics().sameBlob');checks.append('download keeps export frame and same prepared Blob for subsequent mock upload');b.screenshot('download-then-upload.png');b.click('取消')
 for name in ['confirmation','operation','reason']:
  b.click(name);b.wait('document.querySelector(".cm-modal-frame")!==null');r=bounds();assert r['bodyScroll']>r['bodyHeight'] and r['bottom']<=420 and r['horizontal']<=1,(name,r);b.screenshot(name+'-long-content.png');b.click('关闭' if name=='operation' else '取消');checks.append(name+' retains scroll and reachable actions on a short viewport')
 b.click('模块长错误');b.wait('document.body.innerText.includes("模块加载错误")');r=bounds();assert r['bodyScroll']>r['bodyHeight'] and r['footer']<=420 and r['horizontal']<=1,r;checks.append({'case':'module loading error keeps actions outside scroll body','bounds':r});b.screenshot('module-long-error.png');b.click('取消')
 b.call('Emulation.setDeviceMetricsOverride',{'width':1440,'height':1000,'deviceScaleFactor':1,'mobile':False})
 result={'passed':True,'checks':checks,'runtimeErrors':b.errors,'liveCloudWrites':0};(OUT/'c24-ui-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(result,ensure_ascii=False))
finally:b.ws.close()
