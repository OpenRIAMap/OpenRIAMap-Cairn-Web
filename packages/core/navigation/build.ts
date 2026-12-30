import {normalizedRecordWorld} from '../../../src/core/foundation/relations';
import {scopeRows} from '../../../src/core/foundation/classificationScope';
import {navigationTable,roadTravelProfiles,type Coordinate} from '../../../src/core/navigation/parameters';
import {readRail,railGraph} from '../../../src/core/navigation/rail';
import {parseRoadFromRaw,buildRoadGraph,DEFAULT_EPS} from '../../../src/core/navigation/road';
import {readTeleportPoints,buildTeleportInternalGraph} from '../../../src/core/navigation/teleport';
import {matchesRaw} from '../../../src/core/navigation/selection';
import {teleportNodeAvailable} from '../../../src/core/navigation/teleportAvailability';
import type {Mode,Parameters,ReturnPoint,View} from './contract';

export class Rejection extends Error {}
export function reject(code:string):never {throw new Rejection(code);}
const positive=(v:number)=>Number.isFinite(v)&&v>0;
export const point=(p:Coordinate)=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const message=()=>reject('NETWORK_SCHEMA_INVALID');

export function records(view:View,params:Parameters){
  const rows:Record<string,unknown>[]=[];
  const cursors=new Set<string>();
  let cursor:string|undefined;
  do {
    const page=view.query({order:'source',limit:10000},cursor);
    if(page.status!=='ok')reject(page.diagnostics[0]?.code??'COVERAGE_INCOMPLETE');
    for(const row of page.value.records){
      const world=params.configuration?normalizedRecordWorld(params.configuration,row,view.identity.worldId)
        :String(row.World??view.identity.worldId);
      if(world!==view.identity.worldId)reject('WORLD_MISMATCH');
      rows.push(row);
    }
    cursor=page.value.nextCursor;
    if(cursor&&cursors.has(cursor))reject('COVERAGE_INCOMPLETE');
    if(cursor)cursors.add(cursor);
  }while(cursor);
  return rows;
}

function returnPoints(p:Parameters,worldId:string):ReturnPoint[]{
  if(p.returns)return p.returns.filter(x=>x.worldId===worldId);
  if(!p.native)return [];
  const table=navigationTable(p,p.settings.teleport.hubTableId,'teleportHub');
  const result:ReturnPoint[]=[];
  for(const row of table.rows){
    const hub=row.functionValue;
    if(!hub||typeof hub!=='object'||!('returnPoints'in hub))continue;
    const world=p.configuration?normalizedRecordWorld(p.configuration,{World:hub.world}):hub.world;
    if(world!==worldId)continue;
    for(const v of hub.returnPoints)result.push({id:v.id,name:v.label[p.language]||v.label.zh||v.id,worldId,coord:{x:v.x,y:v.y,z:v.z}});
  }
  return result;
}

export function compile(mode:Mode,rows:Record<string,unknown>[],p:Parameters,worldId:string){
  const {common,rail,teleport,road}=p.settings;
  if(!positive(common.walkSpeed)||!positive(common.elytraSpeed))reject('NETWORK_SCHEMA_INVALID');
  const required=mode==='rail'?['lines','platforms','stations','stationAreas']:
    mode==='road'?['roads']:['teleportPoints','warpPoints'];
  for(const key of required){
    const range=Object.entries(p.settings[mode].selectors).find(([k])=>k===key)?.[1];
    if(!range||!scopeRows(range).some(r=>r.condition==='include'&&r.path?.class))reject('NETWORK_SCHEMA_INVALID');
  }
  if(mode==='rail'){
    const {transferWalkSpeed,railRideSpeed,transferCostFactor,normalPlatformTransferCost}=rail.parameters;
    if(![transferWalkSpeed,railRideSpeed,transferCostFactor].every(positive)||
       !Number.isFinite(normalPlatformTransferCost)||normalPlatformTransferCost<0)reject('NETWORK_SCHEMA_INVALID');
    const parsed=readRail(rows,p,message);
    if([...parsed.plfs.values()].some(x=>x.turnout?.diagnostics.length))reject('NETWORK_SCHEMA_INVALID');
    const prepared=railGraph(parsed,p,p.allowManualTurnouts===true);
    return {mode,parsed,prepared} as const;
  }
  if(mode==='road'){
    // Auxiliary use is separately authorized by the caller. The panel switch is not that authorization.
    const enabled={...p,settings:{...p.settings,road:{...road,enabled:true}}};
    const profiles=roadTravelProfiles(enabled);
    const features=rows.flatMap(row=>{
      if(!matchesRaw(road.selectors.roads,row))return [];
      const roadFeature=parseRoadFromRaw(row,enabled);
      if(!roadFeature)reject('NETWORK_SCHEMA_INVALID');
      return [roadFeature];
    });
    return {mode,profiles,graph:buildRoadGraph(features,DEFAULT_EPS)} as const;
  }
  const selected=rows.filter(r=>matchesRaw(teleport.selectors.warpPoints,r)||matchesRaw(teleport.selectors.teleportPoints,r));
  const ids=new Set<string>();
  for(const row of selected){
    const id=String(row.ID??'').trim();
    if(!id||ids.has(id))reject('NETWORK_SCHEMA_INVALID');
    ids.add(id);
  }
  const result=readTeleportPoints(selected,p,message);
  const returns=returnPoints(p,worldId);
  if(returns.some(r=>!r.id||!point(r.coord))||new Set(returns.map(r=>r.id)).size!==returns.length)reject('NETWORK_SCHEMA_INVALID');
  return {mode,returns,disabled:result.excluded>0||selected.some(r=>!teleportNodeAvailable(r)),
    graph:buildTeleportInternalGraph(result.points,worldId,24)} as const;
}
export type Built=ReturnType<typeof compile>;
