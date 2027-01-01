"""CDP acceptance in an isolated headless Edge profile, using the local app."""
import base64
import os
import sys
import json
from pathlib import Path
import time
import urllib.request
import websocket

sys.stdout.reconfigure(encoding='utf-8')
OUT = Path(os.environ.get('CAIRNMAP_ACCEPTANCE_OUT', str(Path(__file__).parent / 'artifacts')))
OUT.mkdir(parents=True, exist_ok=True)
APP_URL = os.environ.get('CAIRNMAP_APP_URL', 'http://127.0.0.1:5188').rstrip('/')

class Browser:
    def __init__(self):
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        port = os.environ.get('CAIRNMAP_CDP_PORT', '9238')
        pages = json.loads(opener.open('http://127.0.0.1:'+port+'/json').read())
        target_id = os.environ.get('CAIRNMAP_CDP_TARGET')
        page = next(item for item in pages if item['type'] == 'page' and (item['id'] == target_id if target_id else (item['url'] == 'about:blank' or item['url'].startswith((APP_URL, 'http://127.0.0.1:5190', 'http://127.0.0.1:5188', 'http://127.0.0.1:5189', 'http://127.0.0.1:5208', 'http://127.0.0.1:5209')))))
        self.ws = websocket.create_connection(page['webSocketDebuggerUrl'], origin='http://127.0.0.1:'+port, timeout=30)
        self.seq = 0
        self.errors = []
        self.call('Page.enable')
        self.call('Runtime.enable')
        if target_id:
            self.call('Page.bringToFront')
            self.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
        self.call('Emulation.setTouchEmulationEnabled', {'enabled': False})
        self.call('Emulation.setDeviceMetricsOverride', {'width': 1440, 'height': 1000, 'deviceScaleFactor': 1, 'mobile': False})
    def call(self, method, params=None):
        # Existing acceptance cases target the upstream default port. Route
        # them to an explicitly chosen isolated deployment for sync tests.
        if method == 'Page.navigate' and params and params.get('url', '').startswith('http://127.0.0.1:5188/'):
            params = {**params, 'url': APP_URL + params['url'][len('http://127.0.0.1:5188'):]}
        self.seq += 1
        ident = self.seq
        self.ws.send(json.dumps({'id': ident, 'method': method, 'params': params or {}}))
        while True:
            result = json.loads(self.ws.recv())
            if result.get('method') == 'Page.javascriptDialogOpening' and result.get('params', {}).get('type') == 'beforeunload':
                # Isolated acceptance explicitly requested navigation/reload.
                self.seq += 1
                self.ws.send(json.dumps({'id': self.seq, 'method': 'Page.handleJavaScriptDialog', 'params': {'accept': True}}))
            if result.get('method') == 'Runtime.exceptionThrown': self.errors.append(result['params'])
            if result.get('id') != ident: continue
            if 'error' in result: raise RuntimeError(result['error'])
            return result.get('result', {})
    def evaluate(self, source):
        result = self.call('Runtime.evaluate', {'expression': source, 'returnByValue': True, 'awaitPromise': True})
        if 'exceptionDetails' in result: raise RuntimeError(result['exceptionDetails'])
        return result.get('result', {}).get('value')
    def wait(self, predicate, seconds=20):
        deadline = time.time() + seconds
        while time.time() < deadline:
            try:
                # A fresh navigation may expose its new document before BODY
                # exists. Wait for that lifecycle boundary; do not suppress
                # TypeErrors from the actual application/predicate.
                if self.evaluate('document.body !== null') and self.evaluate(predicate): return
            except RuntimeError as error:
                # A real navigation can destroy the old execution context while
                # polling. Retry only this CDP transport condition, never JS errors.
                if not any(message in str(error) for message in ['Inspected target navigated or closed', 'Execution context was destroyed', 'Cannot find context']): raise
            time.sleep(.15)
        raise RuntimeError('Browser predicate timed out: ' + predicate)
    def use_classic_studio_fixture(self):
        # Header and accordion regressions target the retained classic UI.
        # Seed only the first preference in a disposable local browser. Do not
        # override later UI changes, edit buffers or pending uploads.
        assert APP_URL.startswith('http://127.0.0.1:')
        self.call('Page.addScriptToEvaluateOnNewDocument', {'source': '''
          if(location.origin===ORIGIN && new URLSearchParams(location.search).get('workspace')==='config-studio'){
            const key='cairnmap.studio.ui.openriamap-ria';
            if(localStorage.getItem(key)===null)localStorage.setItem(key,'classic');
          }
        '''.replace('ORIGIN', json.dumps(APP_URL))})
    def navigate(self, query):
        self.call('Page.navigate', {'url': APP_URL + '/' + query})
        self.wait("document.querySelector('nav[aria-label=\"设计工作区\"]') !== null")
        self.evaluate('window.confirm = () => true')
    def click(self, label):
        target = "[...document.querySelectorAll('button,summary')].find(el => (el.dataset.moduleTitle === " + json.dumps(label) + " || el.textContent.trim() === " + json.dumps(label) + " || el.getAttribute('aria-label') === " + json.dumps(label) + " || el.getAttribute('title') === " + json.dumps(label) + ") && el.getBoundingClientRect().height && !el.matches(':disabled') && !el.closest('[inert]') && getComputedStyle(el).visibility==='visible')"
        # Tab bodies and modal inert locks finish asynchronously. Wait for the
        # actual user target instead of clicking a stale/covered background tab.
        self.wait("Boolean(" + target + ")", 30)
        self.evaluate("(" + target + ").scrollIntoView({block:'center',behavior:'instant'})")
        # Template previews and lazy editor sections can change the layout after
        # scrolling. Dispatch one native click only once its target is stable
        # and actually under the pointer; never bypass a covered control.
        self.wait("(async()=>{const e=" + target + ";if(!e)return false;const a=e.getBoundingClientRect();await new Promise(r=>setTimeout(r,100));const f=" + target + ";if(f!==e)return false;const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return Math.abs(a.x-b.x)<.5&&Math.abs(a.y-b.y)<.5&&Math.abs(a.width-b.width)<.5&&Math.abs(a.height-b.height)<.5&&Boolean(hit&&e.contains(hit));})()", 30)
        rect = self.evaluate("(() => { const el = " + target + "; if(!el) throw Error('Element missing'); const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}; })()")
        self.call('Input.dispatchMouseEvent', {'type': 'mousePressed', 'button': 'left', 'clickCount': 1, **rect})
        self.call('Input.dispatchMouseEvent', {'type': 'mouseReleased', 'button': 'left', 'clickCount': 1, **rect})
        time.sleep(.2)
    def screenshot(self, name):
        data = self.call('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})['data']
        (OUT / name).write_bytes(base64.b64decode(data))

def studio_acceptance():
    browser = Browser()
    checks = []
    browser.navigate('?workspace=config-studio')
    assert browser.evaluate("document.querySelectorAll('[role=tab]').length") == 2
    browser.click('读取/新建')
    browser.click('工作流设计')
    assert browser.evaluate("document.querySelector('[role=tab][aria-selected=true]').textContent") == '要素设计'
    checks.append('feature draft blocks tab switch')
    browser.click('放弃草稿')
    browser.click('工作流设计')
    browser.evaluate("(() => {const s=document.querySelector('section[aria-label=\"工作流编辑区域\"] select');s.value=[...s.options].find(o=>o.textContent.toUpperCase().includes('ROD')).value;s.dispatchEvent(new Event('change',{bubbles:true}));})()")
    browser.click('读取')
    browser.wait("document.querySelector('input[aria-label=\"组装目标 1\"]')!==null")
    browser.click('要素设计')
    assert browser.evaluate("document.querySelector('[role=tab][aria-selected=true]').textContent") == '工作流设计'
    checks.append('workflow draft blocks tab switch')
    metrics = browser.evaluate("(() => {const s=document.querySelector('section[aria-label=\"工作流编辑区域\"]');s.scrollTop=0;const r=s.getBoundingClientRect();return {height:s.clientHeight,content:s.scrollHeight,x:r.x+20,y:r.y+200};})()")
    assert metrics['content'] > metrics['height']
    browser.call('Input.dispatchMouseEvent', {'type': 'mouseWheel', 'x': metrics['x'], 'y': metrics['y'], 'deltaX': 0, 'deltaY': 650})
    browser.wait("document.querySelector('section[aria-label=\"工作流编辑区域\"]').scrollTop>0")
    checks.append('workflow wheel scrolls a bounded container')
    browser.screenshot('workflow-assignments.png')
    browser.click('保存')
    browser.wait("document.querySelector('input[aria-label=\"组装目标 1\"]')===null")
    browser.click('要素设计')
    assert browser.evaluate("document.querySelector('[role=tab][aria-selected=true]').textContent") == '要素设计'
    checks.append('save writes package and ends workflow draft')
    browser.navigate('?workspace=config-workflow')
    assert browser.evaluate("new URL(location.href).searchParams.get('workspace')") == 'config-studio'
    assert browser.evaluate("document.querySelector('[role=tab][aria-selected=true]').textContent") == '工作流设计'
    checks.append('compatibility URL enters shared Studio workflow tab')
    browser.screenshot('studio-workflow-tab.png')
    assert not browser.errors, browser.errors
    result = {'checks': checks, 'runtime_errors': browser.errors}
    (OUT / 'studio-browser-result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False))

if __name__ == '__main__': studio_acceptance()


class TemporaryTarget:
    """Isolate storage even when the browser job reuses the same local process."""
    def __init__(self):
        port = os.environ.get('CAIRNMAP_CDP_PORT', '9238')
        host = 'http://127.0.0.1:' + port
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        ws = json.load(opener.open(host + '/json/version'))['webSocketDebuggerUrl']
        assert ws.startswith('ws://127.0.0.1:' + port + '/devtools/browser/')
        self.root = websocket.create_connection(ws, origin=host, timeout=30)
        self.seq = 0
        self.context = self.request('Target.createBrowserContext', disposeOnDetach=True)['browserContextId']
        self.target = self.request('Target.createTarget', url='about:blank', browserContextId=self.context)['targetId']
        self.previous = os.environ.get('CAIRNMAP_CDP_TARGET')
        os.environ['CAIRNMAP_CDP_TARGET'] = self.target

    def request(self, method, **args):
        self.seq += 1
        self.root.send(json.dumps(dict(id=self.seq, method=method, params=args)))
        while True:
            response = json.loads(self.root.recv())
            if response.get('id') == self.seq:
                assert 'error' not in response, response
                return response['result']

    def close(self):
        if self.previous is None:
            os.environ.pop('CAIRNMAP_CDP_TARGET', None)
        else:
            os.environ['CAIRNMAP_CDP_TARGET'] = self.previous
        try:
            self.request('Target.disposeBrowserContext', browserContextId=self.context)
        finally:
            self.root.close()
