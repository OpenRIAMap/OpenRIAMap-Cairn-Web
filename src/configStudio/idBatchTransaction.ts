import type {ConfigPackageV3,MountedFeatureRecord} from './types';
import {FeatureRelationSnapshot,formatDataPath,normalizedRecordWorld,rawFieldValue,setRawFieldValue,type DataPath} from './featureRelations';
import {matchesClassificationRange} from './classificationScope';
import {rawClassification} from '../core/project/navigationDefinition';

export type IdAssociation={sourceId:string;sourceName:string;world:string;path:string;value:string;renamed:boolean};
export type IdBatchWrite={before:MountedFeatureRecord;after:MountedFeatureRecord;paths:string[]};
export type IdBatchPlan={world:string;oldId:string;newId:string;input:string;configuration:ConfigPackageV3;revision:string;writes:IdBatchWrite[];associations:IdAssociation[];deleteOriginal?:{ID:string;Name:string;worldId:string;classCode:string}};
export type IdBatchSnapshot={config:ConfigPackageV3;records:MountedFeatureRecord[];world:string;revision:string};
const identity=(record:MountedFeatureRecord,config:ConfigPackageV3,world:string)=>normalizedRecordWorld(config,record,world)+'\0'+String(record.ID??'');
// Preserve ordering and all unknown values in the precondition. No partial or
// lossy content digest is used for stale-data checks.
export const idBatchInput=(snapshot:IdBatchSnapshot)=>JSON.stringify([snapshot.world,snapshot.revision,snapshot.records]);
export function inspectIdAssociations(snapshot:IdBatchSnapshot,oldId:string):IdAssociation[]{
  const world=normalizedRecordWorld(snapshot.config,{World:snapshot.world} as MountedFeatureRecord),matches=snapshot.records.filter(r=>normalizedRecordWorld(snapshot.config,r,snapshot.world)===world&&r.ID===oldId);
  if(matches.length!==1)throw Error('原 ID 缺失或不唯一，请重新加载当前数据。');
  const index=new FeatureRelationSnapshot(snapshot.config,snapshot.records,snapshot.revision,snapshot.world);
  return index.incoming(matches[0]).map(slot=>({sourceId:String(slot.source.ID),sourceName:String(slot.source.Name??''),world:normalizedRecordWorld(snapshot.config,slot.source,snapshot.world),path:formatDataPath(slot.path),value:slot.value,renamed:slot.declaration.matchField==='ID'}));
}
const nextFrame=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export async function prepareIdBatch(snapshot:IdBatchSnapshot,oldId:string,editedSource:MountedFeatureRecord,options:{signal?:AbortSignal;onProgress?:(done:number,total:number)=>void}={}):Promise<IdBatchPlan>{
  const check=()=>{if(options.signal?.aborted)throw new DOMException('已取消；尚未修改任何数据。','AbortError');};
  check();
  const input=idBatchInput(snapshot),records=structuredClone(snapshot.records),config=snapshot.config,world=normalizedRecordWorld(config,{World:snapshot.world} as MountedFeatureRecord),newId=String(editedSource.ID??'').trim();
  if(!newId||newId===oldId)throw Error('请先填写一个不同且非空的新 ID。');
  if(normalizedRecordWorld(config,editedSource,snapshot.world)!==world)throw Error('批量 ID 修改不能改变世界。');
  const byIdentity=new Map<string,MountedFeatureRecord>();
  for(const record of records){check();const key=identity(record,config,snapshot.world);if(byIdentity.has(key))throw Error('当前有效数据存在重复 ID：'+String(record.ID));byIdentity.set(key,record);}
  const source=byIdentity.get(world+'\0'+oldId);if(!source)throw Error('原 ID 已不存在，请重新预检。');
  if(String(source.Class)!==String(editedSource.Class))throw Error('ID 批量修改不能同时改变 Class。');
  if(byIdentity.has(world+'\0'+newId))throw Error('新 ID 已被其他要素占用。');
  const index=new FeatureRelationSnapshot(config,records,snapshot.revision,snapshot.world),associations:IdAssociation[]=[],writes=new Map<MountedFeatureRecord,IdBatchWrite>();
  const revisedSource=structuredClone(editedSource);
  if(Object.prototype.hasOwnProperty.call(source,'OID'))revisedSource.OID=source.OID;
  else delete revisedSource.OID;
  writes.set(source,{before:source,after:revisedSource,paths:['ID']});
  const slots=index.slots;
  for(let i=0;i<slots.length;i++){
    check();const slot=slots[i];
    if(slot.value===oldId&&slot.declaration.matchField==='ID'&&matchesClassificationRange(slot.declaration.targetScope,rawClassification(source))&&normalizedRecordWorld(config,slot.source,snapshot.world)===world){
      const targets=index.targets(slot.source,slot.value,slot.declaration);
      if(targets.length!==1)throw Error('引用目标歧义，不能安全更新：'+String(slot.source.ID)+' / '+formatDataPath(slot.path));
      if(targets[0]===source){
        let write=writes.get(slot.source);if(!write){write={before:slot.source,after:structuredClone(slot.source),paths:[]};writes.set(slot.source,write);}
        const path=formatDataPath(slot.path),value=rawFieldValue(write.after,path);
        // A source draft can deliberately change its own reference. Never undo
        // that edit merely because the before-image referenced the old ID.
        const renamed=value===oldId;if(renamed){setRawFieldValue(write.after,slot.path as DataPath,newId);write.paths.push(path);}
        associations.push({sourceId:String(slot.source.ID),sourceName:String(slot.source.Name??''),world,path,value:slot.value,renamed});
      }
    }
    if(i%100===0){options.onProgress?.(i,slots.length);await nextFrame();check();}
  }
  const final=records.map(record=>writes.get(record)?.after??record),errors=new FeatureRelationSnapshot(config,final,'id-batch-result',snapshot.world).validate('warning').filter(d=>d.severity==='error');
  if(errors.length)throw Error(errors.slice(0,5).map(d=>d.sourceId+'/'+d.path+'：'+d.message).join('\n'));
  check();options.onProgress?.(slots.length,slots.length);
  return {world,oldId,newId,input,configuration:config,revision:snapshot.revision,writes:[...writes.values()],associations,...(source.OID===undefined?{deleteOriginal:{ID:oldId,Name:String(source.Name??''),worldId:world,classCode:String(source.Class)}}:{})};
}
export function assertIdBatchCurrent(plan:IdBatchPlan,current:IdBatchSnapshot):void{
  if(plan.configuration!==current.config||plan.input!==idBatchInput(current))throw Error('配置、世界、数据或本地草稿已变化；请重新预检，未写入任何修改。');
}
