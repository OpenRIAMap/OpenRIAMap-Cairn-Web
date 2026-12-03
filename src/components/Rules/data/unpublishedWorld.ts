import type {RuleDataSourceSnapshot} from './formalDataSourceRuntime';
import {readFormalReleaseSet,type FormalReleaseSet} from './formalReleaseReader';
import type {RuleWorldDataset} from './sourceTypes';

export type UnpublishedWorldProof={schemaVersion:'cairnmap.unpublished-world.v1';worldId:string;remoteWorldId:string;
  sourceId:string;transportId:string;rootUrl:string;resourceGroupId?:string;readerSchemaVersion:string;checkedAt:number;releaseSet:FormalReleaseSet};

export function unpublishedWorldDataset(worldId:string,source:RuleDataSourceSnapshot,releaseSet:FormalReleaseSet):RuleWorldDataset{
  const remoteWorldId=source.remoteWorldId??worldId;
  if(releaseSet.worlds.includes(remoteWorldId))throw Error('已发布世界不能按未发布处理。');
  return {worldId,sourceId:source.sourceId,transportId:source.transportId,readerSchemaVersion:source.readerSchemaVersion,
    resourceGroupId:source.resourceGroupId,remoteWorldId:source.remoteWorldId,sourceGeneration:source.generation,
    // Internal view identity only. Never a formal world release or cache proof.
    mergeVersion:`unpublished:${releaseSet.releaseId}:${remoteWorldId}`,loadedAt:Date.now(),features:[],
    unpublished:{schemaVersion:'cairnmap.unpublished-world.v1',worldId,remoteWorldId,sourceId:source.sourceId,transportId:source.transportId,
      rootUrl:source.rootUrl,resourceGroupId:source.resourceGroupId,readerSchemaVersion:source.readerSchemaVersion,checkedAt:Date.now(),releaseSet}};
}

export async function verifyUnpublishedWorld(dataset:RuleWorldDataset,source:RuleDataSourceSnapshot):Promise<boolean>{
  const p=dataset.unpublished;
  if(!p||p.schemaVersion!=='cairnmap.unpublished-world.v1'||p.worldId!==dataset.worldId||p.remoteWorldId!==(source.remoteWorldId??dataset.worldId)
    ||p.sourceId!==source.sourceId||p.transportId!==source.transportId||p.rootUrl!==source.rootUrl||p.resourceGroupId!==source.resourceGroupId
    ||p.readerSchemaVersion!==source.readerSchemaVersion||!Number.isFinite(p.checkedAt)||p.checkedAt<=0||!Array.isArray(dataset.features)||dataset.features.length
    ||dataset.releaseId!==undefined||dataset.formalVersion!==undefined||dataset.cacheProof!==undefined)return false;
  try{
    const set=await readFormalReleaseSet({source,fetchJson:async<T>()=>p.releaseSet as T});
    return !set.worlds.includes(p.remoteWorldId)&&dataset.mergeVersion===`unpublished:${set.releaseId}:${p.remoteWorldId}`;
  }catch{return false;}
}
