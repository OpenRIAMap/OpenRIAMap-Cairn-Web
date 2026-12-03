import {stableConfigText} from '../configRuntime/configurationFingerprint';
import { getFormalConfiguration, readFormalIdentity, verifyFormalConfiguration } from '../configRuntime/formalConfiguration';
import { readFormalCache, writeFormalCache, type FormalCacheRecord } from '../configRuntime/formalCache';
import { receiptFor } from '../configRuntime/configurationVerification';
import { getApplicationSettings } from '../core/project/applicationRuntime';
import { readWorldPublicationStatuses } from '../components/Rules/data/formalSourceStatus';
import { getRuleDataSourceSnapshot, type RuleDataSourceSnapshot } from '../components/Rules/data/formalDataSourceRuntime';
import { loadWorldRuleDataset } from '../components/Rules/data/worldRuleDatasetLoader';
import { buildRecordsFromJson } from '../components/Rules/data/buildRecordsFromJson';
import { FeatureStore } from '../components/Rules/data/featureStore';
import { collectSymbolDemands } from '../components/Rules/configRuntime/symbolAssetSources';
import { allFixedIconIds, ICON_LIBRARY } from '../configStudio/pointSymbol';
import { preparePersistentSymbols } from '../components/Rules/rendering/symbolAssetRuntime';
import { readStoredSymbolVersion, rememberSymbolReferences, symbolDigest } from '../components/Rules/rendering/symbolAssetStore';
import type { RuleWorldDataset } from '../components/Rules/data/sourceTypes';
import { createOfflineSnapshot, commitOfflineSnapshot, type OfflineSnapshot, type SnapshotSymbol } from './snapshotStore';
import { prepareApplicationShell, registerMapServiceWorker } from './appShell';
import { assertOnlineOperation } from './mode';

export type OfflinePreparationProgress={stage:string;done:number;total:number;message:string};
type Listener=(value:OfflinePreparationProgress)=>void;
let flight:Promise<OfflineSnapshot>|undefined;
const listeners=new Set<Listener>();
const report=(stage:string,done:number,total:number,message:string)=>listeners.forEach(fn=>fn({stage,done,total,message}));
export async function verifySnapshotSymbols(symbols:SnapshotSymbol[],onProgress?:(done:number,total:number)=>void):Promise<void>{
  let count=0;
  for(const ref of symbols){
    const stored=await readStoredSymbolVersion(ref.key,ref.sha256);
    if(!stored||stored.key!==ref.key||stored.sha256!==ref.sha256||stored.id!==ref.key+'|'+ref.sha256||stored.blob.size!==stored.bytes
      ||await symbolDigest(await stored.blob.arrayBuffer())!==ref.sha256)throw Error('地图符号缓存缺失或损坏：'+ref.key);
    if(stored.kind==='icon'){
      if(!/^<svg[^>]+viewBox="0 0 15 15"[^>]*>\s*<path d="[Mm0-9., A-Za-z+\-]+"\s*\/>\s*<\/svg>\s*$/.test(await stored.blob.text()))throw Error('固定图标内容无效：'+ref.key);
    }else{
      const url=URL.createObjectURL(stored.blob);
      try{await new Promise<void>((resolve,reject)=>{
        const image=new Image(),timer=setTimeout(()=>done(Error('图片解码超时')),8000);
        const done=(error?:Error)=>{clearTimeout(timer);image.onload=image.onerror=null;image.removeAttribute('src');if(error)reject(error);else resolve();};
        image.onload=()=>{if(!image.naturalWidth||!image.naturalHeight)done(Error('图片没有有效像素'));else if(image.decode)void image.decode().then(()=>done(),()=>done(Error('图片解码失败')));else done();};
        image.onerror=()=>done(Error('图片加载失败'));image.src=url+new URL(stored.url,location.href).hash;
      });}finally{URL.revokeObjectURL(url);}
    }
    onProgress?.(++count,symbols.length);
  }
}
async function prepare():Promise<OfflineSnapshot>{
  assertOnlineOperation('prepare-offline');
  const formal=getFormalConfiguration();if(!formal)throw Error('请等待正式地图配置加载完成后缓存。');
  report('configuration',0,1,'正在核验正式配置');
  const remote=await readFormalIdentity();
  if(stableConfigText(remote)!==stableConfigText(formal.identity))throw Error('云端配置已更新，请重新打开联网地图后准备缓存。');
  let cached=await readFormalCache();
  if(!cached||stableConfigText(cached.identity)!==stableConfigText(formal.identity)){
    const response=await fetch(formal.identity.configUrl,{cache:'reload',signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error('正式配置缓存读取失败。');
    const bytes=new Uint8Array(await response.arrayBuffer());await verifyFormalConfiguration(formal.identity,bytes);
    cached={identity:formal.identity,bytes,receipt:receiptFor(formal.identity),savedAt:new Date().toISOString()} satisfies FormalCacheRecord;
    await writeFormalCache(cached);
  }else await verifyFormalConfiguration(cached.identity,cached.bytes,cached.receipt);
  report('configuration',1,1,'正式配置已核验');
  const registration=await registerMapServiceWorker();
  const shell=await prepareApplicationShell((done,total)=>report('code',done,total,'正在缓存应用代码'));
  if(!registration.active)await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('应用壳尚未启用，请稍后重新缓存。')),30000))]);
  const configured=getApplicationSettings().worlds,statuses=await readWorldPublicationStatuses(configured);
  const failed=statuses.filter(row=>row.state==='error');if(failed.length)throw Error('世界目录核验失败：'+failed.map(row=>row.worldId).join('、'));
  const enabledWorlds=statuses.filter(row=>row.state==='published'||row.state==='unpublished').map(row=>row.worldId);
  if(!enabledWorlds.length)throw Error('当前没有已启用的世界。');
  const datasets:RuleWorldDataset[]=[],sources:Record<string,RuleDataSourceSnapshot>={};
  const resources:Array<{kind:'icon';id:string}|{kind:'image';url:string}>=allFixedIconIds().map(id=>({kind:'icon',id}));
  const problems:string[]=[];
  for(const world of enabledWorlds){
    const source=getRuleDataSourceSnapshot(world);sources[world]=source;
    report('worlds',datasets.length,enabledWorlds.length,'正在缓存世界：'+world);
    const dataset=await loadWorldRuleDataset(world,undefined,source);datasets.push(dataset);
    const expected=statuses.find(row=>row.worldId===world)!.version;
    if(dataset.unpublished?!statuses.some(row=>row.worldId===world&&row.state==='unpublished'):dataset.releaseId!==expected.releaseId)throw Error('缓存期间世界版本已变化，请重试：'+world);
    const records=buildRecordsFromJson(dataset.features,'offline-world:'+world),store=new FeatureStore(records,{configuration:formal.config});
    const demand=collectSymbolDemands(formal.config,records,world,store);resources.push(...demand.resources);problems.push(...demand.problems);
  }
  const symbols=await preparePersistentSymbols({configuration:formal.identity.configSha256,resources,problems,library:ICON_LIBRARY},(done,total)=>report('symbols',done,total,'正在缓存地图符号资源'));
  const snapshot=await createOfflineSnapshot({buildId:shell.buildId,configuration:cached,worlds:datasets,sources,symbols,enabledWorlds,unpublishedWorlds:statuses.filter(row=>row.state==='unpublished').map(row=>row.worldId)});
  await rememberSymbolReferences({scope:'offline:'+snapshot.id,configuration:formal.identity.configSha256,keys:symbols.map(row=>row.key),ids:symbols.map(row=>row.key+'|'+row.sha256),updatedAt:Date.now(),preview:false});
  await verifySnapshotSymbols(symbols,(done,total)=>report('verification',done,total,'正在核验完整离线资源'));
  if(stableConfigText(getFormalConfiguration()?.identity)!==stableConfigText(formal.identity)||enabledWorlds.some(world=>JSON.stringify(getRuleDataSourceSnapshot(world))!==JSON.stringify(sources[world])))throw Error('缓存期间配置或数据来源已改变，请重试。');
  const finalStatuses=await readWorldPublicationStatuses(configured);
  if(stableConfigText(finalStatuses)!==stableConfigText(statuses))throw Error('缓存期间世界发布状态已改变，请重新缓存。');
  await commitOfflineSnapshot(snapshot);window.dispatchEvent(new Event('cairn-offline-prepared'));report('complete',1,1,'完整本地快照已就绪');return snapshot;
}
export async function prepareOfflineBundle(listener:Listener):Promise<OfflineSnapshot>{
  listeners.add(listener);
  try{return await(flight??=prepare().finally(()=>{flight=undefined;}));}finally{listeners.delete(listener);}
}
