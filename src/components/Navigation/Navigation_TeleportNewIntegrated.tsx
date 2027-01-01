import {preparedRows} from '../../hosts/ria/browseIndex';
import {webMessage} from '../../i18n/web';
import { assertNavigationInput, captureNavigationContext, type NavigationContext } from '../../core/project/navigationRuntime';
import { matchesRaw } from '../../core/project/navigationDefinition';
import { normalizeRuleSourceWorldId, type WorldRuleDataSource } from '@/components/Rules/data/ruleDataSources';
import { loadEffectiveRuleItemsForWorld } from '@/components/Rules/data/effectiveRuleItems';
import type { RouteHighlightData, RouteStyledSegment, RouteStationMarker } from '@/components/Map/RouteHighlightLayer';
import { getHubReturnPoint } from './teleportHubReturnPoints';
import {teleportAvailabilitySignature} from '@/core/project/teleportAvailability';
const TELEPORT_GRAPH_CACHE: Record<string, TeleportInternalGraphCache | undefined> = {};

import type {Coordinate} from '#cairn/navigation';
import {
  readTeleportPoints, buildTeleportInternalGraph, solveTeleport,
  normalizeTeleportCoordinate as normCoord, type TeleportPoint,
  type TeleportInternalGraphCache, type TeleportResult,
} from '#cairn/navigation';
export type {TeleportNewSegment} from '#cairn/navigation';
export type NavTeleportNewIntegratedPlan=TeleportResult & {routeHighlight:RouteHighlightData};
export type NavigationTeleportComputeOptions = {
  navigationContext?: NavigationContext;
  worldId: string;
  startCoord: Coordinate;
  endCoord: Coordinate;
  useElytra?: boolean;

  /** 开启时：先执行一次“个人传送”到回城点，然后再寻路 */
  returnToHub?: {
    enabled: boolean;
    returnPointId?: string;
    /** 个人传送成本（秒） */
    personalTeleportCostSeconds?: number;
  };

  /** 飞行速度（blocks/s），useElytra=true 时使用 */
  elytraSpeed?: number;
  /** 步行速度（blocks/s），useElytra=false 时使用 */
  walkSpeed?: number;
  /** 触发传送成本（秒） */
  teleportCostSeconds?: number;

  /** kNN 参数 */
  knn?: number;
  startNearestK?: number;
  endNearestK?: number;

  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url: string) => Promise<any[]>;
};
const TPP_CACHE: Record<string, { points: TeleportPoint[]; loadedAt: number; key: string; excluded:number }> = {};

async function loadTeleportPoints(worldId: string, opt: {
  navigationContext?: NavigationContext;
  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url: string) => Promise<any[]>;
}): Promise<{ points: TeleportPoint[]; signature: string; excluded:number; prepared?:ReturnType<typeof buildTeleportInternalGraph> }> {
  const context=opt.navigationContext??captureNavigationContext();
  const wid = normalizeRuleSourceWorldId(worldId);
  const effective = await loadEffectiveRuleItemsForWorld(wid, { fetcher: opt.fetcher });

  const state=teleportAvailabilitySignature(effective.items,item=>matchesRaw(context.settings.teleport.selectors.warpPoints,item)||matchesRaw(context.settings.teleport.selectors.teleportPoints,item));
  const cacheKey = `${wid}::${effective.signature}::nav=${context.graphSignature}::availability=${state}`;
  const product=preparedRows(effective.items)?.network.teleport;
  if(product)return {points:product.points,excluded:product.excluded,signature:cacheKey,prepared:product.graph};
  const cached = TPP_CACHE[wid];
  if (cached && cached.key === cacheKey) return { points: cached.points, signature: cacheKey,excluded:cached.excluded };

  assertNavigationInput(context,effective.items,'teleport');

  const {points:out,excluded}=readTeleportPoints(effective.items,context,webMessage);
  TPP_CACHE[wid] = { points: out, loadedAt: Date.now(), key: cacheKey,excluded };
  return { points: out, signature: cacheKey,excluded };
}
export async function computeTeleportNewPlanFromCoords(opt: NavigationTeleportComputeOptions): Promise<NavTeleportNewIntegratedPlan> {
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.teleport.enabled)throw Error(webMessage('web.NavigationTeleportNewIntegrated.19f670ff757a'));
  opt={...opt,navigationContext:context,...(context.native?{elytraSpeed:opt.elytraSpeed??context.settings.common.elytraSpeed,walkSpeed:opt.walkSpeed??context.settings.common.walkSpeed}:{})};
  const worldId = opt.worldId;
  const useElytra = opt.useElytra ?? true;

  const knn = Number.isFinite(opt.knn as any) ? (opt.knn as number) : 24;
  const rawStart = normCoord(opt.startCoord);
  const endCoord = normCoord(opt.endCoord);

  const teleportLoad = await loadTeleportPoints(worldId, {
    navigationContext:context,
    dataSourceOverride: opt.dataSourceOverride,
    filesOverride: opt.filesOverride,
    fetcher: opt.fetcher,
  });
  const tps = teleportLoad.points;
  const dsKey = `teleport::${worldId}::sig=${teleportLoad.signature}`;

  if (!tps.length) {
    return {
      ok: false,
      reason: teleportLoad.excluded?`当前没有可用传送边：${teleportLoad.excluded} 个传送点或其 Warp 目标已明确停用。`:'当前世界缺少可用于传送导航的传送点（TPP）。',
      worldId,
      totalTimeSeconds: 0,
      totalDistance: 0,
      teleportCount: 0,
      segments: [],
      routeHighlight: { styledSegments: [], stationMarkers: [] },
    };
  }

  const graphKey = `${dsKey}::hub-v2-state-v1::knn=${knn}`;
  let g = TELEPORT_GRAPH_CACHE[worldId];

  if (!g || g.key !== graphKey) {
    g = knn===24&&teleportLoad.prepared?{...teleportLoad.prepared,key:graphKey}:buildTeleportInternalGraph(tps,graphKey,knn);
    TELEPORT_GRAPH_CACHE[worldId]=g;
  }

  const result=await solveTeleport(g,opt,opt.returnToHub?.enabled&&opt.returnToHub.returnPointId
    ?getHubReturnPoint(worldId,opt.returnToHub.returnPointId,context):undefined);
  if(!result.ok){
    const rh: RouteHighlightData = {
      styledSegments: [],
      stationMarkers: [
        { kind: 'start', coord: rawStart, label: webMessage('web.NavigationTeleportNewIntegrated.5491701e1c3a'), color: '#2563eb', radius: 6 },
        { kind: 'end', coord: endCoord, label: webMessage('web.NavigationTeleportNewIntegrated.129b7f6241e0'), color: '#ef4444', radius: 6 },
      ],
      startCoord: rawStart,
      endCoord,
      startLabel: webMessage('web.NavigationTeleportNewIntegrated.5491701e1c3a'),
      endLabel: webMessage('web.NavigationTeleportNewIntegrated.129b7f6241e0'),
    };
    return {...result,routeHighlight:rh};
  }
  const finalSegs=result.segments;
  // ------------------------------
  // build RouteHighlightData
  // ------------------------------
  const styledSegments: RouteStyledSegment[] = [];
  const stationMarkers: RouteStationMarker[] = [];

  // 起终点 marker
  stationMarkers.push({ kind: 'start', coord: rawStart, label: webMessage('web.NavigationTeleportNewIntegrated.5491701e1c3a'), color: '#2563eb', radius: 6 });
  stationMarkers.push({ kind: 'end', coord: endCoord, label: webMessage('web.NavigationTeleportNewIntegrated.129b7f6241e0'), color: '#ef4444', radius: 6 });

  for (const seg of finalSegs) {
    if (seg.kind === 'personal_return') {
      styledSegments.push({
        kind: 'transfer',
        coords: [seg.from, seg.to],
        dashed: true,
        color: '#f97316',
        tooltip: webMessage('web.NavigationTeleportNewIntegrated.42dadb72f498',{value0:String(seg.returnPointName)}),
      });
      continue;
    }
    if (seg.kind === 'teleport') {
      styledSegments.push({
        kind: 'transfer',
        coords: [seg.from, seg.to],
        dashed: true,
        color: '#a855f7',
        tooltip: webMessage('web.NavigationTeleportNewIntegrated.14991d8c4b7a',{value0:String(seg.tpName)}),
      });
      continue;
    }
    // fly
    styledSegments.push({
      kind: 'access',
      coords: [seg.from, seg.to],
      dashed: true,
      color: '#22c55e',
      tooltip: useElytra ? webMessage('web.NavigationTeleportNewIntegrated.35fba159cbe6') : webMessage('web.NavigationTeleportNewIntegrated.3a8b5cef5790'),
    });
  }

  const routeHighlight: RouteHighlightData = {
    styledSegments,
    stationMarkers,
    startCoord: rawStart,
    endCoord,
    startLabel: webMessage('web.NavigationTeleportNewIntegrated.5491701e1c3a'),
    endLabel: webMessage('web.NavigationTeleportNewIntegrated.129b7f6241e0'),
  };

  return {...result,routeHighlight};
}
export async function rebuildTeleportNewCacheForWorld(
  worldId: string,
  opt?: { fetcher?: (url: string) => Promise<any[]>; knn?: number },
): Promise<void> {
  const wid = normalizeRuleSourceWorldId(worldId);
  delete TPP_CACHE[wid];
  for (const key of Object.keys(TELEPORT_GRAPH_CACHE)) {
    if (key === wid) delete TELEPORT_GRAPH_CACHE[key];
  }
  const loaded = await loadTeleportPoints(wid, { fetcher: opt?.fetcher });
  const knn=Number.isFinite(opt?.knn)?Number(opt!.knn):24;
  const graphKey=`teleport::${wid}::sig=${loaded.signature}::hub-v2-state-v1::knn=${knn}`;
  TELEPORT_GRAPH_CACHE[wid]=knn===24&&loaded.prepared?{...loaded.prepared,key:graphKey}:buildTeleportInternalGraph(loaded.points,graphKey,knn);
}
