import {webMessage} from '../../i18n/web';
import {yieldCrossNetwork,discoverTransfers,estimateTransfer,planarDistance,type TransferPoint} from '@/core/project/crossNetwork';
import {createRoadFootTransfers,loadRoadNetwork} from '@/core/project/roadNetwork';
import {railwayModel,railwayNextOTEnabled} from '@/core/project/railwayModel';
import {rawFieldValue} from '@/configStudio/featureRelations';
import {parseTurnout,turnoutTransitions,type ParsedTurnout,type TurnoutPort,type TurnoutOperation} from '@/core/project/railTurnouts';
import { navigationPoint, navigationLine, navigationPolygon } from '@/core/project/navigationGeometry';
import { assertNavigationInput, captureNavigationContext, navigationRailMatches, isRailStationPoint, type NavigationContext } from '../../core/project/navigationRuntime';
/**
 * Navigation_RailNewIntegrated.tsx
 *
 * 模块职责（严格按你要求拆分）：
 * - 仅负责：在“已确定的起始/终点车站建筑（STB/SBP）”之间计算铁路最优方案（最短时间/最少换乘/最短距离）。
 * - 不负责：起终点“从输入点/玩家/地标”到最近车站建筑的查找（这由 Navigation_Start.ts 完成）。
 *
 * 显式 rail-v2 模型以 TOJ 有向进出端口连接 RLE；DPL 不进入运行图。
 * STB/SBP.platforms 是主包含关系，PLF.staID 为主站场关系。
 * 未迁移的 legacy-v1 仍使用旧 PLF.Connect/STA 兼容路径。
 * 所有运行段遵循原始点序；人工道岔操作独立输出，不改变成本或换乘数。
 */

import type { Coordinate } from '@/types';
import { RULE_DATA_SOURCES, type WorldRuleDataSource } from '@/components/Rules/data/ruleDataSources';
import { loadEffectiveRuleItemsForWorld } from '@/components/Rules/data/effectiveRuleItems';

// ------------------------------
// 公共输出类型：供 NavigationPanel / RouteHighlightLayer 使用
// ------------------------------

export type RailSearchMode = 'time' | 'transfers' | 'distance';

export type RouteOverlaySegment =
  | {
      kind: 'rail';
      coords: Coordinate[];
      color: string;
      lineName: string;
      lineId: string;
      dashed?: false;
    }
  | {
      kind: 'transfer';
      coords: Coordinate[];
      color: string; // 默认灰
      dashed: true;
      transferType: TransferType;
    };

export type RouteOverlay = {
  segments: RouteOverlaySegment[];
  /** 便于 fitBounds：所有点的集合 */
  allCoords: Coordinate[];
};

export type TransferType =
  | 'stationTransfer'
  | 'samePlatformTransfer'
  | 'throughRun'
  | 'mergeMainline'
  | 'leaveMainline'
  | 'enterConnector'
  | 'interComponentFly' | 'interComponentRoadWalk' | 'interComponentEstimatedWalk' | 'interComponentEstimatedFly'
  | 'turnoutOperation';

export type RailNewStaBuildingSearchItem = {
  id: string;
  name: string;
  kind: 'STB' | 'SBP';
  coord: Coordinate; // STB centroid / SBP point
  stationIds: string[];
};

export async function listRailNewStaBuildingsForSearch(opt: {
  navigationContext?: NavigationContext;
  worldId: string;
  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url: string) => Promise<any[]>;
}): Promise<RailNewStaBuildingSearchItem[]> {
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.rail.enabled)return [];
  const { buildings, stas } = await loadRuleParsed(opt.worldId, {
    navigationContext:context,
    dataSourceOverride: opt.dataSourceOverride,
    filesOverride: opt.filesOverride,
    fetcher: opt.fetcher,
  });

	const idx = buildStationBuildingIndex(stas, buildings);

  const out: RailNewStaBuildingSearchItem[] = [];
  for (const b of buildings.values()) {
		const sset = idx.buildingToStations.get(b.id);
		const stationIds = sset ? Array.from(sset) : b.stationIds.slice();
    out.push({
      id: b.id,
      name: b.name,
      kind: b.kind,
      coord: b.representativePoint,
			stationIds,
    });
  }
  return out;
}


export type RailRideEndpoint = {kind:'station'|'turnout';name:string};

export type NavRailSegmentRail = {
  kind: 'rail';
  /** 该段可能由多条联络线子段拼接（xxx/xxx/xxx）；UI 可以展示多 chip */
  lines: Array<{
    lineId: string;
    lineName: string;
    color: string;
    direction: number;
    bureau?: string;
    line?: string;
  }>;
  fromStation: string;
  toStation: string;
  fromEndpoint?:RailRideEndpoint;
  toEndpoint?:RailRideEndpoint;
  viaStations: string[]; // 可折叠列表（按 Connect=true 的 STA）
  distance: number; // blocks
  timeSeconds: number;
};

export type NavRailSegmentTransfer = {
  turnoutOperation?:TurnoutOperation;
  sameStationArea?:boolean;
  kind: 'transfer';
  transferType: TransferType;

  /** 出/入站点（用于截图式“进入车站/离开车站/站内换乘”描述） */
  destinationStation?: string;
  atStation: string; // 发生换乘的车站名（尽量取 STA.stationName；缺失则用 building 名）
  fromLineName?: string;
  toLineName?: string;

  /** 站内换乘距离/时间（若适用） */
  distance: number;
  timeSeconds: number;

  /** 是否计入换乘数（Connect=false / 直通运行 / 同 STA 步行均不计） */
  countsAsTransfer: boolean;
};

export type NavRailPlan = {
  ok: boolean;
  reason?: string;

  mode: RailSearchMode;

  totalDistance: number;
  totalTimeSeconds: number;
  transferCount: number;

  segments: Array<NavRailSegmentRail | NavRailSegmentTransfer>;
  overlay: RouteOverlay;

  /** 便于 UI 顶部总览 */
  usedLineChips: Array<{ lineName: string; color: string }>;
};

// ------------------------------
// 输入参数与可调接口
// ------------------------------

export type NavigationRailComputeOptions = {
  allowManualTurnouts?:boolean;
  navigationContext?: NavigationContext;
  worldId: string;

  startBuildingId: string;
  endBuildingId: string;

  mode?: RailSearchMode;

  /** 站内换乘步行速度（blocks/s） */
  transferWalkSpeed?: number;

  /** 铁路乘坐速度（blocks/s） */
  railSpeed?: number;

  /**
   * 站内换乘成本阈值（折扣系数）
   * - Dijkstra 评估时：effectiveCost = physicalCost / stationTransferCostDivisor
   * - 目的：让站内步行不至于压过“合理的铁路乘坐距离”
   */
  stationTransferCostDivisor?: number;

  /**
   * 正常站台同台换乘成本（秒）
   * - 目的：让“Connect=false 连接节点”的 0 成本切线在计算中更具优势
   * - 同台换乘（Connect=true）：使用该成本
   * - 连接节点（Connect=false）：同台切线成本始终 0 且不计换乘
   */
  normalSamePlatformTransferCost?: number;

  // ------------------------------
  // 跨断网（Inter-component）补偿：可调参数
  // - 仅在“同一车站建体所在铁路图不可达”时启用
  // - 未来大网逐步连通后，该路径会自然退化为“几乎不用”
  // ------------------------------

  /** 启用跨断网补偿（默认 true；若你想严格只允许同网，可设为 false） */
  interCompEnabled?: boolean;

  /** 每个组件门户站数量（默认 9；按你的规则分配为临近组件门户 + 内部距离门户） */
  interCompPortalCount?: number;

  /** 寻找每个组件的临近组件数量上限（默认 7） */
  interCompMaxNearComponents?: number;

  /** 跨组件飞行速度（blocks/s；默认 40，等价于你常用鞘翅速度） */
  interCompFlySpeed?: number;

  /** 跨组件固定惩罚（秒；默认 25） */
  interCompPenaltySeconds?: number;

  /**
   * 内部距离门户：外圈候选比例（0~1，默认 0.2）
   * - 先取“离组件质心最远”的 top 比例站体作为候选，再在候选里按“离已有门户距离和最大”挑选
   * - 目的：避免选到极端角落导致不稳定
   */
  interCompInternalRingRatio?: number;

  /**
   * 大循环让出主线程的频率（默认 200）
   * - 当站体/组件很多时，避免浏览器长时间无响应
   * - 若你配合 UI 进度条，这个参数也会影响进度刷新频率
   */
  interCompProgressYieldEvery?: number;

  /** 可选：进度回调（用于 UI 展示；不传则静默运行） */
  onProgress?: (info: { stage: string; progress: number }) => void;

  /**
   * 计算用文件范畴接口：覆盖 RULE_DATA_SOURCES
   * - 不传则使用 RULE_DATA_SOURCES[worldId]
   */
  dataSourceOverride?: Partial<WorldRuleDataSource>;

  /**
   * 可选：只加载特定文件（进一步缩小读取范围）
   * - 若提供则优先于 dataSourceOverride.files
   */
  filesOverride?: string[];

  /**
   * 可选：自定义 fetch（便于缓存/镜像）
   */
  fetcher?: (url: string) => Promise<any[]>;
};

// ------------------------------
// Rule 数据结构（宽容解析）
// ------------------------------

type RawItem = any;

type RuleParsedBundle = {
  items: RawItem[];
  stas: Map<string, Sta>;
  plfs: Map<string, Plf>;
  rles: Map<string, Rle>;
  buildings: Map<string, Building>;
};

const RULE_ITEMS_CACHE = new Map<string, RawItem[]>();
const RULE_ITEMS_PENDING = new Map<string, Promise<RawItem[]>>();
const RULE_PARSED_CACHE = new Map<string, RuleParsedBundle>();

type Sta = {
  /** 新规范：车站主键 */
  ID: string;
  /** 新规范：车站名称 */
  Name: string;
  stationID: string;
  stationName: string;
  coordinate: Coordinate;
  platformIds: string[];
  /**
   * 新规范：车站所属车站建体（STB/SBP 的 ID）
   * - 过渡期兼容：旧数据可能缺失
   */
  STBuilding?: string;
};

type PlfLineRef = {
  ID: string;
  Avaliable?: boolean;
  Available?: boolean;
  NotAvaliable?: boolean;
  Overtaking?: boolean;
  getin?: boolean;
  getout?: boolean;
  NextOT?: boolean;
  IOMode?:0|1|2;
  stationDistance?: number; // 仅人工记录，不参与任何计算
  bureau?: string;
  line?: string;
};

type Plf = {
  stationAreaId?:string;
  turnout?:ParsedTurnout;
  platformID: string;
  platformName?: string;
  coordinate: Coordinate;
  Situation: boolean;
  Connect: boolean;
  lines: PlfLineRef[];
};

type Building = {
  id: string; // staBuildingID
  name: string;
  kind: 'STB' | 'SBP';
  representativePoint: Coordinate; // STB 取 centroid；SBP 取 coordinate
  polygon?: Coordinate[]; // STB 的 Conpoints（用于“点在面内=>距离=0”与更准确的最近站体判定）
  stationIds: string[]; // legacy stationsgroup
  platformIds?:string[];
};

type Rle = {
  lineId: string;
  lineName: string;
  bureau?: string;
  line?: string;
  color: string;
  direction: number; // 你约定 0/1 主线；4 联络线（用于并入/离开判定）
  points: Coordinate[]; // PLpoints
  cumlen: number[]; // 与 points 等长，cumlen[0]=0
  totalLen: number;
};


function str(v: any): string {
  const s = String(v ?? '').trim();
  return s;
}

function asBool(v: any, fallback = false): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') {
    const t = v.trim().toLowerCase();
    if (t === 'true' || t === '1' || t === 'yes') return true;
    if (t === 'false' || t === '0' || t === 'no') return false;
  }
  return fallback;
}

function distXZ(a: Coordinate, b: Coordinate): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * 点在面内 => 距离=0（用于 STB 多边形）
 * - 仅在 XZ 平面判断
 */
function pointInPolygonXZ(p: Coordinate, poly: Coordinate[]): boolean {
  if (poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    const intersect = (zi > p.z) !== (zj > p.z) && p.x < ((xj - xi) * (p.z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distPointToSegmentXZ(p: Coordinate, a: Coordinate, b: Coordinate): number {
  const vx = b.x - a.x;
  const vz = b.z - a.z;
  const wx = p.x - a.x;
  const wz = p.z - a.z;

  const vv = vx * vx + vz * vz;
  if (vv <= 1e-12) return Math.hypot(wx, wz);

  let t = (wx * vx + wz * vz) / vv;
  t = Math.max(0, Math.min(1, t));
  const px = a.x + t * vx;
  const pz = a.z + t * vz;
  return Math.hypot(p.x - px, p.z - pz);
}

function distPointToPolygonXZ(p: Coordinate, poly: Coordinate[]): number {
  if (poly.length < 3) return Number.POSITIVE_INFINITY;
  if (pointInPolygonXZ(p, poly)) return 0;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    best = Math.min(best, distPointToSegmentXZ(p, a, b));
  }
  return best;
}

function nearestBuildingForCoord(buildings: Map<string, Building>, p: Coordinate): Building | null {
  let best: Building | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  for (const b of buildings.values()) {
    const d = b.polygon?.length ? distPointToPolygonXZ(p, b.polygon) : distXZ(p, b.representativePoint);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

function centroidPolygonXZ(poly: Coordinate[]): Coordinate {
  if (poly.length < 3) return poly[0] ?? { x: 0, y: -64, z: 0 };
  let area = 0;
  let cx = 0;
  let cz = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const x0 = poly[j].x;
    const z0 = poly[j].z;
    const x1 = poly[i].x;
    const z1 = poly[i].z;
    const a = x0 * z1 - x1 * z0;
    area += a;
    cx += (x0 + x1) * a;
    cz += (z0 + z1) * a;
  }
  if (Math.abs(area) < 1e-9) return poly[0];
  area *= 0.5;
  cx /= 6 * area;
  cz /= 6 * area;
  if (!Number.isFinite(cx) || !Number.isFinite(cz)) return poly[0];
  return { x: cx, y: poly[0].y ?? -64, z: cz };
}

// ------------------------------
// Polyline 投影与切片（用于“相邻站真实铁路里程 + 高亮走形”）
// ------------------------------

function buildCumLen(points: Coordinate[]): number[] {
  const cum: number[] = [];
  let acc = 0;
  cum.push(0);
  for (let i = 1; i < points.length; i++) {
    acc += distXZ(points[i - 1], points[i]);
    cum.push(acc);
  }
  return cum;
}

function projectPointToPolylineMeasure(p: Coordinate, line: Rle): { m: number; nearest: Coordinate } {
  // 返回：最近投影点 + 沿线里程 m（0..totalLen）
  let bestD = Infinity;
  let bestM = 0;
  let bestPt = line.points[0];

  for (let i = 0; i < line.points.length - 1; i++) {
    const a = line.points[i];
    const b = line.points[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const apx = p.x - a.x;
    const apz = p.z - a.z;
    const ab2 = abx * abx + abz * abz;

    let t = 0;
    if (ab2 > 1e-12) t = (apx * abx + apz * abz) / ab2;
    t = Math.max(0, Math.min(1, t));

    const x = a.x + t * abx;
    const z = a.z + t * abz;
    const d = Math.hypot(p.x - x, p.z - z);

    if (d < bestD) {
      bestD = d;
      bestPt = { x, y: p.y ?? -64, z };
      const segLen = distXZ(a, b);
      const base = line.cumlen[i];
      bestM = base + t * segLen;
    }
  }

  bestM = Math.max(0, Math.min(line.totalLen, bestM));
  return { m: bestM, nearest: bestPt };
}

function pointAtMeasure(line: Rle, m: number): Coordinate {
  if (m <= 0) return line.points[0];
  if (m >= line.totalLen) return line.points[line.points.length - 1];

  // 找 cumlen 区间
  let idx = 0;
  while (idx < line.cumlen.length - 1 && line.cumlen[idx + 1] < m) idx++;

  const a = line.points[idx];
  const b = line.points[idx + 1];
  const segStart = line.cumlen[idx];
  const segLen = Math.max(1e-9, distXZ(a, b));
  const t = (m - segStart) / segLen;

  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y ?? -64,
    z: a.z + (b.z - a.z) * t,
  };
}

function slicePolylineByMeasure(line: Rle, m1: number, m2: number): Coordinate[] {
  const a = Math.max(0, Math.min(line.totalLen, m1));
  const b = Math.max(0, Math.min(line.totalLen, m2));
  if (b <= a + 1e-9) return [pointAtMeasure(line, a), pointAtMeasure(line, b)];

  const out: Coordinate[] = [];
  const pA = pointAtMeasure(line, a);
  const pB = pointAtMeasure(line, b);
  out.push(pA);

  // 插入中间原始点
  // 找 a 所在段 indexA，b 所在段 indexB
  const idxOf = (m: number): number => {
    let idx = 0;
    while (idx < line.cumlen.length - 1 && line.cumlen[idx + 1] < m) idx++;
    return idx;
  };
  const ia = idxOf(a);
  const ib = idxOf(b);

  for (let i = ia + 1; i <= ib; i++) {
    // line.points[i] 可能正好在终点段之后，需要限制
    const mm = line.cumlen[i];
    if (mm > a + 1e-9 && mm < b - 1e-9) out.push(line.points[i]);
  }

  out.push(pB);
  return out;
}

function concatCoordsSafe(a: Coordinate[], b: Coordinate[]): Coordinate[] {
  if (a.length === 0) return b.slice();
  if (b.length === 0) return a.slice();
  const last = a[a.length - 1];
  const first = b[0];
  if (distXZ(last, first) < 1e-6) return a.concat(b.slice(1));
  return a.concat(b);
}

// ------------------------------
// 加载 Rule JSON（只读 STA/PLF/STB/SBP/RLE）
// ------------------------------


function normalizeWorldId(worldId: string): string {
  const wid = String(worldId ?? '').trim();

  // 1) 已经是内部 key（zth/eden/naraku/houtu/laputa）直接返回
  if (wid && (RULE_DATA_SOURCES as any)[wid]) return wid;

  // 2) 兼容数字世界：0..5（你 JSON 规范里 World 是 integer）
  if (/^\d+$/.test(wid)) {
    const n = parseInt(wid, 10);
    if (n === 0) return 'zth';
    if (n === 1) return 'naraku';
    if (n === 2) return 'houtu';
    if (n === 3) return 'eden';
    if (n === 4) return 'laputa';
    return wid;
  }

  // 3) 兼容中文世界名（如果 UI 传的是中文）
  const map: Record<string, string> = {
    零洲: 'zth',
    奈落: 'naraku',
    后土: 'houtu',
    伊甸: 'eden',
    拉普塔: 'laputa',
  };
  return map[wid] ?? wid;
}

type RuleLoadOptions = Pick<NavigationRailComputeOptions, 'dataSourceOverride' | 'filesOverride' | 'fetcher' | 'navigationContext'>;

function makeRuleCacheKey(wid: string, merged: WorldRuleDataSource, signature: string): string {
  const files = Array.isArray(merged.files) ? merged.files : [];
  return `${wid}::${merged.baseUrl ?? ''}::${files.join('|')}::sig=${signature}`;
}

async function resolveRuleSource(worldId: string, opt: RuleLoadOptions) {
  const wid = normalizeWorldId(worldId);
  const base = RULE_DATA_SOURCES[wid];

  const merged: WorldRuleDataSource = {
    baseUrl: opt.dataSourceOverride?.baseUrl ?? base?.baseUrl ?? '/data/JSON',
    files: opt.filesOverride ?? opt.dataSourceOverride?.files ?? base?.files ?? [],
  };

  const effective = await loadEffectiveRuleItemsForWorld(wid, { fetcher: opt.fetcher });
  const cacheKey = makeRuleCacheKey(wid, merged, effective.signature)+'::navigation='+(opt.navigationContext??captureNavigationContext()).graphSignature;
  return { wid, merged, cacheKey, items: effective.items as RawItem[] };
}

async function loadRuleItems(worldId: string, opt: RuleLoadOptions): Promise<any[]> {
  const { cacheKey, items } = await resolveRuleSource(worldId, opt);
  const allowCache = !opt.fetcher;
  if (allowCache) {
    const cached = RULE_ITEMS_CACHE.get(cacheKey);
    if (cached) return cached;
    const pending = RULE_ITEMS_PENDING.get(cacheKey);
    if (pending) return pending;
  }

  const loadPromise = Promise.resolve(items);

  if (allowCache) RULE_ITEMS_PENDING.set(cacheKey, loadPromise);
  try {
    const result = await loadPromise;
    if (allowCache) RULE_ITEMS_CACHE.set(cacheKey, result);
    return result;
  } finally {
    if (allowCache) RULE_ITEMS_PENDING.delete(cacheKey);
  }
}

async function loadRuleParsed(worldId: string, opt: RuleLoadOptions): Promise<RuleParsedBundle> {
  opt={...opt,navigationContext:opt.navigationContext??captureNavigationContext()};
  const { cacheKey } = await resolveRuleSource(worldId, opt);
  const context=opt.navigationContext!;
  const allowCache = !opt.fetcher;
  if (allowCache) {
    const cached = RULE_PARSED_CACHE.get(cacheKey);
    if (cached) return cached;
  }

  const items = await loadRuleItems(worldId, opt);
  assertNavigationInput(context,items,'rail');
  const parsed: RuleParsedBundle = {
    items,
    stas: parseSta(items,context),
    plfs: parsePlf(items,context),
    rles: parseRle(items,context),
    buildings: parseBuildings(items,context),
  };

  if (allowCache) RULE_PARSED_CACHE.set(cacheKey, parsed);
  return parsed;
}


function parseSta(all: RawItem[], context: NavigationContext): Map<string, Sta> {
  const out = new Map<string, Sta>();
  const model=railwayModel(context.configuration);
  if(model){
    const f=model.fields.stationAreas;
    for(const it of all)if(navigationRailMatches('stationAreas',it,context)){
      const id=str(rawFieldValue(it,f.id)),name=str(rawFieldValue(it,f.name)??id);if(!id)continue;
      out.set(id,{ID:id,Name:name,stationID:id,stationName:name,coordinate:navigationPoint(it),platformIds:[]});
    }
    return out;
  }

  for (const it of all) {
    if (!navigationRailMatches('stationAreas',it,context)) continue;
    const stationID = str(it.ID);
    if (!stationID) continue;
    const stationName = str(it.Name ?? stationID);
    const c = navigationPoint(it);

    // 新规范字段：STBuilding（车站所属车站建体 STB/SBP 的 ID）
    // - 兼容：旧数据可能缺失；也可能使用不同大小写
    const STBuildingRaw = str(
      it.STBuilding ??
        it.StBuilding ??
        it.stBuilding ??
        it.stationBuilding ??
        it.stationBuildingId ??
        ''
    );
    const STBuilding = STBuildingRaw ? STBuildingRaw : undefined;

    const platformsArr = it.platforms ?? it.Platforms ?? it.PLFS ?? [];
    const platformIds: string[] = [];
    if (Array.isArray(platformsArr)) {
      for (const p of platformsArr) {
        const pid = str(p?.ID ?? p);
        if (pid) platformIds.push(pid);
      }
    }

    // 同时写入新规范字段（ID/Name），以便下游逻辑统一读取。
    out.set(stationID, {
      ID: stationID,
      Name: stationName,
      stationID,
      stationName,
      coordinate: c,
      platformIds,
      STBuilding,
    });
  }
  return out;
}

function parsePlf(all: RawItem[], context: NavigationContext): Map<string, Plf> {
  const out = new Map<string, Plf>();
  const model=railwayModel(context.configuration);
  if(model){
    const f=model.fields.platforms;
    for(const it of all)if(navigationRailMatches('platforms',it,context)){
      const id=str(rawFieldValue(it,f.id));if(!id)continue;
      const raw=rawFieldValue(it,f.lines),lines:PlfLineRef[]=Array.isArray(raw)?raw.filter(row=>row&&typeof row==='object').map(row=>({...row,ID:str(rawFieldValue(row,f.lineId)),getin:asBool(row.getin,true),getout:asBool(row.getout,true),Overtaking:asBool(row.Overtaking,false),NextOT:railwayNextOTEnabled(context.configuration)&&asBool(row.NextOT,false)})):[];
      out.set(id,{platformID:id,platformName:str(rawFieldValue(it,f.name)),coordinate:navigationPoint(it),Situation:rawFieldValue(it,f.enabled)!==false,Connect:true,lines,stationAreaId:str(rawFieldValue(it,f.stationAreaId))||undefined});
    }
    for(const it of all)if(navigationRailMatches('turnouts',it,context)){
      const turnout=parseTurnout(it,context.configuration!,model,all);
      const lines:PlfLineRef[]=turnout.ports.map(port=>({ID:port.lineId,Avaliable:port.available!==false,IOMode:port.mode}));
      out.set(turnout.id,{platformID:turnout.id,platformName:turnout.name,coordinate:turnout.coordinate,Situation:turnout.enabled,Connect:false,lines,turnout});
    }
    return out;
  }

  for (const it of all) {
    if (!navigationRailMatches('platforms',it,context)) continue;
    const platformID = str(it.ID);
    if (!platformID) continue;

    const c = navigationPoint(it);

    const Situation = asBool(it.Situation, true);
    const Connect = asBool(it.Connect, true);

    const linesRaw = it.lines ?? it.Lines ?? [];
    const lines: PlfLineRef[] = [];
    if (Array.isArray(linesRaw)) {
      for (const lr of linesRaw) {
        const ID = str(lr?.ID ?? lr);
        if (!ID) continue;
        lines.push({
          ID,
          Avaliable: lr?.Avaliable,
          Available: lr?.Available,
          NotAvaliable: lr?.NotAvaliable,
          Overtaking: asBool(lr?.Overtaking, false),
          getin: asBool(lr?.getin, true),
          getout: asBool(lr?.getout, true),
          NextOT: asBool(lr?.NextOT, false),
          stationDistance: Number.isFinite(Number(lr?.stationDistance)) ? Number(lr.stationDistance) : undefined,
          bureau: lr?.bureau ? str(lr.bureau) : undefined,
          line: lr?.line ? str(lr.line) : undefined,
        });
      }
    }

    out.set(platformID, {
      platformID,
      platformName: str(it.Name ?? ''),
      coordinate: c,
      Situation,
      Connect,
      lines,
    });
  }
  return out;
}

function normalizeCssColor(input: string | undefined, fallback = '#3b82f6'): string {
  const s = (input ?? '').trim();
  if (!s) return fallback;

  // #RRGGBB / #RRGGBBAA
  if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return s;

  // RRGGBB / RRGGBBAA  ->  #RRGGBB / #RRGGBBAA
  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return `#${s}`;

  // 0xRRGGBB / 0xRRGGBBAA -> #RRGGBB / #RRGGBBAA
  if (/^0x[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return `#${s.slice(2)}`;

  // rgb()/rgba()/hsl()/hsla() 或命名色，直接放行
  if (/^(rgb|rgba|hsl|hsla)\(/i.test(s)) return s;

  return fallback;
}


function parseRle(all: RawItem[], context: NavigationContext): Map<string, Rle> {
  const out = new Map<string, Rle>();
  const fields=railwayModel(context.configuration)?.fields.lines;
  for (const it of all) {
    if (!navigationRailMatches('lines',it,context)) continue;
    const lineId = str(fields?rawFieldValue(it,fields.id):it.ID);
    if (!lineId) continue;
    const lineName = str(fields?rawFieldValue(it,fields.name)??lineId:it.Name??lineId);
    const color = normalizeCssColor(str(fields?rawFieldValue(it,fields.color):it.color), '#3b82f6');
    const direction = Number.isFinite(Number(it.direction)) ? Number(it.direction) : 0;
    const bureau = it.bureau ? str(it.bureau) : undefined;
    const line = it.line ? str(it.line) : undefined;

    const points = navigationLine(it);

    const cumlen = buildCumLen(points);
    const totalLen = cumlen[cumlen.length - 1];

    out.set(lineId, { lineId, lineName, bureau, line, color, direction, points, cumlen, totalLen });
  }
  return out;
}

function parseBuildings(all: RawItem[], context: NavigationContext): Map<string, Building> {
  const out = new Map<string, Building>();
  const model=railwayModel(context.configuration);
  if(model){
    const f=model.fields.stations;
    for(const it of all)if(navigationRailMatches('stations',it,context)){
      const id=str(rawFieldValue(it,f.id));if(!id)continue;
      const kind=isRailStationPoint(it)?'SBP':'STB',polygon=kind==='STB'?navigationPolygon(it):undefined;
      const refs=rawFieldValue(it,f.platforms),platformIds=Array.isArray(refs)?refs.map(row=>str(rawFieldValue(row,f.platformId))).filter(Boolean):[];
      out.set(id,{id,name:str(rawFieldValue(it,f.name)??id),kind,representativePoint:polygon?centroidPolygonXZ(polygon):navigationPoint(it),polygon,stationIds:[],platformIds});
    }
    return out;
  }


  const parseStationsGroup = (it: any): string[] => {
    // 兼容：Stations / stations / stationsgroup / stationsGroup / StationsGroup
    const g =
      it?.Stations ??
      it?.stations ??
      it?.stationsgroup ??
      it?.stationsGroup ??
      it?.StationsGroup ??
      it?.Stationsgroup ??
      [];
    const ids: string[] = [];
    if (Array.isArray(g)) {
      for (const x of g) {
        const id = str(x?.ID ?? x);
        if (id) ids.push(id);
      }
    }
    return ids;
  };

  for (const it of all) {
    if (!navigationRailMatches('stations',it,context)) continue;
    const cls = isRailStationPoint(it) ? 'SBP' : 'STB';

    const id =
      cls === 'SBP'
        ? str(
            it.staBuildingPointID ??
              it.staBuildingPointId ??
              it.ID ??
              it.stationId ??
              // 过渡期兜底：部分旧数据可能仍使用 staBuildingID
              it.staBuildingID ??
              it.staBuildingId ??
              it.ID ??
              it.id
          )
        : str(
            it.staBuildingID ??
              it.staBuildingId ??
              it.buildingID ??
              it.BuildingID ??
              it.buildingId ??
              it.ID ??
              it.id
          );
    if (!id) continue;

    const name =
      cls === 'SBP'
        ? str(
            it.staBuildingPointName ??
              it.Name ??
              it.staBuildingName ??
              it.buildingName ??
              it.BuildingName ??
              it.name ??
              it.Name ??
              id
          )
        : str(
            it.staBuildingName ??
              it.buildingName ??
              it.BuildingName ??
              it.name ??
              it.Name ??
              id
          );

    const polygon = cls === 'STB' ? navigationPolygon(it) : undefined;
    const representativePoint = polygon ? centroidPolygonXZ(polygon) : navigationPoint(it);
    if (!representativePoint) throw Error(webMessage('web.NavigationRailNewIntegrated.1334da13f5e0',{value0:String(id)}));

    const stationIds = parseStationsGroup(it);

    out.set(id, {
      id,
      name,
      kind: cls as 'STB' | 'SBP',
      representativePoint,
      polygon,
      stationIds,
    });
  }

  return out;
}

// ------------------------------
// 图构建：平台/线路状态节点 + Dijkstra
// ------------------------------

type NodeKey = string;

type EdgeKind = 'ride' | 'walk' | 'switch' | 'board' | 'alight';

type Edge = {
  turnoutOperation?:TurnoutOperation;
  sameStationArea?:boolean;
  destinationStation?: string;
  from: NodeKey;
  to: NodeKey;
  kind: EdgeKind;

  /** 用于 Dijkstra 的权重分解 */
  distance: number; // blocks
  timeSeconds: number; // effective time (含折扣)
  physicalTimeSeconds: number; // 真实时间（用于展示）
  transferInc: number; // 本边是否计换乘

  /** 展示/语义元数据 */
  lineId?: string;
  lineName?: string;
  color?: string;
  direction?: number;
  bureau?: string;
  line?: string;

  transferType?: TransferType;
  hidden?: boolean; // 默认不展示（Connect=false 或 同 STA 步行等）

  /** overlay 片段（ride/transfer） */
  overlayCoords?: Coordinate[];
};

type Prev = {
  prev: NodeKey | null;
  edge: Edge | null;
};

class MinHeap<T> {
  private a: Array<{ k: number; v: T }> = [];
  push(k: number, v: T) {
    this.a.push({ k, v });
    this.up(this.a.length - 1);
  }
  pop(): { k: number; v: T } | null {
    if (this.a.length === 0) return null;
    const top = this.a[0];
    const last = this.a.pop()!;
    if (this.a.length > 0) {
      this.a[0] = last;
      this.down(0);
    }
    return top;
  }
  get size() {
    return this.a.length;
  }
  private up(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.a[p].k <= this.a[i].k) break;
      [this.a[p], this.a[i]] = [this.a[i], this.a[p]];
      i = p;
    }
  }
  private down(i: number) {
    const n = this.a.length;
    while (true) {
      let m = i;
      const l = i * 2 + 1;
      const r = l + 1;
      if (l < n && this.a[l].k < this.a[m].k) m = l;
      if (r < n && this.a[r].k < this.a[m].k) m = r;
      if (m === i) break;
      [this.a[m], this.a[i]] = [this.a[i], this.a[m]];
      i = m;
    }
  }
}

function platformNode(pid: string): NodeKey {
  return `P:${pid}`;
}
function rideNode(pid: string, lineId: string): NodeKey {
  return `R:${pid}@@${lineId}`;
}
function occurrenceNode(occ:Occ,side:'in'|'out'):NodeKey|undefined {
  if(!occ.platform.turnout)return rideNode(occ.platformId,occ.lineId);
  if(side==='in'&&!occ.port?.enter||side==='out'&&!occ.port?.leave)return undefined;
  return rideNode(occ.platformId,occ.lineId)+'::'+side;
}


type Occ = {
  port?:TurnoutPort;
  platformId: string;
  stationId?: string; // 从 STA 反查
  platform: Plf;
  lineId: string;
  line: Rle;
  ref: PlfLineRef;

  m: number; // 沿线里程
  stopAllowed: boolean;
  isJunction: boolean; // Connect=false
};

type RideNodeInfo = {
  platformId: string;
  stationId?: string;
  platform: Plf;
  line: Rle;
  ref: PlfLineRef;
  m: number;
  stopAllowed: boolean;
  isJunction: boolean;
};

type Graph = {
  nodes: Set<NodeKey>;
  edgesFrom: Map<NodeKey, Edge[]>;
};

function addEdge(g: Graph, e: Edge) {
  if (!g.edgesFrom.has(e.from)) g.edgesFrom.set(e.from, []);
  g.edgesFrom.get(e.from)!.push(e);
  g.nodes.add(e.from);
  g.nodes.add(e.to);
}

function bureauLineKey(line: Rle): string {
  const b = (line.bureau ?? '').trim();
  const l = (line.line ?? '').trim();
  return `${b}::${l}`;
}

function isMainlineDir(d: number): boolean {
  return d === 0 || d === 1;
}

function computeScalarWeight(mode: RailSearchMode, transferCount: number, timeSeconds: number, distance: number): number {
  if (mode === 'distance') return distance;
  if (mode === 'time') return timeSeconds;
  // transfers 优先：用极大常数确保字典序
  const BIG = 1e9;
  return transferCount * BIG + timeSeconds;
}

// ------------------------------
// 生成 rail/transfer edges
// ------------------------------

const OCCURRENCE_CACHE=new WeakMap<Map<string,Plf>,{occsByLine:Map<string,Occ[]>;platformToStation:Map<string,string>}>();
function makeOccs(
  plfs: Map<string, Plf>,
  stas: Map<string, Sta>,
  rles: Map<string, Rle>,
  modelV2=false
): { occsByLine: Map<string, Occ[]>; platformToStation: Map<string, string> } {
  const cached=OCCURRENCE_CACHE.get(plfs);if(cached)return cached;
  const platformToStation = new Map<string, string>();
  if(modelV2)for(const plf of plfs.values()){if(plf.stationAreaId&&stas.has(plf.stationAreaId))platformToStation.set(plf.platformID,plf.stationAreaId);}

  if(!modelV2)for (const sta of stas.values()) {
    for (const pid of sta.platformIds) {
      if (!platformToStation.has(pid)) platformToStation.set(pid, sta.stationID);
    }
  }

  const occsByLine = new Map<string, Occ[]>();

  for (const plf of plfs.values()) {
    for (const ref of plf.lines) {
      const lineId = str(ref.ID);
      if (!lineId) continue;

      const line = rles.get(lineId);
      if (!line) continue;

      // Avaliable/Available/NotAvaliable 规则：
      // - 若 Available/Avaliable 显式 false，则该平台上的该线不可用于计算（平台仍可用于其他线）
      // - 若 NotAvaliable true，也视为不可用
      const avail =
        ref.Available !== undefined
          ? asBool(ref.Available, true)
          : ref.Avaliable !== undefined
          ? asBool(ref.Avaliable, true)
          : true;
      const notAvail = asBool(ref.NotAvaliable, false);
      if ((!avail || notAvail)&&!plf.turnout) continue;

      // 站台整体启用开关
      if (!plf.Situation&&!plf.turnout) continue;

      // 投影里程：严格按“无 stationDistance 时”的方式计算（仅基于平台坐标对线路 polyline 投影）
      const port=plf.turnout?.ports.find(p=>p.lineId===lineId);
      const proj = port?{m:port.measure,nearest:port.point}:projectPointToPolylineMeasure(plf.coordinate, line);
      const m = proj.m;

      const isJunction = plf.Connect === false;
      const stationId = platformToStation.get(plf.platformID);

      // stopAllowed 需结合 NextOT：在“按里程排序后”才能最终决定
      // 这里先占位，后续 per-line 再计算
      const occ: Occ = {
        port,
        platformId: plf.platformID,
        stationId,
        platform: plf,
        lineId,
        line,
        ref,
        m,
        stopAllowed: false,
        isJunction,
      };

      if (!occsByLine.has(lineId)) occsByLine.set(lineId, []);
      occsByLine.get(lineId)!.push(occ);
    }
  }

  // 对每条线：按 m 排序并应用 NextOT 规则，计算 stopAllowed/event 节点
  for (const [lineId, occs] of occsByLine.entries()) {
    occs.sort((a, b) => a.m - b.m);

    let forcedPass = false; // 来自前一站的 NextOT
    for (let i = 0; i < occs.length; i++) {
      const o = occs[i];
      const overtaking = asBool(o.ref.Overtaking, false);

      // 连接节点（Connect=false）永远不是“停站点”，但必须作为 event 节点参与连通
      // 乘客不可在连接节点上下车（后续 board/alight 将禁止）
      o.stopAllowed = !o.isJunction && !forcedPass && !overtaking;

      // 当前点的 NextOT 作用到下一个点：优先级高于下一个点自身 Overtaking
      forcedPass = asBool(o.ref.NextOT, false);
    }

    // 去重：同一 platformId 在线上可能重复（数据异常），保留最靠前的
    const seen = new Set<string>();
    const dedup: Occ[] = [];
    for (const o of occs) {
      const k = `${o.platformId}@@${o.lineId}`;
      if (seen.has(k)) continue;
      seen.add(k);
      dedup.push(o);
    }
    occsByLine.set(lineId, dedup);
  }

  const result={occsByLine,platformToStation};OCCURRENCE_CACHE.set(plfs,result);return result;
}

// ------------------------------
// 车站归属（STB/SBP）解析：
// - 优先：STA.STBuilding（车站向上索引）
// - 兜底：STB/SBP 的 Stations/stations（车站向下归属）
//
// 注意：你要求“向下补全”拆分为可拆卸函数，以便后续性能调优。
// ------------------------------

type StationBuildingIndex = {
  /** stationId -> buildingId(s) */
  stationToBuildings: Map<string, Set<string>>;
  /** buildingId -> stationId(s) */
  buildingToStations: Map<string, Set<string>>;
  /** STA.STBuilding 指向但 buildings 未加载到的 buildingId（仅用于诊断/兼容） */
  unknownBuildingIds: Set<string>;
};

function addStationBuildingRel(idx: StationBuildingIndex, stationId: string, buildingId: string) {
  if (!idx.stationToBuildings.has(stationId)) idx.stationToBuildings.set(stationId, new Set());
  idx.stationToBuildings.get(stationId)!.add(buildingId);

  if (!idx.buildingToStations.has(buildingId)) idx.buildingToStations.set(buildingId, new Set());
  idx.buildingToStations.get(buildingId)!.add(stationId);
}

/**
 * 1) 优先：从 STA.STBuilding 建立 stationId -> buildingId 关系。
 * - 若某 station 关联多个 buildingId（极少见），允许用分隔符输入："," / ";" / "，"
 */
function buildStationBuildingIndexFromSta(stas: Map<string, Sta>, buildings: Map<string, Building>): StationBuildingIndex {
  const idx: StationBuildingIndex = {
    stationToBuildings: new Map(),
    buildingToStations: new Map(),
    unknownBuildingIds: new Set(),
  };

  for (const sta of stas.values()) {
    const raw = str(sta.STBuilding);
    if (!raw) continue;

    const bids = raw
      .split(/[;,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const bid of bids) {
      if (!buildings.has(bid)) idx.unknownBuildingIds.add(bid);
      addStationBuildingRel(idx, sta.stationID, bid);
    }
  }

  return idx;
}

/**
 * 2) 兜底：从 STB/SBP 的 Stations/stations 建立 stationId -> buildingId 关系。
 * - 仅在“向上索引未覆盖”时补全；重复项自动去重。
 * - 拆成单独函数：你后续若要性能优化，可直接跳过该补全步骤。
 */
function supplementStationBuildingIndexFromBuildingGroups(idx: StationBuildingIndex, buildings: Map<string, Building>) {
  for (const b of buildings.values()) {
    for (const sid of b.stationIds ?? []) {
      if (!sid) continue;
      // 若 STA.STBuilding 已建立了该 station 的归属关系，则仍允许补充“额外 building”
      //（兼容旧数据/多归属数据），重复由 Set 自动去除。
      addStationBuildingRel(idx, sid, b.id);
    }
  }
}

function buildStationBuildingIndex(stas: Map<string, Sta>, buildings: Map<string, Building>): StationBuildingIndex {
  const idx = buildStationBuildingIndexFromSta(stas, buildings);
  supplementStationBuildingIndexFromBuildingGroups(idx, buildings);
  return idx;
}

function buildGraph(
  occsByLine: Map<string, Occ[]>,
  plfs: Map<string, Plf>,
  stas: Map<string, Sta>,
  buildings: Map<string, Building>,
  platformToStation: Map<string, string>,
  options: Required<Pick<
    NavigationRailComputeOptions,
    'transferWalkSpeed' | 'railSpeed' | 'stationTransferCostDivisor' | 'normalSamePlatformTransferCost'
  >> & {modelV2?:boolean;allowManualTurnouts?:boolean}
): {
  graph: Graph;
  rideInfo: Map<NodeKey, RideNodeInfo>;
  buildingPlatforms: Map<string, string[]>; // buildingId -> platformIds (Connect=true)
  platformBuildings: Map<string, Set<string>>; // platformId -> buildingId(s)
} {
  const g: Graph = { nodes: new Set(), edgesFrom: new Map() };
  const rideInfo = new Map<NodeKey, RideNodeInfo>();

  // 车站归属：优先 STA.STBuilding（向上索引），再用 STB/SBP.Stations(stations) 向下补全
  const idx:StationBuildingIndex = options.modelV2?{stationToBuildings:new Map(),buildingToStations:new Map(),unknownBuildingIds:new Set()}:buildStationBuildingIndex(stas, buildings);
  const stationToBuildings = idx.stationToBuildings;
  const buildingToStations = idx.buildingToStations;

  const platformBuildings = new Map<string, Set<string>>();
  const buildingPlatforms = new Map<string, string[]>();

  if(options.modelV2)for(const b of buildings.values())for(const pid of b.platformIds??[]){
    const plf=plfs.get(pid);if(!plf||!plf.Situation||plf.turnout)continue;
    const owners=platformBuildings.get(pid)??new Set<string>();owners.add(b.id);platformBuildings.set(pid,owners);
  }
  if(!options.modelV2)for (const [pid, sid] of platformToStation.entries()) {
    const bs = stationToBuildings.get(sid);
    if (!bs) continue;
    for (const bid of bs) {
      if (!platformBuildings.has(pid)) platformBuildings.set(pid, new Set());
      platformBuildings.get(pid)!.add(bid);
    }
  }

  // 为每个 building 聚合其包含的 Connect=true 平台（用于起终点候选与 walk edges）
  for (const b of buildings.values()) {
    const pids: string[] = [];
    if(options.modelV2){buildingPlatforms.set(b.id,[...new Set((b.platformIds??[]).filter(pid=>{const p=plfs.get(pid);return p?.Situation&&!p.turnout;}))]);continue;}

    const stationSet = buildingToStations.get(b.id);
    if (!stationSet || stationSet.size === 0) {
      buildingPlatforms.set(b.id, []);
      continue;
    }

    for (const sid of stationSet) {
      const sta = stas.get(sid);
      if (!sta) continue;
      for (const pid of sta.platformIds) {
        const plf = plfs.get(pid);
        if (!plf) continue;
        if (!plf.Situation) continue;
        if (plf.Connect === false) continue; // 连接节点不作为乘客平台
        pids.push(pid);
      }
    }
    // 去重
    buildingPlatforms.set(b.id, Array.from(new Set(pids)));
  }

  // Each TOJ has distinct incoming/outgoing port nodes; no implicit straight edge.
  for(const occs of occsByLine.values()){
    const event=occs.filter(o=>o.stopAllowed||o.isJunction);
    for(const o of event)for(const side of ['in','out'] as const){
      const key=occurrenceNode(o,side);if(!key)continue;
      rideInfo.set(key,{platformId:o.platformId,stationId:o.stationId,platform:o.platform,line:o.line,ref:o.ref,m:o.m,stopAllowed:o.stopAllowed,isJunction:o.isJunction});g.nodes.add(key);
    }
    for(let i=0;i<event.length-1;i++){
      const a=event[i],b=event[i+1],from=occurrenceNode(a,'out'),to=occurrenceNode(b,'in');if(!from||!to)continue;
      const dist=Math.max(0,b.m-a.m),time=dist/Math.max(1e-6,options.railSpeed);
      addEdge(g,{from,to,kind:'ride',distance:dist,timeSeconds:time,physicalTimeSeconds:time,transferInc:0,lineId:a.line.lineId,lineName:a.line.lineName,color:a.line.color,direction:a.line.direction,bureau:a.line.bureau,line:a.line.line,overlayCoords:slicePolylineByMeasure(a.line,a.m,b.m)});
    }
  }

  // 2) platform nodes + board/alight edges
  for (const plf of plfs.values()) {
    if (!plf.Situation) continue;
    if (plf.Connect === false) continue; // 连接节点不建 passenger 平台节点
    const pk = platformNode(plf.platformID);
    g.nodes.add(pk);
  }

  // board/alight：连接 passenger platform node 与 ride node（仅 stopAllowed 且允许上下车）
  for (const [rk, info] of rideInfo.entries()) {
    if (info.isJunction) continue; // 连接节点不可上下车
    if (!info.stopAllowed) continue;

    const pk = platformNode(info.platformId);
    const plf = info.platform;
    if (!plf.Situation || plf.Connect === false) continue;

    const canIn = asBool(info.ref.getin, true);
    const canOut = asBool(info.ref.getout, true);

    if (canIn) {
      addEdge(g, {
        from: pk,
        to: rk,
        kind: 'board',
        distance: 0,
        timeSeconds: 0,
        physicalTimeSeconds: 0,
        transferInc: 0,
        lineId: info.line.lineId,
        lineName: info.line.lineName,
        color: info.line.color,
        direction: info.line.direction,
        bureau: info.line.bureau,
        line: info.line.line,
      });
    }

    if (canOut) {
      addEdge(g, {
        from: rk,
        to: pk,
        kind: 'alight',
        distance: 0,
        timeSeconds: 0,
        physicalTimeSeconds: 0,
        transferInc: 0,
        lineId: info.line.lineId,
        lineName: info.line.lineName,
        color: info.line.color,
        direction: info.line.direction,
        bureau: info.line.bureau,
        line: info.line.line,
      });
    }
  }

  // 3) 站内 walk edges（在同 building 内的 passenger platform 之间）
  // 规则：
  // - 同 STA：cost=0、hidden、transferInc=0（不显示）
  // - 不同 STA：站内换乘（countsAsTransfer=1）
  // - 换乘距离按 STA.coordinate 距离（无 STA 坐标则回退平台坐标）
  const buildingToStaCoord = (pid: string): Coordinate | null => {
    const sid = platformToStation.get(pid);
    const sta = sid ? stas.get(sid) : undefined;
    if (sta?.coordinate) return sta.coordinate;
    const plf = plfs.get(pid);
    return plf?.coordinate ?? null;
  };

  for (const [, pids] of buildingPlatforms.entries()) {
    // 全连接（规模通常不大；若未来很大可换为“同 STA 分组 + 相邻近邻”）
    for (let i = 0; i < pids.length; i++) {
      for (let j = 0; j < pids.length; j++) {
        if (i === j) continue;
        const a = pids[i];
        const b = pids[j];

        const sidA = platformToStation.get(a);
        const sidB = platformToStation.get(b);

        const from = platformNode(a);
        const to = platformNode(b);

        if (sidA && sidB && sidA === sidB) {
          // 同车站同站台组：不计换乘不显示
          addEdge(g, {
            from,
            to,
            kind: 'walk',
            distance: 0,
            timeSeconds: 0,
            physicalTimeSeconds: 0,
            transferInc: 0,
            transferType: 'stationTransfer',
            sameStationArea: true,
            hidden: true,
            overlayCoords: [plfs.get(a)!.coordinate, plfs.get(b)!.coordinate],
          });
          continue;
        }

        const ca = buildingToStaCoord(a);
        const cb = buildingToStaCoord(b);
        if (!ca || !cb) continue;

        const d = distXZ(ca, cb);
        const physicalTime = d / Math.max(1e-6, options.transferWalkSpeed);

        // 站内换乘 cost 折扣（对 time 和 distance 都折扣，保持一致性）
        const effTime = physicalTime / Math.max(1e-6, options.stationTransferCostDivisor);
        const effDist = d / Math.max(1e-6, options.stationTransferCostDivisor);

        addEdge(g, {
          from,
          to,
          kind: 'walk',
          distance: effDist,
          timeSeconds: effTime,
          physicalTimeSeconds: physicalTime,
          transferInc: 1,
          transferType: 'stationTransfer',
          hidden: false,
          overlayCoords: [plfs.get(a)!.coordinate, plfs.get(b)!.coordinate],
        });
      }
    }
  }

  // 4) 同台切线（ride->ride）：
  // - Connect=false（连接节点）：0 成本、0 换乘；默认 hidden，但 merge/leave 仍输出
  // - Connect=true（正常站台）：同台换乘 cost=normalSamePlatformTransferCost（秒）、+1 换乘
  // - bureau+line 相同：直通运行（0 成本、0 换乘，显示为 throughRun）
  //
  // 允许性：
  // - 正常站台：必须能下车（from getout）且能上车（to getin），且两侧都是 stopAllowed
  // - 连接节点：允许（视为轨道连接）
  const rideByPlatform = new Map<string, NodeKey[]>();
  for (const rk of rideInfo.keys()) {
    const info = rideInfo.get(rk)!;
    if (!rideByPlatform.has(info.platformId)) rideByPlatform.set(info.platformId, []);
    rideByPlatform.get(info.platformId)!.push(rk);
  }

  for (const [pid, nodes] of rideByPlatform.entries()) {
    if (nodes.length < 2) continue;
    const turnout=plfs.get(pid)?.turnout;
    if(turnout){
      for(const transfer of turnoutTransitions(turnout,options.allowManualTurnouts??false)){
        const from=rideNode(pid,transfer.incoming.lineId)+'::in',to=rideNode(pid,transfer.outgoing.lineId)+'::out';
        if(!rideInfo.has(from)||!rideInfo.has(to))continue;
        const target=rideInfo.get(to)!;
        addEdge(g,{from,to,kind:'switch',distance:0,timeSeconds:0,physicalTimeSeconds:0,transferInc:0,transferType:'turnoutOperation',hidden:!transfer.operation,turnoutOperation:transfer.operation,lineId:target.line.lineId,lineName:target.line.lineName,color:target.line.color});
      }
      continue;
    }


    for (let i = 0; i < nodes.length; i++) {
      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue;
        const from = nodes[i];
        const to = nodes[j];

        const A = rideInfo.get(from)!;
        const B = rideInfo.get(to)!;

        const aJ = A.isJunction;
        const bJ = B.isJunction;
        const isJunction = aJ || bJ || (plfs.get(pid)?.Connect === false);

        // 正常站台：可用性检查
        if (!isJunction) {
          if (!A.stopAllowed || !B.stopAllowed) continue;
          const canOut = asBool(A.ref.getout, true);
          const canIn = asBool(B.ref.getin, true);
          if (!canOut || !canIn) continue;
        }

        const keyA = bureauLineKey(A.line);
        const keyB = bureauLineKey(B.line);

        let transferType: TransferType = 'samePlatformTransfer';
        let countsAsTransfer = 1;
        let time = options.normalSamePlatformTransferCost;
        let physTime = time;
        let dist = 0;
        let hidden = false;

        // 直通运行：同台且 bureau+line 一致
        if (keyA === keyB && keyA !== '::') {
          transferType = 'throughRun';
          countsAsTransfer = 0;
          time = 0;
          physTime = 0;
        }

// 并入/离开主线（direction=4 与 0/1 切换）
const aDir = A.line.direction;
const bDir = B.line.direction;

if (aDir === 4 && isMainlineDir(bDir)) {
  transferType = 'mergeMainline';
} else if (isMainlineDir(aDir) && bDir === 4) {
  transferType = isJunction ? 'leaveMainline' : 'enterConnector';
}

        // 连接节点：默认隐藏且不计换乘
        if (isJunction) {
          countsAsTransfer = 0;
          time = 0;
          physTime = 0;
          hidden = true;

          // 但并入/离开主线必须输出（即便连接节点）
          if (transferType === 'mergeMainline' || transferType === 'leaveMainline' || transferType === 'enterConnector') {
            hidden = false;
          }
        } else {
          // 正常站台：throughRun 仍显示（用于截图式说明），但不计换乘
          // samePlatformTransfer 显示并计换乘
        }

        addEdge(g, {
          from,
          to,
          kind: 'switch',
          distance: dist,
          timeSeconds: time,
          physicalTimeSeconds: physTime,
          transferInc: countsAsTransfer,
          transferType,
          hidden,
          lineId: B.line.lineId,
          lineName: B.line.lineName,
          color: B.line.color,
          direction: B.line.direction,
          bureau: B.line.bureau,
          line: B.line.line,
        });
      }
    }
  }

  return { graph: g, rideInfo, buildingPlatforms, platformBuildings };
}

// ------------------------------
// Dijkstra（多源 -> 任一终点平台）
// ------------------------------

type DistState = {
  scalar: number;
  time: number;
  distance: number;
  transfers: number;
};

async function dijkstra(
  graph: Graph,
  startNodes: NodeKey[],
  isGoal: (n: NodeKey) => boolean,
  mode: RailSearchMode,
  transfers?: ReadonlyMap<NodeKey, Edge[]>|((node:NodeKey)=>Promise<Edge[]>),
  signal?: AbortSignal,
): Promise<{ goal: NodeKey | null; prev: Map<NodeKey, Prev>; dist: Map<NodeKey, DistState> }> {
  const prev = new Map<NodeKey, Prev>();
  const dist = new Map<NodeKey, DistState>();
  const heap = new MinHeap<NodeKey>();

  const init: DistState = { scalar: 0, time: 0, distance: 0, transfers: 0 };

  for (const s of startNodes) {
    dist.set(s, { ...init });
    prev.set(s, { prev: null, edge: null });
    heap.push(0, s);
  }

  let goal: NodeKey | null = null;
  let visitedCount=0;

  while (heap.size > 0) {
    const top = heap.pop()!;
    const u = top.v;
    const du = dist.get(u);
    if (!du) continue;

    // heap 里可能存在旧条目
    if (top.k !== du.scalar) continue;

    if (isGoal(u)) {
      goal = u;
      break;
    }

    signal?.throwIfAborted();
    if(signal&&++visitedCount%512===0)await yieldCrossNetwork();
    const base = graph.edgesFrom.get(u) ?? [];
    const extra=typeof transfers==='function'?await transfers(u):transfers?.get(u);
    for (const e of extra?[...base,...extra]:base) {
      const v = e.to;
      const dv = dist.get(v);

      const time = du.time + e.timeSeconds;
      const distance = du.distance + e.distance;
      const transfers = du.transfers + (e.transferInc ?? 0);
      const scalar = computeScalarWeight(mode, transfers, time, distance);

      if (!dv || scalar < dv.scalar - 1e-12) {
        dist.set(v, { scalar, time, distance, transfers });
        prev.set(v, { prev: u, edge: e });
        heap.push(scalar, v);
      }
    }
  }

  return { goal, prev, dist };
}

// ------------------------------
// 路径重建与分段输出（segments + overlay）
// ------------------------------

function reconstructEdges(prev: Map<NodeKey, Prev>, goal: NodeKey): Edge[] {
  const edges: Edge[] = [];
  let cur: NodeKey | null = goal;
  while (cur) {
    const p = prev.get(cur);
    if (!p || !p.prev || !p.edge) break;
    edges.push(p.edge);
    cur = p.prev;
  }
  edges.reverse();
  return edges;
}

function stationNameOfPlatform(platformId: string, stas: Map<string, Sta>, platformToStation: Map<string, string>): string {
  const sid = platformToStation.get(platformId);
  if (!sid) return '';
  return stas.get(sid)?.Name ?? stas.get(sid)?.stationName ?? "";
}

function normalizeRailChipName(rawLineName: string, baseLineName?: string): string {
  const raw = String(rawLineName ?? '').trim();
  const base = String(baseLineName ?? '').trim();

  // 1) 若有显式 baseLineName（同 Bureau+Line 的规范名），优先用于“联络线/接口”这类分段归并
  let n = base || raw;

  // 2) 对包含“线...-上/下行”的线路名：剥离“线”之后、“-”之前的分段名，只保留 “<...线>-上行”
  //    例如：溯铁4号线冷渊段-上行 -> 溯铁4号线-上行
  const idxLine = n.indexOf('线');
  const idxDash = n.indexOf('-');
  if (idxLine >= 0 && idxDash > idxLine) {
    n = `${n.slice(0, idxLine + 1)}${n.slice(idxDash)}`;
  }

  // 若 base 为空且 raw 非空，用 raw 兜底（避免空串）
  if (!n && raw) n = raw;

  return n.trim();
}

function buildRailPlanOutput(args: {
  edges: Edge[];
  rideInfo: Map<NodeKey, RideNodeInfo>;
  stas: Map<string, Sta>;
  platformToStation: Map<string, string>;
}): { segments: NavRailPlan['segments']; overlay: RouteOverlay; usedLineChips: NavRailPlan['usedLineChips'] } {
  const { edges, rideInfo, stas, platformToStation } = args;

  const segments: Array<NavRailSegmentRail | NavRailSegmentTransfer> = [];
  const overlaySegments: RouteOverlaySegment[] = [];
  const allCoords: Coordinate[] = [];
  const usedLineChips: Array<{ lineName: string; color: string }> = [];
  const chipSet = new Set<string>();

  // 归并 rail 段：连续 ride edges（同一条 lineId）合并
  let i = 0;
  while (i < edges.length) {
    const e = edges[i];

    // 过滤 hidden transfer（不输出也不绘制）
    if ((e.kind === 'walk' || e.kind === 'switch') && e.hidden) {
      i++;
      continue;
    }

    if (e.kind === 'ride') {
      // 合并连续 ride edges（同 lineId）
      const lines: NavRailSegmentRail['lines'] = [];
      const railEdges: Edge[] = [];

      // 支持联络线多段拼接：若连续 ride 的 lineId 不同但都 direction=4 且中间没有可见 transfer，
      // 则允许合并到同一 rail 段里，以便 UI 显示 xxx/xxx/xxx。这里用 lines[] 保留各自颜色。
      // 合并策略：一直吃到遇到非 ride 或遇到可见 transfer 为止；若都是 ride 则全部归并到一个 rail 段
      let j = i;
      while (j < edges.length && edges[j].kind === 'ride') {
        railEdges.push(edges[j]);
        j++;
      }

      // lines[] 生成：按 lineId 分组去重并保持顺序
      const seenLine = new Set<string>();
      for (const re of railEdges) {
        const lid = re.lineId!;
        if (seenLine.has(lid)) continue;
        seenLine.add(lid);
        lines.push({
          lineId: lid,
          lineName: re.lineName ?? lid,
          color: re.color ?? '#3b82f6',
          direction: re.direction ?? 0,
          bureau: re.bureau,
          line: re.line,
        });
      }

      // 站名：用第一个 ride edge 的 from 平台、最后一个 ride edge 的 to 平台
      const firstRide = railEdges[0];
      const lastRide = railEdges[railEdges.length - 1];

      const fromRideInfo = rideInfo.get(firstRide.from);
      const toRideInfo = rideInfo.get(lastRide.to);
      const fromStation = fromRideInfo ? stationNameOfPlatform(fromRideInfo.platformId, stas, platformToStation) : '';
      const toStation = toRideInfo ? stationNameOfPlatform(toRideInfo.platformId, stas, platformToStation) : '';

      const endpoint=(info:RideNodeInfo|undefined,station:string):RailRideEndpoint|undefined=>{
        const turnout=info?.platform.turnout;
        return turnout ? {kind:'turnout',name:turnout.name||turnout.id} : station ? {kind:'station',name:station} : undefined;
      };

      const fromEndpoint=endpoint(fromRideInfo,fromStation);
      const toEndpoint=endpoint(toRideInfo,toStation);

      // viaStations：扫描 railEdges 的端点 ride nodes，取 stopAllowed 且 Connect=true 的 STA 名称（去重）
      const via: string[] = [];
      const viaSet = new Set<string>();
      const pushStation = (rk: NodeKey) => {
        const info = rideInfo.get(rk);
        if (!info) return;
        if (info.isJunction) return;
        if (!info.stopAllowed) return;
        const n = stationNameOfPlatform(info.platformId, stas, platformToStation);
        if (!n) return;
        if (viaSet.has(n)) return;
        viaSet.add(n);
        via.push(n);
      };
      pushStation(firstRide.from);
      for (const re of railEdges) pushStation(re.to);

      // distance/time 与 overlay coords
      let dist = 0;
      let time = 0;

      let coords: Coordinate[] = [];
      for (const re of railEdges) {
        dist += re.distance;
        time += re.physicalTimeSeconds; // rail 段时间无需折扣
        if (re.overlayCoords && re.overlayCoords.length > 0) {
          coords = concatCoordsSafe(coords, re.overlayCoords);
        }
      }

      // overlay：rail 段用“主导颜色”（若多条联络线则仍按第一条显示；后续 UI 可用 lines[] 做多 chip）
      const mainColor = lines[0]?.color ?? '#3b82f6';
      const mainName =
        lines.length === 1 ? lines[0].lineName : lines.map(x => x.lineName).join('/');

      if (coords.length >= 2) {
        overlaySegments.push({
          kind: 'rail',
          coords,
          color: mainColor,
          lineName: mainName,
          lineId: lines.map(x => x.lineId).join('/'),
        });
        for (const c of coords) allCoords.push(c);
      }

      // chips：按 lines[] 去重
      for (const ln of lines) {
      const c = normalizeCssColor(ln.color, '#3b82f6');
      const displayName = normalizeRailChipName(ln.lineName, ln.line);
      const bureauKey = String((ln as any).bureau ?? '');
      const lineKey = String((ln as any).line ?? ln.lineId ?? '');
      const dirKey = String((ln as any).direction ?? '');
      const k = `${bureauKey}@@${lineKey}@@${displayName}@@${dirKey}@@${c}`;
      if (!chipSet.has(k)) {
        chipSet.add(k);
        usedLineChips.push({ lineName: displayName, color: c });
      }
    }

      segments.push({
        kind: 'rail',
        lines,
        fromStation: fromEndpoint?.name || '(未知车站)',
        toStation: toEndpoint?.name || '(未知车站)',
        fromEndpoint,
        toEndpoint,
        viaStations: via,
        distance: dist,
        timeSeconds: time,
      });

      i = j;
      continue;
    }

    // transfer 输出（walk/switch）
    if (e.kind === 'walk' || e.kind === 'switch') {
      const transferType = e.transferType ?? (e.kind === 'walk' ? 'stationTransfer' : 'samePlatformTransfer');
      const countsAsTransfer = (e.transferInc ?? 0) > 0;

      // 发生地点 stationName（尽量取 from 平台的 STA）
      let atStation = '';
      if (e.kind === 'walk') {
        // from 是平台节点 P:pid
        const pid = e.from.startsWith('P:') ? e.from.slice(2) : '';
        atStation = stationNameOfPlatform(pid, stas, platformToStation);
      } else if (e.kind === 'switch') {
        // from 是 ride 节点 R:pid@@line
        const m = /^R:(.+?)@@/.exec(e.from);
        const pid = m?.[1] ?? '';
        atStation = stationNameOfPlatform(pid, stas, platformToStation);
      }
      atStation = atStation || '(未知车站)';

      // overlay：transfer 段虚线（灰）
      if (e.overlayCoords && e.overlayCoords.length >= 2) {
        overlaySegments.push({
          kind: 'transfer',
          coords: e.overlayCoords,
          color: '#9ca3af',
          dashed: true,
          transferType,
        });
        for (const c of e.overlayCoords) allCoords.push(c);
      }

      // 文本：from/to lineName（若 switch）
      const fromLineName = e.kind === 'switch' ? (e.lineName ?? '') : undefined;
      const toLineName = e.kind === 'switch' ? (e.lineName ?? '') : undefined;

      segments.push({
        kind: 'transfer',
        transferType,
        atStation,
        fromLineName,
        toLineName,
        destinationStation:e.destinationStation,
        distance: e.distance,
        timeSeconds: e.physicalTimeSeconds,
        countsAsTransfer,
        turnoutOperation:e.turnoutOperation,
        sameStationArea:e.sameStationArea,
      });

      i++;
      continue;
    }

    // board/alight 不直接输出为段（UI 可在后续细化“进入车站”）
    i++;
  }

  return {
    segments,
    overlay: { segments: overlaySegments, allCoords },
    usedLineChips,
  };
}


// ------------------------------
// 跨断网（Inter-component）补偿：组件/门户/超图构建与查询
// - 仅在“同一车站建体所在铁路图不可达”时启用（computeRailPlanBetweenBuildings 内部判断）
// ------------------------------

type InterCompStageInfo = { stage: string; progress: number };

type InterCompSuperEdge = {
  fromComp: number;
  toComp: number;
  fromPortalBuildingId: string;
  toPortalBuildingId: string;
  distance: number;
  costSeconds: number;
};

type InterCompPrepared = {
  cacheKey: string;

  compOfNode: Map<NodeKey, number>;
  buildingToComp: Map<string, number>;

  compCentroid: Map<number, Coordinate>;
  compNearList: Map<number, number[]>;

  compPortals: Map<number, string[]>; // buildingId list（优先 STB；不足时可被 SBP 补齐）
  superAdj: Map<number, InterCompSuperEdge[]>;
};

const INTERCOMP_CACHE = new Map<string, InterCompPrepared>();
const INTERCOMP_PENDING = new Map<string, Promise<InterCompPrepared>>();

const yieldToMain = () => new Promise<void>((r) => setTimeout(r, 0));

function reportProgress(opt: NavigationRailComputeOptions | undefined, info: InterCompStageInfo) {
  try {
    opt?.onProgress?.(info);
  } catch {
    // ignore
  }
}

function averageCoord(list: Coordinate[]): Coordinate {
  if (!list.length) return { x: 0, y: 0, z: 0 };
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (const c of list) {
    sx += c.x;
    sy += c.y;
    sz += c.z;
  }
  return { x: sx / list.length, y: sy / list.length, z: sz / list.length };
}

// NOTE: 之前的 topKInsert 在此版本中不再需要；保留会触发 TS6133（unused）。

async function prepareInterComponentRouting(opt: NavigationRailComputeOptions, args: {
  cacheKey: string;
  graph: Graph;
  buildings: Map<string, Building>;
  buildingPlatforms: Map<string, string[]>;
}): Promise<InterCompPrepared> {
  const enabled = opt.interCompEnabled ?? true;
  if (!enabled) {
    // 仍返回一个空结构，便于调用侧统一处理
    const empty: InterCompPrepared = {
      cacheKey: args.cacheKey,
      compOfNode: new Map(),
      buildingToComp: new Map(),
      compCentroid: new Map(),
      compNearList: new Map(),
      compPortals: new Map(),
      superAdj: new Map(),
    };
    return empty;
  }

  const cached = INTERCOMP_CACHE.get(args.cacheKey);
  if (cached) return cached;

  const pending = INTERCOMP_PENDING.get(args.cacheKey);
  if (pending) return pending;

  const promise = (async (): Promise<InterCompPrepared> => {
    const portalCount = Math.max(1, Math.floor(opt.interCompPortalCount ?? 9));
    const maxNear = Math.max(1, Math.floor(opt.interCompMaxNearComponents ?? 7));
    const flySpeed = Math.max(1e-6, opt.interCompFlySpeed ?? 40);
    const penaltySeconds = Math.max(0, opt.interCompPenaltySeconds ?? 25);
    const ringRatio = Math.min(1, Math.max(0, opt.interCompInternalRingRatio ?? 0.2));
    const yieldEvery = Math.max(20, Math.floor(opt.interCompProgressYieldEvery ?? 200));

    reportProgress(opt, { stage: 'build-undirected', progress: 0.02 });

    // 1) 构建无向邻接（只用于连通分量，不参与路径代价）
    // 注意：这里**刻意排除 kind==='walk' 的边**，避免“站内步行/换乘步行”等非铁路边
    // 误把本应脱网的两个铁路子网连成同一组件，导致跨网补偿永远不触发。
    // 组件的定义应尽量贴近“铁路可达性”（ride/上下车/同台换乘/并入离开等）。
    const undirected = new Map<NodeKey, NodeKey[]>();
    let edgeCount = 0;
    for (const [from, es] of args.graph.edgesFrom.entries()) {
      if (!undirected.has(from)) undirected.set(from, []);
      for (const e of es) {
        if (e.kind === 'walk') continue;
        const to = e.to;
        if (!undirected.has(to)) undirected.set(to, []);
        undirected.get(from)!.push(to);
        undirected.get(to)!.push(from);
        edgeCount++;
        if (edgeCount % yieldEvery === 0) await yieldToMain();
      }
    }

    // 2) 连通分量
    reportProgress(opt, { stage: 'components', progress: 0.10 });

    const compOfNode = new Map<NodeKey, number>();
    let compId = 0;
    let visitedCount = 0;
    for (const n of undirected.keys()) {
      if (compOfNode.has(n)) continue;
      const q: NodeKey[] = [n];
      compOfNode.set(n, compId);
      while (q.length) {
        const cur = q.pop()!;
        const nbrs = undirected.get(cur) ?? [];
        for (const nb of nbrs) {
          if (!compOfNode.has(nb)) {
            compOfNode.set(nb, compId);
            q.push(nb);
          }
        }
        visitedCount++;
        if (visitedCount % yieldEvery === 0) await yieldToMain();
      }
      compId++;
    }

    // 3) building -> comp
    reportProgress(opt, { stage: 'building->component', progress: 0.18 });

    const buildingToComp = new Map<string, number>();
    let bCount = 0;
    for (const [bid, pids] of args.buildingPlatforms.entries()) {
      const pid = pids?.[0];
      if (!pid) continue;
      const node = platformNode(pid);
      const c = compOfNode.get(node);
      if (c !== undefined) buildingToComp.set(bid, c);
      bCount++;
      if (bCount % yieldEvery === 0) await yieldToMain();
    }

    // 4) 每组件站体集合（门户对象优先 STB；不足时允许 SBP 兜底补齐）
    reportProgress(opt, { stage: 'component-stations', progress: 0.28 });

    const compStationsSTB = new Map<number, string[]>();
    const compStationsAny = new Map<number, string[]>();

    for (const [bid, c] of buildingToComp.entries()) {
      const b = args.buildings.get(bid);
      if (!b) continue;
      if (!compStationsAny.has(c)) compStationsAny.set(c, []);
      compStationsAny.get(c)!.push(bid);
      if (b.kind === 'STB') {
        if (!compStationsSTB.has(c)) compStationsSTB.set(c, []);
        compStationsSTB.get(c)!.push(bid);
      }
    }

    // 5) 组件质心（按 STB；若无 STB 则按 Any）
    reportProgress(opt, { stage: 'component-centroid', progress: 0.35 });

    const compCentroid = new Map<number, Coordinate>();
    for (let c = 0; c < compId; c++) {
      const stbs = compStationsSTB.get(c) ?? [];
      const any = compStationsAny.get(c) ?? [];
      const list = (stbs.length ? stbs : any).map((bid) => args.buildings.get(bid)!.representativePoint);
      compCentroid.set(c, averageCoord(list));
      if (c % 5 === 0) await yieldToMain();
    }

    // 6) 组件临近列表（top maxNear）
    reportProgress(opt, { stage: 'component-near-list', progress: 0.45 });

    const compNearList = new Map<number, number[]>();
    for (let c = 0; c < compId; c++) {
      const cc = compCentroid.get(c)!;
      const ds: Array<{ id: number; d: number }> = [];
      for (let j = 0; j < compId; j++) {
        if (j === c) continue;
        const dj = distXZ(cc, compCentroid.get(j)!);
        ds.push({ id: j, d: dj });
      }
      ds.sort((a, b) => a.d - b.d);
      compNearList.set(c, ds.slice(0, maxNear).map((x) => x.id));
      if (c % 3 === 0) await yieldToMain();
    }

    // 7) 门户站选择（每组件 portalCount）
    reportProgress(opt, { stage: 'select-portals', progress: 0.60 });

    const compPortals = new Map<number, string[]>();
    for (let c = 0; c < compId; c++) {
      const centroidC = compCentroid.get(c)!;
      const near = compNearList.get(c) ?? [];
      const stbs = compStationsSTB.get(c) ?? [];
      const any = compStationsAny.get(c) ?? [];
      const stations = stbs.length ? stbs : any; // 门户优先 STB；不足时允许 SBP 兜底
      if (!stations.length) {
        compPortals.set(c, []);
        continue;
      }

      // --- 名额分配：保证至少 1 个内部距离门户 ---
      const m = Math.max(1, Math.min(near.length || 1, maxNear));
      const internalMin = 1;
      const nearSlots = Math.max(0, portalCount - internalMin);
      const base = Math.min(3, Math.floor(nearSlots / m));
      let rem = nearSlots - base * m;

      const quotas: number[] = [];
      for (let i = 0; i < m; i++) {
        const q = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        quotas.push(q);
      }

      // --- 先取临近组件门户 ---
      const picked: string[] = [];
      const pickedSet = new Set<string>();

      for (let i = 0; i < m; i++) {
        const nc = near[i] ?? near[0];
        const centroidN = compCentroid.get(nc)!;
        const quota = Math.min(3, Math.max(0, quotas[i] ?? 0));
        if (quota <= 0) continue;

        const sorted = stations
          .map((bid) => ({ bid, d: distXZ(args.buildings.get(bid)!.representativePoint, centroidN) }))
          .sort((a, b) => a.d - b.d);

        let got = 0;
        for (const s of sorted) {
          if (pickedSet.has(s.bid)) continue;
          picked.push(s.bid);
          pickedSet.add(s.bid);
          got++;
          if (got >= quota) break;
        }
      }

      // --- 内部距离门户：补齐剩余 ---
      let need = Math.max(0, portalCount - picked.length);
      if (need > 0) {
        // 外圈候选：离质心最远的 top ringRatio
        const candidates = stations
          .filter((bid) => !pickedSet.has(bid))
          .map((bid) => {
            const pt = args.buildings.get(bid)!.representativePoint;
            return { bid, dc: distXZ(pt, centroidC), pt };
          })
          .sort((a, b) => b.dc - a.dc);

        const takeN = Math.max(1, Math.floor(candidates.length * ringRatio));
        const ring = candidates.slice(0, Math.max(takeN, Math.min(30, candidates.length)));

        // 逐个贪心挑：score = dc + sum(dist to picked)
        while (need > 0 && ring.length) {
          let bestIdx = 0;
          let bestScore = -Infinity;
          for (let i = 0; i < ring.length; i++) {
            const r = ring[i];
            let sum = 0;
            for (const pbid of picked) {
              sum += distXZ(r.pt, args.buildings.get(pbid)!.representativePoint);
            }
            const score = r.dc + sum;
            if (score > bestScore) {
              bestScore = score;
              bestIdx = i;
            }
          }
          const chosen = ring.splice(bestIdx, 1)[0];
          picked.push(chosen.bid);
          pickedSet.add(chosen.bid);
          need--;
        }
      }

      compPortals.set(c, picked.slice(0, portalCount));
      if (c % 2 === 0) await yieldToMain();
    }

    // 8) 构建组件超图：仅连向“临近组件”，对门户做 9x9 brute-force
    reportProgress(opt, { stage: 'build-supergraph', progress: 0.78 });

    const superAdj = new Map<number, InterCompSuperEdge[]>();
    for (let c = 0; c < compId; c++) superAdj.set(c, []);
    for (let c = 0; c < compId; c++) {
      const portalsA = compPortals.get(c) ?? [];
      if (!portalsA.length) continue;
      const near = compNearList.get(c) ?? [];
      for (const nb of near) {
        const portalsB = compPortals.get(nb) ?? [];
        if (!portalsB.length) continue;

        let bestD = Infinity;
        let bestA = portalsA[0];
        let bestB = portalsB[0];
        for (const a of portalsA) {
          const pa = args.buildings.get(a)!.representativePoint;
          for (const b of portalsB) {
            const pb = args.buildings.get(b)!.representativePoint;
            const d = distXZ(pa, pb);
            if (d < bestD) {
              bestD = d;
              bestA = a;
              bestB = b;
            }
          }
        }

        const costSeconds = bestD / flySpeed + penaltySeconds;

        superAdj.get(c)!.push({
          fromComp: c,
          toComp: nb,
          fromPortalBuildingId: bestA,
          toPortalBuildingId: bestB,
          distance: bestD,
          costSeconds,
        });
        // 飞行可视为双向
        superAdj.get(nb)!.push({
          fromComp: nb,
          toComp: c,
          fromPortalBuildingId: bestB,
          toPortalBuildingId: bestA,
          distance: bestD,
          costSeconds,
        });
      }
      if (c % 2 === 0) await yieldToMain();
    }

    reportProgress(opt, { stage: 'ready', progress: 1 });

    const prepared: InterCompPrepared = {
      cacheKey: args.cacheKey,
      compOfNode,
      buildingToComp,
      compCentroid,
      compNearList,
      compPortals,
      superAdj,
    };

    INTERCOMP_CACHE.set(args.cacheKey, prepared);
    return prepared;
  })();

  INTERCOMP_PENDING.set(args.cacheKey, promise);

  try {
    const out = await promise;
    return out;
  } finally {
    INTERCOMP_PENDING.delete(args.cacheKey);
  }
}

function dijkstraComponents(prep: InterCompPrepared, startComp: number, goalComp: number) {
  // 小规模组件图：用朴素 Dijkstra 即可
  const dist = new Map<number, number>();
  const prev = new Map<number, { from: number; edge: InterCompSuperEdge }>();
  const visited = new Set<number>();

  dist.set(startComp, 0);

  while (true) {
    // find min unvisited
    let cur: number | null = null;
    let best = Infinity;
    for (const [k, v] of dist.entries()) {
      if (visited.has(k)) continue;
      if (v < best) {
        best = v;
        cur = k;
      }
    }
    if (cur === null) break;
    if (cur === goalComp) break;
    visited.add(cur);

    const es = prep.superAdj.get(cur) ?? [];
    for (const e of es) {
      const nd = best + e.costSeconds;
      const old = dist.get(e.toComp);
      if (old === undefined || nd < old) {
        dist.set(e.toComp, nd);
        prev.set(e.toComp, { from: cur, edge: e });
      }
    }
  }

  if (!dist.has(goalComp)) return null;

  const edges: InterCompSuperEdge[] = [];
  let cur = goalComp;
  while (cur !== startComp) {
    const p = prev.get(cur);
    if (!p) break;
    edges.push(p.edge);
    cur = p.from;
  }
  edges.reverse();
  return { costSeconds: dist.get(goalComp)!, edges };
}

async function computeRailPlanWithinGraph(args: {
  mode: RailSearchMode;
  graph: Graph;
  rideInfo: Map<NodeKey, RideNodeInfo>;
  stas: Map<string, Sta>;
  platformToStation: Map<string, string>;
  buildingPlatforms: Map<string, string[]>;
  startBuildingId: string;
  endBuildingId: string;
}): Promise<NavRailPlan | null> {
  const startPlatforms = args.buildingPlatforms.get(args.startBuildingId) ?? [];
  const endPlatforms = new Set(args.buildingPlatforms.get(args.endBuildingId) ?? []);

  if (!startPlatforms.length || !endPlatforms.size) return null;

  const startNodes = startPlatforms.map(platformNode);
  const isGoal = (n: NodeKey) => n.startsWith('P:') && endPlatforms.has(n.slice(2));

  const { goal, prev, dist } = await dijkstra(args.graph, startNodes, isGoal, args.mode);
  if (!goal) return null;

  const edges = reconstructEdges(prev, goal);
  const ds = dist.get(goal)!;
  const built = buildRailPlanOutput({
    edges,
    rideInfo: args.rideInfo,
    stas: args.stas,
    platformToStation: args.platformToStation,
  });

  return {
    ok: true,
    mode: args.mode,
    totalDistance: ds.distance,
    totalTimeSeconds: ds.time,
    transferCount: ds.transfers,
    segments: built.segments,
    overlay: built.overlay,
    usedLineChips: built.usedLineChips,
  };
}

// ------------------------------
// Build from an explicit immutable snapshot for route previews and diagnostics.
// The same directed graph builder is used by the normal loaded-world entrypoints.
export function compileRailSnapshot(records:Record<string,unknown>[],context:NavigationContext,allowManualTurnouts=false){
  assertNavigationInput(context,records,'rail');
  const stas=parseSta(records,context),plfs=parsePlf(records,context),rles=parseRle(records,context),buildings=parseBuildings(records,context);
  const modelV2=!!railwayModel(context.configuration),{occsByLine,platformToStation}=makeOccs(plfs,stas,rles,modelV2),p=context.settings.rail.parameters;
  return {...buildGraph(occsByLine,plfs,stas,buildings,platformToStation,{transferWalkSpeed:p.transferWalkSpeed,railSpeed:p.railRideSpeed,stationTransferCostDivisor:p.transferCostFactor,normalSamePlatformTransferCost:p.normalPlatformTransferCost,modelV2,allowManualTurnouts}),buildings,stas,plfs,rles,platformToStation};
}

// 主入口：计算两车站建筑之间铁路方案
// ------------------------------

export async function computeRailPlanBetweenBuildings(opt: NavigationRailComputeOptions): Promise<NavRailPlan> {
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.rail.enabled)throw Error(webMessage('web.NavigationRailNewIntegrated.a0067fa4ea0f'));
  const parameters=context.settings.rail.parameters;
  opt={...opt,navigationContext:context,...(context.native?{transferWalkSpeed:opt.transferWalkSpeed??parameters.transferWalkSpeed,railSpeed:opt.railSpeed??parameters.railRideSpeed,stationTransferCostDivisor:opt.stationTransferCostDivisor??parameters.transferCostFactor,normalSamePlatformTransferCost:opt.normalSamePlatformTransferCost??parameters.normalPlatformTransferCost,interCompFlySpeed:opt.interCompFlySpeed??context.settings.common.elytraSpeed}:{})};
  const mode: RailSearchMode = opt.mode ?? 'time';

  // 默认参数（可随时由 UI 调整）
  const transferWalkSpeed = opt.transferWalkSpeed ?? 1.2; // blocks/s
  const railSpeed = opt.railSpeed ?? 16; // blocks/s（按你的实际 Minecraft 设定可调）
  const stationTransferCostDivisor = opt.stationTransferCostDivisor ?? 10;
  const normalSamePlatformTransferCost = opt.normalSamePlatformTransferCost ?? 30; // seconds

  const { stas, plfs, rles, buildings } = await loadRuleParsed(opt.worldId, opt);

  const startBuilding = buildings.get(opt.startBuildingId);
  const endBuilding = buildings.get(opt.endBuildingId);

  if (!startBuilding || !endBuilding) {
    return {
      ok: false,
      reason: `未找到起点/终点车站建筑：start=${opt.startBuildingId} end=${opt.endBuildingId}`,
      mode,
      totalDistance: 0,
      totalTimeSeconds: 0,
      transferCount: 0,
      segments: [],
      overlay: { segments: [], allCoords: [] },
      usedLineChips: [],
    };
  }

  const { occsByLine, platformToStation } = makeOccs(plfs, stas, rles,!!railwayModel(context.configuration));

  const { graph, rideInfo, buildingPlatforms } = buildGraph(
    occsByLine,
    plfs,
    stas,
    buildings,
    platformToStation,
    { transferWalkSpeed, railSpeed, stationTransferCostDivisor, normalSamePlatformTransferCost,modelV2:!!railwayModel(context.configuration),allowManualTurnouts:opt.allowManualTurnouts??false }
  );

  const startPlatforms = buildingPlatforms.get(startBuilding.id) ?? [];
  const endPlatforms = new Set(buildingPlatforms.get(endBuilding.id) ?? []);

  if (startPlatforms.length === 0 || endPlatforms.size === 0) {
    return {
      ok: false,
      reason:
        webMessage('web.NavigationRailNewIntegrated.6ba20e45d0d7') +
        `建筑 platforms -> PLF.Situation；旧模型另核对 STA 关系）`,
      mode,
      totalDistance: 0,
      totalTimeSeconds: 0,
      transferCount: 0,
      segments: [],
      overlay: { segments: [], allCoords: [] },
      usedLineChips: [],
    };
  }

  // 多源起点：从 start building 的 passenger 平台节点开始
  const startNodes = startPlatforms.map(platformNode);

  // 终点：到达 end building 的任一 passenger 平台节点即可
  const isGoal = (n: NodeKey) => n.startsWith('P:') && endPlatforms.has(n.slice(2));

  const { goal, prev, dist } = await dijkstra(graph, startNodes, isGoal, mode);

  if (!goal) {
    // ------------------------------
    // 跨断网补偿：同一铁路图不可达时，尝试“组件超图 + 门户站飞行连接”
    // - 仅对 rail_new 生效；不影响其它模式
    // ------------------------------
    const interEnabled = opt.interCompEnabled ?? true;
    if (interEnabled) {
      const { cacheKey } = await resolveRuleSource(opt.worldId, opt);

      const prep = await prepareInterComponentRouting(opt, {
        cacheKey,
        graph,
        buildings,
        buildingPlatforms,
      });

      const startComp = prep.buildingToComp.get(startBuilding.id);
      const endComp = prep.buildingToComp.get(endBuilding.id);

      if (startComp !== undefined && endComp !== undefined && startComp !== endComp) {
        const compPath = dijkstraComponents(prep, startComp, endComp);

        if (compPath && compPath.edges.length) {
          const flySpeed = Math.max(1e-6, opt.interCompFlySpeed ?? 40);
          const penaltySeconds = Math.max(0, opt.interCompPenaltySeconds ?? 25);

          const stitchedSegments: Array<NavRailSegmentRail | NavRailSegmentTransfer> = [];
          const stitchedOverlay: RouteOverlaySegment[] = [];
          const stitchedAllCoords: Coordinate[] = [];
          const usedLineChips: Array<{ lineName: string; color: string }> = [];
          const usedChipKey = new Set<string>();

          let totalDistance = 0;
          let totalTimeSeconds = 0;
          let transferCount = 0;

          let currentBuildingId = startBuilding.id;

          const appendPlan = (p: NavRailPlan) => {
            for (const seg of p.segments) stitchedSegments.push(seg);
            for (const os of p.overlay.segments) stitchedOverlay.push(os);
            for (const c of p.overlay.allCoords) stitchedAllCoords.push(c);

            totalDistance += p.totalDistance;
            totalTimeSeconds += p.totalTimeSeconds;
            transferCount += p.transferCount;

            for (const chip of p.usedLineChips) {
              const k = `${chip.lineName}@@${chip.color}`;
              if (!usedChipKey.has(k)) {
                usedChipKey.add(k);
                usedLineChips.push(chip);
              }
            }
          };

          for (const e of compPath.edges) {
            // 组件内：currentBuildingId -> e.fromPortalBuildingId
            const sub = await computeRailPlanWithinGraph({
              mode,
              graph,
              rideInfo,
              stas,
              platformToStation,
              buildingPlatforms,
              startBuildingId: currentBuildingId,
              endBuildingId: e.fromPortalBuildingId,
            });

            if (!sub) {
              // 组件级可达，但站级（方向/上落客）不可达：回退到原失败提示
              break;
            }

            appendPlan(sub);

            // 跨组件：门户 -> 门户（飞行段 + 固定惩罚）
            const fromB = buildings.get(e.fromPortalBuildingId);
            const toB = buildings.get(e.toPortalBuildingId);
            if (!fromB || !toB) break;

            const p0 = fromB.representativePoint;
            const p1 = toB.representativePoint;

            const physical = e.distance / flySpeed;

            stitchedSegments.push({
              kind: 'transfer',
              transferType: 'interComponentFly',
              atStation: '(跨网飞行)',
              fromLineName: undefined,
              toLineName: undefined,
              distance: e.distance,
              timeSeconds: physical,
              countsAsTransfer: true,
            });

            stitchedOverlay.push({
              kind: 'transfer',
              coords: [p0, p1],
              color: '#9ca3af',
              dashed: true,
              transferType: 'interComponentFly',
            });
            stitchedAllCoords.push(p0, p1);

            totalDistance += e.distance;
            totalTimeSeconds += physical + penaltySeconds;
            transferCount += 1;

            currentBuildingId = e.toPortalBuildingId;
          }

          // 最后一段：currentBuildingId -> endBuilding.id
          const last = await computeRailPlanWithinGraph({
            mode,
            graph,
            rideInfo,
            stas,
            platformToStation,
            buildingPlatforms,
            startBuildingId: currentBuildingId,
            endBuildingId: endBuilding.id,
          });

          if (last) {
            appendPlan(last);

            return {
              ok: true,
              mode,
              totalDistance,
              totalTimeSeconds,
              transferCount,
              segments: stitchedSegments,
              overlay: { segments: stitchedOverlay, allCoords: stitchedAllCoords },
              usedLineChips,
            };
          }
        }
      }
    }

    return {
      ok: false,
      reason:
        webMessage('web.NavigationRailNewIntegrated.a75d7ff67865') +
        `换乘归属（优先 STA.STBuilding / 兜底 STB|SBP.Stations(stations)）、` +
        `getin/getout/Overtaking/NextOT）`,
      mode,
      totalDistance: 0,
      totalTimeSeconds: 0,
      transferCount: 0,
      segments: [],
      overlay: { segments: [], allCoords: [] },
      usedLineChips: [],
    };
  }

  const edges = reconstructEdges(prev, goal);
  const ds = dist.get(goal)!;

  const built = buildRailPlanOutput({
    edges,
    rideInfo,
    stas,
    platformToStation,
  });

  return {
    ok: true,
    mode,
    totalDistance: ds.distance,
    totalTimeSeconds: ds.time,
    transferCount: ds.transfers,
    segments: built.segments,
    overlay: built.overlay,
    usedLineChips: built.usedLineChips,
  };
}

/**
 * 供 NavigationPanel 使用的辅助：把起终 buildingId 校验并给出展示名称/代表点
 */
export function getBuildingDisplayInfo(worldBuildings: Map<string, Building>, id: string): { name: string; point: Coordinate } | null {
  const b = worldBuildings.get(id);
  if (!b) return null;
  return { name: b.name, point: b.representativePoint };
}



export async function rebuildRailNewNavigationCacheForWorld(worldId: string): Promise<void> {
  await loadRuleParsed(worldId, {});
}

// ------------------------------
// 新增：从“任意起终点坐标”直接计算（集成 Start + Rail）
// ------------------------------

export type NavigationRailNewIntegratedComputeOptions = Omit<
  NavigationRailComputeOptions,
  'startBuildingId' | 'endBuildingId'
> & {
  /** 起点坐标（来自旧面板选点/玩家/地标等最终落点） */
  startCoord: Coordinate;
  /** 终点坐标 */
  endCoord: Coordinate;

  /**
   * 可选：若你已知起终点就是某个 STB/SBP，可直接给 ID，避免最近搜索
   * - startBuildingId / endBuildingId 的优先级高于最近搜索
   */
  useElytra?: boolean;
  signal?: AbortSignal;
  startBuildingId?: string;
  endBuildingId?: string;
};

export type NavRailNewIntegratedPlan = NavRailPlan & {
  /** 解析到的起终车站建筑（STB/SBP） */
  startResolvedBuilding?: { id: string; name: string; point: Coordinate; distanceToInput: number };
  endResolvedBuilding?: { id: string; name: string; point: Coordinate; distanceToInput: number };

  /** 便于 UI 追加“鞘翅/步行”段（若点就在站体内 distance=0） */
  access?: {
    startToBuildingDistance: number;
    endToBuildingDistance: number;
  };
};


/**
 * 集成版入口：不再依赖 Navigation_Start.ts。
 * - 先用 STB/SBP（几何）做最近车站建筑解析（STB centroid / SBP coordinate）
 * - 起终点若不在站体内，则先走到最近站体代表点（STB centroid / SBP coordinate）
 * - 车站归属优先使用 STA.STBuilding（向上索引），再用 STB|SBP.Stations(stations) 兜底补全
 * - 之后在 PLF+RLE 有向图上运行最短路（与 Navigation_Rail.ts 保持一致）
 */
export async function computeRailPlanFromCoords(opt: NavigationRailNewIntegratedComputeOptions): Promise<NavRailNewIntegratedPlan> {
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.rail.enabled)throw Error(webMessage('web.NavigationRailNewIntegrated.a0067fa4ea0f'));
  const parameters=context.settings.rail.parameters;
  opt={...opt,navigationContext:context,...(context.native?{transferWalkSpeed:opt.transferWalkSpeed??parameters.transferWalkSpeed,railSpeed:opt.railSpeed??parameters.railRideSpeed,stationTransferCostDivisor:opt.stationTransferCostDivisor??parameters.transferCostFactor,normalSamePlatformTransferCost:opt.normalSamePlatformTransferCost??parameters.normalPlatformTransferCost,interCompFlySpeed:opt.interCompFlySpeed??context.settings.common.elytraSpeed}:{})};
  const mode: RailSearchMode = opt.mode ?? 'time';

  // 默认参数（可随时由 UI 调整）
  const transferWalkSpeed = opt.transferWalkSpeed ?? 1.2; // blocks/s
  const railSpeed = opt.railSpeed ?? 16; // blocks/s
  const stationTransferCostDivisor = opt.stationTransferCostDivisor ?? 10;
  const normalSamePlatformTransferCost = opt.normalSamePlatformTransferCost ?? 30; // seconds

  const { stas, plfs, rles, buildings } = await loadRuleParsed(opt.worldId, opt);

  const startBuilding =
    (opt.startBuildingId ? buildings.get(opt.startBuildingId) : null) ?? nearestBuildingForCoord(buildings, opt.startCoord);
  const endBuilding =
    (opt.endBuildingId ? buildings.get(opt.endBuildingId) : null) ?? nearestBuildingForCoord(buildings, opt.endCoord);

  if (!startBuilding || !endBuilding) {
    return {
      ok: false,
      reason: buildings.size === 0
        ? '当前世界缺少可用于铁路导航的车站建筑（STB/SBP）。'
        : '未找到可用车站建筑（STB/SBP）用于起点或终点。',
      mode,
      totalDistance: 0,
      totalTimeSeconds: 0,
      transferCount: 0,
      segments: [],
      overlay: { segments: [], allCoords: [] },
      usedLineChips: [],
    };
  }

  // 计算输入点到站体代表点距离：若点在 STB 多边形内则距离=0
  const startD = startBuilding.polygon?.length ? distPointToPolygonXZ(opt.startCoord, startBuilding.polygon) : distXZ(opt.startCoord, startBuilding.representativePoint);
  const endD = endBuilding.polygon?.length ? distPointToPolygonXZ(opt.endCoord, endBuilding.polygon) : distXZ(opt.endCoord, endBuilding.representativePoint);

  // ---- 以下核心逻辑与 computeRailPlanBetweenBuildings 保持一致 ----

  const { occsByLine, platformToStation } = makeOccs(plfs, stas, rles,!!railwayModel(context.configuration));

  const { graph, rideInfo, buildingPlatforms } = buildGraph(
    occsByLine,
    plfs,
    stas,
    buildings,
    platformToStation,
    { transferWalkSpeed, railSpeed, stationTransferCostDivisor, normalSamePlatformTransferCost,modelV2:!!railwayModel(context.configuration),allowManualTurnouts:opt.allowManualTurnouts??false }
  );

  const startPlatforms = buildingPlatforms.get(startBuilding.id) ?? [];
  const endPlatforms = new Set(buildingPlatforms.get(endBuilding.id) ?? []);

  if (startPlatforms.length === 0 || endPlatforms.size === 0) {
    return {
      ok: false,
      reason:
        '起点或终点车站建筑下未找到可用站台（请检查：建筑 platforms -> PLF.Situation；旧模型另核对 STA 关系）。',
      mode,
      totalDistance: 0,
      totalTimeSeconds: 0,
      transferCount: 0,
      segments: [],
      overlay: { segments: [], allCoords: [] },
      usedLineChips: [],
      startResolvedBuilding: { id: startBuilding.id, name: startBuilding.name, point: startBuilding.representativePoint, distanceToInput: startD },
      endResolvedBuilding: { id: endBuilding.id, name: endBuilding.name, point: endBuilding.representativePoint, distanceToInput: endD },
      access: { startToBuildingDistance: startD, endToBuildingDistance: endD },
    };
  }

  // 多源起点：从 start building 的 passenger 平台节点开始
  const startNodes = startPlatforms.map(platformNode);

  // 终点：到达 end building 的任一 passenger 平台节点即可
  const isGoal = (n: NodeKey) => n.startsWith('P:') && endPlatforms.has(n.slice(2));

  let route = await dijkstra(graph,startNodes,isGoal,mode,undefined,opt.signal);
  if(!route.goal&&opt.interCompEnabled!==false){
    const canAlight=new Set<NodeKey>();
    for(const edges of graph.edgesFrom.values())for(const edge of edges)if(edge.kind==='alight')canAlight.add(edge.to);
    const ports=new Map<NodeKey,TransferPoint>();
    for(const [id,platforms] of buildingPlatforms){
      const building=buildings.get(id);
      if(!building)continue;
      for(const pid of platforms){
        const node=platformNode(pid);
        const point=building.representativePoint;
        ports.set(node,{id:node,point,enter:!!graph.edgesFrom.get(node)?.some(edge=>edge.kind==='board'),exit:canAlight.has(node)});
      }
    }
    for(const alternatives of [4,8]){
    if(route.goal)break;
    const extras=new Map<NodeKey,Edge[]>();
    const candidates=await discoverTransfers(graph.edgesFrom,[...ports.values()],!!opt.useElytra,edge=>edge.kind!=='walk',alternatives,'rail',opt.signal);
    const canUseRoad=[...candidates].some(([id,to])=>to.some(point=>planarDistance(ports.get(id)!.point,point.point)<=1200));
    const foot=canUseRoad?createRoadFootTransfers(await loadRoadNetwork(opt.worldId,{navigationContext:context}),context.settings.common.walkSpeed,opt.signal):undefined;
    let extraProcessed=0;
    const pairLegs=new Map<string,ReturnType<typeof estimateTransfer>>();
    const queryTransfers=async(id:NodeKey)=>{
      if(extras.has(id))return extras.get(id)!;
      const targets=candidates.get(id),from=ports.get(id);
      if(!targets||!from)return [];
      const edges:Edge[]=[];
      for(const to of targets){
        opt.signal?.throwIfAborted();if(++extraProcessed%32===0)await yieldCrossNetwork();
        const key=JSON.stringify([from.point,to.point]);
        let legs=pairLegs.get(key);
        if(!legs){
          const estimates=estimateTransfer(from,to,context.settings.common.walkSpeed,opt.useElytra?context.settings.common.elytraSpeed:undefined);
          const footPath=estimates.some(leg=>leg.mode==='estimatedWalk')?foot?.(from.point,to.point):undefined;
          legs=footPath?[footPath,...estimates.filter(leg=>leg.mode!=='estimatedWalk')]:estimates;pairLegs.set(key,legs);
        }
        for(const leg of legs){
          const transferType=leg.mode==='roadWalk'?'interComponentRoadWalk':leg.mode==='estimatedWalk'?'interComponentEstimatedWalk':'interComponentEstimatedFly';
          edges.push({from:id,to:to.id,kind:'walk',transferType,distance:leg.distance,timeSeconds:leg.seconds,
            physicalTimeSeconds:leg.seconds,transferInc:1,overlayCoords:leg.coordinates,destinationStation:stationNameOfPlatform(to.id.slice(2),stas,platformToStation)});
        }
      }
      extras.set(id,edges);return edges;
    };
    if(candidates.size)route=await dijkstra(graph,startNodes,isGoal,mode,queryTransfers,opt.signal);
    }
  }
  const {goal,prev,dist}=route;

  if (!goal) {
    return {
      ok: false,
      reason:
        '未找到可行路线（请检查：PLF.Situation/Available、线路单向、换乘归属链路（STA.STBuilding 优先 / STB|SBP.Stations(stations) 兜底）、getin/getout/Overtaking/NextOT）。',
      mode,
      totalDistance: 0,
      totalTimeSeconds: 0,
      transferCount: 0,
      segments: [],
      overlay: { segments: [], allCoords: [] },
      usedLineChips: [],
      startResolvedBuilding: { id: startBuilding.id, name: startBuilding.name, point: startBuilding.representativePoint, distanceToInput: startD },
      endResolvedBuilding: { id: endBuilding.id, name: endBuilding.name, point: endBuilding.representativePoint, distanceToInput: endD },
      access: { startToBuildingDistance: startD, endToBuildingDistance: endD },
    };
  }

  const edges = reconstructEdges(prev, goal);
  const ds = dist.get(goal)!;

  const built = buildRailPlanOutput({
    edges,
    rideInfo,
    stas,
    platformToStation,
  });

  return {
    ok: true,
    mode,
    totalDistance: ds.distance,
    totalTimeSeconds: ds.time,
    transferCount: ds.transfers,
    segments: built.segments,
    overlay: built.overlay,
    usedLineChips: built.usedLineChips,
    startResolvedBuilding: { id: startBuilding.id, name: startBuilding.name, point: startBuilding.representativePoint, distanceToInput: startD },
    endResolvedBuilding: { id: endBuilding.id, name: endBuilding.name, point: endBuilding.representativePoint, distanceToInput: endD },
    access: { startToBuildingDistance: startD, endToBuildingDistance: endD },
  };
}
