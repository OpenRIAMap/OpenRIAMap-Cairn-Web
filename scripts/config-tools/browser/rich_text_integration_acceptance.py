"""Isolated production-component acceptance; Chinese text input is not a real IME certification."""
import json, time
from rail_usability_driver import Driver, APP, OUT, ENGINE

b=Driver();checks=[]
def click(selector):
    b.wait('Boolean(document.querySelector('+json.dumps(selector)+'))')
    b.evaluate('document.querySelector('+json.dumps(selector)+').scrollIntoView({block:"center"})')
    p=b.evaluate('(()=>{const r=document.querySelector('+json.dumps(selector)+').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()')
    if ENGINE=='bidi':
        b.call('input.performActions',{'context':b.context,'actions':[{'type':'pointer','id':'mouse','parameters':{'pointerType':'mouse'},'actions':[{'type':'pointerMove','origin':'viewport',**p},{'type':'pointerDown','button':0},{'type':'pointerUp','button':0}]}]})
    else:
        for kind in ['mousePressed','mouseReleased']:b.call('Input.dispatchMouseEvent',{'type':kind,'button':'left','clickCount':1,**p})
    time.sleep(.1)
def type_text(text):
    if ENGINE=='bidi':b.call('input.performActions',{'context':b.context,'actions':[{'type':'key','id':'keyboard','actions':[action for char in text for action in [{'type':'keyDown','value':char},{'type':'keyUp','value':char}]]}]})
    else:b.call('Input.insertText',{'text':text})
def select_all():
    if ENGINE=='bidi':b.call('input.performActions',{'context':b.context,'actions':[{'type':'key','id':'keyboard','actions':[{'type':'keyDown','value':'\ue009'},{'type':'keyDown','value':'a'},{'type':'keyUp','value':'a'},{'type':'keyUp','value':'\ue009'}]}]})
    else:
        for kind in ['keyDown','keyUp']:b.call('Input.dispatchKeyEvent',{'type':kind,'key':'a','code':'KeyA','windowsVirtualKeyCode':65,'modifiers':2})
def button(text):
    # Determine the actual visible button, then use native browser pointer events.
    b.evaluate('(()=>{const e=[...document.querySelectorAll("button")].find(e=>e.textContent.trim()==='+json.dumps(text)+'&&e.getBoundingClientRect().height);if(!e)throw Error("button missing");e.dataset.integrationTarget="click";})()')
    click('[data-integration-target="click"]');b.evaluate('(()=>{document.querySelector("[data-integration-target]")?.removeAttribute("data-integration-target");return true;})()')
try:
    b.navigate(APP+'/scripts/browser/fixtures/rich-text-integration.html')
    b.wait('typeof runKernelChecks==="function"&&Boolean(document.querySelector(".ProseMirror"))')
    checks+=b.evaluate('runKernelChecks()');checks+=b.evaluate('runSymbolChecks()')
    assert b.evaluate('integrationFixture.changes.length')==0,'opening editor caused changes'
    click('.ProseMirror');button('粗体');type_text('中文输入测试ABC')
    button('粗体');type_text('plain');click('#save')
    data=b.evaluate('integrationFixture.docs.about')
    assert ''.join(r['text'] for p in data['paragraphs'] for r in p['runs'])=='中文输入测试ABCplain',data
    assert any(r.get('bold') is True and '中文输入测试' in r['text'] for p in data['paragraphs'] for r in p['runs']),data
    assert any(r.get('bold') is False and 'plain' in r['text'] for p in data['paragraphs'] for r in p['runs']),data
    checks.append('native toolbar caret format and Chinese/Latin text input')
    before=b.evaluate('JSON.stringify(integrationFixture.docs.about)')
    click('[data-doc="notice-1"]');click('.ProseMirror');type_text('公告一');click('#save')
    click('[data-doc="notice-2"]');click('.ProseMirror');type_text('公告二');click('#save')
    b.evaluate('document.querySelector("main").dataset.bufferScope="general:different-selected-node"')
    click('[data-doc="about"]')
    assert b.evaluate('JSON.stringify(integrationFixture.docs.about)')==before
    button('撤销');click('#save')
    assert b.evaluate('JSON.stringify(integrationFixture.docs.about)')!=before,'save echo or module switch cleared history'
    assert b.evaluate('integrationFixture.docs["notice-1"].paragraphs[0].runs[0].text')=='公告一'
    assert b.evaluate('integrationFixture.docs["notice-2"].paragraphs[0].runs[0].text')=='公告二'
    checks.append('independent stable document history retained across save and module switch')
    click('[data-doc="notice-2"]');click('.ProseMirror');select_all();button('链接')
    click('input[aria-label="链接地址"]');type_text('javascript:bad()');button('确定链接')
    assert b.evaluate('document.querySelector("[role=alert]").innerText.includes("HTTP")')
    click('input[aria-label="链接地址"]');select_all();type_text('https://example.test/accepted');button('确定链接');click('#save')
    assert b.evaluate('integrationFixture.docs["notice-2"].paragraphs[0].runs.some(r=>r.link==="https://example.test/accepted")')
    click('.ProseMirror');select_all();button('链接');button('移除链接');click('#save')
    assert not b.evaluate('integrationFixture.docs["notice-2"].paragraphs.some(p=>p.runs.some(r=>r.link))')
    checks.append('native link dialog rejects unsafe URL then inserts and removes valid link')
    click('.ProseMirror');type_text('候选保护')
    before_count=b.evaluate('integrationFixture.changes.length')
    b.evaluate('document.querySelector(".ProseMirror").dispatchEvent(new CompositionEvent("compositionstart",{bubbles:true,data:"候选"}))')
    click('#save')
    assert b.evaluate('integrationFixture.changes.length')==before_count
    assert b.evaluate('document.querySelector("[role=alert]").innerText.includes("候选")')
    b.evaluate('document.querySelector(".ProseMirror").dispatchEvent(new CompositionEvent("compositionend",{bubbles:true,data:"候选"}))')
    click('#save');assert b.evaluate('integrationFixture.changes.length')>before_count
    checks.append('synthetic composition guard preserves pending content until confirmation')
    click('.cm-rich-text [role=toolbar] input[type=checkbox]');click('.ProseMirror');select_all()
    paste_html='<p><span style="font-size:24px;color:#abcdef">格式粘贴</span><a href="https://paste.example.test">链接</a><br>第二行</p><p></p><img src="data:invalid" onerror="window.pasteAttack=true"><script>window.pasteAttack=true</script>'
    expression='(()=>{window.pasteAttack=false;const data=new DataTransfer();data.setData("text/html",'+json.dumps(paste_html)+');data.setData("text/plain",'+json.dumps('格式粘贴链接\n第二行')+');const event=new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:data});if(!event.clipboardData?.types.length)Object.defineProperty(event,"clipboardData",{value:data});document.querySelector(".ProseMirror").dispatchEvent(event);return true;})()'
    b.evaluate(expression);click('#save')
    assert not b.evaluate('window.pasteAttack')
    pasted=b.evaluate('integrationFixture.docs["notice-2"]')
    assert any(r.get('fontSize')==24 and r.get('color')=='#abcdef' for p in pasted['paragraphs'] for r in p['runs']),pasted
    assert any(r.get('link')=='https://paste.example.test' for p in pasted['paragraphs'] for r in p['runs']),pasted
    assert b.evaluate('document.querySelector(".cm-rich-text [role=status]").innerText.includes("基础格式")')
    checks.append('opt-in basic HTML paste retains supported styles and inertly ignores executable content')

    search=[]
    for mobile in [False,True]:
        if mobile:
            if ENGINE=='bidi':b.call('browsingContext.setViewport',{'context':b.context,'viewport':{'width':390,'height':900},'devicePixelRatio':1})
            else:b.call('Emulation.setDeviceMetricsOverride',{'width':390,'height':900,'deviceScaleFactor':1,'mobile':True})
            click('#mobile')
        for theme in ['dark','light']:
            b.evaluate('document.documentElement.dataset.colorScheme='+json.dumps(theme))
            for focused in [False,True]:
                if focused:click('#search input');type_text('搜索')
                row=b.evaluate('(()=>{const e=document.querySelector("#search input"),card=e.closest(".cm-app-card");return {input:getComputedStyle(e).backgroundColor,card:getComputedStyle(card).backgroundColor,text:getComputedStyle(e).color};})()')
                assert row['input']=='rgba(0, 0, 0, 0)',row
                search.append({'mobile':mobile,'theme':theme,'focused':focused,**row})
    checks.append('desktop and mobile search background uniform in both themes')
    for status,phrase in [('none','当前未获得本项目操作权限'),('failed','项目权限查询失败'),('granted','贡献者'),('not-checked','项目权限尚未查询')]:
        b.evaluate('integrationFixture.authorization='+json.dumps(status));button('刷新状态')
        b.wait('document.querySelector("#auth").innerText.includes('+json.dumps(phrase)+')')
        assert b.evaluate('document.querySelector("#auth").innerText.includes("fixture-user")')
        if status=='failed':
            detail=b.evaluate('document.querySelector("#auth details pre").textContent')
            assert 'fedcba98' in detail and 'github-team' in detail and 'private-fixture' not in detail,detail
        # The none message tells users to contact a maintainer. Check the actual
        # assigned roles and highest-role display, independent of that sentence.
        b.wait('integrationFixture.session.authorization==='+json.dumps(status))
        expected=['contributor'] if status=='granted' else []
        assert b.evaluate('integrationFixture.session.roles')==expected,status
        assert b.evaluate('document.querySelector("#auth").innerText.includes("最高权限：")')==bool(expected)
        assert not b.evaluate('document.querySelector("#auth").innerText.includes("最高权限：维护者")')
    for broadcast in (True,False):
        b.evaluate('integrationFixture.anonymous=true, integrationFixture.broadcast='+json.dumps(broadcast))
        button('刷新状态')
        b.wait('document.querySelector("#auth").innerText.includes("当前未登录")')
        before=b.evaluate('integrationFixture.authReads')
        button('登录')
        b.wait('document.querySelector("#auth").innerText.includes("贡献者")')
        time.sleep(.10)
        assert b.evaluate('integrationFixture.authReads')==before+1,broadcast
    checks.append('one role read on login with or without synchronous broadcast and sanitized provider failure')
    checks.append('authorization feedback states retain authenticated account')
    assert not b.errors,b.errors
    result={'checks':checks,'search':search,'browser':b.version,'errors':b.errors,'clipboard':'synthetic ClipboardEvent; Firefox constructor strips clipboard data, so test-only data property is supplied','realIME':'not tested; production/manual acceptance required','mobileDevice':'layout simulation only'}
    (OUT/'rich-text-integration-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    b.screenshot('rich-text-integration.png');print(json.dumps(result,ensure_ascii=False))
finally:b.close()
