import {MapMode} from './MapMode';
import {revisionCapabilities} from '@/hosts/ria/revisionCapabilities';
import {webMessage} from '../../i18n/web';
import {UploadLock} from './UploadLock';
import {GalleryMaintenance} from './GalleryMaintenance';
import {projectAssetsEnabled} from '../../configRuntime/projectGallery';
import {OfflineModeSettings} from './OfflineModeSettings';
import {isOfflineMode,assertOnlineOperation} from '../../offline/mode';
import {getOfflineSnapshot} from '../../offline/context';
import {PwaSettings} from './PwaSettings';
import {UserPrefillSettings} from './UserPrefillSettings';
import {MapSymbolCacheSettings} from './MapSymbolCacheSettings';
import {ConfigDialog} from '@/configStudio/ConfigDialog';
import { retiredSourceNotice } from '@/components/Rules/data/formalDataSourceRuntime';
import {ConfigurationSourceSettings} from './ConfigurationSourceSettings';
import {SettingsDisclosure,SettingsSection} from './SettingsSection';
import {getFormalConfiguration,subscribeFormalConfiguration,configurationSourceLabel} from '@/configRuntime/formalConfiguration';
import {getRuntimeDataDiagnostics} from '@/configRuntime/runtimeDataView';
/**
 * 设置面板组件
 * 显示 Rules 世界版本、缓存状态、PWA 状态等信息
 */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { setAppearancePreferences, useAppearancePreferences, type ColorPreference, type PanelLayout } from '@/store/appearancePreferences';
import { getApplicationSettings, subscribeApplication } from '@/core/project/applicationRuntime';
import { X, RefreshCw, Trash2, Database, Smartphone, UserRound, Layers, Archive, ShieldCheck, CheckCircle, AlertCircle, Loader2, Palette, SlidersHorizontal } from 'lucide-react';

import { useLoadingStore } from '@/store/loadingStore';
import { useRuleDataStore } from '@/store/ruleDataStore';
import { datasetMatchesSource, type RuleWorldVersion } from '@/components/Rules/data/worldRuleDatasetLoader';
import { compareFormalSourceVersions, readWorldPublicationStatuses, type SourceComparison, type WorldPublicationStatus } from '@/components/Rules/data/formalSourceStatus';
import {
  storedWorldCacheSize,
  clearStoredWorldsForSource,
  readStoredWorldRecovery,
} from '@/components/Rules/data/worldRuleCache';
import AppButton from '@/components/ui/AppButton';
import AppCard from '@/components/ui/AppCard';
import DataSourceSelectionSection from './DataSourceSelectionSection';
import { getRuleDataSourceSnapshot, getRuleDataSourceSelectionController, getRuleDataSourceSelectionPolicy, isFormalGithubTransportSource } from '@/components/Rules/data/formalDataSourceRuntime';
import ReviewAuthSettingsSection from '@/components/Settings/ReviewAuthSettingsSection';
import type { ReviewAuthPort,ReviewAuthSessionState } from '@/components/Review/auth';
import {WorldVersionControl} from './WorldVersionControl';
import {GitHubDataSyncSettings} from './GitHubDataSyncSettings';
import {canUseDataSync} from './dataSnapshotSync';
import {
  getCurrentSourceLinkModeId,
  getDefaultSourceLinkModeId,
  getSourceLinkModeDefs,
  setCurrentSourceLinkMode,
} from '@/components/Rules/data/sourceLinkModes';

interface SettingsPanelProps {
  onClose: () => void;
  guardConfigurationChange?: () => Promise<boolean>;
  onOpenConfigStudio?: () => void;
  onOpenConfigLab?: () => void;
  /** Optional application-owned identity provider; generic settings remain unchanged when absent. */
  reviewAuth?: ReviewAuthPort;
  reviewAuthTitle?: string;
  reviewAuthLoginLabel?: string;
}

type RuleWorldRow = {
  worldId: string;
  name: string;
  remoteVersion: string;
  remoteReleaseId: string | null;
  remoteOk: boolean;
  shownVersion?:string;
  cacheWarning?:string;
  localVersion: string | null;
  localReleaseId: string | null;
  cachedAt: number | null;
  featureCount: number | null;
  isLoaded: boolean;
  localRecovery?:boolean;
  publicationState?:WorldPublicationStatus['state'];
  errorMessage?:string;
  publicationVersion?:number;
  bindingRevision?:number;
  localBindingRevision?:number;
};

/** Keep the compact card readable while the title retains both immutable IDs. */
function compactFormalVersion(value: string | null): string {
  const version = String(value ?? '').trim();
  if (!/^\d+$/.test(version) || version.length <= 6) return version || '未分配';
  return `${version.slice(0, 6)}…`;
}

export function SettingsPanel({ onClose, guardConfigurationChange, onOpenConfigStudio, onOpenConfigLab, reviewAuth, reviewAuthTitle, reviewAuthLoginLabel }: SettingsPanelProps) {
  const appearance = useAppearancePreferences();
  const [versionSession,setVersionSession]=useState<ReviewAuthSessionState>({status:'anonymous'});
  const formalConfiguration=useSyncExternalStore(subscribeFormalConfiguration,getFormalConfiguration);
  const formal=formalConfiguration?.identity;
  const compatibility=Object.values(getRuntimeDataDiagnostics()).flatMap(value=>value.unknown);
  const application = useSyncExternalStore(subscribeApplication, getApplicationSettings);
  const RULE_WORLDS = application.worlds.map(world => ({id:world.id,name:world.label.zh||world.label.en||world.id,enabled:world.enabled}));
  const { isLoading, activeRuleWorldId } = useLoadingStore();
  const datasets = useRuleDataStore((s) => s.datasets);
  const refreshWorlds = useRuleDataStore((s) => s.refreshWorlds);
  const dataSource = useRuleDataStore((s) => s.dataSource);
  const dataSourceApplying = useRuleDataStore((s) => s.dataSourceApplying);
  const applyDataSource = useRuleDataStore((s) => s.applyDataSource);
  const applyDataSourceTransport = useRuleDataStore((s) => s.applyDataSourceTransport);

  const [isRefreshingRules, setIsRefreshingRules] = useState(false);
  const [rulesRefreshProgress, setRulesRefreshProgress] = useState<string | null>(null);
  const [isSyncingRules, setIsSyncingRules] = useState(false);
  const [ruleCacheSize, setRuleCacheSize] = useState(0);
  const [ruleWorldRows, setRuleWorldRows] = useState<RuleWorldRow[]>([]);
  const worldSyncEpoch=useRef(0),localRowsEpoch=useRef(0),comparisonEpoch=useRef(0);
  const [sourceComparison,setSourceComparison]=useState<SourceComparison|null>(null);
  const [comparisonBusy,setComparisonBusy]=useState(false);
  const [comparisonOpen,setComparisonOpen]=useState(false),[comparisonError,setComparisonError]=useState('');
  const sourceLinkModeDefs = getSourceLinkModeDefs(dataSource.worldId);
  const [sourceLinkModeDraft, setSourceLinkModeDraft] = useState(() => getCurrentSourceLinkModeId(dataSource.worldId));
  const [sourceLinkModeApplied, setSourceLinkModeApplied] = useState(() => getCurrentSourceLinkModeId(dataSource.worldId));
  const [sourceLinkModeStatus, setSourceLinkModeStatus] = useState<string>('');
  const dataSourceController = getRuleDataSourceSelectionController(dataSource.worldId);
  const dataSourcePolicy = getRuleDataSourceSelectionPolicy(dataSource.worldId);
  const sourceScope=JSON.stringify([dataSource.worldId,dataSource.resourceGroupId,dataSource.sourceId,dataSource.transportId,dataSource.generation]);
  const [dataSourceDraft, setDataSourceDraft] = useState(() => dataSource.sourceId);
  const [dataSourceStatus, setDataSourceStatus] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null);

  const anyRefreshBusy = isRefreshingRules || isSyncingRules;
  const rulesRefreshBlocked = isOfflineMode() || anyRefreshBusy || (isLoading && !!activeRuleWorldId);

  useEffect(() => {
    const current = getCurrentSourceLinkModeId(dataSource.worldId);
    setSourceLinkModeDraft(current);
    setSourceLinkModeApplied(current);
  }, [sourceScope]);

  useEffect(() => {
    setDataSourceDraft(dataSource.sourceId);
  }, [sourceScope]);

  useEffect(()=>{setSourceComparison(null);setComparisonBusy(false);setSourceLinkModeStatus('');setDataSourceStatus(null);void syncRuleWorldRows();return()=>{worldSyncEpoch.current++;comparisonEpoch.current++;};},[sourceScope,application]);

  const handleCompareSources=async()=>{
    if(isOfflineMode())return;
    const epoch=++comparisonEpoch.current;setComparisonBusy(true);setComparisonError('');
    try{const result=await compareFormalSourceVersions(dataSource.worldId);if(epoch===comparisonEpoch.current)setSourceComparison(result);}
    catch(error){if(epoch===comparisonEpoch.current)setComparisonError(String(error));}
    finally{if(epoch===comparisonEpoch.current)setComparisonBusy(false);}
  };

  useEffect(() => {
    if (!sourceLinkModeStatus) return;
    const timer = window.setTimeout(() => setSourceLinkModeStatus(''), 1800);
    return () => window.clearTimeout(timer);
  }, [sourceLinkModeStatus]);

  const handleApplySourceLinkMode = async () => {
    assertOnlineOperation('change-source-link');
    if (!isFormalGithubTransportSource(dataSource.sourceId,dataSource.worldId)) {
      setSourceLinkModeStatus('请先应用 GitHub 镜像作为运行数据读取来源。');
      return;
    }
    const next = setCurrentSourceLinkMode(sourceLinkModeDraft,dataSource.worldId);
    const nextId = next.id;
    const changed = nextId !== sourceLinkModeApplied;
    setSourceLinkModeDraft(nextId);
    setSourceLinkModeApplied(nextId);
    if (!changed) {
      setSourceLinkModeStatus('当前已是该模式');
      return;
    }
    try {
      await applyDataSourceTransport();
      setSourceLinkModeStatus('已应用，已清空运行数据缓存并重新读取当前世界。');
    } catch {
      setSourceLinkModeStatus('读取失败；来源未自动切换。请在恢复提示中明确选择后重试。');
    }
  };

  const handleApplyDataSource = async () => {
    assertOnlineOperation('change-source');
    setDataSourceStatus({ tone: 'info', text: webMessage('web.SettingsPanel.41ea3beca54d') });
    try {
      await applyDataSource(dataSourceDraft, 'settings');
      setDataSourceStatus({ tone: 'success', text: webMessage('web.SettingsPanel.a85dc4a89ed1') });
    } catch {
      setDataSourceStatus({ tone: 'error', text: webMessage('web.SettingsPanel.81ad17676830') });
    }
  };


  const buildRuleWorldRow = async (worldId: string, remote: RuleWorldVersion, remoteOk: boolean): Promise<RuleWorldRow> => {
    const source=getRuleDataSourceSnapshot(worldId);
    // A management callback may predate the completed dataset refresh. Read the
    // live store so a later remote response cannot restore the old local number.
    const stored=isOfflineMode()?null:await readStoredWorldRecovery(worldId,source);
    const candidate=useRuleDataStore.getState().datasets[worldId];
    const meta=stored?.meta??null;
    const loadedDataset=datasetMatchesSource(candidate,worldId,source)?candidate:undefined;
    const cachedDataset = stored?.dataset??null;
    const localDataset = cachedDataset;
    const loadedFeatureCount = Array.isArray(loadedDataset?.features) ? loadedDataset.features.length : null;
    return {
      worldId,
      name: RULE_WORLDS.find((item) => item.id === worldId)?.name ?? worldId,
      remoteVersion: remote.unpublished ? '尚未发布' : remote.formalVersion ?? '未分配',
      remoteReleaseId: remote.releaseId,
      remoteOk,
      publicationVersion:remote.publicationVersion,
      bindingRevision:remote.bindingRevision,
      localBindingRevision:localDataset?.bindingRevision,
      localVersion: localDataset?.formalVersion === undefined || localDataset.formalVersion === null ? null : String(localDataset.formalVersion),
      localReleaseId: localDataset?.releaseId ?? null,
      cachedAt: localDataset?meta?.cachedAt??null:null,
      shownVersion:loadedDataset?(loadedDataset.unpublished?'尚未发布':String(loadedDataset.formalVersion??loadedDataset.mergeVersion)):undefined,
      cacheWarning:loadedDataset?.cachePersistence?.status==='memory-only'?loadedDataset.cachePersistence.message:undefined,
      featureCount: loadedFeatureCount ?? cachedDataset?.features.length ?? null,
      isLoaded: !!loadedDataset,
      localRecovery:!!loadedDataset?.localRecovery,
    };
  };

  const syncRuleWorldRows = async (): Promise<RuleWorldRow[]> => {
    const epoch=++worldSyncEpoch.current;
    setIsSyncingRules(true);
    try {
      if(isOfflineMode()){
        const rows=await Promise.all((getOfflineSnapshot()?.worlds??[]).map(async ({worldId,dataset})=>({...await buildRuleWorldRow(worldId,{formalVersion:dataset.formalVersion===undefined?null:String(dataset.formalVersion),releaseId:dataset.releaseId??'',unpublished:!!dataset.unpublished},false),localVersion:dataset.unpublished?'缓存时尚未发布':String(dataset.formalVersion??dataset.mergeVersion),localReleaseId:dataset.releaseId??null,featureCount:dataset.features.length,errorMessage:dataset.unpublished?webMessage('web.SettingsPanel.75b9c91d238d'):webMessage('web.SettingsPanel.b428c4156c9c')})));
        const size=await storedWorldCacheSize();
      if(epoch===worldSyncEpoch.current){setRuleWorldRows(rows);setRuleCacheSize(size);}return rows;
      }
      const statuses=await readWorldPublicationStatuses(RULE_WORLDS);
      const rows=await Promise.all(statuses.map(async status=>({...await buildRuleWorldRow(status.worldId,status.version,status.state==='published'),publicationState:status.state,errorMessage:status.message})));
      const size=await storedWorldCacheSize();
      if(epoch===worldSyncEpoch.current){setRuleWorldRows(rows);setRuleCacheSize(size);}
      return rows;
    } finally {
      if(epoch===worldSyncEpoch.current)setIsSyncingRules(false);
    }
  };

  const syncRuleWorldRowsFromLocal = async () => {
    const epoch=worldSyncEpoch.current, request=++localRowsEpoch.current;
    if(isOfflineMode()||!ruleWorldRows.length)return;
    const previous=ruleWorldRows;
    const rows=await Promise.all(previous.map(async row=>({
      ...row,
      ...await buildRuleWorldRow(row.worldId, {formalVersion:row.remoteVersion,releaseId:row.remoteReleaseId??'',publicationVersion:row.publicationVersion,bindingRevision:row.bindingRevision},row.remoteOk),
    })));
    const size=await storedWorldCacheSize();
    if(epoch===worldSyncEpoch.current && request===localRowsEpoch.current){
      setRuleWorldRows(current=>current===previous?rows:current);
      setRuleCacheSize(size);
    }
  };

  useEffect(() => {
    void syncRuleWorldRowsFromLocal();
  }, [datasets]);

  // 格式化文件大小
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // 格式化时间
  const formatDate = (timestamp: number | null): string => {
    if (!timestamp) return '从未';
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRuleRowStatus = (row: RuleWorldRow): { text: string; className: string; icon: 'ok' | 'warn' | 'none' } => {
    if(isOfflineMode())return {text:webMessage('web.SettingsPanel.2d9a4ddbe96f'),className:'text-blue-600',icon:'ok'};
    if(row.cacheWarning)return {text:webMessage('web.SettingsPanel.58e8966ab035'),className:'text-orange-600',icon:'warn'};
    if(row.publicationState==='unpublished')return {text:webMessage('web.SettingsPanel.98d5200f51fa'),className:'text-gray-600',icon:'none'};
    if(row.publicationState==='disabled')return {text:webMessage('web.SettingsPanel.f95ea7f4c063'),className:'text-gray-600',icon:'none'};
    if (!row.remoteOk) return { text: webMessage('web.SettingsPanel.998b76421ab6'), className: 'text-orange-600', icon: 'warn' };
    if (!row.localReleaseId) return { text: row.isLoaded ? webMessage('web.SettingsPanel.83683583ec75') : webMessage('web.SettingsPanel.727c5d912b4b'), className: 'text-gray-600', icon: 'none' };
    if (row.localReleaseId === row.remoteReleaseId && row.localVersion === row.remoteVersion && (row.bindingRevision===undefined||row.bindingRevision===row.localBindingRevision)) return { text: webMessage('web.SettingsPanel.f1c11f48a592'), className: 'text-green-600', icon: 'ok' };
    return { text: webMessage('web.SettingsPanel.094bf8049996'), className: 'text-orange-600', icon: 'warn' };
  };

  // 刷新当前主数据（Rules）
  const handleRefreshRules = async () => {
    if (rulesRefreshBlocked) return;
    setIsRefreshingRules(true);
    setRulesRefreshProgress('正在读取云端版本…');
    try {
      const remoteRows = await syncRuleWorldRows();
      const cachedWorldIds = remoteRows.filter(row=>row.localReleaseId).map(row=>row.worldId);
      const loadedWorldIds = Object.keys(datasets);
      const outOfDateWorldIds = remoteRows
        .filter((row) => row.remoteOk && (row.remoteReleaseId !== row.localReleaseId||row.remoteVersion!==row.localVersion||row.bindingRevision!==row.localBindingRevision))
        .map((row) => row.worldId);
      const targetWorldIds = Array.from(new Set([...cachedWorldIds, ...loadedWorldIds, ...outOfDateWorldIds])).filter(id=>remoteRows.some(row=>row.worldId===id&&row.remoteOk));

      for (const [index, worldId] of targetWorldIds.entries()) {
        const worldName = RULE_WORLDS.find((world) => world.id === worldId)?.name ?? worldId;
        setRulesRefreshProgress(`正在同步 ${worldName}（${index + 1}/${targetWorldIds.length}）…`);
        await refreshWorlds([worldId]);
        await syncRuleWorldRowsFromLocal();
      }
      setRulesRefreshProgress('正在核验本地与云端版本…');
      await syncRuleWorldRows();
    } finally {
      setIsRefreshingRules(false);
      setRulesRefreshProgress(null);
    }
  };

  // 清除当前主数据缓存（Rules）
  const handleClearRuleCache = async () => {
    if (!confirm(webMessage('web.SettingsPanel.75456c7b2690'))) return;
    if(dataSource.worldId)await clearStoredWorldsForSource(dataSource.worldId,dataSource);
    await syncRuleWorldRows();
  };

  return (
    <AppCard className="w-full overflow-hidden sm:w-80 sm:max-h-[80vh] sm:flex sm:flex-col">
      {/* 头部 */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
        <h2 className="font-bold text-gray-800">{webMessage('web.SettingsPanel.df3d58c7d84b')}</h2>
        <AppButton
          onClick={onClose}
          aria-label={webMessage('web.SettingsPanel.77b17fc4a52a')}
          className="p-1 hover:bg-gray-200 rounded"
        >
          <X className="w-5 h-5 text-gray-500" />
        </AppButton>
      </div>

      {/* 内容 */}
      <div className="cm-settings-disclosures space-y-4 p-4 sm:flex-1 sm:overflow-y-auto">
        <SettingsDisclosure title={webMessage('web.SettingsPanel.0b83f3d0fe97')} icon={ShieldCheck}>
          {reviewAuth ? <SettingsSection title={reviewAuthTitle ?? '登录状态'} icon={ShieldCheck} grouped={false}><fieldset disabled={isOfflineMode()}><ReviewAuthSettingsSection auth={reviewAuth} hideTitle loginLabel={reviewAuthLoginLabel} onSessionChange={setVersionSession}/></fieldset></SettingsSection> : null}
          <SettingsSection title={webMessage('web.SettingsPanel.2200126d7286')} icon={UserRound}><UserPrefillSettings/></SettingsSection>
        </SettingsDisclosure>
        {/* 世界数据版本 */}
        <SettingsDisclosure title={webMessage('web.SettingsPanel.141a0d8dc73c')} icon={Database}><SettingsSection title={webMessage('web.SettingsPanel.a5fe34af4afe')} icon={Database} grouped={false}>
          <div className="bg-gray-50 rounded-lg p-3 space-y-3 text-sm">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{webMessage('web.SettingsPanel.153ade311dd2')}</span>
              <span>{formatSize(ruleCacheSize)}</span>
            </div>

            {isSyncingRules && ruleWorldRows.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-4 text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{webMessage('web.SettingsPanel.35d76c82142d')}</span>
              </div>
            ) : (
              <div className="space-y-2">
                {ruleWorldRows.map((row) => {
                  const status = getRuleRowStatus(row);
                  return (
                    <div key={row.worldId} className="rounded-md border border-gray-200 bg-white px-3 py-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-800">{row.name}</span>
                        <span className={`flex items-center gap-1 text-xs ${status.className}`}>
                          {status.icon === 'ok' ? <CheckCircle className="w-3.5 h-3.5" /> : null}
                          {status.icon === 'warn' ? <AlertCircle className="w-3.5 h-3.5" /> : null}
                          {status.text}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-gray-600">
                        <div className="flex justify-between gap-2">
                          <span className="text-gray-500">{webMessage('web.SettingsPanel.36eba02144da')}</span>
                          <span className="truncate text-gray-700" title={webMessage('web.SettingsPanel.0c0be1a967b5',{value0:String(row.remoteVersion),value1:String(row.remoteReleaseId ?? '—')})}>
                            {compactFormalVersion(row.remoteVersion)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-gray-500">{webMessage('web.SettingsPanel.15566e9d2033')}</span>
                          <span className="truncate text-gray-700" title={webMessage('web.SettingsPanel.0c0be1a967b5',{value0:String(row.localVersion ?? '未分配'),value1:String(row.localReleaseId ?? '—')})}>
                            {compactFormalVersion(row.localVersion)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 col-span-2">
                          <span className="text-gray-500">{webMessage('web.SettingsPanel.d379b84978f2')}</span>
                          <span className="text-gray-700">{formatDate(row.cachedAt)}</span>
                        </div>
                        <div className="flex justify-between gap-2 col-span-2">
                          <span className="text-gray-500">{webMessage('web.SettingsPanel.5697d03daef4')}</span>
                          <span className="text-gray-700">{row.featureCount ?? '—'}{row.isLoaded ? webMessage('web.SettingsPanel.d2fdb2369b6b') : ''}</span>
                        </div>
                      </div>
                      {row.shownVersion?<p className="text-xs text-gray-600">{webMessage('web.SettingsPanel.7ba638eeb4c9')}{row.shownVersion}</p>:null}
                      {row.cacheWarning?<p className="text-xs text-orange-700">{row.cacheWarning}{webMessage('web.SettingsPanel.32608da33109')}</p>:null}
                      {row.localRecovery?<p className="text-xs text-amber-700">{webMessage('web.SettingsPanel.8dde5aac865c')}</p>:null}
                      {row.errorMessage?<p className="text-xs text-orange-700 break-words [overflow-wrap:anywhere]">{row.errorMessage}</p>:null}
                      {row.remoteReleaseId||row.localReleaseId?<details className="text-[11px] text-gray-500 break-words [overflow-wrap:anywhere]"><summary>{webMessage('web.SettingsPanel.909fed5e49d9')}</summary><p>{webMessage('web.SettingsPanel.453ec962a760')}{row.remoteReleaseId||'—'}</p><p>{webMessage('web.SettingsPanel.80e525fc93b3')}{row.localReleaseId||'—'}</p>{row.publicationVersion?<p>{webMessage('web.SettingsPanel.0ec4c61b165e')}{row.publicationVersion}{webMessage('web.SettingsPanel.b1a0177c69e2')}{row.bindingRevision??'—'}</p>:null}<WorldVersionControl worldId={row.worldId} name={row.name} canManage={!isOfflineMode()&&versionSession.status==='authenticated'&&Boolean(versionSession.roles?.some(role=>role==='maintainer'||role==='admin'))} onChanged={async()=>{await useRuleDataStore.getState().refreshWorlds([row.worldId]);await syncRuleWorldRows();}}/></details>:null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          </SettingsSection>
          <SettingsSection title={webMessage('web.SettingsPanel.81a65ef80e0f')} icon={Layers} grouped={false}>
          <fieldset disabled={isOfflineMode()} className="min-w-0"><DataSourceSelectionSection
            sources={dataSourceController.getSources()}
            policy={dataSourcePolicy}
            draftSourceId={dataSourceDraft}
            appliedSourceId={dataSource.sourceId}
            isApplying={dataSourceApplying}
            status={dataSourceStatus??(retiredSourceNotice(dataSource.worldId)?{tone:'info',text:retiredSourceNotice(dataSource.worldId)}:null)}
            onDraftSourceIdChange={setDataSourceDraft}
            onApply={() => { void handleApplyDataSource(); }}
            title={webMessage('web.SettingsPanel.81a65ef80e0f')} hideTitle
            applyLabel="应用"
            appliedLabel="当前已应用"
            defaultSuffix="（默认）"
            hint={webMessage('web.SettingsPanel.7668a544fe53')}
            renderSupplemental={(context) => {
              const isGithubCandidate = isFormalGithubTransportSource(context.draftSource?.id,dataSource.worldId);
              const isGithubApplied = context.appliedSource?.id === context.draftSource?.id
                && isFormalGithubTransportSource(context.appliedSource?.id,dataSource.worldId);
              if (!isGithubCandidate) return null;
              return (
                <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-3 space-y-2">
                  <div className="text-xs font-semibold text-gray-700">{webMessage('web.SettingsPanel.9ec3540f0f2f')}</div>
                  <div className="flex items-center gap-2">
                    <select
                      className="min-w-0 flex-1 rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 disabled:bg-gray-100 disabled:text-gray-500"
                      value={sourceLinkModeDraft}
                      disabled={!isGithubApplied || context.isApplying}
                      onChange={(event) => setSourceLinkModeDraft(event.target.value)}
                      onMouseDownCapture={(event) => event.stopPropagation()}
                      onPointerDownCapture={(event) => event.stopPropagation()}
                      onTouchStartCapture={(event) => event.stopPropagation()}
                    >
                      {sourceLinkModeDefs.map((mode) => (
                        <option key={mode.id} value={mode.id}>
                          {mode.label}{mode.id === getDefaultSourceLinkModeId() ? webMessage('web.SettingsPanel.a10f79ad92e6') : ''}
                        </option>
                      ))}
                    </select>
                    <AppButton
                      onClick={() => { void handleApplySourceLinkMode(); }}
                      disabled={!isGithubApplied || context.isApplying}
                      className="shrink-0 rounded bg-blue-500 px-3 py-1.5 text-sm text-white transition-colors hover:bg-blue-600 disabled:bg-blue-300"
                    >{webMessage('web.SettingsPanel.63c73c4730f4')}</AppButton>
                  </div>
                  <div className="text-[11px] leading-relaxed text-gray-500">
                    {isGithubApplied
                      ? webMessage('web.SettingsPanel.555ad791ba38',{value0:String(sourceLinkModeDefs.find((mode) => mode.id === sourceLinkModeApplied)?.label ?? sourceLinkModeApplied)})
                      : webMessage('web.SettingsPanel.7c88d2158559')}
                  </div>
                  {sourceLinkModeStatus ? <div className="text-[11px] text-green-600">{sourceLinkModeStatus}</div> : null}
                </div>
              );
            }}
          />

          <MapMode/>
          </fieldset><div className="flex gap-2"><AppButton disabled={isOfflineMode()||comparisonBusy} onClick={()=>{setComparisonOpen(true);void handleCompareSources();}} className="rounded border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 disabled:opacity-50">{comparisonBusy?webMessage('web.SettingsPanel.24ddfe750363'):webMessage('web.SettingsPanel.a45c66cf5653')}</AppButton></div>
          <ConfigDialog open={comparisonOpen} title={webMessage('web.SettingsPanel.7fc29bdd9291')} onClose={()=>setComparisonOpen(false)}><p role="status">{comparisonBusy?webMessage('web.SettingsPanel.000fa4757666'):comparisonError||sourceComparison?.text||'尚未获得比较结果。'}</p></ConfigDialog>

          </SettingsSection>
          <SettingsSection title={webMessage('web.SettingsPanel.e8527559e64d')} icon={Archive}>
          <div className="flex flex-wrap gap-2">
            <AppButton
              onClick={handleRefreshRules}
              disabled={rulesRefreshBlocked}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white text-sm rounded-lg transition-colors"
            >
              {isRefreshingRules ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{webMessage('web.SettingsPanel.0468ee76ee3d')}</span>
            </AppButton>

            <AppButton
              onClick={handleClearRuleCache}
              disabled={rulesRefreshBlocked}
              className="flex items-center justify-center gap-1.5 px-3 py-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 text-gray-700 text-sm rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>{webMessage('web.SettingsPanel.9a816c6580ef')}</span>
            </AppButton>
          </div>
          {rulesRefreshProgress ? (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800" role="status" aria-live="polite">
              <div className="flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" />{rulesRefreshProgress}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded bg-blue-100"><div className="h-full w-2/3 animate-pulse rounded bg-blue-500" /></div>
            </div>
          ) : null}
        </SettingsSection>
        <MapSymbolCacheSettings world={dataSource.worldId}/>
        </SettingsDisclosure>
        <SettingsDisclosure title={webMessage('web.SettingsPanel.d26a9e439fb2')} icon={Smartphone}>
          <SettingsSection title={webMessage('web.SettingsPanel.0e52848441fe')} icon={Archive}><OfflineModeSettings/></SettingsSection>
          <SettingsSection title={webMessage('web.SettingsPanel.71ce773a56d2')} icon={Smartphone}><PwaSettings/></SettingsSection>
        </SettingsDisclosure>
        <SettingsDisclosure title={webMessage('web.SettingsPanel.484e7d0609b1')} icon={Palette}><SettingsSection title={webMessage('web.SettingsPanel.484e7d0609b1')} icon={Palette}>
            <label className="flex flex-wrap items-center justify-between gap-2">
              <span>{webMessage('web.SettingsPanel.e2ac03b1100a')}</span>
              <select className="max-w-full rounded border px-2 py-1" value={appearance.color}
                onChange={event => setAppearancePreferences({ color: event.currentTarget.value as ColorPreference })}>
                <option value="light">{webMessage('web.SettingsPanel.aa0819dfc4d8')}</option>
                <option value="dark">{webMessage('web.SettingsPanel.a6b75d068032')}</option>
                <option value="system">{webMessage('web.SettingsPanel.c6e0b209edb1')}</option>
              </select>
            </label>
            <label className="hidden flex-wrap items-center justify-between gap-2 sm:flex">
              <span>{webMessage('web.SettingsPanel.0dd8e40ab20f')}</span>
              <select className="max-w-full rounded border px-2 py-1" value={appearance.layout}
                onChange={event => setAppearancePreferences({ layout: event.currentTarget.value as PanelLayout })}>
                <option value="cards">{webMessage('web.SettingsPanel.c38e74ab05c2')}</option>
                <option value="floating">{webMessage('web.SettingsPanel.caf35c8cee57')}</option>
                <option value="compact">{webMessage('web.SettingsPanel.0304bfe62f2f')}</option>
              </select>
            </label>
        </SettingsSection></SettingsDisclosure>

        {/* 配置编辑入口 */}
        {onOpenConfigStudio ? (
          <SettingsDisclosure title={webMessage('web.SettingsPanel.7e5c7a745e76')} icon={SlidersHorizontal}><SettingsSection title={webMessage('web.SettingsPanel.7e5c7a745e76')} icon={SlidersHorizontal}>
            <div className="bg-blue-50 rounded-lg p-3 space-y-2 text-sm text-blue-900">
              <p>{webMessage('web.SettingsPanel.a387926a87ee')}</p>
              <p className="text-xs">{webMessage('web.SettingsPanel.787bb352d7e8')}</p>
              {compatibility.length?<details className="text-xs"><summary>{compatibility.length}{webMessage('web.SettingsPanel.06dd1cc5b438')}</summary><p>{webMessage('web.SettingsPanel.23fbc55355be')}</p>{compatibility.map((item,index)=><p className="break-all" key={index}>{item.id} · {Object.values(item.path).join('/')}</p>)}</details>:null}
            </div>
            <AppButton
              onClick={onOpenConfigStudio}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-sm rounded-lg transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{webMessage('web.SettingsPanel.530ee23c664c')}</span>
            </AppButton>
            {onOpenConfigLab ? <AppButton
              onClick={onOpenConfigLab}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-800 text-white text-sm rounded-lg transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{webMessage('web.SettingsPanel.f2e0bedfd97d')}</span>
            </AppButton> : null}
            <AppButton disabled={isOfflineMode()} onClick={() => window.location.assign('/legacy-v1/')} className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm rounded-lg">
              <SlidersHorizontal className="w-4 h-4" /><span>{webMessage('web.SettingsPanel.3179d8c78417')}</span>
            </AppButton>
          </SettingsSection></SettingsDisclosure>
        ) : null}

        {formal&&formalConfiguration?<SettingsDisclosure title={webMessage('web.SettingsPanel.3322da4494cc')} icon={SlidersHorizontal}>
          <SettingsSection title={webMessage('web.SettingsPanel.3322da4494cc')} icon={SlidersHorizontal}>
          <details><summary>本机能力与正式准入</summary>{(()=>{
 const c=formalConfiguration.config,world=dataSource.worldId;if(!world)return <p>请先选择世界</p>;
 const capabilities=(c.application?.workflowAvailability?.[world]??[]).map(id=>revisionCapabilities(c,'web',world,id,formal.configSha256));
 return <><p>本机可编辑 {capabilities.filter(v=>v.edit).length} 项，可组装 {capabilities.filter(v=>v.assemble).length} 项。续填须核对原任务，提交仍需服务端审核。</p>
 {capabilities.map((v,i)=>v.reasons.length?<p key={i}>{c.application?.workflowAvailability?.[world]?.[i]} · {v.reasons.join('、')}</p>:null)}</>;
 })()}</details>
 <p>{webMessage('web.SettingsPanel.b4c445e694bd')}{configurationSourceLabel(formalConfiguration.source)}</p>
          <p>{webMessage('web.SettingsPanel.843088520f6f')}{formalConfiguration.authority ? `r${formalConfiguration.authority.revision} / c${formalConfiguration.authority.contractRevision}` : webMessage('web.SettingsPanel.7253b4ef3ca0')}</p>
          {formalConfiguration.gallery ? <p className="break-all">{webMessage('web.SettingsPanel.66c6a460a56a')}{formalConfiguration.gallery.sha256}</p> : null}
          <p>{formal.packageId}{webMessage('web.SettingsPanel.19989b76117c')}{formal.contractRevision}{webMessage('web.SettingsPanel.723b9012c938')}{formal.revision}</p>
          <p>{formal.releaseId}</p>
          <details><summary>{webMessage('web.SettingsPanel.f715ec23919e')}</summary><p>{formal.configSha256}</p></details>
          <p>{webMessage('web.SettingsPanel.eb80ac318db4')}</p>
          </SettingsSection>
          {projectAssetsEnabled() ? <SettingsSection title={webMessage('web.SettingsPanel.c3001beb0f69')} icon={Layers} grouped={false}><ConfigurationSourceSettings formal={formalConfiguration} guardConfigurationChange={guardConfigurationChange}/></SettingsSection> : null}
        </SettingsDisclosure>:null}
        {dataSource.worldId&&canUseDataSync(versionSession,dataSource.worldId)?<SettingsDisclosure title={webMessage('web.SettingsPanel.8dd597bd5d21')} icon={ShieldCheck}><SettingsSection title={webMessage('web.SettingsPanel.8dd597bd5d21')} icon={ShieldCheck}><UploadLock key={'lock-'+versionSession.principalId+sourceScope} worldId={dataSource.worldId} onDenied={()=>setVersionSession({status:'anonymous'})}/>
            <GitHubDataSyncSettings key={JSON.stringify([versionSession.principalId,versionSession.roles,sourceScope,dataSource.worldId])} worldId={dataSource.worldId} canConfigure onDenied={()=>setVersionSession({status:'anonymous'})}/>
            {projectAssetsEnabled()?<GalleryMaintenance worldId={dataSource.worldId}/>:null}</SettingsSection></SettingsDisclosure>:null}
      </div>
    </AppCard>
  );
}

export default SettingsPanel;
