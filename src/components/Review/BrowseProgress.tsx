import {useEffect,useState} from 'react';
import {readAuthoritativeProjectAssets} from '../../configRuntime/formalConfiguration';
import {pathOf} from '../../hosts/ria/browseWire';
import {readFormalReleaseSet} from '../Rules/data/formalReleaseReader';
import {FormalObjectError,fetchFormalObject} from '../Rules/data/formalObjectAccess';
import {getRuleDataSourceSnapshot} from '../Rules/data/formalDataSourceRuntime';
import type {ReviewReleaseProgress} from './contracts';

import {verifyPublished,type BrowseReport as Report,type TargetEntry} from '../Rules/data/browseTarget';
import {text} from '../../i18n/web';
const steps:Record<string,string>={pending:'等待生成',generating:'正在生成',verifying:'校验、启用和回读',
 verified:'已核验',superseded:'已被后续版本取代',failed:'成品未就绪','waiting-archive':'等待归档'};
const labels:Record<string,string>={map:'地图',search:'搜索',rail:'铁路',road:'道路',teleport:'传送',links:'接驳索引'};
const key='ria.pending-browse.v1';
export function rememberRelease(id:string|null){
 try{if(id)sessionStorage.setItem(key,id);else sessionStorage.removeItem(key)}catch{/* private browsing */}
}
export function pendingBrowse(){
 try{const id=sessionStorage.getItem(key);return id&&/^[a-z0-9-]{3,80}$/.test(id)?id:null}catch{return null}
}
export function BrowseProgress({id,progress}:{id:string;progress:ReviewReleaseProgress|null}){
 const [job,setJob]=useState<Report>(),[attempt,retry]=useState(0),[unknown,setUnknown]=useState(false);
 const tracked=progress?.releaseId===id&&progress.browse?.operation===id;
 const required=tracked&&progress?.browse?.required;
 const ready=progress?.state==='completed'&&progress.archive?.state==='completed';
 useEffect(()=>{
  if(!required||!ready||!/^[a-z0-9-]{3,80}$/.test(id))return;
  rememberRelease(id);
  const controller=new AbortController();let timer=0,sequence=-1;
  async function check(){
   try{
    const source=getRuleDataSourceSnapshot(undefined,'formal-cos');
    if(source.sourceId!=='formal-cos'||source.objectLayout!=='cos-release-v2')throw Error();
    const signal=controller.signal;
    const view=async()=>fetchFormalObject<Report>(source,'browse/v1/releases/'+id+'.json',{signal})
      .catch(error=>{if(error instanceof FormalObjectError&&error.status===404)return undefined;throw error});
    const latestSet=()=>readFormalReleaseSet({source,fetchJson:key=>fetchFormalObject(source,key,{signal})});
    const r=await view(),latest=await latestSet();
    if(latest.releaseId!==id){
      if(!progress?.formalVersion||(latest.formalVersion??0)<=progress.formalVersion)throw Error();
      if(!signal.aborted){
        setUnknown(false);setJob({format:'browse-job/1',operation:id,sequence:0,state:'superseded',worlds:[]});
        if(pendingBrowse()===id)rememberRelease(null);
      }
      return;
    }
    if(!r||!Number.isSafeInteger(r.sequence)||r.sequence<0||r.sequence<sequence||
      (progress?.formalVersion&&latest.formalVersion!==progress.formalVersion))throw Error();
    if(r.format!=='browse-job/1'||r.operation!==id||!Array.isArray(r.worlds)||!r.worlds.length||!Object.prototype.hasOwnProperty.call(steps,r.state)||
      new Set(r.worlds.map(v=>v.target?.world)).size!==r.worlds.length||
      !r.worlds.every(v=>typeof v.target?.world==='string'&&!!v.target.world&&(!v.completed||Array.isArray(v.completed))&&(!v.counts||Object.values(v.counts).every(Number.isSafeInteger))&&Object.prototype.hasOwnProperty.call(steps,v.state)&&
       (r?.state!=='verified'||v.state==='verified'&&/^[a-f0-9]{64}$/.test(v.output?.manifest?.sha256??''))))throw Error();
    sequence=r.sequence;
    if(r.state==='verified'){
      await verifyPublished(r,latest,key=>fetchFormalObject<TargetEntry>(source,key,{signal}),
        ref=>fetchFormalObject(source,pathOf(ref),{signal,integrity:{sha256:ref.sha256,byteLength:ref.bytes}}));
      const [after,c]=await Promise.all([latestSet(),readAuthoritativeProjectAssets(signal)]);
      if(c.assets?.mode!=='cos'||!c.assets.gallery)throw Error();
      const t=r.worlds[0].target;
      if(JSON.stringify(after)!==JSON.stringify(latest)||t.project!==c.identity.projectId)throw Error();
      // A later configuration has a distinct refresh operation. Never attach
      // the old release's success to that refresh.
      if(t.config!==c.identity.configSha256||t.gallery!==c.assets.gallery||t.revision!==c.identity.revision||t.contract!==c.identity.contractRevision){
        if(!(c.identity.revision>t.revision))throw Error();
        if(!signal.aborted){
          setUnknown(false);setJob({...r,state:'superseded',worlds:[],recovery:undefined});
          if(pendingBrowse()===id)rememberRelease(null);
        }
        return;
      }
    }
    if(controller.signal.aborted)return;
    setJob(r);setUnknown(false);
    if(['verified','superseded'].includes(r.state)){if(pendingBrowse()===id)rememberRelease(null);return}
   }catch{if(controller.signal.aborted)return;setUnknown(true)}
   timer=window.setTimeout(check,5000);
  }
  void check();return ()=>{controller.abort();window.clearTimeout(timer)};
 },[required,ready,id,attempt,progress?.formalVersion]);
 if(!ready||!tracked)return null;
 if(!required)return <p role="status">本次无需生成浏览成品。</p>;
 const current=job?.operation===id&&!unknown?job:null;
 return <div role="status" className="space-y-1 rounded border p-2 text-xs">
  <strong>{current?.state==='verified'?'发布成功 · 成品已回读':'正式数据已生效，归档完成'}</strong>
  <p>{current?steps[current.state]:unknown?'等待生成或状态暂时不可用':'正在查询成品状态'}</p>
  {current?.recovery&&['continuation','checking','retry','attention'].includes(current.recovery)&&
    <p>{text('browse.'+current.recovery)} {current.nextAttemptAt&&new Date(current.nextAttemptAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}</p>}
  {current?.worlds.map(r=><div key={r.target.world}>{r.target.world} · {r.reused?'复用 · ':''}{steps[r.state]}
   <div>{Object.entries(labels).map(([k,v])=>v+(r.counts?.[k]??(r.completed?.includes(k)?' ✓':' …'))).join(' · ')}</div></div>)}
  {current?.state!=='verified'&&current?.state!=='superseded'&&<p>无需重复批准或发布。成品生成与正式发布分开处理。
   <button type="button" className="underline" onClick={()=>retry(n=>n+1)}>重新查询</button></p>}
 </div>
}
