import {createRoot} from 'react-dom/client';
import * as L from 'leaflet';
import {ConfigRuntimePreview,makeConfigPreviewFixture} from '../../../src/configStudio/ConfigRuntimePreview';
import {DynmapProjection,getWorldConfig} from '../../../src/lib/DynmapProjection';
import {buildRecordsFromJson} from '../../../src/components/Rules/data/buildRecordsFromJson';
import {resolveLabelAnchorForFeature} from '../../../src/components/Rules/rendering/label/labelAnchor';
import {layoutLabelsOnMap,setLabelLayoutParams,getLabelLayoutParams,type LabelRequest} from '../../../src/components/Rules/rendering/labelLayout';
import {clearDefaultLabelPlacementCache} from '../../../src/components/Rules/rendering/label/labelPlacementCache';
import {makeLabelDivIcon,measureRenderedLabel,renderedLabelMeasurementStats,type LabelStyleKeyInput} from '../../../src/components/Rules/rendering/labelStyles';
import {pointNeighborCandidates,placeLabel,rectEdgeDistance} from '../../../src/components/Rules/rendering/labelPlacement';
import type {ConfigPackageV3} from '../../../src/configStudio/types';

const identity=await fetch('/configuration/current.json').then(r=>r.json());
const config=await fetch(new URLSearchParams(location.search).get('config')??identity.configUrl).then(r=>r.json()) as ConfigPackageV3;
const root=createRoot(document.querySelector('#root')!),projection=new DynmapProjection(getWorldConfig('zth'));
let map:L.Map|undefined,serial=0;
const errors:string[]=[];
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const wait=async(test:()=>boolean)=>{const end=Date.now()+15000;while(Date.now()<end){if(test())return;await pause(40);}throw Error('contract fixture timed out '+JSON.stringify({errors,text:document.body.innerText}));};
const rect=(e:Element)=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
async function polygon(name:string,fixed:boolean,offsetX=11,offsetY=3.7){
  const candidate=structuredClone(config),node=candidate.nodes.find(n=>n.path.class==='BUD'&&n.path.kind==='NOM'&&n.path.skind==='CUL')!;
  const rule=node.geometryProfiles.Polygon!.zoomPriority.rules.find(r=>r.representation==='point')!;
  rule.when={zoom:{min:0,max:8}};node.geometryProfiles.Polygon!.zoomPriority.rules=[rule];
  rule.label={...rule.label!,placement:'E',offsetX,offsetY,candidatePlacement:'aroundAnchor',source:'Name'};
  const symbol=rule.style!.pointSymbol!;if(symbol.kind!=='icon'||symbol.icon.mode!=='single')throw Error('expected native icon');
  symbol.icon.item.behavior={...symbol.icon.item.behavior!,anchor:fixed?'geometry':'label'};
  const fixture=makeConfigPreviewFixture(candidate,node,'mediumPolygon'),raw=fixture.features[0] as any;
  raw.Name=name;
  const feature=buildRecordsFromJson(fixture.features,'contract')[0];
  const anchor=resolveLabelAnchorForFeature({feature,projection,y:-64,displayAnchor:{strategy:'fixedInterior'},viewportWorldRectXZ:null})!.anchorLatLng;
  map=undefined;
  root.render(<ConfigRuntimePreview key={++serial} config={candidate} node={node} scenario="mediumPolygon" fixture={fixture} onMapReady={value=>{map=value;}} onRuntimeError={error=>errors.push(error.message)}/>);
  const label=()=>[...map?.getPane('ria-label')?.querySelectorAll<HTMLElement>('*')??[]].filter(e=>e.textContent?.replace(/\s/g,'')===name).at(-1);
  const icon=()=>[...document.querySelectorAll<HTMLElement>('img.leaflet-marker-icon')].find(e=>!e.classList.contains('ria-config-hit-proxy')&&e.getBoundingClientRect().width>0);
  await wait(()=>Boolean(map&&label()&&icon()));await pause(120);
  const container=map!.getContainer().getBoundingClientRect(),point=map!.latLngToContainerPoint(anchor),l=rect(label()!),s=rect(icon()!);
  const delta={x:s.x+s.w/2-container.x-point.x,y:s.y+s.h/2-container.y-point.y};
  if(Math.abs(delta.x)>1||Math.abs(delta.y-3.7)>1)throw Error('C or geometry-anchor drift '+JSON.stringify({name,fixed,delta,l,s}));
  return {name,fixed,offsetX,offsetY,delta,label:l,symbol:s};
}
function policyChecks(){
  const anchor=map!.getCenter(),point=map!.latLngToContainerPoint(anchor);
  const request:LabelRequest={id:'contract-policy',featureUid:'contract-policy',text:'Label',anchorLatLng:anchor,placement:'E',font:'14px sans-serif',screenOffsets:true,offsetX:0,offsetY:0,candidatePlacement:'aroundAnchor',declutter:{enabled:true,role:'important',priority:6000,candidates:['C'],allowHide:true,hidePolicy:'hide'}};
  const own={radius:20,offsetX:0,offsetY:0,anchorPx:point};
  const hidden=layoutLabelsOnMap(map!,[{...request,ownSymbolBounds:own}]);
  if(!hidden[0].hidden||hidden[0].hiddenReason!=='collisionSymbol')throw Error('C may not silently move to clear own symbol');
  const forced=layoutLabelsOnMap(map!,[{...request,ownSymbolBounds:own,declutter:{...request.declutter,role:'required',allowHide:false,hidePolicy:'forceShow'}}]);
  if(!forced[0].hidden)throw Error('force fallback bypassed own symbol');
  const line=layoutLabelsOnMap(map!,[{...request,id:'line-overlay',declutter:{...request.declutter,lineLabelMode:'strictOnLine'}}]);
  if(line[0].hidden||line[0].dx!==0||line[0].dy!==0)throw Error('line overlay C contract changed');
  clearDefaultLabelPlacementCache();
  const cached={...request,id:'candidate-order',featureUid:'candidate-order',offsetX:30,declutter:{...request.declutter,candidates:['E','N'] as const,placementCacheEnabled:true,placementKeepPreviousCandidate:true}} as LabelRequest;
  const first=layoutLabelsOnMap(map!,[cached])[0];
  const reordered={...cached,declutter:{...cached.declutter,candidates:['N','E'] as const}} as LabelRequest;
  const reused=layoutLabelsOnMap(map!,[reordered])[0];
  const fresh=layoutLabelsOnMap(map!,[{...reordered,declutter:{...reordered.declutter,placementKeepPreviousCandidate:false}}])[0];
  if(first.candidateName!=='E'||reused.candidateName!=='E'||fresh.candidateName!=='N')throw Error('candidate order or reuse setting ignored '+JSON.stringify({first,reused,fresh}));
  const removed=layoutLabelsOnMap(map!,[{...cached,declutter:{...cached.declutter,candidates:['N']}}])[0];
  if(removed.candidateName!=='N')throw Error('removed candidate was restored from cache');
  return {ownHidden:true,forcedOwnHidden:true,lineOverlay:true,first:first.candidateName,reused:reused.candidateName,fresh:fresh.candidateName,removed:removed.candidateName};
}
function neighborChecks(){
  const center=map!.getCenter(),point=map!.latLngToContainerPoint(center),css=getComputedStyle(map!.getContainer());
  const names=['E','NE','SE','N','S','NW','SW','W'] as const;
  const own={radius:0,offsetX:0,offsetY:0,box:{x:-7.5,y:-7.5,w:15,h:15},anchorPx:point};
  const measurementStyle={styleKey:'bubble-dark-14' as const,font:css.font,letterSpacing:css.letterSpacing};
  const req:LabelRequest={id:'neighbor-test',featureUid:'neighbor-test',text:'北城外站',anchorLatLng:center,placement:'E',offsetX:10,offsetY:0,screenOffsets:true,candidatePlacement:'aroundAnchor',ownSymbolBounds:own,measurementStyle,declutter:{enabled:true,priority:6000,role:'important',collisionRole:'important',explicitCollisionTargets:true,collisionCollideWith:['role:required'],candidates:[...names],minSpacingPx:0,allowHide:true,hidePolicy:'hide',placementCacheEnabled:false}};
  const metrics=measureRenderedLabel(req.text,measurementStyle)!;
  if(Math.abs(metrics.h-18)>1)throw Error('bubble measurement is not the real 14px HTML '+JSON.stringify(metrics));
  const model=pointNeighborCandidates({placement:'E',size:metrics,offsetX:10,offsetY:0,symbol:own,names});
  const placedRects=names.map(name=>{
    const c=model.candidates.find(c=>c.name===name)!;
    return placeLabel({x:point.x+c.dx,y:point.y+c.dy},metrics,'E',10,0);
  });
  const symbol={...own.box,x:point.x+own.box.x,y:point.y+own.box.y};
  const blockers=placedRects.map((r,index)=>{
    const name=names[index],cx=name.includes('E')?r.x+r.w-1:name.includes('W')?r.x+1:r.x+r.w/2,cy=name.includes('N')?r.y+1:name.includes('S')?r.y+r.h-1:r.y+r.h/2;
    return {x:cx-.1,y:cy-.1,w:.2,h:.2,ownerUid:'neighbor-blocker-'+index,collisionSource:'label' as const,collisionRole:'required',alreadyInflated:true};
  });
  const rows=[];
  for(let count=0;count<8;count++){
    const result=layoutLabelsOnMap(map!,[req],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,count)})[0];
    if(result.hidden||result.candidateName!==names[count])throw Error('configured order/blocker ignored '+JSON.stringify({count,result}));
    const gap=rectEdgeDistance(result.labelRect!,symbol);
    if(Math.abs(gap-2.5)>1e-6)throw Error('edge gap changed with direction '+JSON.stringify({count,gap}));
    const target=point.add(L.point(result.dx,result.dy)),ll=map!.containerPointToLatLng(target);
    const marker=L.marker(ll,{pane:'ria-label',icon:makeLabelDivIcon('bubble-dark-14',req.text,{placement:'E',screenOffsets:true,offsetX:10,offsetY:0})}).addTo(map!);
    const actual=map!.latLngToContainerPoint(ll),element=marker.getElement()!.firstElementChild as HTMLElement;
    element.style.translate=`${target.x-actual.x}px ${target.y-actual.y}px`;
    const dom=element.getBoundingClientRect(),container=map!.getContainer().getBoundingClientRect(),expected=result.labelRect!;
    if(Math.max(Math.abs(dom.x-container.x-expected.x),Math.abs(dom.y-container.y-expected.y),Math.abs(dom.width-expected.w),Math.abs(dom.height-expected.h))>1)throw Error('DOM/layout metrics disagree '+JSON.stringify({dom:dom.toJSON(),expected}));
    rows.push({candidate:result.candidateName,gap,labelRect:expected,dom:dom.toJSON()});marker.remove();
  }
  for(const forced of [false,true]){
    const result=layoutLabelsOnMap(map!,[{...req,declutter:{...req.declutter,allowHide:!forced,hidePolicy:forced?'forceShow':'hide'}}],{avoidSpacingPx:0,avoidRectsPx:blockers})[0];
    if(!result.hidden)throw Error('blocked eight slots must hide, including forceShow');
  }
  const reordered=layoutLabelsOnMap(map!,[{...req,declutter:{...req.declutter,candidates:['W','N']}}])[0];
  if(reordered.candidateName!=='E')throw Error('fallback list displaced primary');
  const fallbackOrder=layoutLabelsOnMap(map!,[{...req,declutter:{...req.declutter,candidates:['W','N']}}],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,1)})[0];
  if(fallbackOrder.candidateName!=='W')throw Error('fallback order was not retained after primary failed');
  const empty=layoutLabelsOnMap(map!,[{...req,declutter:{...req.declutter,candidates:[]}}])[0];
  if(empty.hidden||empty.candidateName!=='E')throw Error('empty fallback list removed primary');
  const blockedEmpty=layoutLabelsOnMap(map!,[{...req,declutter:{...req.declutter,candidates:[]}}],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,1)})[0];
  if(!blockedEmpty.hidden)throw Error('empty fallback list silently gained alternatives');
  for(const offsetX of [12,16]){
    const result=layoutLabelsOnMap(map!,[{...req,offsetX,declutter:{...req.declutter,candidates:['N']}}])[0];
    if(offsetX===16?!result.hidden:result.hidden||Math.abs(rectEdgeDistance(result.labelRect!,symbol)-4.5)>1e-6)throw Error('primary range/inheritance ignored');
  }
  const tangential=layoutLabelsOnMap(map!,[{...req,offsetY:2,declutter:{...req.declutter,candidates:['N']}}])[0];
  if(Math.abs(tangential.labelRect!.y-point.y+metrics.h/2-2)>1e-6)throw Error('primary tangential Y ignored');
  const shiftedFallback=layoutLabelsOnMap(map!,[{...req,offsetY:2,declutter:{...req.declutter,candidates:['N']}}],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,1)})[0];
  if(shiftedFallback.candidateName!=='N'||Math.abs(shiftedFallback.labelRect!.x+metrics.w/2-point.x)>1e-6)throw Error('primary tangential bias leaked into fallback');
  const pending=layoutLabelsOnMap(map!,[{...req,ownSymbolMeasurementPending:true}])[0];if(!pending.hidden)throw Error('missing metrics must not invent precision');
  const explicit=layoutLabelsOnMap(map!,[{...req,candidateOffsetsPx:[{name:'custom',x:80,y:0}]}])[0];
  if(explicit.hidden||rectEdgeDistance(explicit.labelRect!,symbol)<70)throw Error('explicit free coordinates got the tight range');
  const priorityRows=[];
  const legacy=['N','NE','NW','E','W','SE','SW','S'] as const;
  const cached={...req,id:'primary-cached',featureUid:'primary-cached',declutter:{...req.declutter,candidates:[...legacy],placementCacheEnabled:true,placementKeepPreviousCandidate:true}} as LabelRequest;
  clearDefaultLabelPlacementCache();
  const previousN=layoutLabelsOnMap(map!,[cached],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,1)})[0];
  const restoredE=layoutLabelsOnMap(map!,[cached])[0];
  if(previousN.candidateName!=='N'||restoredE.candidateName!=='E'||restoredE.pointNeighborPlacement?.attempts.length!==1)throw Error('cached N stole valid primary');
  const cachedFallback=layoutLabelsOnMap(map!,[{...cached,declutter:{...cached.declutter,candidates:['W','N']}}],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,1)})[0];
  if(cachedFallback.candidateName!=='W')throw Error('cached fallback bypassed earlier allowed fallback');
  for(const candidates of [[...legacy],['N','W'],['W','W','E','N','E'],[]]){
    const result=layoutLabelsOnMap(map!,[{...req,declutter:{...req.declutter,candidates:candidates as any}}])[0];
    if(result.candidateName!=='E'||result.pointNeighborPlacement?.attempts[0]?.name!=='E')throw Error('primary is not independent of fallback list');
    priorityRows.push({candidates,placement:result.pointNeighborPlacement});
  }
  for(const placement of names){
    const d=placement.length===2?2.5/Math.SQRT2:2.5;
    const offsetX=placement.includes('E')?7.5+d:placement.includes('W')?-7.5-d:0;
    const offsetY=placement.includes('S')?7.5+d:placement.includes('N')?-7.5-d:0;
    const result=layoutLabelsOnMap(map!,[{...req,placement,offsetX,offsetY,declutter:{...req.declutter,candidates:legacy.filter(n=>n!==placement)}}])[0];
    if(result.hidden||result.candidateName!==placement)throw Error('authored primary direction ignored '+placement);
    priorityRows.push({primary:placement,result:result.pointNeighborPlacement});
  }
  const badPrimary=layoutLabelsOnMap(map!,[{...req,offsetX:1,declutter:{...req.declutter,candidates:['E','N','N']}}])[0];
  if(badPrimary.hidden||badPrimary.candidateName!=='N'||badPrimary.pointNeighborPlacement?.attempts.length!==2||badPrimary.pointNeighborPlacement.attempts[0].accepted)throw Error('self-overlapping primary not rejected once');
  const edge=map!.getSize().x-10,viewportReq={...req,anchorLatLng:map!.containerPointToLatLng(L.point(edge,point.y)),ownSymbolBounds:{...own,anchorPx:L.point(edge,point.y)},declutter:{...req.declutter,candidates:['E','W'] as const}} as LabelRequest;
  const viewport=layoutLabelsOnMap(map!,[viewportReq])[0];
  if(viewport.hidden||viewport.candidateName!=='W'||viewport.pointNeighborPlacement?.attempts[0].reason!=='viewport')throw Error('viewport did not reject primary before fallback');
  const originalParams=getLabelLayoutParams();
  try{
    setLabelLayoutParams({maxCandidatesPerLabel:1});
    const capped=layoutLabelsOnMap(map!,[req],{avoidSpacingPx:0,avoidRectsPx:blockers.slice(0,1)})[0];
    const invalidCapped=layoutLabelsOnMap(map!,[{...req,offsetX:1}])[0];
    if(!capped.hidden||!invalidCapped.hidden||capped.pointNeighborPlacement?.attempts.length!==1)throw Error('primary was not counted in total budget');
  }finally{setLabelLayoutParams(originalParams);}
  if(rows.some(row=>row.candidate==='C'))throw Error('unexpected center fallback');
  const styleRows=[];
  const styles:LabelStyleKeyInput[]=['bubble-dark-12','bubble-dark-14','bubble-dark-20','gm-bw-15','structure-label-12',{key:'gm-outline-17',bold:true,italic:true,textAlign:'center'}];
  for(const styleKey of styles)for(const text of ['短名','较长名称显示验证','第一行\n第二行']){
    const request={...req,text,measurementStyle:{...measurementStyle,styleKey},declutter:{...req.declutter,candidates:['E'] as const}} as LabelRequest;
    const result=layoutLabelsOnMap(map!,[request])[0];if(result.hidden||!result.labelRect)throw Error('style matrix unexpectedly hidden '+JSON.stringify({styleKey,text}));
    const target=point.add(L.point(result.dx,result.dy)),ll=map!.containerPointToLatLng(target),actual=map!.latLngToContainerPoint(ll);
    const marker=L.marker(ll,{pane:'ria-label',icon:makeLabelDivIcon(styleKey,text,{placement:'E',screenOffsets:true,offsetX:10})}).addTo(map!);
    const element=marker.getElement()!.firstElementChild as HTMLElement;element.style.translate=`${target.x-actual.x}px ${target.y-actual.y}px`;
    const dom=element.getBoundingClientRect(),container=map!.getContainer().getBoundingClientRect(),expected=result.labelRect;
    const error=Math.max(Math.abs(dom.width-expected.w),Math.abs(dom.height-expected.h),Math.abs(dom.x-container.x-expected.x),Math.abs(dom.y-container.y-expected.y));
    if(error>1)throw Error('font/wrap/style measurement mismatch '+JSON.stringify({styleKey,text,error}));
    styleRows.push({styleKey,text,error,w:expected.w,h:expected.h});marker.remove();
  }
  const requests=Array.from({length:200},(_,i)=>({...req,id:'perf-'+i,featureUid:'perf-'+i}));
  const before=renderedLabelMeasurementStats(),start=performance.now();layoutLabelsOnMap(map!,requests);const firstMs=performance.now()-start;
  const after=renderedLabelMeasurementStats(),next=performance.now();layoutLabelsOnMap(map!,requests);const repeatMs=performance.now()-next;
  if(renderedLabelMeasurementStats().reads!==before.reads||after.reads!==before.reads)throw Error('same text/style was measured again per point/candidate');
  return {rows,styleRows,priorityRows,cachedPrimary:{previousN:previousN.candidateName,restoredE:restoredE.candidateName,cachedFallback:cachedFallback.candidateName},viewport:viewport.pointNeighborPlacement,badPrimary:badPrimary.pointNeighborPlacement,primaryGap:model.gapPx,blockedHidden:true,forceHidden:true,explicitFree:true,pendingHidden:true,performance:{requests:200,firstMs,repeatMs,measurementReads:after.reads-before.reads}};
}
Object.assign(window,{runLabelContractChecks:async()=>{
  const polygons=[];
  for(const fixed of [false,true])for(const name of ['短名','较长建筑名称样例','需要多行换行的建筑名称测试用例'])polygons.push(await polygon(name,fixed));
  const base=await polygon('偏移检查',true),shifted=await polygon('偏移检查',true,26,-.3);
  if(Math.abs(shifted.label.x-base.label.x-15)>1||Math.abs(shifted.label.y-base.label.y+4)>1)throw Error('authored offsets were cancelled or applied twice');
  const policies=policyChecks(),neighbors=neighborChecks();if(errors.length)throw Error(errors.join(';'));
  return {polygons,offset:{base,shifted},policies,neighbors,errors};
}});
