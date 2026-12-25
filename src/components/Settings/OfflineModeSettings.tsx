import {webMessage} from '../../i18n/web';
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
    <p>{webMessage('web.OfflineModeSettings.9f5d1d14493c')}{isOfflineMode()?webMessage('web.OfflineModeSettings.6c352ee0b0bd'):webMessage('web.OfflineModeSettings.2c5d95a4ccf6')}</p>
    {snapshot?<><p>{webMessage('web.OfflineModeSettings.bb32654c60c7')}{snapshot.configuration.identity.revision} / c{snapshot.configuration.identity.contractRevision}</p><p>{webMessage('web.OfflineModeSettings.cf8449b65a0d')}{snapshot.enabledWorlds.join('、')} · {snapshot.scope==='world-recovery'?webMessage('web.OfflineModeSettings.a551b817f70f'):webMessage('web.OfflineModeSettings.e06384fde01f')}</p>{snapshot.unpublishedWorlds?.length?<p>{webMessage('web.OfflineModeSettings.580e705c0a45')}{snapshot.unpublishedWorlds.join('、')}</p>:null}<details className="text-xs"><summary>{webMessage('web.OfflineModeSettings.0eab17ea7821')}</summary>{snapshot.id}</details></>:<p>{webMessage('web.OfflineModeSettings.2ac55686a84b')}</p>}
    {isOfflineMode()?<a className="inline-block rounded border px-3 py-1" href={mapModeUrl('online')}>{webMessage('web.OfflineModeSettings.1a8661f38389')}</a>:<div className="flex flex-wrap gap-2"><AppButton className="rounded border px-3 py-1" onClick={()=>void navigateMapMode('offline')}>{webMessage('web.OfflineModeSettings.cba70f8127df')}</AppButton><AppButton disabled={busy} className="rounded border px-3 py-1" onClick={()=>void prepare()}>{webMessage('web.OfflineModeSettings.95e149f0a6a5')}</AppButton></div>}
    {busy&&progress?<p role="status">{progress.message} · {progress.done}/{progress.total}</p>:null}{error?<p role="alert" className="text-red-600">{error}</p>:null}
    <p className="text-xs opacity-75">{webMessage('web.OfflineModeSettings.616fffe9c95a')}</p>
  </div>;
}
