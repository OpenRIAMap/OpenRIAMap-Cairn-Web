import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,FileInput,GripVertical,RotateCcw,X} from 'lucide-react';
import {DraggablePanel} from '@/components/DraggablePanel/DraggablePanel';
import AppCard from '@/components/ui/AppCard';
import type {WorkflowContinuation} from '@/configStudio/V3WorkflowRunner';
import type {Input} from '#cairn/workflow';
import {missingMaterials,repair} from './recovery';
import {ensure,errorText,newId,verifySource,identify} from './evidence';
import {openFile,type Opened} from './read';
import {newDraft,evaluate,finishDraft,type Environment} from './candidate';
import {previewPart,acceptPart,dispatch,resumeHost,saveFields,sessionText,undoPart,type ReturnPlan,type Working} from './localSession';
import {branch,proposal,compareDrafts,mergeDrafts,type DraftComparison} from './derivation';
import {boardFingerprint,countBoard,pictureCount,validateBoard,compareBoards,resolveBoard,type Comparison,type Board} from './relay';
import {choice,picked,type Selections} from './changes';
import {scopeOf,loadJournal,saveJournal,forgetJournal,checkedJournal,nonempty,type Workspace,type Journal} from './journal';
import {ReviewChoices} from './ReviewChoices';
import {DraftControls,download} from './DraftControls';
import './exchange.css';

interface Props {
  open:boolean;
  dismiss:()=>void;
  show:()=>void;
  blocked:string;
  editing:string;
  version:unknown[];
  scope:string;
  environment:()=>Environment;
  read:()=>{board:Board;env:Environment};
  /** Build the whole detached Leaflet tree before any local write. */
  stage:(board:Board)=>()=>void;
  launch:(draft:Working,ops:WorkflowContinuation)=>void;
  continuing:()=>boolean;
}
type Basis={env:Environment;space:Workspace;version:unknown[];head?:Journal;hostId:string};
interface Pending {
  basis:Basis;
  opened:Opened;
  compare?:Comparison;
  proposal?:DraftComparison;
  part?:ReturnPlan;
  pendingDraft?:Working;
  only?:string;
}
type Action='replace'|'compare'|'confirm'|'summary';
const counts=(s:Workspace)=>[s.board.layers.length+' 个对象',pictureCount(s.board)+' 张照片',s.board.meta.deleteMarks.length+' 个删除标记',
  ...(s.draft?['工作流 1 · 待办 '+(s.draft.host?.stored.session.pending.length??0)]:[])].join(' · ');
const checkVersion=(a:unknown[],b:unknown[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const when=()=>new Date().toISOString();

export function Exchange(props:Props){
  const [head,update]=useState<Journal>(),[pending,setPending]=useState<Pending>();
  const [step,setStep]=useState<Action>(),[choices,select]=useState<Selections>({});
  const [draft,setDraft]=useState<Working>();
  const [message,tell]=useState(''),[error,report]=useState('');
  const [text,write]=useState('');
  const [recover,reopen]=useState(false),[ready,setReady]=useState(false);
  const [busy,wait]=useState(false),[narrow,resize]=useState(()=>innerWidth<640);
  const active=useRef(false),loaded=useRef(false),mounted=useRef(false),epoch=useRef(0);
  const latest=useRef(props);latest.current=props;
  const input=useRef<HTMLInputElement>(null),heading=useRef<HTMLHeadingElement>(null);
  const [hostId]=useState(newId);
  const reset=useCallback(()=>{setPending(undefined);setStep(undefined);select({});write('')},[]);
  const invalidateWindow=useCallback(()=>{++epoch.current},[]);
  const initialize=useCallback(async()=>{
    const rev=++epoch.current;
    setReady(false);report('');reset();
    try{
      const saved=await loadJournal(props.scope);
      if(!mounted.current||epoch.current!==rev)return;
      update(saved);reopen(!!saved);setDraft(undefined);
      loaded.current=true;setReady(true);
    }catch(e){if(mounted.current&&epoch.current===rev)report('本机副本不可用 · '+errorText(e))}
  },[props.scope,reset]);
  useEffect(()=>{
    mounted.current=true;
    const adapt=()=>resize(innerWidth<640);
    window.addEventListener('resize',adapt);
    return ()=>{mounted.current=false;invalidateWindow();window.removeEventListener('resize',adapt)};
  },[invalidateWindow]);
  useEffect(()=>{
    if(props.open){
      if(!loaded.current)void initialize();
      requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
    }else invalidateWindow();
  },[props.open,initialize,invalidateWindow]);
  async function work(job:()=>Promise<void>){
    if(active.current)return;
    active.current=true;wait(true);report('');tell('');
    try{await job()}catch(e){report(errorText(e))}
    finally{active.current=false;wait(false)}
  }
  function gate(writing=false,continuing=false){
    const current=latest.current;
    ensure(mounted.current&&current.scope===props.scope,'配置或世界已变化，请回原上下文。');
    ensure(continuing?current.continuing():current.open&&!current.blocked,current.blocked||'导入环境已变化。');
    if(writing&&!continuing)ensure(!current.editing,current.editing);
    return current;
  }
  function snapshot(continuing=false):Basis{
    const current=gate(false,continuing),{env,board}=current.read();
    ensure(scopeOf(env)===current.scope,'配置修订发生变化。');
    return {env,space:{board,draft},head,hostId:head?.hostId??hostId,version:current.version};
  }
  function valid(basis:Basis,writing=false,continuing=false){
    const live=gate(writing,continuing);
    ensure(checkVersion(basis.version,live.version),'原稿、数据或编辑状态发生变化，请重新预览。');
  }
  async function commit(basis:Basis,next:Workspace,action:string,undo=false,review?:Pending,continuing=false,paint=true,restore=false){
    const check=()=>valid(basis,true,continuing);
    check();
    if(review)await verifySource(review.opened.source);
    await checkedJournal(basis.env,basis.head?.generation);
    if(next.draft?.host)await resumeHost(basis.env,next.draft,basis.hostId,sessionText(next.draft.host.stored.session));
    if(paint)await validateBoard(basis.env,next.board);
    ensure(await boardFingerprint(basis.space.board)===await boardFingerprint(latest.current.read().board),'A 已变化，请重新选择文件。');
    const apply=paint?latest.current.stage(next.board):()=>{};
    const updated=await saveJournal({
      env:basis.env,head:basis.head,hostId:basis.hostId,before:basis.space,next,undo,
      source:review?.opened.source,restore,decision:{action,at:when(),from:review?.opened.source.sha256,selections:review?choices:undefined},check,apply
    });
    update(updated);reopen(false);setDraft(updated.current.draft);reset();tell(action+' · 已保存本机副本');
  }

  const read=(file:File)=>work(async()=>{
    ensure(!recover&&ready,'请先处理上次本机副本。');
    const basis=snapshot(),rev=epoch.current;
    const opened=await openFile(basis.env,file);
    const {env,space,hostId}=basis,doc=opened.payload;
    const next:Pending={basis,opened};
    if(head?.log[head.log.length-1]?.from===opened.source.sha256&&head.mark===await boardFingerprint(space.board)&&doc.kind!=='采集回传'&&doc.kind!=='主持会话')
      next.only='本机已有相同原件，未重复写入。可在下方查看接收记录。';
    else if('board' in doc){
      if(countBoard(space.board))next.compare=await compareBoards(env,space.board,doc.board);
      else await validateBoard(env,doc.board);
    }else if(doc.kind==='普通候选'){
      next.pendingDraft=newDraft(env,doc.candidate,opened.source);
      if(space.draft){
        next.proposal=await compareDrafts(env,space.draft,doc.candidate);
        if(next.proposal){
          opened.notes.push('已核对由 A 发出的本机底稿。请确认此文件来自受托协作者。');
          if(!next.proposal.changes.length)next.only='与当前工作稿相同。';
        }else opened.notes.push('独立候选缺少共同底稿。协作请先保存分发副本或导出采集分派。');
      }
    }else if(doc.kind==='采集回传'){
      if(!space.draft?.host)next.only='请回到发出分派的原任务，取回分派与本机主持记录。';
      else try{
        next.part=await previewPart(env,space.draft,hostId,doc.raw);
        if(next.part.replay)next.only='已接收同一结果。保留原回执，不会重复写入。';
      }catch(e){next.only=errorText(e)}
    }else if(doc.kind==='主持会话'){
      if(!space.draft?.host)next.only='仅可查看。请取回原端保存的主持记录、原始输入、分派和已接收原文。复制会话不能取得主持权。';
      else try{
        next.pendingDraft=await resumeHost(env,space.draft,hostId,doc.raw);
        next.only='原主持和会话原文一致，关闭预览后可继续填写。';
      }catch(e){next.only=errorText(e)}
    }else if(doc.kind==='分派单'){
      const o=doc.sheet.order;
      next.only='请在接收端采集 '+o.key+' · '+o.role+'，交回 workflow.part/1。分派单不转移主持权。';
    }else next.only=doc.description;
    valid(basis);
    ensure(rev===epoch.current,'窗口已关闭。');
    setStep(undefined);select({});setPending(next);
  });

  const prepare=async(p:Pending,mode:Action):Promise<Workspace>=>{
    const {basis,opened,part,compare}=p;
    const {space,env,hostId}=basis;
    const doc=opened.payload;
    valid(basis);
    ensure(!p.only,'只读材料。');
    if(doc.kind==='采集回传'&&part&&space.draft){
      return {...space,draft:await acceptPart(env,space.draft,hostId,doc.raw,part,choices)};
    }
    if(mode==='compare'&&p.proposal&&doc.kind==='普通候选'&&space.draft){
      const draft=await mergeDrafts(env,space.draft,doc.candidate,opened.source,p.proposal,choices);
      return {...space,draft};
    }
    if(mode==='compare'&&'board' in doc){
      const board=compare?await resolveBoard(env,space.board,doc.board,compare,choices):doc.board;
      if(space.draft)evaluate({...env,records:[...env.originals,...board.layers.map(l=>l.record)]},space.draft.task,space.draft.input);
      return {...space,board};
    }
    ensure(!space.draft?.host,'原任务仍由本机主持，请先单独处理。');
    if('board' in doc)return {board:doc.board};
    ensure(p.pendingDraft,'当前文件没有可接收的内容。');
    if(countBoard(space.board)){
      ensure(mode==='replace','候选不可与要素整包直接拼接。');
    }
    return {board:{layers:[],meta:{...space.board.meta,picturesById:{},deleteMarks:[],oidOriginals:{},
      meta:{...space.board.meta.meta,operator:'',note:'',packageVersion:undefined,draftStatus:'new_draft'}}},draft:p.pendingDraft};
  };
  const [outcome,preview]=useState<{mode:Action;description:string}>();
  const summarize=(p:Pending,mode:Action)=>work(async()=>{
    const next=await prepare(p,mode);
    await validateBoard(p.basis.env,next.board);
    valid(p.basis);
    const after=next.draft?evaluate(p.basis.env,next.draft.task,next.draft.input):undefined;
    const changed=p.compare&&mode==='compare'?' · 重检 '+p.compare.recheck.join('、'):'';
    preview({mode,description:counts(next)+changed+(after?' · 仍需填写 '+after.pending.length+' 项 · '+after.active.length+' 个有效步骤':'')});
    setStep('summary');
  });
  const apply=(p:Pending,mode:Action)=>work(async()=>{
    const next=await prepare(p,mode);
    const isPart=!!p.part;
    const action=isPart?'回填原分项':mode==='replace'?'替换受体':mode==='compare'?'合并到 A':p.pendingDraft?'接收候选':'接收工作稿';
    await commit(p.basis,next,action,!isPart,p,false,!isPart&&!(p.proposal&&mode==='compare'));
  });
  const resume=()=>work(async()=>{
    const basis=snapshot();
    valid(basis,true);
    ensure(draft,'未选择工作流。');
    const journal=await checkedJournal(basis.env,basis.head?.generation);
    ensure(journal?.current.draft?.task.taskId===draft.task.taskId,'请取回原记录。');
    if(draft.host)await resumeHost(basis.env,draft,basis.hostId,sessionText(draft.host.stored.session));
    evaluate(basis.env,draft.task,draft.input);
    valid(basis,true);
    const original=await boardFingerprint(basis.space.board);
    valid(basis,true);
    const persist=async(input:Input,finish:boolean)=>{
      // The native runner remains the only UI that can write while this window is closed.
      const state=snapshot(true);
      ensure(await boardFingerprint(state.space.board)===original,'图层已改动，请先返回核对。');
      const next=await saveFields(state.env,draft,basis.hostId,input);
      if(finish){
        ensure(!next.host?.stored.session.pending.length,'分派未全部回填。');
        const rows=finishDraft(state.env,next.task,next.input);
        const board={...state.space.board,layers:[...state.space.board.layers,...rows.map(record=>({record}))]};
        await commit(state,{board},'已完成工作流并生成本机图层',false,undefined,true);
      }else{
        await commit(state,{...state.space,draft:next},'保存续填进度',false,undefined,true,false);
        latest.current.show();
      }
    };
    latest.current.launch(draft,{initial:draft.input,evaluationTime:draft.task.evaluationTime,
      pending:draft.host?.stored.session.pending.length??0,checkpoint:input=>persist(input,false),finish:input=>persist(input,true)});
  });
  const fillMissing=(id:number,file:File)=>work(async()=>{
    const basis=snapshot();
    valid(basis,true);
    const saved=await checkedJournal(basis.env,basis.head?.generation);
    const d=saved?.current.draft;
    ensure(saved&&recover&&d,'请在恢复原工作稿前补件。');
    const gap=missingMaterials(d)[id],source=await identify(file);
    const repaired=await repair(d,basis.hostId,gap,source);
    if(!missingMaterials(repaired).length)
      await resumeHost(basis.env,repaired,basis.hostId,sessionText(repaired.host!.stored.session));
    valid(basis,true);
    if(!window.confirm('仅为 '+gap.ref+' 补回原件 '+source.name+'，不确认新分项或启动工作流。继续吗？'))return;
    const updated=await saveJournal({env:basis.env,head:saved,hostId:basis.hostId,before:saved.current,
      next:{...saved.current,draft:repaired},undo:false,restore:true,source,
      decision:{action:'补回原件 '+gap.ref,at:when(),from:source.sha256},check:()=>valid(basis,true),apply:()=>{}});
    update(updated);tell('已补回原件。核对后可恢复本机稿。');
  });
  const restore=(undo:boolean)=>work(async()=>{
    const basis=snapshot();
    const saved=await checkedJournal(basis.env,basis.head?.generation);
    const target=undo?saved?.undo:saved?.current;
    ensure(target&&saved,'未找到本机稿。');
    if(undo){
      ensure(saved.mark===await boardFingerprint(basis.space.board),'工作区已有后续改动，请先保留后续内容。');
      ensure(!target.draft?.host||target.draft.host.stored.session.revision===draft?.host?.stored.session.revision,'不能撤销主持权或回执。');
    }else ensure(!countBoard(basis.space.board),'当前图层非空，请先另存工作稿，并在空白测绘中恢复。');
    await commit(basis,target,undo?'已撤销上次接收':'主动恢复本机稿',false,undefined,false,true,!undo);
  });
  const changeDraft=(action:string,op:(b:Basis,local:Working)=>Promise<Working|undefined>)=>work(async()=>{
    const basis=snapshot();
    ensure(draft&&!recover&&ready,'请先恢复原任务。');
    const next=await op(basis,draft);
    await commit(basis,{...basis.space,draft:next},action,false,undefined,false,false);
  });

  if(!props.open)return null;
  const p=pending,doc=p?.opened.payload,hasA=!!p&&nonempty(p.basis.space);
  const changes=p?.part?.changes??p?.proposal?.changes??p?.compare?.changes??[];
  const remaining=changes.filter(c=>!choice(c,choices)).length;
  const editing=props.blocked||props.editing;
  const merging=step==='compare',inactive=busy||!!props.blocked;
  const close=()=>{if(!busy){reset();report('');tell('');props.dismiss()}};
  const back=()=>{report('');tell('');if(step==='summary')setStep(outcome?.mode==='compare'?'compare':undefined);
    else if(step){setStep(undefined);select({})}else reset()};
  const press=(mode:Action)=>{
    if(mode==='compare'&&changes.length){setStep('compare');return}
    void summarize(p!,mode);
  };
  const resetPending=()=>{reset();report('');tell('')};
  const selectFile=(files:FileList|null)=>{
    if(!files||!files.length)return;
    if(files.length!==1){report('一次只选一份文件。');return}
    if(p){report('请先处理当前预览。');return}
    void read(files[0]);
  };
  const task=doc?.kind==='普通候选'?doc.candidate.task:doc?.kind==='主持会话'?doc.session:doc?.kind==='分派单'?doc.sheet.task:undefined;
  const gaps=missingMaterials(recover?head?.current.draft:undefined);
  const label=merging?'合并预览':step==='summary'?'确认本机改动':'导入数据';
  const content=<AppCard className={'cm-import '+(merging?'cm-import-wide':'')} data-import-window data-draggable-proxy-close="true" role="dialog"
    aria-label={label} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){if(p)back();else close()}}}
    onDragOver={e=>{e.stopPropagation();e.preventDefault()}} onDrop={e=>{e.preventDefault();e.stopPropagation();selectFile(e.dataTransfer.files)}}>
    <header className="cm-panel-title-bar">
      <h3 tabIndex={-1} ref={heading} data-draggable-title><GripVertical size={15}/>{label}<small>仅本机</small></h3>
      <button type="button" onClick={close} data-draggable-close disabled={busy} className="sm:hidden" aria-label="关闭导入"><X size={17}/></button>
    </header>
    <div className="cm-import-scroll">
    {editing&&<p className="cm-import-warning">{editing}</p>}
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {busy&&<p role="status">正在核对原件…</p>}
    <fieldset disabled={inactive}>
    {recover&&head?<div className="cm-import-block">
      <b>找到本机保存的工作稿</b>
      <p>{counts(head.current)}</p>
      <p>地图不会自动加载原稿。恢复前请确认当前工作区为空。</p>
      {gaps.map((gap,i)=><label key={gap.ref+gap.sha256} className="cm-import-block block">
        <b>{gap.kind==='receipt'?'缺分项原文':'缺附件'} · {gap.ref}</b>
        <p>{gap.kind==='attachment'?gap.descriptor.mediaType+' · '+gap.descriptor.byteLength+' B':gap.resultId}</p>
        <small>SHA-256　{gap.sha256}</small>
        <input type="file" aria-label={'补回原件 '+gap.ref} onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';if(file)void fillMissing(i,file);
        }}/>
      </label>)}
      <button type="button" className="cm-apply" disabled={!!gaps.length} onClick={()=>void restore(false)}>恢复上次工作稿</button>
    </div>:null}
    {!ready&&!busy&&<button type="button" onClick={()=>void initialize()}>重新读取存储</button>}
    {!recover&&ready&&!p&&<>
      {draft&&<DraftControls key={head?.generation} env={props.environment()} draft={draft} hostId={head?.hostId??hostId}
        issue={()=>void changeDraft('保存协作副本',(b,d)=>branch(b.env,d))}
        returnDraft={()=>void work(async()=>{
          const b=snapshot();
          await checkedJournal(b.env,b.head?.generation);
          const doc=await proposal(b.env,draft);
          valid(b);
          download('proposal-'+doc.task.taskId+'.json',JSON.stringify(doc,null,2));
        })}
        continueDraft={()=>void resume()} send={requests=>changeDraft(draft.host?'已重新分派':'已保存分派',(b,d)=>dispatch(b.env,d,b.hostId,requests,!!d.host))}
        undo={()=>changeDraft('撤销回填，保留回执',(b,d)=>undoPart(b.env,d,b.hostId))}
        close={()=>{if(window.confirm('结束本机任务后不再接收其回传，原件与回执日志保留。确认结束？'))void changeDraft('已结束本机任务',async()=>undefined)}}/>}
      <div className="cm-import-drop">
        <FileInput size={25}/><b>拖入一份文件或选择文件</b>
        <small>要素、标准包、候选、会话、分派单与采集回传</small>
        <button className="cm-apply" type="button" onClick={()=>input.current?.click()}>选择文件</button>
        <input hidden ref={input} type="file" accept=".zip,.json,.txt,application/zip,application/json,text/plain" onChange={e=>{selectFile(e.target.files);e.target.value=''}}/>
      </div>
      <details><summary>粘贴 JSON 或多条要素</summary>
        <textarea placeholder="批量 JSON、文本或候选" value={text} rows={5} aria-label="导入文本" onChange={e=>write(e.target.value)}/>
        <button type="button" disabled={!text.trim()} onClick={()=>void read(new File([text],'粘贴内容.json'))}>预览文本</button>
      </details>
      <small>先预览再接收。本机保存原文件、照片和取舍记录，共用设备使用后可在下方清除。</small>
    </>}

    {p&&doc&&!merging&&<section className="cm-import-block">
      <div className="cm-import-line"><b>{hasA?'B · ':''}{doc.kind}</b><small>{p.opened.source.name}</small></div>
      <p>{task?.worldId??p.basis.env.worldId} · {task?.flowRef??'当前环境'} · r{p.basis.env.config.revision}/c{p.basis.env.config.contractRevision}</p>
      {'board' in doc&&<>
        <p>{counts({board:doc.board})}</p>
        <p>{doc.board.meta.meta.operator}　{doc.board.meta.meta.note}</p>
        <details><summary>对象和删除意图</summary>
          {doc.board.layers.map(({record:r},i)=><div key={i}>{String(r.ID)} · {String(r.Name??'')}</div>)}
          {doc.board.meta.deleteMarks.map(d=><div key={d.ID}>删除 {d.ID}</div>)}
        </details>
      </>}
      {doc.kind==='主持会话'&&<p>{doc.session.hostId} · 版本 {doc.session.revision} · 待办 {doc.session.pending.length}</p>}
      {doc.kind==='采集回传'&&<p>{doc.part.role} · 派单版本 {doc.part.baseRevision} · {doc.part.points.length} 点</p>}
      {doc.kind==='分派单'&&<p>{doc.sheet.order.dimensionId} · {doc.sheet.order.unit} · {doc.sheet.order.axes.join('/')} · 版本 {doc.sheet.session.revision}</p>}
      <details><summary>原件 · {p.opened.source.size} B</summary><small>SHA-256　{p.opened.source.sha256}</small>
        {task&&<p>{task.contextRef}</p>}</details>
      {p.opened.notes.map((note,k)=><p key={k}>{note}</p>)}
      {p.only&&<p className="cm-import-warning">{p.only}</p>}
    </section>}
    {p&&!p.only&&step==='summary'&&outcome&&<section className="cm-import-block" data-import-summary>
      <b>{outcome.mode==='replace'?'先备份 A，再替换为 B':p.part?'确认回填分派范围':outcome.mode==='compare'?'A 将保留为受体':'确认接收'}</b>
      <p>当前　{counts(p.basis.space)}</p>
      <p>应用后　{outcome.description}</p>
      {outcome.mode==='compare'&&p.opened.notes.filter(n=>n.startsWith('旧版删除意图')).map(n=><p key={n}>{n}</p>)}
      {outcome.mode==='compare'&&changes.map(c=><details key={c.id}><summary>
        {c.group} · {c.field} · {c.excludeOnly?'排除 B，保留 A':choice(c,choices)?.side}
        {c.impact&&<small> · 整项差异 · {c.impact}</small>}</summary>
        <pre>{JSON.stringify(picked(c,choices),null,2)}</pre></details>)}
    </section>}
    {p&&!p.only&&!step&&hasA&&!p.part&&<section data-second-package className="cm-import-block">
      <b>A · 当前工作稿</b><p>{counts(p.basis.space)}</p>
      <p>替换前会保存 A 的恢复副本。合并按对象核对，不自动改号。</p>
      {draft?.host&&<p>当前仍有主持任务，需保留或单独结束。</p>}
      {p.compare&&<small>新增 {p.compare.additions} · 修改 {p.compare.updates} · 删除 {p.compare.deletes} · 相同 {p.compare.unchanged} · 待核 {p.compare.held}</small>}
      <div className="cm-import-line">
        <button type="button" disabled={!!draft?.host} onClick={()=>press('replace')}>替换</button>
        {(p.proposal||doc&&'board' in doc)&&<button type="button" disabled={!!p.compare&&!p.compare.changes.length} onClick={()=>press('compare')}>合并到 A</button>}
        <button type="button" onClick={resetPending}>取消</button>
      </div>
    </section>}
    {merging&&<ReviewChoices shared={p?.proposal?.same} comparison={p?.compare} changes={changes} selections={choices} set={s=>{select(s);report('')}}/>}
    {head&&!p&&<details data-local-history><summary>本机原件与记录 · {head.log.length}</summary>
      {head.log.slice().reverse().map((l,k)=><details key={k}><summary>{l.action} · {new Date(l.at).toLocaleString()}</summary>
        <pre>{JSON.stringify(l,null,2)}</pre></details>)}
      {head.sources.map(s=><button key={s.sha256} type="button" onClick={()=>download(s.name,s.bytes)}>{s.name} · {s.sha256.slice(0,9)}</button>)}
      {!head.current.draft?.host&&<button type="button" onClick={()=>void work(async()=>{
        if(!window.confirm('清除本机导入副本、撤销点和历史原件？不改当前图层或正式数据。'))return;
        await forgetJournal(head,()=>{gate()});update(undefined);reopen(false);setDraft(undefined);tell('已清除本机副本。');
      })}>清除本机副本</button>}
    </details>}
    </fieldset>
    </div>
    <footer>
      {p?<button type="button" disabled={busy} onClick={back}><ArrowLeft size={15}/>{step?'返回选择':'取消预览'}</button>:
        <button type="button" disabled={busy} onClick={close}>关闭</button>}
      {p&&!p.only&&!step&&(!hasA||p.part)&&<button className="cm-apply" type="button" disabled={inactive}
        onClick={()=>press(p.part?'compare':'confirm')}>{p.part?'回填原分项':'接收预览'}</button>}
      {p&&merging&&<button type="button" className="cm-apply" disabled={inactive||!!remaining}
        onClick={()=>void summarize(p,'compare')}>{remaining?'待确认 '+remaining+' 项':'核对合并结果'}</button>}
      {p&&step==='summary'&&outcome&&<button type="button" className="cm-apply" disabled={inactive||!!editing||outcome.mode==='compare'&&!!remaining}
        onClick={()=>void apply(p,outcome.mode)}>确认应用</button>}
      {!p&&!recover&&head?.undo&&<button type="button" disabled={inactive} onClick={()=>void restore(true)}><RotateCcw size={15}/>撤销上次接收</button>}
      {!!error&&<button type="button" disabled={busy} onClick={()=>void initialize()}>重新读取</button>}
    </footer>
  </AppCard>;
  return narrow?<div className="cm-import-mobile">{content}</div>:
    <DraggablePanel id="measuring-import" constrainExpandedToViewport defaultPosition={{x:Math.max(16,(innerWidth-790)/2),y:104}}
      minimizedTitleNode="导入数据">{content}</DraggablePanel>;
}
