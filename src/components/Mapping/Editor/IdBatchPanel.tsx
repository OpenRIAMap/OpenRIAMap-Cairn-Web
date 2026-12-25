import {webMessage} from '../../../i18n/web';
import {isReviewPackageSafeSegment} from '../../Review/package/validator';
import {useEffect,useRef,useState} from 'react';
import {Check,RefreshCw,Search,X} from 'lucide-react';
import BlockingFullscreenModal from '../../Common/BlockingFullscreenModal';
import AppButton from '../../ui/AppButton';
import AppCard from '../../ui/AppCard';
import {assertIdBatchCurrent,inspectIdAssociations,prepareIdBatch,type IdBatchPlan,type IdBatchSnapshot,type IdAssociation} from '@/configStudio/idBatchTransaction';
import type {MountedFeatureRecord} from '@/configStudio/types';

const secondary='border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100';
export function IdBatchPanel(props:{oldId:string;action:'inspect'|'batch';getSnapshot:()=>IdBatchSnapshot;getEditedSource:()=>MountedFeatureRecord;onApply:(plan:IdBatchPlan)=>void;onClose:()=>void}){
  const {oldId,action}=props,latest=useRef(props);latest.current=props;
  const [newId,setNewId]=useState(action==='batch'?oldId:''),[rows,setRows]=useState<IdAssociation[]>([]),[plan,setPlan]=useState<IdBatchPlan>(),[error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState([0,0]);
  const controller=useRef<AbortController|null>(null),generation=useRef(0),sourceInput=useRef('');
  const invalidate=()=>{generation.current++;controller.current?.abort();setPlan(undefined);setRows([]);setError('');setBusy(false);};
  const run=async()=>{
    const runId=++generation.current;controller.current?.abort();const ctrl=new AbortController();controller.current=ctrl;
    setBusy(true);setError('');setPlan(undefined);setRows([]);setProgress([0,0]);
    try{
      await new Promise(resolve=>setTimeout(resolve,0));if(ctrl.signal.aborted)return;
      const current=latest.current,snapshot=current.getSnapshot();
      if(current.action==='inspect'){
        const data=inspectIdAssociations(snapshot,current.oldId);if(runId===generation.current)setRows(data);
      }else{
        if(!isReviewPackageSafeSegment(newId.trim())||newId.trim()===current.oldId)throw Error(webMessage('web.IdBatchPanel.7cac86f44e86'));
        const edited=current.getEditedSource();sourceInput.current=JSON.stringify(edited);const source={...edited,ID:newId.trim()};
        const result=await prepareIdBatch(snapshot,current.oldId,source,{signal:ctrl.signal,onProgress:(done,total)=>{if(runId===generation.current)setProgress([done,total]);}});
        if(runId===generation.current){setRows(result.associations);setPlan(result);}
      }
    }catch(e){if(runId===generation.current&&!ctrl.signal.aborted)setError((e as Error).message);}
    finally{if(runId===generation.current)setBusy(false);}
  };
  useEffect(()=>{invalidate();setNewId(action==='batch'?oldId:'');if(action==='inspect')void run();return()=>{generation.current++;controller.current?.abort();};},[oldId,action]);
  const close=()=>{controller.current?.abort();latest.current.onClose();};
  const apply=()=>{if(!plan)return;try{if(sourceInput.current!==JSON.stringify(latest.current.getEditedSource()))throw Error(webMessage('web.IdBatchPanel.0c991cff40e5'));assertIdBatchCurrent(plan,latest.current.getSnapshot());latest.current.onApply(plan);close();}catch(e){setError((e as Error).message);setPlan(undefined);}};
  return <BlockingFullscreenModal open><AppCard role="dialog" aria-modal="true" aria-label={action==='batch'?webMessage('web.IdBatchPanel.48e7cad92a1f'):webMessage('web.IdBatchPanel.bb15a6b372cd')} className="flex max-h-[80dvh] w-[min(40rem,calc(100vw-2rem))] flex-col overflow-hidden">
    <header className="flex shrink-0 items-center justify-between gap-3 border-b p-4"><h2 className="text-lg font-semibold">{action==='batch'?webMessage('web.IdBatchPanel.48e7cad92a1f'):webMessage('web.IdBatchPanel.bb15a6b372cd')}</h2><AppButton className="p-2 hover:bg-gray-100" title={webMessage('web.IdBatchPanel.3fd47edce45b')} aria-label={webMessage('web.IdBatchPanel.3fd47edce45b')} onClick={close}><X size={20}/></AppButton></header>
    <div className="min-h-0 space-y-3 overflow-y-auto p-4">
      <p className="break-all">{webMessage('web.IdBatchPanel.db263cb3d1ae')}{oldId}</p>
      {action==='batch'?<label className="block space-y-1"><span className="text-sm">{webMessage('web.IdBatchPanel.bd543e2ffe92')}</span><input aria-label={webMessage('web.IdBatchPanel.f48c015394fa')} className="w-full rounded border bg-white px-3 py-2" autoComplete="off" value={newId} onChange={e=>{invalidate();setNewId(e.target.value);}}/></label>:null}
      {action==='batch'&&newId.trim()&&newId.trim()!==oldId&&!isReviewPackageSafeSegment(newId.trim())?<p role="alert" className="text-sm text-red-600">{webMessage('web.IdBatchPanel.f768b929a605')}</p>:null}
      {busy?<p role="status">{webMessage('web.IdBatchPanel.74f822b2679b')}{progress[0]} / {progress[1]}{webMessage('web.IdBatchPanel.b90b66abb26a')}</p>:null}
      {error?<p role="alert" className="whitespace-pre-wrap break-words text-red-600">{error}</p>:null}
      {!busy&&(plan||action==='inspect')&&!rows.length?<p>{webMessage('web.IdBatchPanel.67cfa9b1baae')}</p>:null}
      <ul className="space-y-2">{rows.map((row,i)=><li key={i} className="break-words rounded border p-3"><strong>{row.sourceName||row.sourceId}</strong><p className="text-sm">{row.sourceId}</p><p className="break-all text-sm">{row.path} = {row.value}；{row.renamed?webMessage('web.IdBatchPanel.95846ffbc131'):webMessage('web.IdBatchPanel.b386faa37819')}</p></li>)}</ul>
      {plan?<p>{webMessage('web.IdBatchPanel.5900e84e798f')}{plan.oldId} → {plan.newId}{webMessage('web.IdBatchPanel.5fc0078b78d8')}{plan.writes.length}{webMessage('web.IdBatchPanel.5ab2f68ab552')}</p>:null}
    </div>
    <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t p-4">
      <AppButton className={secondary} onClick={busy?invalidate:close}>{busy?webMessage('web.IdBatchPanel.4d761bdef85f'):webMessage('web.IdBatchPanel.2cd0f3be8738')}</AppButton>
      <AppButton className={secondary} disabled={busy||action==='batch'&&(!isReviewPackageSafeSegment(newId.trim())||newId.trim()===oldId)} onClick={()=>void run()}>{action==='inspect'?<RefreshCw size={17}/>:<Search size={17}/>} {action==='inspect'?webMessage('web.IdBatchPanel.c25fb86b1e96'):webMessage('web.IdBatchPanel.3b5e1040d982')}</AppButton>
      {action==='batch'?<AppButton disabled={busy||!plan} className="bg-blue-600 px-3 py-2 text-white hover:bg-blue-700" onClick={apply}><Check size={17}/>{webMessage('web.IdBatchPanel.f9d76e93a872')}</AppButton>:null}
    </footer>
  </AppCard></BlockingFullscreenModal>;
}
