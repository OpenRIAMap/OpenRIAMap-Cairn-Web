import {useCallback,useEffect,useRef,useState} from 'react';
import type {PublicationLookup,ReviewAuthorizationContext,ReviewReleaseControlPort} from './contracts';
import {forgetPublication,loadPublication,queryDelays,queryPublication,queryWindowMs,savePublication,
  type OriginalPublication} from './releaseLookup';

type View={record:OriginalPublication;state:PublicationLookup['state']|'denied';at?:number;running?:boolean;details?:string};
export function useReleaseLookup(actor:ReviewAuthorizationContext,port:ReviewReleaseControlPort,
  restore:(record:OriginalPublication,reply:PublicationLookup)=>void) {
  const [view,setView]=useState<View>();
  const [watch,setWatch]=useState<{record:OriginalPublication;manual?:boolean}>();
  const active=useRef<AbortController>();
  const latest=useRef({actor,port,restore});
  latest.current={actor,port,restore};
  const principal=actor.principalId;

  const clear=useCallback((record?:OriginalPublication)=>{
    active.current?.abort();
    setWatch(undefined);
    setView(undefined);
    if(record)forgetPublication(record);
  },[]);
  const observe=useCallback((record:OriginalPublication,manual=false)=>{
    if(latest.current.actor.principalId!==record.command.request.actor.principalId)return;
    active.current?.abort();
    setView({record,state:'unknown',running:true});
    setWatch({record,manual});
  },[]);
  useEffect(()=>{
    clear();
    const saved=loadPublication(principal);
    if(saved)observe(saved);
    return ()=>active.current?.abort();
  },[principal,observe,clear]);

  useEffect(()=>{
    if(!watch || watch.record.command.request.actor.principalId!==principal)return;
    const {record,manual}=watch;
    const controller=new AbortController();
    active.current=controller;
    const valid=()=>!controller.signal.aborted && active.current===controller &&
      latest.current.actor.principalId===principal;
    let timer:number|undefined;
    const stop=window.setTimeout(()=>{
      if(!valid())return;
      window.clearTimeout(timer);controller.abort();
      setView(v=>v?.record===record?{...v,running:false}:v);
    },manual?20_000:queryWindowMs);
    const run=async(index:number)=>{
      if(!valid())return;
      let next:View;
      try{
        const {port,actor}=latest.current;
        const reply=await queryPublication(port,actor,record,controller.signal);
        if(!valid())return;
        const details=[reply.stage,reply.providerStatus,reply.error,reply.providerRequestId].filter(Boolean).join(' · ');
        next={record,state:reply.state,at:Date.now(),details};
        latest.current.restore(record,reply);
        if(['report','progress','failed','stale'].includes(reply.state))forgetPublication(record);
        if(reply.state==='report'||reply.state==='progress'){
          window.clearTimeout(stop);
          setView(undefined);
          return;
        }
      }catch(error){
        if(!valid())return;
        const e=error as {status?:number;code?:string};
        const denied=[401,403].includes(e?.status??0)||e?.code==='role-not-authorized'||e?.code==='authentication-required';
        if(denied)forgetPublication(record);
        next={record,state:denied?'denied':'unknown',at:Date.now()};
        if(denied||e?.status===429){window.clearTimeout(stop);setView(next);return;}
      }
      const running=!manual && ['unknown','checking','queueing'].includes(next.state) && index+1<queryDelays.length;
      setView({...next,running});
      if(running)timer=window.setTimeout(()=>void run(index+1),queryDelays[index+1]);
      else window.clearTimeout(stop);
    };
    void run(0);
    return ()=>{controller.abort();window.clearTimeout(timer);window.clearTimeout(stop);};
  },[principal,watch]);

  const begin=useCallback((record:OriginalPublication)=>{
    clear();return savePublication(record);
  },[clear]);
  const current=view?.record.command.request.actor.principalId===principal?view:undefined;
  return {begin,clear,observe,view:current,blocksNew:!!current && !['failed','stale','continue'].includes(current.state)};
}
