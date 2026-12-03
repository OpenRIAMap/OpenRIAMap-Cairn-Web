import {useEffect,useState} from 'react';
import AppButton from '../ui/AppButton';
import {isOfflineMode,mapModeUrl} from '../../offline/mode';
import {navigateMapMode} from '../../offline/navigation';
import {currentShellBuild} from '../../offline/appShell';
import {getOfflineSnapshot} from '../../offline/context';
import {readOfflineSnapshot,type OfflineSnapshot} from '../../offline/snapshotStore';
import {prepareOfflineBundle,type OfflinePreparationProgress} from '../../offline/prepare';
export function OfflineModeSettings(){
  const [snapshot,setSnapshot]=useState<OfflineSnapshot|undefined>(getOfflineSnapshot()),[busy,setBusy]=useState(false),[progress,setProgress]=useState<OfflinePreparationProgress>(),[error,setError]=useState('');
  useEffect(()=>{
    if(isOfflineMode())return;
    let disposed=false;const read=()=>void readOfflineSnapshot(currentShellBuild()).then(value=>{if(!disposed)setSnapshot(value);}).catch(error=>{if(!disposed)setError(String(error));});
    read();window.addEventListener('cairn-offline-prepared',read);return()=>{disposed=true;window.removeEventListener('cairn-offline-prepared',read);};
  },[]);
  const prepare=async()=>{setBusy(true);setError('');try{setSnapshot(await prepareOfflineBundle(setProgress));}catch(error){setError(String(error));}finally{setBusy(false);}};
  return <div className="space-y-2 break-words text-sm">
    <p>当前模式：{isOfflineMode()?'离线模式':'联网模式'}</p>
    {snapshot?<><p>本地配置：r{snapshot.configuration.identity.revision} / c{snapshot.configuration.identity.contractRevision}</p><p>可离线世界：{snapshot.enabledWorlds.join('、')} · {snapshot.scope==='world-recovery'?'单世界恢复缓存':'全部已发布世界'}</p>{snapshot.unpublishedWorlds?.length?<p>尚无正式数据，未覆盖离线：{snapshot.unpublishedWorlds.join('、')}</p>:null}<details className="text-xs"><summary>快照身份</summary>{snapshot.id}</details></>:<p>尚无完整快照；进入离线模式时会先核验现有本地缓存。</p>}
    {isOfflineMode()?<a className="inline-block rounded border px-3 py-1" href={mapModeUrl('online')}>返回联网模式</a>:<div className="flex flex-wrap gap-2"><AppButton className="rounded border px-3 py-1" onClick={()=>void navigateMapMode('offline')}>进入离线模式</AppButton><AppButton disabled={busy} className="rounded border px-3 py-1" onClick={()=>void prepare()}>准备完整离线缓存</AppButton></div>}
    {busy&&progress?<p role="status">{progress.message} · {progress.done}/{progress.total}</p>:null}{error?<p role="alert" className="text-red-600">{error}</p>:null}
    <p className="text-xs opacity-75">离线模式使用本地配置、要素和地图符号；底图瓦片与信息卡照片仍尝试联网读取。</p>
  </div>;
}
