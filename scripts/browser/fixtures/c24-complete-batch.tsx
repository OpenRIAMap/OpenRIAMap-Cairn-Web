import React,{useCallback,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as L from 'leaflet';
import {MapContainer,useMap} from 'react-leaflet';
import {createDynmapCRS,DynmapProjection,ZTH_FLAT_CONFIG} from '../../../src/lib/DynmapProjection';
import {MAP_ZOOM_BOUNDS,toLeafletZoom} from '../../../src/lib/mapZoom';
import RuleDrivenLayer from '../../../src/components/Rules/core/RuleDrivenLayer';
import {compileConfigRuntime} from '../../../src/configStudio/runtime';
import {applyApplicationSettings} from '../../../src/core/project/applicationRuntime';
import {LoadingOverlay} from '../../../src/components/Loading/LoadingOverlay';
import {useLoadingStore} from '../../../src/store/loadingStore';
import {buildCjkGlyphPathPlanResult,buildCjkGlyphPathApproxMetricsResult} from '../../../src/components/Rules/rendering/label/labelGlyphPath';
import {scriptGlyphInkExtents,scriptGlyphWidths} from '../../../src/components/Rules/rendering/label/lineScriptMetrics';
import '../../../src/styles/index.css';
import 'leaflet/dist/leaflet.css';

const identity=await fetch('/configuration/current.json').then(r=>r.json());
const config=await fetch(identity.configUrl).then(r=>r.json());applyApplicationSettings(config.application);
const mode=new URLSearchParams(location.search).get('case')??'main';
if(mode==='independent'){
  const node=config.nodes.find((n:any)=>n.path.class==='BUD'&&n.path.kind==='NOM'&&n.path.skind==='RES');
  for(const rule of node.geometryProfiles.Polygon.zoomPriority.rules){
    const symbol=rule.style?.pointSymbol;
    for(const behavior of [symbol?.fallback?.behavior,symbol?.icon?.item?.behavior])if(behavior){behavior.visibility='independent';behavior.anchor='geometry';}
  }
}
const projection=new DynmapProjection(ZTH_FLAT_CONFIG),runtime=compileConfigRuntime(config,true);
const polygon=(x:number,z:number,w=20)=>[[[[x-w,-64,z-w],[x+w,-64,z-w],[x+w,-64,z+w],[x-w,-64,z+w]]]];
const elementIds=new WeakMap<Element,number>();let elementSequence=0;
function sample(){return [...document.querySelectorAll('.leaflet-marker-icon,.leaflet-tooltip')].filter(e=>(e.getBoundingClientRect().width>0||e.textContent?.trim())&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0').map(e=>{
  if(!elementIds.has(e))elementIds.set(e,++elementSequence);
  const r=e.getBoundingClientRect();return {id:elementIds.get(e),kind:e.className,symbol:e.tagName==='IMG'||e.classList.contains('ria-config-image-marker')||e.classList.contains('ria-config-shape-marker'),text:e.textContent,x:r.x,y:r.y,w:r.width,h:r.height};
});}
function glyphTests(){
  const font='700 11.5px system-ui,-apple-system,Segoe UI,Roboto,sans-serif',text='图书馆连接道';
  const anchor={lineTextOrientationPolicy:'scriptAware',lineTextPathLengthMode:'actualText',textPathPaddingPx:28,cjkGlyphCompactMode:'auto',cjkGlyphMinAdvanceScale:.35};
  const fake={getZoom:()=>4,latLngToContainerPoint:(p:L.LatLng)=>L.point(p.lng,p.lat)} as L.Map;
  const make=(length:number,extra:any={})=>({map:fake,text,pathLatLngs:[L.latLng(0,0),L.latLng(0,length)],font,fontSizePx:11.5,strokeWidthPx:2.5,anchor,...extra});
  const oldPadding=buildCjkGlyphPathPlanResult(make(120));
  const revised=buildCjkGlyphPathPlanResult(make(120,{anchor:{...anchor,textPathPaddingPx:16}}));if(!revised.plan)throw Error('16px padding should fit');
  const ink=scriptGlyphInkExtents(text,font,11.5);
  if(oldPadding.plan)for(let i=1;i<oldPadding.plan.glyphs.length;i++)if(oldPadding.plan.glyphs[i].chainagePx-oldPadding.plan.glyphs[i-1].chainagePx+1e-5<ink[i-1].right+ink[i].left+2.5)throw Error('unreadable old-padding compact');
  for(let i=1;i<revised.plan.glyphs.length;i++)if(revised.plan.glyphs[i].chainagePx-revised.plan.glyphs[i-1].chainagePx+1e-5<ink[i-1].right+ink[i].left+2.5)throw Error('ink/outline overlap');
  let cases=0;
  for(const size of [10,14,20])for(const weight of [400,800])for(const stroke of [0,2,4])for(const spacing of [2,8]){
    const actualFont=`${weight} ${size}px serif`,opts={...make(1000),font:actualFont,fontSizePx:size,strokeWidthPx:stroke,cacheKeyHint:'same-hint',anchor:{...anchor,textPathPaddingPx:0,cjkGlyphSpacingPx:spacing}};
    const full=buildCjkGlyphPathPlanResult(opts),approx=buildCjkGlyphPathApproxMetricsResult(opts);
    if(!full.plan||!approx.metrics||JSON.stringify(full.metrics)!==JSON.stringify(approx.metrics))throw Error('approximation and drawing differ');
    const boxes=scriptGlyphInkExtents(text,actualFont,size);
    for(const length of [60,90,120,160]){
      const plan=buildCjkGlyphPathPlanResult({...opts,pathLatLngs:[L.latLng(0,0),L.latLng(0,length)]}).plan;
      if(plan)for(let i=1;i<plan.glyphs.length;i++)if(plan.glyphs[i].chainagePx-plan.glyphs[i-1].chainagePx+1e-5<boxes[i-1].right+boxes[i].left+stroke)throw Error('compact overlap');
      cases++;
    }
  }
  const mixed='道路AV Park',widths=scriptGlyphWidths(mixed,font,11.5),latin=scriptGlyphWidths('AV Park',font,11.5);
  if(JSON.stringify(widths.slice(2))!==JSON.stringify(latin))throw Error('Latin run kerning changed');
  // A fixed 120px line can fit without compaction with the narrower fallback
  // fonts on Linux. Remove a known amount of spare space from the actual
  // measured natural span, so this exercises compaction on every platform.
  const readableCompact=[];
  for(const extra of [{},{font:'700 6px sans-serif',fontSizePx:6}]){
    const opts=make(1000,{...extra,anchor:{...anchor,textPathPaddingPx:16,cjkGlyphSpacingPx:8}});
    const roomy=buildCjkGlyphPathPlanResult(opts);
    if(!roomy.plan||roomy.plan.compactUsed)throw Error('natural spacing fixture should fit');
    const length=roomy.plan.estimatedTextWidthPx+32-4;
    const tight=buildCjkGlyphPathPlanResult({...opts,pathLatLngs:[L.latLng(0,0),L.latLng(0,length)]});
    if(!tight.plan?.compactUsed||Math.abs(tight.plan.estimatedTextWidthPx-(roomy.plan.estimatedTextWidthPx-4))>1e-5)throw Error('readable whitespace compact should remain available');
    const boxes=scriptGlyphInkExtents(text,opts.font,opts.fontSizePx);
    for(let i=1;i<tight.plan.glyphs.length;i++)if(tight.plan.glyphs[i].chainagePx-tight.plan.glyphs[i-1].chainagePx+1e-5<boxes[i-1].right+boxes[i].left+opts.strokeWidthPx)throw Error('readable compact overlaps ink/outline');
    readableCompact.push({font:opts.font,length,advanceScale:tight.advanceScale});
  }
  const legacy={...make(1000),cacheKeyHint:'legacy-reused',anchor:{...anchor,lineTextOrientationPolicy:'legacyTangent'}};
  const small=buildCjkGlyphPathApproxMetricsResult({...legacy,font:'400 10px serif',fontSizePx:10});
  const large=buildCjkGlyphPathApproxMetricsResult({...legacy,font:'800 20px serif',fontSizePx:20,strokeWidthPx:4});
  if(!small.metrics||!large.metrics||large.metrics.estimatedTextWidthPx<=small.metrics.estimatedTextWidthPx)throw Error('legacy metrics cache ignored typography');
  return {passed:true,cases,oldPadding:oldPadding.failureReason,revisedAdvance:revised.plan.glyphs.map(g=>g.chainagePx),readableCompact};
}
function Ready({onReady}:{onReady:(map:L.Map)=>void}){const map=useMap();useEffect(()=>onReady(map),[map,onReady]);return null;}
function Fixture(){
  const [map,setMap]=useState<L.Map|null>(null),ready=useCallback((m:L.Map)=>setMap(m),[]),[generation,setGeneration]=useState(0),[visible,setVisible]=useState(true);
  const main=mode==='main'||mode==='independent';
  const [dataset,setDataset]=useState(()=>({features:[]}));
  useEffect(()=>{
    const members=Array.from({length:12},(_,i)=>({ID:`MEMBER_${generation}_${i}`,Name:`${generation?'新':'旧'}建筑${i}`,World:'zth',Class:mode==='floor'?'FLR':'BUD',Kind:main||mode==='floor'?'NOM':'SUB',SKind:main||mode==='floor'?'RES':'BUM',...(main?{}:mode==='floor'?{BuildingID:'HOST',NofFloor:String(generation+1)}:{SKind2:'RES',BuildingID:'HOST',NofFloor:String(generation+1)}),Type:'Polygon',CoordG:polygon((i%4)*7-10+(main?0:65),Math.floor(i/4)*7-7+(main?0:45))}));
    if(!main)members.push({...members[0],ID:'OTHER_FLOOR',Name:'其他楼层对象',NofFloor:'3',CoordG:polygon(-65,-40)} as any);
    if(!main)members.push({ID:'HOST',Name:'当前主结构',World:'zth',Class:'BUD',Kind:mode==='floor'?'NOM':'LAR',SKind:'RES',Type:'Polygon',CoordG:polygon(0,0,220)} as any);
    setDataset({features:members} as any);
  },[generation]);
  useEffect(()=>{if(map)(window as any).completeBatch={map,sample,glyphTests,zoom:(z:number)=>{map.setZoom(toLeafletZoom(z),{animate:false});}};},[map]);
  return <><div style={{position:'fixed',top:10,left:60,zIndex:3000}}><button onClick={()=>setGeneration(n=>n+1)}>切换成员</button><button onClick={()=>setVisible(v=>!v)}>显示开关</button></div><MapContainer style={{width:'100vw',height:'100vh'}} center={projection.locationToLatLng(0,-64,0)} zoom={toLeafletZoom(main?4:5)} {...MAP_ZOOM_BOUNDS} crs={createDynmapCRS(ZTH_FLAT_CONFIG)}><Ready onReady={ready}/>{map?<RuleDrivenLayer mapReady map={map} projection={projection} worldId="zth" visible={visible} activeButtonIds={[]} bypassButtonFilter runtimeDataset={dataset} disableTransientSources configRuntime={runtime} floorPanelMode={main?'hidden':'embedded'}/>:null}</MapContainer></>;
}
if(mode==='loading'){
  useLoadingStore.getState().configurationProgress('ready');useLoadingStore.getState().startLoading([{name:'map',label:'正在显示地图'}]);
  createRoot(document.getElementById('root')!).render(<><LoadingOverlay initial={false}/><button style={{position:'fixed',top:0,zIndex:30000}} onClick={()=>useLoadingStore.getState().configurationProgress('error','很长的配置诊断详情'.repeat(300))}>显示错误</button></>);
}else createRoot(document.getElementById('root')!).render(<Fixture/>);
