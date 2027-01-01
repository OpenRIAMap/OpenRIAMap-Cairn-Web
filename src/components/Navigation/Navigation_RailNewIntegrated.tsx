import {preparedRows} from '../../hosts/ria/browseIndex';
import {webMessage} from '../../i18n/web';
import { assertNavigationInput, captureNavigationContext, type NavigationContext } from '../../core/project/navigationRuntime';
import { RULE_DATA_SOURCES, type WorldRuleDataSource } from '@/components/Rules/data/ruleDataSources';
import { loadEffectiveRuleItemsForWorld } from '@/components/Rules/data/effectiveRuleItems';

import {roadNetworkFromRecords} from '../../core/project/roadNetwork';
import {navigationSignal} from '../../hosts/ria/navigation';
import {
  readRail, railGraph, buildStationBuildingIndex, solveRail, solveBuildings,
  type RuleParsedBundle, type RailOptions, type RailQuery, type RailNewStaBuildingSearchItem,
  type NavRailPlan, type NavRailNewIntegratedPlan,
} from '#cairn/navigation';
export {
  buildStationBuildingIndex, readRail, railGraph, solveBuildings, solveRail, type TransferType,
  type RailNewStaBuildingSearchItem, type RailRideEndpoint, type NavRailPlan, type RailOptions,
  type RuleParsedBundle, type RailQuery, type NavRailNewIntegratedPlan,
} from '#cairn/navigation';
type RawItem=Record<string,unknown>;
type Sources={
  navigationContext?:NavigationContext;
  dataSourceOverride?: Partial<WorldRuleDataSource>;
  filesOverride?: string[];
  fetcher?: (url:string)=>Promise<any[]>;
  signal?:AbortSignal;
};
export type NavigationRailComputeOptions=Omit<RailOptions,'signal'> & Sources;
export type NavigationRailNewIntegratedComputeOptions=Omit<RailQuery,'signal'> & Sources;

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

type Snapshot=RuleParsedBundle & {key:string};
const RULE_PARSED_CACHE = new Map<string, Snapshot>();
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

async function loadRuleParsed(worldId: string, opt: RuleLoadOptions): Promise<Snapshot> {
  opt={...opt,navigationContext:opt.navigationContext??captureNavigationContext()};
  const { cacheKey,items } = await resolveRuleSource(worldId, opt);
  const context=opt.navigationContext!;
  const allowCache = !opt.fetcher;
  if (allowCache) {
    const cached = RULE_PARSED_CACHE.get(cacheKey);
    if (cached) return cached;
  }

  assertNavigationInput(context,items,'rail');
  const prepared=preparedRows(items)?.network.rail.normal;
  const parsed:Snapshot=prepared?{items,key:cacheKey,buildings:prepared.buildings,stas:prepared.stas,plfs:prepared.plfs,rles:prepared.rles}:
    {...readRail(items,context,webMessage),key:cacheKey};

  if (allowCache) {
    if(RULE_PARSED_CACHE.size>=8)RULE_PARSED_CACHE.delete(RULE_PARSED_CACHE.keys().next().value!);
    RULE_PARSED_CACHE.set(cacheKey,parsed);
  }
  return parsed;
}

export async function rebuildRailNewNavigationCacheForWorld(worldId: string): Promise<void> {
  await loadRuleParsed(worldId, {});
}

export function compileRailSnapshot(records:Record<string,unknown>[],context:NavigationContext,allowManualTurnouts=false){
  assertNavigationInput(context,records,'rail');
  return railGraph(readRail(records,context,webMessage),context,allowManualTurnouts);
}

export async function computeRailPlanBetweenBuildings(opt:NavigationRailComputeOptions):Promise<NavRailPlan>{
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.rail.enabled)throw Error(webMessage('web.NavigationRailNewIntegrated.a0067fa4ea0f'));
  const parsed=await loadRuleParsed(opt.worldId,{...opt,navigationContext:context});
  return solveBuildings({...opt,signal:navigationSignal(opt.signal)},parsed,context,webMessage,preparedRows(parsed.items)?.network.rail[opt.allowManualTurnouts?'manual':'normal']);
}

export async function computeRailPlanFromCoords(opt:NavigationRailNewIntegratedComputeOptions):Promise<NavRailNewIntegratedPlan>{
  const context=opt.navigationContext??captureNavigationContext();
  if(!context.settings.rail.enabled)throw Error(webMessage('web.NavigationRailNewIntegrated.a0067fa4ea0f'));
  opt.signal?.throwIfAborted();
  const parsed=await loadRuleParsed(opt.worldId,{...opt,navigationContext:context});
  return solveRail({...opt,signal:navigationSignal(opt.signal)},parsed,context,
    async()=>roadNetworkFromRecords(opt.worldId,parsed.items,context,parsed.key),preparedRows(parsed.items)?.network.rail[opt.allowManualTurnouts?'manual':'normal']);
}
