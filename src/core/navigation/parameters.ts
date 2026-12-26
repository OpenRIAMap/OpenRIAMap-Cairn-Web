import type {ConfigPackageV3, LookupTable} from '../foundation/types';
import type {NavigationSettings, RailwayRole, RailwaySelectors} from '../foundation/navigationTypes';
import {matchesRaw} from './selection';
export type {MultipartCoord as Coordinate} from '../foundation/geometry';
export type Signal = {throwIfAborted():void; yieldTask?:()=>Promise<void>};
export type Message = (key:string, params?:Record<string,string>)=>string;
export type NavigationContext = {
  configuration?:ConfigPackageV3;
  native:boolean;
  settings:NavigationSettings;
  shared:RailwaySelectors;
  tables:LookupTable[];
  language:'zh'|'en';
};
export function sharedRailMatches(role: RailwayRole, record: Record<string,unknown>, context:NavigationContext): boolean { return matchesRaw(context.shared[role]??[],record); }
export function navigationRailMatches(role: RailwayRole, record: Record<string,unknown>, context:NavigationContext): boolean { return sharedRailMatches(role,record,context)&&matchesRaw(context.settings.rail.selectors[role]??[],record); }
export function navigationTable(context:NavigationContext,id:string,kind:'speed'|'teleportHub'):LookupTable {
  const table=context.tables.find(t=>t.id===id);
  if(!table||table.functionKind!==kind||table.valueType!=='string')throw Error(`导航绑定表 ${id} 不存在或格式不兼容。`);
  return table;
}
export function roadTravelProfiles(context:NavigationContext):Array<{code:string;name:string;speed:number}> {
  if(!context.settings.road.enabled)return [];
  return navigationTable(context,context.settings.road.travelModesTableId,'speed').rows.map(row=>{
    if(typeof row.functionValue!=='number'||!Number.isFinite(row.functionValue)||row.functionValue<=0)throw Error('道路出行速度无效。');
    return {code:row.value,name:row.label[context.language]||row.label.zh||row.label.en||row.value,speed:row.functionValue};
  });
}
export function isRailStationPoint(record:Record<string,unknown>):boolean {
  if(record.Type==='Point'||record.Type==='Points')return true;
  if(record.Type==='Polygon'||record.Type==='Polygons')return false;
  if(record.Class==='STB')return false;
  if(record.Class==='SBP')return true;
  return !record.CoordG&&!Array.isArray(record.Conpoints)&&!Array.isArray(record.Flrpoints)&&Boolean(record.CoordP??record.coordinate);
}
