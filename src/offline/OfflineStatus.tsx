import {webMessage} from '../i18n/web';
import {useEffect,useState} from 'react';
import {isOfflineMode,mapModeUrl} from './mode';
import {getOfflineSnapshot} from './context';
import {scheduleBackgroundShell} from './shellScheduler';
import {subscribeSymbolCacheStatus,refreshSymbolInventory} from '../components/Rules/rendering/symbolAssets';
import {readStoredSymbolVersions} from '../components/Rules/rendering/symbolAssetStore';
import {reportOfflineIntegrityLoss} from './recovery';
export function OfflineStatus(){
  const [message,setMessage]=useState('');
  useEffect(()=>{
    if(!isOfflineMode()){
      return scheduleBackgroundShell(setMessage);
    }
    let disposed=false,checking=false;
    const check=async()=>{
      if(checking||document.hidden)return;checking=true;
      try{const refs=getOfflineSnapshot()?.symbols??[];for(let i=0;i<refs.length;i+=64){if((await readStoredSymbolVersions(refs.slice(i,i+64))).some(row=>!row)){if(!disposed)reportOfflineIntegrityLoss('本地地图符号缓存已被清除，请进入联网模式重新缓存。');break;}}}
      finally{checking=false;}
    };
    // A storage clear in another tab must not be advertised as ready forever.
    const unsubscribe=subscribeSymbolCacheStatus(()=>{void check();}),timer=setInterval(()=>{void refreshSymbolInventory();void check();},60000);
    window.addEventListener('focus',check);return()=>{disposed=true;unsubscribe();clearInterval(timer);window.removeEventListener('focus',check);};
  },[]);
  const snapshot=getOfflineSnapshot();
  if(isOfflineMode())return <div role="status" className="fixed left-1/2 top-2 z-[14000] max-w-[90vw] -translate-x-1/2 rounded bg-slate-900 px-3 py-1 text-xs text-white shadow">{webMessage('web.OfflineStatus.21e4fa4f54e1')}{snapshot?.scope==='world-recovery'?webMessage('web.OfflineStatus.760a6c6f245a'):webMessage('web.OfflineStatus.b6a7ee9572b3')}<a className="ml-3 underline" href={mapModeUrl('online')}>{webMessage('web.OfflineStatus.d1c5377ad2bb')}</a></div>;
  return message?<div role="status" className="fixed bottom-2 left-2 z-[14000] max-w-sm rounded border bg-white p-2 text-xs">{message}<button className="ml-2 underline" onClick={()=>setMessage('')}>{webMessage('web.OfflineStatus.3fd47edce45b')}</button></div>:null;
}
