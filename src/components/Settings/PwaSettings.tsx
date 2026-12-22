import {getOfflineSnapshot} from '../../offline/context';
import {useEffect,useState} from 'react';
import AppButton from '../ui/AppButton';
import {isOfflineMode,mapModeUrl} from '../../offline/mode';
import {prepareOfflineBundle,cancelOfflinePreparation,type OfflinePreparationProgress} from '../../offline/prepare';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {allFixedIconIds} from '@/configStudio/pointSymbol';
import {currentShellBuild} from '../../offline/appShell';
import {readOfflineSnapshot,type OfflineSnapshot} from '../../offline/snapshotStore';
import {installPageUrl} from '../../offline/pwaInstall';
import {shellBackgroundStatus,subscribeShellBackground} from '../../offline/shellScheduler';

export function PwaSettings(){
  const [codeStatus,setCodeStatus]=useState(shellBackgroundStatus);
  useEffect(()=>subscribeShellBackground(()=>setCodeStatus(shellBackgroundStatus())),[]);
  const [snapshot,setSnapshot]=useState<OfflineSnapshot>(),[busy,setBusy]=useState(false),[progress,setProgress]=useState<OfflinePreparationProgress>(),[error,setError]=useState(''),[cancelled,setCancelled]=useState(false);
  const [enabled,setEnabled]=useState(()=>({online:localStorage.getItem('cairn-pwa-online')==='1',offline:localStorage.getItem('cairn-pwa-offline')==='1'}));
  useEffect(()=>{if(isOfflineMode()){setSnapshot(getOfflineSnapshot());return;}let active=true;const read=()=>void readOfflineSnapshot(currentShellBuild()).then(value=>{if(active)setSnapshot(value);}).catch(()=>{});read();window.addEventListener('cairn-offline-prepared',read);return()=>{active=false;window.removeEventListener('cairn-offline-prepared',read);};},[]);
  const toggle=async(mode:'online'|'offline',value:boolean,refresh=false)=>{
    if(isOfflineMode())return;
    if(!value){localStorage.removeItem('cairn-pwa-'+mode);setEnabled(old=>({...old,[mode]:false}));return;}
    if(mode==='online'){
      localStorage.setItem('cairn-pwa-online','1');setEnabled(old=>({...old,online:true}));setError('');return;
    }
    setBusy(true);setError('');setCancelled(false);try{
      const result=await prepareOfflineBundle(setProgress,{refresh});setSnapshot(result);localStorage.setItem('cairn-pwa-'+mode,'1');setEnabled(old=>({...old,[mode]:true}));
    }catch(error){setCancelled(error instanceof DOMException&&error.name==='AbortError'&&error.message.startsWith('已取消'));setError(String(error));}finally{setBusy(false);}
  };
  const ready=snapshot?.scope!=='world-recovery'&&Boolean(snapshot);
  return <div className="space-y-3 text-sm">
    <p>正常应用可直接进入安装页。离线应用需先完成配置、已启用世界、代码及地图符号缓存。关闭开关保留缓存和已安装应用。</p>
    {(['online','offline'] as const).map(mode=><div key={mode} className="space-y-2">
      <label className="flex items-center justify-between gap-2"><span>{mode==='online'?'将正常应用添加到桌面':'将离线应用添加到桌面'}</span><input type="checkbox" role="switch" disabled={busy||isOfflineMode()} checked={enabled[mode]} onChange={event=>void toggle(mode,event.target.checked)}/></label>
      {enabled[mode]&&(mode==='online'||ready)?<a className="inline-block rounded border px-3 py-1" href={installPageUrl(mode)}>打开{mode==='online'?'正常':'离线'}应用安装页</a>:null}
    </div>)}
    {busy&&progress?<div role="status"><p>{progress.message} · {progress.done}/{progress.total}</p><button className="rounded border px-3 py-1" onClick={cancelOfflinePreparation}>取消准备</button></div>:null}
    {error?<p role={cancelled?"status":"alert"} className={"break-words "+(cancelled?"text-slate-600":"text-red-600")}>{error}</p>:null}
    {snapshot?<div className="text-xs"><p>已缓存世界：{snapshot.enabledWorlds.map(id=>getApplicationSettings().worlds.find(w=>w.id===id)?.label.zh??id).join('、')}</p><p>固定图库：{allFixedIconIds().length} 项 · 地图显示图片：{snapshot.symbols.filter(row=>row.key.startsWith('image:')).length} 项</p>{snapshot.unpublishedWorlds?.length?<p>尚未发布（已缓存空世界状态）：{snapshot.unpublishedWorlds.join('、')}</p>:null}</div>:null}
    <p role="status">{ready?'已保存完整快照；启动时将重新核验资源':snapshot?'当前仅有单世界恢复快照':'尚未准备完整离线缓存'}</p>
    {!isOfflineMode()?<p className="break-words text-xs opacity-75" role="status">{codeStatus}</p>:null}
    {ready&&!isOfflineMode()?<a className="inline-block rounded border px-3 py-1" href={mapModeUrl('offline')}>启用离线模式</a>:null}
    {!isOfflineMode()?<AppButton disabled={busy} className="rounded border px-3 py-1" onClick={()=>void toggle('offline',true,true)}>检查更新并补齐完整缓存</AppButton>:<a className="underline" href={mapModeUrl('online')}>进入联网模式缓存</a>}
    <p className="text-xs opacity-75">浏览器是否允许安装由其自身决定。Firefox 桌面版等未提供安装请求时，可使用书签；缓存完成不代表已经安装。</p>
  </div>;
}
