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
