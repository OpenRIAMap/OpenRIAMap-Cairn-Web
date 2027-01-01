import {preparedRows} from '../../hosts/ria/browseIndex';
import { assertNavigationInput, captureNavigationContext, type NavigationContext } from './navigationRuntime';
import type { Coordinate } from '@/types';
import type { RouteHighlightData, RouteStyledSegment, RouteStationMarker } from '@/components/Map/RouteHighlightLayer';
import { RULE_DATA_SOURCES, type WorldRuleDataSource } from '@/components/Rules/data/ruleDataSources';
import { loadEffectiveRuleItemsForWorld } from '@/components/Rules/data/effectiveRuleItems';
export type RoadTravelProfile = {
  /** 出行方式编码（用于 ROD.Mode 过滤） */
  code: string;
  /** 面板显示名 */
  name: string;
  /** 默认速度（blocks/s） */
  speed: number;
};

/**
 * 道路导航 - 出行方式列表（面板下拉使用）
 * 说明：
 * - speed 单位：blocks/s
 * - 若道路要素本身填写了 Speed，则该段使用其 Speed 覆盖
 */
export const ROAD_TRAVEL_PROFILES: RoadTravelProfile[] = [
  { code: 'WALK', name: '步行', speed: 4.3 },
  { code: 'HORSE', name: '马', speed: 10 },
  // 你可以在此处新增“载具/特殊移动方式”的速度配置：
  // { name: '马', speed: 9.0 },
  // { name: '船', speed: 7.0 },
];

import {crossNetworkLabel} from './crossNetwork';
import {navigationSignal} from '../../hosts/ria/navigation';
import {
  buildRoadGraph, solveRoad, parseRoadFromRaw, roadTolerance as DEFAULT_EPS,
  normalizeRoadCoordinate as normCoord, dist2D, type RoadResult, type RoadGraphCache,
  type RoadFeature,
} from '#cairn/navigation';
export {
  normalizeRoadCoordinate as normCoord, dist2D, parseRoadFromRaw, buildRoadGraph, solveRoad,
  type RoadResult, roadTolerance as DEFAULT_EPS, type RoadFeature, type RoadGraphCache,
} from '#cairn/navigation';
export type NavRoadPlan=RoadResult & {routeHighlight:RouteHighlightData};
export type NavigationRoadComputeOptions = {
  navigationContext?: NavigationContext;
  worldId: string;
  startCoord: Coordinate;
  endCoord: Coordinate;

  /** 默认速度（blocks/s），用于未填写 Speed 的道路边 */
  defaultSpeed: number;

  /** 当前选择的出行方式 code（用于 ROD.Mode 过滤）。缺省=不限制 */
  travelModeCode?: string;

  /** 面板是否开启“鞘翅接驳”（仅影响起终点接驳段） */
  useElytra?: boolean;
  signal?: AbortSignal;
  /** 鞘翅接驳速度（blocks/s） */
  elytraSpeed?: number;
  /** 当 useElytra=true 时，距离进入点超过该阈值（blocks）则默认使用鞘翅接驳，否则仍视作步行 */
  elytraThreshold?: number;

  /** 起点层数偏好（-10..10，默认 0，仅用于择优，不影响实际图） */
  startLevelPref?: number;
  /** 终点层数偏好（-10..10，默认 0，仅用于择优，不影响实际图） */
  endLevelPref?: number;

  /** eps 容差（blocks），端点吸附 / 节点去重用 */
  eps?: number;

  /** 使用的 road 数据源覆盖（同 teleport_new） */
  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url: string) => Promise<any[]>;
};
const ROD_CACHE: Record<string, { key: string; roads: RoadFeature[]; loadedAt: number }> = {};
const ROAD_GRAPH_CACHE: Record<string, RoadGraphCache | undefined> = {};
async function loadRoadFeatures(worldId: string, opt: {
  navigationContext?: NavigationContext;
  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url: string) => Promise<any[]>;
}): Promise<{ roads: RoadFeature[]; signature: string }> {
  const context=opt.navigationContext??captureNavigationContext();
  const base = RULE_DATA_SOURCES[worldId];
  if (!base) return { roads: [], signature: `eff::${worldId}::none` };

  const ds: WorldRuleDataSource = {
    baseUrl: opt.dataSourceOverride?.baseUrl ?? base.baseUrl,
    files: opt.filesOverride ?? opt.dataSourceOverride?.files ?? base.files,
    sourceMode: (opt.dataSourceOverride as any)?.sourceMode ?? base.sourceMode,
    pictureSourceMode: (opt.dataSourceOverride as any)?.pictureSourceMode ?? base.pictureSourceMode,
  };

  const effective = await loadEffectiveRuleItemsForWorld(worldId, { fetcher: opt.fetcher });
  const key = `${ds.baseUrl}::${(ds.files ?? []).join('|')}::src=${ds.sourceMode ?? 'pub'}::sig=${effective.signature}::nav=${context.graphSignature}`;
  const cached = ROD_CACHE[worldId];
  if (cached && cached.key === key && Array.isArray(cached.roads)) return { roads: cached.roads, signature: key };

  const inputContext=context.settings.road.enabled?context:{...context,settings:{...context.settings,road:{...context.settings.road,enabled:true}}};
  assertNavigationInput(inputContext,effective.items,'road');
  const out: RoadFeature[] = [];
  for (const it of effective.items) {
    const parsed = parseRoadFromRaw(it,inputContext);
    if (!parsed) continue;
    out.push(parsed);
  }

  ROD_CACHE[worldId] = { key, roads: out, loadedAt: Date.now() };
  return { roads: out, signature: key };
}

/**
 * 主动预热/重建道路图缓存（用于“临时挂载”后立刻生效，避免首次导航卡顿）。
 * - 若数据源未变更，会命中内部 cache，不会重复做重活。
 */
export async function rebuildRoadGraphCacheForWorld(worldId:string,eps:number=DEFAULT_EPS):Promise<void>{
  await loadRoadNetwork(worldId,{},eps);
}

/** Shared base topology. Query nodes are added only to navigation copies. */
export async function loadRoadNetwork(worldId:string,opt:Parameters<typeof loadRoadFeatures>[1]={},eps:number=DEFAULT_EPS):Promise<RoadGraphCache>{
  if(eps===DEFAULT_EPS){
    const effective=await loadEffectiveRuleItemsForWorld(worldId,{fetcher:opt.fetcher});
    const product=preparedRows(effective.items);
    if(product)return product.network.road;
  }
  return cachedRoadNetwork(worldId,await loadRoadFeatures(worldId,opt),eps);
}
export function roadNetworkFromRecords(worldId:string,records:Record<string,unknown>[],context:NavigationContext,signature:string,eps=DEFAULT_EPS):RoadGraphCache{
  const product=eps===DEFAULT_EPS&&preparedRows(records);
  if(product)return product.network.road;
  const input=context.settings.road.enabled?context:{...context,settings:{...context.settings,road:{...context.settings.road,enabled:true}}};
  assertNavigationInput(input,records,'road');
  const roads=records.map(record=>parseRoadFromRaw(record,input)).filter((road):road is RoadFeature=>Boolean(road));
  return cachedRoadNetwork(worldId,{roads,signature:`snapshot:${signature}:nav=${context.graphSignature}`},eps);
}
function cachedRoadNetwork(worldId:string,loaded:{roads:RoadFeature[];signature:string},eps:number):RoadGraphCache{
  const key=`road::${worldId}::connectl-exclusive-v1::sig=${loaded.signature}::eps=${eps}`;
  const cached=ROAD_GRAPH_CACHE[key];if(cached)return cached;
  const graph=buildRoadGraph(loaded.roads,eps);graph.key=key;
  for(const previous of Object.keys(ROAD_GRAPH_CACHE))if(previous.startsWith(`road::${worldId}::`))delete ROAD_GRAPH_CACHE[previous];
  ROAD_GRAPH_CACHE[key]=graph;return graph;
}

export async function computeRoadPlanFromCoords(opt: NavigationRoadComputeOptions): Promise<NavRoadPlan> {
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.road.enabled)throw Error('道路导航未启用。');
  const {worldId,defaultSpeed}=opt;
  const eps=Number.isFinite(Number(opt.eps))?Number(opt.eps):DEFAULT_EPS;
  const loadedRoads = await loadRoadFeatures(worldId, {
    navigationContext:context,
    dataSourceOverride: opt.dataSourceOverride,
    filesOverride: opt.filesOverride,
    fetcher: opt.fetcher,
  });
  const roads = loadedRoads.roads;
  if (!roads.length) {
    return {
      ok: false,
      reason: '所选出行方式缺少可用于导航的道路数据（ROD）。',
      worldId,
      profileCode: String(opt.travelModeCode ?? ''),
      profileName: '',
      profileSpeed: defaultSpeed,
      totalDistance: 0,
      totalTimeSeconds: 0,
      instructions: [],
      segments: [],
      routeHighlight: { styledSegments: [] },
    };
  }

  // Navigation and continuous rendering consume exactly the same cached base.
  const g=cachedRoadNetwork(worldId,loadedRoads,eps);

  const result=await solveRoad(g,context,{...opt,signal:navigationSignal(opt.signal)});
  if(!result.ok)return {...result,routeHighlight:{styledSegments:[]}};
  const start=normCoord(opt.startCoord),end=normCoord(opt.endCoord),{segments}=result;
  const first=segments[0],last=segments[segments.length-1];
  const startProj=first?.kind==='access'&&!first.crossNetwork&&dist2D(first.from,start)<1e-6?first.to:start;
  const endProj=last?.kind==='access'&&!last.crossNetwork&&dist2D(last.to,end)<1e-6?last.from:end;
  const accessStartDist=dist2D(start,startProj),accessEndDist=dist2D(end,endProj);
  const startAccessMode=first?.accessMode,endAccessMode=last?.accessMode;
  // highlight segments
  const styledSegments: RouteStyledSegment[] = [];
  let roadCoords:Coordinate[]=[];
  const flushRoad=()=>{
    if(roadCoords.length>=2)styledSegments.push({kind:'generic',coords:roadCoords,color:'#FF9800',dashed:false,tooltip:'道路路线'});
    roadCoords=[];
  };
  for(const segment of segments){
    if(segment.kind==='road'){
      if(!roadCoords.length)roadCoords.push(...segment.coords);
      else roadCoords.push(segment.to);
    }else if(segment.crossNetwork){
      flushRoad();
      styledSegments.push({kind:'access',coords:segment.coords,color:'#9E9E9E',dashed:true,tooltip:crossNetworkLabel[segment.crossNetwork]});
    }
  }
  flushRoad();
  if (accessStartDist > 1e-6) styledSegments.push({ kind: 'access', coords: [start, startProj], color: '#9E9E9E', dashed: true, tooltip: startAccessMode === 'elytra' ? '鞘翅接驳至道路' : '步行接驳至道路' });
  if (accessEndDist > 1e-6) styledSegments.push({ kind: 'access', coords: [endProj, end], color: '#9E9E9E', dashed: true, tooltip: endAccessMode === 'elytra' ? '鞘翅从道路接驳' : '步行从道路接驳' });

  const stationMarkers: RouteStationMarker[] = [
    { coord: start, kind: 'start', label: '起点', color: '#4CAF50' },
    { coord: end, kind: 'end', label: '终点', color: '#F44336' },
  ];

  const routeHighlight: RouteHighlightData = {
    styledSegments,
    stationMarkers,
    startCoord: start,
    endCoord: end,
    startLabel: '起点',
    endLabel: '终点',
  };

  return {...result,routeHighlight};
}
