"""Full pinned catalogue over local batch transport; real v1/v2 IndexedDB."""
import json,os,urllib.request
from browser_check import Browser,APP_URL,OUT
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
port=os.environ['CAIRNMAP_CDP_PORT']
target=json.load(opener.open(urllib.request.Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=target['id'];b=Browser()
try:
    # Separate origin from studio and map acceptance running in other tabs.
    url=APP_URL.replace('127.0.0.1','localhost')+'/scripts/browser/fixtures/resource-batches.html'
    b.call('Page.navigate',{'url':url});b.wait('Boolean(window.resourceBatches)',60)
    b.evaluate('void resourceBatches.start()');b.wait('Boolean(resourceBatches.result)||Boolean(resourceBatches.error)',120)
    assert not b.evaluate('resourceBatches.error'),b.evaluate('resourceBatches.error')
    assert not b.errors,b.errors
    result=b.evaluate('resourceBatches.result');(OUT/'resource-batches.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(result))
finally:b.call('Page.close');b.ws.close()
