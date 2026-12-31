import {recordMetric} from '../feedback/performance';

import {isOfflineMode,assertOnlineOperation} from '../offline/mode';
import {getFormalConfiguration} from '@/configRuntime/formalConfiguration';
import {getRuntimeConfiguration,subscribeRuntimeConfiguration,runtimeDatasetView} from '@/configRuntime/runtimeDataView';
import { getApplicationSettings, subscribeApplication } from '@/core/project/applicationRuntime';
import { create } from 'zustand';
import {invalidateBrowse} from '../hosts/ria/browseIndex';
import {activeEdit,chosenMode,commitMode,eligible,preference,type Mode} from '@/components/Rules/data/browseReader';
import { normalizeRuleSourceWorldId, registerCurrentRuleDataset } from '@/components/Rules/data/ruleDataSources';
import {
  createDataSourceSelectionFailure,
  type DataSourceSelectionContext,
  type DataSourceSelectionFailure,
} from '@/core/dataSourceSelection';
import { useLoadingStore } from '@/store/loadingStore';
import { abortActiveRuleDatasetRequests, loadWorldRuleDataset, applicationWorldDataset, datasetMatchesSource } from '@/components/Rules/data/worldRuleDatasetLoader';
import { FormalReleaseReaderError } from '@/components/Rules/data/formalReleaseReader';
import {
  getRuleDataSourceSelectionController,
  getRuleDataSourceSnapshot,
  type RuleDataSourceSnapshot,
} from '@/components/Rules/data/formalDataSourceRuntime';
import { classifyWorldStorageError, readStoredWorldRecovery } from '@/components/Rules/data/worldRuleCache';
import { loadMapSettings } from '@/lib/cookies';
import type { RuleWorldDataset } from '@/components/Rules/data/sourceTypes';
import type { LoadingProgress } from '@/lib/fetchWithMirror';

interface RuleDataState {
  datasets: Record<string, RuleWorldDataset>;
  loadingWorld: string | null;
  pending: Record<string, Promise<RuleWorldDataset> | undefined>;
  pendingGeneration: Record<string, number | undefined>;
  dataSource: RuleDataSourceSnapshot;
  dataSourceApplying: boolean;
  dataSourceFailure: DataSourceSelectionFailure | null;
  ensureWorldLoaded: (worldId: string) => Promise<RuleWorldDataset>;
  refreshWorlds: (worldIds: string[]) => Promise<void>;
  applyDataSource: (sourceId: string, context: DataSourceSelectionContext) => Promise<void>;
  applyDataSourceTransport: () => Promise<void>;
  clearDataSourceFailure: () => void;
  recoverLocalWorld: () => Promise<boolean>;
}

export const WORLD_LOADING_STAGES = [
  { name: 'world-version', label: isOfflineMode()?'正在核验本地世界版本':'正在检查世界版本' },
  { name: 'world-cache-check', label: '正在检查缓存' },
  { name: 'world-index-scan', label: '正在扫描数据目录' },
  { name: 'world-chunk-load', label: '正在读取区块数据' },
  { name: 'world-cache-write', label: '正在更新缓存' },
  { name: 'world-ready', label: '当前世界数据已就绪' },
  { name: 'world-record-build', label: '正在构建要素记录' },
  { name: 'world-filter-apply', label: '正在应用渲染筛选' },
  { name: 'world-layer-render', label: '正在生成地图图层' },
  { name: 'world-first-paint', label: '正在等待首帧显示' },
];
// A late network result must never replace a deliberate local recovery.
const requestEpochs = new Map<string, number>();
function nextEpoch(world: string) { const epoch = (requestEpochs.get(world) ?? 0) + 1; requestEpochs.set(world, epoch); return epoch; }

function currentWorldId(): string {
  return normalizeRuleSourceWorldId(String(loadMapSettings()?.currentWorld ?? ''));
}

function isCurrentSource(source: RuleDataSourceSnapshot): boolean {
  try {
  const active = getRuleDataSourceSnapshot(source.worldId);
  return active.sourceId === source.sourceId
    && active.transportId === source.transportId
    && active.rootUrl === source.rootUrl
    && active.generation === source.generation;

  } catch { return false; }
}

function toDataSourceFailure(error: unknown, source: RuleDataSourceSnapshot, worldId: string): DataSourceSelectionFailure {
  const storageCode=classifyWorldStorageError(error);
  const stage = error instanceof FormalReleaseReaderError ? error.stage : storageCode!=='write-failed'?'cache-write':'unknown';
  const message = error instanceof Error ? error.message : String(error);
  return createDataSourceSelectionFailure({
    sourceId: source.sourceId,
    stage,
    message,
    retryAllowed: true,
    worldId,
  });
}

export const useRuleDataStore = create<RuleDataState>((set, get) => ({
  datasets: {},
  loadingWorld: null,
  pending: {},
  pendingGeneration: {},
  dataSource: getRuleDataSourceSnapshot(currentWorldId()),
  dataSourceApplying: false,
  dataSourceFailure: null,
  ensureWorldLoaded: async (worldId: string) => {
    worldId = normalizeRuleSourceWorldId(worldId);
    const source = getRuleDataSourceSnapshot(worldId);
    const pending = get().pending[worldId];
    if (pending && get().pendingGeneration[worldId] === source.generation) return pending;
    const epoch = nextEpoch(worldId);

    const worldStarted=performance.now();
    const ruleFlowId = `rule-world:${worldId}:${source.generation}:${epoch}`;
    const { startLoading, updateStage } = useLoadingStore.getState();
    startLoading(WORLD_LOADING_STAGES, { flowId: ruleFlowId, ruleWorldId: worldId });
    const onProgress = (progress: LoadingProgress) => {if(useLoadingStore.getState().activeFlowId===ruleFlowId&&isCurrentSource(source)&&requestEpochs.get(worldId)===epoch)updateStage(progress.stage,progress.status,progress.message);};

    const promise = loadWorldRuleDataset(worldId, onProgress, source,{mode:chosenMode(source)})
      .then((dataset) => {
        if (!isCurrentSource(source) || requestEpochs.get(worldId) !== epoch) return dataset;
        set((state) => ({
          datasets: { ...state.datasets, [worldId]: dataset },
          loadingWorld: state.loadingWorld === worldId ? null : state.loadingWorld,
          pending: { ...state.pending, [worldId]: undefined },
          pendingGeneration: { ...state.pendingGeneration, [worldId]: undefined },
          ...(useLoadingStore.getState().activeFlowId===ruleFlowId?{dataSource:source,dataSourceFailure:null}:{}),
        }));
        if(useLoadingStore.getState().activeFlowId===ruleFlowId)updateStage('world-ready', 'success', '等待地图首帧显示');
        return dataset;
      })
      .catch((error) => {
        const failure = toDataSourceFailure(error, source, worldId);
        set((state) => {
          const shouldClearPending = state.pendingGeneration[worldId] === source.generation && requestEpochs.get(worldId) === epoch;
          return {
            loadingWorld: shouldClearPending && state.loadingWorld === worldId ? null : state.loadingWorld,
            pending: shouldClearPending ? { ...state.pending, [worldId]: undefined } : state.pending,
            pendingGeneration: shouldClearPending ? { ...state.pendingGeneration, [worldId]: undefined } : state.pendingGeneration,
            ...(isCurrentSource(source) && requestEpochs.get(worldId) === epoch && useLoadingStore.getState().activeFlowId===ruleFlowId ? { dataSource: source, dataSourceFailure: failure } : {}),
          };
        });
        if(requestEpochs.get(worldId)===epoch&&isCurrentSource(source)&&useLoadingStore.getState().activeFlowId===ruleFlowId){updateStage('world-ready','error',failure.message);}
        throw error;
      });

    set((state) => ({
      loadingWorld: worldId,
      pending: { ...state.pending, [worldId]: promise },
      pendingGeneration: { ...state.pendingGeneration, [worldId]: source.generation },
      dataSource: source,
    }));
    return promise.finally(()=>recordMetric('world-ready',performance.now()-worldStarted));
  },
  refreshWorlds: async (worldIds: string[]) => {
    assertOnlineOperation('refresh-worlds');
    const ids = Array.from(new Set((worldIds ?? []).map((id) => String(id ?? '').trim()).filter(Boolean).map(id => normalizeRuleSourceWorldId(id))));
    if (ids.length === 0) return;

    const currentWorld = currentWorldId();
    const activeWorldId = ids.includes(currentWorld) ? currentWorld : null;
    const orderedIds = activeWorldId ? [activeWorldId, ...ids.filter((id) => id !== activeWorldId)] : ids;

    const loading = useLoadingStore.getState();
    const activeFlowId = activeWorldId ? `rule-refresh:${activeWorldId}:${Date.now()}` : null;

    if (activeWorldId) {
      loading.startLoading(WORLD_LOADING_STAGES, { flowId: activeFlowId, ruleWorldId: activeWorldId });
      loading.updateStage('world-version', 'success', '正在刷新当前世界数据');
    }

    for (const worldId of orderedIds) {
      const source=getRuleDataSourceSnapshot(worldId);
      const epoch=nextEpoch(worldId);
      const onProgress = worldId === activeWorldId
        ? (progress: LoadingProgress) => {
            const state = useLoadingStore.getState();
            if (!state.isLoading || state.activeFlowId !== activeFlowId || state.activeRuleWorldId !== activeWorldId) return;
            state.updateStage(progress.stage, progress.status, progress.message);
          }
        : undefined;

      try {
        const dataset = await loadWorldRuleDataset(worldId, onProgress, source,{mode:chosenMode(source)});
        if (!isCurrentSource(source) || requestEpochs.get(worldId)!==epoch) continue;
        set((state) => ({
          datasets: { ...state.datasets, [worldId]: dataset },
          pending: { ...state.pending, [worldId]: undefined },
          pendingGeneration: { ...state.pendingGeneration, [worldId]: undefined },
          loadingWorld: state.loadingWorld === worldId ? null : state.loadingWorld,
          dataSource: source,
          dataSourceFailure: null,
        }));
        if (worldId === activeWorldId&&requestEpochs.get(worldId)===epoch) {
          const state = useLoadingStore.getState();
          if (state.isLoading && state.activeFlowId === activeFlowId && state.activeRuleWorldId === activeWorldId) {
            state.updateStage('world-ready', 'success', '等待地图首帧显示');
          }
        }
      } catch (error) {
        const failure = toDataSourceFailure(error, source, worldId);
        if (isCurrentSource(source)&&requestEpochs.get(worldId)===epoch&&useLoadingStore.getState().activeFlowId===activeFlowId) set({ dataSource: source, dataSourceFailure: failure });
        if (worldId === activeWorldId&&requestEpochs.get(worldId)===epoch) {
          const state = useLoadingStore.getState();
          if (state.isLoading && state.activeFlowId === activeFlowId && state.activeRuleWorldId === activeWorldId) {
            state.updateStage('world-ready', 'error', failure.message);

          }
        }
        throw error;
      }
    }
  },
  applyDataSource: async (sourceId, context) => {
    assertOnlineOperation('change-data-source');
    set({ dataSourceApplying: true, dataSourceFailure: null });
    const controller = getRuleDataSourceSelectionController(currentWorldId());
    const affected=sourceGroupWorlds(currentWorldId());
    try {
      await controller.apply(sourceId, context, {
        abortStaleLoads: () => abortActiveRuleDatasetRequests(affected),
        // Persistent caches are scoped by source and transport. Retain old complete
        // snapshots until a validated replacement is written, including retries.
        clearSourceDependentCache: () => undefined,
        clearInMemoryDatasets: () => {
          const source = getRuleDataSourceSnapshot(currentWorldId());
          set({
            ...dropWorldState(get(),affected),
            loadingWorld: null,
            dataSource: source,
            dataSourceFailure: null,
          });
        },
        reloadCurrentWorld: async () => {
          if(affected.includes(currentWorldId()))await get().ensureWorldLoaded(currentWorldId());
        },
      });
      set({ dataSource: getRuleDataSourceSnapshot(currentWorldId()), dataSourceApplying: false, dataSourceFailure: null });
      appliedSources=sourceFingerprints();
    } catch (error) {
      const source = getRuleDataSourceSnapshot(currentWorldId());
      set({
        dataSource: source,
        dataSourceApplying: false,
        dataSourceFailure: toDataSourceFailure(error, source, currentWorldId()),
      });
      throw error;
    }
  },
  applyDataSourceTransport: async () => {
    assertOnlineOperation('change-data-transport');
    set({ dataSourceApplying: true, dataSourceFailure: null });
    try {
      const affected=sourceGroupWorlds(currentWorldId());
      abortActiveRuleDatasetRequests(affected);
      const source = getRuleDataSourceSnapshot(currentWorldId());
      set({
        ...dropWorldState(get(),affected),
        loadingWorld: null,
        dataSource: source,
        dataSourceFailure: null,
      });
      await get().ensureWorldLoaded(currentWorldId());
      set({ dataSource: getRuleDataSourceSnapshot(currentWorldId()), dataSourceApplying: false, dataSourceFailure: null });
      appliedSources=sourceFingerprints();
    } catch (error) {
      const source = getRuleDataSourceSnapshot(currentWorldId());
      set({
        dataSource: source,
        dataSourceApplying: false,
        dataSourceFailure: toDataSourceFailure(error, source, currentWorldId()),
      });
      throw error;
    }
  },
  clearDataSourceFailure: () => {useLoadingStore.getState().finishLoadingByFlow();set({dataSourceFailure:null});},
  recoverLocalWorld: async () => {
    const failure = get().dataSourceFailure;
    if (!failure?.worldId) return false;
    const world = normalizeRuleSourceWorldId(failure.worldId), source = getRuleDataSourceSnapshot(world);
    if (source.sourceId !== failure.sourceId) return false;
    const cached = await readStoredWorldRecovery(world, source);
    if (!cached || get().dataSourceFailure!==failure || !isCurrentSource(source)) return false;
    nextEpoch(world);
    abortActiveRuleDatasetRequests([world]);
    const dataset = {...applicationWorldDataset(cached.dataset, source, world), localRecovery: {cachedAt: cached.meta.cachedAt, remoteConfirmed: false as const}};
    const loading = useLoadingStore.getState();
    loading.startLoading(WORLD_LOADING_STAGES, {flowId: `rule-local:${world}:${Date.now()}`, ruleWorldId: world});
    set(state => ({datasets: {...state.datasets, [world]: dataset}, pending: {...state.pending, [world]: undefined}, pendingGeneration: {...state.pendingGeneration, [world]: undefined}, loadingWorld: null, dataSource: source, dataSourceFailure: null}));
    loading.updateStage('world-ready', 'success', '已使用本地完整版本；尚未确认远端最新状态，等待地图首帧显示');
    return true;
  },
}));

function sourceGroupWorlds(worldId:string):string[]{const id=getRuleDataSourceSnapshot(worldId).resourceGroupId;return getApplicationSettings().worlds.filter(world=>getRuleDataSourceSnapshot(world.id).resourceGroupId===id).map(world=>world.id);}
function dropWorldState(state:RuleDataState,ids:readonly string[]){return {datasets:Object.fromEntries(Object.entries(state.datasets).filter(([world])=>!ids.includes(world))),pending:Object.fromEntries(Object.entries(state.pending).filter(([world])=>!ids.includes(world))),pendingGeneration:Object.fromEntries(Object.entries(state.pendingGeneration).filter(([world])=>!ids.includes(world)))};}
function sourceFingerprints():Map<string,string>{return new Map(getApplicationSettings().worlds.map(world=>{const source=getRuleDataSourceSnapshot(world.id);return [world.id,JSON.stringify([source.sourceId,source.transportId,source.generation])];}));}
let appliedSources=sourceFingerprints();
subscribeApplication(()=>{const next=sourceFingerprints(),affected=[...new Set([...appliedSources.keys(),...next.keys()])].filter(world=>next.get(world)!==appliedSources.get(world));appliedSources=next;if(!affected.length)return;abortActiveRuleDatasetRequests(affected);for(const world of affected)nextEpoch(world);const state=useRuleDataStore.getState();useRuleDataStore.setState({...dropWorldState(state,affected),...(state.loadingWorld&&affected.includes(state.loadingWorld)?{loadingWorld:null}:{}),dataSource:getRuleDataSourceSnapshot(currentWorldId()),dataSourceFailure:null});});

subscribeRuntimeConfiguration(()=>{
 invalidateBrowse();
 const refresh:string[]=[];
 useRuleDataStore.setState(state=>({datasets:Object.fromEntries(Object.entries(state.datasets).map(([key,dataset])=>{
  if(!dataset.browseRef)return [key,runtimeDatasetView(dataset)];
  refresh.push(key);
  // Keep the last visible geometry until its replacement is admitted. Never
  // claim the previous product can be used as an editable native snapshot.
  return [key,{...runtimeDatasetView(dataset),browseNotice:'配置已变更，正在重新核验成品。',browseInvalid:true}];
 }))}));
 for(const id of refresh)void useRuleDataStore.getState().ensureWorldLoaded(id).catch(()=>{/* existing recovery dialog */});
});

registerCurrentRuleDataset(worldId=>useRuleDataStore.getState().datasets[worldId]);

const changes=new Map<string,AbortController>();
export async function switchMapMode(world:string,mode:Mode,temporary=false,valid=()=>true){
 const current=useRuleDataStore.getState();
 const s=getRuleDataSourceSnapshot(world),before=current.datasets[world];
 if(!eligible(s)||isOfflineMode()){
  if(temporary)return;
  throw Error('该来源仅支持正式原生数据。');
 }
 if(mode==='product'&&activeEdit(s))throw Error('请先保存并结束测绘、审核地图及临时挂载。');
 changes.get(world)?.abort();
 const controller=new AbortController(),epoch=requestEpochs.get(world);
 changes.set(world,controller);
 try{
  if(current.pending[world])throw Error('请等待世界加载结束再切换。');
  const formal=getFormalConfiguration(),runtime=getRuntimeConfiguration();
  const saved=preference(s),selected=chosenMode(s);
  const stillCurrent=()=>{
   const state=useRuleDataStore.getState();
   if(changes.get(world)!==controller||controller.signal.aborted||!valid()||!isCurrentSource(s)
     ||epoch!==requestEpochs.get(world)||state.datasets[world]!==before)return false;
   // Temporary native transitions have their own workspace token and never save a preference.
   if(temporary&&mode==='native')return true;
   return !state.dataSourceApplying&&state.dataSource===current.dataSource&&state.dataSource.worldId===world
     &&getFormalConfiguration()===formal&&getRuntimeConfiguration()===runtime&&!isOfflineMode()
     &&preference(s)===saved&&chosenMode(s)===selected&&(mode!=='product'||!activeEdit(s));
  };
  const requested=datasetMatchesSource(before,world,s)&&!before.browseInvalid&&!!before.browseRef===(mode==='product');
  const candidate=requested?before:await loadWorldRuleDataset(world,undefined,s,mode==='product'
   ? {mode,signal:controller.signal,productSwitchCurrent:stillCurrent}
   : {mode,signal:controller.signal});
  controller.signal.throwIfAborted();
  // The formal release is read once more after readProduct. Recheck before committing either state.
  if(!stillCurrent())throw Error('地图或任务已经改变，未应用旧请求。');
  if(mode==='product'&&!candidate.browseRef)throw Error('成品未通过核验，已保留现有画面和偏好。');
  if(mode==='native'&&candidate.browseRef)throw Error('正式原生数据尚未准备好。');
  commitMode(s,mode,temporary);
  nextEpoch(world);
  useRuleDataStore.setState(state=>({datasets:{...state.datasets,[world]:candidate}}));
 }finally{if(changes.get(world)===controller)changes.delete(world)}
}
