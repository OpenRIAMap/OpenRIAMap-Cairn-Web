import {webMessage} from '../../i18n/web';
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
    <p>{webMessage('web.PwaSettings.a3264678b7f4')}</p>
    {(['online','offline'] as const).map(mode=><div key={mode} className="space-y-2">
      <label className="flex items-center justify-between gap-2"><span>{mode==='online'?webMessage('web.PwaSettings.bf89f72de4b7'):webMessage('web.PwaSettings.e2fd970f946b')}</span><input type="checkbox" role="switch" disabled={busy||isOfflineMode()} checked={enabled[mode]} onChange={event=>void toggle(mode,event.target.checked)}/></label>
      {enabled[mode]&&(mode==='online'||ready)?<a className="inline-block rounded border px-3 py-1" href={installPageUrl(mode)}>{webMessage('web.PwaSettings.c771248e511f')}{mode==='online'?webMessage('web.PwaSettings.296de0e31f8c'):webMessage('web.PwaSettings.be1b4f3c6c1c')}{webMessage('web.PwaSettings.93809f72966d')}</a>:null}
    </div>)}
    {busy&&progress?<div role="status"><p>{progress.message} · {progress.done}/{progress.total}</p><button className="rounded border px-3 py-1" onClick={cancelOfflinePreparation}>{webMessage('web.PwaSettings.cf98b1208cf1')}</button></div>:null}
    {error?<p role={cancelled?"status":"alert"} className={"break-words "+(cancelled?"text-slate-600":"text-red-600")}>{error}</p>:null}
    {snapshot?<div className="text-xs"><p>{webMessage('web.PwaSettings.2e11f89b1003')}{snapshot.enabledWorlds.map(id=>getApplicationSettings().worlds.find(w=>w.id===id)?.label.zh??id).join('、')}</p><p>{webMessage('web.PwaSettings.b5dd0daa28ea')}{allFixedIconIds().length}{webMessage('web.PwaSettings.c748da2932d7')}{snapshot.symbols.filter(row=>row.key.startsWith('image:')).length}{webMessage('web.PwaSettings.f9d529eacdf3')}</p>{snapshot.unpublishedWorlds?.length?<p>{webMessage('web.PwaSettings.1b339c887ad0')}{snapshot.unpublishedWorlds.join('、')}</p>:null}</div>:null}
    <p role="status">{ready?webMessage('web.PwaSettings.c1b7312be3d5'):snapshot?webMessage('web.PwaSettings.c0dabc6199aa'):webMessage('web.PwaSettings.5e5bbe1fd5fb')}</p>
    {!isOfflineMode()?<p className="break-words text-xs opacity-75" role="status">{codeStatus}</p>:null}
    {ready&&!isOfflineMode()?<a className="inline-block rounded border px-3 py-1" href={mapModeUrl('offline')}>{webMessage('web.PwaSettings.42a1cdd9d1c8')}</a>:null}
    {!isOfflineMode()?<AppButton disabled={busy} className="rounded border px-3 py-1" onClick={()=>void toggle('offline',true,true)}>{webMessage('web.PwaSettings.f35272fa8d9c')}</AppButton>:<a className="underline" href={mapModeUrl('online')}>{webMessage('web.PwaSettings.5f70cc74a111')}</a>}
    <p className="text-xs opacity-75">{webMessage('web.PwaSettings.8ba17b1ccaa3')}</p>
  </div>;
}
