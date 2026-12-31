"""Real Settings UI against isolated ports only; no production enqueue."""
import json,os,time,urllib.request
from browser_check import Browser,APP_URL,OUT
assert APP_URL.startswith('http://127.0.0.1:')
checks=[]
def page(scenario):
 target=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+os.environ['CAIRNMAP_CDP_PORT']+'/json/new?about:blank',method='PUT')))
 os.environ['CAIRNMAP_CDP_TARGET']=target['id'];b=Browser()
 b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/data-sync-settings.html?'+scenario})
 b.wait('Boolean(window.dataSyncFixture)',45)
 return b
for scenario in ['scenario=reviewer','scenario=admin','scenario=anonymous','scenario=contributor','scenario=unbound','mode=offline']:
 b=page(scenario);time.sleep(.5)
 assert not b.evaluate("[...document.querySelectorAll('summary')].some(e=>e.textContent.includes('管理员设置'))"),scenario
 assert b.evaluate('window.dataSyncFixture.calls.length')==0,scenario
 checks.append({'scenario':scenario,'hidden':True,'remoteRequests':0});b.call('Page.close');b.ws.close()
for phase,label in [('retry','等待自动重试'),('continuation','等待下一轮续作'),('checking','正在核对写入结果'),('attention','需要维护者介入')]:
 b=page('scenario=recovery&phase='+phase)
 b.wait("[...document.querySelectorAll('summary')].some(e=>e.textContent.includes('GitHub 数据镜像'))")
 b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
 b.wait("document.body.innerText.includes("+json.dumps(label)+")")
 assert b.evaluate("window.dataSyncFixture.calls.every(c=>['inspect','progress'].includes(c.request.action))")
 assert not b.errors,b.errors
 b.screenshot('mirror-'+phase+'.png')
 checks.append({'scenario':phase,'readOnly':True})
 b.call('Page.close');b.ws.close()
b=page('scenario=lock')
b.click('管理员设置');b.click('上传锁')
b.wait("document.body.innerText.includes('开启上传锁')")
b.click('开启上传锁');b.click('取消')
b.click('开启上传锁');b.click('确认')
b.wait("document.body.innerText.includes('解除上传锁') && document.body.innerText.includes('已回读确认')")
b.screenshot('upload-lock-confirmed.png')
b.click('解除上传锁');b.click('确认')
b.wait("document.body.innerText.includes('开启上传锁') && document.body.innerText.includes('状态版本 3')")
assert not b.errors,b.errors
checks.append({'scenario':'lock','lostResponseReconciled':True})
b.call('Page.close');b.ws.close()
b=page('scenario=lock-later')
b.click('管理员设置');b.click('上传锁')
b.wait("document.body.innerText.includes('开启上传锁')")
b.click('开启上传锁');b.click('确认')
b.wait("document.body.innerText.includes('此后状态又发生变化') && document.body.innerText.includes('状态版本 3')")
assert not b.errors,b.errors
checks.append({'scenario':'lock-later','confirmedEarlierVersion':True})
b.call('Page.close');b.ws.close()
b=page('scenario=lock-timeout')
b.click('管理员设置');b.click('上传锁')
b.wait("document.body.innerText.includes('开启上传锁')")
b.click('开启上传锁');b.click('确认')
b.wait("document.body.innerText.includes('原请求尚未确认')")
assert b.evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent==='开启上传锁').disabled")
assert not b.evaluate("document.body.innerText.includes('已回读确认')")
checks.append({'scenario':'lock-timeout','noFalseLock':True})
b.call('Page.close');b.ws.close()
for scenario in ['pending','other-device','bad-reply']:
 b=page('scenario='+scenario)
 b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
 b.wait("document.body.innerText.includes('当前执行与排队')")
 if scenario!='other-device':b.click('数据同步')
 if scenario=='bad-reply':
  b.wait("document.body.innerText.includes('尚未取得有效的任务序号')")
  assert not b.evaluate("document.body.innerText.includes('已入队 #')")
 else:
  b.wait("document.body.innerText.includes('待确认，请勿重复提交')",16)
  b.screenshot('data-sync-'+scenario+'.png')
  assert not b.evaluate("document.body.innerText.includes('已入队 #')")
  assert b.evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent.includes('数据同步')&&!e.textContent.includes('查看')).disabled")
  b.evaluate('window.dataSyncFixture.settle();true')
  b.wait("document.body.innerText.includes('已入队 #2')",16)
 calls=b.evaluate("window.dataSyncFixture.calls.map(c=>c.request)")
 writes=[r for r in calls if r['action']!='inspect']
 assert len(writes)==(0 if scenario=='other-device' else 1),calls
 if scenario=='pending':assert any(r.get('requestId')==writes[0]['requestId'] for r in calls if r['action']=='inspect')
 assert not b.errors,b.errors
 checks.append({'scenario':scenario,'writes':len(writes),'lookupOnly':True})
 b.call('Page.close');b.ws.close()
for scenario in ['reject','retry-reject']:
 b=page('scenario='+scenario)
 b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
 b.wait("document.body.innerText.includes('当前执行与排队')")
 if scenario=='reject':b.click('数据同步')
 else:
  b.click('最近任务');b.click('重试本次同步')
 b.wait("document.body.innerText.includes('HTTP 409')")
 b.wait("[...document.querySelectorAll('button')].some(e=>e.textContent==='配置同步'&&!e.disabled)")
 assert not b.evaluate("document.body.innerText.includes('下次重试将使用同一请求身份')")
 writes=b.evaluate("window.dataSyncFixture.calls.map(c=>c.request).filter(r=>r.action!=='inspect')")
 assert len(writes)==1 and writes[0]['requestId']
 checks.append({'scenario':scenario,'noAutoReplay':True,'otherActionEnabled':True})
 assert not b.errors,b.errors
 b.call('Page.close');b.ws.close()
b=page('scenario=lock-ordered')
b.click('管理员设置');b.click('上传锁')
b.wait("document.body.innerText.includes('old-pending-manual')")
assert not b.evaluate("document.body.innerText.includes('解除该等待项')")
assert not b.errors,b.errors
checks.append({'scenario':'ordered-mirror','manualClearBlocked':True})
b.call('Page.close');b.ws.close()
for kind,diagnostic in [('502','c73c44c5'),('35','b649815b'),('429','c73c44c5'),('403',None)]:
 b=page('scenario=refresh&phase='+kind)
 b.wait("[...document.querySelectorAll('summary')].some(e=>e.textContent.includes('GitHub 数据镜像'))")
 b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
 b.wait("Boolean(document.querySelector('[data-sync-last-read]'))")
 if kind=='403':
  b.wait("!document.querySelector('[data-sync-last-read]')",18)
 else:
  b.wait("Boolean(document.querySelector('[data-sync-read-warning]'))",18)
  assert b.evaluate("document.body.innerText.includes('当前执行与排队')")
  if kind=='429':
   time.sleep(5.5)
   assert b.evaluate("window.dataSyncFixture.calls.length===2")
  else:
   b.wait("!document.querySelector('[data-sync-read-warning]')",18)
   assert b.evaluate("document.querySelector('[data-sync-read-history]').textContent.includes('"+diagnostic+"')")
   b.screenshot('mirror-recovered-'+kind+'.png')
 assert b.evaluate("window.dataSyncFixture.calls.every(row=>row.request.action==='inspect')")
 checks.append({'scenario':kind,'isolatedReadsOnly':True})
 b.call('Page.close');b.ws.close()
for scenario in ['maintainer','lost','disabled']:
 b=page('scenario='+scenario)
 b.wait("[...document.querySelectorAll('summary')].some(e=>e.textContent.includes('GitHub 数据镜像'))")
 assert b.evaluate('window.dataSyncFixture.calls.length')==0
 b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
 b.wait("document.body.innerText.includes('当前执行与排队')")
 assert b.evaluate("document.body.innerText.includes('当前尚未确定目标版本')")
 assert b.evaluate("document.body.innerText.includes('批次 49')")
 assert b.evaluate("[...document.querySelectorAll('button')].some(e=>e.textContent==='配置同步')")
 if scenario=='disabled':
  assert b.evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent==='数据同步').disabled")
 else:
  b.click('数据同步')
  if scenario=='lost':b.wait("document.body.innerText.includes('下次重试将使用同一请求身份')");b.click('重试数据同步请求')
  b.wait("document.body.innerText.includes('已入队 #2')")
  assert b.evaluate('window.dataSyncFixture.accepted()')==1
  ids=b.evaluate("window.dataSyncFixture.calls.filter(c=>c.request.action==='enqueue').map(c=>c.request.requestId)")
  assert len(set(ids))==1,ids
  b.click('缩小');count=b.evaluate('window.dataSyncFixture.calls.length');time.sleep(5.3)
  assert b.evaluate('window.dataSyncFixture.calls.length')==count
  b.click('恢复镜像面板');b.wait("document.querySelector('[aria-label=\"GitHub 数据镜像\"]')!==null")
  b.click('关闭GitHub 数据镜像');count=b.evaluate('window.dataSyncFixture.calls.length');time.sleep(5.3)
  assert b.evaluate('window.dataSyncFixture.calls.length')==count
  b.evaluate("window.dataSyncFixture.session('anonymous')")
  b.wait("![...document.querySelectorAll('summary')].some(e=>e.textContent.includes('GitHub 数据镜像'))")
  assert b.evaluate('window.dataSyncFixture.accepted()')==1
 checks.append({'scenario':scenario,'errors':b.errors,'calls':b.evaluate('window.dataSyncFixture.calls')})
 assert not b.errors,b.errors
 b.screenshot('data-sync-'+scenario+'.png');b.call('Page.close');b.ws.close()

# A waiting reviewer never grants Data access through a configuration request.
b=page('scenario=takeover')
b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
b.wait("document.body.innerText.includes('配置同步不会授权此任务')")
b.click('配置同步');b.wait("document.body.innerText.includes('已入队 #2')")
b.click('查看接管范围')
b.wait("['fixture-reviewer','fixture-maintainer','local-only/fake-data@main','local-only/fake-web@main','尚未冻结目标'].every(v=>document.body.innerText.includes(v))")
b.click('取消接管')
assert b.evaluate("window.dataSyncFixture.calls.filter(c=>c.request.action!=='inspect').map(c=>c.request.action)")==['enqueue-web']
b.click('查看接管范围')
assert b.evaluate("""(()=>{
 const [cancel,accept]=['取消接管','确认接管此任务'].map(label=>[...document.querySelectorAll('button')].find(el=>el.textContent.trim()===label).getBoundingClientRect());
 return cancel.height>=40 && accept.height>=40 && (accept.left-cancel.right>=8 || accept.top-cancel.bottom>=8);
})()""")
b.screenshot('data-sync-takeover.png')
b.click('确认接管此任务')
b.wait("document.body.innerText.includes('核对原接管请求')")
replay=b.evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent.includes('核对原接管请求')).textContent.trim()")
b.click(replay)
b.wait("document.body.innerText.includes('已确认接管')")
accepted=b.evaluate("window.dataSyncFixture.calls.filter(c=>c.request.action==='takeover').map(c=>c.request)")
assert len(accepted)==2 and accepted[0]==accepted[1] and accepted[0]['confirmed'] is True,accepted
assert accepted[0]['jobId']=='data-sync-'+'a'*31+'1' and accepted[0]['expectedOperator']=='fixture-maintainer' and accepted[0]['expectedVersion']>0
b.click('最近任务')
b.wait("document.body.innerText.includes('旧目标不能重试')")
assert not b.evaluate("document.body.innerText.includes('重试本次同步')")
assert not b.errors,b.errors
checks.append({'scenario':'takeover','cancelled':True,'replayed':True,'supersededBlocked':True})
b.call('Page.close');b.ws.close()

# The maintainer's configuration request keeps its target after a lost response.
b=page('scenario=config-lost')
b.click('管理员设置');b.click('GitHub 数据镜像');b.click('查看与请求同步')
b.wait("document.body.innerText.includes('配置状态')")
assert b.evaluate("""(()=>{
 const dialog=document.querySelector('[role=dialog][aria-label="GitHub 数据镜像"]');
 const body=dialog.querySelector('.cm-dialog-body'),footer=dialog.querySelector('.cm-dialog-footer');
 const buttons=[...footer.querySelectorAll('button')];
 const groups=[...body.querySelectorAll('section')].filter(section=>['数据状态','配置状态'].includes(section.querySelector('h3')?.textContent));
 return buttons.length===2&&buttons[0].textContent==='数据同步'&&buttons[1].textContent==='配置同步'
   &&buttons[0].className===buttons[1].className&&groups.length===2
   &&groups[0].lastElementChild.className===groups[1].lastElementChild.className
   &&![...body.querySelectorAll('button')].some(button=>button.textContent==='配置同步')
   &&body.getBoundingClientRect().bottom<=footer.getBoundingClientRect().top+1;
})()""")
b.click('配置同步');b.wait("document.body.innerText.includes('重试配置同步请求')")
assert b.evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent==='数据同步').disabled")
b.click('重试配置同步请求');b.wait("document.body.innerText.includes('已入队 #2')")
assert b.evaluate('window.dataSyncFixture.accepted()')==1
requests=b.evaluate("window.dataSyncFixture.calls.filter(c=>c.request.action==='enqueue-web').map(c=>c.request)")
assert len(requests)==2 and requests[0]['requestId']==requests[1]['requestId'],requests
b.click('数据同步');b.wait("document.body.innerText.includes('已入队 #3')")
assert b.evaluate('window.dataSyncFixture.accepted()')==2
assert b.evaluate("window.dataSyncFixture.calls.filter(c=>c.request.action==='enqueue').every(c=>c.request.requestId!=="+json.dumps(requests[0]['requestId'])+")")
checks.append({'scenario':'config-lost','separateActions':True,'sameRequestOnRetry':True,'errors':b.errors})
assert not b.errors,b.errors
b.screenshot('data-sync-config-lost.png');b.call('Page.close');b.ws.close()

b=page('scenario=reviewer')
b.call('Page.navigate',{'url':APP_URL+'/scripts/browser/fixtures/review-ui-controls.html?scenario=cos-archive'})
b.wait("document.body.innerText.includes('继续登记与归档')",30)
b.click('继续登记与归档');b.wait("document.body.innerText.includes('继续 COS 登记与归档')")
b.click('取消');assert b.evaluate('cosArchiveFixture.resumed()')==0
b.click('继续登记与归档');b.click('确认继续')
b.wait("document.body.innerText.includes('恢复请求已入队')")
assert b.evaluate('cosArchiveFixture.resumed()')==1
assert b.evaluate("document.body.innerText.includes('GitHub 由独立队列同步')")
checks.append({'scenario':'cos-archive-recovery','confirmedExactlyOnce':True,'errors':b.errors})
assert not b.errors,b.errors
b.screenshot('cos-archive-recovery.png');b.call('Page.close');b.ws.close()
(OUT/'data-snapshot-sync.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
print('PASS real Settings: role/source/offline admission, FIFO target wording, enqueue idempotency, minimize/close/logout stop polling')
