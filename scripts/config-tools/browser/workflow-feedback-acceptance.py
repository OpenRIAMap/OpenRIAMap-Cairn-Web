"""Real DOM editing; no application state setters or production writes."""
import json,time
from browser_check import Browser,APP_URL,OUT
b=Browser()
b.call('Page.navigate',{'url':APP_URL+'/scripts/config-tools/browser/workflow-feedback-harness.html'})
b.wait('!!window.__feedback&&!!document.querySelector("[role=textbox] a")')
style=b.evaluate("(()=>{const a=document.querySelector('[role=textbox] a'),ink=a.querySelector('span')??a,v=document.querySelector('#runtime-preview a');return {color:getComputedStyle(ink).color,underline:getComputedStyle(ink).textDecorationLine,title:a.title,runtimeColor:getComputedStyle(v).color}})()")
assert style['color']==style['runtimeColor']=='rgb(37, 99, 235)' and 'underline' in style['underline'] and style['title']=='https://example.com/old',style
before=b.evaluate('JSON.stringify(window.__feedback.report)');b.click('切换反馈语言')
assert b.evaluate("document.body.innerText.includes('This delete entry')")
assert b.evaluate('JSON.stringify(window.__feedback.report)')==before
b.click('切换反馈语言');assert b.evaluate("document.body.innerText.includes('删除目标存在，确认后')")

def select_text(start,end):
 b.evaluate('document.querySelector("[role=textbox]").focus()')
 def key(name,code,modifiers=0):
  for kind in ['keyDown','keyUp']:b.call('Input.dispatchKeyEvent',{'type':kind,'key':name,'code':name,'windowsVirtualKeyCode':code,'modifiers':modifiers})
 key('Home',36,2)
 for _ in range(start):key('ArrowRight',39)
 for _ in range(end-start):key('ArrowRight',39,8)

def address(text):
 b.evaluate('document.querySelector("input[aria-label=链接地址]").focus()')
 for kind in ['keyDown','keyUp']:b.call('Input.dispatchKeyEvent',{'type':kind,'key':'a','code':'KeyA','windowsVirtualKeyCode':65,'modifiers':2})
 b.call('Input.insertText',{'text':text})

select_text(0,4);b.click('链接');address('https://example.com/new');b.click('确定链接');b.click('保存验收')
b.wait("window.__feedback.value.paragraphs[0].runs.some(r=>r.link==='https://example.com/new')")
assert b.evaluate("document.querySelectorAll('[role=textbox] a a').length")==0
assert b.evaluate("document.querySelector('[role=textbox] a').title")=='https://example.com/new'
select_text(0,4);b.click('粗体');b.click('保存验收');assert b.evaluate('window.__feedback.value.paragraphs[0].runs[0].bold') is True
assert b.evaluate("window.__feedback.value.paragraphs[0].runs[0].link")=='https://example.com/new'
saved=b.evaluate('JSON.stringify(window.__feedback.value)');select_text(0,4);b.click('链接');address('javascript:alert(1)');b.click('确定链接')
assert b.evaluate('JSON.stringify(window.__feedback.value)')==saved
assert b.evaluate("document.querySelector('[role=alert]').innerText.includes('HTTP')")
b.click('取消')
b.screenshot('workflow-feedback-links.png')
result={'defaultLinkStyle':style,'partialRetargetNoNestedAnchors':True,'formatPreservesLink':True,'unsafeLinkRejected':True,'localeDoesNotMutateReport':True,'warnings':b.evaluate('window.__feedback.report.issues.length'),'notes':b.evaluate('window.__feedback.report.designNotes?.length ?? 0')}
(OUT/'workflow-feedback-browser-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(result,ensure_ascii=False))
