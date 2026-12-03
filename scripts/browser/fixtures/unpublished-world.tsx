import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MapContainer,useMap} from 'react-leaflet';
import RuleDrivenLayer from '../../../src/components/Rules/core/RuleDrivenLayer';
import {DynmapProjection,ZTH_FLAT_CONFIG,createDynmapCRS} from '../../../src/lib/DynmapProjection';
import {MAP_ZOOM_BOUNDS,toLeafletZoom} from '../../../src/lib/mapZoom';
import {applyApplicationSettings} from '../../../src/core/project/applicationRuntime';
import {setRuntimeConfiguration} from '../../../src/configRuntime/runtimeDataView';
import {compileConfigRuntime} from '../../../src/configStudio/runtime';
import {useRuleDataStore} from '../../../src/store/ruleDataStore';
import {useLoadingStore} from '../../../src/store/loadingStore';
import {LoadingOverlay} from '../../../src/components/Loading/LoadingOverlay';
import MeasuringModule from '../../../src/components/Mapping/core/MeasuringModule';
import '../../../src/styles/index.css';
import 'leaflet/dist/leaflet.css';
const identity=await fetch('/configuration/current.json').then(r=>r.json()),config=await fetch(identity.configUrl).then(r=>r.json());
applyApplicationSettings(config.application);setRuntimeConfiguration(config);
const scenario=new URLSearchParams(location.search).get('scenario'),original=window.fetch.bind(window),calls:string[]=[];
let published=false;
const manifest={schemaVersion:'openriamap.world-release-manifest.v2',releaseId:'test-global',worldId:'laputa',chunkCatalogKeys:[],chunkCount:0,featureCount:0};
const bytes=new TextEncoder().encode(JSON.stringify(manifest)),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
window.fetch=async(input,init)=>{
  const url=String(input instanceof Request?input.url:input);calls.push(url);
  if(url.includes('_release-set.json')){
    if(scenario==='network')throw new TypeError('fixture network failure');
    return new Response(JSON.stringify(scenario==='invalid'?{schemaVersion:'invalid'}:{schemaVersion:'openriamap.current-release-set.v2',releaseId:'test-global',formalVersion:44,worlds:published?['laputa']:['zth']}));
  }
  if(url.includes('current/worlds/laputa.json'))return new Response(JSON.stringify({schemaVersion:'openriamap.current-world.v2',releaseId:'test-global',formalVersion:44,worldId:'laputa',worldManifestKey:'releases/test-global/manifests/worlds/laputa.json',worldManifestSha256:sha}));
  if(url.includes('manifests/worlds/laputa.json'))return new Response(bytes);
  if(new URL(url,location.href).origin!==location.origin)throw Error('Unexpected external fixture request: '+url);
  return original(input,init);
};
const runtime=compileConfigRuntime(config,true),projection=new DynmapProjection(ZTH_FLAT_CONFIG);
function Ready({ready}:{ready:(map:any)=>void}){const map=useMap();React.useEffect(()=>ready(map),[map]);return null;}
function Fixture(){
  const [map,setMap]=useState<any>(null),[openSignal,setOpenSignal]=useState(0),dataset=useRuleDataStore(s=>s.datasets.laputa),failure=useRuleDataStore(s=>s.dataSourceFailure),loading=useLoadingStore(s=>s.isLoading);
  const mapRef=React.useMemo(()=>({current:map}),[map]),projectionRef=React.useRef(projection);
  Object.assign(window,{unpublishedFixture:{calls,dataset,failure,loading,stages:useLoadingStore.getState().stages}});
  return <><p role="status">{failure?'加载失败':dataset?.unpublished?'尚未发布，可开始采集':dataset?'正式世界已发布':'加载中'} · {loading?'等待首帧':'首帧已完成'}</p>
    <button onClick={()=>{published=true;void useRuleDataStore.getState().refreshWorlds(['laputa']);}}>模拟首次发布后重新检查</button>
    <button onClick={()=>setOpenSignal(value=>value+1)}>打开未发布世界采集入口</button>
    <MapContainer style={{height:600,width:1000}} center={[0,0]} zoom={toLeafletZoom(6)} crs={createDynmapCRS(ZTH_FLAT_CONFIG)} {...MAP_ZOOM_BOUNDS}>
      <Ready ready={setMap}/>{map?<RuleDrivenLayer mapReady map={map} projection={projection} worldId="laputa" visible activeButtonIds={[]} bypassButtonFilter configRuntime={runtime} floorPanelMode="hidden"/>:null}
    </MapContainer>{map?<MeasuringModule configRuntime={config} disablePackageUpload mapReady leafletMapRef={mapRef} projectionRef={projectionRef} currentWorldId="laputa" openSignal={openSignal}/>:null}<LoadingOverlay/></>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
