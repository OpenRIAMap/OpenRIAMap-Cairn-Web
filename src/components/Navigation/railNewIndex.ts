import {railwayModel} from '../../core/project/railwayModel';
import {rawFieldValue} from '../../configStudio/featureRelations';
import { assertNavigationInput, captureNavigationContext, sharedRailMatches, isRailStationPoint, type NavigationContext } from '../../core/project/navigationRuntime';
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * railNewIndex.ts
 *
 * 目标：为信息卡与跨目录模块提供可复用的“铁路新结构索引”。
 *
 *
 * 覆盖对象：STA / STB / PLF / RLE（同时兼容 SBP 作为 building 参与 station 关系）。
 */

import { RULE_DATA_SOURCES, normalizeRuleSourceWorldId, type WorldRuleDataSource } from '../Rules/data/ruleDataSources';
import { loadEffectiveRuleItemsForWorld } from '../Rules/data/effectiveRuleItems';

// ===== Lines[] 布尔字段过滤开关（true: 字段为 false 则视为“不包含”；false: 忽略该字段） =====
// 说明：此开关用于信息卡/导航等“包含线路”聚合逻辑的过滤策略。
// 未来若需要让其它布尔字段介入“是否显示/是否参与去重”，只需在此处新增键并设为 true。
export const LINE_BOOL_FILTER_SWITCHES: Record<string, boolean> = {
  Avaliable: true,
};

export function passLineBooleanFilters(flags?: Record<string, boolean>): boolean {
  if (!flags) return true;
  for (const [k, enabled] of Object.entries(LINE_BOOL_FILTER_SWITCHES)) {
    if (!enabled) continue;
    if (typeof (flags as any)[k] === 'boolean' && (flags as any)[k] === false) return false;
  }
  return true;
}


// ------------------------------
// Public types
// ------------------------------

export type RailLineRef = {
  id: string;
  bureau?: string;
  line?: string;
  /** lines[] 内布尔字段（如 Avaliable），用于显示/聚合过滤 */
  flags?: Record<string, boolean>;
};

export type RailRle = {
  id: string;
  bureau?: string;
  line?: string;
  color: string; // 规范化后的 CSS color
  direction: number;
  name: string;
};

export type RailPlf = {
  id: string;
  lines: RailLineRef[];
  connect: boolean;
  stationAreaId?:string;
};

export type RailSta = {
  id: string;
  name: string;
  platformIds: string[];
  /** 兼容字段：STA.STBuilding（可能为 STB 或 SBP 的 id） */
  buildingIds: string[];
};

export type RailBuilding = {
  id: string;
  kind: 'STB' | 'SBP';
  name: string;
  height?: string;
  stationIds: string[];
  platformIds?:string[];
};

export type RailNewIndex = {
  worldId: string;
  stas: Map<string, RailSta>;
  plfs: Map<string, RailPlf>;
  rles: Map<string, RailRle>;
  buildings: Map<string, RailBuilding>;
  /** STA.ID -> STB/SBP ids */
  stationToBuildings: Map<string, Set<string>>;
  /** STB/SBP id -> STA.ID */
  buildingToStations: Map<string, Set<string>>;
};

// ------------------------------
// Internal helpers
// ------------------------------

const RULE_ITEMS_CACHE = new Map<string, any[]>();
const RULE_ITEMS_PENDING = new Map<string, Promise<any[]>>();
const RAIL_INDEX_CACHE = new Map<string, RailNewIndex>();

function str(v: any): string {
  return String(v ?? '').trim();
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

function extractBooleanFlags(obj: any): Record<string, boolean> | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const flags: Record<string, boolean> = {};
  for (const k of Object.keys(obj)) {
    if (typeof (obj as any)[k] === 'boolean') flags[k] = (obj as any)[k];
  }
  return Object.keys(flags).length ? flags : undefined;
}


function pickFirst(obj: any, keys: string[]): any {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return v;
  }
  return undefined;
}

function pickId(obj: any): string {
  return str(
    pickFirst(obj, [
      'ID',
      'Id',
      'id',
      // STA
      'ID',
      'stationId',
      'StationID',
      'StationId',
      // PLF
      'ID',
      'platformId',
      // RLE
      'ID',
      'lineID',
      'lineId',
      // STB/SBP
      'staBuildingID',
      'staBuildingId',
      'staBuildingID',
      'staBuildingPointId',
      'buildingID',
      'buildingId',
    ])
  );
}

function splitIds(v: any): string[] {
  if (v === null || v === undefined) return [];
  if (Array.isArray(v)) {
    return v
      .map((x) => {
        if (typeof x === 'string' || typeof x === 'number') return str(x);
        const id = pickId(x);
        return id || str(x);
      })
      .map((s) => str(s))
      .filter(Boolean);
  }
  const s = str(v);
  if (!s) return [];
  return s
    .split(/[,;，；\s]+/g)
    .map((x) => str(x))
    .filter(Boolean);
}

function normalizeWorldId(worldId: string): string {
  return normalizeRuleSourceWorldId(worldId);
}

function makeRuleCacheKey(wid: string, merged: WorldRuleDataSource, signature: string): string {
  const files = Array.isArray(merged.files) ? merged.files : [];
  return `${wid}::${merged.baseUrl ?? ''}::${files.join('|')}::sig=${signature}`;
}

async function loadRuleItems(worldId: string): Promise<{ items: any[]; cacheKey: string }> {
  const wid = normalizeWorldId(worldId);
  const base = RULE_DATA_SOURCES[wid];
  const merged: WorldRuleDataSource = {
    baseUrl: base?.baseUrl ?? '/data/JSON',
    files: base?.files ?? [],
    sourceMode: base?.sourceMode ?? 'pub',
    pictureSourceMode: base?.pictureSourceMode ?? base?.sourceMode ?? 'pub',
  };

  const effective = await loadEffectiveRuleItemsForWorld(wid);
  const cacheKey = makeRuleCacheKey(wid, merged, effective.signature);
  const cached = RULE_ITEMS_CACHE.get(cacheKey);
  if (cached) return { items: cached, cacheKey };

  const pending = RULE_ITEMS_PENDING.get(cacheKey);
  if (pending) return { items: await pending, cacheKey };

  const p = (async () => {
    const items = effective.items;
    RULE_ITEMS_CACHE.set(cacheKey, items);
    return items;
  })();

  RULE_ITEMS_PENDING.set(cacheKey, p);
  try {
    return { items: await p, cacheKey };
  } finally {
    RULE_ITEMS_PENDING.delete(cacheKey);
  }
}

function normalizeCssColor(input: any, fallback = '#999999'): string {
  const s = str(input);
  if (!s) return fallback;
  if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return s;
  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return `#${s}`;
  if (/^0x[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return `#${s.slice(2)}`;
  if (/^(rgb|rgba|hsl|hsla)\(/i.test(s)) return s;
  return fallback;
}

// ------------------------------
// Parsers
// ------------------------------

function parseSta(all: any[], context: NavigationContext): Map<string, RailSta> {
  const out = new Map<string, RailSta>();
  for (const it of all) {
    if (!sharedRailMatches('stationAreas',it,context)) continue;
    const model=railwayModel(context.configuration);
    const id = str(model?rawFieldValue(it,model.fields.stationAreas.id):it.ID);
    if (!id) continue;
    if(model){out.set(id,{id,name:str(rawFieldValue(it,model.fields.stationAreas.name)??id),platformIds:[],buildingIds:[]});continue;}
    const name = str(it.Name ?? id) || id;

    const platformsArr = it.platforms ?? it.Platforms ?? it.PLFS ?? it.PLFs ?? [];
    const platformIds: string[] = [];
    if (Array.isArray(platformsArr)) {
      for (const p of platformsArr) {
        const pid = str(p?.ID ?? p);
        if (pid) platformIds.push(pid);
      }
    }

    const buildingIds = splitIds(
      it.STBuilding ?? it.StBuilding ?? it.stBuilding ?? it.stationBuilding ?? it.stationBuildingId ?? ''
    );

    out.set(id, { id, name: name || id, platformIds, buildingIds });
  }
  return out;
}

function parsePlf(all: any[], context: NavigationContext): Map<string, RailPlf> {
  const out = new Map<string, RailPlf>();
  for (const it of all) {
    if (!sharedRailMatches('platforms',it,context)) continue;
    const model=railwayModel(context.configuration);
    if(model){
      const f=model.fields.platforms,id=str(rawFieldValue(it,f.id));if(!id)continue;
      const rows=rawFieldValue(it,f.lines);
      out.set(id,{id,connect:true,stationAreaId:str(rawFieldValue(it,f.stationAreaId)),lines:(Array.isArray(rows)?rows:[]).map(row=>({id:str(rawFieldValue(row,f.lineId)),flags:extractBooleanFlags(row)})).filter(row=>row.id)});continue;
    }
    const id = str(it.ID);
    if (!id) continue;
    const Connect = asBool(it.Connect, true);

    const linesRaw = it.lines ?? it.Lines ?? [];
    const lines: RailLineRef[] = [];
    if (Array.isArray(linesRaw)) {
      for (const lr of linesRaw) {
        const lid = str(lr?.ID ?? lr);
        if (!lid) continue;
        lines.push({
          id: lid,
          bureau: lr?.bureau ? str(lr.bureau) : undefined,
          line: lr?.line ? str(lr.line) : undefined,
          flags: extractBooleanFlags(lr),
        });
      }
    }

    out.set(id, { id, lines, connect: Connect });
  }
  return out;
}

function parseRle(all: any[], context: NavigationContext): Map<string, RailRle> {
  const out = new Map<string, RailRle>();
  for (const it of all) {
    if (!sharedRailMatches('lines',it,context)) continue;

    const model=railwayModel(context.configuration);
    if(model){const f=model.fields.lines,id=str(rawFieldValue(it,f.id));if(id)out.set(id,{id,name:str(rawFieldValue(it,f.name)??id),color:normalizeCssColor(rawFieldValue(it,f.color)),direction:Number(it.direction??0)});continue;}
    // RLE 主键统一为 ID
    const idPrimary = str(it.ID ?? '');
    const idAlt = str(it.ID ?? it.Id ?? it.id ?? '');
    const id = idPrimary || idAlt;
    if (!id) continue;

    const nameRaw =
      it.Name ??
      it.lineName ??
      it.line_name ??
      it.Name ??
      it.name ??
      it.title ??
      it.Title ??
      it.tags?.Name ??
      it.tags?.lineName ??
      it.tags?.Name ??
      it.tags?.name ??
      it.extensions?.Name ??
      it.extensions?.lineName ??
      it.extensions?.Name ??
      it.extensions?.name ??
      it.line ??
      it.Line ??
      '';
    const name = str(nameRaw || id) || id;
    const bureau = it.bureau ? str(it.bureau) : undefined;
    const line = it.line ? str(it.line) : undefined;
    const direction = Number.isFinite(Number(it.direction)) ? Number(it.direction) : 0;
    const colorRaw =
      it.color ??
      it.Color ??
      it.colour ??
      it.Colour ??
      it.lineColor ??
      it.LineColor ??
      it.colorHex ??
      it.ColorHex ??
      it.hex ??
      it.Hex ??
      it.colorNo ??
      it.ColorNo ??
      it.tags?.color ??
      it.tags?.Color ??
      it.extensions?.color ??
      it.extensions?.Color ??
      '';
    const color = normalizeCssColor(colorRaw, '#999999');

    const obj: RailRle = { id, name, bureau, line, direction, color };

    // 同一个对象同时用多个 key 建索引，确保 PLF.lines[] 中引用哪种 ID 都能命中
    out.set(id, obj);
    if (idAlt && idAlt !== id) out.set(idAlt, obj);
    if (idPrimary && idPrimary !== id) out.set(idPrimary, obj);
  }
  return out;
}

function parseBuildings(all: any[], context: NavigationContext): Map<string, RailBuilding> {
  const out = new Map<string, RailBuilding>();

  const parseStationsGroup = (it: any): string[] => {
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
    if (!sharedRailMatches('stations',it,context)) continue;
    const cls = isRailStationPoint(it) ? 'SBP' : 'STB';
    const model=railwayModel(context.configuration);
    if(model){
      const f=model.fields.stations,id=str(rawFieldValue(it,f.id));if(!id)continue;
      const rows=rawFieldValue(it,f.platforms);
      out.set(id,{id,kind:cls,name:str(rawFieldValue(it,f.name)??id),height:str(it.height)||undefined,stationIds:[],platformIds:(Array.isArray(rows)?rows:[]).map(row=>str(rawFieldValue(row,f.platformId))).filter(Boolean)});continue;
    }

    const id =
      cls === 'SBP'
        ? str(
            it.staBuildingID ??
              it.staBuildingPointId ??
              it.ID ??
              it.stationId ??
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
            it.Name ??
              it.Name ??
              it.Name ??
              it.buildingName ??
              it.BuildingName ??
              it.name ??
              it.Name ??
              id
          )
        : str(
            it.Name ??
              it.buildingName ??
              it.BuildingName ??
              it.name ??
              it.Name ??
              id
          );

    const height = cls === 'STB' ? str(it.height ?? it.Height ?? '').trim() : '';
    const stationIds = parseStationsGroup(it);

    out.set(id, {
      id,
      kind: cls as 'STB' | 'SBP',
      name: name || id,
      height: height || undefined,
      stationIds,
    });
  }

  return out;
}

function addMapSet<K, V>(m: Map<K, Set<V>>, k: K, v: V) {
  let s = m.get(k);
  if (!s) {
    s = new Set<V>();
    m.set(k, s);
  }
  s.add(v);
}

function buildStationBuildingIndex(stas: Map<string, RailSta>, buildings: Map<string, RailBuilding>) {
  const stationToBuildings = new Map<string, Set<string>>();
  const buildingToStations = new Map<string, Set<string>>();

  // STA.STBuilding -> building
  for (const sta of stas.values()) {
    for (const b of sta.buildingIds) {
      if (!b) continue;
      addMapSet(stationToBuildings, sta.id, b);
      addMapSet(buildingToStations, b, sta.id);
    }
  }

  // STB/SBP.Stations group -> station
  for (const b of buildings.values()) {
    for (const sid of b.stationIds) {
      if (!sid) continue;
      addMapSet(buildingToStations, b.id, sid);
      addMapSet(stationToBuildings, sid, b.id);
    }
  }

  return { stationToBuildings, buildingToStations };
}

// ------------------------------
// Public API
// ------------------------------

export async function loadRailNewIndex(worldId: string): Promise<RailNewIndex> {
  const wid = normalizeWorldId(worldId);
  const context=captureNavigationContext();
  const loaded = await loadRuleItems(wid),items=loaded.items,cacheKey=loaded.cacheKey+'::roles='+context.sharedSignature;
  assertNavigationInput(context,items,'shared');
  const cached = RAIL_INDEX_CACHE.get(cacheKey);
  if (cached) return cached;

  const stas = parseSta(items,context);
  const plfs = parsePlf(items,context);
  const rles = parseRle(items,context);
  const buildings = parseBuildings(items,context);
  const model=railwayModel(context.configuration);
  const { stationToBuildings, buildingToStations } = model?{stationToBuildings:new Map<string,Set<string>>(),buildingToStations:new Map<string,Set<string>>()} :buildStationBuildingIndex(stas, buildings);
  if(model){
    for(const p of plfs.values())if(p.stationAreaId){const sta=stas.get(p.stationAreaId);if(sta)sta.platformIds.push(p.id);}
    for(const b of buildings.values())for(const pid of b.platformIds??[]){const p=plfs.get(pid),sta=p?.stationAreaId?stas.get(p.stationAreaId):undefined;if(sta){addMapSet(stationToBuildings,sta.id,b.id);addMapSet(buildingToStations,b.id,sta.id);if(!b.stationIds.includes(sta.id))b.stationIds.push(sta.id);}}
  }

  const idx: RailNewIndex = {
    worldId: wid,
    stas,
    plfs,
    rles,
    buildings,
    stationToBuildings,
    buildingToStations,
  };

  RAIL_INDEX_CACHE.set(cacheKey, idx);
  return idx;
}

export async function rebuildRailNewIndexCacheForWorld(worldId: string): Promise<void> {
  await loadRailNewIndex(worldId);
}
