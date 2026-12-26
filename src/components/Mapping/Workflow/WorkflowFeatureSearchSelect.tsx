import {coreMessage} from '../../../i18n/web';
import {ruleView} from '@/components/Rules/data/ruleView';
import {subscribeTemporaryView,temporaryViewRevision} from '@/components/Rules/data/temporaryRuleSession';
import { useSyncExternalStore, useEffect, useMemo, useRef, useState } from 'react';
import { normalizeRuleSourceWorldId } from '@/core/project/worldIdentity';
import type { WorkflowBridge } from './WorkflowHost';
import { useRuleDataStore } from '@/store/ruleDataStore';
import { getRuleDataSourceSnapshot } from '@/components/Rules/data/formalDataSourceRuntime';
import { datasetMatchesSource, loadWorldRuleDataset, ruleDatasetSourceKey } from '@/components/Rules/data/worldRuleDatasetLoader';
import { filterWorkflowSearchOptions, mergeWorkflowSearchPool, type SearchSelectConfig, type SearchPoolOption } from './workflowSearchPool';
export { buildWorkflowSearchOptionsFromFeatures, filterWorkflowSearchOptions } from './workflowSearchPool';
export type { SearchSelectConfig, SearchPoolOption } from './workflowSearchPool';

type Props = { required?:boolean; bridge: WorkflowBridge; label: string; value: string; onChange: (value: string) => void; placeholder?: string; config: SearchSelectConfig; disabled?: boolean };
const stageLabels: Record<string,string> = { get 'world-version'(){return coreMessage('core.WorkflowFeatureSearchSelect.0a91dd58e61c');}, get 'world-cache-check'(){return coreMessage('core.WorkflowFeatureSearchSelect.a891a581ecf1');}, get 'world-index-scan'(){return coreMessage('core.WorkflowFeatureSearchSelect.cd5f2ab3793c');}, get 'world-chunk-load'(){return coreMessage('core.WorkflowFeatureSearchSelect.74ef0482c2f8');}, get 'world-cache-write'(){return coreMessage('core.WorkflowFeatureSearchSelect.950ec2db83e6');}, get 'world-ready'(){return coreMessage('core.WorkflowFeatureSearchSelect.d6a867bc1914');} };

export default function WorkflowFeatureSearchSelect({ bridge, label, value, onChange, placeholder, config, disabled, required=false }: Props) {
  const worldId = normalizeRuleSourceWorldId(bridge.getCurrentWorldId());
  const dataset = useRuleDataStore(state=>state.datasets[worldId]);
  const loadedDatasets=useRuleDataStore(state=>state.datasets);
  // Subscribe to source changes, but depend on its stable identity below.
  useRuleDataStore(state=>state.dataSource);
  const source = getRuleDataSourceSnapshot(worldId), sourceKey = ruleDatasetSourceKey(worldId,source);
  const committed = bridge.getCommittedLayerJsonInfos?.().map(item=>item.featureInfo) ?? [];
  const deleted = bridge.getDeleteMarkedFeatureIds?.() ?? [];
  const revision=useSyncExternalStore(subscribeTemporaryView,temporaryViewRevision);
  const overlayKey = JSON.stringify([committed,deleted]);
  const input = useRef({source,committed,deleted}); input.current={source,committed,deleted};
  const stop = useRef<() => void>();
  const blurTimer = useRef<ReturnType<typeof setTimeout>>();
  const [pool,setPool] = useState<SearchPoolOption[]>([]);
  const [status,setStatus] = useState<'idle'|'loading'|'ready'|'error'|'cancelled'>('idle');
  const [error,setError] = useState(''), [stage,setStage] = useState('正在准备搜索候选');
  const [visible,setVisible] = useState(false), [open,setOpen] = useState(false), [requested,setRequested] = useState(false), [retry,setRetry] = useState(0);
  useEffect(()=>()=>{clearTimeout(blurTimer.current);},[]);
  useEffect(()=>{
    if(config.error){setPool([]);setStatus('error');setError(config.error);return;}
    if (disabled) {setPool([]);setStatus('idle');setVisible(false);return;}
    if (!requested) return;
    const abort = new AbortController();
    let active=true;
    const snapshot=input.current;
    setPool([]); setStatus('loading'); setError(''); setVisible(false); setStage('正在准备搜索候选');
    const hint=setTimeout(()=>{if(active)setVisible(true);},1000);
    const timeout=setTimeout(()=>abort.abort(Error(coreMessage('core.WorkflowFeatureSearchSelect.ac6a5d5f2bda'))),30000);
    const progress=(text:string)=>{if(active)setStage(text);};
    void (async()=>{
      progress('正在读取已加载地图记录');
      const loaded = datasetMatchesSource(dataset,worldId,snapshot.source) ? dataset : await loadWorldRuleDataset(worldId,p=>progress(stageLabels[p.stage]??'正在读取当前数据源'),snapshot.source,{signal:abort.signal});
      abort.signal.throwIfAborted();
      if (ruleDatasetSourceKey(worldId,getRuleDataSourceSnapshot(worldId))!==sourceKey) throw Error(coreMessage('core.WorkflowFeatureSearchSelect.6eb6a5e497d6'));
      progress('正在合并图层管理要素和删除标记');
      const view=ruleView(loaded,worldId,'edit');
      const records=config.worldScope==='loadedWorlds'?[...Object.values(loadedDatasets)
        .filter(item=>item.worldId!==worldId&&datasetMatchesSource(item,item.worldId,getRuleDataSourceSnapshot(item.worldId)))
        .flatMap(item=>ruleView(item,item.worldId,'edit').records),...view.records]:view.records;
      const list=mergeWorkflowSearchPool(records,snapshot.committed,[...snapshot.deleted,...view.deleteIds],config,worldId);
      if(active){setPool(list);setStatus('ready');}
    })().catch(reason=>{if(active){setPool([]);setStatus('error');setError(reason instanceof Error?reason.message:String(reason));}}).finally(()=>{clearTimeout(hint);clearTimeout(timeout);if(active)setVisible(false);});
    const cancel=()=>{active=false;clearTimeout(hint);clearTimeout(timeout);abort.abort(Error(coreMessage('core.WorkflowFeatureSearchSelect.8d5791882303')));};
    stop.current=cancel; return cancel;
  },[requested,disabled,worldId,sourceKey,dataset,loadedDatasets,overlayKey,revision,config,retry]);
  const [query,setQuery]=useState(String(value??''));
  useEffect(()=>{const timer=setTimeout(()=>setQuery(String(value??'')),config.debounceMs??0);return()=>clearTimeout(timer);},[value,config.debounceMs]);
  const suggestions=useMemo(()=>filterWorkflowSearchOptions(pool,query,50,config),[pool,query,config]);
  const cancel=()=>{stop.current?.();setRequested(false);setVisible(false);setStatus('cancelled');setPool([]);};
  const restart=()=>{setRequested(true);setRetry(current=>current+1);setOpen(true);};
  return <div className="space-y-1">
    {config.error?<p role="alert" className="text-xs text-rose-700">{config.error}</p>:null}
    <div className="text-xs opacity-80">{label}{required?' *':''}</div>
    <input aria-required={required} className="w-full border p-1 rounded text-sm" value={value??''} placeholder={placeholder} disabled={disabled}
      onChange={event=>{onChange(event.target.value);setRequested(true);setOpen(true);}}
      onFocus={()=>{clearTimeout(blurTimer.current);setRequested(true);setOpen(true);}} onBlur={()=>{blurTimer.current=setTimeout(()=>setOpen(false),120);}}
      onMouseDownCapture={event=>event.stopPropagation()} onPointerDownCapture={event=>event.stopPropagation()} onTouchStartCapture={event=>event.stopPropagation()}/>
    {status==='loading'?<div className="flex items-center gap-2 rounded border bg-slate-50 p-2 text-xs" role="status">
      {visible?<><span aria-hidden="true" className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"/><span>{stage}{coreMessage('core.WorkflowFeatureSearchSelect.eaf4732ae3e9')}</span></>:<span>{coreMessage('core.WorkflowFeatureSearchSelect.717cbb943d75')}</span>}
      <button type="button" className="ml-auto shrink-0 rounded border px-2 py-1" onClick={cancel}>{coreMessage('core.WorkflowFeatureSearchSelect.fdc423587f24')}</button>
    </div>:null}
    {status==='error'||status==='cancelled'?<div className="text-xs text-rose-600" role={status==='error'?'alert':'status'}>{status==='error'?coreMessage('core.WorkflowFeatureSearchSelect.7f7cbc870c8d',{value0:String(error)}):coreMessage('core.WorkflowFeatureSearchSelect.ed39fbe40504')} <button type="button" className="rounded border px-2 py-1" onClick={restart}>{coreMessage('core.WorkflowFeatureSearchSelect.b8784c8dd563')}</button></div>:null}
    {open&&status==='ready'?(suggestions.length?<div className="border rounded bg-white max-h-40 overflow-auto">{suggestions.map(option=><button key={option.id} type="button" className="w-full text-left px-2 py-1 text-sm hover:bg-gray-50" onMouseDown={event=>event.preventDefault()} onClick={()=>{onChange(option.id);setOpen(false);}}>{option.display}</button>)}</div>:<div className="text-xs text-slate-500">{coreMessage('core.WorkflowFeatureSearchSelect.77e7d1633c2f')}</div>):null}
  </div>;
}
