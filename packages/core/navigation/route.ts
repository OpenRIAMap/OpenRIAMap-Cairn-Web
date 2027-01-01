import {solveRail} from '../../../src/core/navigation/rail';
import {solveRoad,type RoadGraphCache} from '../../../src/core/navigation/road';
import {solveTeleport} from '../../../src/core/navigation/teleport';
import {point,reject,type Built} from './build';
import type {Query,Segment,Parameters,Itinerary} from './contract';
import type {Signal} from '../../../src/core/navigation/parameters';

type Trip=Omit<Itinerary,'routeRef'|'worldId'|'mode'|'viewRef'|'networkRef'|'estimated'>;
export async function route(net:Built,p:Parameters,q:Query,signal:Signal,
    road?:(()=>Promise<RoadGraphCache>)):Promise<Trip>{
  const segments:Segment[]=[];
  const {worldId}=q;
  const estimates=q.estimates!==false;
  const fly=estimates&&q.useElytra===true;
  const via=fly?'estimatedElytra':'estimatedWalk';
  const {walkSpeed,elytraSpeed}=p.settings.common;
  const endpoint=(v:Query['start'])=>{
    if('buildingId' in v){
      if(net.mode!=='rail'||!net.parsed.buildings.has(v.buildingId))reject('NO_ROUTE');
      return net.parsed.buildings.get(v.buildingId)!.representativePoint;
    }
    if(!point(v))reject('NETWORK_SCHEMA_INVALID');
    return v;
  };
  const startCoord=endpoint(q.start),endCoord=endpoint(q.end);
  const options={worldId,startCoord,endCoord,allowEstimates:estimates,useElytra:fly,signal};
  if(net.mode==='rail'){
    const preference=q.preference??'time';
    if(!['time','distance','transfers'].includes(preference))reject('MODE_UNSUPPORTED');
    const result=await solveRail({...options,mode:preference,interCompEnabled:q.connect!==false,
      startBuildingId:'buildingId'in q.start?q.start.buildingId:undefined,
      endBuildingId:'buildingId'in q.end?q.end.buildingId:undefined},net.parsed,p,road,net.prepared);
    if(!result.ok||!result.costs)reject('NO_ROUTE');
    let extra=0,accessSeconds=0;
    const access=(distance:number,geometry:Segment['geometry'])=>{
      if(distance<=0.01)return;
      if(!estimates)reject('NO_ROUTE');
      const seconds=distance/(fly?elytraSpeed:walkSpeed);
      accessSeconds+=seconds;
      extra+=distance;
      segments.push({action:'access',via,estimated:true,distance,seconds,costSeconds:seconds,geometry});
    };
    access(result.access!.startToBuildingDistance,[startCoord,result.startResolvedBuilding!.point]);
    for(const step of result.costs.steps){
      const transport=step.transferType==='interComponentRoadWalk'?'roadWalk':
        step.transferType==='interComponentEstimatedWalk'?'estimatedWalk':
        step.transferType==='interComponentEstimatedFly'?'estimatedElytra':'rail';
      segments.push({action:step.kind==='switch'&&step.transferType==='samePlatformTransfer'?'wait':step.kind,
        from:step.from,to:step.to,via:transport,estimated:transport.startsWith('estimated'),
        featureId:step.operation?.id??step.lineId,transferType:step.transferType,turn:step.operation,
        distance:step.distance,seconds:step.seconds,costSeconds:step.costSeconds,geometry:step.coordinates});
    }
    access(result.access!.endToBuildingDistance,[result.endResolvedBuilding!.point,endCoord]);
    return {segments,totalDistance:result.journey!.distance,physicalSeconds:result.journey!.physicalSeconds,
      cost:result.costs.weight+(preference==='distance'?extra:accessSeconds),ranking:preference,transfers:result.transferCount};
  }
  if(net.mode==='road'){
    const profile=q.travelMode===undefined?net.profiles[0]:net.profiles.find(m=>m.code===q.travelMode);
    if(!profile)reject('MODE_UNSUPPORTED');
    if(!net.graph.segIndex.length)reject('NO_ROUTE');
    const valid=net.graph.segIndex.filter(s=>!s.edgeRef.modeSet||s.edgeRef.modeSet.has(profile.code));
    if(!valid.some(s=>s.edgeRef.enter)||!valid.some(s=>s.edgeRef.exit))reject('ROAD_RESTRICTED');
    if([q.startLevel,q.endLevel].some(n=>n!==undefined&&(!Number.isFinite(n)||Math.abs(n)>10)))reject('NETWORK_SCHEMA_INVALID');
    const result=await solveRoad(net.graph,p,{...options,travelModeCode:profile.code,defaultSpeed:profile.speed,
      startLevelPref:q.startLevel,endLevelPref:q.endLevel,elytraSpeed,connect:q.connect});
    if(!result.ok)reject(result.failure??'NO_ROUTE');
    for(const leg of result.segments){
      segments.push({action:leg.kind,via:leg.kind==='road'?'road':leg.accessMode==='elytra'?'estimatedElytra':'estimatedWalk',
        estimated:leg.kind==='access',featureId:leg.roadId||undefined,travelMode:leg.kind==='road'?profile.code:undefined,
        level:leg.level,distance:leg.distance,seconds:leg.timeSeconds,costSeconds:leg.timeSeconds,geometry:leg.coords});
    }
    return {segments,totalDistance:result.totalDistance,physicalSeconds:result.totalTimeSeconds,cost:result.cost!,
      ranking:'roadScore',transfers:0};
  }
  if(!net.graph.teleportEdges.length)reject(net.disabled?'TARGET_DISABLED':'NO_ROUTE');
  const rp=net.returns.find(x=>x.id===q.returnPointId);
  if(q.returnPointId!==undefined&&!rp)reject('RETURN_POINT_UNKNOWN');
  const result=await solveTeleport(net.graph,{...options,walkSpeed,elytraSpeed,
    returnToHub:rp?{enabled:true,returnPointId:rp.id}:undefined},rp);
  if(!result.ok)reject('NO_ROUTE');
  for(const leg of result.segments){
    if(leg.kind==='fly'&&!leg.distance)continue;
    segments.push({action:leg.kind==='fly'?'access':leg.kind,via:leg.kind==='fly'?via:'teleport',
      featureId:leg.kind==='teleport'?leg.tpId:leg.kind==='personal_return'?leg.returnPointId:undefined,
      estimated:leg.kind==='fly',distance:leg.kind==='fly'?leg.distance:0,
      seconds:leg.timeSeconds,costSeconds:leg.timeSeconds,geometry:[leg.from,leg.to]});
  }
  return {segments,totalDistance:result.totalDistance,physicalSeconds:result.totalTimeSeconds,
    cost:result.totalTimeSeconds,ranking:'time',transfers:result.teleportCount,usedHub:result.usedHub};
}


import {railGraph,readRail} from '../../../src/core/navigation/rail';
import {readTeleportPoints} from '../../../src/core/navigation/teleport';
import {parseRoadFromRaw,buildRoadGraph,DEFAULT_EPS,type Edge} from '../../../src/core/navigation/road';
import {roadTravelProfiles,type Coordinate,type NavigationContext,type Message} from '../../../src/core/navigation/parameters';
import {planarDistance,type JourneyGraph,type JourneyLeg,type JourneyOptions,type JourneyPort} from '../../../src/core/navigation/crossNetwork';

// Build a query-local view. Neither temporary split points nor user settings are written to a cached graph.
export function journeyGraph(items:Record<string,unknown>[],context:NavigationContext,message:Message,
 o:JourneyOptions,query:Omit<JourneyGraph,'ports'|'edges'>,prepared?:{
  rail:{normal:ReturnType<typeof railGraph>;manual:ReturnType<typeof railGraph>};
  road:ReturnType<typeof buildRoadGraph>;teleport:ReturnType<typeof readTeleportPoints>;
 }):JourneyGraph{
 const ports:JourneyPort[]=[],edges=new Map<string,JourneyLeg[]>();
 const add=(edge:JourneyLeg)=>{const list=edges.get(edge.from)??[];list.push(edge);edges.set(edge.from,list)};
 const {settings}=context;
 if(o.rail&&settings.rail.enabled){
  const g=prepared?.rail[o.manual?"manual":"normal"]??railGraph(readRail(items,context,message),context,o.manual);
  const board=new Set<string>(),alight=new Set<string>();
  for(const rows of g.graph.edgesFrom.values())for(const e of rows){
   if(e.kind==='board')board.add(e.from);
   if(e.kind==='alight')alight.add(e.to);
   add({from:'r/'+e.from,to:'r/'+e.to,network:e.kind==='ride'?'rail':undefined,
    label:e.lineName??({switch:'站内换乘',walk:'站内步行',ride:'乘车',board:'登车',alight:'下车'}[e.kind]),
    line:e.lineId,direction:e.direction,operation:e.turnoutOperation?e.turnoutOperation.name+' · '+e.turnoutOperation.control:undefined,
    distance:e.physicalDistance??e.distance,seconds:e.physicalTimeSeconds,cost:e.timeSeconds,
    transfers:e.transferInc,coords:e.overlayCoords??[],auxiliary:e.kind==='walk',alight:e.kind==='alight'});
  }
  for(const [building,platforms] of g.buildingPlatforms){
   const b=g.buildings.get(building);if(!b)continue;
   for(const pid of platforms){
    const link='P:'+pid,inner='r/'+link,id='station/'+JSON.stringify([building,pid]);
    const enter=board.has(link),exit=alight.has(link);
    ports.push({id,point:b.representativePoint,network:'rail',enter,exit});
    const access={distance:0,seconds:0,label:b.name,coords:[b.representativePoint]};
    if(enter)add({...access,from:id,to:inner});
    if(exit)add({...access,from:inner,to:id});
   }
  }
 }
 if(o.publicTeleport&&o.allowTeleport&&settings.teleport.enabled){
  const {points}=prepared?.teleport??readTeleportPoints(items,context,message);
  for(const p of points){
   const from='trigger/'+p.id,to='arrival/'+p.id;
   ports.push({network:'teleport',id:from,point:p.src,enter:true,exit:false,hub:p.hub},
    {network:'teleport',id:to,point:p.tgt,enter:false,exit:true});
   add({from,to,network:'teleport',distance:planarDistance(p.src,p.tgt),seconds:0,label:p.name,line:p.id,coords:[p.src,p.tgt]});
  }
 }
 if(settings.road.enabled){
  const profiles=roadTravelProfiles(context).filter(v=>v.code===o.road||v.code==='WALK');
  if(!profiles.some(v=>v.code===o.road))throw Error('请重选道路出行方式');
  const roads=prepared?[]:items.map(r=>parseRoadFromRaw(r,context)).filter((r):r is NonNullable<typeof r>=>!!r);
  const g=prepared?.road??buildRoadGraph(roads,DEFAULT_EPS);
  const put=(from:string,to:string,e:Edge,a:Coordinate,b:Coordinate,d:number)=>{
   for(const mode of profiles){
    if(e.modeSet&&!e.modeSet.has(mode.code))continue;
    const v=e.speed&&e.speed>0?e.speed:mode.speed;
    add({from,to,network:'road',code:mode.code,label:e.roadName+' · '+mode.name,line:e.roadId,
     distance:d,seconds:d/v,coords:[a,b]});
   }
  };
  const initials=new Map<string,JourneyPort>(),main=new Set<Edge>();
  const register=(id:string,point:Coordinate,e:Edge,enter:boolean,exit:boolean)=>{
   const prev=initials.get(id);
   initials.set(id,{id,network:'road',point,level:e.level,air:e.level===0,
    enter:!!prev?.enter||(e.enter&&enter),exit:!!prev?.exit||(e.exit&&exit)});
  };
  const tips=new Map<string,Coordinate>(),degree=new Map<string,number>();
  const parent=new Map<string,string>();
  function find(n:string){let k=n;while(parent.has(k))k=parent.get(k)!;if(n!==k)parent.set(n,k);return k}
  for(const [n,rows] of g.edgesFrom)for(const e of rows){
   const left=find(n),right=find(e.to);if(left!==right)parent.set(left,right);
  }
  for(const seg of g.segIndex)for(const n of [seg.n1,seg.n2])degree.set(n,(degree.get(n)??0)+1);
  for(const [n,num]of degree)if(num!==2)tips.set(n,g.nodes.get(n)!);
  const samples=[...tips.values(),query.start,query.end,...query.returns.map(r=>r.point),...ports.map(p=>p.point)];
  const projection=Math.max(...(['end','facility','gap'] as const).flatMap(k=>{
   const v=o.limits.estimates[k];
   return [v.walk.default,o.fly?v.flight.default:0];
  }));
  const cells=Math.ceil(projection/256);
  const grids=new Map<string,Coordinate[]>();
  const ix=(n:number)=>Math.floor(n/256);
  for(const pt of samples){
   const k=ix(pt.x)+'/'+ix(pt.z),bucket=grids.get(k)??[];bucket.push(pt);grids.set(k,bucket);
  }
  for(const [index,s]of g.segIndex.entries()){
   const e=s.edgeRef;
   main.add(e);
   const from='d/'+s.n1,to='d/'+s.n2;
   register(from,s.a,e,true,!e.oneway);register(to,s.b,e,!e.oneway,true);
   const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,den=dx*dx+dz*dz;
   const cuts=new Set<number>();
   const candidates=new Set([query.start,query.end]);
   // Bound the candidate lookup, not the permitted transfer distance.
   if(den>16e6||samples.length<800||cells>12)for(const p of samples)candidates.add(p);
   else for(let i=ix(Math.min(s.a.x,s.b.x))-cells;i<=ix(Math.max(s.a.x,s.b.x))+cells;i++)
    for(let j=ix(Math.min(s.a.z,s.b.z))-cells;j<=ix(Math.max(s.a.z,s.b.z))+cells;j++)
     for(const pt of grids.get(i+'/'+j)??[])candidates.add(pt);
   if(e.enter||e.exit)for(const p of candidates){
    const t=((p.x-s.a.x)*dx+(p.z-s.a.z)*dz)/den;
    if(t>0&&t<1&&Math.hypot(s.a.x+t*dx-p.x,s.a.z+t*dz-p.z)<=projection)cuts.add(t);
   }
   let prev=from,a=s.a;
   for(const t of [...cuts].sort((x,y)=>x-y).concat(1)){
    const b=t===1?s.b:{x:s.a.x+t*dx,y:(s.a.y??0)+t*((s.b.y??0)-(s.a.y??0)),z:s.a.z+t*dz};
    const id=t===1?to:'mid/'+index+'/'+t;
    if(t!==1){register(id,b,e,true,true);initials.get(id)!.component=find(s.n1)}
    put(prev,id,e,a,b,planarDistance(a,b));
    if(!e.oneway)put(id,prev,e,b,a,planarDistance(a,b));
    prev=id;a=b;
   }
  }
  const originals=new Set(g.segIndex.flatMap(x=>[JSON.stringify([x.n1,x.n2,x.edgeRef.roadId]),...(!x.edgeRef.oneway?[JSON.stringify([x.n2,x.n1,x.edgeRef.roadId])]:[])]));
  for(const [n,rows] of g.edgesFrom)for(const edge of rows)if(!main.has(edge)&&!originals.has(JSON.stringify([n,edge.to,edge.roadId])))
   put('d/'+n,'d/'+edge.to,edge,edge.geom[0],edge.geom[1],edge.distance);
  for(const v of initials.values()){v.component??=find(v.id.slice(2));ports.push(v)}
 }
 return {...query,ports,edges};
}
