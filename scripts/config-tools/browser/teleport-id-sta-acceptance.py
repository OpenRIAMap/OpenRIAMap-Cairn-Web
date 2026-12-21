"""Native target editing, actual airport route and production display validator.

Only isolated fixture reads occur. No production uploads, configuration writes or
publisher calls are permitted. Fixture JSON is the reviewed r176/c27 candidate.
"""
import json,time
from rail_usability_driver import Driver,APP,OUT,ENGINE

b=Driver();checks=[]
def click(expression):
    b.wait('Boolean('+expression+')',30)
    b.evaluate('('+expression+').scrollIntoView({block:"center",behavior:"instant"})')
    b.wait('(()=>{const e='+expression+';const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>0&&r.height>0&&!e.disabled&&hit&&e.contains(hit);})()',30)
    rect=b.evaluate('(()=>{const r=('+expression+').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()')
    if ENGINE=='bidi':
        b.call('input.performActions',{'context':b.context,'actions':[{'type':'pointer','id':'teleport-sta-mouse','parameters':{'pointerType':'mouse'},'actions':[{'type':'pointerMove',**rect,'origin':'viewport'},{'type':'pointerDown','button':0},{'type':'pointerUp','button':0}]}]})
    else:
        b.call('Input.dispatchMouseEvent',{'type':'mousePressed','button':'left','clickCount':1,**rect})
        b.call('Input.dispatchMouseEvent',{'type':'mouseReleased','button':'left','clickCount':1,**rect})
    time.sleep(.1)
def button(label):return "[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+json.dumps(label)+"||e.title==="+json.dumps(label)+"||e.getAttribute('aria-label')==="+json.dumps(label)+")"
def load(query=''):
    b.navigate(APP+'/scripts/config-tools/browser/teleport-id-sta-harness.html'+query)
    b.wait('Boolean(window.teleportStaAcceptance)',60)
def symbol():
    return b.evaluate("(()=>{const e=document.querySelector('img[data-map-symbol-source]'),s=e?.closest('.leaflet-marker-icon'),v=s?.querySelector('svg');return {source:e?.dataset.mapSymbolSource,width:e?.getBoundingClientRect().width,height:e?.getBoundingClientRect().height,stroke:v?.querySelector('rect[stroke]')?.getAttribute('stroke'),strokeWidth:v?.querySelector('rect[stroke]')?.getAttribute('stroke-width'),circles:[...document.querySelectorAll('.leaflet-marker-icon circle')].map(e=>({fill:getComputedStyle(e).fill,stroke:getComputedStyle(e).stroke}))};})()")
try:
    # Prevent all production fetches, including the optional preview base map.
    if ENGINE=='bidi':b.call('network.addIntercept',{'phases':['beforeRequestSent'],'urlPatterns':[{'type':'pattern','protocol':'https'}]})
    else:b.call('Network.setBlockedURLs',{'urls':['https://*']})
    load()
    target=b.evaluate("teleportStaAcceptance.records.find(r=>r.Kind==='WRP'&&r.ID!==teleportStaAcceptance.entrance.TGTWarp)")
    binding=b.evaluate("teleportStaAcceptance.plan.bindings.find(r=>r.target==='TGTWarp').slot")
    original=b.evaluate('teleportStaAcceptance.entrance.TGTWarp')
    assert b.evaluate('teleportStaAcceptance.draft.slots['+json.dumps(binding)+']')==original
    query='document.querySelector(\'input[placeholder*="Warp 游戏内"]\')'
    b.evaluate('(()=>{const e='+query+';Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,'+json.dumps(target['WRPointI2D'])+');e.dispatchEvent(new Event("input",{bubbles:true}));})()')
    option="[...document.querySelectorAll('[role=option]')].find(e=>e.textContent.includes("+json.dumps(target['ID'])+"))"
    click(option)
    assert b.evaluate('teleportStaAcceptance.draft.slots['+json.dumps(binding)+']')==target['ID']
    click(button('保存编辑图层'));b.wait('teleportStaAcceptance.saved')
    b.screenshot('teleport-ID-edit-'+ENGINE+'.png')
    checks.append('Native re-edit hydrates ID, searches by game I2D and saves destination ID')
    click(button('navigation'))
    b.wait('Boolean('+button('图上选取起点')+')')
    click("[...document.querySelectorAll('input[type=checkbox]')].find(e=>e.parentElement.textContent.includes('操控道岔'))")
    for title,x,z in [('图上选取起点',9444,9099),('图上选取终点',9447,8598)]:
        click(button(title));b.evaluate("window.dispatchEvent(new CustomEvent('ria:mapClickWorldPoint',{detail:{worldId:'zth',point:{x:"+str(x)+",y:64,z:"+str(z)+"}}}))")
    click(button('搜索'))
    toggle="document.querySelector('button[title=\"展开/收起道岔操作说明\"]')"
    b.wait('Boolean('+toggle+')',60)
    name=b.evaluate('('+toggle+').textContent')
    assert '操作道岔' in name and '海华西石星机场站-H201起点道岔' in name
    assert b.evaluate('('+toggle+').getAttribute("aria-expanded")')=='false'
    assert not b.evaluate("document.body.innerText.includes('道岔控制拉杆位于')")
    b.screenshot('turnout-collapsed-'+ENGINE+'.png')
    click(toggle)
    b.wait("document.body.innerText.includes('道岔控制拉杆位于')")
    assert b.evaluate('('+toggle+').getAttribute("aria-expanded")')=='true'
    assert b.evaluate("document.querySelector('[id^=turnout-instruction]').textContent.includes('\\n')")
    b.screenshot('turnout-expanded-'+ENGINE+'.png')
    click(button('搜索'));b.wait('Boolean('+toggle+') && ('+toggle+').getAttribute("aria-expanded")==="false"',45)
    assert not b.evaluate("document.body.innerText.includes('未知车站')")
    checks.append('Actual airport rail route keeps TOJ endpoint names and multiline control; summary defaults closed, toggles, and resets after a new search')
    click(button('preview'))
    b.wait('Boolean(document.querySelector("img[data-map-symbol-source]"))',40)
    image=symbol();assert image['width']==image['height']==12,image
    assert image['stroke']=='#000000' and image['strokeWidth']=='1',image
    assert '%E6%BA%AF%E9%93%81_%E5%A4%A7.png' in image['source'],image
    b.screenshot('STA-T-logo-'+ENGINE+'.png')
    click(button('bureau H'));b.wait('document.querySelectorAll(".leaflet-marker-icon circle").length>0',35)
    other=symbol();assert not other.get('source') and other['circles'],other
    click(button('bureau UNKNOWN'));b.wait('document.querySelectorAll(".leaflet-marker-icon circle").length>0',35)
    unknown=symbol();assert not unknown.get('source') and unknown['circles'],unknown
    click(button('bureau ABSENT'));b.wait('document.querySelectorAll(".leaflet-marker-icon circle").length>0',35)
    absent=symbol();assert absent['circles']
    click(button('bureau T'));b.wait('Boolean(document.querySelector("img[data-map-symbol-source]"))',35)
    for _ in range(2):click(button('放大验证器'))
    b.wait("document.body.innerText.includes('规则 Zoom 8')")
    assert symbol()['width']==symbol()['height']==12
    for _ in range(5):click(button('缩小验证器'))
    b.wait("document.body.innerText.includes('规则 Zoom 3')")
    assert not b.evaluate('Boolean(document.querySelector("img[data-map-symbol-source]"))')
    checks.append('Display validator renders 12px transparent large logo with exterior 0.5px black halo, and original circle fallback for H/unknown bureau')
    load('?missing=1');click(button('preview'))
    b.wait('document.querySelectorAll(".leaflet-marker-icon circle").length>0',40)
    missing=symbol();assert not missing.get('source') and missing['circles'],missing
    b.screenshot('STA-missing-image-fallback-'+ENGINE+'.png')
    load('?corrupt=1');click(button('preview'))
    b.wait('document.querySelectorAll(".leaflet-marker-icon circle").length>0',40)
    corrupt=symbol();assert corrupt['circles']
    checks.append('Missing or undecodable image falls back to the existing DPLID.color circle; absent bureau does too')
    assert not b.errors,b.errors
    (OUT/('teleport-id-sta-'+ENGINE+'.json')).write_text(json.dumps({'checks':checks,'image':image,'other':other,'unknown':unknown,'missing':missing,'absent':absent,'corrupt':corrupt,'engine':b.version,'errors':b.errors},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'checks':checks,'engine':ENGINE},ensure_ascii=False),flush=True)
except Exception:
    b.screenshot('teleport-id-sta-failure-'+ENGINE+'.png');raise
finally:b.close()
