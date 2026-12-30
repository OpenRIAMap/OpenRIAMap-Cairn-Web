import {DiagnosticDetails} from '../../feedback/DiagnosticDetails';
import {useEffect,useRef,useState} from 'react';
import {reviewEndpoint} from '../../core/project/applicationRuntime';
import {assertOnlineOperation} from '../../offline/mode';
import {measuredFetch,readJsonResponse} from '../../feedback/network';
import {text} from '../../i18n/web';

type Status={state:'open'|'locked'|'draining'|'uninitialized';version:number;epoch:number;reason:string;
  changedAt?:string;changedBy?:string;lastRequestId?:string;confirmedVersion?:number|null;remainingMs:number;
  pending:{id:string;stage:string;reference:string;since:number}[]};
type Proposal={version:number;closed:boolean;permitId?:string;reason:string};
export function UploadLock({worldId,onDenied}:{worldId:string;onDenied:()=>void}){
  const [expanded,expand]=useState(false),[status,update]=useState<Status>(),[busy,setBusy]=useState(false);
  const [message,notify]=useState(''),[reason,setReason]=useState(''),[proposal,propose]=useState<Proposal>();
  const [checked,setChecked]=useState('');
  const confirming=useRef(false);confirming.current=!!proposal;
  const current=useRef<AbortController|null>(null),mutating=useRef(false);
  const pendingId=useRef<string|null>(null);
  const denied=useRef(onDenied);denied.current=onDenied;
  async function request(next?:Proposal){
    if(mutating.current)return;
    current.current?.abort();
    const controller=new AbortController();current.current=controller;
    const signal=controller.signal;
    mutating.current=!!next;
    if(next)setBusy(true);
    const requestId=next?crypto.randomUUID():pendingId.current;
    async function send(data:object,write=false){
      assertOnlineOperation('data-snapshot-sync');
      const response=await measuredFetch('lock',()=>fetch(reviewEndpoint('control',worldId),{
        method:'POST',cache:'no-store',credentials:'same-origin',signal,
        headers:{'content-type':'application/json'},body:JSON.stringify({operation:'maintenance',request:data})
      }),write,signal);
      if(response.status===401||response.status===403){if(!signal.aborted)denied.current();throw Error(text('diag.'+response.status));}
      if(response.status===400||response.status===404)throw Object.assign(Error(text('lock.support')),{status:response.status});
      const result=await readJsonResponse(response,'lock',write) as Status;
      if(!['open','draining','locked','uninitialized'].includes(result?.state)||!Number.isSafeInteger(result.version)||!Array.isArray(result.pending))
        throw Error(text('lock.support'));
      return result;
    }
    try{
      let problem='';
      if(next){
        pendingId.current=requestId;
        try{
          await send({requestId,expectedVersion:next.version,reason:next.reason,
            ...(next.permitId?{action:'reconcile',permitId:next.permitId}:{action:'set',closed:next.closed})},true);
        }catch(error){
          const status=(error as {status?:number}).status;
          if(status===401||status===403)throw error;
          if(status&&[400,404,409,423,429].includes(status)&&!(error as {uncertain?:boolean}).uncertain)pendingId.current=null;
          problem=(error as Error).message;
        }
      }
      if(signal.aborted)return;
      const state=await send(requestId?{action:'inspect',requestId}:{action:'inspect'});
      if(signal.aborted)return;
      update(state);setChecked(new Date().toLocaleTimeString());
      if(requestId){
        const version=state.confirmedVersion??(state.lastRequestId===requestId?state.version:null);
        if(Number.isSafeInteger(version)){
          pendingId.current=null;
          notify(text(version===state.version?'lock.success':'lock.superseded'));
        }else notify([problem,pendingId.current?text('lock.unconfirmed'):''].filter(Boolean).join(' · '));
        setReason('');
      }else if(state.version!==status?.version)notify('');
    }catch(error){
      if(!signal.aborted){update(undefined);notify((error as Error).message+(next?' '+text('lock.review'):''));}
    }finally{
      if(current.current===controller){mutating.current=false;setBusy(false);propose(undefined);}
    }
  }
  useEffect(()=>{
    if(!expanded)return;
    setBusy(false);propose(undefined);void request();
    const timer=window.setInterval(()=>{if(!document.hidden&&!mutating.current&&!confirming.current)void request();},15000);
    return ()=>{clearInterval(timer);current.current?.abort();current.current=null;mutating.current=false;};
  },[expanded,worldId]);
  const closing=status?.state==='open'||status?.state==='uninitialized';
  const style='rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50';
  return <details className="rounded-xl border p-3 text-sm" onToggle={e=>expand(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">{text('lock.title')}</summary>
    {expanded?<div className="mt-3 space-y-2">
      <p>{text('lock.scope')}</p>
      <p role="status" className="font-semibold">{text('lock.'+(status?.state??'unknown'))}</p>
      {status?<><p>{status.changedBy} {status.changedAt&&new Date(status.changedAt).toLocaleString()} {status.reason}</p>
        <p>{text('lock.revision')} {status.version} · {text('lock.checked')} {checked}</p>
        {status.state==='uninitialized'?<p>{text('lock.init')}</p>:null}
        {status.state==='draining'?<p>{text('lock.pending',{count:status.pending.length,seconds:Math.ceil(status.remainingMs/1000)})}</p>:null}
        {(closing||status.pending.some(p=>p.stage!=='ordered-mirror'))?<input className="w-full rounded border p-2" maxLength={160} value={reason}
          placeholder={text('lock.reason')} aria-label={text('lock.reason')} disabled={busy||!!proposal} onChange={e=>setReason(e.target.value)}/>:null}
        {status.pending.map(p=><div className="break-all" key={p.id}>{p.stage} · {p.reference} · {new Date(p.since).toLocaleString()}
          {p.stage!=='ordered-mirror'&&status.state==='draining'&&Date.now()-p.since>=3600000?<button className={style} disabled={busy||!!pendingId.current||!!proposal||!reason.trim()}
            onClick={()=>propose({version:status.version,closed:true,permitId:p.id,reason})}>{text('lock.resolve')}</button>:null}</div>)}
        {!proposal?<button type="button" className={style} disabled={busy||!!pendingId.current||status.state==='draining'}
          onClick={()=>propose({version:status.version,closed:closing,reason})}>{text(closing?'lock.close':'lock.release')}</button>:null}
      </>:null}
      {proposal?<div role="alert" className="space-y-2 rounded-lg bg-amber-50 p-3">
        <p>{text(proposal.permitId?'lock.confirmResolve':proposal.closed?'lock.confirmClose':'lock.confirmOpen')}</p>
        <button className={style} disabled={busy} onClick={()=>propose(undefined)}>{text('lock.cancel')}</button>
        <button className={style} disabled={busy} onClick={()=>void request(proposal)}>{text('lock.confirm')}</button>
      </div>:<button className={style} disabled={busy} onClick={()=>void request()}>{text('lock.inspect')}</button>}
      {message?<p className="break-words" role="status">{message}</p>:null}
      {message?<DiagnosticDetails message={message}/>:null}
    </div>:null}
  </details>;
}
