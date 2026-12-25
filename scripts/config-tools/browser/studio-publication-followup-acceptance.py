"""Approved follow-up through actual ConfigStudio/IntegratedRailCapture DOM; isolated local profile."""
import json,time
from rail_usability_driver import Driver,APP,OUT,ENGINE
b=Driver();checks=[]
def click(text):
 target="[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+json.dumps(text)+"&&!e.disabled&&e.getBoundingClientRect().height)"
 b.wait('Boolean('+target+')',20);b.evaluate('('+target+').click()');time.sleep(.1)
def fill(selector,value):
 b.evaluate("(()=>{const e=document.querySelector("+json.dumps(selector)+");if(!e)throw Error('Missing '+"+json.dumps(selector)+");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));})()");time.sleep(.1)
def field(slot,value):fill('[data-workflow-control="'+slot+'"] input',value)
def draw():click('输入测试几何');click('暂存并下一步')
try:
 b.navigate(APP+'/scripts/config-tools/browser/studio-field-followup-harness.html?kind=STB')
 b.wait('Boolean(window.fieldFollowup)&&Boolean(document.querySelector("nav[aria-label=设计工作区]"))');click('读取分类')
 card='details[aria-label="字段 platforms"]'
 b.wait('Boolean(document.querySelector('+json.dumps(card)+'))')
 b.evaluate('document.querySelector('+json.dumps(card)+').querySelector("summary").click()');time.sleep(.2)
 b.evaluate("[...document.querySelector("+json.dumps(card)+").querySelectorAll('summary')].find(e=>e.textContent.includes('记录校验')).click()")
 b.wait('Boolean(document.querySelector('+json.dumps(card+' [aria-label="嵌套体结构"]')+'))')
 assert b.evaluate('document.querySelector('+json.dumps(card+' [aria-label="嵌套结构类型"]')+').value')=='array'
 b.wait('Boolean(document.querySelector('+json.dumps(card+' [aria-label="继承目标声明"]')+'))')
 b.screenshot('studio-platforms-nested-'+ENGINE+'.png')
 checks.append('real FieldCard exposes array item schema and nested ID inheritance editor without changing single-container cardinality')
 assert b.evaluate("(async()=>{const w=await import('/src/configStudio/workspaceController.ts');return JSON.stringify(w.getActiveConfigSnapshot())===JSON.stringify(fieldFollowup.config)})()")
 child=card+' details'
 b.evaluate("[...document.querySelector("+json.dumps(card)+").querySelectorAll('details > summary')].find(e=>e.textContent.trim().endsWith('· ID')).click()")
 name_selector=card+' [aria-label="嵌套体结构"] [aria-label="嵌套体结构"] [aria-label="嵌套体结构"] input'
 b.evaluate("(()=>{const area=document.querySelector("+json.dumps(card)+");const child=[...area.querySelectorAll('details')].find(e=>e.querySelector(':scope > summary')?.textContent.trim().endsWith('· ID'));const input=[...child.querySelectorAll('label')].find(e=>e.textContent.trim().startsWith('名称'))?.querySelector('input');if(!input)throw Error('Nested ID label missing');input.setAttribute('data-acceptance-label','nested-id');input.focus();})()")
 fill('[data-acceptance-label="nested-id"]','验收站台引用');b.evaluate('document.querySelector("[data-acceptance-label=nested-id]").blur()')
 b.evaluate('window.confirm=()=>true');click('核验');click('保存')
 b.wait("document.body.innerText.includes('已保存本地活动配置')")
 saved=b.evaluate("(async()=>{const w=await import('/src/configStudio/workspaceController.ts');return w.getActiveConfigSnapshot().nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='STB').fields.find(f=>f.key==='platforms').valueSchema.items.properties.ID.labels.zh})()")
 assert saved=='验收站台引用',saved
 archive=b.evaluate("(async()=>{const w=await import('/src/configStudio/workspaceController.ts'),p=await import('/src/configStudio/package.ts'),r=await import('/src/configStudio/runtime.ts');const config=w.getActiveConfigSnapshot(),blob=await p.buildConfigPackageArchive(config,r.validateConfigPackage(config));const restored=await p.readConfigPackage(new File([blob],'acceptance.zip'));return restored.nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='STB').fields.find(f=>f.key==='platforms').valueSchema.items.properties.ID.labels.zh})()")
 assert archive==saved
 click('读取分类');b.wait('Boolean(document.querySelector('+json.dumps(card)+'))')
 checks.append('actual nested child edit validates, saves, rereads and roundtrips through the standard configuration archive; folding alone leaves active source unchanged')

 b.evaluate("(async()=>{const w=await import('/src/configStudio/workspaceController.ts');w.permitWorkspaceUnload();await w.clearWorkspace();})()")
 b.navigate(APP+'/scripts/config-tools/browser/studio-field-followup-harness.html?kind=STA');b.wait('Boolean(window.fieldFollowup)&&Boolean(document.querySelector("nav[aria-label=设计工作区]"))');click('读取分类')
 card='details[aria-label="字段 DPLID"]'
 b.wait('Boolean(document.querySelector('+json.dumps(card)+'))');b.evaluate('document.querySelector('+json.dumps(card)+').querySelector("summary").click()');time.sleep(.2)
 b.evaluate("[...document.querySelector("+json.dumps(card)+").querySelectorAll('summary')].find(e=>e.textContent.includes('记录校验')).click()")
 b.wait('Boolean(document.querySelector('+json.dumps(card+' [aria-label="继承目标声明"]')+'))')
 assert b.evaluate('fieldFollowup.node.fields.find(f=>f.key==="DPLID").type')=='string'
 b.screenshot('studio-dpl-inheritance-'+ENGINE+'.png');checks.append('real STA.DPLID remains string and exposes its declared inheritance target')
 b.evaluate("(async()=>{const w=await import('/src/configStudio/workspaceController.ts');w.permitWorkspaceUnload();await w.clearWorkspace();})()")
 b.navigate(APP+'/scripts/config-tools/browser/rail-c27-harness.html?followup');b.wait('Boolean(window.railC27Acceptance)');b.evaluate('window.confirm=()=>true')
 click('展示线＋上下行分别绘制');click('下一步');click('下一步')
 assert b.evaluate("document.body.innerText.includes('起点车站（仅标注）')&&document.body.innerText.includes('终点车站（仅标注）')")
 for key,value in [('FIELD_NAME','回归测试'),('FIELD_BUREAU','H'),('FIELD_LINE','7'),('FIELD_COLOR','790F8E'),('FIELD_STARTPLF','海华北'),('FIELD_ENDPLF','海华星湖国际机场')]:field('c27-capture-dpl-'+key,value)
 click('进入绘制');draw();draw()
 assert b.evaluate("document.body.innerText.includes('海华星湖国际机场 → 海华北')")
 b.evaluate("railC27Acceptance.setGeometry({type:'LineString',parts:[[{x:100,y:-64,z:0},{x:0,y:-64,z:0}]]})")
 draw();assert not b.evaluate("[...document.querySelectorAll('button')].some(e=>e.textContent.includes('检查全部'))")
 click('全部输出');b.wait('railC27Acceptance.exited');writes=b.evaluate('railC27Acceptance.commits.at(-1).writes')
 assert writes[2]['record']['startplf']=='海华星湖国际机场' and writes[2]['record']['endplf']=='海华北'
 checks.append('special labels only, initial up preview matches actual saved geometry direction, direct validate-and-output with no check-all button')
 click('station');click('新绘车站建筑面');click('下一步');click('下一步');fill('[aria-label="车站共用名称"]','跟随车站');field('CAP_ABBR','FOLLOWUP');click('下一步');draw()
 click('绘制STA和PFB');click('下一步')
 b.evaluate("railC27Acceptance.setRecords([...railC27Acceptance.records,{ID:'ZRH7_A',Name:'自动展示线',World:'zth',Class:'RIL',Kind:'DPL',bureau:'H',line:'7',color:'790F8E',Type:'Polyline',CoordL:[[[0,-64,0],[100,-64,0]]]}])")
 control='[data-workflow-control="c27-capture-sta-FIELD_DPLID"]'
 # Wait for the host React render that replaces the records prop. The test
 # controls the native input and must focus it before requesting suggestions.
 b.wait("railC27Acceptance.records.some(row=>row.ID==='ZRH7_A') && Boolean(document.querySelector("+json.dumps(control+' input')+"))")
 b.evaluate("document.querySelector("+json.dumps(control+' input')+").focus()")
 fill(control+' input','自动展示线');b.wait('Boolean(document.querySelector('+json.dumps(control+' [role=option]')+'))');b.evaluate('document.querySelector('+json.dumps(control+' [role=option]')+').click()');time.sleep(.2)
 assert b.evaluate('document.querySelector("[data-workflow-control=CAP_BUREAU] input").value')=='H'
 assert b.evaluate('document.querySelector("[data-workflow-control=CAP_LINE] input").value')=='7'
 assert b.evaluate('document.querySelector("[data-workflow-control=CAP_SECTION] input").value')=='A'
 field('CAP_STATION','03');click('进入绘制');draw()
 assert not b.evaluate("Boolean(document.querySelector('[data-workflow-control*=FIELD_HEIGHT]'))")
 click('进入绘制');draw();click('标准上下行');click('下一步')
 assert not b.evaluate("Boolean(document.querySelector('[data-workflow-control*=FIELD_CONNECT]'))")
 control='[data-workflow-control="c27-capture-plf-FIELD_LINES"]'
 b.evaluate('document.querySelector('+json.dumps(control)+').querySelector("button").click()');time.sleep(.1)
 assert not b.evaluate('document.querySelector('+json.dumps(control)+').textContent.includes("下一站越行")')
 labels=b.evaluate('document.querySelector('+json.dumps(control)+').textContent')
 for text in ['可使用性','越行','可上车','可下车']:assert text in labels
 b.screenshot('station-followup-'+ENGINE+'.png');checks.append('STA display-line prefill with user-editable parameters; retired PLF inputs absent and current line-item inputs retained')

 b.navigate(APP+'/scripts/browser/fixtures/review-revision-save.html');b.wait("document.body.innerText.includes('Revision regression')")
 b.evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent.includes('Revision regression')).click()")
 b.wait('Boolean(document.querySelector("select"))');assert b.evaluate('document.querySelector("select").value')=='r2'
 b.evaluate('reviewRevisionAcceptance.advance()');b.wait('document.querySelector("select").value==="r3"')
 b.evaluate("(()=>{const e=document.querySelector('select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'r1');e.dispatchEvent(new Event('change',{bubbles:true}));})()")
 b.evaluate('reviewRevisionAcceptance.advance()');b.wait('document.querySelector("select").options.length===4')
 assert b.evaluate('document.querySelector("select").value')=='r1'
 checks.append('real review detail follows a new current revision while preserving an explicit historical selection on a subsequent refresh')
 assert not b.errors,b.errors
 (OUT/('studio-publication-followup-'+ENGINE+'.json')).write_text(json.dumps({'checks':checks,'engine':b.version,'errors':b.errors},ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'checks':checks,'engine':ENGINE},ensure_ascii=False))
except Exception:
 b.screenshot('followup-failure-'+ENGINE+'.png');raise
finally:b.close()
