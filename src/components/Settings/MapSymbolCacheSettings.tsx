import {isOfflineMode} from '../../offline/mode';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Image, RefreshCw, Trash2 } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';
import { requestReviewConfirmation } from '@/components/Review/ReviewConfirmationHost';
import { clearSymbolResources, refreshSymbolInventory, repairSymbolResources, repairSymbolBindings, subscribeSymbolCacheStatus, symbolCacheStatus } from '@/components/Rules/rendering/symbolAssets';

export function MapSymbolCacheSettings({ world = '' }: { world?: string }) {
  const state = useSyncExternalStore(subscribeSymbolCacheStatus, () => symbolCacheStatus(world));
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  useEffect(() => { void refreshSymbolInventory(); }, [world]);
  const run = async (clear: boolean) => {
    if(isOfflineMode())return;
    if (clear && !await requestReviewConfirmation({ title: '清除地图符号缓存', message: '将清除地图图标和显示图片的本地副本。世界数据、配置和草稿保留；当前画面中的符号会在正常释放后回收。', confirmLabel: '清除地图符号缓存', cancelLabel: '取消', tone: 'orange' })) return;
    setBusy(true); setMessage('');
    try { if (clear) { await clearSymbolResources(); setMessage('已清除地图符号缓存，后台补齐已暂停。'); } else { await repairSymbolResources(); setMessage('已重新排队补齐资源。'); } }
    catch (error) { setMessage(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  };
  const label = state.error ? '本地存储不可用' : state.awaitingWorld ? '等待世界数据后确认完整资源' : state.ready ? '已就绪' : state.paused ? '已清除，待重新补齐' : state.pending ? '正在补齐' : state.required ? '部分资源未就绪' : '尚无地图资源引用';
  return <section className="space-y-3" aria-labelledby="map-symbol-cache-heading">
    <h3 id="map-symbol-cache-heading" className="flex items-center gap-2 text-sm font-medium text-gray-700"><Image className="h-4 w-4"/>地图符号资源</h3>
    <div className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm">
      <p role="status">{label}</p>
      <p>所需：{state.required} · 已缓存：{state.cached} · 等待：{state.pending}</p>
      <p>失败：{state.failed} · 无法缓存：{state.uncacheable} · 全局占用：{(state.bytes / 1048576).toFixed(2)} MiB</p>
      <p className="text-xs opacity-75">用于地图显示的图标和图片。信息卡照片不主动缓存。</p>
      <div className="flex flex-wrap gap-2">
        <AppButton disabled={busy} className="rounded border px-3 py-1" onClick={()=>{repairSymbolBindings();setMessage('已开始从本地缓存修复图片显示。');}}>修复图片显示</AppButton>
        <AppButton disabled={busy||isOfflineMode()} className="inline-flex items-center gap-1 rounded border px-3 py-1" onClick={() => void run(false)}><RefreshCw className="h-4 w-4"/>补齐资源</AppButton>
        <AppButton disabled={busy||isOfflineMode()} className="inline-flex items-center gap-1 rounded border px-3 py-1" onClick={() => void run(true)}><Trash2 className="h-4 w-4"/>清除地图符号缓存</AppButton>
      </div>
      {state.error || state.details.length ? <details><summary>未就绪详情（{state.details.length}）</summary><div className="max-h-40 overflow-auto break-all text-xs" tabIndex={0}>{state.error ? <p>{state.error}</p> : null}{state.details.map((detail, index) => <p key={index}>{detail}</p>)}</div></details> : null}
      {message ? <p role="status" className="break-words text-xs">{message}</p> : null}
    </div>
  </section>;
}
