import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {buildRoadGraph,type RoadFeature} from '../../../src/core/project/roadNetwork';
import {RoadContinuousRenderer,type RoadRenderInput} from '../../../src/components/Rules/rendering/roadContinuousRenderer';
import {bindGeometryHalo} from '../../../src/components/Rules/rendering/geometryHalo';
import type {DynmapProjection} from '../../../src/lib/DynmapProjection';
const map=L.map('map',{crs:L.CRS.Simple,zoomControl:false,attributionControl:false,zoomAnimation:false}).setView([0,0],0);
const projection={locationToLatLng:(x:number,_y:number,z:number)=>L.latLng(-z,x)} as DynmapProjection;
let renderer:RoadContinuousRenderer|undefined,inputs:RoadRenderInput[]=[],raw:RoadFeature[]=[],clicked='';
function load(kind='cross'){
 renderer?.dispose();for(const input of inputs)map.removeLayer(input.main);inputs=[];clicked='';
 const road=(id:string,points:number[][],level=0):RoadFeature=>({id,name:id,level,coords:points.map(([x,z])=>({x,y:-64,z})),oneway:false,enter:true,exit:true,selfJunction:false});
 raw=kind==='join'?[road('a',[[-150,0],[0,0]]),road('b',[[0,0],[150,0]])]:[road('a',[[-150,0],[150,0]]),road('b',[[0,-150],[0,150]],1)];
 if(kind==='explicit')raw[1].connectL=[{mode:'middle',tgt:'a'}];
 for(const [i,r]of raw.entries()){const pane=map.getPane('road-'+i)??map.createPane('road-'+i);pane.style.zIndex=i===0?'450':'400';
  const main=L.polyline(r.coords.map(p=>[-p.z,p.x]),{pane:'road-'+i,color:i===0||kind==='join'?'#ff0000':'#0000ff',opacity:.5,weight:12,lineCap:'round',interactive:true}).addTo(map);Object.assign(main.options,{halo:{color:'#737373',widthPx:2,cutout:true}});bindGeometryHalo(main,{color:'#737373',widthPx:2,cutout:true});main.on('click',()=>{clicked=r.id;});inputs.push({uid:r.id,id:r.id,main,normalPicking:true});
 }
 // Matching styles also share their category pane in production.
 if(kind==='join'){map.removeLayer(inputs[1].main);inputs[1].main.options.pane='road-0';inputs[1].main.addTo(map);}
 renderer=new RoadContinuousRenderer(map,projection,Promise.resolve(buildRoadGraph(raw,1.5)),error=>{(window as any).roadError=error;});renderer.update(inputs);
}
(window as any).roadHarness={load,disable:()=>{renderer?.dispose();renderer=undefined;},enable:()=>{renderer=new RoadContinuousRenderer(map,projection,Promise.resolve(buildRoadGraph(raw,1.5)),error=>{(window as any).roadError=error;});renderer.update(inputs);},hideUpper:()=>{map.removeLayer(inputs[1].main);renderer?.update([inputs[0]]);},style:()=>{inputs[1].main.setStyle({weight:24});renderer?.update(inputs);},click:()=>clicked,center:()=>{const p=map.latLngToContainerPoint([0,0]);return {x:p.x,y:p.y};},pan:()=>{map.panBy([70,40],{animate:false});},map};
load();
