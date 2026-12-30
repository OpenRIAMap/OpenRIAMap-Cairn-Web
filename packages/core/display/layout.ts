import type {Result} from '../../../src/core/foundation/diagnostics';
import {permitted,reply,text,type Binding} from './operation';
import {copyData,identity,validFeature,validView,viewOf,type DisplayPlan,type View} from './rules';
import {createSolver,DEFAULT_LABEL_LAYOUT_PARAMS,type SolverRequest,type SolverLabel,type XY,type Measured,
  type Projection,type AvoidRectPx} from '../../../src/core/display/solver';
import {LabelPlacementCache,type PlacementHistory} from '../../../src/core/display/labelPlacementCache';
import {iconBoundsAtAnchor,symbolRect,type SymbolCollisionBounds} from '../../../src/core/display/labelPlacement';
import {mergeDisplayCollisionIntoDeclutter} from '../../../src/core/display/labelCollision';
import {finitePoint,hitTolerance,hits,validShape,type Target,type Footprint} from './hit';

export interface Measurement {
  uid:string; anchor:XY; candidates?:XY[]; glyphs?:{text:string;size:Measured}[];
  geometry?:Footprint[]; symbol?:SymbolCollisionBounds;
}
export interface Measures extends View {
  projectionRef:string; fontRef:string; measurementRef?:string; viewport:XY; items:Measurement[];
  obstacles?:AvoidRectPx[]; cancelled?:()=>boolean;
}
export type Prior={basis:string; history:PlacementHistory};
export type Decision=Pick<Target,'uid'|'layerId'|'part'>;
export interface Placement {
  accepted:Decision[]; rejected:(Decision&{reason:string})[];
  format:'display.placement/1'; frame:number; next:Prior; labels:SolverLabel<XY>[];
  frameRef:string; viewRef:string; projectionRef:string; fontRef:string; measurementRef:string;
  drawn:string[]; targets:Target[];
}
/** Wire names for S01. Reuse the existing collections instead of duplicating
 * hit shapes and placement history in every frame. */
export function placementPayload({targets,next,...frame}:Placement){
  return {...frame,hits:targets,nextState:next};
}
type Request=SolverRequest<XY,XY,never>;
class Pending extends Error {
  constructor(readonly item:string){super('MEASUREMENT_PENDING');}
}
const pending=(item='measurements'):never=>{throw new Pending(item);};
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const positive=(n:number)=>Number.isFinite(n)&&n>0;
function within(z:number,min?:number,max?:number){
  return (min===undefined||z>=min)&&(max===undefined||z<=max);
}

/** Already projected, already measured. Hosts requesting curved text use createSolver with
 * their path metric ports. A missing port never substitutes a guessed glyph width. */
function solve(plans:DisplayPlan[],m:Measures,history:PlacementHistory|undefined) {
  const cache=new LabelPlacementCache(()=>0,history);
  const items=new Map(m.items.map(item=>[item.uid,item]));
  if(items.size!==m.items.length)pending();
  const requests:Request[]=[],geometryPaint=new Set<string>(),symbolPaint=new Set<string>(),avoidRectsPx=[...(m.obstacles??[])];
  if(avoidRectsPx.some(rect=>!validShape({kind:'rect',rect})))pending();
  const parts=new Map<string,Target[]>();
  for(const {visible,feature,style,layer,interactive,placeholder} of plans){
    if(!visible)continue;
    const {uid,label,symbol}=feature;
    const item=items.get(uid)??pending(uid);
    if(!finitePoint(item.anchor)||item.candidates?.some(p=>!finitePoint(p)))pending();
    const targets:Target[]=[];
    parts.set(uid,targets);
    const v=style.visibility;

    if(within(m.zoom,v.geometryMinZoom,v.geometryMaxZoom)){
      if(feature.type!=='Points' && style.geometry.render!=='none' && !item.geometry?.length)pending();
      for(const shape of item.geometry??[]){
        if(!validShape(shape))pending();
        geometryPaint.add(uid);
        if(interactive&&style.geometry.interactive!==false)targets.push({uid,layerId:layer.id,part:'geometry',shape});
      }
    }
    if(placeholder)pending(uid+'/asset');
    let bounds:SymbolCollisionBounds|undefined;
    if(style.symbol.enabled&&within(m.zoom,v.symbolMinZoom,v.symbolMaxZoom)){
      if(feature.type==='Points'&&!symbol&&!item.symbol&&!item.geometry?.length)pending();
      if(symbol){
        const [w,h]=symbol.size,[x,y]=symbol.anchor;
        bounds={radius:0,offsetX:0,offsetY:0,box:{x:-x,y:-y,w,h}};
      }else bounds=item.symbol;
      if(bounds){
        const rect=symbolRect(item.anchor,bounds);
        const tolerance=hitTolerance(style);
        const hitRect=symbol ? iconBoundsAtAnchor(item.anchor,symbol.size,symbol.anchor,tolerance)
          : {x:rect.x-tolerance,y:rect.y-tolerance,w:rect.w+tolerance*2,h:rect.h+tolerance*2};
        if(!validShape({kind:'rect',rect})||!positive(rect.w)||!positive(rect.h))pending();
        symbolPaint.add(uid);
        avoidRectsPx.push({...rect,ownerUid:uid,collisionSource:'symbol',pointVisibleRect:rect});
        if(interactive&&style.symbol.clickable!==false)targets.push({uid,layerId:layer.id,part:'symbol',
          shape:bounds.box?{kind:'rect',rect:hitRect}:{kind:'circle',center:{x:rect.x+rect.w/2,y:rect.y+rect.h/2},radius:bounds.radius+tolerance}});
      }
    }

    if(label?.text&&style.label.enabled&&within(m.zoom,v.labelMinZoom,v.labelMaxZoom)){
      const c=style.collision;
      requests.push({id:uid,featureUid:uid,worldId:feature.worldId,anchorLatLng:item.anchor,
        anchorCandidatesLatLng:item.candidates,ownSymbolBounds:bounds,text:label.text,placement:label.placement,
        screenOffsets:label.screenOffsets,offsetX:label.offset?.x,offsetY:label.offset?.y,
        candidatePlacement:label.candidatePlacement,geometrySignature:JSON.stringify([feature.geometry,label,symbol,style]),
        collisionBoundsAdjustment:c.boundsAdjustment,
        declutter:mergeDisplayCollisionIntoDeclutter(label.declutter??{},style)!});
    }
  }
  const unsupported=()=>pending();
  const solver=createSolver<XY,XY,Projection<XY,XY>,never>({
    point:(x,y)=>({x,y}),params:()=>DEFAULT_LABEL_LAYOUT_PARAMS,noteIntersection:()=>{},getDefaultLabelPlacementCache:()=>cache,
    measureRequest:(req,text=req.text)=>{
      const size=items.get(req.id)?.glyphs?.find(g=>g.text===text)?.size;
      return size&&positive(size.w)&&positive(size.h)?size:pending(req.id+'/glyphs');
    },
    usesScriptAwareGlyphs:unsupported,isMostlyCjkText:unsupported,buildCjkGlyphPathApproxMetricsResult:unsupported,
    buildTextPathApproxMetrics:unsupported,buildLineTextRepositionCandidates:unsupported,resolveLineTextViewportRect:unsupported,
  });
  const labels=solver.layoutLabelsOnMap({getSize:()=>m.viewport,getZoom:()=>m.zoom,latLngToContainerPoint:p=>p},
    requests,{avoidRectsPx});
  const byId=new Map(labels.map(l=>[l.id,l])),targets:Target[]=[];
  const accepted:Decision[]=[],rejected:Placement['rejected']=[],painted=new Set<string>();
  for(const {feature,layer,interactive,visible,style} of plans){
    const {uid}=feature,label=byId.get(uid),v=style.visibility;
    const skip=!layer.visible?'layer-off':!visible?'ineligible':undefined;
    function decide(part:Target['part'],shown:boolean,reason:string){
      const key={uid,layerId:layer.id,part};
      if(shown){accepted.push(key);painted.add(uid);}
      else rejected.push({...key,reason:skip??reason});
    }
    decide('geometry',geometryPaint.has(uid),!within(m.zoom,v.geometryMinZoom,v.geometryMaxZoom)?'zoom':'absent');
    decide('symbol',symbolPaint.has(uid)&&!label?.hideSymbol,
      !style.symbol.enabled?'disabled':!within(m.zoom,v.symbolMinZoom,v.symbolMaxZoom)?'zoom':
        label?.hideSymbol?'collision':'absent');
    decide('label',!!label&&!label.hidden,
      !feature.label?.text?'absent':!style.label.enabled?'disabled':!within(m.zoom,v.labelMinZoom,v.labelMaxZoom)?'zoom':
        label?.hiddenReason||'collision');
    for(const target of parts.get(uid)??[])if(target.part!=='symbol'||!label?.hideSymbol)targets.push(target);
    if(label&&!label.hidden&&interactive&&label.labelRect)
      targets.push({uid,layerId:layer.id,part:'label',shape:{kind:'rect',rect:label.labelRect}});
  }
  return {accepted,rejected,drawn:plans.map(p=>p.feature.uid).filter(id=>painted.has(id)),labels,targets,history:cache.snapshot()};
}

// Handles are local to a live layout. A worker restarted with the same counters
// must not interpret a previously serialized frame as one of its own.
const realm=Math.random().toString(36).slice(2);
let serial=0;
export function createLayout(binding:Binding) {
  const owner=[realm,binding.context.instanceId,binding.context.generation,++serial].join('/');
  type Active=Pick<Placement,'frame'|'frameRef'|'viewRef'|'measurementRef'|'projectionRef'|'fontRef'|'targets'>&{basis:string};
  let frame=0,active:Active|undefined,closed=false;
  const release=()=>{active=undefined;closed=true;};
  const detach=binding.context.onDispose(release);
  const result=(op:string)=>reply('display.layout',op,binding.contextRef,binding.worldId);
  function layout(input:readonly DisplayPlan[],m:Measures,prior?:Prior):Result<Placement>{
    const r=result('layout'),mismatch=()=>r.fail('LAYOUT_CONTEXT_MISMATCH');
    if(closed||!permitted(binding,'display.layout.layout')||!Array.isArray(input)||!validView(m))return mismatch();
    if(m.cancelled?.())return r.fail('CANCELLED');
    if(!text(m.fontRef)||!text(m.projectionRef)||!positive(m.viewport?.x)||!positive(m.viewport?.y)||
       !Array.isArray(m.items)||(m.measurementRef!==undefined&&!text(m.measurementRef)))return r.missing('MEASUREMENT_PENDING',['viewport','fontRef','projectionRef','items']);
    const id=identity(binding),view=viewOf(m);
    const basis=JSON.stringify([owner,id,view,m.projectionRef,m.fontRef,m.viewport.x,m.viewport.y]);
    if(prior&&(prior.basis!==basis||!Array.isArray(prior.history?.entries)||!Array.isArray(prior.history.failures)))return mismatch();
    const start=frame;
    try{
      const unique=new Map<string,DisplayPlan>();
      for(const p of input){
        if(p?.format!=='display.plan/1'||p.projectId!==id.projectId||p.contextRef!==id.contextRef||
          p.worldId!==id.worldId||!validFeature(p.feature)||p.feature.worldId!==id.worldId||!same(viewOf(p.view),view)||
          !p.style||!p.layer||!Number.isFinite(p.layer.order))return mismatch();
        const prev=unique.get(p.feature.uid);
        if(prev&&!same(prev,p))return mismatch();
        unique.set(p.feature.uid,p);
      }
      const plans=copyData([...unique.values()]).sort((a,b)=>a.layer.order-b.layer.order);
      const {history,...data}=solve(plans,m,prior?.history);
      if(m.cancelled?.()||closed||start!==frame)return r.fail('CANCELLED');
      const frameRef=owner+'/'+(frame+1);
      const placed=copyData<Placement>({format:'display.placement/1',frame:frame+1,frameRef,
        viewRef:m.viewRef,projectionRef:m.projectionRef,fontRef:m.fontRef,measurementRef:m.measurementRef??frameRef,
        next:{basis,history},...data});
      active={frame:placed.frame,frameRef,basis,viewRef:placed.viewRef,measurementRef:placed.measurementRef,
        projectionRef:placed.projectionRef,fontRef:placed.fontRef,targets:copyData(placed.targets)};
      frame++;
      return r.ok(placed);
    }catch(e){
      return e instanceof Pending?r.missing(e.message,[e.item]):mismatch();
    }
  }
  function hit(placement:Placement,pointPx:XY):Result<import('./hit').Hit[]>{
    const r=result('hit');
    if(closed||!active||!permitted(binding,'display.layout.hit')||placement?.frame!==active.frame||
       placement.frameRef!==active.frameRef||placement.measurementRef!==active.measurementRef||
       placement.viewRef!==active.viewRef||placement.projectionRef!==active.projectionRef||placement.fontRef!==active.fontRef||
       placement.next?.basis!==active.basis||!finitePoint(pointPx))return r.fail('LAYOUT_CONTEXT_MISMATCH');
    return r.ok(hits(active.targets,pointPx));
  }
  return {layout,hit,dispose(){detach();release();}};
}
