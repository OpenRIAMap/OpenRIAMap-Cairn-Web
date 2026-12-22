import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {prepareApplicationShell,verifyApplicationShell,SHELL_CACHE_PREFIX,type ShellManifest} from '../../src/offline/appShell';
import {retrieveShell,sharedShellFile,ShellTransferError,shellCanRetry,shellRetryDelay,SHELL_LIMITS} from '../../src/offline/shellTransfer';
import {scheduleBackgroundShell,shellBackgroundStatus} from '../../src/offline/shellScheduler';
import {useLoadingStore} from '../../src/store/loadingStore';
const nativeTimeout=globalThis.setTimeout;

const hash=async(text:string)=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))).toString('hex');
const bodies=new Map([['/assets/core.js','export const core=1;'],['/assets/lazy.js','export const lazy=2;']]);
const buildId='test-shell-build',manifest:ShellManifest={schemaVersion:'cairnmap.offline-shell.v1',buildId,coreFiles:['/assets/core.js'],files:await Promise.all([...bodies].map(async([url,body])=>({url,byteLength:body.length,sha256:await hash(body)})))};
Object.assign(globalThis,{document:{querySelector:()=>({content:buildId})}});
const disk=new Map<string,Response>(),writes=new Map<string,number>(),requests:Array<[string,RequestCache|undefined]>=[];
Object.assign(globalThis,{caches:{open:async(name:string)=>{
  assert.equal(name,SHELL_CACHE_PREFIX+buildId);
  return {match:async(key:string)=>disk.get(key)?.clone(),put:async(key:string,response:Response)=>{writes.set(key,(writes.get(key)??0)+1);disk.set(key,response.clone());}};
}}});
let stale=false,status=200;
globalThis.fetch=async(input,init)=>{
  const url=String(input);requests.push([url,init?.cache]);
  if(url==='/offline-shell-manifest.json')return Response.json(manifest);
  if(status!==200)return new Response('error',{status});
  return new Response(stale&&init?.cache==='default'?'stale':bodies.get(url),{headers:{'content-type':'application/javascript'}});
};
await prepareApplicationShell(undefined,'core');
await verifyApplicationShell(buildId,true);
assert.deepEqual(requests.filter(([url])=>url.includes('/assets/')),[['/assets/core.js','default']]);
requests.length=0;await prepareApplicationShell(undefined,'core');
assert.equal(requests.length,0,'valid current Cache Storage must cause no network requests');
assert.equal(writes.get('/__cairn_shell_core__'),1,'valid completion marker is not rewritten');
disk.set('/assets/core.js',new Response('corrupt',{headers:{'content-type':'application/javascript'}}));stale=true;
await prepareApplicationShell(undefined,'core');
assert.deepEqual(requests,[['/assets/core.js','default'],['/assets/core.js','reload']]);
requests.length=0;disk.delete('/assets/core.js');status=404;
await assert.rejects(prepareApplicationShell(undefined,'core'),/HTTP 404/);
assert.equal(requests.length,1,'404 is terminal, without an automatic retrieval retry');
assert.equal(writes.get('/__cairn_shell_core__'),1,'failed repair does not replace a prior completion marker');
await assert.rejects(verifyApplicationShell(buildId,true),/不完整/);
status=200;stale=false;await prepareApplicationShell(undefined,'full');await verifyApplicationShell(buildId);
assert.equal(writes.get('/__cairn_shell_complete__'),1);

let finish!:()=>void,transfers=0;
const wait=new Promise<void>(resolve=>{finish=resolve;});
const first=new AbortController(),second=new AbortController();
const transfer=async(signal:AbortSignal)=>{transfers++;await wait;signal.throwIfAborted();};
const a=sharedShellFile('shared',transfer,first.signal),b=sharedShellFile('shared',transfer,second.signal);
first.abort(new DOMException('one subscriber cancelled','AbortError'));
await assert.rejects(a,{name:'AbortError'});finish();await b;assert.equal(transfers,1,'cancelling core cannot abort a full subscriber of the same file');

// Fake time exercises actual abort paths without making CI wait 20 seconds.
mock.timers.enable({apis:['setTimeout','Date']});
globalThis.fetch=async()=>new Promise(()=>{});
const headers=retrieveShell('/assets/slow.js','default',new AbortController().signal);
const headerCheck=assert.rejects(headers,error=>shellCanRetry(error));
mock.timers.tick(SHELL_LIMITS.headers+1);await headerCheck;
globalThis.fetch=async()=>new Response(new ReadableStream({start(controller){controller.enqueue(new Uint8Array([1]));}}),{headers:{'content-type':'application/javascript'}});
const stalled=retrieveShell('/assets/stall.js','default',new AbortController().signal);
const stalledCheck=assert.rejects(stalled,error=>shellCanRetry(error));
for(let i=0;i<8;i++)await Promise.resolve();
mock.timers.tick(SHELL_LIMITS.idle+1);await stalledCheck;
mock.timers.reset();
mock.timers.enable({apis:['setTimeout','Date']});
let progressiveController!:ReadableStreamDefaultController<Uint8Array>;
globalThis.fetch=async()=>new Response(new ReadableStream({start(controller){progressiveController=controller;controller.enqueue(new Uint8Array([1]));}}),{headers:{'content-type':'application/javascript'}});
const progressive=retrieveShell('/assets/progressive.js','default',new AbortController().signal);
const progressiveCheck=assert.rejects(progressive,error=>shellCanRetry(error));
for(let i=0;i<12;i++)await Promise.resolve();
for(let part=0;part<3;part++){
  mock.timers.tick(15000);progressiveController.enqueue(new Uint8Array([1]));for(let i=0;i<12;i++)await Promise.resolve();
}
mock.timers.tick(15001);await progressiveCheck;
mock.timers.reset();
assert.equal(shellCanRetry(new ShellTransferError('hash mismatch')),false);
assert.equal(shellRetryDelay(new ShellTransferError('rate limit',true,45000)),45000,'honour Retry-After even beyond normal backoff');

mock.timers.enable({apis:['setTimeout','Date']});
const fileBudget=sharedShellFile('never-finishes',async()=>new Promise(()=>{}),new AbortController().signal);
const fileBudgetCheck=assert.rejects(fileBudget,{name:'TimeoutError'});
mock.timers.tick(SHELL_LIMITS.file+1);await fileBudgetCheck;
mock.timers.reset();

// Exercise the real scheduler and shell with a synthetic first-paint store.
const docEvents=new EventTarget(),windowEvents=new EventTarget();
Object.assign(document,{hidden:false,addEventListener:docEvents.addEventListener.bind(docEvents),removeEventListener:docEvents.removeEventListener.bind(docEvents)});
Object.assign(globalThis,{window:windowEvents});
let registrations=0;
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true,serviceWorker:{register:async()=>{registrations++;return {active:true};}}}});
useLoadingStore.setState({configurationStatus:'reading',initialized:false,isLoading:true,stages:[]});
mock.timers.enable({apis:['setTimeout','Date']});
const flush=async()=>{for(let i=0;i<40;i++)await Promise.resolve();await new Promise<void>(resolve=>setImmediate(resolve));for(let i=0;i<40;i++)await Promise.resolve();};
const settle=async(predicate:()=>boolean)=>{for(let i=0;i<200&&!predicate();i++)await new Promise<void>(resolve=>nativeTimeout(resolve,1));assert(predicate(),'asynchronous cache/stream phase did not settle: '+shellBackgroundStatus());};
const cleanup=scheduleBackgroundShell(()=>{});
mock.timers.tick(30000);await flush();assert.equal(registrations,0,'automatic shell must wait for configuration/world/first paint');
useLoadingStore.setState({configurationStatus:'ready',initialized:true,isLoading:false,stages:[{name:'world-first-paint',label:'First paint',status:'success'}]});
mock.timers.tick(7499);await flush();assert.equal(registrations,0);
mock.timers.tick(1);await flush();assert.equal(registrations,1,'idle delay starts only after actual first paint');
await settle(()=>shellBackgroundStatus().includes('核心代码缓存已核验'));
cleanup();mock.timers.reset();
disk.delete('/assets/core.js');requests.length=0;
globalThis.fetch=async(input,init)=>{requests.push([String(input),init?.cache]);return new Response('temporarily unavailable',{status:503});};
mock.timers.enable({apis:['setTimeout','Date']});
const reports:string[]=[];
const retryCleanup=scheduleBackgroundShell(()=>{reports.push(shellBackgroundStatus());});
for(let round=0;round<3;round++){
  if(round)window.dispatchEvent(new Event('focus'));
  mock.timers.tick(7500);await settle(()=>requests.length===round*2+1);await flush();
  mock.timers.tick(5001);await settle(()=>reports.filter(message=>message.includes('HTTP 503')).length===round+1);await flush();
  assert.equal(requests.length,(round+1)*2,'each round has at most two retrieval attempts: '+shellBackgroundStatus());
  mock.timers.tick(30001);await flush();assert.equal(requests.length,(round+1)*2,'no self-spinning retries after a failed round');
}
window.dispatchEvent(new Event('focus'));mock.timers.tick(60000);await flush();assert.equal(requests.length,6,'three failed rounds stop automatic retries for this file/build/page');
retryCleanup();mock.timers.reset();
console.log('shell runtime: cache priority, forced repair, terminal status, idempotent commits, full verification, shared cancellation, header/idle deadlines and Retry-After passed');
