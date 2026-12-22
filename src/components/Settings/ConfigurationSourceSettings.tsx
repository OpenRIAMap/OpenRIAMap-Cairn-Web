import {useEffect, useRef, useState} from 'react';
import {applyProjectAssetSource, configurationSourceLabel, preferredConfigurationSource, type FormalConfiguration} from '@/configRuntime/formalConfiguration';
import type {ProjectAssetSource} from '@/configRuntime/projectGallery';
import {isOfflineMode} from '@/offline/mode';
import {requestReviewConfirmation} from '@/components/Review/ReviewConfirmationHost';
import DataSourceSelectionSection from './DataSourceSelectionSection';

const sources = [
  {id: 'cos', label: 'COS', readerKind: 'configuration'},
  {id: 'web', label: 'Web 部署副本', readerKind: 'configuration'},
];
const policy = {
  defaultSourceId: 'cos', selectionMode: 'user-select', requireExplicitApply: true, automaticFallback: false,
  clearCacheOnApply: 'source-dependent', retryOnFailure: true,
} as const;

export function ConfigurationSourceSettings({formal, guardConfigurationChange}: {formal: FormalConfiguration; guardConfigurationChange?: () => Promise<boolean>}) {
  const [draft, setDraft] = useState<ProjectAssetSource>(() => formal.source ?? preferredConfigurationSource());
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{tone: 'success' | 'error' | 'info'; text: string}>();
  const controller = useRef<AbortController>();
  useEffect(() => () => controller.current?.abort(), []);
  const apply = async () => {
    if (controller.current || isOfflineMode()) return;
    const flight = controller.current = new AbortController();
    setBusy(true);
    setStatus(undefined);
    try {
      const result = await applyProjectAssetSource(draft, message => requestReviewConfirmation({
        title: '核验 Web 部署副本', message, confirmLabel: '使用 Web 部署副本', cancelLabel: '返回', tone: 'orange',
      }), {signal: flight.signal, guard: guardConfigurationChange});
      if (!flight.signal.aborted) setStatus(result
        ? {tone: 'success', text: `已使用 ${configurationSourceLabel(result.source)} r${result.identity.revision} / c${result.identity.contractRevision}。`}
        : {tone: 'info', text: '本次来源选择未应用。'});
    } catch (error) {
      if (!flight.signal.aborted) setStatus({tone: 'error', text: error instanceof Error ? error.message : String(error)});
    } finally {
      controller.current = undefined;
      if (!flight.signal.aborted) setBusy(false);
    }
  };
  return <fieldset disabled={isOfflineMode()} className="min-w-0">
    <DataSourceSelectionSection
      sources={sources} policy={policy} draftSourceId={draft} appliedSourceId={formal.source ?? configurationSourceLabel()}
      isApplying={busy} onDraftSourceIdChange={value => setDraft(value as ProjectAssetSource)} onApply={() => void apply()}
      status={busy ? {tone: 'info', text: '正在核验配置、图库和世界数据…'} : status}
      title="配置和图库读取来源" hideTitle applyLabel="应用" appliedLabel="当前已应用" defaultSuffix="（默认）"
      hint="仅切换本机读取来源，服务端继续 COS 发布。"
    />
  </fieldset>;
}
