/// <reference lib="es2021.weakref" />
/** URL ownership follows icon/image objects, including staged and hidden ones.
 * DOM connectivity is deliberately not an ownership or validity signal. */
type Binding={group?:Set<Binding>;image:WeakRef<HTMLImageElement>;url:string;src:string;source?:string;generation:number;startedAt:number;state:'pending'|'ready'|'failed';load:()=>void;error:()=>void};
const urls=new Map<string,{references:number;source?:string}>();
const bindings=new Set<Binding>(),images=new WeakMap<HTMLImageElement,Binding>();
// Leaflet drops getElement() on removal. Retain only the weak bindings of
// this icon so a permanently discarded marker can release detached images.
const ownerBindings=new WeakMap<object,Set<Binding>>();
type OwnerLease={url:string;source?:string;ref:WeakRef<object>};
const owners=new WeakMap<object,OwnerLease>(),latest=new Map<string,string>();
const ownerSources=new Map<string,Set<WeakRef<object>>>();
const retiredSources=new Map<string,string>();
let generation=0,recover:((source:string,url:string)=>void)|undefined,healthy:((source:string,url:string)=>void)|undefined;
const ownerFinalizer=new FinalizationRegistry<OwnerLease>(releaseOwnerLease);
function releaseBinding(binding:Binding){
  if(!bindings.delete(binding))return;
  binding.group?.delete(binding);
  releaseSymbolObjectUrl(binding.url);
}
const imageFinalizer=new FinalizationRegistry<Binding>(releaseBinding);
export function createSymbolObjectUrl(blob:Blob,source?:string):string{
  const url=URL.createObjectURL(blob);urls.set(url,{references:1,source});return url;
}
export function releaseSymbolObjectUrl(url:string):void{
  const value=urls.get(url.split('#')[0]);if(!value)return;
  if(--value.references>0)return;
  if(value.source){retiredSources.set(url.split('#')[0],value.source);if(retiredSources.size>4096)retiredSources.delete(retiredSources.keys().next().value!);}
  urls.delete(url.split('#')[0]);URL.revokeObjectURL(url.split('#')[0]);
}
function retain(url:string){const value=urls.get(url);if(value)value.references++;}
function releaseOwnerLease(old:OwnerLease){
  if(old.source){
    const group=ownerSources.get(old.source);
    group?.delete(old.ref);
    if(!group?.size)ownerSources.delete(old.source);
  }
  releaseSymbolObjectUrl(old.url);
}
function detachOwnerUrl(owner:object){
  const old=owners.get(owner);if(!old)return;
  ownerFinalizer.unregister(old);
  owners.delete(owner);
  releaseOwnerLease(old);
}
export function ownSymbolObjectUrl(owner:object,url:string){
  url=url.split('#')[0];if(owners.get(owner)?.url===url)return;
  // Rebinding the URL keeps the image group. Only disposal releases it.
  detachOwnerUrl(owner);
  if(!urls.has(url))return;
  const source=urls.get(url)?.source,ref=new WeakRef(owner);
  const lease={url,source,ref};
  retain(url);owners.set(owner,lease);ownerFinalizer.register(owner,lease,lease);
  if(source){
    let group=ownerSources.get(source);
    if(!group)ownerSources.set(source,group=new Set());
    group.add(ref);
  }
}
/** Hidden/staged icons read their current owned address, never a captured URL. */
export function ownedSymbolObjectUrl(owner:object,fallback:string):string{
  const base=owners.get(owner)?.url;if(!base)return fallback;
  return base+(fallback.includes('#')?fallback.slice(fallback.indexOf('#')):'');
}
export function releaseSymbolObjectOwner(owner:object){
  const group=ownerBindings.get(owner);
  if(group){
    for(const binding of group){
      const image=binding.image.deref();
      if(image)untrackSymbolImage(image);
      else releaseBinding(binding);
    }
    ownerBindings.delete(owner);
  }
  detachOwnerUrl(owner);
}
export function disposeSymbolLayer(layer:unknown):void{
  const value=layer as {getElement?:()=>HTMLElement|undefined;options?:{icon?:{options?:{html?:unknown}}};eachLayer?:(fn:(child:unknown)=>void)=>void};
  const icon=value?.options?.icon,element=value?.getElement?.(),html=icon?.options?.html;
  for(const root of [element,html])if(root instanceof HTMLElement){
    if(root instanceof HTMLImageElement)untrackSymbolImage(root);
    root.querySelectorAll('img').forEach(image=>untrackSymbolImage(image));
  }
  if(icon)releaseSymbolObjectOwner(icon);
  value?.eachLayer?.(disposeSymbolLayer);
}
export function setSymbolImageRecoveryHandler(handler:(source:string,url:string)=>void,onHealthy?:(source:string,url:string)=>void){recover=handler;healthy=onHealthy;}
export function untrackSymbolImage(image:HTMLImageElement){
  const old=images.get(image);if(!old)return;
  image.removeEventListener('load',old.load);image.removeEventListener('error',old.error);
  imageFinalizer.unregister(old);images.delete(image);releaseBinding(old);
}
export function trackSymbolImage(image:HTMLImageElement,url:string,owner?:object):void{
  const source=urls.get(url.split('#')[0])?.source??retiredSources.get(url.split('#')[0]);
  const replacement=source&&latest.get(source);
  if(replacement&&urls.has(replacement.split('#')[0]))url=replacement;
  if(owner)ownSymbolObjectUrl(owner,url);
  const previous=images.get(image);
  let group=owner?ownerBindings.get(owner):previous?.group;
  if(owner&&!group)ownerBindings.set(owner,group=new Set());
  if(previous?.src===url&&previous.group===group)return;
  untrackSymbolImage(image);
  const base=url.split('#')[0],meta=urls.get(base);if(!meta)return;
  retain(base);
  const binding:Binding={group,image:new WeakRef(image),url:base,src:url,source:meta.source,generation:++generation,startedAt:performance.now(),state:'pending',load:()=>{},error:()=>{}};
  const current=()=>{const target=binding.image.deref();return target&&images.get(target)===binding&&target.src===binding.src?target:undefined;};
  binding.load=()=>{const target=current();if(target){if(target.naturalWidth>0){const changed=binding.state!=='ready';binding.state='ready';if(changed&&binding.source)healthy?.(binding.source,binding.src);}else binding.error();}};
  binding.error=()=>{if(!current())return;binding.state='failed';if(binding.source)recover?.(binding.source,binding.src);};
  images.set(image,binding);bindings.add(binding);group?.add(binding);imageFinalizer.register(image,binding,binding);
  image.addEventListener('load',binding.load);image.addEventListener('error',binding.error);
  image.alt='';image.dataset.mapSymbolSource=meta.source??'';
  if(image.src!==url)image.src=url;
  if(image.complete)queueMicrotask(()=>{const target=current();if(target){if(target.naturalWidth>0)binding.load();else binding.error();}});
}
export function rebindSymbolImages(source:string,url:string){
  latest.set(source,url);
  const group=ownerSources.get(source);
  if(group)for(const ref of [...group]){const owner=ref.deref();if(!owner){group.delete(ref);continue;}
    ownSymbolObjectUrl(owner,url);
    const icon=owner as {options?:{iconUrl?:string}};
    if(icon.options?.iconUrl)icon.options.iconUrl=url;
  }
  for(const binding of [...bindings]){
    const image=binding.image.deref();
    if(!image){releaseBinding(binding);continue;}
    if(binding.source===source&&binding.src!==url)trackSymbolImage(image,url);
  }
}
/** Bounded by live bindings; no disk scan and no assumption about DOM ownership. */
export function inspectSymbolImageBindings():void{
  for(const binding of [...bindings]){const image=binding.image.deref();
    if(!image){releaseBinding(binding);continue;}
    if(image.complete&&image.naturalWidth===0||binding.state==='pending'&&performance.now()-binding.startedAt>12000)binding.error();
  }
}
export function symbolBindingStatus(source?:string){
  let ready=0,pending=0,failed=0;
  for(const binding of bindings){if(!binding.image.deref()||source&&binding.source!==source)continue;
    if(binding.state==='ready')ready++;else if(binding.state==='failed')failed++;else pending++;
  }
  return {ready,pending,failed};
}
export const symbolObjectUrlStats=()=>({urls:urls.size,imageReferences:bindings.size});
