"""Exercise the real c28 navigation panel, its async solver and map callbacks."""
import json
import os
import urllib.request
from browser_check import APP_URL, OUT, Browser

assert APP_URL.startswith('http://127.0.0.1:')
cdp = 'http://127.0.0.1:' + os.environ['CAIRNMAP_CDP_PORT']
tab = json.load(urllib.request.urlopen(urllib.request.Request(cdp + '/json/new?about:blank', method='PUT')))
os.environ['CAIRNMAP_CDP_TARGET'] = tab['id']
b = Browser()
checks = []
ready = "[...document.querySelectorAll('button')].some(e=>e.textContent.trim()==='搜索'&&!e.disabled)"
clear = "!document.querySelector('section p[role=status]') && !journeyTest.route?.styledSegments?.length"
cards = "document.querySelectorAll('section details')"


def pick(label, x):
    b.click('图上选取' + label)
    b.evaluate("window.dispatchEvent(new CustomEvent('ria:mapClickWorldPoint',"
               "{detail:{worldId:'zth',point:{x:%d,y:64,z:0}}}))" % x)


def status(message):
    b.wait("document.querySelector('section p[role=status]')?.innerText===" + json.dumps(message), 10)


def toggle_option(label):
    b.evaluate("[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==="
               + json.dumps(label) + ").querySelector('input').click()")


try:
    b.call('Network.enable')
    b.call('Network.setBlockedURLs', {'urls': ['https://*']})
    b.call('Page.navigate', {'url': APP_URL + '/scripts/browser/fixtures/journey-results.html'})
    b.wait("window.journeyTest && document.body.innerText.includes('铁路（新）')", 55)
    assert not b.evaluate("document.body.innerText.includes('综合')")
    b.evaluate('journeyTest.activate(28)')
    b.click('综合')
    b.wait(clear)
    checks.append('c27 hides the mode; c28 idle state has no premature result')
    pick('起点', 0)
    pick('终点', 1000)
    b.wait(ready)
    b.click('搜索')
    b.wait(ready)
    b.wait("journeyTest.route?.styledSegments?.length > 0")
    print('First route reached map callback with', b.evaluate('journeyTest.route.styledSegments.length'), 'segments')
    status('同世界综合方案')
    assert b.evaluate(cards + '.length===2 && ' + cards + '[0].open')
    first = b.evaluate('journeyTest.route')
    segments = first['styledSegments']
    assert len(segments) == 3 and [s['color'] for s in segments] == ['#0f907d', '#2678bf', '#0f907d']
    assert all(s['dashed'] for s in segments)
    assert b.evaluate("journeyTest.padding.paddingTopLeft[0] > 288")
    assert b.evaluate(cards + "[0].querySelector('button').getAttribute('aria-pressed')") == 'true'
    b.click(b.evaluate(cards + "[1].querySelector('summary').textContent.trim()"))
    b.evaluate(cards + "[1].querySelector('button').click()")
    assert b.evaluate('journeyTest.route') != first
    assert b.evaluate(cards + "[1].querySelector('button').getAttribute('aria-pressed')") == 'true'
    b.evaluate(cards + "[1].querySelector(':scope > div button').click()")
    assert b.evaluate('journeyTest.focus.x') == 0
    b.evaluate(cards + "[1].querySelectorAll(':scope > div button')[1].click()")
    assert b.evaluate('journeyTest.focus.x') == 100
    b.evaluate(cards + "[1].querySelectorAll(':scope > div button')[2].click()")
    assert b.evaluate('journeyTest.focus.x') == 1100
    assert b.evaluate("journeyTest.padding.paddingTopLeft[0] > 288")
    b.click('高亮此路线')
    assert b.evaluate('journeyTest.route') == first
    checks.append('two selectable plans, segmented highlights, detail focus and reselection')
    b.screenshot('journey-success.png')
    b.evaluate('journeyTest.clear()')
    b.wait(clear)
    b.wait(ready)
    b.click('搜索')
    status('同世界综合方案')
    b.click('清除路径')
    b.wait(clear)
    b.wait(ready)
    b.click('搜索')
    status('同世界综合方案')
    b.click('交换起终点')
    b.wait(clear)
    b.click('搜索')
    status('当前条件下没有可用路线')
    assert b.evaluate(cards + '.length===0')
    b.evaluate("document.querySelector('details summary').click()")
    toggle_option('允许传送')
    toggle_option('本次可用鞘翅')
    b.wait(clear)
    b.click('搜索')
    status('搜索范围内未找到路线')
    assert b.evaluate(cards + '.length===0')
    checks.append('explicit clear, swap and personal conditions invalidate results; restricted and unreachable stay distinct')
    toggle_option('允许传送')
    toggle_option('本次可用鞘翅')
    b.evaluate("document.querySelector('details summary').click()")
    pick('起点', 0)
    b.wait(clear)
    b.click('搜索')
    b.wait("document.body.innerText.includes('起点和终点相同')")
    assert b.evaluate(clear)
    pick('终点', 1000)
    b.wait("!document.body.innerText.includes('起点和终点相同')")
    b.click('搜索')
    status('同世界综合方案')
    b.evaluate("document.querySelector('details summary').click()")
    changes = "[...document.querySelectorAll('label')].find(e=>e.textContent.includes('主切换')).querySelector('input')"
    maximum = b.evaluate("(() => {const e=" + changes + ";e.focus();e.select();return +e.max;})()")
    b.call('Input.insertText', {'text': str(maximum + 1)})
    b.wait(clear)
    b.click('搜索')
    b.wait("document.body.innerText.includes('联程选择超出项目范围')")
    assert b.evaluate(clear)
    b.click('恢复项目默认')
    b.wait("!document.body.innerText.includes('联程选择超出项目范围')")
    b.evaluate("document.querySelector('details summary').click()")
    b.click('搜索')
    status('同世界综合方案')
    checks.append('invalid limit leaves only the error, defaults allow a fresh search')
    b.click('道路')
    b.wait(clear)
    b.click('综合')
    b.wait(clear)
    b.evaluate("""(() => {
      const click = label => [...document.querySelectorAll('button')].find(e=>e.textContent.trim()===label).click();
      click('搜索'); click('道路');
    })()""")
    b.wait("!document.body.innerText.includes('个人出行条件') && " + clear)
    b.click('综合')
    b.wait(clear)
    b.click('搜索')
    status('同世界综合方案')
    b.evaluate('journeyTest.activate(27)')
    b.wait("!document.body.innerText.includes('综合')")
    assert b.evaluate(clear)
    checks.append('same endpoint, re-pick, mode switch during a request and rollback to c27')
    b.evaluate('journeyTest.partial()')
    status('搜索达到预算，结果可能不完整')
    assert b.evaluate(cards + '.length===0')
    b.evaluate('journeyTest.partial(true)')
    b.wait(cards + '.length===1')
    status('搜索达到预算，结果可能不完整')
    assert b.evaluate("document.body.innerText.includes('手动操作') && document.body.innerText.includes('方向 1')")
    b.click('高亮此路线')
    parts = b.evaluate('journeyTest.route.styledSegments')
    assert [part['color'] for part in parts] == ['#763dac', '#0f907d']
    assert not any(part['dashed'] for part in parts)
    assert [[point['x'] for point in part['coords']] for part in parts] == [[0, 40], [45, 65]]
    checks.append('budget notice with zero or partial plans; no invented line over a one-point instruction')
    b.call('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 1, 'mobile': False})
    b.evaluate('journeyTest.mobile=true;journeyTest.activate(28)')
    b.click('综合')
    pick('起点', 0)
    pick('终点', 1000)
    b.click('搜索')
    status('同世界综合方案')
    b.wait("journeyTest.padding.paddingBottomRight?.[1] > innerHeight - document.querySelector('.cm-mobile-sheet').getBoundingClientRect().top")
    b.wait("document.querySelector('section p[role=status]').getBoundingClientRect().bottom < innerHeight")
    b.screenshot('journey-mobile.png')
    b.call('Emulation.setDeviceMetricsOverride', {'width': 320, 'height': 568, 'deviceScaleFactor': 1, 'mobile': False})
    # The second Naraku plan is 135 px high at minZoom. The 21 px coordinate
    # readout ends 18 px above the sheet, even on the shortest supported screen.
    b.wait("document.querySelector('.cm-mobile-sheet').getBoundingClientRect().top >= 260")
    b.evaluate("document.querySelectorAll('section details')[1].open=true")
    b.evaluate("document.querySelectorAll('section details')[1].querySelector('[aria-pressed]').click()")
    b.wait("""(() => {
      const top = journeyTest.padding.paddingTopLeft?.[1];
      const bottom = innerHeight - journeyTest.padding.paddingBottomRight?.[1];
      const readout = document.querySelector('.cm-mobile-sheet').getBoundingClientRect().top - 18 - 21;
      return top >= 60 && bottom - top >= 135 && bottom + 8 <= readout;
    })()""")
    b.wait("document.querySelectorAll('section details')[1].querySelector('[aria-pressed]').ariaPressed==='true'")
    assert b.evaluate('document.documentElement.scrollWidth<=innerWidth')
    b.screenshot('journey-compact.png')
    b.click('清除路径')
    b.wait(clear)
    b.wait("document.querySelector('.cm-mobile-sheet').getBoundingClientRect().top < 230")
    checks.append('short viewport results scroll into view; padding clears the sheet, search and coordinate readout')
    # Only the Save button may migrate a pre-profile record. Use a second
    # synthetic mode so the test can see both independent non-walk profiles.
    b.evaluate("journeyTest.mobile=false;journeyTest.activate(27)")
    b.wait("!document.body.innerText.includes('综合')")
    b.evaluate('''window.prefKey=JSON.stringify(['cairn.journey',location.origin,'openriamap-ria','zth','guest']);
        window.oldPrefs=JSON.stringify({road:'HORSE',mixed:false,continuous:true,flyShortcut:true});
        localStorage.setItem(prefKey,oldPrefs);journeyTest.extraRoad()''')
    b.click('综合')
    road="document.querySelector('select[aria-label=道路方式]')"
    b.wait(road+"?.value==='HORSE'")
    b.evaluate("document.querySelector('details summary').click()")

    def choose_road(value):
        b.evaluate("(()=>{const select="+road+";select.value="+json.dumps(value)+";select.dispatchEvent(new Event('change',{bubbles:true}))})()")
        b.wait(road+".value==="+json.dumps(value))

    def flag(title):
        return b.evaluate("[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==="+json.dumps(title)+").querySelector('input').checked")

    continuous, mixed = '允许持续使用该方式', '允许同时使用其他交通方式'
    assert flag(continuous) and not flag(mixed)
    choose_road('LOCAL')
    assert not flag(continuous) and flag(mixed)
    toggle_option(continuous)
    choose_road('HORSE')
    assert flag(continuous) and not flag(mixed)
    choose_road('LOCAL')
    assert flag(continuous) and flag(mixed)
    toggle_option('本次可用鞘翅')
    assert flag('允许飞行抄近')
    toggle_option('本次允许全程直飞')
    assert b.evaluate("localStorage.getItem(prefKey)===oldPrefs")
    b.click('保存为默认')
    saved=b.evaluate('JSON.parse(localStorage.getItem(prefKey))')
    assert saved['profiles']['HORSE']=={'mixed':False,'continuous':True} and saved['profiles']['LOCAL']=={'mixed':True,'continuous':True}
    assert saved['flyShortcut'] and not {'fly','flyDirect','manual','returnMode','direct','startLevel','endLevel','mixed','continuous'}.intersection(saved)
    for change, restore in [("changeIdentity('A')","changeIdentity()"),("changeWorld('eden')","changeWorld('zth')")]:
        b.evaluate("journeyTest."+change)
        b.wait(road+"?.value==='WALK'")
        b.evaluate("journeyTest."+restore)
        b.wait(road+"?.value==='LOCAL'")
        assert flag(mixed) and flag(continuous) and not flag('本次可用鞘翅')
    b.evaluate("localStorage.setItem(prefKey,JSON.stringify({road:'missing',returnId:'missing'}));journeyTest.changeIdentity('B')")
    b.wait(road+"?.value==='WALK'")
    b.evaluate('journeyTest.changeIdentity()')
    b.wait(road+"?.value==='missing'")
    assert b.evaluate(road+".selectedOptions[0].disabled")
    choose_road('WALK')
    b.wait("document.body.innerText.includes('返回点不可用，请重新选择')")
    b.click('恢复项目默认')
    assert b.evaluate('localStorage.getItem(prefKey)===null')
    checks.append('legacy migration only on save, road profiles, temporary choices, lost identifiers, world and account isolation')
    assert not b.errors, b.errors
    (OUT / 'journey-results.json').write_text(json.dumps(checks, ensure_ascii=False, indent=2), 'utf-8')
    print(json.dumps(checks, ensure_ascii=False))
except Exception:
    print(b.evaluate("document.body.innerText.slice(-1400)"), b.errors)
    b.screenshot('journey-failure.png')
    raise
finally:
    b.ws.close()
    urllib.request.urlopen(cdp + '/json/close/' + tab['id']).close()
