import type {ConfigPackageV3,MountedFeatureRecord} from './types';
import {railwayModel} from '../core/project/railwayModel';
import {matchesClassificationRange,resolveClassificationScope} from './classificationScope';
import {rawClassification} from '../core/project/navigationDefinition';
import {rawFieldValue,normalizedRecordWorld,parseFieldPath} from './featureRelations';
import {RAIL_RETIRED_PATHS,c26RelationIssues} from './c26Validation';
import {railModelRecordIssues} from './railModelValidation';
import {confirmTurnoutLocation} from './turnoutDraft';
import {readMultipartGeometry} from '../core/geometry/multipartGeometry';

export type RailwayMigrationMappings={
  platformStationAreas?:Record<string,string>;
  buildingPlatforms?:Record<string,string[]>;
  footprintStationAreas?:Record<string,string>;
  stationDisplayLines?:Record<string,string>;
  turnouts?:Record<string,{Auto:boolean;Default?:string;MultiDir?:boolean;Control?:string;IOModes?:Record<string,0|1|2>}>;
};
export type RailwayMigrationIssue={id:string;field:string;code:string;message:string;candidates?:string[]};
export type RailwayMigrationResult={schemaVersion:'openriamap.railway-migration-plan.v1';world:string;ready:boolean;sourceModel:'legacy-v1';targetModel:'rail-v2';records:MountedFeatureRecord[];changes:Array<{id:string;fields:string[];from?:string;to?:string}>;issues:RailwayMigrationIssue[];mappingTemplate:RailwayMigrationMappings};
const own=(value:object,key:string)=>Object.prototype.hasOwnProperty.call(value,key);
const unique=(values:string[])=>[...new Set(values.filter(Boolean))];
const idList=(value:unknown):string[]=>Array.isArray(value)?value.flatMap(row=>typeof row==='string'?[row]:row&&typeof row==='object'&&typeof (row as Record<string,unknown>).ID==='string'?[(row as Record<string,unknown>).ID as string]:[]):[];
/** Pure, exact-key migration. Source records and historical archives are never
 * modified, and ambiguous business identities require a pinned mapping. */
export function planRailwayMigration(sourceConfig:ConfigPackageV3,targetConfig:ConfigPackageV3,input:MountedFeatureRecord[],world:string,mappings:RailwayMigrationMappings={}):RailwayMigrationResult{
  const model=railwayModel(targetConfig);if(!model)throw Error('rail-migration-target-model-required');
  const old=sourceConfig.application?.preferences.railwayRoles?.selectors,next=targetConfig.application!.preferences.railwayRoles!.selectors;
  if(!old)throw Error('rail-migration-source-roles-required');
  const records=structuredClone(input),issues:RailwayMigrationIssue[]=[],changes:RailwayMigrationResult['changes']=[],mappingTemplate:RailwayMigrationMappings={platformStationAreas:{},buildingPlatforms:{},footprintStationAreas:{},stationDisplayLines:{},turnouts:{}};
  const sameWorld=(r:MountedFeatureRecord)=>normalizedRecordWorld(targetConfig,r,world)===normalizedRecordWorld(targetConfig,{World:world} as MountedFeatureRecord);
  const role=(r:MountedFeatureRecord,key:keyof typeof old)=>sameWorld(r)&&r.Class==='RIL'&&matchesClassificationRange(old[key]??[],rawClassification(r));
  const fail=(r:MountedFeatureRecord,field:string,code:string,message:string,candidates?:string[])=>issues.push({id:String(r.ID),field,code,message,...(candidates?{candidates:unique(candidates)}:{})});
  const choose=(r:MountedFeatureRecord,field:string,values:string[],override?:string,required=false)=>{const ids=unique(values);if(override)return override;if(ids.length===1)return ids[0];if(ids.length>1||required)fail(r,field,'mapping-required','不能唯一确定主关系，请填写映射后重新预检。',ids);return undefined;};
  const set=(r:MountedFeatureRecord,path:string,value:unknown)=>{const parts=parseFieldPath(path);if(parts.some(p=>typeof p!=='string'||p==='*'))throw Error('rail-migration-write-path-invalid');let node=r as Record<string,unknown>;for(const part of parts.slice(0,-1)){const key=part as string;if(!node[key]||typeof node[key]!=='object'||Array.isArray(node[key]))node[key]={};node=node[key] as Record<string,unknown>;}if(value!==undefined)node[parts[parts.length-1] as string]=value;};
  const targetPath=(key:'displayLines'|'turnouts')=>{const paths=resolveClassificationScope(targetConfig,next[key]??[]);if(paths.length!==1||paths[0].class!=='RIL')throw Error('rail-migration-target-role-not-unique:'+key);return paths[0];};
  const reclassify=(r:MountedFeatureRecord,key:'displayLines'|'turnouts')=>{const path=targetPath(key);for(const k of ['Kind','SKind','SKind2','Skind','Skind2'])delete r[k];r.Class=path.class;if(path.kind)r.Kind=path.kind;if(path.skind)r.SKind=path.skind;if(path.skind2)r.SKind2=path.skind2;};
  if(records.some(r=>!sameWorld(r)))throw Error('rail-migration-single-world-snapshot-required');
  const ids=new Set<string>();for(const r of records.filter(sameWorld)){if(typeof r.ID!=='string'||!r.ID||ids.has(r.ID))fail(r,'ID','duplicate-id','ID 为空或重复。');ids.add(String(r.ID));}
  const areas=input.filter(r=>role(r,'stationAreas')),platforms=input.filter(r=>role(r,'platforms')),buildings=input.filter(r=>role(r,'stations'));
  const areaPlatforms=new Map(areas.map(r=>[String(r.ID),unique(RAIL_RETIRED_PATHS.stationAreas.filter(key=>['platforms','Platforms','PLFS','PLFs'].includes(key)).flatMap(key=>idList(r[key])))]));
  const platformArea=new Map<string,string>();
  for(const p of platforms.filter(r=>r.Connect!==false)){
    const direct=rawFieldValue(p,model.fields.platforms.stationAreaId),fromReverse=areas.filter(area=>(areaPlatforms.get(String(area.ID))??[]).includes(String(p.ID))).map(a=>String(a.ID)),override=mappings.platformStationAreas?.[String(p.ID)];
    if(typeof direct==='string'&&direct&&fromReverse.some(id=>id!==direct)&&!override)fail(p,model.fields.platforms.stationAreaId,'primary-reverse-conflict','现有主引用与兼容反向声明冲突，须显式确认主关系。',[direct,...fromReverse]);
    const selected=choose(p,model.fields.platforms.stationAreaId,[...(typeof direct==='string'&&direct?[direct]:[]),...fromReverse],override);
    if(selected)platformArea.set(String(p.ID),selected);else if(fromReverse.length>1)mappingTemplate.platformStationAreas![String(p.ID)]='';
  }
  const buildingLists=new Map<string,string[]>();
  for(const b of buildings){
    const aid=unique([...RAIL_RETIRED_PATHS.stations.flatMap(key=>idList(b[key])),...areas.filter(a=>RAIL_RETIRED_PATHS.stationAreas.filter(key=>!['platforms','Platforms','PLFS','PLFs','PFBID'].includes(key)).some(key=>a[key]===b.ID)).map(a=>String(a.ID))]);
    const inferred=unique([...idList(rawFieldValue(b,model.fields.stations.platforms)),...platforms.filter(p=>p.Connect!==false&&aid.includes(platformArea.get(String(p.ID))??'')).map(p=>String(p.ID))]);
    buildingLists.set(String(b.ID),mappings.buildingPlatforms?.[String(b.ID)]??inferred);
  }
  const ownership=new Map<string,string[]>();for(const [bid,pids] of buildingLists)for(const pid of pids)ownership.set(pid,[...(ownership.get(pid)??[]),bid]);
  for(const [pid,bids] of ownership)if(bids.length>1){const p=platforms.find(p=>p.ID===pid)!;fail(p,'platforms','multiple-buildings','同一乘客站台不能属于多个车站建筑。',bids);for(const bid of bids)mappingTemplate.buildingPlatforms![bid]=buildingLists.get(bid)!;}
  const footprintScope=next.platformFootprints??[],footprints=input.filter(r=>sameWorld(r)&&matchesClassificationRange(footprintScope,rawClassification(r))),footprintArea=new Map<string,string>();
  for(const p of footprints){const direct=rawFieldValue(p,model.fields.platformFootprints.stationAreaId),reverse=areas.filter(a=>a.PFBID===p.ID).map(a=>String(a.ID));const selected=choose(p,model.fields.platformFootprints.stationAreaId,[...(typeof direct==='string'&&direct?[direct]:[]),...reverse],mappings.footprintStationAreas?.[String(p.ID)],true);if(selected)footprintArea.set(String(p.ID),selected);else mappingTemplate.footprintStationAreas![String(p.ID)]='';}
  const areaDisplay=new Map<string,string>();
  for(const area of areas){const direct=rawFieldValue(area,model.fields.stationAreas.displayLineId),derived=footprints.filter(p=>footprintArea.get(String(p.ID))===String(area.ID)&&typeof p.LineID==='string').map(p=>String(p.LineID));const selected=choose(area,model.fields.stationAreas.displayLineId,[...(typeof direct==='string'&&direct?[direct]:[]),...derived],mappings.stationDisplayLines?.[String(area.ID)]);if(selected)areaDisplay.set(String(area.ID),selected);}
  for(const r of records.filter(sameWorld)){
    const before=input.find(item=>sameWorld(item)&&item.ID===r.ID)!,from=String(before.Kind??before.Class);
    if(role(before,'lines')&&before.direction===3){reclassify(r,'displayLines');delete r.direction;}
    if(role(before,'platforms')){
      if(before.Connect===false){
        reclassify(r,'turnouts');delete r.Connect;const f=model.fields.turnouts,rows=rawFieldValue(r,f.lines),definition=mappings.turnouts?.[String(r.ID)];
        if(Array.isArray(rows))for(const row of rows){if(!row||typeof row!=='object')continue;for(const key of ['Overtaking','getin','getout','NextOT'])delete (row as Record<string,unknown>)[key];const lineId=String(rawFieldValue(row,f.lineId));if(definition?.IOModes?.[lineId]!==undefined)set(row as MountedFeatureRecord,f.ioMode,definition.IOModes[lineId]);}
        if(!definition||typeof definition.Auto!=='boolean'){fail(r,f.automatic,'turnout-policy-required','旧连接节点没有可靠的 Auto/Default 意图，请显式确认。');mappingTemplate.turnouts![String(r.ID)]={Auto:false,Default:''};}
        else{set(r,f.automatic,definition.Auto);set(r,f.multiDirection,definition.MultiDir??false);if(definition.Control!==undefined)set(r,f.control,definition.Control);if(definition.Default)set(r,f.defaultLine,definition.Default);}
      }else if(platformArea.has(String(r.ID)))set(r,model.fields.platforms.stationAreaId,platformArea.get(String(r.ID)));
    }
    if(role(before,'stations')){set(r,model.fields.stations.platforms,(buildingLists.get(String(r.ID))??[]).map(ID=>{const old=rawFieldValue(before,model.fields.stations.platforms);const row=Array.isArray(old)?old.find(item=>rawFieldValue(item,model.fields.stations.platformId)===ID):undefined;return {...(row&&typeof row==='object'?structuredClone(row):{}),[model.fields.stations.platformId]:ID};}));for(const key of RAIL_RETIRED_PATHS.stations)delete r[key];}
    if(role(before,'stationAreas')){
      const f=model.fields.stationAreas,id=areaDisplay.get(String(r.ID));
      if(id)set(r,f.displayLineId,id);for(const key of RAIL_RETIRED_PATHS.stationAreas)delete r[key];
    }
    if(matchesClassificationRange(footprintScope,rawClassification(r))){
      const aid=footprintArea.get(String(r.ID));if(aid)set(r,model.fields.platformFootprints.stationAreaId,aid);
      const desired=areaDisplay.get(aid??'');
      if(own(r,'LineID')){if(typeof desired==='string'&&desired===r.LineID)delete r.LineID;else fail(r,'LineID','footprint-replacement-unproven','旧 LineID 与新站场展示线尚不能证明等价，保留原值并阻止准备。',typeof r.LineID==='string'?[r.LineID]:[]);}
    }
    const fields=unique([...Object.keys(before),...Object.keys(r)].filter(key=>JSON.stringify(before[key])!==JSON.stringify(r[key])));if(fields.length)changes.push({id:String(r.ID),fields,...(from!==String(r.Kind??r.Class)?{from,to:String(r.Kind??r.Class)}:{})});
  }
  // Resolve policy after every referenced RLE has its final role. Pure
  // geometry checks are shared with the real create/edit workflow.
  for(const r of records.filter(r=>sameWorld(r)&&matchesClassificationRange(next.turnouts??[],rawClassification(r)))){try{const geometry=readMultipartGeometry(r,'Point').geometry;if(!geometry)throw Error('缺少单点几何。');const result=confirmTurnoutLocation(targetConfig,r,geometry,records),f=model.fields.turnouts;if(!rawFieldValue(r,f.defaultLine)&&mappings.turnouts?.[String(r.ID)]&&result.defaultLine)set(r,f.defaultLine,result.defaultLine);}catch(e){fail(r,'lines','turnout-port-invalid',(e as Error).message);}}
  for(const issue of [...railModelRecordIssues(targetConfig,records),...c26RelationIssues(targetConfig,records)])if(issue.severity==='error')for(const feature of issue.affectedFeatures??[])fail({ID:feature.id} as MountedFeatureRecord,issue.path,issue.code,issue.message);
  changes.splice(0);for(const r of records){const before=input.find(item=>item.ID===r.ID)!;const fields=unique([...Object.keys(before),...Object.keys(r)].filter(key=>JSON.stringify(before[key])!==JSON.stringify(r[key])));if(fields.length)changes.push({id:String(r.ID),fields,...(before.Kind!==r.Kind?{from:String(before.Kind),to:String(r.Kind)}:{})});}
  return {schemaVersion:'openriamap.railway-migration-plan.v1',world,ready:!issues.length,sourceModel:'legacy-v1',targetModel:'rail-v2',records,changes,issues,mappingTemplate};
}
