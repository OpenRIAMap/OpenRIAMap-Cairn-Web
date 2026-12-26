import { loadRuleDataSnapshotForWorld, normalizeRuleSourceWorldId } from './ruleDataSources';
import { ruleView } from './ruleView';
import type { Purpose, ViewIdentity } from '@/core/data/contract';
import { bumpTemporaryRuleDeleteIdsRevision, bumpTemporaryRuleOverrideIdsRevision,
  bumpTemporaryRuleSourcesRevision } from './temporaryRuleSession';

export type TempRuleSource = {
  uid: string;
  worldId: string;
  label?: string;
  enabled: boolean;
  items: any[];
};

export type EffectiveRuleItemsResult = {
  worldId: string;
  items: any[];
  enabledTempSources: TempRuleSource[];
  overrideIds: Set<string>;
  deleteIds: Set<string>;
  signature: string;
  sharedIndexKey: string;
  view: ViewIdentity;
  sourceRevision: string;
  overrideRevision: string;
  deleteRevision: string;
};

export async function loadEffectiveRuleItemsForWorld(
  worldId:string, opt?:{fetcher?:(url:string)=>Promise<any[]>;purpose?:Purpose},
):Promise<EffectiveRuleItemsResult>{
  const wid=normalizeRuleSourceWorldId(worldId);
  const {dataset}=await loadRuleDataSnapshotForWorld(wid);
  const view=ruleView(dataset,wid,opt?.purpose);
  const {enabled,overrideIds,deleteIds,revisions}=view;
  return {
    worldId:wid,items:view.records,signature:view.key,sharedIndexKey:view.sharedIndexKey,view:view.identity,
    enabledTempSources:enabled,overrideIds,deleteIds,
    sourceRevision:enabled.length?revisions.sourceRevision:'',
    overrideRevision:enabled.length?revisions.overrideRevision:'',
    deleteRevision:deleteIds.size?revisions.deleteRevision:'',
  };
}

export function bumpTempRuleSourcesRevision(): string {
  return bumpTemporaryRuleSourcesRevision();
}

export function bumpTempRuleOverrideIdsRevision(): string {
  return bumpTemporaryRuleOverrideIdsRevision();
}

export function bumpTempRuleDeleteIdsRevision(): string {
  return bumpTemporaryRuleDeleteIdsRevision();
}
