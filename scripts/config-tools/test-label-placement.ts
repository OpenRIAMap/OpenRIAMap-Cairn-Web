import assert from 'node:assert/strict';
import {
  placeLabel, labelCandidateShift, aroundAnchorShift, labelOverlapsOwnSymbol,
  mergeLabelSymbolBounds, pointNeighborCandidates, rectEdgeDistance,
} from '../../src/core/display/labelPlacement';
import {
  labelPlacementTransform, iconBoundsAtAnchor, unionScreenRects, symbolLayoutBounds,
  pointNeighborOrder, type LabelPlacement,
} from '../../src/components/Rules/rendering/labelPlacement';
import {resolveLabelPlacementCacheConfig} from '../../src/core/display/labelPlacementCache';
import { shouldReuseNativePlacement } from '../../src/components/Rules/rendering/label/labelRuntimeStability';

const origins: Array<[LabelPlacement, number, number, string]> = [
  ['center', 80, 90, 'translate(-50%, -50%)'], ['N', 80, 80, 'translate(-50%, -100%)'],
  ['S', 80, 100, 'translate(-50%, 0%)'], ['E', 100, 90, 'translate(0%, -50%)'],
  ['W', 60, 90, 'translate(-100%, -50%)'], ['NE', 100, 80, 'translate(0%, -100%)'],
  ['NW', 60, 80, 'translate(-100%, -100%)'], ['SE', 100, 100, 'translate(0%, 0%)'], ['SW', 60, 100, 'translate(-100%, 0%)'],
];
for (const [placement, x, y, css] of origins) {
  assert.equal(labelPlacementTransform(placement), css);
  for (const [offsetX, offsetY] of [[0, 0], [12, 15], [-12, -15], [12, -15], [-12, 15]]) {
    assert.deepEqual(placeLabel({ x: 100, y: 100 }, { w: 40, h: 20 }, placement, offsetX, offsetY), { x: x + offsetX, y: y + offsetY, w: 40, h: 20 });
  }
  assert.deepEqual(labelCandidateShift('C', placement, { w: 40, h: 20 }, 0), { dx: 0, dy: 0 });
}
assert.deepEqual(placeLabel({ x: 100, y: 100 }, { w: 40, h: 20 }, 'near', 0, 5, false), { x: 80, y: 71, w: 40, h: 20 });
assert.deepEqual(placeLabel({ x: 100, y: 100 }, { w: 40, h: 20 }, 'center', 0, 5, false), { x: 80, y: 90, w: 40, h: 20 });
assert.deepEqual(iconBoundsAtAnchor({ x: 100, y: 100 }, [40, 20], [20, 5], 3), { x: 77, y: 92, w: 46, h: 26 });
console.log('label-placement: nine positions, signed X/Y, CSS/bbox origin and legacy baseline: OK');

for (const placement of ['E', 'W', 'center', 'near'] as LabelPlacement[]) {
  assert.deepEqual(aroundAnchorShift('C', placement, { w: 80, h: 24 }, 6), { dx: 0, dy: 0 }, 'C must preserve the authored placement and offsets');
}

const large={radius:5,offsetX:0,offsetY:0,box:iconBoundsAtAnchor({x:7,y:-3},[80,40],[40,20])};
assert.deepEqual(mergeLabelSymbolBounds({x:95,y:95,w:10,h:10},{x:100,y:100},large),{x:67,y:77,w:80,h:40});
assert.deepEqual(mergeLabelSymbolBounds({x:195,y:95,w:10,h:10},{x:200,y:100},{...large,anchorPx:{x:100,y:100}}),{x:67,y:77,w:138,h:40},'geometry-anchored image cannot move with a different label candidate');
assert.deepEqual(mergeLabelSymbolBounds({x:95,y:95,w:10,h:10},{x:100,y:100},{...large,box:iconBoundsAtAnchor({x:7,y:-3},[120,60],[60,30])}),{x:47,y:67,w:120,h:60},'same URL with new dimensions updates occupancy');

const multipart=unionScreenRects([iconBoundsAtAnchor({x:0,y:0},[24,24],[12,12]),iconBoundsAtAnchor({x:100,y:0},[24,24],[12,12])]);
assert.deepEqual(multipart,{x:-12,y:-12,w:124,h:24});
assert.deepEqual(mergeLabelSymbolBounds({x:95,y:95,w:10,h:10},{x:100,y:100},{radius:5,offsetX:0,offsetY:0,box:multipart}),{x:88,y:88,w:124,h:24},'all multipart images contribute to the combined occupancy');

for(const placement of ['E','W','near','N','SE'] as LabelPlacement[])for(const dimensions of [[15,15],[35,25],[80,40]]){
  const own={radius:0,offsetX:0,offsetY:0,box:iconBoundsAtAnchor({x:4,y:-3},dimensions as [number,number],[dimensions[0]/2,dimensions[1]/2],.5)},size={w:70,h:24};
  for(const candidate of ['N','S','E','W','NE','NW','SE','SW'] as const){
    const delta=aroundAnchorShift(candidate,placement,size,4,own);
    const rect=placeLabel({x:delta.dx,y:delta.dy},size,placement);
    assert.equal(labelOverlapsOwnSymbol(rect,{x:0,y:0},own,3.99),false,placement+candidate+' must clear exact image/halo bounds');
    const authored=placeLabel({x:delta.dx,y:delta.dy},size,placement,14,3.7,true);
    const changed=placeLabel({x:delta.dx,y:delta.dy},size,placement,29,-.3,true);
    assert.equal(changed.x-authored.x,15,'changing authored X must translate the same candidate');
    assert(Math.abs(changed.y-authored.y+4)<1e-9,'changing authored Y must translate the same candidate');
  }
  assert.deepEqual(aroundAnchorShift('C',placement,size,4,own),{dx:0,dy:0},'own bounds must never move C');
}

for(const width of [40,80,160]){
  const size={w:width,h:24},delta=aroundAnchorShift('C','E',size,6);
  assert.deepEqual(delta,{dx:0,dy:0},'different BUD text widths cannot move a following icon');
  assert.equal(placeLabel({x:delta.dx,y:delta.dy},size,'E',11,3.7).x,11);
}

const fixed={radius:0,offsetX:0,offsetY:0,box:{x:-18,y:-18,w:36,h:36},anchorPx:{x:500,y:300}};
const panned={...fixed,anchorPx:{x:476,y:287}};
const signature=(bounds:typeof fixed)=>JSON.stringify(['unchanged-world-point',symbolLayoutBounds(bounds)]);
assert.equal(signature(fixed),signature(panned),'screen pan must not change semantic identity');
const cacheInput={id:'point-label',text:'station',placement:'E' as const,zoom:5,placementCacheEnabled:true};
assert.equal(resolveLabelPlacementCacheConfig({...cacheInput,geometrySignature:signature(fixed)})!.key,resolveLabelPlacementCacheConfig({...cacheInput,geometrySignature:signature(panned)})!.key);
for(const changed of [{...fixed,box:{...fixed.box,w:70}},{...fixed,offsetX:2},{...fixed,radius:30}])assert.notEqual(signature(fixed),signature(changed),'local symbol changes must still invalidate');
const settings={enabled:true,freezeDuringPan:true,hysteresisPx:36,recomputeOnMoveEnd:true};
assert(shouldReuseNativePlacement({settings,reason:'move',sameContent:signature(fixed)===signature(panned),panDistancePx:28,sameZoom:true}));
assert.equal(shouldReuseNativePlacement({settings,reason:'move',sameContent:false,panDistancePx:28,sameZoom:true}),false);
assert.equal(labelOverlapsOwnSymbol({x:535,y:290,w:80,h:20},{x:500,y:300},fixed,6),false);
assert.equal(labelOverlapsOwnSymbol({x:511,y:277,w:80,h:20},{x:476,y:287},panned,6),false,'reprojected own check stays valid during pan');
assert(labelOverlapsOwnSymbol({x:511,y:277,w:80,h:20},{x:476,y:287},{...panned,box:{x:-40,y:-40,w:80,h:80}},6),'a resized symbol must reject a stale placement');
console.log('label-placement: authored C/offset contract, own clearance and screen-independent stability: OK');

const directions=['E','NE','SE','N','S','NW','SW','W'];
for(const width of [20,68,190])for(const height of [18,40])for(const x of [10,12]){
  const size={w:width,h:height},symbol={radius:0,offsetX:0,offsetY:0,box:{x:-7.5,y:-7.5,w:15,h:15}};
  const model=pointNeighborCandidates({placement:'E',size,offsetX:x,offsetY:2,symbol,names:directions});
  assert.equal(model.gapPx,x-7.5);assert.equal(model.candidates.length,8);
  for(const c of model.candidates){
    const rect=placeLabel({x:c.dx,y:c.dy},size,'E',x,2);
    assert.equal(labelOverlapsOwnSymbol(rect,{x:0,y:0},symbol),false,c.name);
    assert(Math.abs(rectEdgeDistance(rect,symbol.box)-model.gapPx)<1e-6,c.name+' must keep boundary gap, not center radius');
    if(c.name==='E')assert.deepEqual(c,{name:'E',dx:0,dy:0});
    if(c.name==='N')assert(Math.abs(rect.x+width/2)<1e-6,'primary tangential Y must not move N');
  }
}
const rectangle={radius:0,offsetX:0,offsetY:0,box:{x:-15,y:-7,w:30,h:14}};
const rectangular=pointNeighborCandidates({placement:'E',size:{w:68,h:18},offsetX:18,offsetY:0,symbol:rectangle,names:directions});
assert.equal(rectangular.gapPx,3);
const north=rectangular.candidates.find(c=>c.name==='N')!;
assert.equal(placeLabel({x:north.dx,y:north.dy},{w:68,h:18},'E',18,0).y+18,-10);
assert.equal(pointNeighborCandidates({placement:'E',size:{w:68,h:18},offsetX:24,symbol:rectangle,names:directions}).candidates.length,0,'over-range must not clamp or make another ring');
const close=pointNeighborCandidates({placement:'E',size:{w:68,h:18},offsetX:1,symbol:rectangle,names:['E','W','N']});
assert(!close.candidates.some(c=>c.name==='E'));assert.equal(close.gapPx,0);assert.equal(close.candidates.length,2);
assert.deepEqual(pointNeighborCandidates({placement:'E',size:{w:68,h:18},offsetX:18,symbol:rectangle,names:['W','N','W','C']}).candidates.map(c=>c.name),['E','W','N']);
assert.equal(pointNeighborCandidates({placement:'E',size:{w:68,h:18},offsetX:18,symbol:rectangle,names:[]}).candidates.length,1,'empty fallback set must retain the independent primary');
console.log('label-placement: primary gap inheritance, actual edge range, eight-slot order and no offset duplication: OK');

const legacyOrder=['N','NE','NW','E','W','SE','SW','S'];
assert.deepEqual(pointNeighborOrder('E',legacyOrder),['E','N','NE','NW','W','SE','SW','S']);
assert.deepEqual(pointNeighborOrder('E',['W','W','E','N','C','E']),['E','W','N']);
assert.deepEqual(pointNeighborOrder('E',[]),['E']);
assert.deepEqual(pointNeighborOrder('N',['E','W']),['N','E','W']);
assert.equal(new Set(pointNeighborOrder('E',legacyOrder)).size,8);
for(const reason of ['moveend','zoomend','data','style'])assert.equal(shouldReuseNativePlacement({settings,reason,sameContent:true,panDistancePx:0,sameZoom:true,primaryFirst:true}),false,'completed point layout must retry primary');
assert(shouldReuseNativePlacement({settings,reason:'move',sameContent:true,panDistancePx:28,sameZoom:true,primaryFirst:true}),'drag freeze is retained');
console.log('label-placement: independent primary, fallback allow-list/order/dedup and completed-layout cache precedence: OK');
