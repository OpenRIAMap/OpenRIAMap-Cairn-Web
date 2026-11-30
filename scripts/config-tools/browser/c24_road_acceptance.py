"""C24 display pixels, graph connectors and source interaction; local fixtures only."""
import os,json,time,base64
from urllib.request import build_opener,ProxyHandler,Request
from io import BytesIO
from PIL import Image
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
port=os.environ['CAIRNMAP_CDP_PORT']
page=json.load(build_opener(ProxyHandler({})).open(Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=page['id']
b=Browser();checks=[]
def shot(name):
 data=base64.b64decode(b.call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data']);(OUT/name).write_bytes(data);return Image.open(BytesIO(data)).convert('RGB')
def ready():b.wait('Boolean(window.roadHarness)&&document.querySelectorAll("[data-road-ink]").length>0',45);time.sleep(.2)
def pixel(image,dx=0,dy=0):
 p=b.evaluate('roadHarness.center()');return image.getpixel((round(p['x']+dx),round(p['y']+dy)))
def click_center():
 p=b.evaluate('roadHarness.center()')
 for kind in ['mouseMoved','mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':kind,'x':p['x'],'y':p['y'],**({'button':'left','clickCount':1} if kind!='mouseMoved' else {})})
try:
 b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/c24-road.html'});b.wait('Boolean(window.roadHarness)',45);b.evaluate('roadHarness.load("cross")');ready();image=shot('cross-level.png');center=pixel(image);assert center[2]>245 and 115<center[0]<140 and 115<center[1]<140,('occlusion pixel',center)
 checks.append({'case':'level coverage retains upper 50 percent over white base','pixel':center})
 click_center();assert b.evaluate('roadHarness.click()')=='b','lower category priority must not steal the upper road click';checks.append('covered lower click delegates to visible upper road')
 before=pixel(image,9);b.evaluate('roadHarness.style()');time.sleep(.2);after=pixel(shot('changed-width.png'),9);assert before[0]>245 and after[2]>245,(before,after);checks.append('coverage follows upper road width')
 b.evaluate('roadHarness.hideUpper()');time.sleep(.2);color=pixel(shot('upper-hidden.png'));assert color[0]>245 and 115<color[1]<140 and 115<color[2]<140,color;checks.append('hidden upper source releases lower road')
 b.evaluate('roadHarness.load("join")');ready();image=shot('connected-junction.png');a=pixel(image,20);joint=pixel(image);assert max(abs(x-y) for x,y in zip(a,joint))<=2,(a,joint);assert b.evaluate('document.querySelectorAll("[data-road-ink]").length')==1;checks.append({'case':'same-style connected records retain uniform alpha','road':a,'junction':joint})
 b.evaluate('roadHarness.disable()');assert b.evaluate('document.querySelectorAll("[data-road-continuity]").length')==0;assert b.evaluate('[...document.querySelectorAll(".leaflet-interactive")].every(e=>e.style.opacity!=="0")');checks.append('disable removes all derived geometry and restores source paint')
 b.evaluate('roadHarness.load("explicit")');ready();assert b.evaluate('window.roadError') is None;checks.append('explicit cross-level connector is accepted')
 b.evaluate('roadHarness.pan();void 0');time.sleep(.25);assert b.evaluate('window.roadError') is None;shot('after-pan.png');checks.append('pan updates display without an error')
 result={'passed':True,'checks':checks,'runtimeErrors':b.errors};(OUT/'c24-road-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(result,ensure_ascii=False))
finally:b.ws.close()
