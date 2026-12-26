import {webMessage} from '../i18n/web';
import {verifyCachedProjectGallery,activateProjectGallery} from '../configRuntime/projectGallery';
import { currentShellBuild, verifyApplicationShell } from './appShell';
import { readOfflineSnapshot, createOfflineSnapshot, commitOfflineSnapshot, type OfflineSnapshot } from './snapshotStore';
import { activateOfflineSnapshot } from './context';
import { waitForOfflineRetry } from './recovery';
import { readFormalCache } from '../configRuntime/formalCache';
import { verifyFormalConfiguration } from '../configRuntime/formalConfiguration';
import { applyApplicationSettings, enabledApplicationWorldId } from '../core/project/applicationRuntime';
import { setRuntimeConfiguration } from '../configRuntime/runtimeDataView';
import { readStoredWorldRecovery } from '../components/Rules/data/worldRuleCache';
import { verifyWorldCacheProof } from '../components/Rules/data/worldCacheIntegrity';
import { getRuleDataSourceSnapshot } from '../components/Rules/data/formalDataSourceRuntime';
import { applicationWorldDataset } from '../components/Rules/data/worldRuleDatasetLoader';
import { buildRecordsFromJson } from '../components/Rules/data/buildRecordsFromJson';
import { FeatureStore } from '../components/Rules/data/featureStore';
import { collectSymbolDemands } from '../components/Rules/configRuntime/symbolAssetSources';
import { readCachedSymbolReferences } from '../components/Rules/rendering/symbolAssetRuntime';
import { rememberSymbolReferences } from '../components/Rules/rendering/symbolAssetStore';
import { verifySnapshotSymbols } from './prepare';
import { parseShareTargetFromLocation } from '../lib/featureShareLink';
import { loadMapSettings } from '../lib/cookies';
import { normalizeRuleSourceWorldId } from '../components/Rules/data/ruleDataSources';

function targetWorld():string{
  const share=parseShareTargetFromLocation();
  const requested=share.kind==='feature'||share.kind==='player'?share.target.worldId:loadMapSettings()?.currentWorld;
  return enabledApplicationWorldId(normalizeRuleSourceWorldId(String(requested??'')));
}
async function recoverWorldFragment(buildId:string):Promise<OfflineSnapshot>{
  const cached=await readFormalCache();if(!cached)throw Error(webMessage('web.bootstrap.1956cb2386ba'));
  await verifyCachedProjectGallery(cached.gallery);activateProjectGallery(cached.gallery);
  const verified=await verifyFormalConfiguration(cached.identity,cached.bytes,cached.receipt);
  // These settings remain behind the startup gate; the map has not mounted.
  setRuntimeConfiguration(verified.config);applyApplicationSettings(verified.config.application,verified.config.projectId);
  const world=targetWorld(),source=getRuleDataSourceSnapshot(world),local=await readStoredWorldRecovery(world,source);
  if(!local||!await verifyWorldCacheProof(local.dataset))throw Error('目标世界 '+world+webMessage('web.bootstrap.ce5c2917fdc4'));
  const view=applicationWorldDataset(local.dataset,source,world),records=buildRecordsFromJson(view.features,'offline-world:'+world),store=new FeatureStore(records,{configuration:verified.config});
  const demand=collectSymbolDemands(verified.config,records,world,store);
  if(demand.problems.length)throw Error(webMessage('web.bootstrap.365249b6c7ea')+demand.problems.slice(0,5).join('；'));
  const symbols=await readCachedSymbolReferences(demand.resources);await verifySnapshotSymbols(symbols);
  const snapshot=await createOfflineSnapshot({buildId,scope:'world-recovery',configuration:cached,worlds:[local.dataset],sources:{[world]:source},symbols,enabledWorlds:[world]});
  await rememberSymbolReferences({scope:'offline:'+snapshot.id,configuration:cached.identity.configSha256,keys:symbols.map(row=>row.key),ids:symbols.map(row=>row.key+'|'+row.sha256),updatedAt:Date.now(),preview:false});
  await commitOfflineSnapshot(snapshot);return snapshot;
}
export async function loadOfflineConfiguration(){
  while(true){
    let stage='应用代码';
    try{
      const buildId=currentShellBuild();if(!buildId)throw Error(webMessage('web.bootstrap.783c55efbae1'));
      await verifyApplicationShell(buildId,true);stage='配置与世界快照';
      let snapshot=await readOfflineSnapshot(buildId);
      if(!snapshot)snapshot=await recoverWorldFragment(buildId);
      if(snapshot.scope!=='world-recovery')await verifyApplicationShell(buildId);
      let verified=await verifyFormalConfiguration(snapshot.configuration.identity,snapshot.configuration.bytes,snapshot.configuration.receipt);
      await verifyCachedProjectGallery(snapshot.configuration.gallery);activateProjectGallery(snapshot.configuration.gallery);
      setRuntimeConfiguration(verified.config);applyApplicationSettings(verified.config.application,verified.config.projectId);
      const world=targetWorld();
      if(!snapshot.worlds.some(row=>row.worldId===world)){
        if(snapshot.scope==='world-recovery'){snapshot=await recoverWorldFragment(buildId);verified=await verifyFormalConfiguration(snapshot.configuration.identity,snapshot.configuration.bytes,snapshot.configuration.receipt);}
        else throw Error(webMessage('web.bootstrap.3b400823c2b6')+world+webMessage('web.bootstrap.3dfa40f9f121'));
      }
      stage='地图符号资源';await verifySnapshotSymbols(snapshot.symbols);
      activateOfflineSnapshot(snapshot);
      return {config:verified.config,identity:verified.identity,warning:undefined,gallery:snapshot.configuration.gallery,source:snapshot.configuration.source};
    }catch(error){await waitForOfflineRetry(stage,error);}
  }
}
