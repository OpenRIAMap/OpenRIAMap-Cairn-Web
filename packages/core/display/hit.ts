import type {FeatureDisplayPlan} from '../../../src/core/display/displayTypes';
import type {Rect,XY} from '../../../src/core/display/solver';
export type Footprint =
  | {kind:'rect'; rect:Rect}
  | {kind:'circle'; center:XY; radius:number}
  | {kind:'line'; points:XY[]; tolerance:number}
  | {kind:'polygon'; rings:XY[][]};
export type Target={uid:string;layerId:string;part:'label'|'symbol'|'geometry';shape:Footprint};
export type Hit=Omit<Target,'shape'>;
export const finitePoint=(p:XY)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const extent=(n:number)=>Number.isFinite(n)&&n>=0;
export function validShape(s:Footprint) {
  switch(s?.kind) {
    case 'rect':return finitePoint(s.rect)&&extent(s.rect.w)&&extent(s.rect.h);
    case 'circle':return finitePoint(s.center)&&extent(s.radius);
    case 'line':return extent(s.tolerance)&&s.points.length>=2&&s.points.every(finitePoint);
    case 'polygon':return s.rings.length>0&&s.rings.every(r=>r.length>=3&&r.every(finitePoint));
    default:return false;
  }
}
function distance(p:XY,a:XY,b:XY){
  const x=b.x-a.x,y=b.y-a.y;
  const k=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
  return Math.hypot(p.x-a.x-k*x,p.y-a.y-k*y);
}
export function contains(s:Footprint,p:XY){
  switch(s.kind){
    case 'rect':return p.x>=s.rect.x&&p.y>=s.rect.y&&p.x<=s.rect.x+s.rect.w&&p.y<=s.rect.y+s.rect.h;
    case 'circle':return Math.hypot(p.x-s.center.x,p.y-s.center.y)<=s.radius;
    case 'line':return s.points.some((b,i)=>i>0&&distance(p,s.points[i-1],b)<=s.tolerance);
    case 'polygon':{
      let inside=false;
      for(const ring of s.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const a=ring[j],b=ring[i];
        if(distance(p,a,b)===0)return true;
        if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
      }
      return inside;
    }
  }
}
/** Targets are already in paint order. Multiple parts produce one hit per feature. */
export function hits(targets:readonly Target[],p:XY):Hit[]{
  const seen=new Set<string>(),out:Hit[]=[];
  for(let i=targets.length-1;i>=0;i--){
    const {uid,layerId,part,shape}=targets[i];
    if(!seen.has(uid)&&contains(shape,p)){seen.add(uid);out.push({uid,layerId,part});}
  }
  return out;
}

export function hitTolerance(displayPlan?: FeatureDisplayPlan | null): number {
  const value = Number(displayPlan?.geometry?.hitTolerancePx);
  return Number.isFinite(value) ? Math.min(80, Math.max(0, value)) : 0;
}


export function pathHitStyle(type:string, visibleWeight:number, tolerance:number, targets?:{boundary?:boolean; interior?:boolean}){
  return {
    weight:Math.max(1,visibleWeight+tolerance*2),
    ...(type==='Polygon'&&targets&&(targets.boundary!==undefined||targets.interior!==undefined)?
      {stroke:Boolean(targets.boundary),fill:Boolean(targets.interior)}:{}),
  };
}
