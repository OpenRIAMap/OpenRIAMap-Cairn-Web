import {webMessage} from '../../i18n/web';
import {isOfflineMode} from '../../offline/mode';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Image, RefreshCw, Trash2 } from 'lucide-react';
import {SettingsSection} from './SettingsSection';
import AppButton from '@/components/ui/AppButton';
import { requestReviewConfirmation } from '@/components/Review/ReviewConfirmationHost';
import { clearSymbolResources, refreshSymbolInventory, repairSymbolResources, repairSymbolBindings, subscribeSymbolCacheStatus, symbolCacheStatus } from '@/components/Rules/rendering/symbolAssets';

export function MapSymbolCacheSettings({ world = '' }: { world?: string }) {
  const state = useSyncExternalStore(subscribeSymbolCacheStatus, () => symbolCacheStatus(world));
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  useEffect(() => { void refreshSymbolInventory(); }, [world]);
  const run = async (clear: boolean) => {
    if(isOfflineMode())return;
    if (clear && !await requestReviewConfirmation({ title: webMessage('web.MapSymbolCacheSettings.9df1c02aa232'), message: webMessage('web.MapSymbolCacheSettings.524bcb4cd9a2'), confirmLabel: webMessage('web.MapSymbolCacheSettings.9df1c02aa232'), cancelLabel: webMessage('web.MapSymbolCacheSettings.2cd0f3be8738'), tone: 'orange' })) return;
    setBusy(true); setMessage('');
    try { if (clear) { await clearSymbolResources(); setMessage(webMessage('web.MapSymbolCacheSettings.e8796123b8ae')); } else { await repairSymbolResources(); setMessage(webMessage('web.MapSymbolCacheSettings.e4c3d8d03721')); } }
    catch (error) { setMessage(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  };
  const label = state.error ? webMessage('web.MapSymbolCacheSettings.aac6ef498a33') : state.awaitingWorld ? webMessage('web.MapSymbolCacheSettings.9810f3c2792c') : state.ready ? webMessage('web.MapSymbolCacheSettings.ab27f80d046f') : state.paused ? webMessage('web.MapSymbolCacheSettings.2da8362fd932') : state.pending ? webMessage('web.MapSymbolCacheSettings.ee1c3f1807a7') : state.required ? webMessage('web.MapSymbolCacheSettings.4ed415b473e5') : webMessage('web.MapSymbolCacheSettings.7a2b8db1b8e9');
  return <SettingsSection title={webMessage('web.MapSymbolCacheSettings.947ed0975c77')} icon={Image}>
      <p role="status">{label}</p>
      <p>{webMessage('web.MapSymbolCacheSettings.2ca6ed9d9991')}{state.required}{webMessage('web.MapSymbolCacheSettings.8cd8fcbd8b40')}{state.cached}{webMessage('web.MapSymbolCacheSettings.1642b0c59acd')}{state.pending}</p>
      <p>{webMessage('web.MapSymbolCacheSettings.09a4e5504e48')}{state.failed}{webMessage('web.MapSymbolCacheSettings.5b57e6393b5d')}{state.uncacheable}{webMessage('web.MapSymbolCacheSettings.03eb0593318b')}{(state.bytes / 1048576).toFixed(2)}{webMessage('web.MapSymbolCacheSettings.0244ea98d1f0')}</p>
      <p className="text-xs opacity-75">{webMessage('web.MapSymbolCacheSettings.a41fad8609f9')}</p>
      <div className="flex flex-wrap gap-2">
        <AppButton disabled={busy} className="rounded border px-3 py-1" onClick={()=>{repairSymbolBindings();setMessage(webMessage('web.MapSymbolCacheSettings.4ef5245fe0c5'));}}>{webMessage('web.MapSymbolCacheSettings.7641ec49e13e')}</AppButton>
        <AppButton disabled={busy||isOfflineMode()} className="inline-flex items-center gap-1 rounded border px-3 py-1" onClick={() => void run(false)}><RefreshCw className="h-4 w-4"/>{webMessage('web.MapSymbolCacheSettings.6edfcf9425e2')}</AppButton>
        <AppButton disabled={busy||isOfflineMode()} className="inline-flex items-center gap-1 rounded border px-3 py-1" onClick={() => void run(true)}><Trash2 className="h-4 w-4"/>{webMessage('web.MapSymbolCacheSettings.9df1c02aa232')}</AppButton>
      </div>
      {state.error || state.details.length ? <details><summary>{webMessage('web.MapSymbolCacheSettings.c7cc252d1845')}{state.details.length}）</summary><div className="max-h-40 overflow-auto break-all text-xs" tabIndex={0}>{state.error ? <p>{state.error}</p> : null}{state.details.map((detail, index) => <p key={index}>{detail}</p>)}</div></details> : null}
      {message ? <p role="status" className="break-words text-xs">{message}</p> : null}
  </SettingsSection>;
}
