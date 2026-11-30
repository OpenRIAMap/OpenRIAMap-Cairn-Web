import L from 'leaflet';
import type {DynmapProjection} from '@/lib/DynmapProjection';
import type {RoadGraphCache} from '@/core/project/roadNetwork';
import {roadDisplayPlan,roadDisplayChains,type RoadDisplaySource,type RoadDisplayGroup,type RoadDisplayPlan,type RoadStroke} from './roadDisplayPlan';
import {setGeometryHaloHidden} from './geometryHalo';

export type RoadRenderInput={uid:string;id:string;main:L.Polyline;hitProxy?:L.Layer;normalPicking:boolean};
type ScreenGroup={group:RoadDisplayGroup;d:string;segments:Array<{a:L.Point;b:L.Point;uid:string}>;bounds:L.Bounds};
type Coverage={upper:ScreenGroup;path:SVGPathElement;exceptions:Array<{point:L.Point;radius:number}>};
const ns='http://www.w3.org/2000/svg';let serial=0;
function svg<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string|number>={}):SVGElementTagNameMap[K]{const e=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))e.setAttribute(key,String(value));return e;}
function roadStyle(path:L.Polyline):RoadStroke{
  const p=path.options as L.PathOptions&{halo?:RoadStroke['halo']};
  return {color:p.color??'#3388ff',weight:p.stroke===false?0:p.weight??3,opacity:p.opacity??1,lineCap:p.lineCap==='butt'||p.lineCap==='square'?p.lineCap:'round',lineJoin:p.lineJoin==='bevel'||p.lineJoin==='miter'?p.lineJoin:'round',dash:Array.isArray(p.dashArray)?p.dashArray:typeof p.dashArray==='string'?p.dashArray.split(/[ ,]+/).filter(Boolean).map(Number):[],dashOffset:Number(p.dashOffset)||0,halo:p.halo};
}
function stroke(path:SVGPathElement,style:RoadStroke,width=style.weight,color=style.color,opacity=style.opacity){
  for(const [key,value]of Object.entries({fill:'none',stroke:color,'stroke-width':width,'stroke-opacity':opacity,'stroke-linecap':style.lineCap,'stroke-linejoin':style.lineJoin,'stroke-dashoffset':style.dashOffset,'vector-effect':'non-scaling-stroke'}))path.setAttribute(key,String(value));
  if(style.dash.length)path.setAttribute('stroke-dasharray',style.dash.join(' '));
}
function pointDistance(p:L.Point,a:L.Point,b:L.Point){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d)):0;return p.distanceTo(L.point(a.x+t*dx,a.y+t*dy));}

/** A disposable display pass. It never mutates source geometry or navigation. */
export class RoadContinuousRenderer{
  private inputs:RoadRenderInput[]=[];private graph?:RoadGraphCache;private disposed=false;private frame=0;
  private svgs:SVGSVGElement[]=[];private hidden=new Map<L.Polyline,string>();private coverage=new Map<string,Coverage[]>();
  private readonly id=`ria-road-continuity-${++serial}`;
  private inputSignature='';private planCache?:{signature:string;graph:RoadGraphCache;plan:RoadDisplayPlan};private drawOrigin=L.point(0,0);private drawZoom=0;private drawCorner?:L.LatLng;private drawAnchor?:L.LatLng;private viewSignature='';
  private waiters=new Set<()=>void>();private committed=false;private zooming=false;private failed=false;
  readonly diagnostics={draws:0,plans:0};
  constructor(private map:L.Map,private projection:DynmapProjection,network:Promise<RoadGraphCache>,private onError:(message:string|null)=>void){
    network.then(graph=>{if(!this.disposed){this.graph=graph;this.schedule();}}).catch(error=>this.fail(error));
    map.on('moveend resize',this.schedule);map.on('zoomstart',this.onZoomStart);map.on('zoomanim',this.onZoomAnimation);map.on('zoom',this.onZoom);map.on('zoomend',this.onZoomEnd);map.getContainer().addEventListener('click',this.interceptClick,true);
  }
  update(inputs:RoadRenderInput[]){
    this.inputs=inputs;
    // Source geometry belongs to the immutable graph/version that owns this
    // renderer. Selection need not serialize every coordinate again.
    const signature=JSON.stringify(inputs.map(input=>[input.uid,input.id,L.stamp(input.main),this.map.hasLayer(input.main),roadStyle(input.main)]));
    const view=JSON.stringify([this.map.getZoom(),this.map.getCenter(),this.map.getSize()]);
    if(signature!==this.inputSignature||view!==this.viewSignature){this.inputSignature=signature;this.schedule();}
  }
  whenReady():Promise<void>{return this.failed||this.committed&&!this.frame?Promise.resolve():new Promise(resolve=>this.waiters.add(resolve));}
  private settle(){this.committed=true;for(const resolve of this.waiters)resolve();this.waiters.clear();}
  private onZoomStart=()=>{this.zooming=true;};
  private onZoomAnimation=(event:L.ZoomAnimEvent)=>this.transform(event.center,event.zoom);
  private onZoom=()=>this.transform(this.map.getCenter(),this.map.getZoom());
  private onZoomEnd=()=>{this.zooming=false;this.onZoom();this.schedule();};
  private transform(center:L.LatLng,zoom:number){
    if(!this.drawCorner)return;
    const scale=this.map.getZoomScale(zoom,this.drawZoom);
    const origin=(this.map as L.Map&{_getNewPixelOrigin:(center:L.LatLng,zoom:number)=>L.Point})._getNewPixelOrigin(center,zoom);
    const offset=this.map.project(this.drawCorner,zoom).subtract(origin);
    for(const root of this.svgs)L.DomUtil.setTransform(root as unknown as HTMLElement,offset,scale);
  }
  private schedule=()=>{if(!this.disposed&&!this.failed&&!this.zooming&&!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;try{this.draw();}catch(error){this.fail(error);}});};
  private restore(){for(const [path,opacity]of this.hidden){const element=path.getElement() as SVGElement|undefined;if(element)element.style.opacity=opacity;setGeometryHaloHidden(path,false);}this.hidden.clear();}
  private clear(){for(const e of this.svgs)e.remove();this.svgs=[];this.coverage.clear();}
  private fail(error:unknown){if(this.disposed)return;this.failed=true;this.clear();this.restore();this.onError(`道路连续显示未能生成，已恢复普通道路显示：${error instanceof Error?error.message:String(error)}`);this.settle();}
  private draw(){
    if(!this.graph||this.disposed||!this.map.getContainer().isConnected||this.zooming)return;
    const active=this.inputs.filter(input=>this.map.hasLayer(input.main)&&input.main.getElement());
    const sources:RoadDisplaySource[]=active.map(input=>({uid:input.uid,id:input.id,pane:input.main.options.pane??'overlayPane',style:roadStyle(input.main)})).filter(s=>s.style.weight>0&&(s.style.opacity>0||Boolean(s.style.halo?.widthPx)));
    const signature=JSON.stringify(sources);if(!this.planCache||this.planCache.graph!==this.graph||this.planCache.signature!==signature){this.planCache={graph:this.graph,signature,plan:roadDisplayPlan(this.graph,sources)};this.diagnostics.plans++;}
    const plan=this.planCache.plan,size=this.map.getSize(),padding=Math.max(size.x,size.y)*.25,origin=this.map.containerPointToLayerPoint(L.point(-padding,-padding));
    const viewport={x:-padding,y:-padding,width:size.x+2*padding,height:size.y+2*padding};
    const project=(p:{x:number;y?:number;z:number})=>this.map.latLngToContainerPoint(this.projection.locationToLatLng(p.x,p.y??-64,p.z));
    const screens:ScreenGroup[]=plan.groups.map(group=>{
      const segments=group.segments.map(segment=>({a:project(segment.a),b:project(segment.b),uid:segment.uid}));
      const bounds=L.bounds(segments.flatMap(segment=>[segment.a,segment.b]));
      const d=roadDisplayChains(group.segments).map(chain=>{const first=project(chain[0].a);return `M${first.x},${first.y}`+chain.map(segment=>{const p=project(segment.b);return `L${p.x},${p.y}`;}).join('');}).join('');
      return {group,d,segments,bounds};
    });
    // Spatial candidates are limited to the viewport, even for continent-long roads.
    const cells=new Map<string,Set<ScreenGroup>>(),span=96,byId=new Map(screens.map(screen=>[screen.group.id,screen]));
    const jointsByGroup=new Map<string,Map<string,typeof plan.joints>>();
    for(const joint of plan.joints)for(const [a,b]of [[joint.first,joint.second],[joint.second,joint.first]]){const others=jointsByGroup.get(a)??new Map<string,typeof plan.joints>();const list=others.get(b)??[];list.push(joint);others.set(b,list);jointsByGroup.set(a,others);}
    const extent=(screen:ScreenGroup)=>{const reach=screen.group.style.weight/2+(screen.group.style.halo?.widthPx??0)+3,left=Math.max(-padding,screen.bounds.min!.x-reach),top=Math.max(-padding,screen.bounds.min!.y-reach);return {x:left,y:top,width:Math.max(1,Math.min(size.x+padding,screen.bounds.max!.x+reach)-left),height:Math.max(1,Math.min(size.y+padding,screen.bounds.max!.y+reach)-top)};};
    const cellKeys=(screen:ScreenGroup)=>{const radius=screen.group.style.weight/2+(screen.group.style.halo?.widthPx??0)+2,keys=new Set<string>();for(const s of screen.segments){const left=Math.max(-padding,Math.min(s.a.x,s.b.x)-radius),right=Math.min(size.x+padding,Math.max(s.a.x,s.b.x)+radius),top=Math.max(-padding,Math.min(s.a.y,s.b.y)-radius),bottom=Math.min(size.y+padding,Math.max(s.a.y,s.b.y)+radius);for(let x=Math.floor(left/span);x<=Math.floor(right/span);x++)for(let y=Math.floor(top/span);y<=Math.floor(bottom/span);y++)keys.add(`${x}:${y}`);}return keys;};
    const keys=new Map(screens.map(screen=>[screen,cellKeys(screen)]));
    for(const screen of screens)for(const key of keys.get(screen)!){const set=cells.get(key)??new Set<ScreenGroup>();set.add(screen);cells.set(key,set);}
    const pending:SVGSVGElement[]=[],byPane=new Map<string,{root:SVGSVGElement;defs:SVGDefsElement}>(),coverage=new Map<string,Coverage[]>();
    for(const screen of screens){
      let pane=byPane.get(screen.group.pane);if(!pane){const root=svg('svg',{width:viewport.width,height:viewport.height,viewBox:`${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}`,'aria-hidden':'true','data-road-continuity':this.id});root.classList.add('leaflet-zoom-animated');Object.assign(root.style,{position:'absolute',pointerEvents:'none',overflow:'hidden'});L.DomUtil.setPosition(root as unknown as HTMLElement,origin);const defs=svg('defs');root.append(defs);pane={root,defs};byPane.set(screen.group.pane,pane);pending.push(root);}
      const candidates=new Set<ScreenGroup>();for(const key of keys.get(screen)!)for(const other of cells.get(key)??[])if(other.group.level>screen.group.level)candidates.add(other);
      const outer=svg('g',{'data-road-group':screen.group.id,'data-road-level':screen.group.level});
      const entries:Coverage[]=[];
      if(candidates.size){
        const mask=svg('mask',{id:`${this.id}-${serial++}-occlusion`,maskUnits:'userSpaceOnUse',...extent(screen)});mask.style.maskType='luminance';mask.append(svg('rect',{...viewport,fill:'white'}));
        for(const upper of candidates){
          const style=upper.group.style,path=svg('path',{d:upper.d});stroke(path,style,style.weight+2*(style.halo?.widthPx??0),'black',1);
          const exceptions=(jointsByGroup.get(screen.group.id)?.get(upper.group.id)??[]).map(j=>{const a=project(j.a),b=project(j.b);return {point:L.point((a.x+b.x)/2,(a.y+b.y)/2),radius:a.distanceTo(b)/2+Math.max(screen.group.style.weight+2*(screen.group.style.halo?.widthPx??0),style.weight+2*(style.halo?.widthPx??0))+1};});
          if(exceptions.length){const except=svg('mask',{id:`${this.id}-${serial++}-connection`,maskUnits:'userSpaceOnUse',...extent(screen)});except.style.maskType='luminance';except.append(svg('rect',{...viewport,fill:'white'}));for(const e of exceptions)except.append(svg('circle',{cx:e.point.x,cy:e.point.y,r:e.radius,fill:'black'}));pane.defs.append(except);path.setAttribute('mask',`url(#${except.id})`);}
          mask.append(path);entries.push({upper,path,exceptions});
        }
        pane.defs.append(mask);outer.setAttribute('mask',`url(#${mask.id})`);
      }
      for(const source of screen.group.sources)coverage.set(source.uid,entries);
      const style=screen.group.style;
      if(style.halo?.widthPx){const halo=svg('path',{d:screen.d,'data-road-halo':'true'});stroke(halo,style,style.weight+2*style.halo.widthPx,style.halo.color,1);
        if(style.dash.length&&style.lineCap==='butt'){
          stroke(halo,style,style.weight,style.halo.color,1);const filter=svg('filter',{id:`${this.id}-${serial++}-dash`,filterUnits:'userSpaceOnUse',...extent(screen)});
          filter.append(svg('feMorphology',{in:'SourceAlpha',operator:'dilate',radius:style.halo.widthPx,result:'expanded'}),svg('feFlood',{'flood-color':style.halo.color,result:'paint'}),svg('feComposite',{in:'paint',in2:'expanded',operator:'in'}));pane.defs.append(filter);halo.setAttribute('filter',`url(#${filter.id})`);
        }
        if(style.halo.cutout){const cut=svg('mask',{id:`${this.id}-${serial++}-halo`,maskUnits:'userSpaceOnUse',...extent(screen)});cut.style.maskType='luminance';cut.append(svg('rect',{...viewport,fill:'white'}));const inner=svg('path',{d:screen.d});stroke(inner,style,style.weight,'black',1);cut.append(inner);
          for(const [otherId,joints]of jointsByGroup.get(screen.group.id)??[]){const other=byId.get(otherId);if(!other)continue;const clip=svg('clipPath',{id:`${this.id}-${serial++}-joint`});
            for(const joint of joints){const a=project(joint.a),b=project(joint.b);clip.append(svg('circle',{cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,r:a.distanceTo(b)/2+Math.max(style.weight+style.halo.widthPx*2,other.group.style.weight+(other.group.style.halo?.widthPx??0)*2)+1}));}pane.defs.append(clip);const opening=svg('path',{d:other.d,'clip-path':`url(#${clip.id})`});stroke(opening,other.group.style,other.group.style.weight,'black',1);cut.append(opening);
          }
          pane.defs.append(cut);halo.setAttribute('mask',`url(#${cut.id})`);}outer.append(halo);
      }
      const ink=svg('path',{d:screen.d,'data-road-ink':'true'});stroke(ink,style);outer.append(ink);pane.root.append(outer);
    }
    // Commit the complete display batch before suppressing its source paint.
    for(const name of byPane.keys())if(!this.map.getPane(name))throw Error(`缺少道路线条绘制层：${name}`);
    for(const [name,pane]of byPane)this.map.getPane(name)!.append(pane.root);
    this.clear();this.restore();this.svgs=pending;this.coverage=coverage;
    this.drawOrigin=this.map.containerPointToLayerPoint(L.point(0,0));
    this.drawZoom=this.map.getZoom();this.drawCorner=this.map.containerPointToLatLng(L.point(-padding,-padding));this.drawAnchor=this.map.containerPointToLatLng(L.point(0,0));
    this.viewSignature=JSON.stringify([this.map.getZoom(),this.map.getCenter(),this.map.getSize()]);this.diagnostics.draws++;
    const managed=new Set(plan.groups.flatMap(g=>g.sources.map(s=>s.uid)));
    for(const input of active)if(managed.has(input.uid)){const element=input.main.getElement()! as SVGElement;this.hidden.set(input.main,element.style.opacity);element.style.opacity='0';setGeometryHaloHidden(input.main,true);}
    this.onError(null);this.settle();
  }
  private interceptClick=(event:MouseEvent)=>{
    const input=this.inputs.find(input=>input.normalPicking&&(input.main.getElement()===event.target||(input.hitProxy instanceof L.Path&&input.hitProxy.getElement()===event.target)));if(!input)return;
    const containerPoint=this.map.mouseEventToContainerPoint(event),p=this.drawAnchor?containerPoint.subtract(this.map.latLngToContainerPoint(this.drawAnchor)).divideBy(this.map.getZoomScale(this.map.getZoom(),this.drawZoom)):this.map.containerPointToLayerPoint(containerPoint).subtract(this.drawOrigin),covered=(this.coverage.get(input.uid)??[]).filter(entry=>{
      if(entry.exceptions.some(e=>e.point.distanceTo(p)<=e.radius))return false;
      try{return entry.path.isPointInStroke(new DOMPoint(p.x,p.y));}catch{return entry.upper.segments.some(s=>pointDistance(p,s.a,s.b)<=(entry.upper.group.style.weight/2+(entry.upper.group.style.halo?.widthPx??0)));}
    }).sort((a,b)=>b.upper.group.level-a.upper.group.level);
    if(!covered.length)return;
    event.stopImmediatePropagation();event.preventDefault();
    const upper=covered[0].upper,segment=upper.segments.reduce((a,b)=>pointDistance(p,a.a,a.b)<pointDistance(p,b.a,b.b)?a:b),source=this.inputs.find(input=>input.uid===segment.uid);
    const target=source?.hitProxy instanceof L.Path?source.hitProxy:source?.main;if(target?.options.interactive)target.fire('click',{originalEvent:event,latlng:this.map.containerPointToLatLng(containerPoint),containerPoint,layerPoint:this.map.containerPointToLayerPoint(containerPoint)});
  };
  dispose(){this.disposed=true;if(this.frame)cancelAnimationFrame(this.frame);this.map.off('moveend resize',this.schedule);this.map.off('zoomstart',this.onZoomStart);this.map.off('zoomanim',this.onZoomAnimation);this.map.off('zoom',this.onZoom);this.map.off('zoomend',this.onZoomEnd);this.map.getContainer().removeEventListener('click',this.interceptClick,true);this.clear();this.restore();this.settle();}
}
