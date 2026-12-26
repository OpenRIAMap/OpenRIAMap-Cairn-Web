import {installSvgPanReuse} from '../../../src/components/Rules/rendering/svgPanReuse';
/** Manual, frozen production-data comparison fixture. CI uses deterministic
 * small fixtures; this entry deliberately accepts only an explicit local server. */
import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MapContainer,useMap} from 'react-leaflet';
import type L from 'leaflet';
import {ConfigStudio} from '../../../src/configStudio/ConfigStudio';
import {initializeWorkspace,resumeWorkspace} from '../../../src/configStudio/workspaceController';
import {compileConfigRuntime} from '../../../src/configStudio/runtime';
import {applyApplicationSettings} from '../../../src/core/project/applicationRuntime';
import RuleDrivenLayer from '../../../src/components/Rules/core/RuleDrivenLayer';
import {createDynmapCRS,DynmapProjection,getWorldConfig} from '../../../src/lib/DynmapProjection';
import {MAP_ZOOM_BOUNDS,toLeafletZoom} from '../../../src/lib/mapZoom';
import {createDynmapTileLayer} from '../../../src/lib/DynmapTileLayer';
import '../../../src/styles/index.css';
import 'leaflet/dist/leaflet.css';
const params=new URLSearchParams(location.search),server=params.get('server');
if(!server||!/^http:\/\/127\.0\.0\.1:\d+$/.test(server))throw Error('Explicit local frozen-data server required');
const data=await fetch(server+'/frozen').then(r=>r.json()),config=data.config,projection=new DynmapProjection(getWorldConfig('zth'));
const globals=window as unknown as {performanceAudit:Record<string,unknown>};
if(params.get('mode')==='studio'){
  await initializeWorkspace();await resumeWorkspace({schemaVersion:'cairnmap.studio-workspace.v1',config,baselineIdentity:data.identity,generation:0,updatedAt:new Date().toISOString()});
  createRoot(document.getElementById('root')!).render(<ConfigStudio onClose={()=>{}} mountedRecords={[]}/>);
  globals.performanceAudit={config};
}else{
  const runtime=compileConfigRuntime(config);applyApplicationSettings(config.application);
  function Ready({setMap}:{setMap:(map:L.Map)=>void}){const map=useMap();useEffect(()=>{installSvgPanReuse(map);setMap(map);globals.performanceAudit={map,config,projection};
    if(params.get('tiles')==='1'){const layer=createDynmapTileLayer('zth','flat',{});layer.addTo(map);return()=>{layer.remove();};}
  },[map,setMap]);return null;}
  function Audit(){const [map,setMap]=useState<L.Map|null>(null);return <MapContainer style={{position:'fixed',inset:0}} center={projection.locationToLatLng(8792,-64,8352)} zoom={toLeafletZoom(6)} {...MAP_ZOOM_BOUNDS} crs={createDynmapCRS(getWorldConfig('zth'))}>
    <Ready setMap={setMap}/>{map?<RuleDrivenLayer mapReady map={map} projection={projection} worldId="zth" visible activeButtonIds={[]} bypassButtonFilter runtimeDataset={{features:data.features}} disableTransientSources configRuntime={runtime}/>:null}
  </MapContainer>;}
  createRoot(document.getElementById('root')!).render(<Audit/>);
}
