import {createRoot} from 'react-dom/client';
import '../../../src/styles/index.css';
import type {Map as LeafletMap} from 'leaflet';
import {ConfigRuntimePreview} from '../../../src/configStudio/ConfigRuntimePreview';
import {basePointFromLegacy,defaultSymbolPlacement} from '../../../src/configStudio/pointSymbol';
import {DynmapProjection,getWorldConfig} from '../../../src/lib/DynmapProjection';
import {validateConfigPackage} from '../../../src/configStudio/runtime';
import type {ConfigPackageV3,PreviewScenario} from '../../../src/configStudio/types';

const identity=await fetch('/configuration/current.json').then(r=>r.json());
const config=await fetch(new URLSearchParams(location.search).get('config')??identity.configUrl).then(r=>r.json()) as ConfigPackageV3;
const root=createRoot(document.querySelector('#root')!);
const source=config.nodes.find(node=>node.path.class==='RIL'&&node.path.kind==='STA')!;
const base=source.geometryProfiles.Point!.zoomPriority.rules.find(rule=>rule.representation!=='hidden')!;
let map:LeafletMap|undefined;
const seenMaps=new WeakSet<LeafletMap>();
const diagnostics={mounts:0,events:0,rows:[] as unknown[],viewportEvents:0};
function trackMap(value:LeafletMap){
  map=value;if(seenMaps.has(value))return;seenMaps.add(value);diagnostics.mounts++;
  const container=value.getContainer(),receive=(event:Event)=>{diagnostics.events++;diagnostics.rows=(event as CustomEvent<unknown[]>).detail;};
  container.addEventListener('ria:point-neighbor-status',receive);
  value.on('moveend zoomend resize',()=>{diagnostics.viewportEvents++;});
  value.once('unload',()=>container.removeEventListener('ria:point-neighbor-status',receive));
}
const errors:string[]=[];
const projection=new DynmapProjection(getWorldConfig('zth'));
const wait=async(predicate:()=>boolean)=>{const end=Date.now()+12000;while(Date.now()<end){if(predicate())return;await new Promise(r=>setTimeout(r,40));}throw Error('station fixture timed out: '+JSON.stringify({html:document.querySelector('.leaflet-container')?.innerHTML.slice(-1500),errors}));};
function mount(width:number,placement:'E'|'W'|'N'='E',missing=false,options:{nodeId?:string;scenario?:PreviewScenario;name?:string}={}){
  const candidate=structuredClone(config),node=candidate.nodes.find(n=>n.nodeId===(options.nodeId??source.nodeId))!;
  const rule=structuredClone(base);
  rule.id='station-fixture';rule.when={zoom:{min:0,max:8}};rule.representation='geometry';
  rule.label={...rule.label!,visible:true,source:'Name',placement,offsetX:placement==='N'?0:(placement==='W'?-1:1)*(missing?10:width/2+3),offsetY:placement==='N'?-(width/2+3):3.7,candidatePlacement:'aroundAnchor',withDot:false};
  rule.logic={...rule.logic!,overrides:{...rule.logic!.overrides,candidates:{anchor:{candidates:placement==='E'?['E']:placement==='W'?['W']:['N']}}}};
  rule.style={pointSymbol:{kind:'externalImage',image:{mode:'fixed',sourceForm:'url',url:missing?'/missing-station-symbol.png':'/favicon-196.png',presentation:{sizePx:{width,height:width},placement:defaultSymbolPlacement(),halo:{enabled:true,widthPx:.5,color:{mode:'fixed',color:'#000000'}},behavior:{anchor:'geometry',offsetPx:{x:0,y:0},visibility:'independent'}}},fallback:{...basePointFromLegacy({},27),size:5,weight:2,behavior:{anchor:'geometry',offsetPx:{x:0,y:0},visibility:'independent'}}}};
  node.geometryProfiles.Point!.zoomPriority.rules=[rule];
  const report=validateConfigPackage(candidate);if(!report.valid)throw Error(JSON.stringify(report.issues.filter(i=>i.severity==='error').slice(0,5)));
  root.render(<ConfigRuntimePreview config={candidate} node={node} scenario={options.scenario??'singlePoint'} fixture={{features:[{ID:'station-fixture',Class:node.path.class,Kind:node.path.kind,Name:options.name??'本站标签',World:'zth',Type:'Points',CoordP:[[0,-64,-32]]}]}} onMapReady={trackMap} onRuntimeError={error=>errors.push(error.message)}/>);
}
const label=()=>map&&[...map.getPane('ria-label')?.querySelectorAll<HTMLElement>('*')??[]].find(e=>e.textContent==='本站标签'&&!e.children.length);
const symbol=()=>[...document.querySelectorAll<HTMLElement>('.ria-config-image-marker,.ria-config-shape-marker')].find(e=>e.getBoundingClientRect().width>0);
const rect=(element:Element)=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
const overlap=(a:ReturnType<typeof rect>,b:ReturnType<typeof rect>)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
Object.assign(window,{diagnosticFixture:{
  mount:(target='STA',scenario:PreviewScenario='singlePoint',name?:string)=>{const node=target==='STA'?source:config.nodes.find(n=>n.path.class==='ISP'&&n.geometryProfiles.Point)!;if(!node)throw Error('Missing non-STA point fixture');mount(35,'E',false,{nodeId:node.nodeId,scenario,name});},
  unmount:()=>root.render(null),
  empty:()=>map!.getContainer().dispatchEvent(new CustomEvent('ria:point-neighbor-status',{detail:[]})),
  emit:(rows:unknown[])=>map!.getContainer().dispatchEvent(new CustomEvent('ria:point-neighbor-status',{detail:rows})),
  snapshot:()=>({mounts:diagnostics.mounts,events:diagnostics.events,viewportEvents:diagnostics.viewportEvents,rows:diagnostics.rows,center:map!.getCenter(),zoom:map!.getZoom(),size:map!.getSize(),labels:[...map!.getPane('ria-label')!.querySelectorAll<HTMLElement>('.leaflet-marker-icon')].map(e=>({html:e.innerHTML,style:e.getAttribute('style')}))}),
  container:()=>map!.getContainer(),errors,
},runStationLayoutChecks:async()=>{
  const results=[];
  for(const width of [15,35,70])for(const placement of ['E','W','N'] as const){
    mount(width,placement);
    await new Promise(r=>setTimeout(r,350));
    await wait(()=>Boolean(map&&label()&&symbol()&&Math.abs(symbol()!.getBoundingClientRect().width-width)<2&&!document.body.textContent?.includes('预览更新中')));
    await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
    const l=rect(label()!),s=rect(symbol()!);if(overlap(l,s))throw Error('label covers own symbol '+JSON.stringify({width,placement,l,s}));
    if(placement==='E'&&l.x<=s.x+s.w||placement==='W'&&l.x+l.w>=s.x||placement==='N'&&l.y+l.h>=s.y)throw Error('configured candidate direction was ignored '+JSON.stringify({width,placement,l,s}));
    const container=map!.getContainer().getBoundingClientRect(),anchor=map!.latLngToContainerPoint(projection.locationToLatLng(0,-64,-32));
    if(Math.abs(s.x+s.w/2-container.x-anchor.x)>1||Math.abs(s.y+s.h/2-container.y-anchor.y)>1)throw Error('geometry symbol moved with label');
    map!.panBy([24,13],{animate:false});await new Promise(r=>setTimeout(r,250));await wait(()=>Boolean(label()&&symbol()));
    if(overlap(rect(label()!),rect(symbol()!)))throw Error('cached pan layout covers own symbol');
    const afterLabel=rect(label()!),afterSymbol=rect(symbol()!);
    if(Math.abs((afterLabel.x-afterSymbol.x)-(l.x-s.x))>1||Math.abs((afterLabel.y-afterSymbol.y)-(l.y-s.y))>1)throw Error('small pan changed a stable configured placement');
    results.push({width,placement,label:l,symbol:s,zoom:map!.getZoom()});
  }
  mount(35,'E',true);await wait(()=>Boolean(label()&&document.querySelector('.ria-config-shape-marker')));
  if(overlap(rect(label()!),rect(symbol()!)))throw Error('failed image fallback covers label');
  if(errors.length)throw Error(errors.join(';'));
  return {results,fallback:true,errors};
}});
