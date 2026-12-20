import {parseFeatureOid} from '../../src/core/project/featureIdentity';
export {resolveSourceClassification,sourceClassificationClasses,SOURCE_CLASSIFICATION_POLICY} from '../../src/configStudio/sourceClassification';
export {planRailwayMigration} from '../../src/configStudio/railwayMigration';
import {c26RelationIssues} from '../../src/configStudio/c26Validation';
export {validateMediaPolicy} from '../../src/configStudio/mediaPolicy';
import {CONTRACT_CAPABILITIES,supportsContract} from '../../src/configStudio/contract';
export {CONTRACT_CAPABILITIES};
export {featureIdentityText,indexFeatureIdentity,parseFeatureOid,resolveFeatureIdentity,OID_PROTOCOL} from '../../src/core/project/featureIdentity';
import {recordClassificationEligible} from '../../src/configStudio/workflowClassificationGroup';
import { validateBusinessJsonRecords } from '../../src/configStudio/businessJsonValidation';
export { validateBusinessJsonRecords };
import { validateNavigationRecords } from '../../src/configStudio/navigationValidation';
export {stableConfigText as configurationSnapshotText} from '../../src/configRuntime/configurationFingerprint';
import {readableClassification} from '../../src/configRuntime/classificationCompatibility';
import {geometryTypeFromFeatureType} from '../../src/core/geometry/multipartGeometry';
import { File } from 'node:buffer';
import { createHash } from 'node:crypto';
import JSZip from 'jszip';
import { readRawNativePackage } from '../../src/configStudio/nativeArchive';
import { validateConfigPackage, resolveGeometryProfile, hasCategoryNode, readRecordPath, resolveEffectiveFields } from '../../src/configStudio/runtime';
import {recordFieldRequired} from '../../src/configStudio/optionalFieldValues';
import { readMultipartGeometry, validateMultipartGeometry } from '../../src/core/geometry/multipartGeometry';
import { recordCategory } from '../../src/configStudio/multipartPolicy';
import {validateV3WorkflowRecords} from '../../src/configStudio/workflowKernel';
import {assertStructureTargets} from '../../src/configStudio/structureCommit';
import {resolveNodeFieldSettings} from '../../src/configStudio/nodeFieldSettings';
import type { ConfigPackageV3, MountedFeatureRecord } from '../../src/configStudio/types';

export const rulesVersion='cairnmap-c27-production-5';
export const validateConfiguration=validateConfigPackage;
/** Freeze field meaning with the exact publication configuration, including conditional requiredness. */
export function describeAuditFields(config:ConfigPackageV3|undefined,record:MountedFeatureRecord) {
  if(!config)return {};
  const raw=recordCategory(record),path=readableClassification(config,raw)??raw;
  if(!hasCategoryNode(config,path))return {};
  return Object.fromEntries(resolveEffectiveFields(config,path).map(field=>[field.key,{required:recordFieldRequired(field,record),type:field.type,format:field.format??null,source:'frozen-configuration'}]));
}
export async function validateConfigurationArchive(bytes:Uint8Array) {
  const config=await readRawNativePackage(new File([bytes], 'configuration.zip') as unknown as globalThis.File) as ConfigPackageV3;
  if(!supportsContract('publication',config.contractRevision))throw Error('Publication requires supported contracts '+CONTRACT_CAPABILITIES.publication.map(v=>'c'+v).join(', ')+'.');
  const report=validateConfigPackage(config);
  if(!report.valid)throw Object.assign(Error('configuration-semantic-validation-failed'),{report});
  const zip=await JSZip.loadAsync(bytes),configBody=await zip.file('config.json')!.async('uint8array'),manifestBody=await zip.file('manifest.json')!.async('uint8array');
  return {config,report,configBody,manifestBody,configSha256:createHash('sha256').update(configBody).digest('hex'),manifestSha256:createHash('sha256').update(manifestBody).digest('hex'),rulesVersion};
}
export function validatePublishedRecords(config:ConfigPackageV3,records:MountedFeatureRecord[]){return validateConfigPackage(config,records);}
export function validateRecordGeometry(config:ConfigPackageV3,record:MountedFeatureRecord):string[] {
  const raw=recordCategory(record),path=readableClassification(config,raw)??raw,node=config.nodes.find(node=>JSON.stringify(node.path)===JSON.stringify(path));
  if(!hasCategoryNode(config,path)||!node)return ['configuration-unknown-final-classification'];
  const type=node.geometryType??geometryTypeFromFeatureType(record.Type);
  if(!type)return ['configuration-geometry-not-defined'];
  if(!recordClassificationEligible(config,path,type))return ['configuration-unknown-final-classification'];
  if(geometryTypeFromFeatureType(record.Type)!==type)return ['configuration-record-type-mismatch'];
  const profile=resolveGeometryProfile(config,path,type),read=readMultipartGeometry(record,type);
  const error=read.error??validateMultipartGeometry(read.geometry);
  return [...(!profile?.enabled?['configuration-geometry-disabled']:[]),...(error?[error]:[]),...(read.geometry&&read.geometry.parts.length>1&&!profile?.allowMultipleParts?['configuration-single-part-required']:[])];
}
function worldId(config:ConfigPackageV3,value:unknown):string|undefined {
  return config.application?.worlds.find(world=>[world.id,String(world.numericCode),world.prefix,world.label.zh,world.label.en].includes(String(value)))?.id;
}
export function validateIncomingRecord(config:ConfigPackageV3,record:MountedFeatureRecord,expectedWorld?:string):string[] {
  const errors=validateRecordGeometry(config,record);if(errors.length)return errors;
  const world=worldId(config,record.World);if(!world||expectedWorld&&world!==expectedWorld)return ['configuration-record-world-mismatch'];
  const raw=recordCategory(record),classification=readableClassification(config,raw)??raw,geometry=config.nodes.find(node=>JSON.stringify(node.path)===JSON.stringify(classification))!.geometryType??geometryTypeFromFeatureType(record.Type)!;
  const output={id:'incoming-record',...(config.contractRevision>=15?{classificationGroup:{selectors:[{id:'record',mode:'self' as const,path:classification}]}}:{classification}),geometry:{selected:geometry},assignments:[]};
  return validateV3WorkflowRecords(config,{outputs:[output]} as any,[{outputId:output.id,classification,geometry,record}] as any).map(issue=>issue.message);
}
export function validateIncomingBatch(config:ConfigPackageV3,created:MountedFeatureRecord[],existing:MountedFeatureRecord[],deletes:Array<{worldId:string;classCode:string;featureId:string}>=[],options:{checkAffectedStructures?:boolean;resolved?:Array<{recordIndex?:number;worldId:string;oid:string}>;reviewTeleportWorlds?:readonly string[]}={}):void {
  const identity=(record:MountedFeatureRecord)=>`${worldId(config,record.World)}:${record.ID}`;
  const writes=new Map<string,MountedFeatureRecord>();
  for(const record of created){
    const key=identity(record);
    if(writes.has(key))throw Error('configuration-record-id-duplicate');
    writes.set(key,record);
  }
  const removed=new Set(deletes.map(item=>JSON.stringify([item.worldId,item.classCode,item.featureId])));
  const resolvedTargets = new Map<number,MountedFeatureRecord>();
  const resolvedRemoved = new Set<MountedFeatureRecord>();
  if(options.resolved){
    const current=new Map<string,MountedFeatureRecord>();
    for(const record of existing){
      if(record.OID===undefined)continue;
      const key=JSON.stringify([worldId(config,record.World),record.OID]);
      if(current.has(key))throw Error('configuration-batch-oid-ambiguous');
      current.set(key,record);
    }
    for(const target of options.resolved){
      const original=current.get(JSON.stringify([target.worldId,target.oid]));
      if(!original||resolvedRemoved.has(original))throw Error('configuration-batch-oid-target-invalid');
      if(target.recordIndex!==undefined){
        const after=created[target.recordIndex];
        if(!after||worldId(config,after.World)!==target.worldId||resolvedTargets.has(target.recordIndex)||after.OID!==undefined&&after.OID!==target.oid)throw Error('configuration-batch-oid-plan-invalid');
        resolvedTargets.set(target.recordIndex,original);
      }
      resolvedRemoved.add(original);
    }
    for(const [recordIndex,record] of created.entries())if(record.OID!==undefined&&(!parseFeatureOid(record.OID)||!resolvedTargets.has(recordIndex)))throw Error('configuration-batch-oid-plan-invalid');
  }
  const surviving=existing.filter(record=>readableClassification(config,recordCategory(record))&&!removed.has(JSON.stringify([worldId(config,record.World),record.Class,record.ID]))).filter(record=>{
    if(options.resolved)return !resolvedRemoved.has(record);
    const update=writes.get(identity(record));if(update&&existing.filter(row=>identity(row)===identity(record)).length!==1)throw Error('configuration-record-id-ambiguous');return !update;
  });
  const final=[...surviving,...created];
  if(options.resolved){
    const ids=new Set<string>();
    for(const record of final){
      const key=identity(record);
      if(ids.has(key))throw Error('configuration-batch-id-duplicate');
      ids.add(key);
    }
  }
  const relations=c26RelationIssues(config,final,'error');if(relations.some(issue=>issue.severity==='error'))throw Object.assign(Error('configuration-inheritance-relations-invalid'),{issues:relations});
  // A legal BUD main→area-member edit invalidates untouched incoming relations;
  // it does not turn them into second-level relations or rewrite their records.
  const demotedHosts=new Set<string>();
  for(const [recordIndex,record] of created.entries()){
    const category=recordCategory(record),key=identity(record);
    if(category.class!=='BUD'||category.kind!=='SUB'||category.skind!=='BUM'||geometryTypeFromFeatureType(record.Type)!=='Polygon')continue;
    const matched=resolvedTargets.get(recordIndex);
    const prior=options.resolved?(matched?[matched]:[]):existing.filter(row=>identity(row)===key);
    if(prior.length!==1||prior[0].Class!=='BUD'||geometryTypeFromFeatureType(prior[0].Type)!=='Polygon')continue;
    const before=resolveNodeFieldSettings(config,recordCategory(prior[0])).value.structure,after=resolveNodeFieldSettings(config,category).value.structure;
    if(!before?.enabled||before.role!=='main'||!after?.enabled||after.role!=='member'||validateIncomingRecord(config,record,worldId(config,record.World)).length)continue;
    try{assertStructureTargets(config,[record],final.filter(row=>row!==record));demotedHosts.add(key);}catch{/* The edited member still fails the normal target validation below. */}
  }
  const businessJsonIssues=validateBusinessJsonRecords(config,created);
  if(businessJsonIssues.length)throw Object.assign(Error('configuration-batch-business-json-invalid: '+businessJsonIssues.slice(0,5)
    .map(issue=>issue.path+' · '+issue.message).join(' / ')),{issues:businessJsonIssues});
  if(options.checkAffectedStructures){
    const touched=new Set([...writes.keys(),...Array.from(resolvedRemoved,identity),...deletes.map(item=>`${item.worldId}:${item.featureId}`)]);
    const issues=final.flatMap(record=>{
      const role=resolveNodeFieldSettings(config,recordCategory(record)).value.structure;
      if(!role?.enabled||role.role!=='member')return [];
      const target=role.hostField?readRecordPath(record,role.hostField):undefined;
      const targetId=typeof target==='string'?target:undefined;
      const world=worldId(config,record.World);
      if(writes.get(identity(record))!==record&&!touched.has(`${world}:${targetId}`))return [];
      if(writes.get(identity(record))!==record&&demotedHosts.has(`${world}:${targetId}`))return [];
      try {assertStructureTargets(config,[record],final.filter(row=>row!==record));return [];}
      catch(error){return [{message:(error as Error).message,worldId:world,targetId,businessKey:targetId,affectedFeatures:[{id:String(record.ID)}]}];}
    });
    if(issues.length)throw Object.assign(Error('configuration-batch-structure-invalid'),{issues});
  }else assertStructureTargets(config,created,surviving);
  // Individual review may check complete affected worlds while other worlds
  // are still awaiting the same conversion. The final publication passes no
  // scope and validates the whole set. The caller cannot hide a touched world.
  const touchedWorlds=new Set([...created.map(record=>worldId(config,record.World)),...deletes.map(row=>row.worldId),...(options.resolved??[]).map(row=>row.worldId)]);
  const reviewWorlds=options.reviewTeleportWorlds===undefined?undefined:new Set(options.reviewTeleportWorlds);
  if(reviewWorlds&&(!Array.isArray(options.reviewTeleportWorlds)||reviewWorlds.size!==options.reviewTeleportWorlds.length||reviewWorlds.size!==touchedWorlds.size||[...touchedWorlds].some(world=>!reviewWorlds.has(world))))throw Error('configuration-review-world-scope-invalid');
  const navigationIssues=validateNavigationRecords(config,final,Boolean(options.checkAffectedStructures||reviewWorlds)).filter(issue=>issue.severity==='error'&&
    (!reviewWorlds||!issue.path?.endsWith('/teleport')||reviewWorlds.has(issue.worldId!)));
  if(navigationIssues.length)throw Object.assign(Error('configuration-navigation-relations-invalid'),{issues:navigationIssues});
}
export {orderFeatureFields} from '../../src/configStudio/featureFieldOrder';
export {FeatureRelationSnapshot,formatDataPath,normalizedRecordWorld,rawFieldValue} from '../../src/configStudio/featureRelations';
