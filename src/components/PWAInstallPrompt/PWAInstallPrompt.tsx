import {webMessage} from '../../i18n/web';
import {useState,useSyncExternalStore} from 'react';
import AppButton from '../ui/AppButton';
import BlockingFullscreenModal from '../Common/BlockingFullscreenModal';
import {currentInstallMode,installCurrentApplication,installState,subscribeInstall} from '../../offline/pwaInstall';
import {isOfflineMode} from '../../offline/mode';
export default function PWAInstallPrompt(){
  const status=useSyncExternalStore(subscribeInstall,installState),[open,setOpen]=useState(currentInstallMode),[message,setMessage]=useState('');
  return <BlockingFullscreenModal open={open}><div className="cm-modal-frame w-[min(92vw,28rem)] rounded-xl bg-white p-5 shadow-xl">
    <h2 className="cm-modal-header text-lg font-bold">{webMessage('web.PWAInstallPrompt.7a8a11ead507')}{isOfflineMode()?webMessage('web.PWAInstallPrompt.be1b4f3c6c1c'):webMessage('web.PWAInstallPrompt.296de0e31f8c')}{webMessage('web.PWAInstallPrompt.1b092fbd4877')}</h2>
    <div className="cm-modal-body space-y-3 py-4"><p>{webMessage('web.PWAInstallPrompt.33984208ab43')}{isOfflineMode()?webMessage('web.PWAInstallPrompt.be1b4f3c6c1c'):webMessage('web.PWAInstallPrompt.296de0e31f8c')}{webMessage('web.PWAInstallPrompt.6d30e6535031')}</p><p>{status==='installed'?webMessage('web.PWAInstallPrompt.ce315866fb35'):status==='available'?webMessage('web.PWAInstallPrompt.6bc6ca4ff3a2'):webMessage('web.PWAInstallPrompt.7e4caa157513')}</p>{message?<p role="status">{message}</p>:null}</div>
    <div className="cm-modal-actions flex gap-2"><AppButton className="rounded border px-3 py-2" onClick={()=>{setOpen(false);const url=new URL(location.href);url.searchParams.delete('install');history.replaceState(null,'',url);}}>{webMessage('web.PWAInstallPrompt.3fd47edce45b')}</AppButton><AppButton className="rounded border px-3 py-2 disabled:opacity-50" disabled={status!=='available'} onClick={()=>void installCurrentApplication().then(result=>setMessage(result.outcome==='accepted'?webMessage('web.PWAInstallPrompt.039f3481a77b'):webMessage('web.PWAInstallPrompt.a14d4d64da14'))).catch(error=>setMessage(String(error)))}>{webMessage('web.PWAInstallPrompt.e6ec82bbc7a7')}</AppButton></div>
  </div></BlockingFullscreenModal>;
}
