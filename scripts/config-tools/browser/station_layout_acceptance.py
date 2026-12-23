"""Real map DOM measurements in an isolated Chromium profile; no cloud writes."""
import json,os,urllib.request
from browser_check import Browser,APP_URL,OUT

assert APP_URL.startswith('http://127.0.0.1:')
port=os.environ['CAIRNMAP_CDP_PORT']
page=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+port+'/json/new?about:blank',method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET']=page['id']
b=Browser()
try:
    b.call('Network.enable')
    b.call('Network.setBlockedURLs',{'urls':['https://*']})
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/station-layout.html'})
    b.wait('typeof window.runStationLayoutChecks === "function"',60)
    result=b.evaluate('runStationLayoutChecks()')
    assert result['fallback'] and len(result['results'])==9 and not result['errors']
    assert not b.errors,b.errors
    (OUT/'station-layout-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    b.screenshot('station-layout.png')
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/label-contract.html'})
    b.wait('typeof window.runLabelContractChecks === "function"',60)
    contract=b.evaluate('runLabelContractChecks()')
    assert len(contract['polygons'])==6 and contract['policies']['lineOverlay'] and len(contract['neighbors']['rows'])==8 and len(contract['neighbors']['styleRows'])==18 and contract['neighbors']['forceHidden'] and contract['neighbors']['performance']['measurementReads']==0 and not contract['errors']
    assert len(contract['neighbors']['priorityRows'])==12 and contract['neighbors']['cachedPrimary']=={'previousN':'N','restoredE':'E','cachedFallback':'W'}
    assert contract['neighbors']['viewport']['attempts'][0]['reason']=='viewport'
    assert not b.errors,b.errors
    (OUT/'label-contract-result.json').write_text(json.dumps(contract,ensure_ascii=False,indent=2),encoding='utf-8')
    b.screenshot('label-contract.png')
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/pwa-settings.html'})
    b.wait('document.querySelectorAll("input[role=switch]").length===2',45)
    def toggle(index):
        rect=b.evaluate('(()=>{const r=document.querySelectorAll("input[role=switch]")['+str(index)+'].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()')
        b.call('Input.dispatchMouseEvent',{'type':'mousePressed','button':'left','clickCount':1,**rect})
        b.call('Input.dispatchMouseEvent',{'type':'mouseReleased','button':'left','clickCount':1,**rect})
    toggle(0)
    b.wait('Boolean(document.querySelector("a[href*=map-online]"))')
    assert not b.evaluate('Boolean(document.querySelector("[role=alert]"))')
    assert b.evaluate('pwaFixture.calls.length')==0,'normal install must not prepare a full bundle'
    assert b.evaluate('localStorage.getItem("station-fixture-draft")==="retained"&&localStorage.getItem("station-fixture-user-setting")==="retained"')
    toggle(1)
    b.wait('Boolean(document.querySelector("[role=alert]"))')
    assert not b.evaluate('Boolean(document.querySelector("a[href*=map-offline]"))'),'offline install still needs real preparation'
    b.screenshot('pwa-install-separation.png')
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/rule-preview-switch.html'})
    b.wait('Boolean(document.querySelector("[data-rule=A] button"))',45)
    b.click('显示效果')
    b.wait('document.querySelector("[data-rule=A] button").getAttribute("aria-pressed")==="true"')
    b.wait('Boolean(document.querySelector(".ria-config-shape-marker [fill=\\"#ee2200\\"]"))')
    b.click('显示第 1 行')
    b.wait('document.querySelector("[data-rule=A] button").getAttribute("aria-pressed")==="false"&&document.querySelector("[data-rule=B] button").getAttribute("aria-pressed")==="true"')
    b.wait('Boolean(document.querySelector(".ria-config-shape-marker [fill=\\"#0055ee\\"]"))')
    b.screenshot('cross-rule-preview-switch.png')
    b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/player-focus.html'})
    b.wait('Boolean(window.playerFixture)&&document.querySelector("#list")?.innerText.includes("FarFixture")',45)
    player_results=[]
    def click_selector(selector):
        b.evaluate('document.querySelector('+json.dumps(selector)+').scrollIntoView({block:"center"})')
        pos=b.evaluate('(()=>{const r=document.querySelector('+json.dumps(selector)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()')
        b.call('Input.dispatchMouseEvent',{'type':'mousePressed','button':'left','clickCount':1,**pos})
        b.call('Input.dispatchMouseEvent',{'type':'mouseReleased','button':'left','clickCount':1,**pos})
    def check_player(name,zoom):
        b.wait('playerFixture.selected==='+json.dumps(name)+'&&document.querySelector("#detail").innerText.includes('+json.dumps(name)+')')
        state=b.evaluate('(async()=>{await new Promise(r=>setTimeout(r,350));const f=playerFixture,p=f.players.find(p=>p.name===f.selected),target=f.projection.locationToLatLng(p.x,p.y,p.z);return {zoom:f.map.getZoom(),selected:f.selected,distance:f.map.latLngToContainerPoint(target).distanceTo(f.map.getSize().divideBy(2))};})()')
        assert state['zoom']==zoom and state['distance']<1.5,state
        player_results.append(state)
    for mobile in [False,True]:
        b.call('Emulation.setDeviceMetricsOverride',{'width':390 if mobile else 1440,'height':900,'deviceScaleFactor':1,'mobile':mobile})
        for zoom in [1,3,6]:
            b.evaluate('(()=>{playerFixture.map.invalidateSize();playerFixture.map.setZoom('+str(zoom)+',{animate:false});return true;})()')
            b.click('定位');check_player('NearbyFixture',zoom)
            b.click('FarFixture');check_player('FarFixture',zoom)
            click_selector('#list button:has(img[alt="NearbyFixture"])');check_player('NearbyFixture',zoom)
            click_selector('#map .leaflet-marker-icon:has(img[alt="NearbyFixture"])');check_player('NearbyFixture',zoom)
    b.click('NearbyFixture');b.click('FarFixture');check_player('FarFixture',6)
    before=b.evaluate('playerFixture.map.getZoom()');b.click('导航');assert b.evaluate('playerFixture.navigation')==1 and b.evaluate('playerFixture.map.getZoom()')==before
    (OUT/'player-focus-result.json').write_text(json.dumps(player_results,indent=2),encoding='utf-8')
    b.screenshot('player-focus-mobile.png')
    print(json.dumps({'passed':True,'cases':len(result['results']),'labelContract':contract['policies'],'fallback':True,'normalInstallWithoutFullBundle':True,'offlineInstallGuard':True,'crossRulePreviewSwitch':True,'playerFocusCases':len(player_results)}))
except Exception:
    b.screenshot('station-layout-failure.png')
    raise
finally:
    b.call('Page.close');b.ws.close()
