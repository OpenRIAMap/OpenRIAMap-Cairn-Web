import React,{useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MapContainer,useMap} from 'react-leaflet';
import type L from 'leaflet';
import {createDynmapCRS,DynmapProjection,ZTH_FLAT_CONFIG} from '../../../src/lib/DynmapProjection';
import {MAP_ZOOM_BOUNDS,toLeafletZoom} from '../../../src/lib/mapZoom';
import RuleDrivenLayer from '../../../src/components/Rules/core/RuleDrivenLayer';
import {compileConfigRuntime} from '../../../src/configStudio/runtime';
import {applyApplicationSettings} from '../../../src/core/project/applicationRuntime';
import type {ConfigPackageV3} from '../../../src/configStudio/types';
import {RoadContinuousRenderer} from '../../../src/components/Rules/rendering/roadContinuousRenderer';
import {ConfigDialog} from '../../../src/configStudio/ConfigDialog';
import {MigrationNotices,type MigrationNoticeVisibility} from '../../../src/configStudio/MigrationNotices';
import {setMigrationAttachment,getWorkspaceState,subscribeWorkspace} from '../../../src/configStudio/workspaceController';
import {useSyncExternalStore} from 'react';
import '../../../src/styles/index.css';
import 'leaflet/dist/leaflet.css';

const identity=await fetch('/configuration/current.json').then(r=>r.json());
const config=await fetch(identity.configUrl).then(r=>r.json()) as ConfigPackageV3;
applyApplicationSettings(config.application);
// Only this isolated fixture changes rules, to exercise precise zoom boundaries.
const bud=config.nodes.find(n=>n.path.class==='BUD'&&n.path.kind==='NOM'&&n.path.skind==='RES')!;
const profile=bud.geometryProfiles.Polygon!;
const body=profile.zoomPriority.rules.slice().reverse().find(rule=>rule.representation==='geometry')!;
body.interaction={triggers:{boundary:true,interior:true,label:true,line:false,point:true}};
profile.zoomPriority.rules=[{...body,id:'selection-zoom-five',when:{zoom:{min:5,max:8}}}];
for(const n of config.nodes.filter(n=>n.path.class==='ROD'))for(const rule of n.geometryProfiles.LineString?.zoomPriority.rules??[])if(rule.interaction)rule.interaction.triggers.line=true;
const renderers=new Set<RoadContinuousRenderer>();let disposals=0;
const updateRoads=RoadContinuousRenderer.prototype.update,disposeRoads=RoadContinuousRenderer.prototype.dispose;
RoadContinuousRenderer.prototype.update=function(inputs){renderers.add(this);return updateRoads.call(this,inputs);};
RoadContinuousRenderer.prototype.dispose=function(){disposals++;return disposeRoads.call(this);};
const metrics=()=>({instances:renderers.size,disposals,draws:[...renderers].reduce((n,r)=>n+r.diagnostics.draws,0),plans:[...renderers].reduce((n,r)=>n+r.diagnostics.plans,0)});
const dataset={features:[
  {ID:'STABILITY_A',Name:'稳定道路甲',World:'zth',Class:'ROD',Kind:'PRI',Type:'Polyline',Level:0,CoordL:[[[-160,-64,0],[0,-64,0],[.5,-64,.5],[160,-64,.5]]]},
  {ID:'STABILITY_B',Name:'稳定道路乙',World:'zth',Class:'ROD',Kind:'PRI',Type:'Polyline',Level:0,CoordL:[[[160,-64,.5],[240,-64,.5]]]},
  {ID:'STABILITY_AREA',Name:'五级显示建筑',World:'zth',Class:'BUD',Kind:'NOM',SKind:'RES',Type:'Polygon',CoordG:[[[[-20,-64,25],[20,-64,25],[20,-64,65],[-20,-64,65]],[[7,-64,52],[13,-64,52],[13,-64,58],[7,-64,58]]],[[[60,-64,35],[80,-64,35],[80,-64,55],[60,-64,55]]]]},
]};
function Ready({onReady}:{onReady:(map:L.Map)=>void}){const map=useMap();useEffect(()=>{map.setView(new DynmapProjection(ZTH_FLAT_CONFIG).locationToLatLng(0,-64,0),toLeafletZoom(6));onReady(map);},[map,onReady]);return null;}
function Fixture(){
  const [map,setMap]=useState<L.Map|null>(null),[shown,setShown]=useState(true),[dialog,setDialog]=useState(false);
  const [migrationVisibility,setMigrationVisibility]=useState<MigrationNoticeVisibility>('collapsed');
  const workspace=useSyncExternalStore(subscribeWorkspace,getWorkspaceState);
  useEffect(()=>{if(workspace.migrationOperation)setMigrationVisibility('expanded');},[workspace.migrationOperation]);
  const runtime=useMemo(()=>compileConfigRuntime(config,true),[]),projection=useMemo(()=>new DynmapProjection(ZTH_FLAT_CONFIG),[]);
  const [references,setReferences]=useState<Element[]>([]);
  useEffect(()=>{(window as any).stability={map,projection,config,dataset,metrics,zoom:(value:number)=>{map?.setZoom(toLeafletZoom(value));},close:()=>window.dispatchEvent(new CustomEvent('ria:ruleFeatureCardClose')),point:(x:number,z:number)=>{const p=map!.latLngToContainerPoint(projection.locationToLatLng(x,-64,z)),rect=map!.getContainer().getBoundingClientRect();return {x:p.x+rect.left,y:p.y+rect.top};},capture:()=>setReferences([...document.querySelectorAll('[data-road-continuity]')]),retained:()=>references.length>0&&references.every(element=>element.isConnected),migration:()=>getWorkspaceState().migration};},[map,projection,references]);
  return <><header style={{height:60,display:'flex',gap:12,alignItems:'center'}}>
    <button onClick={()=>setDialog(true)}>整包测试长报告</button><button onClick={()=>document.documentElement.dataset.colorScheme=document.documentElement.dataset.colorScheme==='dark'?'light':'dark'}>切换主题</button>
    <button onClick={()=>setShown(value=>!value)}>切换图层</button>
    <button onClick={()=>setMigrationAttachment({original:{name:'original.zip',type:'application/zip',bytes:new Uint8Array([1,2,3,4]),sha256:'a'.repeat(64)}})}>模拟新导入</button>
    <button onClick={()=>setMigrationAttachment({...getWorkspaceState().migration,resultSha256:'b'.repeat(64)})}>异步补齐摘要</button>
    {workspace.migration&&migrationVisibility==='closed'?<button onClick={()=>setMigrationVisibility('expanded')}>迁移提示</button>:null}
  </header>
  <main style={{height:700,width:1150,margin:10}}><MapContainer style={{height:'100%',width:'100%'}} center={[0,0]} zoom={toLeafletZoom(6)} {...MAP_ZOOM_BOUNDS} crs={createDynmapCRS(ZTH_FLAT_CONFIG)} zoomAnimation><Ready onReady={setMap}/>{map?<RuleDrivenLayer mapReady map={map} projection={projection} worldId="zth" visible={shown} activeButtonIds={[]} bypassButtonFilter runtimeDataset={dataset} disableTransientSources configRuntime={runtime} floorPanelMode="hidden"/>:null}</MapContainer></main>
  <ConfigDialog open={dialog} title="整包下载/上传" onClose={()=>setDialog(false)}><p>{'SHA-256: '+'f'.repeat(2000)}</p>{Array.from({length:80},(_,i)=><p key={i}>服务端摘要 {i} · 本地长报告</p>)}<button>底部测试操作</button></ConfigDialog>
  <MigrationNotices value={workspace.migration} visibility={migrationVisibility} onVisibilityChange={setMigrationVisibility} onReport={report=>setMigrationAttachment({...workspace.migration,report})} onLocate={()=>{}}/>
  </>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
