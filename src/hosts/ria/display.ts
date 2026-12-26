import {resolveConfigRuntimeRule,resolveConfigRuntimeCardOverride} from '../../components/Rules/configRuntime/configPackageAdapter';
import type {FeatureRecord,RenderContext} from '../../components/Rules/rendering/renderPrimitives';
import type {FeatureStore} from '../../components/Rules/data/featureStore';
import type {ConfigPackageV3} from '../../core/foundation/types';
import type {Feature,SymbolSpec,XY} from '../../core/display';

/** Optional development adapter. Resolve callbacks locally, never attach the store to a portable plan. */
export function riaDisplayFeature(config:ConfigPackageV3,record:FeatureRecord,ctx:RenderContext,
  store:FeatureStore,authorOffset?:XY,card?:Feature['card']):Feature|undefined {
  const rule=resolveConfigRuntimeRule(config,record,ctx,null,store);
  if(!rule?.display)return;
  const {point,label}=rule.symbol;
  const marker=typeof point==='function'?point(record,ctx,store):point;
  const l=typeof label==='function'?label(record,ctx,store):label;
  const text=typeof l?.textFrom==='function'?l.textFrom(record,ctx,store):record.featureInfo?.[l?.textFrom??'Name'];
  let symbol:SymbolSpec|undefined;
  if(marker?.kind==='icon'&&marker.iconSize){
    const [w,h]=marker.iconSize;
    symbol={key:marker.iconUrl||marker.iconUrlFrom||rule.name,size:[w,h],
      anchor:marker.iconAnchor??[w/2,h/2],status:marker.iconUrl?'ready':'pending'};
  }
  const asset=marker&&'assetStatus' in marker?marker.assetStatus:undefined;
  const override=resolveConfigRuntimeCardOverride(config,record);
  return {uid:record.uid,type:record.type,worldId:ctx.worldId,meta:{Class:record.meta.Class},
    rule:{name:rule.name,display:rule.display,eligible:rule.visible?.(record,ctx,store)},
    geometry:record.multipartGeometry??record.p3??record.coords3,
    card:card??{title:String(record.featureInfo?.Name??record.uid),fields:override?{override:JSON.stringify(override)}:{}},
    assetState:asset==='pending'?'pending':asset==='failure'?'fallback':undefined,
    symbol,label:l?.enabled?{text:String(text??''),placement:l.placement,candidatePlacement:l.candidatePlacement,
      offset:authorOffset??{x:l.offsetX??0,y:l.offsetY??0},screenOffsets:l.screenOffsets,declutter:l.declutter}:undefined};
}

type Mode='off'|'hint'|'strict';
/** Compare data only. No handler registration, drawing, or promotion of candidate state. */
export function compareDisplay<T>(mode:Mode,reference:T,candidate:()=>T){
  if(mode==='off')return {checked:false,passed:true,differences:[] as string[]};
  const differences:string[]=[];
  function visit(a:unknown,b:unknown,path:string){
    if(a===b||differences.length>=32)return;
    if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
      for(const key of new Set([...Object.keys(a),...Object.keys(b)]))
        visit((a as Record<string,unknown>)[key],(b as Record<string,unknown>)[key],path+'/'+key);
    }else differences.push(path||'/');
  }
  try{visit(reference,candidate(),'');}catch{differences.push('candidate-unavailable');}
  return {checked:true,passed:mode==='hint'||differences.length===0,differences};
}
