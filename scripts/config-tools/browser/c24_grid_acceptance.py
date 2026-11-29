"""Grid width uses the real tool controls; no cloud data or writes."""
import os,json,time
from urllib.request import build_opener,ProxyHandler,Request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
port=os.environ['CAIRNMAP_CDP_PORT'];page=json.load(build_opener(ProxyHandler({})).open(Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=page['id'];b=Browser();checks=[]
def click_target(expression):
 rect=b.evaluate('(()=>{const e='+expression+';e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()')
 for kind in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':kind,'button':'left','clickCount':1,**rect})
def fill(value):
 click_target('document.querySelector("input[aria-label=网格线宽]")')
 for kind in ['keyDown','keyUp']:b.call('Input.dispatchKeyEvent',{'type':kind,'key':'a','code':'KeyA','windowsVirtualKeyCode':65,'modifiers':2})
 b.call('Input.insertText',{'text':value})
def apply_grid():
 click_target('document.querySelector("input[aria-label=网格线宽]").parentElement.parentElement.querySelector("button")')
try:
 b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/c24-grid.html'});b.wait('Boolean(window.gridHarness)',45);b.click('辅助线');b.click('全图网格');b.wait('document.querySelector("input[aria-label=网格线宽]")!==null')
 assert b.evaluate('document.querySelector("input[aria-label=网格线宽]").value')=='1';apply_grid();b.wait('document.querySelector(".ria-assist-grid")!==null');before=b.evaluate('gridHarness.snap()');checks.append('new grid defaults to 1 CSS px')
 fill('2.5');apply_grid();b.wait('document.querySelector(".ria-assist-grid").getContext("2d").lineWidth===2.5');assert b.evaluate('gridHarness.snap()')==before;checks.append('real fractional width changes paint without changing snapping');b.screenshot('c24-grid-2.5px.png')
 fill('0');apply_grid();b.wait('document.body.innerText.includes("网格线宽须为大于 0")');assert b.evaluate('document.querySelector(".ria-assist-grid").getContext("2d").lineWidth')==2.5;checks.append('invalid width retains the applied grid')
 b.evaluate('gridHarness.zoom();void 0');time.sleep(.3);assert b.evaluate('document.querySelector(".ria-assist-grid").getContext("2d").lineWidth')==2.5;checks.append('zoom preserves CSS pixel width')
 result={'passed':True,'checks':checks,'errors':b.errors};(OUT/'c24-grid-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(result,ensure_ascii=False))
finally:b.ws.close()
