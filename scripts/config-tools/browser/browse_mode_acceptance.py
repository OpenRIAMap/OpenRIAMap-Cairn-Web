"""Real Settings, store, native and product readers in the isolated browser shard."""
import json
import os
import urllib.request
from browser_check import APP_URL, Browser, OUT

assert APP_URL.startswith('http://127.0.0.1:')
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
endpoint = 'http://127.0.0.1:' + os.environ['CAIRNMAP_CDP_PORT'] + '/json/new?about:blank'
os.environ['CAIRNMAP_CDP_TARGET'] = json.load(opener.open(urllib.request.Request(endpoint, method='PUT')))['id']
b = Browser()
run = b.evaluate
checks = []


def open_settings():
    b.call('Page.navigate', {'url': APP_URL + '/scripts/browser/fixtures/data-sync-settings.html?scenario=browse'})
    b.wait('!window.fx && !!window.dataSyncFixture && !!document.querySelector("#browse-mode")', 45)
    run("""(async()=>{
      window.fx=(await import('/scripts/browser/fixtures/browse-mode.ts')).fixture;
      window.picker=document.querySelector('#browse-mode');
      window.panel=picker.closest('section');
      for(let parent=panel;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
    })()""")


def status():
    return run("({...fx.status(),text:panel.textContent, choice:picker.value})")


def apply_product():
    run("""picker.value='product';picker.dispatchEvent(new Event('change',{bubbles:true}))""")
    b.wait("picker.value==='product' && !picker.disabled")
    run("panel.querySelector('button').click()")
    b.wait("!picker.disabled && (fx.status().product || panel.querySelector('[role=status]').textContent!=='')")


def assert_product(case):
    s = status()
    assert s['product'] and s['stored'] == s['selected'] == s['choice'] == 'product', s
    assert s['pointers'] == 2 and s['id'] == 'one' and '实际使用 · 浏览成品' in s['text'], s
    checks.append(case)


def paused():
    run("""fx.reset('pause');window.unchanged=fx.remember();
      window.outcome=fx.apply().then(()=>true,()=>false);void 0""")
    b.wait('fx.status().pointers===1')
    assert run("unchanged() && fx.status().stored==='native' && fx.status().selected==='native'")


try:
    open_settings()
    run('fx.native()')
    b.wait("picker.value==='native' && panel.textContent.includes('实际使用 · 正式原生数据')")
    apply_product()
    assert_product('saved-native-to-product')
    run('fx.native()')
    open_settings()
    assert status()['stored'] == status()['choice'] == 'native'
    run('fx.native()')
    apply_product()
    assert_product('reopen-with-native-preference')

    run("fx.reset();fx.edit(true);fx.native(true)")
    assert status()['stored'] == 'product' and status()['selected'] == 'native'
    assert run("fx.apply().then(()=>false,e=>e.message.includes('测绘'))") and status()['pointers'] == 0
    run("fx.edit(false)")
    assert status()['selected'] == 'native'
    apply_product()
    assert_product('explicit-return-after-workspace')

    run('fx.native()')
    run('fx.reset();fx.mount(true)')
    assert run("fx.apply().then(()=>false,e=>e.message.includes('临时挂载'))") and status()['pointers'] == 0
    run('fx.mount(false)')
    checks.append('mounted-layer-guard')
    for fault in ['corrupt', 'drift', 'runtime']:
        run("fx.reset(" + json.dumps(fault) + ");window.unchanged=fx.remember();void 0")
        assert not run("fx.apply().then(()=>true,()=>false)"), fault
        assert run("unchanged() && fx.status().stored==='native' && !fx.status().product"), status()
        assert status()['pointers'] == (1 if fault == 'corrupt' else 2), status()
        run('fx.restore()')
        checks.append('reject-' + fault)

    for interrupt, restore in [('fx.edit(true)', 'fx.edit(false)'), ("fx.world('eden')", "fx.world('zth')"),
                               ('fx.mirror()', "fx.world('zth')"), ('fx.mount(true)', 'fx.mount(false)'),
                               ('fx.native()', 'void 0'), ('fx.cancel()', 'void 0')]:
        paused()
        run(interrupt)
        run('fx.resume()')
        assert not run('outcome') and run("unchanged() && fx.status().stored==='native'"), interrupt
        run(restore)
        checks.append('interrupt-' + interrupt)

    paused()
    run('fx.replace();window.newDataset=fx.remember();fx.resume()')
    assert not run('outcome') and run("newDataset() && fx.status().stored==='native'")
    checks.append('keep-replacement-dataset')

    paused()
    run("fx.setPreference('product');fx.resume()")
    assert not run('outcome') and run("unchanged() && fx.status().stored==='product'")
    run("fx.setPreference('native')")
    checks.append('do-not-use-new-preference-to-revive-an-old-switch')

    # A passive consumer must still honour the saved preference. It cannot borrow
    # the in-flight explicit switch, nor can its fallback invalidate that switch.
    paused()
    run("window.passive=fx.background();void 0")
    b.wait('fx.status().pointers===3')
    assert not run('passive')
    run('fx.resume()')
    assert run('outcome') and status()['product'] and status()['pointers'] == 4, status()
    checks.append('passive-and-explicit-isolated')
    run("fx.reset('corrupt')")
    assert not run('fx.background()') and status()['stored'] == 'product'
    run("fx.reset()")
    assert run('fx.background()') and status()['pointers'] == 2
    checks.append('passive-corruption-fallback-and-recovery')

    # A slow target should let ordinary browsing fall back promptly, while a user
    # explicitly asking for the product can wait for the normal formal-object budget.
    run("fx.reset('slow')")
    assert not run('fx.background()') and status()['pointers'] == 1
    run('fx.native()')
    run("fx.reset('slow')")
    apply_product()
    assert_product('slow-explicit-target-and-prompt-passive-fallback')
    assert not b.errors, b.errors
    (OUT/'browse-mode.json').write_text(json.dumps(checks, indent=2), encoding='utf-8')
    print('PASS browse mode', checks)
finally:
    b.call("Page.close")
    b.ws.close()
