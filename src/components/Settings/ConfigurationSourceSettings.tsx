import {webMessage} from '../../i18n/web';
import {useEffect, useRef, useState} from 'react';
import {applyProjectAssetSource, configurationSourceLabel, preferredConfigurationSource, type FormalConfiguration} from '@/configRuntime/formalConfiguration';
import type {ProjectAssetSource} from '@/configRuntime/projectGallery';
import {isOfflineMode} from '@/offline/mode';
import {requestReviewConfirmation} from '@/components/Review/ReviewConfirmationHost';
import DataSourceSelectionSection from './DataSourceSelectionSection';

const sources = [
  {id: 'cos', label: 'COS', readerKind: 'configuration'},
  {id: 'web', label: webMessage('web.ConfigurationSourceSettings.361add30e03e'), readerKind: 'configuration'},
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
        title: webMessage('web.ConfigurationSourceSettings.39c850cc2d84'), message, confirmLabel: webMessage('web.ConfigurationSourceSettings.99e7e3e0cdeb'), cancelLabel: webMessage('web.ConfigurationSourceSettings.572cf45ba436'), tone: 'orange',
      }), {signal: flight.signal, guard: guardConfigurationChange});
      if (!flight.signal.aborted) setStatus(result
        ? {tone: 'success', text: webMessage('web.ConfigurationSourceSettings.863cabc905a0',{value0:String(configurationSourceLabel(result.source)),value1:String(result.identity.revision),value2:String(result.identity.contractRevision)})}
        : {tone: 'info', text: webMessage('web.ConfigurationSourceSettings.7d87490123f6')});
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
      status={busy ? {tone: 'info', text: webMessage('web.ConfigurationSourceSettings.8c73563ed3a6')} : status}
      title={webMessage('web.ConfigurationSourceSettings.c3001beb0f69')} hideTitle applyLabel="应用" appliedLabel="当前已应用" defaultSuffix="（默认）"
      hint={webMessage('web.ConfigurationSourceSettings.b19649abe71d')}
    />
  </fieldset>;
}
