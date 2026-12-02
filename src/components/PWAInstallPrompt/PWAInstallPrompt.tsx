import {useState,useSyncExternalStore} from 'react';
import AppButton from '../ui/AppButton';
import BlockingFullscreenModal from '../Common/BlockingFullscreenModal';
import {currentInstallMode,installCurrentApplication,installState,subscribeInstall} from '../../offline/pwaInstall';
import {isOfflineMode} from '../../offline/mode';
export default function PWAInstallPrompt(){
  const status=useSyncExternalStore(subscribeInstall,installState),[open,setOpen]=useState(currentInstallMode),[message,setMessage]=useState('');
  return <BlockingFullscreenModal open={open}><div className="cm-modal-frame w-[min(92vw,28rem)] rounded-xl bg-white p-5 shadow-xl">
    <h2 className="cm-modal-header text-lg font-bold">添加{isOfflineMode()?'离线':'正常'}应用到桌面</h2>
    <div className="cm-modal-body space-y-3 py-4"><p>这是独立的{isOfflineMode()?'离线':'正常'}应用入口，浏览器决定是否允许安装。</p><p>{status==='installed'?'浏览器已报告安装完成。':status==='available'?'浏览器安装请求已就绪。':'浏览器未提供安装请求，或此入口已经安装。可检查浏览器菜单中的“安装应用/添加到主屏幕”；Firefox 桌面版可使用书签。'}</p>{message?<p role="status">{message}</p>:null}</div>
    <div className="cm-modal-actions flex gap-2"><AppButton className="rounded border px-3 py-2" onClick={()=>{setOpen(false);const url=new URL(location.href);url.searchParams.delete('install');history.replaceState(null,'',url);}}>关闭</AppButton><AppButton className="rounded border px-3 py-2 disabled:opacity-50" disabled={status!=='available'} onClick={()=>void installCurrentApplication().then(result=>setMessage(result.outcome==='accepted'?'已接受安装请求，等待浏览器完成。':'已取消安装，可稍后从设置中重新打开入口。')).catch(error=>setMessage(String(error)))}>安装此应用</AppButton></div>
  </div></BlockingFullscreenModal>;
}
