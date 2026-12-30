import {createContext,useContext,useMemo,useState} from 'react';
import type {ConfigPackageV3,ClassificationPath} from './types';
import {classificationPathKey,resolveGeometryProfile,validateConfigPackage} from './runtime';
import {bindPreset,currentAppearance,owners,libraryOf,applyLibrary,visualOwner,type VisualPreset,type VisualBinding} from './visualLibrary';
import catalog from './visual-presets.json';
import {HelpLabel} from './SettingHelp';

type Context={modern:boolean;config:ConfigPackageV3;edit:(next:ConfigPackageV3)=>void};
export const StudioMode=createContext<Context|null>(null);
const builtins=catalog as unknown as VisualPreset[];
const names:Record<string,string>={iconSize:'图标大小',fontSize:'字号',font:'字体',width:'线宽',offsetY:'垂直偏移',offsetX:'水平偏移',placement:'选位',outline:'描边',fill:'填色',opacity:'透明度',radius:'半径',textHalo:'光晕',cap:'端点',join:'折角',dash:'线型',bold:'加粗',italic:'斜体',fillOpacity:'填充透明度'};
export function RuleVisuals({path,geometry,id}:{path:ClassificationPath;geometry:string;id:string}){
 const mode=useContext(StudioMode);
 if(!mode||mode.config.contractRevision!==28)return null;
 const {config}=mode;
 const node=config.nodes.find(n=>classificationPathKey(n.path)===classificationPathKey(path));
 if(!node)return null;
 const owner=visualOwner(config,node.nodeId,geometry,id);
 try{
  const lib=libraryOf(config);
  const ref=lib.bindings.find(b=>b.key===owner);
  if(!mode.modern&&!ref)return null;
  return <details className="cm-presets"><summary>{ref?'已引用 · '+ref.definition+' / '+ref.variant:'视效套件 · 未绑定'}</summary>
    {mode.modern?<Panel key={owner+JSON.stringify(ref)} {...mode} owner={owner} binding={ref}/>:<p>套件绑定由新版维护。保留版本和固定项，改动受管效果后须返回新版重新核验。</p>}</details>;
 }catch(error){return <p role="alert">{String(error)}</p>}
}
function Panel({config,owner,binding,edit}:{owner:string;binding?:VisualBinding}&Context){
 const map=useMemo(()=>owners(config),[config]);
 const entry=map.get(owner);
 const lib=libraryOf(config);
 const options=[...lib.definitions,...builtins.filter(x=>!lib.definitions.some(d=>d.id===x.id))].filter(d=>d.geometry===entry?.geometry&&d.representation===entry?.rule.representation);
 const [id,choose]=useState(binding?.definition??options.find(d=>d.template===entry?.rule.logic?.templateId)?.id??options[0]?.id);
 const preset=options.find(p=>p.id===id);
 const [variant,pick]=useState(binding?.variant??Object.keys(preset?.variants??{})[0]);
 const [fixed,set]=useState<VisualBinding['fixed']>(binding?.fixed??{});
 const [extra,batch]=useState<string[]>([]);
 const [message,show]=useState('');
 const [preview,stage]=useState<{base:ConfigPackageV3;next:ConfigPackageV3;diff:string[];inherited:string[];issues:string[];changed:number}>();
 if(!entry||!preset)return <p>当前几何与表示暂无可用套件，保留逐项编辑。</p>;
 const available=currentAppearance(entry.rule),base={...preset.base,...preset.variants[variant]};
 const keys=[owner,...extra];
 const inspect=(fn:()=>ConfigPackageV3)=>{
  try{
   const next=fn(),newMap=owners(next),diff:string[]=[],inherited:string[]=[];
   const nextRefs=new Map(libraryOf(next).bindings.map(x=>[x.key,x]));
   const refs=new Map(lib.bindings.map(x=>[x.key,x]));
   let changed=0;
   const affected=new Set<object>();
   for(const [k,x] of map){
    const before=x.rule,after=newMap.get(k)?.rule;
    const same=JSON.stringify(before)===JSON.stringify(after);
    if(same&&JSON.stringify(refs.get(k))===JSON.stringify(nextRefs.get(k)))continue;
    if(!same)changed++;
    affected.add(before);
    const a=currentAppearance(before),b=currentAppearance(after);
    const changes=Object.keys(a).filter(f=>a[f]!==b[f]).map(f=>(names[f]??f)+' '+a[f]+' → '+b[f]);
    if(before.logic?.templateId!==after.logic?.templateId)changes.unshift('模板 '+after.logic?.templateId);
    if(!changes.length)changes.push(same?'仅变更绑定，展开效果不变':'排布参数已变更');
    diff.push(x.node+' / '+before.id+'　'+changes.join('，'));
   }
   for(const n of config.nodes)for(const kind of ['Point','LineString','Polygon'] as const){
    const direct=n.geometryProfiles[kind]?.zoomPriority?.rules??[];
    for(const r of resolveGeometryProfile(config,n.path,kind)?.zoomPriority?.rules??[]){
     if(affected.has(r)&&!direct.includes(r))inherited.push(classificationPathKey(n.path)+' / '+r.id);
    }
   }
   const issues=validateConfigPackage(next).issues.filter(x=>x.severity==='error').map(x=>x.path+' · '+x.message);
   stage({base:config,next,diff,inherited,changed,issues});show('');
  }catch(err){stage(undefined);show(String(err))}
 };
 function updateDefinition(clone:boolean){
  const title=clone?window.prompt('项目套件名称'):preset!.label;
  if(!title)return;
  inspect(()=>{
   const d=structuredClone(preset!);
   if(clone){d.id='project.'+crypto.randomUUID();d.label=title;d.origin='project';d.version='1.0.0'}
   else if(d.origin!=='project')throw Error('内置定义须另存后修改');
   else d.version=d.version.replace(/\d+$/,n=>String(Number(n)+1));
   d.variants[variant]={...d.variants[variant],...fixed};
   return applyLibrary(config,{...lib,definitions:[...lib.definitions.filter(x=>x.id!==d.id),d],
    bindings:lib.bindings.map(b=>b.definition===d.id?{...b,version:d.version}:b)});
  });
 }
 return <section onChangeCapture={()=>stage(undefined)}>
  <HelpLabel context="ModernStudio">视效套件<select value={id} onChange={e=>{choose(e.target.value);pick(Object.keys(options.find(x=>x.id===e.target.value)!.variants)[0]);set({})}}>{options.map(d=><option key={d.id} value={d.id}>{d.label} · {d.version}</option>)}</select></HelpLabel>
  <HelpLabel context="ModernStudio">样式<select value={variant} onChange={e=>pick(e.target.value)}>{Object.keys(preset.variants).map(v=><option key={v}>{v}</option>)}</select></HelpLabel>
  <p>排布与避让　{preset.variantTemplates?.[variant]??preset.template}　·　保留本地图标、缩放和触发条件</p>
  <details><summary>外观与本地固定 · {Object.keys(fixed).length}</summary>
   {Object.entries(available).map(([k,value])=>{
    const v=fixed[k]??base[k]??value;
    return <HelpLabel context="PresetValue" key={k}>{names[k]??k}
     <input aria-label={k} type={typeof v==='number'?'number':typeof v==='boolean'?'checkbox':'text'} value={String(v)} checked={v===true} step="any" onChange={e=>set({...fixed,[k]:typeof v==='number'?e.target.valueAsNumber:typeof v==='boolean'?e.target.checked:e.target.value})}/>
     <button type="button" onClick={()=>{const copy={...fixed};if(k in fixed)delete copy[k];else copy[k]=v;set(copy);stage(undefined)}}>{k in fixed?'恢复跟随':'固定此值'}</button></HelpLabel>
   })}
  </details>
  <details><summary>同时检查其他规则 · 已选 {keys.length}</summary><div className="cm-linked">{[...map].filter(([k,x])=>k!==owner&&x.geometry===entry.geometry&&x.rule.representation===entry.rule.representation).map(([k,x])=><HelpLabel context="LinkedRule" key={k}><input type="checkbox" checked={extra.includes(k)} onChange={e=>batch(e.target.checked?[...extra,k]:extra.filter(t=>t!==k))}/>{x.node} / {x.rule.id}</HelpLabel>)}</div></details>
  <button type="button" onClick={()=>{set({});stage(undefined)}}>全部恢复跟随</button>
  <details><summary>引用此套件 · {lib.bindings.filter(b=>b.definition===preset.id).length}</summary>
   <div className="cm-linked">{lib.bindings.filter(b=>b.definition===preset.id).map(b=><p key={b.key}>{map.get(b.key)?.node} · {map.get(b.key)?.rule.id} · {b.variant} · 固定 {Object.keys(b.fixed).length}</p>)}</div></details>
  <button type="button" onClick={()=>inspect(()=>bindPreset(config,keys,preset,variant,fixed))}>检查引用</button>
  <button type="button" onClick={()=>inspect(()=>bindPreset(config,keys,preset,variant,fixed,true))}>只复制效果</button>
  {binding&&<button type="button" onClick={()=>inspect(()=>applyLibrary(config,{...lib,bindings:lib.bindings.filter(x=>!keys.includes(x.key))}))}>解除并保留效果</button>}
  <button type="button" onClick={()=>updateDefinition(true)}>另存为项目套件</button>
  {preset.origin==='project'&&<button type="button" onClick={()=>updateDefinition(false)}>检查共享变更</button>}
  {preview&&<div role="status">直接改变 {preview.diff.length} 条 · 保存前仍需整包核验
   <p>展开值变化 {preview.changed} 条 · 继承影响 {preview.inherited.length} 处 · 阻断 {preview.issues.length} 项</p>
   <div className="cm-linked">{preview.diff.map(x=><p key={x}>{x}</p>)}{preview.inherited.map(x=><p key={x}>继承 · {x}</p>)}
    {preview.issues.map((x,i)=><p key={i} role="alert">{x}</p>)}</div>
   <button type="button" disabled={preview.base!==config||!!preview.issues.length} onClick={()=>{edit(preview.next);stage(undefined)}}>确认应用到工作稿</button>
   <button type="button" onClick={()=>stage(undefined)}>取消</button></div>}
  {message&&<p role="alert">{message}</p>}
 </section>;
}


export const useModern=()=>!!useContext(StudioMode)?.modern;
export function Zones({labels,value,change}:{labels:string[];value:number;change:(v:number)=>void}){
 return <div className="cm-steps">{labels.map((title,index)=><button key={title} type="button" aria-pressed={index===value} onClick={()=>change(index===value?-1:index)}>{index+1}　{title}</button>)}</div>;
}
import {cardLayout,type RangeRule} from './cardLayout';
export function RuleChooser({rules,scope}:{rules:RangeRule[];scope:string}){
 const mode=useModern(),key='cairnmap.rules.view.'+scope;
 const [cards,layout]=useState(()=>{try{const saved=localStorage.getItem(key);return saved?saved==='cards':cardLayout(rules)}catch{return cardLayout(rules)}});
 const [filter,search]=useState('');
 const [id,select]=useState('');
 if(!mode)return null;
 return <div className="cm-chooser">
  <HelpLabel context="ModernStudio">选择渲染规则 <input data-live-filter="true" aria-label="检索规则" placeholder="规则标识" value={filter} onChange={e=>search(e.target.value)}/></HelpLabel>
  <button type="button" onClick={()=>{try{localStorage.setItem(key,cards?'list':'cards')}catch{}layout(!cards)}}>{cards?'切到整行列表':'切到区间卡片'}</button>
  {cards&&!cardLayout(rules)&&<small>区间重叠、条件复杂或超过四条，请核对命中顺序</small>}
  <div className={cards?'cm-steps':'cm-rows'}>{rules.map((r,i)=>r.id.includes(filter)?<button type="button" key={r.id} title={r.id} aria-pressed={id===r.id} onClick={e=>{
   const pane=e.currentTarget.closest('.cm-chooser')?.parentElement;
   const details=[...pane?.querySelectorAll<HTMLDetailsElement>('details.cm-render-rule')??[]];
   const next=details.find(d=>d.dataset.foldKey==='rule:'+r.id)??details[i];
   const open=next&&!next.open;
   details.forEach(d=>{d.open=!!open&&d===next});
   select(open?r.id:'');if(open)requestAnimationFrame(()=>next?.scrollIntoView({block:'nearest'}));
  }}>{i+1}　Z{r.when?.zoom?.min??0}–{r.when?.zoom?.max??'∞'}　{({geometry:'几何',hidden:'隐藏',labelOnly:'名称',point:'中点',geometryWithPoint:'几何和中点'} as Record<string,string>)[r.representation??'']??r.representation} {!cards&&r.id}</button>:null)}</div>
 </div>;
}
