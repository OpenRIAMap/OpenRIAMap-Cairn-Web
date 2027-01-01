"""Real Leaflet, local candidate, IDB, and continuation controls. No requests to the business service."""
import json, uuid, time, base64
from pathlib import Path
from browser_check import Browser, TemporaryTarget, APP_URL, OUT
assert APP_URL.startswith('http://127.0.0.1:')
tab=TemporaryTarget()
b=Browser()
e=b.evaluate
click=b.click
wait=b.wait
checks=[]
sha='ffe20fe592ebd983550c8a9d32048d21d85117a6081c2f7fe4a0e72a8fe05277'
directory=Path(__file__).resolve().parents[3]/'public/configuration/releases'/sha
identity=json.loads((directory/'release.json').read_bytes())['identity']
candidate={'format':'local.candidate/1','task':{'taskId':str(uuid.uuid4()),'worldId':'zth','flowRef':'v3-natural-point','intent':'create','locale':'zh-CN','evaluationTime':'2026-12-31T19:55:06.175Z','contextRef':sha},'input':{'inputs':{'World':'zth','actor':''},'captures':{},'classifications':{},'references':{}}}
read='window.workflowAcceptance.measurement.getCommittedFeatures()'
q='document.querySelector'
windowText=q+'(".cm-import")?.innerText'
def start(layout='cards',size=1366,mode='快捷',reset=False):
    if reset:b.call('Storage.clearDataForOrigin',{'origin':APP_URL,'storageTypes':'all'})
    b.call('Emulation.setDeviceMetricsOverride',{'width':size,'height':768,'deviceScaleFactor':1,'mobile':False})
    b.call('Page.navigate',{'url':APP_URL+'/scripts/config-tools/workflow-acceptance.html?edit=1&strict=1&exchange=1&layout='+layout+'&nonce='+str(time.time_ns())})
    wait("window.workflowAcceptance?.measurement!=null && document.documentElement.dataset.panelLayout==="+json.dumps(layout),25)
    if not e('[...document.querySelectorAll("button")].some(n=>n.textContent.includes("开始测绘")&&n.getBoundingClientRect().height)'):click('测绘')
    click('开始测绘('+mode+')')
    if not e('[...document.querySelectorAll("[data-map-import]")].some(n=>n.getBoundingClientRect().height)'):click('测绘')
    if size>=640 and layout=='floating':
        button='[...document.querySelectorAll("[data-map-import=quick]")].find(n=>n.getBoundingClientRect().height)'
        wait('!!'+button)
        at=e('(()=>{const n='+button+';n.scrollIntoView({block:"center"});const r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
        for kind in ('mousePressed','mouseReleased'):b.call('Input.dispatchMouseEvent',{'type':kind,'button':'left','clickCount':1,**at})
    else:click('导入数据')
    wait('!!document.querySelector(".cm-import fieldset")')
    assert e('!document.querySelector(".cm-import").closest("[data-test-sidebar]")')
    assert e('!!document.querySelector(".cm-import-mobile")')==(size<640)
    if size>=640 and layout!='floating' and mode=='完整':wait('!!document.querySelector("[data-test-sidebar] [data-panel-id]")')

def has(s):return windowText+'?.includes('+json.dumps(s)+')'
def see(s,seconds=8):
    wait('('+has(s)+'||!!document.querySelector(".cm-import [role=alert]"))',seconds)
    assert e(has(s)), (s,e(windowText))
def send(data,name='form.json',drop=False):
    see('选择文件')
    e("""(()=>{const dt=new DataTransfer();dt.items.add(new File([%s],%s,{type:'application/json'}));
    const zone=document.querySelector('[data-import-window]');
    if(%s)zone.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));
    else{const i=zone.querySelector('input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))}})()"""%(
         json.dumps(json.dumps(data,ensure_ascii=False) if not isinstance(data,str) else data),json.dumps(name),json.dumps(drop)))
def ready():
    see('确认应用')
    click('确认应用')
    wait('!document.querySelector(".cm-import fieldset")?.disabled')
def script():
    b.call('Network.enable')
    b.call('Network.setBlockedURLs',{'urls':['https://*']})
    b.call('Page.addScriptToEvaluateOnNewDocument',{'source':"""
    if(location.origin===ORIGIN){
      localStorage.setItem('cairn-appearance-preferences',JSON.stringify({layout:new URL(location.href).searchParams.get('layout')}));
      localStorage.setItem('cairnmap:project-asset-source:v1:openriamap-ria',JSON.stringify({source:'web'}));
      window.confirm=()=>true;window.errors=[];window.alert=x=>window.errors.push(x);
      window.writes=[];const native=window.fetch.bind(window);
      window.fetch=async (resource, init)=>{
        const url=new URL(resource?.url??resource,location.href);
        if((init?.method??resource?.method??'GET')!=='GET'||url.pathname.startsWith('/api/')){
          window.writes.push(url.pathname);throw Error('Blocked business request');
        }
        if(url.pathname==='/configuration/current.json')return Response.json(ACTIVE);
        if(url.pathname==='/configuration/releases/'+REF+'/package.zip')return new Response(Uint8Array.from(atob(PKG),c=>c.charCodeAt(0)),{headers:{'Content-Type':'application/zip'}});
        return native(resource,init);
      };
      const create=URL.createObjectURL.bind(URL);
      window.received=[];URL.createObjectURL=blob=>{
        if(blob.type==='application/json')blob.text().then(t=>received.push(JSON.parse(t)));
        return create(blob);
      };
      const dispatch=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(!this.download)return dispatch.call(this)};
    }""".replace('ORIGIN',json.dumps(APP_URL)).replace('ACTIVE',json.dumps(identity)).replace('REF',json.dumps(sha)).replace('PKG',json.dumps(base64.b64encode((directory/'package.zip').read_bytes()).decode('ascii')))})
def check(note):
    assert not b.errors and not e('writes.length||errors.length'),(b.errors[:2],e('[writes,errors]'))
    checks.append(note)
    print(note,flush=True)

def run():
    start(reset=True)
    send(candidate)
    see('普通候选')
    assert not e('!!document.querySelector("[data-workspace-task]")')
    b.screenshot('exchange-preview.png')
    click('接收预览')
    ready()
    see('继续填写')
    assert e(read+'.length===0')
    check('I04 candidate staged without launching or auto submission')
    click('继续填写')
    time.sleep(.6)
    b.screenshot('exchange-run.png')
    assert e('!document.querySelector(".cm-import")')
    assert e('!!document.querySelector("[data-map-import]:disabled")')
    click('保存进度并返回导入')
    see('继续填写',15)
    check('I01 disabled entry during continuation and native checkpoint')
    click('分派与回填 · 待办 0')
    click('保存分派')
    see('导出分派')
    click('导出分派 · isg_ngf_lis-output-1')
    wait('received.length===1')
    order=e('received[0]')
    assert order['format']=='local.order/1' and order['task']['taskId']!=candidate['task']['taskId']
    (OUT/'order.json').write_text(json.dumps(order,ensure_ascii=False),encoding='utf-8')
    check('I06 local host and reusable dispatch')
    session=order['session']
    o=order['order']
    part=dict(format='workflow.part/1',contextRef=sha,sessionId=session['sessionId'],baseRevision=session['revision'],partId=o['partId'],role=o['role'],resultId=str(uuid.uuid4()),axes=o['axes'],source='world',points=[[12,64,-55]],fields={},attachments=[])
    send(part,'marker.json',True)
    see('回填原分项')
    click('取消预览')
    send(part,'marker.json')
    click('回填原分项')
    see('核对合并结果')
    b.screenshot('exchange-part.png')
    click('核对合并结果')
    ready()
    see('撤销最近回填') if e(has('撤销最近回填')) else click('分派与回填 · 待办 0')
    see('撤销最近回填')
    send(part,'marker.json')
    see('不会重复写入')
    click('取消预览')
    check('I06 cancel, apply, exact result replay')
    # Lose only the accepted body in the local host journal. The evidence digest and original file stay intact.
    e("""new Promise((resolve,reject)=>{const request=indexedDB.open('cairnmap-local-imports');
      request.onsuccess=()=>{const db=request.result,tx=db.transaction('imports','readwrite'),store=tx.objectStore('imports');
      const head=store.openCursor();head.onsuccess=()=>{const old=head.result.value;old.current.draft.host.stored.originals={};head.result.update(old)};
      tx.oncomplete=()=>{db.close();resolve(true)};tx.onabort=()=>reject(tx.error)}})""")
    start('compact',390)
    see('恢复上次工作稿')
    see('缺分项原文')
    def repair_file(text):
        e("""(()=>{const dt=new DataTransfer();dt.items.add(new File([%s],'part.json',{type:'application/json'}));
        const i=document.querySelector('.cm-import input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()"""%json.dumps(text))
    repair_file(json.dumps(part,ensure_ascii=False)+' ')
    see('与原任务保存的摘要不符')
    repair_file(json.dumps(part,ensure_ascii=False))
    wait('!document.querySelector(".cm-import [role=alert]")')
    see('已补回原件')
    check('I05 missing accepted raw material: cannot substitute equivalent JSON, exact original recovered on mobile')
    click('恢复上次工作稿')
    see('继续填写')
    click('分派与回填 · 待办 0')
    see('撤销最近回填')
    b.screenshot('exchange-return-mobile.png')
    click('撤销最近回填')
    see('重新分派待办')
    check('I01/I06 mobile resume and receipt retention')
    click('单独结束主持任务')
    see('已结束本机任务')
    row={'ID':'ZBUDNOMNOM_ALPHA','Class':'BUD','Kind':'NOM','SKind':'NOM','Name':'Court','World':'zth','Type':'Polygon','CreateBy':'Survey','CreateTime':'20261228','ModifityBy':'Survey','ModifityTime':'20261228','CoordG':[[[[0,0,0],[10,0,0],[10,0,10],[0,0,10]]],[[[15,0,0],[35,0,0],[35,0,20],[15,0,20]],[[16,0,1],[18,0,1],[18,0,3],[16,0,3]]]]}
    second={**row,'ID':'ZBUDNOMNOM_BETA','Name':'Beta'}
    third={**row,'ID':'ZBUDNOMNOM_GAMMA','Name':'Gamma'}
    start('floating',1366,'完整',True)
    send([row],'A.json')
    click('接收预览')
    ready()
    seen=lambda: e(read+'.map(r=>r.ID)')
    see('选择文件')
    assert seen()==[row['ID']]
    # A second independent feature can have the same label and ID without a common original.
    same_label=json.loads(json.dumps(row))
    same_label['CoordG'][0][0][0][0]=2
    send([same_label,second],'collision.json')
    click('合并到 A')
    see('身份待核')
    see('待确认 1 项')
    wait('document.querySelector(".cm-import footer .cm-apply").disabled')
    assert e('document.querySelectorAll(".cm-decision button")[1].disabled')
    click('仅未决')
    assert e('document.querySelectorAll(".cm-review-items button").length')==1
    click('排除 B，保留 A')
    see('核对合并结果')
    click('撤回选择')
    see('待确认 1 项')
    b.screenshot('exchange-identity.png')
    click('排除 B，保留 A')
    click('核对合并结果')
    see('排除 B，保留 A')
    ready()
    see('选择文件')
    assert e(read)==[row,second]
    click('撤销上次接收')
    see('已撤销')
    assert e(read)==[row]
    check('I08 independent same-ID edits require explicit exclusion without losing unrelated additions')
    send([second],'B.json',True)
    see('合并到 A')
    b.screenshot('exchange-second.png')
    assert seen()==[row['ID']]
    click('取消')
    assert seen()==[row['ID']]
    send([second],'B.json')
    click('替换')
    ready()
    see('选择文件')
    assert seen()==[second['ID']]
    click('撤销上次接收')
    see('选择文件')
    assert e(read)==[row]
    send([second],'B.json')
    click('合并到 A')
    see('核对合并结果')
    b.screenshot('exchange-merge.png')
    click('核对合并结果')
    ready()
    see('选择文件')
    assert seen()==[row['ID'],second['ID']]
    check('I02 A/B cancel, replace, undo, merge into first, multipart preservation')
    send([third],'C.json')
    click('合并到 A')
    click('核对合并结果')
    e("""(()=>{const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){
       if(this.name==='imports'){IDBObjectStore.prototype.put=put;throw new DOMException('空间不足','QuotaExceededError')}
       return put.apply(this,args)}})()""")
    ready()
    see('空间不足')
    assert seen()==[row['ID'],second['ID']]
    ready()
    see('选择文件')
    assert len(seen())==3
    send([third],'C.json')
    see('未重复写入')
    click('取消预览')
    start('compact',1366,'完整')
    click('恢复上次工作稿')
    see('撤销上次接收')
    assert len(seen())==3
    click('撤销上次接收')
    see('选择文件')
    assert seen()==[row['ID'],second['ID']]
    check('I02 storage failure, retry, reload and undo')
    send([third],'C.json')
    click('合并到 A')
    click('核对合并结果')
    # A second connection changes the stored head after preflight, before commit.
    e("""new Promise((resolve,reject)=>{const request=indexedDB.open('cairnmap-local-imports');
      request.onsuccess=()=>{const db=request.result,tx=db.transaction('imports','readwrite'),store=tx.objectStore('imports');
      const head=store.openCursor();head.onsuccess=()=>{head.result.update({...head.result.value,generation:'newer-writer'})};
      tx.oncomplete=()=>{db.close();resolve(true)};tx.onabort=()=>reject(tx.error)}})""")
    ready()
    see('另一标签页')
    assert seen()==[row['ID'],second['ID']]
    check('I02 stale preview after concurrent change safely rejected')

    start('cards',1366,'完整',True)
    send(candidate)
    click('接收预览')
    ready()
    click('协作副本')
    click('保存分发副本')
    see('下载副本 1')
    click('下载副本 1')
    wait('received.length===1')
    draft=e('received[0]')
    assert draft['format']=='local.candidate/1'
    draft['input']['inputs']['A']='南门'
    send(draft,'suggestion.json')
    see('合并到 A')
    click('合并到 A')
    see('待确认 1 项')
    click('采用 B')
    click('核对合并结果')
    ready()
    see('已接收')
    click('导出修改建议')
    wait('received.length===2')
    assert e('received[1].input.inputs.A')=='南门'
    check('I04/I08 saved copy, explicit decision, proposal export without host transfer')
    start('floating',1366,'完整',True)
    base={**row,'OID':'Z1111','Private':'keep'}
    e("workflowAcceptance.setRecords("+json.dumps([base])+")")
    def zipped(side,change_class=False):
        see('选择文件')
        assert e("""(async()=>{
          const {buildRelayPackageZip}=await import('/src/components/Mapping/core/relayPackageSerializer.ts');
          const {createEmptyRelayPackageDraft}=await import('/src/components/Mapping/core/relayPackageDraft.ts');
          const base=%s;
          let row=structuredClone(base);
          const a=%s;
          const changeClass=%s;
          row.Name=a?'白桦礼堂':'白桦展厅';row.ModifityTime='20261231';
          if(a)row.Private='only-A';else row.ModifityBy='only-B';
          row.CoordG[1][0][1][0]=a?29:41;
          const canvas=document.createElement('canvas');canvas.width=160;canvas.height=80;
          const ctx=canvas.getContext('2d');ctx.fillStyle=a?'#1d8877':'#7452ad';ctx.fillRect(0,0,160,80);
          ctx.fillStyle='white';ctx.font='21px sans-serif';ctx.fillText(a?'A':'B',12,36);
          const file=new File([await new Promise(resolve=>canvas.toBlob(resolve))],'view.png',{type:'image/png'});
          const draft=createEmptyRelayPackageDraft();
          draft.picturesById[row.ID]=[{uid:'1',originalName:file.name,order:1,file}];
          let denied='';
          try{await buildRelayPackageZip({configuration:workflowAcceptance.config,operator:'Fixture',note:'庭院',currentWorldId:'zth',
            formalRecords:[base],draft,layers:[{mode:'polygon',visible:true,color:'#234',coords:[],id:1,
            originalIdentityRecord:base,jsonInfo:{subType:'BUD',featureInfo:row}}]})}catch(e){denied=e.message}
          if(!denied.includes('已关闭新增上传图片'))throw Error('r188 policy '+denied);
          if(changeClass){
            row=structuredClone(base);
            if(a)row.CoordG[1][0][1][0]=29;
            else {row.SKind='CUL';row.ID='ZBUDNOMCUL_ALPHA'}
          }
          // Model image-containing inputs produced elsewhere with the standard package writer.
          const config=workflowAcceptance.config;
          const {featureIdentityText,OID_PROTOCOL}=await import('/src/core/project/featureIdentity.ts');
          const {createRiaReviewPackageProfile}=await import('/src/components/Mapping/core/openriamapRiaReviewPackageProfile.ts');
          const {relayPackageFilename}=await import('/src/components/Mapping/core/relayPackageFilename.ts');
          const {buildReviewPackageArtifact,buildReviewPackageToolRefreshFiles}=await import('/src/components/Review/package/index.ts');
          const {resolveSourceClassification}=await import('/src/configStudio/sourceClassification.ts');
          const scope={worldId:'zth',classCode:'BUD',featureId:row.ID,kindPath:resolveSourceClassification(config,row).kindPath};
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(featureIdentityText(base)))),v=>v.toString(16).padStart(2,'0')).join('');
          const {blob:zip}=await buildReviewPackageArtifact(createRiaReviewPackageProfile(config),{
            packageName:relayPackageFilename('Fixture','zth'),operator:'Fixture',note:'庭院',identityProtocol:OID_PROTOCOL,
            originals:{[base.OID]:hash},features:[{...scope,record:row}],pictures:changeClass?[]:[{...scope,filename:'view.png',content:file,order:1}],
            externalPictures:[],deletes:[],extraFiles:buildReviewPackageToolRefreshFiles()
          },config);
          const dt=new DataTransfer();
          dt.items.add(new File([zip],a?'A.zip':'B.zip',{type:'application/zip'}));
          const i=document.querySelector('.cm-import input[type=file]'); i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));
          return true;
        })()"""%(json.dumps(base),json.dumps(side=='A'),json.dumps(change_class)))
        see('中继包')
    zipped('A')
    click('接收预览')
    ready()
    zipped('B')
    see('合并到 A')
    click('合并到 A')
    see('待确认 3 项')
    assert e('[...document.querySelectorAll(".cm-import-counts b")].map(n=>n.textContent)')==['2','1','3'],e(windowText)
    click('仅未决')
    click('手填')
    browserInput="""(()=>{const i=document.querySelector('.cm-import [aria-label="填写新值"]');
       Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,"白桦馆");
       i.dispatchEvent(new Event('input',{bubbles:true}))})()"""
    e(browserInput)
    click('下一项')
    see('俯视')
    b.screenshot('exchange-geometry.png')
    click('采用 B')
    click('下一项')
    wait('document.querySelectorAll(".cm-decision img").length===2')
    b.screenshot('exchange-photos.png')
    click('保留 A')
    click('核对合并结果')
    ready()
    see('选择文件')
    actual=e(read+'[0]')
    assert actual['Name']=='白桦馆' and actual['CoordG'][1][0][1][0]==41 and len(actual['CoordG'][1])==2
    assert actual['Private']=='only-A' and actual['ModifityBy']=='only-B'
    click('撤销上次接收')
    see('已撤销')
    assert e(read+'[0].Name')=='白桦礼堂'
    check('I08/I09 A+B two one-sided changes, shared value, three decisions, photos, holes, undo')

    start('floating',1366,'完整',True)
    e("workflowAcceptance.setRecords("+json.dumps([base])+")")
    zipped('A',True)
    click('接收预览')
    ready()
    zipped('B',True)
    click('合并到 A')
    see('待确认 1 项')
    see('空间轮廓')
    see('BUD / NOM / CUL')
    see('俯视')
    assert e('document.querySelector(".cm-import footer .cm-apply").disabled')
    assert e('document.querySelector(".cm-decision[data-selected=true]")===null')
    b.screenshot('exchange-class.png')
    click('采用 B')
    click('核对合并结果')
    see('整项差异')
    click('返回选择')
    click('撤回选择')
    see('待确认 1 项')
    click('保留 A')
    click('核对合并结果')
    ready()
    see('选择文件')
    assert e(read+'[0].SKind')=='NOM' and e(read+'[0].CoordG[1][0][1][0]')==29
    check('I09 reclassification versus contour: no default, inspect, withdraw and explicitly retain A')

    for layout in ('cards','floating','compact'):
        for size in (390,1366):
            for mode in ('快捷','完整'):
                start(layout,size,mode,True)
                see('选择文件')
                check(f'{layout} {size} {mode} outside sidebar')


try:
    script()
    run()
    check('finished')
    (OUT/'workspace-exchange.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
finally:
    if not checks or 'finished' not in checks:
        print(e("document.body.innerText.slice(0,480)"),str(b.errors)[:350],e(windowText),flush=True)
        b.screenshot('exchange-last.png')
    b.ws.close()
    tab.close()
