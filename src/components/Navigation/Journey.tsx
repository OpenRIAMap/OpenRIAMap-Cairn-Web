import {preparedRows} from '../../hosts/ria/browseIndex';
import {useState,useEffect,useSyncExternalStore} from 'react';
import {journeyPolicyDefaults as projectDefaults} from '#cairn/navigation';
import {journeyDefaults,journeyPreferences,type JourneyOptions,type JourneyPlan,type RoadChoices} from '@/core/project/crossNetwork';
import {planJourney} from '#cairn/navigation';
import {getApplicationContext} from '@/core/project/applicationRuntime';
import {assertNavigationInput,roadTravelProfiles,type NavigationContext} from '@/core/project/navigationRuntime';
import type {Coordinate} from '@/types';
import type {RouteHighlightData} from '@/components/Map/RouteHighlightLayer';
import {loadEffectiveRuleItemsForWorld} from '@/components/Rules/data/effectiveRuleItems';
import {webMessage} from '../../i18n/web';
import {listHubReturnPoints} from './teleportHubReturnPoints';
import {currentParticipant,subscribeParticipant} from './participant';

export function useJourney(context:NavigationContext,world:string){
 const player=useSyncExternalStore(subscribeParticipant,currentParticipant);
 const key=JSON.stringify(['cairn.journey',location.origin,context.configuration?.projectId,world,player]);
 const roads=roadTravelProfiles(context);
 const points=listHubReturnPoints(world,context);
 const load=()=>{
  const initial=journeyDefaults(context.settings.combined??projectDefaults());
  const profiles:RoadChoices=Object.create(null);
  initial.road=roads.find(x=>x.code==='WALK')?.code??roads[0]?.code??'WALK';
  try{
   const x=JSON.parse(localStorage.getItem(key)??'null');
   if(!x)return {options:initial,profiles};
   // Interpret the old record for its own road only. No storage writes on read.
   if(typeof x.road==='string'&&context.settings.road.enabled)initial.road=x.road;
   for(const {code} of roads){
    const saved=x.profiles?.[code]??(code===x.road?x:undefined);
    if(saved&&code!=='WALK')profiles[code]={continuous:saved.continuous===true,mixed:saved.mixed!==false};
   }
   Object.assign(initial,profiles[initial.road]);
   for(const k of ['rail','publicTeleport','allowTeleport','fewTransfers','flightOnlyGaps','flyShortcut'] as const)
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
  return {options:initial,profiles};
 };
 const [{options,profiles},update]=useState(load);
 const missingRoad=context.settings.road.enabled&&!roads.some(p=>p.code===options.road);
 const missingReturn=!!options.returnId&&!points.some(p=>p.id===options.returnId);
 const [notice,tell]=useState('');
 useEffect(()=>{update(load());tell('')},[context,key]);
 const set=(fields:Partial<JourneyOptions>)=>{
  tell('');
  update(({options:prev,profiles})=>{
   const road=fields.road;
   if(road&&road!==prev.road){
    const keep=roads.some(p=>p.code===prev.road)&&prev.road!=='WALK';
    const history=keep?{...profiles,[prev.road]:{mixed:prev.mixed,continuous:prev.continuous}}:profiles;
    const remembered=Object.prototype.hasOwnProperty.call(history,road)?history[road]:undefined;
    return {options:{...prev,road,...(remembered??{continuous:false,mixed:true})},profiles:history};
   }
   return {profiles,options:{...prev,...fields,...(fields.allowTeleport===false?{returnMode:'off' as const}:{}),
    ...(fields.walk==='recorded'?{fly:false,direct:false,flyDirect:false}:{})}};
  });
 };
 const flag=(k:keyof JourneyOptions,title:string)=><label key={k} className="block"><input type="checkbox" checked={!!options[k]} onChange={e=>set({[k]:e.target.checked})}/> {title}</label>;
 const panel=<details className="my-1 min-w-0 rounded border bg-white p-2 text-xs">
  <summary>个人出行条件 · {options.road} · 最多切换 {options.limits.mainChanges.default} 次</summary>
  {context.settings.rail.enabled&&<>{flag('rail','乘坐铁路')}{flag('manual','本次允许手动道岔')}</>}
  {flag('fewTransfers','优先少换乘')}
  {context.settings.road.enabled&&<label>道路方式 <select aria-label="道路方式" value={options.road} onChange={e=>set({road:e.target.value})}>{missingRoad&&<option value={options.road} disabled>请重选道路方式</option>}{roads.map(p=><option key={p.code} value={p.code}>{p.name}</option>)}</select></label>}
  {options.road!=='WALK'&&<>{flag('continuous','允许持续使用该方式')}{flag('mixed','允许同时使用其他交通方式')}</>}
  {flag('allowTeleport','允许传送')}{options.allowTeleport&&<>{flag('publicTeleport','公共传送')}
   <label>个人返回 <select value={options.returnMode} onChange={e=>set({returnMode:e.target.value as JourneyOptions['returnMode']})}><option value="off">不用</option><option value="compare">参与比较</option><option value="first">必须先返回</option></select></label>
   <select aria-label="返回点" value={options.returnId} onChange={e=>set({returnId:e.target.value})}>{missingReturn&&<option value={options.returnId} disabled>请重选返回点</option>}<option value="">自动选择</option>{points.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></>}
  <label className="block">步行 <select value={options.walk} onChange={e=>set({walk:e.target.value as JourneyOptions['walk']})}><option value="recorded">仅有据连接</option><option value="connect">必要接驳</option><option value="shortcut">主动抄近</option></select></label>
  {options.walk!=='recorded'&&<>{flag('fly','本次可用鞘翅')}{options.fly&&<>{flag('flightOnlyGaps','仅飞越断口')}{!options.flightOnlyGaps&&<>{flag('flyShortcut','允许飞行抄近')}{flag('flyDirect','本次允许全程直飞')}</>}</>}{flag('direct','本次允许全程直线步行')}
   {(['end','facility','gap','total'] as const).map((k,i)=><fieldset key={k}><legend>{['每端','设施','断口','全程'][i]}</legend>
    {k!=='total'&&<label><input type="checkbox" checked={!options.disable?.[k]} onChange={e=>set({disable:{...options.disable,[k]:!e.target.checked}})}/>允许估算 </label>}
    {(['walk','flight'] as const).map(m=><label key={m}>{m==='walk'?'步行':'飞行'}<input className="w-16 border" type="number" min={0} max={options.limits.estimates[k][m].max} value={options.limits.estimates[k][m].default} onChange={e=>{const limits=structuredClone(options.limits);limits.estimates[k][m].default=Number(e.target.value);set({limits})}}/></label>)}</fieldset>)}</>}
  {context.settings.road.enabled&&(['startLevel','endLevel'] as const).map((k,i)=><label key={k}>{i?'终点':'起点'}道路层级
   <input type="number" step={1} value={options[k]??0} className="w-16 border" onChange={e=>{const n=Number(e.target.value);if(Number.isSafeInteger(n))set({[k]:n})}}/></label>)}
  <label>主切换 <input type="number" min={0} max={options.limits.mainChanges.max} value={options.limits.mainChanges.default} onChange={e=>{const limits=structuredClone(options.limits);limits.mainChanges.default=Number(e.target.value);set({limits})}}/></label>
  <button type="button" disabled={missingRoad||missingReturn} onClick={()=>{try{localStorage.setItem(key,JSON.stringify(journeyPreferences(options,profiles)));tell('已保存偏好，本次条件除外')}catch{tell('本机存储不可用')}}}>保存为默认</button>
  <button type="button" onClick={()=>{try{localStorage.removeItem(key)}catch{}update(load());tell('已恢复项目默认')}}>恢复项目默认</button>
  <span role="status">{missingRoad?'已存道路方式不可用，请重新选择':missingReturn?'返回点不可用，请重新选择':notice}</span>
 </details>;
 return {options,panel};
}
export async function calculateJourney(context:NavigationContext,world:string,start:Coordinate,end:Coordinate,options:JourneyOptions,abort:AbortSignal){
 if(context.settings.road.enabled&&!roadTravelProfiles(context).some(p=>p.code===options.road))throw Error('已存道路方式不可用，请重新选择');
 if(options.returnId&&!listHubReturnPoints(world,context).some(p=>p.id===options.returnId))throw Error('返回点不可用，请重新选择');
 const application=getApplicationContext();
 const effective=await loadEffectiveRuleItemsForWorld(world,{});
 abort.throwIfAborted();
 const items=effective.items as Record<string,unknown>[];
 for(const mode of ['rail','road','teleport'] as const)if(context.settings[mode].enabled&&
 (mode==='road'||(mode==='rail'?options.rail:options.publicTeleport&&options.allowTeleport)))assertNavigationInput(context,items,mode);
 const {view}=effective;
 const scope={projectId:application.projectId,worldId:world,snapshotRef:view.snapshotRef,worldVersion:view.worldVersion};
 const product=view.overlayRevision===0?preparedRows(items):undefined;
 return planJourney({binding:{context:application,contextRef:view.contextRef},parameters:context,
   view,records:items,message:webMessage,
   prepared:product?{projectId:product.target.project,worldId:product.target.world,
     snapshotRef:view.snapshotRef,worldVersion:product.target.version,topology:product.network}:undefined},
   {...scope,start,end,options,returns:listHubReturnPoints(world,context).map(p=>({
     id:p.id,name:p.name,point:p.coord,worldId:world,
   }))},
 {throwIfAborted:()=>abort.throwIfAborted(),yieldTask:()=>new Promise(resolve=>setTimeout(resolve,0))});
}
// Arrays are the map's single-line legacy format. Keep each leg separate so
// disjoint legs are never joined by an invented straight line.
export function highlights(plan: JourneyPlan): RouteHighlightData {
  return {
    styledSegments: plan.legs.filter(leg => leg.coords.length > 1).map(leg => ({
      coords: leg.coords,
      color: leg.network === 'rail' ? '#763dac' : leg.network === 'teleport' ? '#2678bf' : '#0f907d',
      dashed: !!leg.estimate || leg.network === 'teleport',
      weight: 4,
    })),
  };
}

const journeyStatus = {
  truncated: '搜索达到预算，结果可能不完整',
  ok: '同世界综合方案',
  restricted: '当前条件下没有可用路线',
  unreachable: '搜索范围内未找到路线',
};

export function JourneyCards({result, focus, select, clear}: {
  result: Awaited<ReturnType<typeof calculateJourney>>;
  focus?: (point: Coordinate) => void;
  select: (plan: JourneyPlan) => void;
  clear?: () => void;
}) {
  const [selected, setSelected] = useState<JourneyPlan>();
  const active = selected && result.plans.includes(selected) ? selected : result.plans[0];
  return (
    <section aria-label="综合导航结果" data-journey-plans={result.plans.length || undefined}
      className="text-sm text-gray-800 [overflow-wrap:anywhere]">
      <div className="flex items-center justify-between gap-2">
        <p role="status" className={result.status === 'truncated' ? 'text-amber-800' : 'font-medium'}>
          {journeyStatus[result.status]}
        </p>
        {clear && result.plans.length > 0 && (
          <button type="button" className="shrink-0 rounded px-2 py-1 text-xs text-blue-700 hover:bg-blue-50" onClick={clear}>
            {webMessage('web.MapContainer.0bc0a46e702c')}
          </button>
        )}
      </div>
      {result.plans.map((plan, i) => (
        <details key={i} open={i === 0}
          className={`mt-2 rounded-lg border p-2 ${active === plan ? 'border-blue-400 bg-blue-50' : 'border-gray-200'}`}>
          <summary className="cursor-pointer font-medium">
            方案 {i + 1} · {Math.ceil(plan.time)} 秒
            <span className="mt-1 block text-xs font-normal">
              切换 {plan.changes} · 换乘 {plan.transfers} · 断口 {plan.breaks} · 特殊操作 {plan.legs.filter(leg => leg.operation).length}
            </span>
          </summary>
          <button type="button" aria-pressed={active === plan}
            className="my-1 rounded border border-blue-600 px-2 py-1 text-xs text-blue-700 aria-pressed:bg-blue-600 aria-pressed:text-white"
            onClick={() => { setSelected(plan); select(plan); }}>
            高亮此路线
          </button>
          <p className="text-xs text-gray-600">
            排序代价 {plan.cost.toFixed(1)} · 起降 {plan.legs.filter(leg => leg.flight).length} 对<br />
            估算步行 {plan.walk.toFixed(1)} 格 · 估算飞行 {plan.flight.toFixed(1)} 格
          </p>
          {plan.legs.map((leg, index) => {
            const label = <>{leg.label}{leg.direction != null && ` · 方向 ${leg.direction}`} · {Math.ceil(leg.distance)} 格 · {leg.seconds.toFixed(1)} 秒</>;
            return (
              <div key={index} className="mt-1 border-t border-gray-200 pt-1 text-xs">
                {focus && leg.coords.length ? (
                  <button type="button" className="py-1 text-left text-blue-700 hover:underline" onClick={() => focus(leg.coords[0])}>
                    {label}{leg.network === 'teleport' && ' · 触发点'}
                  </button>
                ) : label}
                {focus && leg.network === 'teleport' && leg.coords.length > 1 && (
                  <button type="button" className="ml-2 py-1 text-blue-700 hover:underline"
                    onClick={() => focus(leg.coords[leg.coords.length - 1])}>落点</button>
                )}
                {leg.operation && <strong className="block text-amber-800">{leg.operation}</strong>}
              </div>
            );
          })}
        </details>
      ))}
    </section>
  );
}
