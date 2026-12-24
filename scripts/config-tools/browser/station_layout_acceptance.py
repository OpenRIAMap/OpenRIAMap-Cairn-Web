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
    # Display-only diagnostics share the existing real preview fixture.
    diagnostic_checks=[]
    summary='details[aria-label="\u6807\u7b7e\u5b9a\u4f4d\u8bca\u65ad"] summary'
    details='details[aria-label="\u6807\u7b7e\u5b9a\u4f4d\u8bca\u65ad"]'
    def click_diagnostic():
        b.evaluate('document.querySelector('+json.dumps(summary)+').scrollIntoView({block:"center"})')
        pos=b.evaluate('(()=>{const r=document.querySelector('+json.dumps(summary)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
        for kind in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':kind,'button':'left','clickCount':1,**pos})
    def diagnostic_snapshot():
        return b.evaluate('diagnosticFixture.snapshot()')
    def same_view(before,after):
        for key in ['mounts','viewportEvents','center','zoom','size','labels','rows','events']:
            assert before[key]==after[key],(key,before[key],after[key])
    b.evaluate('diagnosticFixture.mount()')
    b.wait('Boolean(document.querySelector('+json.dumps(details)+'))&&!document.body.innerText.includes("\u9884\u89c8\u66f4\u65b0\u4e2d")')
    b.evaluate('new Promise(r=>setTimeout(r,350))')
    assert not b.evaluate('document.querySelector('+json.dumps(details)+').open')
    assert b.evaluate('document.querySelector('+json.dumps(details)+').hasAttribute("data-fold-transient")'),'diagnostics must be excluded by the existing Studio fold recorder'
    placement=b.evaluate('(()=>{const panel=document.querySelector('+json.dumps(details)+'),map=diagnosticFixture.container();return {outside:!map.contains(panel),below:panel.getBoundingClientRect().top>=map.getBoundingClientRect().bottom-1};})()')
    assert placement=={'outside':True,'below':True},placement
    before=diagnostic_snapshot();initial_real_rows=before['rows'];click_diagnostic();b.wait('document.querySelector('+json.dumps(details)+').open')
    b.evaluate('new Promise(r=>setTimeout(r,200))');same_view(before,diagnostic_snapshot())
    for key,code in [(' ',32),('Enter',13)]:
        b.evaluate('document.querySelector('+json.dumps(summary)+').focus()')
        for kind in ['keyDown','keyUp']:b.call('Input.dispatchKeyEvent',{'type':kind,'key':key,'code':'Space' if code==32 else 'Enter','windowsVirtualKeyCode':code,**({'text':' ' if code==32 else '\r'} if kind=='keyDown' else {})})
        b.evaluate('new Promise(r=>setTimeout(r,100))')
    assert b.evaluate('document.querySelector('+json.dumps(details)+').open')
    same_view(before,diagnostic_snapshot())
    diagnostic_checks.append('below canvas, default folded; mouse/keyboard toggles keep map identity, size, center, zoom, label DOM and diagnostic/event counts')
    b.evaluate('diagnosticFixture.mount("STA","singlePoint","Edited preview name")')
    b.wait('document.querySelector('+json.dumps(details)+')?.textContent.replace(/\\s+/g," ").includes("Edited preview name")')
    assert b.evaluate('document.querySelector('+json.dumps(details)+').open')
    old_zoom=diagnostic_snapshot()['zoom']
    b.click('\u653e\u5927\u9a8c\u8bc1\u5668')
    b.wait('diagnosticFixture.snapshot().zoom!=='+str(old_zoom))
    assert b.evaluate('document.querySelector('+json.dumps(details)+').open')
    saved=diagnostic_snapshot()['rows']
    b.evaluate('diagnosticFixture.empty()');b.wait('!document.querySelector('+json.dumps(details)+')')
    b.evaluate('diagnosticFixture.emit('+json.dumps(saved)+')');b.wait('Boolean(document.querySelector('+json.dumps(details)+'))')
    assert b.evaluate('document.querySelector('+json.dumps(details)+').open')
    diagnostic_checks.append('ordinary edits, native Zoom and empty/new event updates retain current fold choice without stale empty content')
    original_map=diagnostic_snapshot()['mounts']
    for target,scenario in [('ISP','singlePoint'),('STA','multiPoint')]:
        b.evaluate('diagnosticFixture.mount('+json.dumps(target)+','+json.dumps(scenario)+')')
        b.wait('Boolean(document.querySelector('+json.dumps(details)+'))&&!document.body.innerText.includes("\u9884\u89c8\u66f4\u65b0\u4e2d")')
        assert not b.evaluate('document.querySelector('+json.dumps(details)+').open')
        assert diagnostic_snapshot()['mounts']==original_map
    diagnostic_checks.append('non-STA point receives same diagnostics; category/scenario change resets fold while retaining MapContainer')
    raw=diagnostic_snapshot()['rows'][0]
    rows=[]
    for index,text in enumerate(['Pending '+('LongName'*20),'Primary success','Fallback','Fourth not shown']):
        row={**raw,'id':'controlled-'+str(index),'text':text,'pending':index==0,'hidden':False}
        if index==1:row['outcome']={**row.get('outcome',{}),'attempts':[{'accepted':True}]}
        if index==2:row.update({'candidate':'W','outcome':{**row.get('outcome',{}),'attempts':[{'accepted':False,'reason':'self'}]}})
        rows.append(row)
    b.evaluate('diagnosticFixture.emit('+json.dumps(rows)+')')
    click_diagnostic();b.wait('document.querySelector('+json.dumps(details)+').open')
    content=b.evaluate('document.querySelector('+json.dumps(details)+').textContent')
    assert 'Fourth not shown' not in content and 'Pending' in content and 'Primary success' in content and 'Fallback' in content
    b.screenshot('preview-diagnostics-desktop.png')
    for width in [390,1440]:
        b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':900,'deviceScaleFactor':1,'mobile':width==390})
        b.evaluate('new Promise(r=>setTimeout(r,150))')
        assert b.evaluate('(()=>{const e=document.querySelector("[data-preview-diagnostics-viewport]");return e.scrollWidth<=e.clientWidth+1&&e.scrollHeight>e.clientHeight;})()')
        before=diagnostic_snapshot();click_diagnostic();b.evaluate('new Promise(r=>setTimeout(r,150))');same_view(before,diagnostic_snapshot())
        click_diagnostic();b.evaluate('new Promise(r=>setTimeout(r,150))');same_view(before,diagnostic_snapshot())
        if width==390:b.screenshot('preview-diagnostics-narrow.png')
    diagnostic_checks.append('controlled existing event fields display pending/primary/fallback, keep three-row cap, wrap and scroll at desktop/narrow widths')
    rows[0].update({'pending':False,'hidden':True})
    b.evaluate('diagnosticFixture.emit('+json.dumps([rows[0]])+')')
    assert b.evaluate('document.querySelector('+json.dumps(details)+').textContent.includes("\u5168\u90e8\u5931\u8d25\u9690\u85cf")')
    b.evaluate('window.oldDiagnosticContainer=diagnosticFixture.container();diagnosticFixture.unmount()')
    b.wait('!document.querySelector(".leaflet-container")')
    b.evaluate('diagnosticFixture.mount()');b.wait('Boolean(document.querySelector('+json.dumps(details)+'))')
    assert not b.evaluate('document.querySelector('+json.dumps(details)+').open')
    b.evaluate('oldDiagnosticContainer.dispatchEvent(new CustomEvent("ria:point-neighbor-status",{detail:[{...'+json.dumps(raw)+',text:"LATE_OLD_PREVIEW"}]}))')
    assert not b.evaluate('document.querySelector('+json.dumps(details)+').textContent.includes("LATE_OLD_PREVIEW")')
    assert not b.errors,b.errors
    diagnostic_checks.append('closing/reopening resets fold; detached map late events cannot overwrite new preview')
    (OUT/'preview-diagnostic-layout-result.json').write_text(json.dumps({'checks':diagnostic_checks,'initialRealRows':initial_real_rows,'placement':placement,'errors':b.errors,'stateBranches':'pending/primary/fallback/hidden use controlled existing events; initial records and all layout tests use the real renderer'},ensure_ascii=False,indent=2),encoding='utf-8')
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
