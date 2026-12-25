import {webMessage} from '../i18n/web';
/** Code-only deadlines. Configuration, world and symbol loaders keep their own policies. */
export const SHELL_LIMITS={manifest:20000,headers:20000,idle:20000,attempt:60000,file:90000,soft:90000,background:180000,explicit:300000,cooldown:30000,maxRounds:3} as const;
export class ShellTransferError extends Error {
  constructor(message:string,readonly retryable=false,readonly retryAfter=0){super(message);this.name='ShellTransferError';}
}
export class ShellPause extends Error { constructor(message:string){super(message);this.name='ShellPause';} }
const deadlines=new WeakMap<AbortSignal,{until:number;stop:()=>void}>();
export function checkShellSignal(signal:AbortSignal){const deadline=deadlines.get(signal);if(deadline&&Date.now()>=deadline.until)deadline.stop();signal.throwIfAborted();}
export function abortableShell<T>(task:Promise<T>,signal:AbortSignal):Promise<T>{
  return new Promise((resolve,reject)=>{
    const stop=()=>{signal.removeEventListener('abort',stop);reject(signal.reason);};
    signal.addEventListener('abort',stop,{once:true});
    task.then(value=>{signal.removeEventListener('abort',stop);try{checkShellSignal(signal);resolve(value);}catch(error){reject(error);}},error=>{signal.removeEventListener('abort',stop);reject(error);});
    if(signal.aborted)stop();
  });
}
export function shellDeadline(ms:number,parent?:AbortSignal){
  const controller=new AbortController(),stop=()=>controller.abort(new DOMException('应用代码缓存阶段超时，可稍后继续。','TimeoutError'));
  const until=Math.min(Date.now()+ms,parent?deadlines.get(parent)?.until??Infinity:Infinity),timer=setTimeout(stop,Math.max(0,until-Date.now()));
  const signal=parent?AbortSignal.any([parent,controller.signal]):controller.signal;
  deadlines.set(signal,{until,stop});
  return {signal,close:()=>clearTimeout(timer),cancel:()=>controller.abort(new DOMException('本轮代码准备已结束','AbortError'))};
}
export async function shellWait(ms:number,signal:AbortSignal){
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{await abortableShell(new Promise<void>(resolve=>{timer=setTimeout(resolve,ms);}),signal);}finally{if(timer)clearTimeout(timer);}
}
export const shellRetryDelay=(error:unknown)=>error instanceof ShellTransferError?Math.max(5000,error.retryAfter||5000):5000;
export const shellCanRetry=(error:unknown)=>error instanceof ShellTransferError?error.retryable:error instanceof DOMException&&error.name==='TimeoutError';
export const shellFailureKey=(error:unknown)=>typeof error==='object'&&error!==null&&'shellResource' in error?String(error.shellResource):'manifest';
export const shellForegroundActive=()=>foreground>0;
function retryAfter(value:string|null){if(!value)return 0;const seconds=Number(value);return Number.isFinite(seconds)?Math.max(0,seconds*1000):Math.max(0,Date.parse(value)-Date.now());}
/** Headers, no-progress and attempt timers all abort the actual fetch/reader. */
export async function retrieveShell(url:string,cache:RequestCache,signal:AbortSignal):Promise<Response>{
  const attempt=shellDeadline(SHELL_LIMITS.attempt,signal),request=new AbortController();
  const combined=AbortSignal.any([attempt.signal,request.signal]);
  let timer=setTimeout(()=>request.abort(new DOMException('应用代码响应头等待超时','TimeoutError')),SHELL_LIMITS.headers);
  let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  try{
    const response=await abortableShell(fetch(url,{cache,signal:combined}),combined);
    clearTimeout(timer);
    if(!response.ok)throw new ShellTransferError(`应用代码 HTTP ${response.status}：${url}`,[408,425,429,500,502,503,504].includes(response.status),retryAfter(response.headers.get('retry-after')));
    const parts:Uint8Array[]=[],limit=20*1048576;let length=0;
    reader=response.body?.getReader();
    if(!reader)throw new ShellTransferError(webMessage('web.shellTransfer.cf8a3e7c9080')+url,true);
    for(;;){
      checkShellSignal(attempt.signal);
      timer=setTimeout(()=>request.abort(new DOMException('应用代码正文长时间没有进展','TimeoutError')),SHELL_LIMITS.idle);
      const chunk=await abortableShell(reader.read(),combined);clearTimeout(timer);
      if(chunk.done)break;
      length+=chunk.value.byteLength;if(length>limit)throw new ShellTransferError(webMessage('web.shellTransfer.148eadc36eb4')+url);
      parts.push(chunk.value);
    }
    const bytes=new Uint8Array(length);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}
    checkShellSignal(attempt.signal);return new Response(bytes,{status:response.status,headers:response.headers});
  }catch(error){
    if(signal.aborted)throw signal.reason;
    if(error instanceof ShellTransferError)throw error;
    throw new ShellTransferError(webMessage('web.shellTransfer.cc5b61d95cd4')+url+' · '+String(error),true);
  }finally{clearTimeout(timer);attempt.close();if(reader)void reader.cancel().catch(()=>{});}
}

type Flight={promise:Promise<void>;controller:AbortController;subscribers:number};
const flights=new Map<string,Flight>();
let active=0,foreground=0;
const waiting:Array<()=>void>=[];
function drain(){for(const wake of [...waiting]){if(active>=(foreground?2:1))break;waiting.splice(waiting.indexOf(wake),1);active++;wake();}}
export function foregroundShell(){foreground++;drain();return()=>{foreground--;drain();if(!foreground&&typeof window!=='undefined')window.dispatchEvent(new Event('cairn-shell-foreground-idle'));};}
async function slot(signal:AbortSignal){
  let started=false;
  const waitingFor=new Promise<void>(resolve=>{const wake=()=>{started=true;resolve();};waiting.push(wake);drain();signal.addEventListener('abort',()=>{const i=waiting.indexOf(wake);if(i>=0)waiting.splice(i,1);},{once:true});});
  try{await abortableShell(waitingFor,signal);}catch(error){if(started){active--;drain();}throw error;}
  return()=>{active--;drain();};
}
/** Each caller owns its cancellation; the shared transfer stops only without subscribers. */
export async function sharedShellFile(key:string,run:(signal:AbortSignal)=>Promise<void>,signal:AbortSignal){
  signal.throwIfAborted();
  let flight=flights.get(key);
  if(!flight||flight.controller.signal.aborted){
    const controller=new AbortController();
    flight={controller,subscribers:0,promise:Promise.resolve()};
    const owned=flight;
    owned.promise=(async()=>{
      const budget=shellDeadline(SHELL_LIMITS.file,controller.signal);
      let release:(()=>void)|undefined;
      try{
        release=await slot(budget.signal);
        const task=typeof navigator!=='undefined'&&navigator.locks?navigator.locks.request('cairn-shell:'+key,{signal:budget.signal},()=>run(budget.signal)):run(budget.signal);
        await abortableShell(task,budget.signal);
      }
      catch(error){if(error instanceof Error)Object.assign(error,{shellResource:key});throw error;}
      finally{budget.close();release?.();}
    })().finally(()=>{if(flights.get(key)===owned)flights.delete(key);});
    flights.set(key,owned);
  }
  flight.subscribers++;
  try{await abortableShell(flight.promise,signal);}finally{if(--flight.subscribers===0)flight.controller.abort(new DOMException('代码缓存任务已无订阅者','AbortError'));}
}
