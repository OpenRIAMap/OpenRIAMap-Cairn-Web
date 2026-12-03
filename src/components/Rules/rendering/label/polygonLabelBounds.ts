type Point={x:number;y:number};
type Rect={x:number;y:number;w:number;h:number};
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function inside(point:Point,edges:Edge[]):boolean{
  let hit=false;
  for(const {a,b} of edges){
    if(Math.abs(cross(a,b,point))<1e-6&&point.x>=Math.min(a.x,b.x)-1e-6&&point.x<=Math.max(a.x,b.x)+1e-6&&point.y>=Math.min(a.y,b.y)-1e-6&&point.y<=Math.max(a.y,b.y)+1e-6)return true;
    if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)hit=!hit;
  }
  return hit;
}
function crosses(a:Point,b:Point,c:Point,d:Point){return cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8;}
type Edge={a:Point;b:Point;left:number;right:number;top:number;bottom:number};
type Ring={edges:Edge[];bands:Edge[][];top:number;step:number;left:number;right:number;bottom:number};
const EPS=1e-6;
function prepare(points:Point[]):Ring{
  const edges=points.map((b,i)=>{const a=points[(i+points.length-1)%points.length];return {a,b,left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y)};});
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const p of points){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);}
  const count=edges.length>=16&&Number.isFinite(top)&&bottom>top?Math.min(64,Math.ceil(Math.sqrt(edges.length))):0;
  const step=count?(bottom-top)/count:1,bands:Array<Edge[]>=Array.from({length:count},()=>[]);
  for(const edge of edges)if(count){
    const first=Math.max(0,Math.min(count-1,Math.floor((edge.top-EPS-top)/step))),last=Math.max(0,Math.min(count-1,Math.floor((edge.bottom+EPS-top)/step)));
    for(let i=first;i<=last;i++)bands[i].push(edge);
  }
  return {edges,bands,top,step,left,right,bottom};
}
function containsPoint(p:Point,ring:Ring){
  if(p.x<ring.left-EPS||p.x>ring.right+EPS||p.y<ring.top-EPS||p.y>ring.bottom+EPS)return false;
  const edges=ring.bands.length?ring.bands[Math.max(0,Math.min(ring.bands.length-1,Math.floor((p.y-ring.top)/ring.step)))]:ring.edges;
  return inside(p,edges);
}
function remember<T>(cache:Map<string,T>,key:string,value:T){if(cache.size>=2048)cache.clear();cache.set(key,value);return value;}
/** A single part must contain the complete painted rectangle, including its edges. */
export function polygonLabelContainment(parts:Point[][][]){
  // Query-session indexes: never reuse screen coordinates across views or
  // mutable feature generations. Keep the original boundary/cross tolerances.
  const prepared=parts.map(rings=>rings.map(prepare)),points=new Map<string,boolean>(),rects=new Map<string,boolean>();
  const contains=(point:Point,rings:Ring[])=>Boolean(rings[0]?.edges.length&&containsPoint(point,rings[0])&&!rings.slice(1).some(hole=>containsPoint(point,hole)));
  return {
    point:(point:Point)=>{
      const key=`${point.x},${point.y}`;const cached=points.get(key);if(cached!==undefined)return cached;
      return remember(points,key,prepared.some(rings=>contains(point,rings)));
    },
    rect:(rect:Rect)=>{
      const key=`${rect.x},${rect.y},${rect.w},${rect.h}`;const cached=rects.get(key);if(cached!==undefined)return cached;
      const corners=[{x:rect.x,y:rect.y},{x:rect.x+rect.w,y:rect.y},{x:rect.x+rect.w,y:rect.y+rect.h},{x:rect.x,y:rect.y+rect.h}];
      const left=Math.min(rect.x,rect.x+rect.w),right=Math.max(rect.x,rect.x+rect.w),top=Math.min(rect.y,rect.y+rect.h),bottom=Math.max(rect.y,rect.y+rect.h);
      return remember(rects,key,prepared.some(rings=>corners.every(point=>contains(point,rings))&&!rings.some(ring=>ring.edges.some(({a,b,left:edgeLeft,right:edgeRight,top:edgeTop,bottom:edgeBottom})=>{
        if(edgeRight<left||edgeLeft>right||edgeBottom<top||edgeTop>bottom)return false;
        // A hole wholly inside the rectangle has no edge crossing and still excludes it.
        if(a.x>rect.x&&a.x<rect.x+rect.w&&a.y>rect.y&&a.y<rect.y+rect.h)return true;
        return corners.some((c,i)=>crosses(a,b,c,corners[(i+1)%corners.length]));
      }))));
    },
  };
}
