import {useEffect,useState} from 'react';
import {useRuleDataStore,switchMapMode} from '../../store/ruleDataStore';
import {activeEdit,chosenMode,eligible,preference,type Mode} from '../Rules/data/browseReader';

export function MapMode(){
 const source=useRuleDataStore(s=>s.dataSource),world=source.worldId??'';
 const dataset=useRuleDataStore(s=>s.datasets[world]);
 const [choice,setChoice]=useState<Mode>(()=>chosenMode(source));
 const [message,report]=useState(''),[busy,setBusy]=useState(false);
 const selected=chosenMode(source),saved=preference(source),allowed=eligible(source);
 useEffect(()=>{setChoice(selected);report('')},[selected,source,world]);
 const apply=async()=>{
  setBusy(true);report('');
  try{await switchMapMode(world,choice);report('已应用并保存偏好。')}
  catch(e){report(e instanceof Error?e.message:'切换未完成，请重试。')}
  finally{setBusy(false)}
 };
 return <section className="my-3 space-y-2 border-t pt-3 text-xs" aria-label="地图数据模式">
  <label htmlFor="browse-mode" className="font-medium">地图数据模式</label>
  <div className="flex gap-2">
   <select id="browse-mode" className="min-w-0 flex-1 rounded border bg-transparent p-2" disabled={!allowed||busy}
    value={choice} onChange={e=>setChoice(e.target.value as Mode)}>
    {allowed&&<option value="product">浏览成品</option>}
    <option value="native">正式原生数据</option>
   </select>
   <button type="button" className="rounded border px-3 disabled:opacity-50" disabled={busy||!world||!allowed}
    onClick={()=>void apply()}>{busy?'准备中…':'应用模式'}</button>
  </div>
  <div>实际使用 · {!dataset?'加载中':dataset.browseRef?'浏览成品':'正式原生数据'}
   {allowed?'　偏好 · '+(saved==='product'?'浏览成品':'正式原生数据'):'　此来源仅支持原生'}</div>
  <div role="status">{message||dataset?.browseNotice||(activeEdit(source)?'测绘、审核地图或临时挂载期间使用原生数据。':
   saved!==selected?'本页暂用原生数据，刷新后恢复偏好。':'')}</div>
 </section>
}
