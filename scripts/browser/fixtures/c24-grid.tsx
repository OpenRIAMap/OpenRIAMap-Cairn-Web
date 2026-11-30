import React,{useRef,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../../../src/styles/index.css';
import AssistLineTools,{type AssistLineToolsHandle} from '../../../src/components/Mapping/tools/AssistLineTools';
import type {DynmapProjection} from '../../../src/lib/DynmapProjection';
function Fixture(){
 const mapRef=useRef<L.Map|null>(null),projectionRef=useRef<DynmapProjection|null>(null),assist=useRef<AssistLineToolsHandle>(null),[ready,setReady]=useState(false);
 useEffect(()=>{const map=L.map('grid-map',{crs:L.CRS.Simple,zoomControl:false,attributionControl:false,zoomAnimation:false}).setView([0,0],0);mapRef.current=map;projectionRef.current={locationToLatLng:(x:number,_y:number,z:number)=>L.latLng(-z,x),latLngToLocation:(p:L.LatLng)=>({x:p.lng,y:-64,z:-p.lat})} as DynmapProjection;(window as any).gridHarness={snap:()=>assist.current?.transformWorldPoint({x:1,z:4}),zoom:()=>{map.setZoom(1);}};setReady(true);return()=>{map.remove();};},[]);
 return <AssistLineTools ref={assist} mapReady={ready} leafletMapRef={mapRef} projectionRef={projectionRef} contextKey="local-grid" defaultPanelPosition={{x:16,y:100}}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
