import {webMessage} from '../i18n/web';
import {stableConfigText} from '../configRuntime/configurationFingerprint';
import { getFormalConfiguration, readAppliedConfigurationBytes, verifyFormalConfiguration } from '../configRuntime/formalConfiguration';
import { type FormalCacheRecord } from '../configRuntime/formalCache';
import { receiptFor } from '../configRuntime/configurationVerification';
import { getApplicationSettings } from '../core/project/applicationRuntime';
import { readWorldPublicationStatuses } from '../components/Rules/data/formalSourceStatus';
import { getRuleDataSourceSnapshot, type RuleDataSourceSnapshot } from '../components/Rules/data/formalDataSourceRuntime';
import { loadWorldRuleDataset, worldDatasetForSnapshot } from '../components/Rules/data/worldRuleDatasetLoader';
import { buildRecordsFromJson } from '../components/Rules/data/buildRecordsFromJson';
import { FeatureStore } from '../components/Rules/data/featureStore';
import { collectSymbolDemands } from '../components/Rules/configRuntime/symbolAssetSources';
import { allFixedIconIds, ICON_LIBRARY } from '../configStudio/pointSymbol';
import { preparePersistentSymbols } from '../components/Rules/rendering/symbolAssetRuntime';
import { readStoredSymbolVersions, rememberSymbolReferences, symbolDiskInventory, symbolDigest } from '../components/Rules/rendering/symbolAssetStore';
import type { RuleWorldDataset } from '../components/Rules/data/sourceTypes';
import {readStoredWorldRecovery} from '../components/Rules/data/worldRuleCache';
import { createOfflineSnapshot, commitOfflineSnapshot, readOfflineSnapshot, type OfflineSnapshot, type SnapshotSymbol } from './snapshotStore';
import { prepareApplicationShell, registerMapServiceWorker, currentShellBuild, verifyApplicationShell } from './appShell';
import { assertOnlineOperation } from './mode';

export type OfflinePreparationProgress={stage:string;done:number;total:number;message:string};
type Listener=(value:OfflinePreparationProgress)=>void;
let flight:Promise<OfflineSnapshot>|undefined,flightKey='',controller:AbortController|undefined;
export const cancelOfflinePreparation=()=>controller?.abort(new DOMException('已取消，已验证的缓存保留，可继续准备。','AbortError'));
const listeners=new Set<Listener>();
const report=(stage:string,done:number,total:number,message:string)=>listeners.forEach(fn=>fn({stage,done,total,message}));
function abortable<T>(task:Promise<T>,signal:AbortSignal):Promise<T>{return new Promise((resolve,reject)=>{
 const abort=()=>{signal.removeEventListener('abort',abort);reject(signal.reason);};signal.addEventListener('abort',abort,{once:true});
 task.then(value=>{signal.removeEventListener('abort',abort);resolve(value);},error=>{signal.removeEventListener('abort',abort);reject(error);});if(signal.aborted)abort();
});}
export async function verifySnapshotSymbols(symbols:SnapshotSymbol[],onProgress?:(done:number,total:number)=>void,signal?:AbortSignal):Promise<void>{
  let count=0;
  for(let start=0;start<symbols.length;start+=64){
    signal?.throwIfAborted();
    const refs=symbols.slice(start,start+64),rows=await readStoredSymbolVersions(refs);
    // Bound decode/hash concurrency without serial database opens per icon.
    for(let i=0;i<refs.length;i+=8)await Promise.all(refs.slice(i,i+8).map(async(ref,j)=>{
    const stored=rows[i+j],bytes=stored?await stored.blob.arrayBuffer():undefined;
    if(!stored||stored.key!==ref.key||stored.sha256!==ref.sha256||stored.id!==ref.key+'|'+ref.sha256||stored.blob.size!==stored.bytes
      ||await symbolDigest(bytes!)!==ref.sha256)throw Error(webMessage('web.prepare.b07cf9b32791')+ref.key);
    if(stored.kind==='icon'){
      if(!/^<svg[^>]+viewBox="0 0 15 15"[^>]*>\s*<path d="[Mm0-9., A-Za-z+\-]+"\s*\/>\s*<\/svg>\s*$/.test(new TextDecoder().decode(bytes)))throw Error(webMessage('web.prepare.6bd7556ab01f')+ref.key);
    }else{
      const url=URL.createObjectURL(new Blob([bytes!],{type:stored.mime}));
      try{await new Promise<void>((resolve,reject)=>{
        const image=new Image(),timer=setTimeout(()=>done(Error(webMessage('web.prepare.c90406566289'))),8000);
        const done=(error?:Error)=>{clearTimeout(timer);image.onload=image.onerror=null;image.removeAttribute('src');if(error)reject(error);else resolve();};
        image.onload=()=>{if(!image.naturalWidth||!image.naturalHeight)done(Error(webMessage('web.prepare.914c536bb6e8')));else if(image.decode)void image.decode().then(()=>done(),()=>done(Error(webMessage('web.prepare.a3a188b7ee36'))));else done();};
        image.onerror=()=>done(Error(webMessage('web.prepare.572993f5820a')));image.src=url+new URL(stored.url,location.href).hash;
      });}finally{URL.revokeObjectURL(url);}
    }
    onProgress?.(++count,symbols.length);
    }));
  }
}
async function prepare(signal:AbortSignal,refresh:boolean):Promise<OfflineSnapshot>{
  assertOnlineOperation('prepare-offline');
  const formal=getFormalConfiguration();if(!formal)throw Error(webMessage('web.prepare.d1010b45464d'));
  signal.throwIfAborted();
  const configured=getApplicationSettings().worlds;
  const resourcesStillCurrent=async(refs:SnapshotSymbol[])=>{const inventory=await symbolDiskInventory();return refs.every(ref=>{const head=inventory.heads.get(ref.key);return !head||head.sha256===ref.sha256;});};
  if(!refresh){
    const previous=await readOfflineSnapshot(currentShellBuild()).catch(()=>undefined);
    if(previous&&previous.scope!=='world-recovery'&&await resourcesStillCurrent(previous.symbols)&&stableConfigText(previous.configuration.identity)===stableConfigText(formal.identity)&&previous.configuration.gallery?.sha256===formal.gallery?.sha256
      &&stableConfigText([...previous.enabledWorlds].sort())===stableConfigText(configured.filter(row=>row.enabled).map(row=>row.id).sort())
      &&(await Promise.all(previous.worlds.map(async row=>{const source=getRuleDataSourceSnapshot(row.worldId),local=await readStoredWorldRecovery(row.worldId,source);return stableConfigText(row.source)===stableConfigText(source)&&(!local||local.dataset.releaseId===row.dataset.releaseId&&local.dataset.contentSha256===row.dataset.contentSha256);}))).every(Boolean)){
      try{report('verification',0,previous.symbols.length,'正在核验已有完整快照（不检查云端更新）');
      await verifyFormalConfiguration(previous.configuration.identity,previous.configuration.bytes,previous.configuration.receipt);
      await verifyApplicationShell(previous.buildId);
      await verifySnapshotSymbols(previous.symbols,(done,total)=>report('verification',done,total,'正在核验已有完整快照'),signal);
      signal.throwIfAborted();if(!await resourcesStillCurrent(previous.symbols))throw Error(webMessage('web.prepare.1c7a6b52062d'));report('complete',1,1,'完整本地快照已复用；未检查云端更新');return previous;
      }catch(error){signal.throwIfAborted();report('verification',0,1,webMessage('web.prepare.985f978e02a5')+String(error));}
    }
  }
  report('configuration',0,1,'正在核验正式配置');
  const bytes = await readAppliedConfigurationBytes(formal, signal);
  const cached: FormalCacheRecord = {identity: formal.identity, bytes, receipt: receiptFor(formal.identity),
    savedAt: new Date().toISOString(), gallery: formal.gallery, source: formal.source};
  report('configuration',1,1,'正式配置已核验');
  const registration=await registerMapServiceWorker();
  const shell=await prepareApplicationShell((done,total)=>report('code',done,total,'正在缓存应用代码'),'full',signal);
  if(!registration.active)await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error(webMessage('web.prepare.c7ffe1a7945b'))),30000))]);
  const statuses=await abortable(readWorldPublicationStatuses(configured),signal);
  signal.throwIfAborted();
  const failed=statuses.filter(row=>row.state==='error');if(failed.length){const groups=new Map<string,string[]>();for(const row of failed){const message=row.message??'目录读取失败';groups.set(message,[...groups.get(message)??[],row.worldId]);}throw Error(webMessage('web.prepare.fd26ece74978')+[...groups].map(([message,worlds])=>message+'（影响 '+worlds.join('、')+'）').join('；'));}
  const enabledWorlds=statuses.filter(row=>row.state==='published'||row.state==='unpublished').map(row=>row.worldId);
  if(!enabledWorlds.length)throw Error(webMessage('web.prepare.d1a54dbbe343'));
  const datasets:RuleWorldDataset[]=[],sources:Record<string,RuleDataSourceSnapshot>={};
  const resources:Array<{kind:'icon';id:string}|{kind:'image';url:string}>=allFixedIconIds().map(id=>({kind:'icon',id}));
  const problems:string[]=[],fallbacks:string[]=[];
  for(const world of enabledWorlds){
    signal.throwIfAborted();
    const source=getRuleDataSourceSnapshot(world);sources[world]=source;
    report('worlds',datasets.length,enabledWorlds.length,webMessage('web.prepare.f1bcc16e4c7f')+world);
    const dataset=await loadWorldRuleDataset(world,undefined,source,{signal});datasets.push(worldDatasetForSnapshot(dataset));
    const expected=statuses.find(row=>row.worldId===world)!.version;
    if(dataset.unpublished?!statuses.some(row=>row.worldId===world&&row.state==='unpublished'):dataset.releaseId!==expected.releaseId)throw Error(webMessage('web.prepare.3f69654e86fd')+world);
    const records=buildRecordsFromJson(dataset.features,'offline-world:'+world),store=new FeatureStore(records,{configuration:formal.config});
    const demand=collectSymbolDemands(formal.config,records,world,store);resources.push(...demand.resources);problems.push(...demand.problems);fallbacks.push(...demand.fallbacks);
  }
  const symbols=await preparePersistentSymbols({configuration:formal.identity.configSha256,resources,problems,library:ICON_LIBRARY},(done,total)=>report('symbols',done,total,'正在缓存地图符号资源'),signal);
  const snapshot=await createOfflineSnapshot({buildId:shell.buildId,configuration:{...cached,gallery:formal.gallery},worlds:datasets,sources,symbols,enabledWorlds,unpublishedWorlds:statuses.filter(row=>row.state==='unpublished').map(row=>row.worldId)});
  await rememberSymbolReferences({scope:'offline:'+snapshot.id,configuration:formal.identity.configSha256,keys:symbols.map(row=>row.key),ids:symbols.map(row=>row.key+'|'+row.sha256),updatedAt:Date.now(),preview:false});
  await verifySnapshotSymbols(symbols,(done,total)=>report('verification',done,total,'正在核验完整离线资源'),signal);
  signal.throwIfAborted();
  if(getFormalConfiguration()!==formal||enabledWorlds.some(world=>JSON.stringify(getRuleDataSourceSnapshot(world))!==JSON.stringify(sources[world])))throw Error(webMessage('web.prepare.bb901926bcd3'));
  const finalStatuses=await abortable(readWorldPublicationStatuses(configured),signal);
  if(stableConfigText(finalStatuses)!==stableConfigText(statuses))throw Error(webMessage('web.prepare.6aef103798b5'));
  signal.throwIfAborted();if(!await resourcesStillCurrent(symbols))throw Error(webMessage('web.prepare.cc44e1a253af'));
  await commitOfflineSnapshot(snapshot,signal);window.dispatchEvent(new Event('cairn-offline-prepared'));report('complete',1,1,'完整本地快照已就绪'+(fallbacks.length?`；${new Set(fallbacks).size} 项动态图片使用已配置的基础符号回退`:''));return snapshot;
}
export async function prepareOfflineBundle(listener:Listener,options:{refresh?:boolean}={}):Promise<OfflineSnapshot>{
  const key=stableConfigText({build:currentShellBuild(),configuration:getFormalConfiguration()?.identity,gallery:getFormalConfiguration()?.gallery?.sha256,sources:getApplicationSettings().worlds.filter(row=>row.enabled).map(row=>getRuleDataSourceSnapshot(row.id)),refresh:Boolean(options.refresh)});
  if(flight&&key!==flightKey)throw Error(webMessage('web.prepare.3876d69ddf86'));
  listeners.add(listener);
  try{if(!flight){flightKey=key;controller=new AbortController();flight=prepare(controller.signal,Boolean(options.refresh)).finally(()=>{flight=undefined;controller=undefined;flightKey='';});}return await flight;}finally{listeners.delete(listener);}
}
