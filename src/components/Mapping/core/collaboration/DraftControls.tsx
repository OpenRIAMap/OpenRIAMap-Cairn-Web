import {useState} from 'react';
import {Download,Play} from 'lucide-react';
import {evaluate,type Environment} from './candidate';
import {exportOrder,sessionText,type Working,type Sheet} from './localSession';
import {errorText} from './evidence';

export function download(name:string,data:string|Blob){
  const blob=typeof data==='string'?new Blob([data],{type:'application/json'}):data;
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name.replace(/[:\\/?*"<>\x00-\x1F|]/g,'-');a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function DraftControls({env,draft,hostId,send,continueDraft,undo,close,issue,returnDraft}:{env:Environment;draft:Working;hostId:string;
  issue:()=>void;returnDraft:()=>void;send:(orders:{key:string;fields:string[]}[])=>void;continueDraft:()=>void;undo:()=>void;close:()=>void}){
  const [allowed,allow]=useState<string[]>([]);
  const [keys,pick]=useState<string[]>([]);
  const {task,input,host}=draft;
  const session=host?.stored.session;
  let info;
  try{info=evaluate(env,task,input)}
  catch(error){return <p role="alert">{errorText(error)}</p>}
  const requests=session&&host?host.issued.filter(o=>session.pending.includes(o.order.partId)).map(({order:o})=>({key:o.key,fields:o.fields})):
    info.targets.filter(t=>keys.includes(t.key)||info.targets.length===1).map((t,i)=>({key:t.key,fields:i===0?allowed:[]}));
  const sheets:Sheet[]=[];
  if(session)for(const id of session.pending){
    try{sheets.push(exportOrder(env,draft,id,hostId))}catch{/* An invalidated order can only be reissued. */}
  }
  return <section className="cm-import-block" data-workspace-task>
    <div className="cm-import-line"><b>待继续 · {task.flowRef}</b>
      <button type="button" onClick={continueDraft}><Play size={14}/>继续填写</button>
    </div>
    <small>{task.worldId} · 会话 {session?.revision??'未分派'} · {task.taskId}</small>
    <p>{info.pending.join(' · ')||'未发现缺件，继续后将重新校验。'}</p>
    {!session&&<details open={!!draft.copies?.length}>
      <summary>协作副本</summary>
      <p>一起改同一份稿件时，先保存底稿，再把副本交给对方。收到副本的人可续填，保存进度后导出建议交回。仅信任认识的协作者。</p>
      <div className="cm-import-line">
        <button type="button" onClick={issue}>保存分发副本</button>
        <button type="button" onClick={returnDraft}>导出修改建议</button>
      </div>
      <p>只传候选内容。独立任务不继承主持权。原端每份副本只接收一次。</p>
      {draft.copies?.map((item,i)=><div key={item.ticket} className="cm-import-line">
        <button type="button" onClick={()=>download(item.source.name,item.source.bytes)}>下载副本 {i+1}</button>
        <small>{item.source.sha256.slice(0,10)} · {item.used?'已接收':'待交回'}</small></div>)}
    </details>}
    <details open={!!session?.pending.length}><summary>分派与回填 · 待办 {session?.pending.length??0}</summary>
      {!session&&<>
        <p>先保存本机分派，再下载原单。单点、路径与轮廓以世界坐标 X / Y / Z 回传。</p>
        {info.targets.map(t=><label key={t.key}>
          <input type="checkbox" disabled={info.targets.length===1} checked={info.targets.length===1||keys.includes(t.key)}
            onChange={e=>pick(e.target.checked?[...keys,t.key]:keys.filter(k=>k!==t.key))}/> {t.label} · {t.role} · {t.key}</label>)}
        <small>允许回填的普通字段，限第一张单。默认只分派采集。</small>
        <div className="cm-import-line">{info.fields.map(k=><label key={k}><input type="checkbox" checked={allowed.includes(k)}
          onChange={e=>allow(e.target.checked?[...allowed,k]:allowed.filter(x=>x!==k))}/> {k}</label>)}</div>
      </>}
      {session&&sheets.length!==session.pending.length&&<p role="alert">存在过期分派。保留原件，重派后由采集方复核再交。</p>}
      <div className="cm-import-line">{(!session||session.pending.length>0)&&<button disabled={!requests.length} type="button" onClick={()=>send(requests)}>
        {session?'重新分派待办':'保存分派'}</button>}
      {sheets.map(v=><button type="button" key={v.order.partId} onClick={()=>download('order-'+v.order.partId+'.json',JSON.stringify(v,null,2))}>
        <Download size={14}/>导出分派 · {v.order.key}</button>)}</div>
      {session&&<div className="cm-import-line">
        <button type="button" onClick={()=>download('session-'+session.sessionId+'.json',sessionText(session))}>保存会话原文</button>
        {host?.undo&&<button type="button" onClick={undo}>撤销最近回填</button>}
      </div>}
      {session?.accepted.map(r=><details key={r.resultId}><summary>回执 · {r.resultId}</summary>
        <pre>{host!.stored.originals[r.sha256]}</pre>
        <p>当前字段</p><pre>{JSON.stringify(input.inputs,null,2)}</pre></details>)}
    </details>
    <button className="cm-text" type="button" onClick={close}>{host?'单独结束主持任务':'移出本机候选'}</button>
  </section>;
}
