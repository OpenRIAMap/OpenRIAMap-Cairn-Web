import {getApplicationContext} from '@/core/project/applicationRuntime';
import {getRuntimeConfiguration} from '@/configRuntime/runtimeDataView';
import {selectRecords, type ViewSource} from '@/core/data/selection';
import type {Purpose, Row} from '@/core/data/contract';
import type {RuleWorldDataset} from './sourceTypes';
import {readTemporaryRuleDeleteIdsForWorld, readTemporaryRuleOverrideIdsForWorld,
  readTemporaryRuleSourcesForWorld, temporaryRuleRevisions, temporaryViewRevision} from './temporaryRuleSession';

// A local preview / old format may lack a published version. Such identities never
// leave the process and are ineligible for supplemental reads or persistent caching.
const tokens=new WeakMap<object,number>();
let next=0;
function token(value?:object){
  if(!value)return 0;
  if(!tokens.has(value))tokens.set(value,++next);
  return tokens.get(value)!;
}
export function ruleViewSource(dataset:Partial<RuleWorldDataset>,worldId:string,configuration?:object):ViewSource{
  const context=getApplicationContext();
  const {projectId,environmentId,generation,instanceId}=context;
  const version=dataset.formalVersion;
  const published=!!dataset.releaseId && version!=null && String(version).trim()!=='' &&
    Number.isSafeInteger(Number(version))&&Number(version)>=0;
  if(dataset.worldId&&dataset.worldId!==worldId)throw Error('SNAPSHOT_MISMATCH');
  const sourceRef=JSON.stringify([dataset.sourceId,dataset.transportId,dataset.sourceGeneration,dataset.readerSchemaVersion,
    dataset.resourceGroupId,dataset.remoteWorldId,dataset.effectiveReaderProtocol,dataset.browseRef]);
  return {projectId,environmentId,worldId,sourceRef,
    contextRef:JSON.stringify([instanceId,generation,token(configuration??getRuntimeConfiguration())]),
    snapshotRef:published?JSON.stringify([dataset.releaseId,dataset.publicationId,dataset.publicationVersion,
      dataset.bindingRevision,dataset.contentSha256,dataset.cacheProof?.featuresSha256]):'local/'+token(dataset),
    worldVersion:published?Number(version):0,
    coverageRef:JSON.stringify(['world',dataset.localRecovery?.cachedAt,dataset.cacheProof?.featureCount,
      dataset.unpublished?.releaseSet?.releaseId,dataset.features?.length])};
}

export const ruleId=(record:Row)=>String(record?.ID??'').trim();
export function ruleView(dataset:Partial<RuleWorldDataset>,worldId:string,
  request:'active'|Purpose|'standalone'='active',configuration?:object){
  const enabled=request==='formal'||request==='standalone'?[]:readTemporaryRuleSourcesForWorld(worldId).filter(t=>
    t?.enabled && t.uid && (t.worldId??worldId)===worldId && Array.isArray(t.items));
  const purpose=request==='standalone'?'preview':request==='active'?(enabled.length?'preview':'formal'):request;
  const overrideIds=enabled.length?readTemporaryRuleOverrideIdsForWorld(worldId):new Set<string>();
  const deleteIds=enabled.length?readTemporaryRuleDeleteIdsForWorld(worldId):new Set<string>();
  const revisions=temporaryRuleRevisions();
  const overlay=enabled.length?{
    id:JSON.stringify([enabled.map(t=>t.uid),revisions]),revision:temporaryViewRevision(),
    groups:enabled.map(t=>t.items as Row[]),overrides:overrideIds,deleted:deleteIds,
  }:undefined;
  const source=ruleViewSource(dataset,worldId,configuration);
  const selection=selectRecords(source,dataset.features??[],overlay,purpose,ruleId);
  // Only for derived indices paired with a signature of their configuration dependencies.
  // A navigation toggle alone must not invalidate the shared station/line relationships.
  const sharedIndexKey=source.snapshotRef.startsWith('local/')?selection.key:JSON.stringify([
    source.projectId,source.environmentId,source.sourceRef,
    {...selection.identity,contextRef:getApplicationContext().instanceId},
  ]);
  return {...selection,sharedIndexKey,overrideIds,deleteIds,revisions,enabled};
}
