const delays=[2000,10000,30000,60000,300000];
const failures=new Map<string,{count:number;nextAt:number}>();
let inFlight=0;
const queue:Array<()=>void>=[];
function drain(){while(inFlight<4&&queue.length)queue.shift()!();}
/** Visible-demand network exception for tiles/card-only images. URLs (including
 * signatures) are used unchanged. No Cache Storage or map-symbol store writes. */
export function requestOfflineVisibleImage(image:HTMLImageElement,url:string,onLoad:()=>void,onError:(error:Error)=>void,visible=()=>true):()=>void{
  let cancelled=false,queued=false,started=false,release:(()=>void)|undefined,timer:ReturnType<typeof setTimeout>|undefined;
  const cleanAttempt=()=>{if(timer)clearTimeout(timer);timer=undefined;image.onload=image.onerror=null;release?.();release=undefined;};
  const retry=()=>{
    if(cancelled)return;
    const state=failures.get(url),wait=Math.max(0,(state?.nextAt??0)-Date.now());
    timer=setTimeout(attempt,Math.max(wait,document.hidden||!visible()?2000:0));
  };
  const failed=()=>{
    if(cancelled)return;cleanAttempt();
    const count=(failures.get(url)?.count??0)+1,delay=delays[Math.min(count-1,delays.length-1)];
    failures.set(url,{count,nextAt:Date.now()+delay+Math.round(delay*.08*Math.random())});
    if(failures.size>2048)failures.delete(failures.keys().next().value!);
    onError(Error('图片暂不可用，等待退避重试'));retry();
  };
  const start=()=>{
    queued=false;if(cancelled)return;
    if(document.hidden||!visible()){retry();return;}
    inFlight++;let released=false;release=()=>{if(released)return;released=true;inFlight--;queueMicrotask(drain);};
    image.onload=()=>{if(cancelled)return;cleanAttempt();failures.delete(url);onLoad();};
    image.onerror=failed;timer=setTimeout(failed,20000);started=true;image.src=url;
  };
  const attempt=()=>{
    timer=undefined;if(cancelled||queued)return;
    if(document.hidden||!visible()||(failures.get(url)?.nextAt??0)>Date.now()){retry();return;}
    queued=true;queue.push(start);drain();
  };
  queueMicrotask(attempt);
  return()=>{cancelled=true;cleanAttempt();const index=queue.indexOf(start);if(index>=0)queue.splice(index,1);if(started)image.removeAttribute('src');};
}
