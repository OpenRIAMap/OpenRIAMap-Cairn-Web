import type {Result} from '../../../src/core/foundation/diagnostics';
import {permitted,reply,text,type Binding} from './operation';
import {floorVisible,type FloorMembership} from '../../../src/core/display/eligibility';
import {resolveFeatureDisplayPlan,shouldRenderByDisplayPlan,type ResolveFeatureDisplayPlanOptions} from './displayRuleResolver';
import type {DisplayGeoType,FeatureDisplayPlan,FeatureDisplayRuleDraft} from '../../../src/core/display/displayTypes';
import type {LabelDeclutterConfig,XY} from '../../../src/core/display/solver';
import type {LabelPlacement} from '../../../src/core/display/labelPlacement';
import type {tradeRows} from './trade';

export type Layer = {id:string; order:number; visible:boolean; interactive:boolean};
export type LayerBinding = {worldId:string; layers:readonly Layer[]};
export type View = {
  viewRef:string; galleryRef:string; zoom:number; mode:'browse'|'capture'|'review'|'temporary';
  activeHost?:string; selector?:string;
};
export type State = View & ResolveFeatureDisplayPlanOptions & {layer:Layer; cancelled?:()=>boolean};
export type SymbolSpec = {
  key:string; size:[number,number]; anchor:[number,number]; status:'ready'|'pending'|'missing';
};
export type Feature = {
  uid:string; worldId:string; type:DisplayGeoType; meta:{Class:string};
  geometry:unknown; member?:FloorMembership;
  rule:{name:string; display:FeatureDisplayRuleDraft; eligible?:boolean; match?:{Class?:string;Type?:DisplayGeoType}};
  label?:{text:string; placement:LabelPlacement; offset?:XY; declutter?:Omit<LabelDeclutterConfig,'abbrev'>;
    candidatePlacement?:'aroundAnchor'|'relativeToPlacement'; screenOffsets?:boolean};
  assetState?:'pending'|'fallback';
  symbol?:SymbolSpec;
  card?:{title:string; fields?:Record<string,string>; trades?:ReturnType<typeof tradeRows>};
};
export type Identity = {contextRef:string; projectId:string; worldId:string};
export type DisplayPlan = Identity & {
  format:'display.plan/1'; view:View; layer:Layer; feature:Feature; style:FeatureDisplayPlan;
  visible:boolean; placeholder:boolean; interactive:boolean;
};
export function identity({context,contextRef,worldId}:Binding):Identity {
  return {contextRef,projectId:context.projectId,worldId};
}
export function viewOf({viewRef,galleryRef,zoom,mode,activeHost,selector}:View):View {
  return {viewRef,galleryRef,zoom,mode,activeHost,selector};
}
export function validView(v:View){
  return !!v && text(v.viewRef) && text(v.galleryRef) && Number.isFinite(v.zoom) &&
    ['browse','capture','review','temporary'].includes(v.mode);
}
const validLayer=(layer:Layer)=>!!layer && text(layer.id) && Number.isFinite(layer.order) &&
  typeof layer.visible==='boolean' && typeof layer.interactive==='boolean';
export function validFeature(f:Feature) {
  return !!f && text(f.uid) && text(f.meta?.Class) && ['Points','Polyline','Polygon'].includes(f.type) &&
    f.geometry!=null && text(f.rule?.name) && !!f.rule.display && typeof f.rule.display==='object' && !Array.isArray(f.rule.display) &&
    (!f.symbol || (text(f.symbol.key) && ['ready','pending','missing'].includes(f.symbol.status) &&
      f.symbol.size?.length===2 && f.symbol.size.every(n=>Number.isFinite(n)&&n>0) &&
      f.symbol.anchor?.length===2 && f.symbol.anchor.every(Number.isFinite))) &&
    (!f.label || (typeof f.label.text==='string' && ['center','near','N','S','E','W','NE','SE','NW','SW','aboveLine','belowLine'].includes(f.label.placement) &&
      (!f.label.offset || (Number.isFinite(f.label.offset.x)&&Number.isFinite(f.label.offset.y)))));
}

// Detach materialized data from host caches. Never export a function or an invalid number.
export function copyData<T>(value:T):T {
  return JSON.parse(JSON.stringify(value,(_key,v)=>{
    if(typeof v==='function'||typeof v==='symbol'||(typeof v==='number'&&!Number.isFinite(v))||
      (v && typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null))
      throw new Error('RULE_INPUT_MISSING');
    return v;
  }));
}
export function createRules(binding:Binding){
  const result=(op:string)=>reply('display.rules',op,binding.contextRef,binding.worldId);
  function describeLayer(source:LayerBinding,layerId:string):Result<Layer> {
    const r=result('describeLayer');
    if(!permitted(binding,'display.rules.describeLayer')||source?.worldId!==binding.worldId||
       !Array.isArray(source.layers))return r.fail('RULE_INPUT_MISSING');
    const layers=source.layers.filter(l=>l?.id===layerId);
    if(layers.length!==1||!validLayer(layers[0]))return r.fail('RULE_INPUT_MISSING');
    const {id,order,visible,interactive}=layers[0];
    return r.ok({id,order,visible,interactive});
  }
  function describeFeature(feature:Feature,state:State):Result<DisplayPlan> {
    const r=result('describeFeature');
    if(state?.cancelled?.())return r.fail('CANCELLED');
    try {
      if(!permitted(binding,'display.rules.describeFeature')||!validView(state)||!validLayer(state.layer)||
         !validFeature(feature)||feature.worldId!==binding.worldId)return r.fail('RULE_INPUT_MISSING');
      const {rule,member}=feature;
      const ctx={zoomLevel:state.zoom,inFloorView:!!state.activeHost};
      const style=resolveFeatureDisplayPlan(feature,rule,ctx,undefined,state);
      const visible=state.layer.visible && rule.eligible!==false &&
        (!rule.match?.Class || rule.match.Class===feature.meta.Class) && (!rule.match?.Type || rule.match.Type===feature.type) &&
        (!style.visibility.requireSelected || !!state.selected) &&
        (!member || floorVisible(member,state.activeHost,state.selector)) &&
        shouldRenderByDisplayPlan(style,ctx,{applyModeGate:true});
      const placeholder=feature.assetState==='pending'||(!!feature.symbol && feature.symbol.status!=='ready');
      const plan=copyData<DisplayPlan>({...identity(binding),format:'display.plan/1',view:viewOf(state),
        layer:state.layer,feature,style,visible,placeholder,interactive:visible&&state.layer.interactive});
      if(state.cancelled?.()||binding.context.disposed)return r.fail('CANCELLED');
      return placeholder&&visible ? r.limited(plan,'MEASUREMENT_PENDING') : r.ok(plan);
    } catch {return r.fail('RULE_INPUT_MISSING');}
  }
  return {describeLayer,describeFeature};
}
