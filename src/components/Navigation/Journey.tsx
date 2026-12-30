import {preparedRows} from '../../hosts/ria/browseIndex';
import {useState,useEffect,useSyncExternalStore} from 'react';
import {journeyDefaults as projectDefaults} from '@/core/foundation/navigationTypes';
import {journeyDefaults,journeyPreferences,solveJourney,type JourneyOptions,type JourneyPlan} from '@/core/project/crossNetwork';
import {journeyGraph} from '@/core/navigation/route';
import {assertNavigationInput,roadTravelProfiles,type NavigationContext} from '@/core/project/navigationRuntime';
import type {Coordinate} from '@/types';
import {loadEffectiveRuleItemsForWorld} from '@/components/Rules/data/effectiveRuleItems';
import {webMessage} from '../../i18n/web';
import {listHubReturnPoints} from './teleportHubReturnPoints';
import {currentParticipant,subscribeParticipant} from './participant';

export function useJourney(context:NavigationContext,world:string){
 const player=useSyncExternalStore(subscribeParticipant,currentParticipant);
 const key=JSON.stringify(['cairn.journey',location.origin,context.configuration?.projectId,world,player]);
 const load=()=>{
  const initial=journeyDefaults(context.settings.combined??projectDefaults());
  const profiles=roadTravelProfiles(context);
  initial.road=profiles.find(x=>x.code==='WALK')?.code??profiles[0]?.code??'WALK';
  try{
   const x=JSON.parse(localStorage.getItem(key)??'null');
   if(!x)return initial;
   if(profiles.some(p=>p.code===x.road))initial.road=x.road;
   for(const k of ['continuous','mixed','rail','publicTeleport','allowTeleport','fewTransfers','flightOnlyGaps'] as const)
    if(typeof x[k]==='boolean')initial[k]=x[k];
   if(['connect','recorded','shortcut'].includes(x.walk))initial.walk=x.walk;
   if(typeof x.returnId==='string')initial.returnId=x.returnId;
   for(const g of ['end','gap','facility','total'] as const){
    for(const m of ['walk','flight'] as const){
     const n=x.estimates?.[g]?.[m]?.default,v=initial.limits.estimates[g][m];
     if(Number.isSafeInteger(n)&&n>=0&&n<=v.max)v.default=n;
    }
    if(g!=='total'&&x.disable?.[g])initial.disable={...initial.disable,[g]:true};
   }
  }catch{/* Optional preferences */}
  return initial;
 };
 const [options,update]=useState(load);
 const [notice,tell]=useState('');
 useEffect(()=>{update(load());tell('')},[context,key]);
 const set=(fields:Partial<JourneyOptions>)=>{tell('');update(prev=>({...prev,...fields,...(fields.allowTeleport===false?{returnMode:'off' as const}:{}),...(fields.walk==='recorded'?{fly:false,direct:false,flyDirect:false,flyShortcut:false}:{})}))};
 const flag=(k:keyof JourneyOptions,title:string)=><label key={k} className="block"><input type="checkbox" checked={!!options[k]} onChange={e=>set({[k]:e.target.checked})}/> {title}</label>;
 const panel=<details className="my-1 max-h-56 overflow-auto rounded border bg-white p-2 text-xs">
  <summary>个人出行条件 · {options.road} · 最多切换 {options.limits.mainChanges.default} 次</summary>
  {context.settings.rail.enabled&&<>{flag('rail','乘坐铁路')}{flag('manual','本次允许手动道岔')}</>}
  {flag('fewTransfers','优先少换乘')}
  {context.settings.road.enabled&&<label>道路方式 <select value={options.road} onChange={e=>set({road:e.target.value,continuous:false,mixed:true})}>{roadTravelProfiles(context).map(p=><option key={p.code} value={p.code}>{p.name}</option>)}</select></label>}
  {options.road!=='WALK'&&<>{flag('continuous','允许持续使用该方式')}{flag('mixed','允许同时使用其他交通方式')}</>}
  {flag('allowTeleport','允许传送')}{options.allowTeleport&&<>{flag('publicTeleport','公共传送')}
   <label>个人返回 <select value={options.returnMode} onChange={e=>set({returnMode:e.target.value as JourneyOptions['returnMode']})}><option value="off">不用</option><option value="compare">参与比较</option><option value="first">必须先返回</option></select></label>
   <select aria-label="返回点" value={options.returnId} onChange={e=>set({returnId:e.target.value})}><option value="">自动选择</option>{listHubReturnPoints(world,context).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></>}
  <label className="block">步行 <select value={options.walk} onChange={e=>set({walk:e.target.value as JourneyOptions['walk']})}><option value="recorded">仅有据连接</option><option value="connect">必要接驳</option><option value="shortcut">主动抄近</option></select></label>
  {options.walk!=='recorded'&&<>{flag('fly','本次可用鞘翅')}{options.fly&&<>{flag('flightOnlyGaps','仅飞越断口')}{!options.flightOnlyGaps&&<>{flag('flyShortcut','允许飞行抄近')}{flag('flyDirect','本次允许全程直飞')}</>}</>}{flag('direct','本次允许全程直线步行')}
   {(['end','facility','gap','total'] as const).map((k,i)=><fieldset key={k}><legend>{['每端','设施','断口','全程'][i]}</legend>
    {k!=='total'&&<label><input type="checkbox" checked={!options.disable?.[k]} onChange={e=>set({disable:{...options.disable,[k]:!e.target.checked}})}/>允许估算 </label>}
    {(['walk','flight'] as const).map(m=><label key={m}>{m==='walk'?'步行':'飞行'}<input className="w-16 border" type="number" min={0} max={options.limits.estimates[k][m].max} value={options.limits.estimates[k][m].default} onChange={e=>{const limits=structuredClone(options.limits);limits.estimates[k][m].default=Number(e.target.value);set({limits})}}/></label>)}</fieldset>)}</>}
  {context.settings.road.enabled&&(['startLevel','endLevel'] as const).map((k,i)=><label key={k}>{i?'终点':'起点'}道路层级
   <input type="number" step={1} value={options[k]??0} className="w-16 border" onChange={e=>{const n=Number(e.target.value);if(Number.isSafeInteger(n))set({[k]:n})}}/></label>)}
  <label>主切换 <input type="number" min={0} max={options.limits.mainChanges.max} value={options.limits.mainChanges.default} onChange={e=>{const limits=structuredClone(options.limits);limits.mainChanges.default=Number(e.target.value);set({limits})}}/></label>
  <button type="button" onClick={()=>{try{localStorage.setItem(key,JSON.stringify(journeyPreferences(options)));tell('已保存偏好，本次条件除外')}catch{tell('本机存储不可用')}}}>保存为默认</button>
  <button type="button" onClick={()=>{try{localStorage.removeItem(key)}catch{}update(load());tell('已恢复项目默认')}}>恢复项目默认</button>
  <span role="status">{notice}</span>
 </details>;
 return {options,panel};
}
export async function calculateJourney(context:NavigationContext,world:string,start:Coordinate,end:Coordinate,options:JourneyOptions,abort:AbortSignal){
 const effective=await loadEffectiveRuleItemsForWorld(world,{});
 abort.throwIfAborted();
 const items=effective.items as Record<string,unknown>[];
 for(const mode of ['rail','road','teleport'] as const)if(context.settings[mode].enabled&&
 (mode==='road'||(mode==='rail'?options.rail:options.publicTeleport&&options.allowTeleport)))assertNavigationInput(context,items,mode);
 const graph=journeyGraph(items,context,webMessage,options,{start,end,startLevel:options.startLevel,endLevel:options.endLevel,returns:listHubReturnPoints(world,context).map(p=>({...p,point:p.coord}))},preparedRows(items)?.network);
 return solveJourney(graph,options,context.settings.combined??projectDefaults(),context.settings.common,
 {throwIfAborted:()=>abort.throwIfAborted(),yieldTask:()=>new Promise(resolve=>setTimeout(resolve,0))});
}
export function highlights(plan:JourneyPlan){
 const parts=plan.legs.filter(l=>l.coords.length>1);
 const path=parts.flatMap(l=>l.coords.map(coord=>({coord})));
 return Object.assign(path,{styledSegments:parts.map(l=>({coords:l.coords,color:l.network==='rail'?'#763dac':l.network==='teleport'?'#2678bf':'#0f907d',dashed:!!l.estimate||l.network==='teleport',weight:4}))});
}
export function JourneyCards({result,focus,select}:{result:Awaited<ReturnType<typeof calculateJourney>>;focus?:(c:Coordinate)=>void;select:(p:JourneyPlan)=>void}){
 return <section><p role="status">{{truncated:'搜索达到预算，结果可能不完整',ok:'同世界综合方案',restricted:'当前条件下没有可用路线',unreachable:'搜索范围内未找到路线'}[result.status]}</p>
 {result.plans.map((p,i)=><details key={i} open={i===0} className="my-2 rounded border p-3 text-sm"><summary>方案 {i+1} · {Math.ceil(p.time)} 秒 · 切换 {p.changes} · 换乘 {p.transfers} · 断口 {p.breaks} · 特殊操作 {p.legs.filter(x=>x.operation).length}</summary>
 <button type="button" onClick={()=>select(p)}>高亮此路线</button>
 <p>排序代价 {p.cost.toFixed(1)} · 估步 {p.walk.toFixed(1)} · 估飞 {p.flight.toFixed(1)} · 起降 {p.legs.filter(l=>l.flight).length} 对</p>
 {p.legs.map((l,j)=><div key={j}><button type="button" onClick={()=>l.coords[0]&&focus?.(l.coords[0])}>{l.label} {l.direction??''} {Math.ceil(l.distance)} 格 · {l.seconds.toFixed(1)} 秒</button>{l.operation&&<strong>{l.operation}</strong>}</div>)}</details>)}</section>;
}
