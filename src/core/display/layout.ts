import type {Result} from '../foundation/diagnostics';
import {permitted,reply,text,type Binding} from './operation';
import {copyData,identity,validFeature,validView,viewOf,type DisplayPlan,type View} from './rules';
import {createSolver,DEFAULT_LABEL_LAYOUT_PARAMS,type SolverRequest,type SolverLabel,type XY,type Measured,
  type Projection,type AvoidRectPx} from './solver';
import {LabelPlacementCache,type PlacementHistory} from './labelPlacementCache';
import {symbolRect,type SymbolCollisionBounds} from './labelPlacement';
import {finitePoint,hits,validShape,type Target,type Footprint} from './hit';

export interface Measurement {
  uid:string; anchor:XY; candidates?:XY[]; glyphs?:{text:string;size:Measured}[];
  geometry?:Footprint[]; symbol?:SymbolCollisionBounds;
}
export interface Measures extends View {
  projectionRef:string; fontRef:string; viewport:XY; items:Measurement[];
  obstacles?:AvoidRectPx[]; cancelled?:()=>boolean;
}
export type Prior={basis:string; history:PlacementHistory};
export interface Placement {
  format:'display.placement/1'; frame:number; next:Prior; labels:SolverLabel<XY>[];
  drawn:string[]; targets:Target[];
}
type Request=SolverRequest<XY,XY,never>;
const pending=():never=>{throw new Error('MEASUREMENT_PENDING');};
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
  const requests:Request[]=[],drawn:string[]=[],avoidRectsPx=[...(m.obstacles??[])];
  if(avoidRectsPx.some(rect=>!validShape({kind:'rect',rect})))pending();
  const parts=new Map<string,Target[]>();
  for(const {visible,feature,style,layer,interactive,placeholder} of plans){
    if(!visible)continue;
    const {uid,label,symbol}=feature;
    const item=items.get(uid)??pending();
    if(!finitePoint(item.anchor)||item.candidates?.some(p=>!finitePoint(p)))pending();
    const targets:Target[]=[];
    parts.set(uid,targets);
    const v=style.visibility;
    let paint=false;
    if(within(m.zoom,v.geometryMinZoom,v.geometryMaxZoom)){
      for(const shape of item.geometry??[]){
        if(!validShape(shape))pending();
        paint=true;
        if(interactive&&style.geometry.interactive!==false)targets.push({uid,layerId:layer.id,part:'geometry',shape});
      }
    }
    let bounds:SymbolCollisionBounds|undefined;
    if(style.symbol.enabled&&within(m.zoom,v.symbolMinZoom,v.symbolMaxZoom)){
      if(placeholder)pending();
      if(symbol){
        const [w,h]=symbol.size,[x,y]=symbol.anchor;
        bounds={radius:0,offsetX:0,offsetY:0,box:{x:-x,y:-y,w,h}};
      }else bounds=item.symbol;
      if(bounds){
        const rect=symbolRect(item.anchor,bounds);
        if(!validShape({kind:'rect',rect})||!positive(rect.w)||!positive(rect.h))pending();
        paint=true;
        avoidRectsPx.push({...rect,ownerUid:uid,collisionSource:'symbol',pointVisibleRect:rect});
        if(interactive&&style.symbol.clickable!==false)targets.push({uid,layerId:layer.id,part:'symbol',
          shape:bounds.box?{kind:'rect',rect}:{kind:'circle',center:{x:rect.x+rect.w/2,y:rect.y+rect.h/2},radius:bounds.radius}});
      }
    }
    if(paint)drawn.push(uid);
    if(label?.text&&style.label.enabled&&within(m.zoom,v.labelMinZoom,v.labelMaxZoom)){
      const {collision:c,density:d}=style;
      requests.push({id:uid,featureUid:uid,worldId:feature.worldId,anchorLatLng:item.anchor,
        anchorCandidatesLatLng:item.candidates,ownSymbolBounds:bounds,text:label.text,placement:label.placement,
        screenOffsets:label.screenOffsets,offsetX:label.offset?.x,offsetY:label.offset?.y,
        candidatePlacement:label.candidatePlacement,geometrySignature:JSON.stringify([feature.geometry,label,symbol,style]),
        collisionBoundsAdjustment:c.boundsAdjustment,
        declutter:{densityEnabled:d.enabled,densityGridSizePx:d.gridSizePx,densityMaxLabelsPerGrid:d.maxLabelsPerGrid,
          densityPreserveRequired:d.preserveRequired,densityPreserveSelected:d.preserveSelected,
          collisionAllowOverlap:c.allowOverlap,collisionBlocks:c.blocks,collisionCollideWith:c.collideWith,
          collisionGroup:c.group,placementCacheEnabled:style.stability.enabled,...label.declutter,
          priority:c.priority,collisionRole:c.role,allowHide:c.allowHide,hidePolicy:c.hidePolicy}});
    }
  }
  const solver=createSolver<XY,XY,Projection<XY,XY>,never>({
    point:(x,y)=>({x,y}),params:()=>DEFAULT_LABEL_LAYOUT_PARAMS,noteIntersection:()=>{},getDefaultLabelPlacementCache:()=>cache,
    measureRequest:(req,text=req.text)=>{
      const size=items.get(req.id)?.glyphs?.find(g=>g.text===text)?.size;
      return size&&positive(size.w)&&positive(size.h)?size:pending();
    },
    usesScriptAwareGlyphs:pending,isMostlyCjkText:pending,buildCjkGlyphPathApproxMetricsResult:pending,
    buildTextPathApproxMetrics:pending,buildLineTextRepositionCandidates:pending,resolveLineTextViewportRect:pending,
  });
  const labels=solver.layoutLabelsOnMap({getSize:()=>m.viewport,getZoom:()=>m.zoom,latLngToContainerPoint:p=>p},
    requests,{avoidRectsPx});
  const byId=new Map(labels.map(l=>[l.id,l])),targets:Target[]=[];
  const painted=new Set(drawn);
  for(const {feature:{uid},layer,interactive} of plans){
    const label=byId.get(uid);
    const shapes=parts.get(uid)??[];
    for(const target of shapes)if(target.part!=='symbol'||!label?.hideSymbol)targets.push(target);
    if(label&&!label.hidden){
      painted.add(uid);
      if(interactive&&label.labelRect)targets.push({uid,layerId:layer.id,part:'label',shape:{kind:'rect',rect:label.labelRect}});
    }
  }
  return {drawn:plans.map(p=>p.feature.uid).filter(id=>painted.has(id)),labels,targets,history:cache.snapshot()};
}

export function createLayout(binding:Binding) {
  let frame=0,active:Placement|undefined,closed=false;
  const release=()=>{active=undefined;closed=true;};
  const detach=binding.context.onDispose(release);
  const result=(op:string)=>reply('display.layout',op,binding.contextRef,binding.worldId);
  function layout(input:readonly DisplayPlan[],m:Measures,prior?:Prior):Result<Placement>{
    const r=result('layout'),mismatch=()=>r.fail('LAYOUT_CONTEXT_MISMATCH');
    if(closed||!permitted(binding,'display.layout.layout')||!Array.isArray(input)||!validView(m))return mismatch();
    if(m.cancelled?.())return r.fail('CANCELLED');
    if(!text(m.fontRef)||!text(m.projectionRef)||!positive(m.viewport?.x)||!positive(m.viewport?.y)||
       !Array.isArray(m.items))return r.missing('MEASUREMENT_PENDING',['viewport','fontRef','projectionRef','items']);
    const id=identity(binding),view=viewOf(m);
    const basis=JSON.stringify([id,view,m.projectionRef,m.fontRef,m.viewport.x,m.viewport.y]);
    if(prior&&prior.basis!==basis)return mismatch();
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
      const placed=copyData<Placement>({format:'display.placement/1',frame:frame+1,next:{basis,history},...data});
      active=copyData(placed);
      frame++;
      return r.ok(placed);
    }catch(e){
      return e instanceof Error&&e.message==='MEASUREMENT_PENDING'?r.missing(e.message,['measurements']):mismatch();
    }
  }
  function hit(placement:Placement,pointPx:XY):Result<import('./hit').Hit[]>{
    const r=result('hit');
    if(closed||!active||!permitted(binding,'display.layout.hit')||placement?.frame!==active.frame||
       placement.next?.basis!==active.next.basis||!finitePoint(pointPx))return r.fail('LAYOUT_CONTEXT_MISMATCH');
    return r.ok(hits(active.targets,pointPx));
  }
  return {layout,hit,dispose(){detach();release();}};
}
