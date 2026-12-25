import {webMessage} from '../../i18n/web';
import {buildTeleportHubIndex} from './teleportHubIndex';
import { navigationPoint } from '@/core/project/navigationGeometry';
import { assertNavigationInput, captureNavigationContext, type NavigationContext } from '../../core/project/navigationRuntime';
import { matchesRaw } from '../../core/project/navigationDefinition';
/**
 * Navigation_TeleportNewIntegrated.tsx
 *
 * 传送（新）：基于规则层 TPP 点要素的导航计算模块（纯 TS，不依赖 React）
 *
 * 你给出的语义约束：
 * - 每个 TPP 记录两个坐标：
 *   - coordinate：触发方块坐标（src）
 *   - TGTcoordinate：传送目标坐标（tgt）
 * - 传送行为严格单向：src -> tgt
 * - 其它移动用“飞行/步行”时间估算，可双向
 * - 增强版：
 *   - 使用 kNN 飞行邻接 + Dijkstra，在 1000-1500 TPP（节点去重后~2000-3000）规模内可运行
 *   - hub 由本世界 TPP 的触发坐标 100 格圆域并集识别；起点、途中落点、终点统一扩展换乘候选
 *   - 支持“返回主城”：先追加一次个人传送到回城点，再从该点开始寻路
 */

import type { Coordinate } from '@/types';
import { normalizeRuleSourceWorldId, type WorldRuleDataSource } from '@/components/Rules/data/ruleDataSources';
import { loadEffectiveRuleItemsForWorld } from '@/components/Rules/data/effectiveRuleItems';
import type { RouteHighlightData, RouteStyledSegment, RouteStationMarker } from '@/components/Map/RouteHighlightLayer';
import { getHubReturnPoint } from './teleportHubReturnPoints';
import {teleportNodeAvailable,teleportAvailabilitySignature} from '@/core/project/teleportAvailability';

// ------------------------------
// types
// ------------------------------

type TeleportPoint = {
  id: string;
  name: string;
  hub?: string;
  src: Coordinate;
  tgt: Coordinate;
};

// 传送导航内部图缓存：避免每次点击都 O(n^2) 构建 kNN，导致“长期加载”观感
type TeleportInternalGraphCache = {
  key: string;
  internalNodes: Coordinate[];
  nodeIndex: Map<string, number>;
  teleportEdges: Array<{ sId: number; tId: number; tpId: string; tpName: string }>;
  hubs: ReturnType<typeof buildTeleportHubIndex>;
  neighborIdx: number[][];
  builtAt: number;
};

const TELEPORT_GRAPH_CACHE: Record<string, TeleportInternalGraphCache | undefined> = {};

export type TeleportNewSegment =
  | {
      kind: 'fly';
      from: Coordinate;
      to: Coordinate;
      distance: number;
      timeSeconds: number;
    }
  | {
      kind: 'teleport';
      tpId: string;
      tpName: string;
      from: Coordinate;
      to: Coordinate;
      timeSeconds: number;
    }
  | {
      kind: 'personal_return';
      returnPointId: string;
      returnPointName: string;
      from: Coordinate;
      to: Coordinate;
      timeSeconds: number;
    };

export type NavTeleportNewIntegratedPlan = {
  ok: boolean;
  reason?: string;

  worldId: string;
  usedHub?: string;
  usedReturnPointId?: string;

  totalTimeSeconds: number;
  totalDistance: number;
  teleportCount: number;

  segments: TeleportNewSegment[];
  routeHighlight: RouteHighlightData;
};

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

// ------------------------------
// small utils
// ------------------------------

const DEFAULT_Y = -64;
const isFiniteNum = (v: any) => Number.isFinite(Number(v));

function normCoord(c: Coordinate): Coordinate {
  return { x: Number(c.x), z: Number(c.z), y: Number.isFinite(c.y as any) ? (c.y as number) : DEFAULT_Y };
}

function dist2D(a: Coordinate, b: Coordinate): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function coordKey(c: Coordinate): string {
  // 兼容 .5 / 整数坐标；用 toFixed(3) 避免浮点拼接误差
  const x = Number(c.x).toFixed(3);
  const z = Number(c.z).toFixed(3);
  return `${x},${z}`;
}

// ------------------------------
// binary heap (min)
// ------------------------------

class MinHeap<T> {
  private arr: Array<{ k: number; v: T }> = [];

  get size() {
    return this.arr.length;
  }

  push(key: number, value: T) {
    const a = this.arr;
    a.push({ k: key, v: value });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].k <= a[i].k) break;
      const tmp = a[p];
      a[p] = a[i];
      a[i] = tmp;
      i = p;
    }
  }

  pop(): { k: number; v: T } | undefined {
    const a = this.arr;
    if (!a.length) return;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let s = i;
        if (l < a.length && a[l].k < a[s].k) s = l;
        if (r < a.length && a[r].k < a[s].k) s = r;
        if (s === i) break;
        const tmp = a[s];
        a[s] = a[i];
        a[i] = tmp;
        i = s;
      }
    }
    return top;
  }
}

// ------------------------------
// load & parse TPP
// ------------------------------

const TPP_CACHE: Record<string, { points: TeleportPoint[]; loadedAt: number; key: string; excluded:number }> = {};



async function loadTeleportPoints(worldId: string, opt: {
  navigationContext?: NavigationContext;
  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url: string) => Promise<any[]>;
}): Promise<{ points: TeleportPoint[]; signature: string; excluded:number }> {
  const context=opt.navigationContext??captureNavigationContext();
  const wid = normalizeRuleSourceWorldId(worldId);
  const effective = await loadEffectiveRuleItemsForWorld(wid, { fetcher: opt.fetcher });

  const state=teleportAvailabilitySignature(effective.items,item=>matchesRaw(context.settings.teleport.selectors.warpPoints,item)||matchesRaw(context.settings.teleport.selectors.teleportPoints,item));
  const cacheKey = `${wid}::${effective.signature}::nav=${context.graphSignature}::availability=${state}`;
  const cached = TPP_CACHE[wid];
  if (cached && cached.key === cacheKey) return { points: cached.points, signature: cacheKey,excluded:cached.excluded };

  assertNavigationInput(context,effective.items,'teleport');
  const allItems = effective.items;
  const wrpMap = new Map<string, { coord: Coordinate; elevation?: number }>();
  const disabledWarps=new Set<string>();let excluded=0;
  const tppRaw: any[] = [];

  for (const item of allItems) {
    if (!item || typeof item !== 'object') continue;

    if (matchesRaw(context.settings.teleport.selectors.warpPoints,item)) {
      const warpId = String((item as any).ID ?? '').trim();
      if(!teleportNodeAvailable(item)){if(warpId)disabledWarps.add(warpId);continue;}
      const c = navigationPoint(item);
      if (!warpId) throw Error(webMessage('web.NavigationTeleportNewIntegrated.5e40aa8bceab'));
      const cy = Number((c as any).y);
      const elev = (item as any).elevation;
      const y = Number.isFinite(cy) ? cy : (isFiniteNum(elev) ? Number(elev) : DEFAULT_Y);
      wrpMap.set(warpId, { coord: normCoord({ x: c.x, z: c.z, y }), elevation: y });
      continue;
    }

    if (matchesRaw(context.settings.teleport.selectors.teleportPoints,item)) {
      if(teleportNodeAvailable(item))tppRaw.push(item);else excluded++;
    }
  }

  const out: TeleportPoint[] = [];
  for (const item of tppRaw) {
    const id = String((item as any).ID ?? '').trim();
    const name = String((item as any).Name ?? id).trim();
    const hub = String((item as any).hub ?? (item as any).tags?.hub ?? '').trim() || undefined;

    const c = navigationPoint(item);

    const warp = String((item as any).TGTWarp ?? (item as any).tgtWarp ?? '').trim();
    // A deliberately disabled named destination is not a missing lookup: do
    // not reactivate this edge through its legacy coordinate fallback.
    if(warp&&disabledWarps.has(warp)){excluded++;continue;}
    let tgt: Coordinate | null = null;

    if (warp && wrpMap.has(warp)) {
      tgt = wrpMap.get(warp)!.coord;
    } else if (!warp) {
      const tc = (item as any).TGTcoordinate;
      if (tc && isFiniteNum(tc.x) && isFiniteNum(tc.z)) {
        const tcy = Number((tc as any).y);
        const telev = (item as any).TGTelevation;
        const ty = Number.isFinite(tcy) ? tcy : (isFiniteNum(telev) ? Number(telev) : DEFAULT_Y);
        tgt = normCoord({ x: tc.x, z: tc.z, y: ty });
      } else if (isFiniteNum((item as any).TGT_x) && isFiniteNum((item as any).TGT_z)) {
        const ty = isFiniteNum((item as any).TGTelevation) ? Number((item as any).TGTelevation) : DEFAULT_Y;
        tgt = normCoord({ x: (item as any).TGT_x, z: (item as any).TGT_z, y: ty });
      }
    }

    if (!id || !tgt) throw Error(webMessage('web.NavigationTeleportNewIntegrated.0c9b769c1cab',{value0:String(id || '传送点'),value1:String(warp ? `：Warp ID ${warp} 不存在或不在参与范围` : '：缺少有效目标坐标或 Warp')}));

    const srcy = Number((c as any).y);
    const selev = (item as any).elevation;
    const sy = Number.isFinite(srcy) ? srcy : (isFiniteNum(selev) ? Number(selev) : DEFAULT_Y);
    const src = normCoord({ x: c.x, z: c.z, y: sy });

    out.push({ id, name, hub, src, tgt });
  }

  TPP_CACHE[wid] = { points: out, loadedAt: Date.now(), key: cacheKey,excluded };
  return { points: out, signature: cacheKey,excluded };
}

// ------------------------------
// graph helpers
// ------------------------------

type EdgeKind = 'fly' | 'teleport';

type Edge = {
  to: number;
  time: number;
  distance: number;
  kind: EdgeKind;
  // teleport meta
  tpId?: string;
  tpName?: string;
};

function insertBest(list: Array<{ d2: number; i: number }>, cand: { d2: number; i: number }, k: number) {
  // list: 升序
  if (list.length === 0) {
    list.push(cand);
    return;
  }
  // 快路径：大多数都比尾部大
  if (list.length >= k && cand.d2 >= list[list.length - 1].d2) return;

  let pos = list.length;
  while (pos > 0 && cand.d2 < list[pos - 1].d2) pos--;
  list.splice(pos, 0, cand);
  if (list.length > k) list.length = k;
}

function pickNearestK(nodes: Coordinate[], from: Coordinate, k: number): number[] {
  const best: Array<{ d2: number; i: number }> = [];
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const dx = from.x - n.x;
    const dz = from.z - n.z;
    const d2 = dx * dx + dz * dz;
    insertBest(best, { d2, i }, k);
  }
  return best.map((b) => b.i);
}

function buildTeleportInternalGraph(tps:TeleportPoint[],graphKey:string,knn:number):TeleportInternalGraphCache {
    const nodeIndex = new Map<string, number>();
    const internalNodes: Coordinate[] = [];
    const nodeAdd = (c: Coordinate) => {
      const cc = normCoord(c);
      const k = coordKey(cc);
      const hit = nodeIndex.get(k);
      if (hit !== undefined) return hit;
      const id = internalNodes.length;
      internalNodes.push(cc);
      nodeIndex.set(k, id);
      return id;
  }

    const teleportEdges: Array<{ sId: number; tId: number; tpId: string; tpName: string }> = [];
    const hubSources:Array<{hub:string;node:number;coord:Coordinate}>=[];

    for (const tp of tps) {
      const sId = nodeAdd(tp.src);
      const tId = nodeAdd(tp.tgt);
      teleportEdges.push({ sId, tId, tpId: tp.id, tpName: tp.name });
      if(tp.hub)hubSources.push({hub:tp.hub,node:sId,coord:tp.src});
    }

    // kNN neighbor indices (O(n^2) once, cached)
    const internalCount = internalNodes.length;
    const neighborIdx: number[][] = Array.from({ length: internalCount }, () => []);
    for (let i = 0; i < internalCount; i++) {
      const a = internalNodes[i];
      const best: Array<{ d2: number; i: number }> = [];
      for (let j = 0; j < internalCount; j++) {
        if (i === j) continue;
        const b = internalNodes[j];
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d2 = dx * dx + dz * dz;
        insertBest(best, { d2, i: j }, knn);
      }
      neighborIdx[i] = best.map((x) => x.i);
    }

    const built: TeleportInternalGraphCache = {
      key: graphKey,
      internalNodes,
      nodeIndex,
      teleportEdges,
      hubs:buildTeleportHubIndex(hubSources,internalNodes),
      neighborIdx,
      builtAt: Date.now(),
  }
    return built;
}

// ------------------------------
// main compute
// ------------------------------

export async function computeTeleportNewPlanFromCoords(opt: NavigationTeleportComputeOptions): Promise<NavTeleportNewIntegratedPlan> {
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.teleport.enabled)throw Error(webMessage('web.NavigationTeleportNewIntegrated.19f670ff757a'));
  opt={...opt,navigationContext:context,...(context.native?{elytraSpeed:opt.elytraSpeed??context.settings.common.elytraSpeed,walkSpeed:opt.walkSpeed??context.settings.common.walkSpeed}:{})};
  const worldId = opt.worldId;
  const useElytra = opt.useElytra ?? true;

  const elytraSpeed = Number.isFinite(opt.elytraSpeed as any) ? (opt.elytraSpeed as number) : 32.0;
  const walkSpeed = Number.isFinite(opt.walkSpeed as any) ? (opt.walkSpeed as number) : 4.0;
  const flySpeed = useElytra ? elytraSpeed : walkSpeed;

  const teleportCostSeconds = Number.isFinite(opt.teleportCostSeconds as any) ? (opt.teleportCostSeconds as number) : 3.0;
  const personalTpCostSeconds = Number.isFinite(opt.returnToHub?.personalTeleportCostSeconds as any)
    ? (opt.returnToHub!.personalTeleportCostSeconds as number)
    : 3.0;

  const knn = Number.isFinite(opt.knn as any) ? (opt.knn as number) : 24;
  const startK = Number.isFinite(opt.startNearestK as any) ? (opt.startNearestK as number) : 24;
  const endK = Number.isFinite(opt.endNearestK as any) ? (opt.endNearestK as number) : 24;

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

  // --- personal return pre-step
  let startCoord = rawStart;
  let usedReturnPointId: string | undefined;
  let usedHub: string | undefined;
  const segments: TeleportNewSegment[] = [];

  if (opt.returnToHub?.enabled && opt.returnToHub.returnPointId) {
    const rp = getHubReturnPoint(worldId, opt.returnToHub.returnPointId, context);
    if (rp) {
      usedReturnPointId = rp.id;
      segments.push({
        kind: 'personal_return',
        returnPointId: rp.id,
        returnPointName: rp.name,
        from: rawStart,
        to: normCoord(rp.coord),
        timeSeconds: personalTpCostSeconds,
      });
      startCoord = normCoord(rp.coord);
    }
  }

  // ------------------------------
  // build/reuse internal graph cache (unique nodes + kNN)
  // ------------------------------

  const graphKey = `${dsKey}::hub-v2-state-v1::knn=${knn}`;
  let g = TELEPORT_GRAPH_CACHE[worldId];


  if (!g || g.key !== graphKey) {
    g = buildTeleportInternalGraph(tps,graphKey,knn);
    TELEPORT_GRAPH_CACHE[worldId]=g;
  }

  const internalNodes = g.internalNodes;
  const internalCount = internalNodes.length;

  const S = internalCount;
  const E = internalCount + 1;
  const nodes: Coordinate[] = [...internalNodes, startCoord, endCoord];
  const adj: Edge[][] = Array.from({ length: nodes.length }, () => []);

  // --- teleport edges
  for (const te of g.teleportEdges) {
    adj[te.sId].push({
      to: te.tId,
      time: teleportCostSeconds,
      distance: 0,
      kind: 'teleport',
      tpId: te.tpId,
      tpName: te.tpName,
    });
  }

  // Ordinary travel is bidirectional; hubs add choices, never zero-cost nodes.
  const moving=new Set<string>();
  const connect=(a:number,b:number)=>{if(a===b)return;const key=Math.min(a,b)+':'+Math.max(a,b);if(moving.has(key))return;moving.add(key);const distance=dist2D(nodes[a],nodes[b]),time=distance/flySpeed;adj[a].push({to:b,time,distance,kind:'fly'});adj[b].push({to:a,time,distance,kind:'fly'});};
  for(let i=0;i<internalCount;i++)for(const j of g.neighborIdx[i])connect(i,j);
  const startCandidates=new Set([...pickNearestK(internalNodes,startCoord,startK),...g.hubs.candidates(startCoord)]);
  for(const id of startCandidates){const distance=dist2D(startCoord,internalNodes[id]);adj[S].push({to:id,time:distance/flySpeed,distance,kind:'fly'});}
  const endCandidates=new Set([...pickNearestK(internalNodes,endCoord,endK),...g.hubs.candidates(endCoord,true)]);
  for(const id of endCandidates){const distance=dist2D(internalNodes[id],endCoord);adj[id].push({to:E,time:distance/flySpeed,distance,kind:'fly'});}
  usedHub=[...g.hubs.hubsAt(startCoord)].sort().join('、')||undefined;

  // ------------------------------
  // dijkstra
  // ------------------------------
  const n = nodes.length;
  const dist = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  const prev = new Array<number>(n).fill(-1);
  const prevEdge = new Array<Edge | null>(n).fill(null);
  const heap = new MinHeap<number>();

  dist[S] = 0;
  heap.push(0, S);

  while (heap.size) {
    const cur = heap.pop()!;
    const u = cur.v;
    const du = cur.k;
    if (du !== dist[u]) continue;
    if (u === E) break;

    const hubEdges:Edge[]=u<internalCount?[...g.hubs.neighbors(u)].map(to=>{const distance=dist2D(nodes[u],nodes[to]);return {to,time:distance/flySpeed,distance,kind:'fly' as const};}):[];
    for (const e of [...adj[u],...hubEdges]) {
      const v = e.to;
      const nd = du + e.time;
      if (nd < dist[v]) {
        dist[v] = nd;
        prev[v] = u;
        prevEdge[v] = e;
        heap.push(nd, v);
      }
    }
  }

  if (!Number.isFinite(dist[E])) {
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
    return {
      ok: false,
      reason: '未找到可用传送路径（可能是 TPP 数据缺失/过少，或 kNN 参数过小导致图断连）',
      worldId,
      usedHub,
      usedReturnPointId,
      totalTimeSeconds: 0,
      totalDistance: 0,
      teleportCount: 0,
      segments,
      routeHighlight: rh,
    };
  }

  // ------------------------------
  // reconstruct edges (S -> E)
  // ------------------------------
  const edgeSeq: Array<{ u: number; v: number; e: Edge }> = [];
  let cur = E;
  while (cur !== S && cur !== -1) {
    const p = prev[cur];
    const pe = prevEdge[cur];
    if (p < 0 || !pe) break;
    edgeSeq.push({ u: p, v: cur, e: pe });
    cur = p;
  }
  edgeSeq.reverse();

  // compress fly-runs
  const finalSegs: TeleportNewSegment[] = [...segments];
  let teleportCount = finalSegs.filter(s => s.kind === 'personal_return').length;
  let totalDistance = 0;

  let flyRunStart: Coordinate | null = null;
  let flyRunEnd: Coordinate | null = null;

  const flushFly = () => {
    if (!flyRunStart || !flyRunEnd) return;
    const d = dist2D(flyRunStart, flyRunEnd);
    const t = d / flySpeed;
    totalDistance += d;
    finalSegs.push({ kind: 'fly', from: flyRunStart, to: flyRunEnd, distance: d, timeSeconds: t });
    flyRunStart = null;
    flyRunEnd = null;
  };

  for (const step of edgeSeq) {
    const e = step.e;
    const uC = nodes[step.u];
    const vC = nodes[step.v];

    if (e.kind === 'fly') {
      if (!flyRunStart) {
        flyRunStart = uC;
        flyRunEnd = vC;
      } else {
        // extend run
        flyRunEnd = vC;
      }
    } else {
      flushFly();
      teleportCount += 1;
      finalSegs.push({
        kind: 'teleport',
        tpId: e.tpId ?? '',
        tpName: e.tpName ?? '传送',
        from: uC,
        to: vC,
        timeSeconds: e.time,
      });
    }
  }
  flushFly();

  const totalTimeSeconds = (finalSegs.reduce((s, seg) => s + (seg.timeSeconds ?? 0), 0));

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

  return {
    ok: true,
    worldId,
    usedHub,
    usedReturnPointId,
    totalTimeSeconds,
    totalDistance,
    teleportCount,
    segments: finalSegs,
    routeHighlight,
  };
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
  TELEPORT_GRAPH_CACHE[wid]=buildTeleportInternalGraph(loaded.points,graphKey,knn);
}
