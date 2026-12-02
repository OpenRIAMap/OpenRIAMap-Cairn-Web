import assert from 'node:assert/strict';
import {polygonLabelContainment} from '../../src/components/Rules/rendering/label/polygonLabelBounds.ts';
type Point={x:number;y:number};
type Rect={x:number;y:number;w:number;h:number};
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function inside(point:Point,ring:Point[]):boolean{
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i];
    if(Math.abs(cross(a,b,point))<1e-6&&point.x>=Math.min(a.x,b.x)-1e-6&&point.x<=Math.max(a.x,b.x)+1e-6&&point.y>=Math.min(a.y,b.y)-1e-6&&point.y<=Math.max(a.y,b.y)+1e-6)return true;
    if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)hit=!hit;
  }
  return hit;
}
function crosses(a:Point,b:Point,c:Point,d:Point){return cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8;}
/** A single part must contain the complete painted rectangle, including its edges. */
function originalContainment(parts:Point[][][]){
  const contains=(point:Point,rings:Point[][])=>Boolean(rings[0]?.length&&inside(point,rings[0])&&!rings.slice(1).some(hole=>inside(point,hole)));
  return {
    point:(point:Point)=>parts.some(rings=>contains(point,rings)),
    rect:(rect:Rect)=>{
      const corners=[{x:rect.x,y:rect.y},{x:rect.x+rect.w,y:rect.y},{x:rect.x+rect.w,y:rect.y+rect.h},{x:rect.x,y:rect.y+rect.h}];
      return parts.some(rings=>corners.every(point=>contains(point,rings))&&!rings.some(ring=>ring.some((a,index)=>{
        const b=ring[(index+1)%ring.length];
        // A hole wholly inside the rectangle has no edge crossing and still excludes it.
        if(a.x>rect.x&&a.x<rect.x+rect.w&&a.y>rect.y&&a.y<rect.y+rect.h)return true;
        return corners.some((c,i)=>crosses(a,b,c,corners[(i+1)%corners.length]));
      })));
    },
  };
}

let seed=20261202;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const ring=(n:number,r:number)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,k=r*(.3+.7*random());return{x:Math.cos(a)*k,y:Math.sin(a)*k};});
let points=0,rects=0;
for(const n of [0,4,17,83,339]){
 const outer=ring(n,500),hole=ring(12,40),other=ring(13,100).map(p=>({x:p.x+1000,y:p.y}));
 const parts=[[outer,hole],[other]],legacy=originalContainment(parts),indexed=polygonLabelContainment(parts);
 for(let i=0;i<6000;i++){
  const p=i<outer.length?outer[i]:{x:(random()-.3)*1700,y:(random()-.5)*1200};
  assert.equal(indexed.point(p),legacy.point(p),`point n=${n} i=${i}`);points++;
  const rect={...p,w:random()*200,h:random()*100};
  assert.equal(indexed.rect(rect),legacy.rect(rect),`rect n=${n} i=${i}`);rects++;
 }
}
console.log(JSON.stringify({result:'pass',points,rects,coverage:['boundary','concave','holes','multipart','empty','339-vertex']}));

const {createViewRefreshBatch}=await import('../../src/components/Rules/rendering/viewRefreshBatch');
const calls:string[]=[],batch=createViewRefreshBatch(reason=>calls.push(reason));
batch.request('v1','zoomend');batch.request('v1','moveend');await Promise.resolve();assert.deepEqual(calls,['zoomend']);
batch.request('pan','moveend');await Promise.resolve();assert.deepEqual(calls,['zoomend','moveend']);
batch.request('old','zoomend');batch.cancel();await Promise.resolve();assert.equal(calls.length,2);
batch.request('old','moveend');batch.request('new','zoomend');await Promise.resolve();assert.deepEqual(calls,['zoomend','moveend','zoomend']);
console.log('view-refresh-batch: synchronous duplicate, real pan, stale generation and cancellation: PASS');

const {canMergeViewEndRefreshes}=await import('../../src/components/Rules/rendering/viewRefreshBatch');
assert(canMergeViewEndRefreshes({nodes:[{extensions:{stability:{enabled:true,recomputeOnZoomEnd:true,recomputeOnMoveEnd:true}}}]}));
assert(!canMergeViewEndRefreshes({modules:{stability:{enabled:true,recomputeOnZoomEnd:false,recomputeOnMoveEnd:true}}}));
assert(!canMergeViewEndRefreshes({overrides:[{extensions:{stability:{recomputeOnMoveEnd:false}}}]}));
assert(canMergeViewEndRefreshes({stability:{enabled:false,recomputeOnZoomEnd:false}}));
const ordered:string[]=[],custom=createViewRefreshBatch(reason=>ordered.push(reason),false);
custom.request('same','zoomend');custom.request('same','moveend');await Promise.resolve();assert.deepEqual(ordered,['zoomend','moveend'],'custom recomputation policies preserve the original state-transition order');
const cancelled:string[]=[];let guarded:ReturnType<typeof createViewRefreshBatch>;
guarded=createViewRefreshBatch(reason=>{cancelled.push(reason);guarded.cancel();},false);
guarded.request('old','zoomend');guarded.request('old','moveend');await Promise.resolve();assert.deepEqual(cancelled,['zoomend'],'a state change cancels the remaining old-policy tail');
console.log('custom move/zoom end policies and cancellation during a batch: PASS');
