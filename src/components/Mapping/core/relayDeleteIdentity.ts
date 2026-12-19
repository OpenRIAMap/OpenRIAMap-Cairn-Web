import {normalizeReviewPackageDeleteMarks, type ReviewPackageDeleteMark} from '@/components/Review/package';
import {metadataValidationError, type MetadataIssue} from '@/core/audit/contributionContract.mjs';
import {normalizeRuleSourceWorldId} from '@/core/project/worldIdentity';
import type {MountedFeatureRecord} from '@/configStudio/types';

export type DeleteIdentity=ReviewPackageDeleteMark&{className?:string;originalRecord?:Record<string,unknown>};
export const deleteIdentityKey=(item:DeleteIdentity,world='')=>JSON.stringify([normalizeRuleSourceWorldId(item.worldId||world),item.classCode||item.className||'',item.ID]);
export const deletePanelIdentity=(item:DeleteIdentity,world:string)=>({...item,Name:item.Name??'',worldId:normalizeRuleSourceWorldId(item.worldId||world),className:item.classCode||item.className});
export const deleteDraftIdentity=(item:DeleteIdentity,world:string)=>({ID:item.ID,Name:item.Name??'',...(item.OID?{OID:item.OID}:{}),...(item.originalRecord?{originalRecord:item.originalRecord}:{}),worldId:normalizeRuleSourceWorldId(item.worldId||world),...(item.classCode||item.className?{classCode:item.classCode||item.className}:{})});

/** Only verified raw formal records supply missing legacy identity fields. */
export function resolveRelayDeleteIdentities(items:readonly DeleteIdentity[],records:readonly MountedFeatureRecord[],currentWorld:string) {
  const locations=new Map<string,{ID:string;Name:string;worldId:string;classCode:string}>();
  for(const record of records){const value={ID:String(record.ID??''),Name:String(record.Name??''),worldId:normalizeRuleSourceWorldId(String(record.World??'')),classCode:String(record.Class??'')};locations.set(deleteIdentityKey(value),value);}
  const normalized=normalizeReviewPackageDeleteMarks(items.map(item=>({...item,...(item.worldId?{worldId:normalizeRuleSourceWorldId(item.worldId)}:{}),classCode:item.classCode||item.className})),[...locations.values()]);
  const issues:MetadataIssue[]=items.flatMap((item,index)=>{
    const value=normalized.deletes[index];
    if(item.ID&&value?.worldId&&value.classCode)return [];
    return [{featureId:item.ID||'(空 ID)',worldId:item.worldId||currentWorld,classCode:item.classCode||item.className,field:'Delete.json',path:'Delete.json/items/'+index,value:item,code:'PACKAGE_DELETE_AMBIGUOUS',message:'删除目标身份不完整或不唯一；请加载原世界正式数据并确认 worldId、classCode。未省略该删除标记。'}];
  });
  if(issues.length)throw metadataValidationError(issues);
  return normalized.deletes;
}
