import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {PlayersList} from '../../../src/components/Players/PlayersList';
import {PlayerLayer} from '../../../src/components/Map/PlayerLayer';
import {PlayerDetailCard} from '../../../src/components/PlayerDetail/PlayerDetailCard';
import {panToManualPlayer} from '../../../src/components/Map/playerFocus';
import {getApplicationSettings} from '../../../src/core/project/applicationRuntime';
import {DynmapProjection,createDynmapCRS,getWorldConfig} from '../../../src/lib/DynmapProjection';
import type {Player} from '../../../src/types';
const world=getWorldConfig('zth'),projection=new DynmapProjection(world);
const players:Player[]=[{name:'NearbyFixture',account:'near',x:12,y:64,z:24,health:20,armor:10,world:'zth'},{name:'FarFixture',account:'far',x:25000,y:64,z:-15000,health:20,armor:10,world:'zth'}];
const nativeFetch=window.fetch.bind(window),settings=getApplicationSettings().modules.players;
window.fetch=(input,init)=>{
  const url=String(input);if([settings.endpoint,settings.directEndpoint].some(template=>url.startsWith(template.split('{')[0])))return Promise.resolve(Response.json({players}));
  return nativeFetch(input,init);
};
const map=L.map('map',{crs:createDynmapCRS(world),minZoom:0,maxZoom:8}).setView(projection.locationToLatLng(0,64,0),3);
const diagnostics={map,projection,players,selected:'',navigation:0};Object.assign(window,{playerFixture:diagnostics});
function Fixture(){
  const [selected,setSelected]=useState<Player>();
  const choose=(player:Player)=>{panToManualPlayer(map,projection.locationToLatLng(player.x,player.y,player.z));diagnostics.selected=player.name;setSelected(player);};
  const navigate=()=>{diagnostics.navigation++;};
  return <><PlayerLayer map={map} projection={projection} worldId="zth" players={players} onPlayerClick={choose}/><div id="list"><PlayersList worldId="zth" onClose={()=>{}} onPlayerSelect={choose} onNavigateToPlayer={navigate}/></div><div id="detail">{selected?<PlayerDetailCard player={selected} worldId="zth" onClose={()=>setSelected(undefined)} onNavigate={navigate}/>:null}</div></>;
}
createRoot(document.querySelector('#root')!).render(<Fixture/>);
