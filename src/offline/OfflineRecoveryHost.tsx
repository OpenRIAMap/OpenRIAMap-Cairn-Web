import {useSyncExternalStore} from 'react';
import BlockingFullscreenModal from '@/components/Common/BlockingFullscreenModal';
import AppButton from '@/components/ui/AppButton';
import {offlineFailure,subscribeOfflineFailure,retryOfflineCache} from './recovery';
import {mapModeUrl} from './mode';
export function OfflineRecoveryHost(){
  const failure=useSyncExternalStore(subscribeOfflineFailure,offlineFailure);
  return <BlockingFullscreenModal open={Boolean(failure)}><div className="cm-modal-frame w-[min(100vw-2rem,34rem)] rounded-2xl bg-white shadow-xl">
    <header className="cm-modal-header border-b p-4"><h2 className="text-lg font-bold">离线缓存尚不可用</h2></header>
    <div className="cm-modal-body space-y-3 p-4"><p>请进入一次联网模式，完成本地缓存后再使用离线地图。</p><p>检查阶段：{failure?.stage}</p><div className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words" tabIndex={0}>{failure?.message}</div></div>
    <footer className="cm-modal-actions flex flex-wrap justify-end gap-2 border-t p-4"><AppButton className="rounded-lg border px-3 py-2" onClick={retryOfflineCache}>重试本地读取</AppButton><AppButton className="rounded-lg bg-blue-600 px-3 py-2 text-white" onClick={()=>location.assign(mapModeUrl('online'))}>进入联网模式缓存</AppButton></footer>
  </div></BlockingFullscreenModal>;
}
