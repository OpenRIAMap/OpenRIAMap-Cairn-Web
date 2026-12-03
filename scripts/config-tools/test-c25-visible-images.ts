import assert from 'node:assert/strict';
import {requestOfflineVisibleImage} from '../../src/lib/offlineVisibleImage';
const original={setTimeout,clearTimeout,random:Math.random,now:Date.now};
let clock=0,sequence=0;
const timers=new Map<number,{at:number;callback:()=>void}>();
(globalThis as any).document={hidden:false};
(globalThis as any).setTimeout=(callback:()=>void,ms:number)=>{const id=++sequence;timers.set(id,{at:clock+ms,callback});return id;};
(globalThis as any).clearTimeout=(id:number)=>timers.delete(id);
Math.random=()=>0;Date.now=()=>clock;
const advance=async(ms:number)=>{clock+=ms;for(const [id,value]of [...timers])if(value.at<=clock){timers.delete(id);value.callback();}await Promise.resolve();};
class ImageStub {
  requests:string[]=[];onload:(()=>void)|null=null;onerror:(()=>void)|null=null;
  set src(value:string){this.requests.push(value);}
  removeAttribute(){}
}
try{
  const image=new ImageStub(),url='https://example.invalid/photo?signature=keep',cancel=requestOfflineVisibleImage(image as any,url,()=>{},()=>{});
  await Promise.resolve();assert.deepEqual(image.requests,[url]);image.onerror!();await Promise.resolve();
  await advance(1999);assert.equal(image.requests.length,1);await advance(1);assert.deepEqual(image.requests,[url,url]);
  image.onerror!();cancel();await advance(300000);assert.equal(image.requests.length,2,'cancel stops pending backoff');
  const hidden=new ImageStub(),stop=requestOfflineVisibleImage(hidden as any,url,()=>{},()=>{},()=>false);
  await Promise.resolve();await advance(300000);assert.equal(hidden.requests.length,0);stop();
  const images=Array.from({length:10},()=>new ImageStub()),cancels=images.map((img,i)=>requestOfflineVisibleImage(img as any,url+i,()=>{},()=>{}));
  await Promise.resolve();assert.equal(images.filter(img=>img.requests.length).length,4,'network exceptions have bounded concurrency');
  for(const cancel of cancels)cancel();await advance(300000);assert.equal(images.filter(img=>img.requests.length).length,4,'queued work is cancelled too');
  console.log('c25 visible image requests: pass (signed URL, backoff, hidden demand, bounded concurrency, cancellation)');
}finally{globalThis.setTimeout=original.setTimeout;globalThis.clearTimeout=original.clearTimeout;Math.random=original.random;Date.now=original.now;delete (globalThis as any).document;}
