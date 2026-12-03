"""Real review card CSS, native clicks and one/two/overflow title cases."""
import os,json,time,urllib.request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
checks=[]
for width in [1440,960]:
 for theme in ['light','dark']:
  print('START title',width,theme,flush=True)
  target=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+os.environ['CAIRNMAP_CDP_PORT']+'/json/new?about:blank',method='PUT')))
  os.environ['CAIRNMAP_CDP_TARGET']=target['id'];b=Browser()
  try:
   b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':1000,'deviceScaleFactor':1,'mobile':False})
   b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/review-ui-controls.html?scenario=titles&panelWidth='+('360' if width==960 else '650')})
   try:b.wait('document.querySelectorAll(".cm-review-package-title").length===18',90)
   except Exception:
    print(b.evaluate('({width:innerWidth,body:document.body.innerText.slice(0,1800),count:document.querySelectorAll(".cm-review-package-title").length})'),b.errors,flush=True);raise
   b.evaluate('document.documentElement.dataset.colorScheme='+json.dumps(theme));time.sleep(.2)
   metrics=b.evaluate('Array.from(document.querySelectorAll(".cm-review-package-title")).slice(0,3).map(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {name:e.textContent,w:r.width,h:r.height,scroll:e.scrollHeight,line:parseFloat(s.lineHeight),clamp:s.webkitLineClamp,wrap:s.overflowWrap,white:s.whiteSpace};})')
   assert all(abs(m['h']-2*m['line'])<2 and m['clamp']=='2' and m['wrap']=='anywhere' for m in metrics),metrics
   assert metrics[0]['scroll']<=metrics[0]['h']+1 and metrics[2]['scroll']>metrics[2]['h'],metrics
   # Clicking the checkbox selects a package without opening its detail.
   pos=b.evaluate('(()=>{const e=document.querySelector("input[type=checkbox]");e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()')
   for typ in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':typ,'button':'left','clickCount':1,**pos})
   assert not b.evaluate('document.body.innerText.includes("审核包详情")')
   pos=b.evaluate('(()=>{const e=document.querySelector(".cm-review-package-title");const r=e.getBoundingClientRect();return {x:r.x+10,y:r.y+10};})()')
   for typ in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':typ,'button':'left','clickCount':1,**pos})
   b.wait('document.body.innerText.includes("当前详情")',15)
   b.screenshot('review-titles-'+str(width)+'-'+theme+'.png')
   checks.append({'width':width,'theme':theme,'metrics':metrics,'checkboxAndDetail':True})
  finally:b.call('Page.close');b.ws.close()
(OUT/'review-title-results.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
print('PASS review titles: wide/narrow, light/dark, single/two/overflow, checkbox and current detail')
