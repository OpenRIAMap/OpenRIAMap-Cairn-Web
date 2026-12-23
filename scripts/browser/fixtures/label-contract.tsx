import {createRoot} from 'react-dom/client';
import * as L from 'leaflet';
import {ConfigRuntimePreview,makeConfigPreviewFixture} from '../../../src/configStudio/ConfigRuntimePreview';
import {DynmapProjection,getWorldConfig} from '../../../src/lib/DynmapProjection';
import {buildRecordsFromJson} from '../../../src/components/Rules/data/buildRecordsFromJson';
import {resolveLabelAnchorForFeature} from '../../../src/components/Rules/rendering/label/labelAnchor';
import {layoutLabelsOnMap,type LabelRequest} from '../../../src/components/Rules/rendering/labelLayout';
import {clearDefaultLabelPlacementCache} from '../../../src/components/Rules/rendering/label/labelPlacementCache';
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
Object.assign(window,{runLabelContractChecks:async()=>{
  const polygons=[];
  for(const fixed of [false,true])for(const name of ['短名','较长建筑名称样例','需要多行换行的建筑名称测试用例'])polygons.push(await polygon(name,fixed));
  const base=await polygon('偏移检查',true),shifted=await polygon('偏移检查',true,26,-.3);
  if(Math.abs(shifted.label.x-base.label.x-15)>1||Math.abs(shifted.label.y-base.label.y+4)>1)throw Error('authored offsets were cancelled or applied twice');
  const policies=policyChecks();if(errors.length)throw Error(errors.join(';'));
  return {polygons,offset:{base,shifted},policies,errors};
}});
