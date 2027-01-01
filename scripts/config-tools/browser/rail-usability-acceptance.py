"""Production integrated components, narrow candidate config, isolated CDP/BiDi sessions."""
import json,time,pathlib
from rail_usability_driver import Driver,APP,OUT,ENGINE
b=Driver();checks=[]
def click(text):
 target="[...document.querySelectorAll('button,summary')].find(e=>(e.textContent.trim()==="+json.dumps(text)+"||e.title==="+json.dumps(text)+"||e.getAttribute('aria-label')==="+json.dumps(text)+")&&!e.disabled&&e.getBoundingClientRect().height)"
 b.wait('Boolean('+target+')',15);b.evaluate('('+target+').click()');time.sleep(.08)
def input_value(selector,value):
 b.evaluate("(()=>{const e=document.querySelector("+json.dumps(selector)+");if(!e)throw Error('Missing input');const p=e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()");time.sleep(.08)
def field(kind,slot,value):input_value('[data-workflow-control="'+(slot if slot.startswith('CAP_') else 'c27-capture-'+kind+'-'+slot)+'"] input',value)
def review_edit(index,kind):
 b.evaluate("[...document.querySelectorAll('li')]["+str(index)+"].querySelectorAll('button')["+str(kind)+"].click()");time.sleep(.1)
def draw(geometry=None):
 if geometry:b.evaluate('railC27Acceptance.setGeometry('+json.dumps(geometry)+')')
 click('输入测试几何');click('暂存并下一步')
 assert not b.evaluate('document.querySelector("[role=alert]")?.textContent')
def rail_start(task,line):
 click('railway');click(task)
 selected=b.evaluate("(()=>{const e=document.querySelector('[aria-pressed=true]');return {text:e.textContent,bg:getComputedStyle(e).backgroundColor,check:Boolean(e.querySelector('svg'))};})()")
 assert selected['text']==task and selected['check'];assert selected['bg'] not in ['rgba(0, 0, 0, 0)','rgb(255, 255, 255)'],selected
 b.evaluate("document.documentElement.dataset.colorScheme='dark'")
 dark=b.evaluate("getComputedStyle(document.querySelector('[aria-pressed=true]')).backgroundColor");other=b.evaluate("getComputedStyle(document.querySelector('[aria-pressed=false]')).backgroundColor");assert dark!=other and dark!='rgba(0, 0, 0, 0)',(dark,other)
 b.screenshot('rail-selected-dark-'+ENGINE+'.png');b.evaluate("document.documentElement.dataset.colorScheme='light'")
 b.screenshot('rail-selected-'+ENGINE+'.png')
 click('下一步');click('下一步')
 for slot,text in [('FIELD_NAME','验收线路'),('FIELD_BUREAU','U'),('FIELD_LINE',line),('FIELD_COLOR','123456'),('FIELD_STARTPLF','始发'),('FIELD_ENDPLF','终到')]:field('dpl',slot,text)
 click('进入绘制')
def commit():
 click('全部输出');b.wait('railC27Acceptance.exited')
 return b.evaluate('railC27Acceptance.commits.at(-1).writes')
try:
 b.navigate(APP+'/scripts/config-tools/browser/rail-c27-harness.html?usability');b.wait('Boolean(window.railC27Acceptance)')
 b.evaluate('window.confirm=()=>true')
 rail_start('展示线＋上下行合一绘制','81');assert b.evaluate('railC27Acceptance.colorHint')=='#123456';draw()
 review_edit(0,0);field('dpl','FIELD_NAME','回改线路');click('返回');b.wait("document.body.innerText.includes('整体核验与输出')")
 assert b.evaluate("document.body.innerText.includes('回改线路-下行')")
 review_edit(0,0);field('dpl','FIELD_NAME','取消的线路');click('取消修改')
 assert not b.evaluate("document.body.innerText.includes('取消的线路')")
 review_edit(0,1);click('返回');b.wait("document.body.innerText.includes('整体核验与输出')")
 writes=commit();assert len(writes)==3 and writes[1]['record']['Name']=='回改线路-下行'
 assert writes[2]['geometry']['parts'][0]==list(reversed(writes[1]['geometry']['parts'][0]))
 assert b.evaluate('railC27Acceptance.colorHint') is None
 checks.append('visible task selection, scoped business color, unified info/geometry direct return, cancel restoration, reverse geometry and hidden private drafts')
 rail_start('展示线＋上下行分别绘制','82')
 geometries=[{'type':'LineString','parts':[[{'x':0,'y':-64,'z':i},{'x':100,'y':-64,'z':i}]]} for i in [0,10,20]]
 for geometry in geometries:draw(geometry)
 review_edit(1,0);field('dpl','FIELD_NAME','分别回改');click('返回')
 review_edit(1,1);changed={'type':'LineString','parts':[[{'x':0,'y':-64,'z':11},{'x':120,'y':-64,'z':11}]]}
 b.evaluate('railC27Acceptance.setGeometry('+json.dumps(changed)+')');click('输入测试几何');click('返回')
 writes=commit();assert [w['geometry'] for w in writes]==[geometries[0],changed,geometries[2]]
 checks.append('shared info reassembly preserves three separately drawn geometries; per-line geometry edit returns directly without disturbing other lines')
 click('station');click('新绘车站建筑面');click('下一步');click('下一步')
 input_value('[aria-label="车站共用名称"]','自控车站');field('stb','CAP_ABBR','USABILITY');click('下一步');draw()
 click('本次不绘制');click('下一步');click('自行控制数量');click('下一步')
 for slot,text in [('CAP_BUREAU','C'),('CAP_LINE','1'),('CAP_STATION','04'),('CAP_SUFFIX','CCA')]:field('plf',slot,text)
 assert b.evaluate("document.body.innerText.includes('ZRC1PLF_04_CCA')")
 field('plf','CAP_SUFFIX','');assert b.evaluate("document.body.innerText.includes('请先填写自定义站台后缀')");click('进入绘制')
 assert b.evaluate('Boolean(document.querySelector("[role=alert]"))')
 field('plf','CAP_SUFFIX','CCA')
 control='[data-workflow-control="c27-capture-plf-FIELD_LINES"]'
 b.evaluate('document.querySelector('+json.dumps(control)+').querySelector("button").click()');time.sleep(.1)
 input_value(control+' input[role="combobox"]','测试线-下行');b.wait('Boolean(document.querySelector("[role=option]"))');b.evaluate('document.querySelector("[role=option]").click()');time.sleep(.1)
 for label in ['可使用性','越行','可上车','可下车','下一站越行']:assert b.evaluate('document.querySelector('+json.dumps(control)+').textContent.includes('+json.dumps(label)+')')
 def boolean(label,text):
  b.evaluate("(()=>{const c=document.querySelector("+json.dumps(control)+");const e=[...c.querySelectorAll('span,label')].find(e=>e.textContent.trim()==="+json.dumps(label)+");const row=e?.parentElement;if(!row)throw Error('Missing boolean row');[...row.querySelectorAll('button')].find(b=>b.textContent.trim()==="+json.dumps(text)+").click();})()");time.sleep(.08)
 boolean('可上车','否');boolean('下一站越行','否')
 click('进入绘制');draw();review_edit(1,0)
 assert b.evaluate("document.body.innerText.includes('ZRC1PLF_04_CCA')")
 click('返回');b.screenshot('station-review-'+ENGINE+'.png');writes=commit()
 platform=next(w['record'] for w in writes if w['record']['Kind']=='PLF')
 assert platform['ID']=='ZRC1PLF_04_CCA' and platform['lines'][0]['getin'] is False and platform['lines'][0]['NextOT'] is False
 checks.append('manual required suffix clear/retype, shared ID prefix with leading zero, Chinese RLE inputs and false-value persistence through direct review edit')
 b.screenshot('rail-usability-'+ENGINE+'.png')
 b.navigate(APP+'/scripts/config-tools/browser/feature-json-cache-harness.html');b.wait('Boolean(window.jsonCacheAcceptance)')
 click('JSON');b.wait('Boolean(document.querySelector("textarea"))')
 def cache_ui():
  original=b.evaluate('document.querySelector("textarea").value');click('查看缓存')
  assert b.evaluate("[...document.querySelectorAll('button')].filter(e=>['复制','下载'].includes(e.textContent.trim())).every(e=>e.disabled)")
  b.wait("document.querySelector('textarea').value.includes('缓存测试线')")
  content=json.loads(b.evaluate('document.querySelector("textarea").value'))[0]
  assert content['lines'][0]['ID']['Name']=='缓存测试线' and content['lines'][0]['Avaliable'] is False and content['lines'][0]['stationDistance']==0
  assert content['CoordP'][0][0]==0.123456789
  click('查看缓存');assert b.evaluate('document.querySelector("textarea").value')==original
  assert b.evaluate("[...document.querySelectorAll('button')].filter(e=>['复制','下载'].includes(e.textContent.trim())).every(e=>!e.disabled)")
 cache_ui();b.screenshot('json-cache-desktop-'+ENGINE+'.png');click('mobile');cache_ui()
 click('切换快照可用性');click('查看缓存');b.wait("document.body.innerText.includes('没有可用的继承缓存')")
 assert b.evaluate('document.querySelector("textarea").value')==''
 click('查看缓存');assert json.loads(b.evaluate('document.querySelector("textarea").value'))[0]['lines'][0]['ID']=='R'
 assert b.evaluate('JSON.stringify(jsonCacheAcceptance.records)===jsonCacheAcceptance.source')
 checks.append('desktop/mobile real JSON panels: declared nested cache, export locked during cache mode/error, raw text restored exactly, full precision and source immutability')
 b.navigate(APP+'/scripts/config-tools/workflow-acceptance.html?edit=1&subject=1');b.wait('Boolean(window.workflowAcceptance?.measurement)')
 b.evaluate('(()=>{window.confirm=()=>true;window.alert=message=>{throw Error(message)};})()')
 click('测绘');click('开始测绘(完整)');click('导入数据');click('粘贴 JSON 或多条要素')
 root=pathlib.Path(__file__).resolve().parents[3]
 fixture=next(c['expectedRecord'] for c in json.loads((root/'scripts/config-tools/fixtures/v1-workflow-output-parity.json').read_text(encoding='utf-8'))['cases'] if c['schemaKey']=='bud_building')
 fixture['ID']='USABILITY_FOCUS';fixture['CoordG']=[[[[0,-64,0],[100,-64,0],[100,-64,100],[0,-64,100]],[[20,-64,20],[30,-64,20],[30,-64,30]]],[[[900,-64,900],[1000,-64,900],[1000,-64,1000],[900,-64,1000]]]]
 b.evaluate("(()=>{const e=document.querySelector('textarea[placeholder^=\"批量 JSON\"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,"+json.dumps(json.dumps([fixture]))+");e.dispatchEvent(new Event('input',{bubbles:true}));})()")
 click('预览文本');click('接收预览');click('确认应用');b.wait('!!document.querySelector(".cm-import-drop")');b.evaluate('document.querySelector(".cm-import footer button").click()');b.wait('!document.querySelector(".cm-import")');b.wait('workflowAcceptance.measurement.getCommittedFeatures().length===1')
 baseline=b.evaluate('workflowAcceptance.measurement.getCommittedFeatures()[0]')
 zoom=b.evaluate('workflowAcceptance.map.getZoom()')
 b.evaluate("(()=>{workflowAcceptance.map.setView([0,0],"+str(zoom)+",{animate:false});return true;})()")
 target="[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')==='定位到要素')"
 assert b.evaluate('Boolean('+target+')')
 order=b.evaluate("(()=>{const e="+target+";return [...e.parentElement.querySelectorAll('button')].slice(0,3).map(b=>b.getAttribute('aria-label')||b.textContent.trim());})()")
 assert order[0]=='定位到要素' and order[1] in ['>','展开工具栏'],order
 sizes=b.evaluate("(()=>{const e="+target+";return [...e.parentElement.querySelectorAll('button')].slice(0,3).map(b=>({h:b.getBoundingClientRect().height,w:b.getBoundingClientRect().width}));})()")
 assert abs(sizes[0]['h']-sizes[1]['h'])<1 and abs(sizes[0]['w']-sizes[1]['w'])<8,sizes
 b.evaluate('('+target+').click()');time.sleep(.5)
 state=b.evaluate("(()=>{const m=workflowAcceptance.map,p=workflowAcceptance.screenPointAt(500,500),r=m.getContainer().getBoundingClientRect();return {zoom:m.getZoom(),dx:Math.abs(p.x-(r.x+r.width/2)),dy:Math.abs(p.y-(r.y+r.height/2))};})()")
 assert state['zoom']==zoom and state['dx']<2 and state['dy']<2,state
 assert b.evaluate('workflowAcceptance.measurement.getCommittedFeatures()[0]')==baseline
 b.screenshot('layer-focus-'+ENGINE+'.png')
 checks.append('real MeasuringModule layer locate precedes expand, pans to full multipart bbox center, retains zoom/geometry and does not open feature editor')
 click('展开工具栏');click('编辑');b.wait('Boolean(document.querySelector('+json.dumps('select[aria-label="部件编号"]')+'))')
 def paths():return b.evaluate("(()=>{const rows=[];workflowAcceptance.map.eachLayer(l=>{if(l._path&&l.options)rows.push({weight:l.options.weight,opacity:l.options.opacity,fillOpacity:l.options.fillOpacity,dash:l.options.dashArray,color:l.options.color});});return rows;})()")
 styles=paths();assert any(p['weight']==3.25 for p in styles) and any(p['weight']==2.25 and p['dash']=='8 6' for p in styles),styles
 input_value('select[aria-label="部件编号"]','0');click('编辑所选内洞');hole_styles=paths();assert any(p['weight']==3.4 for p in hole_styles) and any(p['weight']==6.5 for p in hole_styles),hole_styles
 input_value('input[type=color]','#00aaff');time.sleep(.15)
 changed_styles=paths();assert any(p['weight']==3.25 and p['color']=='#00aaff' for p in changed_styles),changed_styles
 b.screenshot('multipart-hole-styles-'+ENGINE+'.png');click('放弃要素编辑')
 assert b.evaluate('workflowAcceptance.measurement.getCommittedFeatures()[0]')==baseline
 checks.append('real multipart/hole editing retains 3.25 active, 2.25 dashed reference, 3.4/6.5 hole-outline styles; manual color updates and cancel preserves geometry')



 assert not b.errors,b.errors
 (OUT/('rail-usability-'+ENGINE+'.json')).write_text(json.dumps({'checks':checks,'engine':b.version,'errors':b.errors},ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps({'checks':checks,'engine':ENGINE},ensure_ascii=False),flush=True)
except Exception:
 b.screenshot('failure-'+ENGINE+'.png');raise
finally:b.close()
