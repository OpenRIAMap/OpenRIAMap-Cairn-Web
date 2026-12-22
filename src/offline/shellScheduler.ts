import {useLoadingStore} from '../store/loadingStore';
import {currentShellBuild,prepareApplicationShell,registerMapServiceWorker} from './appShell';
import {SHELL_LIMITS,ShellPause,shellForegroundActive,shellCanRetry,shellFailureKey} from './shellTransfer';
let status='应用代码等待首轮地图就绪后后台补齐。';
const listeners=new Set<()=>void>();
export const shellBackgroundStatus=()=>status;
export const subscribeShellBackground=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};

export const shellMapReady=()=>{
  const state=useLoadingStore.getState();
  return state.configurationStatus==='ready'&&state.initialized&&!state.isLoading&&!state.stages.some(stage=>stage.status==='error');
};
/** Page-scoped: an event can resume a failed round, but no recurring retry timer. */
export function scheduleBackgroundShell(onStatus:(message:string,important?:boolean)=>void){
  let timer:ReturnType<typeof setTimeout>|undefined,running:AbortController|undefined,finished=false,disposed=false,lastRound=0,blocked=false;
  const failures=new Map<string,number>();
  const report=(message:string,important=false)=>{status=message;for(const listener of listeners)listener();onStatus(important?message:'',important);};
  const eligible=()=>!disposed&&!finished&&!blocked&&!document.hidden&&navigator.onLine&&shellMapReady()&&Boolean(currentShellBuild());
  const stopTimer=()=>{if(timer)clearTimeout(timer);timer=undefined;};
  const schedule=()=>{
    if(!eligible()){stopTimer();return;}
    if(timer||running)return;
    timer=setTimeout(()=>{
      timer=undefined;
      if(!eligible())return;
      // Use an idle slot when available; timeout prevents starvation by live tiles/players.
      if('requestIdleCallback' in window)window.requestIdleCallback(()=>{void run();},{timeout:2500});else void run();
    },Math.max(7500,lastRound?SHELL_LIMITS.cooldown-(Date.now()-lastRound):0));
  };
  const run=async()=>{
    if(!eligible()||running||shellForegroundActive())return;
    const controller=new AbortController();running=controller;lastRound=Date.now();
    try{
      report('首轮地图已就绪，正在后台核验并补齐应用代码。');
      await registerMapServiceWorker();controller.signal.throwIfAborted();
      await prepareApplicationShell(undefined,'core',controller.signal,{background:true});
      if(!controller.signal.aborted){finished=true;report('当前版本的核心代码缓存已核验；完整离线准备仍单独核验。');}
    }catch(error){
      if(disposed||controller.signal.aborted)return;
      if(error instanceof ShellPause){report('应用代码后台待续跑；已校验文件保留。');return;}
      const key=shellFailureKey(error),count=(failures.get(key)??0)+1;failures.set(key,count);
      blocked=!shellCanRetry(error)||count>=SHELL_LIMITS.maxRounds;
      report((blocked?'应用代码尚未完成离线缓存，可在设置中手动补齐；联网地图可继续使用。':'应用代码后台补齐暂缓，网络恢复或返回页面后再尝试；联网地图可继续使用。')+' '+String(error),blocked);
    }finally{if(running===controller)running=undefined;}
  };
  const changed=()=>{
    if(!eligible()){stopTimer();running?.abort(new DOMException('首图状态变化，后台代码补齐暂缓','AbortError'));}
    else schedule();
  };
  const manual=()=>{blocked=false;finished=false;failures.clear();lastRound=0;schedule();};
  const unsubscribe=useLoadingStore.subscribe(changed);
  document.addEventListener('visibilitychange',changed);window.addEventListener('online',changed);window.addEventListener('offline',changed);window.addEventListener('focus',changed);window.addEventListener('cairn-shell-retry',manual);window.addEventListener('cairn-shell-foreground-idle',changed);
  schedule();
  return()=>{disposed=true;stopTimer();running?.abort(new DOMException('后台代码补齐订阅已关闭','AbortError'));unsubscribe();document.removeEventListener('visibilitychange',changed);window.removeEventListener('online',changed);window.removeEventListener('offline',changed);window.removeEventListener('focus',changed);window.removeEventListener('cairn-shell-retry',manual);window.removeEventListener('cairn-shell-foreground-idle',changed);};
}
