"""Exercise the embedded modern desk using a disposable loopback workspace and the real package."""
import base64
import hashlib
import json
from pathlib import Path
import time
from browser_check import APP_URL, OUT, Browser, TemporaryTarget

assert APP_URL.startswith('http://127.0.0.1:')
tab = TemporaryTarget()
b = Browser()
checks = []
q = 'document.querySelector'
e = b.evaluate
op = '[aria-label="检索分类"]'
key = '.sd-card .cm-field-identity input:first-of-type'
target = 'BUD/SUB/BUM/COM'
group = '.sd-groups button'
title = '.sd-search code'


def node(sel):
    return q + '(' + json.dumps(sel) + ')'


def size(w,h):
    b.call('Emulation.setDeviceMetricsOverride',dict(width=w,height=h,deviceScaleFactor=1,mobile=False))
    time.sleep(.25)


def field(sel,val):
    e("(()=>{const el="+node(sel)+";if(!el||el.disabled)throw Error('missing or locked field');"
      "const type=Object.getPrototypeOf(el);Object.getOwnPropertyDescriptor(type,'value').set.call(el,"+json.dumps(val)+");"
      "el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))})()")
    time.sleep(.13)


def click(sel):
    target_node=node(sel)
    b.wait('!!'+target_node+'?.getClientRects().length')
    e(target_node+".scrollIntoView({block:'nearest',behavior:'instant'})")
    time.sleep(.13)
    info=e("(()=>{const el="+target_node+";const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;"
           "return {x,y,ok:el.contains(document.elementFromPoint(x,y))&&!el.matches(':disabled')&&!el.closest('[inert]')}})()")
    assert info.pop('ok'), (sel, info)
    for kind in ['mousePressed','mouseReleased']:
        b.call('Input.dispatchMouseEvent', {'type':kind,'button':'left','clickCount':1,**info})
    time.sleep(.18)


def press(sel,key):
    e(node(sel)+'.focus()')
    for kind in ('keyDown','keyUp'):
        b.call('Input.dispatchKeyEvent', {'type':kind,'key':key,'code':key})
    time.sleep(.15)


def choose(text):
    click('.sd-search')
    field(op,text)
    click('.sd-options button')
    click('.sd-picker .sd-primary')


def route():
    return e(node(title)+'.textContent')


def evidence():
    assert not b.errors, b.errors
    (OUT/'studio-desk.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),'utf-8')
    print(json.dumps(checks,ensure_ascii=False),flush=True)


def layout(label,w,h):
    size(w,h)
    stats=e("""['.sd-list','.sd-detail','.sd-groups','.cm-workspace-grid>.cm-authoring-pane','.sd-top','.sd-tabs','.sd-deck'].map(k=>{
      const el=document.querySelector(k),r=el.getBoundingClientRect();
      return {k,width:el.clientWidth,overflow:el.scrollWidth-el.clientWidth,height:el.clientHeight,bottom:r.bottom}
    })""")
    assert all(t['width']>0 and t['bottom']<=h+1 and t['overflow']<=1 for t in stats),stats
    assert stats[0]['height']==144 and stats[1]['height']>=300,stats
    b.screenshot('desk-'+label+'.png')
    checks.append([label,stats[1]['height']])


try:
    size(1366,768)
    b.call('Network.enable')
    b.call('Network.setBlockedURLs',{'urls':['https://*']})
    # Keep this branch independent of the mutable public current pointer and local download settings.
    # It exercises the real archive reader and identity checks, never the deployed network route.
    directory=Path(__file__).resolve().parents[3]/'public/configuration/releases/ffe20fe592ebd983550c8a9d32048d21d85117a6081c2f7fe4a0e72a8fe05277'
    archive=(directory/'package.zip').read_bytes()
    assert hashlib.sha256(archive).hexdigest()=='931872736cf30f3bfcfb1d8d43312085438bb5979c557b10657f1ecd3e1d10c0'
    release=(directory/'release.json').read_text(encoding='utf-8')
    active=json.loads(release)['identity']
    b.call('Page.addScriptToEvaluateOnNewDocument',{'source':"""
    if(location.origin===ORIGIN){
      localStorage.setItem('cairnmap.studio.ui.openriamap-ria','modern');
      sessionStorage.setItem('cairnmap-config-studio-mounted-records',JSON.stringify([
        {Class:'BUD',Kind:'NOM',SKind:'CUL',ID:'desk-polygon',Name:'文体样例',World:'zth',Type:'Polygon',
          CoordG:[[[[-40,64,0],[0,64,32],[40,64,0],[0,64,-32]]]]},
        {Class:'BUD',Kind:'SUB',SKind:'BUM',SKind2:'COM',ID:'desk-floor',Name:'附属商业样例',World:'eden',Type:'Points',CoordP:[[0,64,0]]}
      ]));
      window.confirm=()=>true;
      const get=window.fetch.bind(window);
      const active=PINNED_META;
      const original=PINNED_PACKAGE;
      window.fetch=async (resource, init)=>{
        const url=new URL(resource?.url??resource,location.href);
        if(url.origin===location.origin&&(init?.method??resource?.method??'GET')==='GET'){
          if(url.pathname==='/configuration/current.json')return Response.json(active);
          if(url.pathname==='/configuration/releases/'+active.configSha256+'/package.zip'){
            const bytes=Uint8Array.from(atob(original),c=>c.charCodeAt(0));
            return new Response(bytes,{headers:{'Content-Type':'application/zip','Content-Length':String(bytes.length)}});
          }
        }
        return get(resource,init);
      };
    }
    """.replace('ORIGIN',json.dumps(APP_URL)).replace('PINNED_META',json.dumps(active)).replace(
        'PINNED_PACKAGE',json.dumps(base64.b64encode(archive).decode('ascii')))})
    b.call('Page.navigate',{'url':APP_URL+'/?workspace=config-studio&tab=features'})
    b.wait("!!document.querySelector('.config-editor') || document.body.innerText.includes('下载并启用')",65)
    if not e("!!document.querySelector('.config-editor')"):
        b.click('下载并启用')
    b.wait("!!document.querySelector('.sd-search')",40)
    click('.sd-search')
    field(op,'文体')
    assert e("document.querySelectorAll('.sd-options button').length>=2")
    click('.sd-options button')
    assert e(node('[aria-label="待选分类 SKind"]')+'.value')=='CUL'
    field('[aria-label="待选分类 Kind"]','')
    assert not e(node('[aria-label="待选分类 SKind"]')+'.value')
    assert e(node('.sd-path')+".innerText.includes('BUD')")
    field(op,'不存在的分类路径-000')
    assert not e("document.querySelector('.sd-options button')")
    b.click('取消')
    assert not e(node(key))
    checks.append('Common prefix, valid ancestor, invalid descendant reset, no results and cancel')
    click('.sd-side [aria-label="地图选样"]')
    b.wait("!!document.querySelector('.sd-picker canvas')")
    field('[aria-label="选样世界"]','zth')
    field('[aria-label="筛选地图要素"]','文体样例')
    click('.sd-picker .sd-options button')
    click('[aria-label="放大选样"]')
    b.screenshot('desk-pick.png')
    click('.sd-picker .sd-primary')
    b.wait(node('.sd-mounted')+"?.innerText.includes('文体样例')")
    assert route()=='BUD/NOM/CUL'
    for i in [1,2]:
        click('.sd-preview-tools .cm-steps>button:nth-child('+str(i)+')')
        b.wait("!!document.querySelector('.cm-preview-frame .leaflet-container')")
        assert e(node('.sd-mounted')+".innerText.includes('zth')")
    b.wait(node('.cm-preview-frame')+".innerText.includes('文体样例') || !!document.querySelector('.cm-preview-frame .leaflet-marker-icon,.cm-preview-frame canvas,.cm-preview-frame .leaflet-overlay-pane path')")
    b.screenshot('desk-sample.png')
    click('.sd-mounted button')
    b.wait("!document.querySelector('.sd-mounted')")
    b.click('放弃分类修改')
    checks.append('Mounted sample selected, actual world and record in original and draft, back to scenarios')
    choose('附属商业建筑')
    assert route()==target
    b.wait("!!document.querySelector('.leaflet-container')",30)
    b.click('网格底图')
    b.wait("document.querySelector('.leaflet-container .leaflet-overlay-pane path,.leaflet-container canvas,.leaflet-container .leaflet-marker-icon')!==null",10)
    assert e("Array.from(document.querySelectorAll('.sd-groups small'),n=>+n.innerText)")==[17,5,2,24]
    assert e(node(key)+'.value')=='楼层名'
    for scheme in ['dark','light']:
        if e("document.documentElement.dataset.colorScheme")!=scheme:
            b.click('切换深浅色')
        layout(scheme+'-desktop',1780,980)
        layout(scheme+'-1366',1366,768)
        layout(scheme+'-360',360,740)
        b.click('切换地图与编辑')
        b.wait("!!document.querySelector('.leaflet-container')?.clientWidth")
        b.screenshot('desk-'+scheme+'-map.png')
        b.click('切换地图与编辑')
        size(1366,768)
    click(group+':last-child')
    press('.sd-list button','End')
    last=e(node('.sd-list [aria-current=true]')+'.innerText')
    field('[aria-label="筛选当前组字段"]','经营内容')
    assert e(node('.sd-card header b')+'.innerText')=='经营内容'
    assert e(node('.sd-list')+'.clientHeight')==36
    click('[aria-label="清除字段筛选"]')
    assert e(node('.sd-list [aria-current=true]')+'.innerText')==last
    press('.sd-list button','Home')
    for rows in [1,8,4]:
        field('[aria-label="字段列表行数"]',str(rows))
        assert e(node('.sd-deck')+'.dataset.rows')==str(rows)
    press('.sd-grip','ArrowDown')
    assert e(node('.sd-deck')+'.dataset.rows')=='5'
    checks.append('24 direct fields, independent selection, last field, clear filter, keyboard separator and presets')
    b.click('切换侧栏')
    assert e(node(key)+'.value')=='楼层名'
    b.click('切换侧栏')
    field_key='.sd-card .cm-field-identity label:nth-child(3) input'
    field(field_key,'')
    click('.sd-top .sd-primary')
    b.wait("!!document.querySelector('main.config-editor details[open]>summary.text-rose-700')",7)
    b.screenshot('desk-error.png')
    click('.sd-top [aria-label="撤销"]')
    assert e(node(field_key)+'.value')=='Name'
    checks.append('Invalid field key blocked, report visible, undo restored Name')
    field(key,'楼层名·试稿')
    click('.sd-top [aria-label="撤销"]')
    assert e(node(key)+'.value')=='楼层名'
    click('.sd-top [aria-label="重做"]')
    assert e(node(key)+'.value')=='楼层名·试稿'
    choose('BUD/NOM/CUL')
    b.click('返回继续编辑')
    assert route()==target and e(node(key)+'.value')=='楼层名·试稿'
    b.click('暂存')
    click('.sd-side [aria-label="总体规则"]')
    b.click('暂存并切换')
    b.wait("!!document.querySelector('.sd-general')")
    click('.sd-side [aria-label="恢复要素设计暂存"]')
    b.wait(node(key)+"?.value==='楼层名·试稿'")
    click('.sd-top [aria-label="撤销"]')
    assert e(node(key)+'.value')=='楼层名'
    checks.append('Draft preserved on cancellation, durable shelf restore with matching undo history')
    b.click('放弃分类修改')
    click('.sd-side [aria-label="总体规则"]')
    b.wait("!!document.querySelector('.sd-general')")
    assert e("document.querySelectorAll('.sd-general [data-jump]').length")==11
    click('[data-jump="worlds"]')
    section='[data-application-section="worlds"]'
    click(section+' h3 + div button')
    def world_order():
        return e("Array.from(document.querySelectorAll('[data-world-row]'),r=>r.dataset.worldRow)")
    def default_world():
        return e("document.querySelector('[data-world-row] header small').closest('article').dataset.worldRow")
    original=world_order()
    assert original and default_world()=='zth'
    press('[data-world-row="zth"] [data-world-handle]','ArrowDown')
    assert world_order()[1]=='zth' and e("document.activeElement.closest('[data-world-row]').dataset.worldRow")=='zth'
    field('[aria-label="移动到位置 zth"]','3')
    assert world_order()[3]=='zth' and default_world()=='zth'
    click('[data-jump="titles"]')
    click('[data-jump="worlds"]')
    assert world_order()[3]=='zth'
    click(section+' h3 + div button:last-child')
    assert not world_order()
    click(section+' h3 + div button')
    assert world_order()==original and default_world()=='zth'
    checks.append('Four groups and eleven sections, default world, order and local discard')
    b.screenshot('desk-worlds.png')
    click(section+' h3 + div button:last-child')
    click('.sd-side [aria-label="工作流设计"]')
    bar='.cm-workflow-toolbar'
    steps='.wd-definition>.cm-steps button'
    def zone(i):
        click(steps+':nth-child('+str(i)+')')
    def load_flow(name):
        b.wait('!!'+node(bar+' select'))
        field(bar+' select',name)
        click(bar+'>button')
        b.wait('!!'+node(steps))
    load_flow('external-railway-integrated')
    assert e("document.querySelectorAll("+json.dumps(steps)+").length")==3
    zone(2)
    assert e(node('.wd-definition')+".innerText.includes('c27-capture-rle')")
    assert not e(node('.wd-trial'))
    b.screenshot('desk-external.png')
    click('.wd-definition .wd-row>button')
    b.wait(node(bar+' select')+".value==='c27-capture-rle'")
    load_flow('v3-rod_road')
    assert e("document.querySelectorAll("+json.dumps(steps)+").length")==5
    zone(2)
    page='details[data-workflow-path="workflows/v3-rod_road/steps/rod_road-form"]'
    if not e(node(page)+'?.open'):
        click(page+'>summary')
    pos='.wd-position[data-layout-id="rod_road-Level-F"]'
    prop='.wd-layout>details:nth-child(2) [data-layout-id="rod_road-Level-F"]'
    click(pos+'>button')
    b.wait(node(prop+' details')+"?.open===true")
    field('[aria-label="筛选控件定义"]','Level-F')
    assert e('!'+node(prop)+'.hidden')
    click(prop+' .wd-pointer')
    b.wait(node(pos)+".contains(document.activeElement)")
    assert e(node('[aria-label="筛选控件定义"]')+'.value')==''
    b.screenshot('desk-layout.png')
    size(360,740)
    e(node(pos)+".scrollIntoView({block:'center'})")
    assert e(node('.wd-workbench')+".scrollWidth<="+node('.wd-workbench')+".clientWidth+1")
    b.screenshot('desk-flow-mobile.png')
    size(1366,768)
    b.click('试填本页')
    dialog='.wd-trial-dialog'
    b.wait(node(dialog)+"?.innerText.includes('核对本页输入')")
    b.click('核对本页输入')
    b.click('清空重试')
    click(dialog+' .cm-dialog-heading button')
    b.click('从头试填')
    b.wait(node(dialog)+"?.innerText.includes('从头试填')")
    assert not e(node(dialog)+".innerText.includes('核对本页输入')")
    click(dialog+' .cm-dialog-heading button')
    zone(5)
    check='.wd-worlds input:not(:disabled)'
    initially=e(node(check)+'.checked')
    click(check)
    assert e(node(check)+'.checked')!=initially
    click('.wd-worlds .wd-row button')
    assert e("document.querySelector('[role=dialog]').innerText.includes('入口顺序')")
    click('[role=dialog] .cm-dialog-heading button')
    zone(1)
    zone(5)
    click('.sd-top [aria-label="撤销"]')
    b.wait(node(check)+'?.checked==='+json.dumps(initially))
    b.screenshot('desk-flow-worlds.png')
    checks.append('Real external and composed editors, role link, layout and definition, filter, trials and world assignment undo')
    evidence()
except BaseException:
    print(e("document.body.innerText.slice(0,520)"),str(b.errors)[:360],checks,flush=True)
    b.screenshot('desk-failed.png')
    raise
finally:
    b.ws.close()
    tab.close()
