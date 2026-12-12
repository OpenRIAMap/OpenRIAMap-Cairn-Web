import type {ConfigPackageV3,ConfigValidationIssue,MountedFeatureRecord} from './types';
import {railwayModel} from '../core/project/railwayModel';
import {matchesClassificationRange,resolveClassificationScope} from './classificationScope';
import {rawClassification} from '../core/project/navigationDefinition';
import {normalizedRecordWorld,rawFieldValue,parseFieldPath} from './featureRelations';
import {parseTurnout} from '../core/project/railTurnouts';
import {resolveEffectiveFields} from './runtime';

export function railModelConfigurationIssues(config:ConfigPackageV3):ConfigValidationIssue[] {
  const model=railwayModel(config);if(!model)return [];
  const issues:ConfigValidationIssue[]=[],settings=config.application!.preferences.railwayRoles!,shared=settings.selectors;
  const add=(path:string,message:string)=>issues.push({severity:'error',code:'rail-v2-configuration-invalid',path,message});
  for(const role of ['lines','platforms','stationAreas','stations','turnouts','displayLines','platformFootprints'] as const) {
    const range=shared[role]??[],bindings=model.fields[role],base='application/preferences/railwayRoles/model/fields/'+role;
    for(const [name,path] of Object.entries(bindings))try{parseFieldPath(path);}catch(error){add(base+'/'+name,(error as Error).message);}
    for(const path of resolveClassificationScope(config,range)) {
      const fields=resolveEffectiveFields(config,path);
      for(const [binding,key] of Object.entries(bindings)) {
        const root=key.split(/[.[]/)[0];
        const rowBinding=role==='turnouts'&&['lineId','lineEnabled','ioMode'].includes(binding)||role==='platforms'&&binding==='lineId'||role==='stations'&&binding==='platformId';
        if(rowBinding){
          const container=role==='stations'?model.fields.stations.platforms:role==='platforms'?model.fields.platforms.lines:model.fields.turnouts.lines;
          const schema=fields.find(f=>f.key===container)?.valueSchema?.items;
          if(!schema?.properties?.[root])add(base+'/'+binding,'集合项内字段不存在：'+container+'[*].'+key);
          continue;
        }
        if(!['ID','Name','World','Class','Kind','SKind','SKind2'].includes(root)&&!fields.some(f=>f.key===root||f.key===key))add(base+'/'+binding,'绑定字段不存在：'+key);
      }
    }
  }
  return issues;
}

export function railModelRecordIssues(config:ConfigPackageV3,records:MountedFeatureRecord[]):ConfigValidationIssue[] {
  const model=railwayModel(config);if(!model)return [];
  const issues:ConfigValidationIssue[]=[],shared=config.application!.preferences.railwayRoles!.selectors;
  const is=(record:MountedFeatureRecord,role:keyof typeof model.fields)=>matchesClassificationRange(shared[role]??[],rawClassification(record));
  const world=(record:MountedFeatureRecord)=>normalizedRecordWorld(config,record);
  const add=(record:MountedFeatureRecord,path:string,message:string,code='rail-v2-record-invalid',targetId?:string)=>issues.push({severity:'error',code,path:`mounted/${record.ID}/${path}`,message,...(targetId?{targetId}:{}),affectedFeatures:[{id:String(record.ID),name:String(record.Name??record.ID)}]});
  const target=(record:MountedFeatureRecord,id:unknown,role:keyof typeof model.fields,path:string)=>{
    const candidates=records.filter(r=>world(r)===world(record)&&is(r,role)&&rawFieldValue(r,model.fields[role].id)===id);
    if(typeof id!=='string'||!id||candidates.length!==1)add(record,path,'主引用缺失、歧义或目标角色不符。','rail-v2-reference-invalid',typeof id==='string'?id:undefined);
    return candidates.length===1?candidates[0]:undefined;
  };
  const owners=new Map<string,MountedFeatureRecord[]>();
  for(const record of records) {
    if(is(record,'lines')&&record.direction===3)add(record,'direction','新版运行线不能以 direction=3 表达展示角色，请迁移为 DPL。');
    if(is(record,'displayLines')&&Object.prototype.hasOwnProperty.call(record,'direction'))add(record,'direction','DPL 不保存 direction。');
    if(is(record,'platforms')) {
      const f=model.fields.platforms,rows=rawFieldValue(record,f.lines),sta=rawFieldValue(record,f.stationAreaId);
      if(record.Connect===false)add(record,'Connect','旧连接节点须显式迁移为 TOJ，不能继续充当乘客站台。');
      if(sta!==undefined&&sta!==null&&sta!=='')target(record,sta,'stationAreas',f.stationAreaId);
      if(!Array.isArray(rows))add(record,f.lines,'经行线必须是统一对象数组。');
      else for(const [index,row] of rows.entries()) {
        if(!row||typeof row!=='object'||Array.isArray(row)){add(record,f.lines+'['+index+']','经行线必须保存为具有 ID 子字段的对象。');continue;}
        target(record,rawFieldValue(row,f.lineId),'lines',f.lines+'['+index+'].'+f.lineId);
      }
    }
    if(is(record,'stations')) {
      const f=model.fields.stations,rows=rawFieldValue(record,f.platforms),seen=new Set<string>();
      if(rows!==undefined&&!Array.isArray(rows))add(record,f.platforms,'建筑站台列表必须是统一对象数组。');
      for(const [index,row] of (Array.isArray(rows)?rows:[]).entries()) {
        const id=rawFieldValue(row,f.platformId);
        if(typeof id==='string'&&seen.has(id))add(record,f.platforms+'['+index+']','站台重复列入同一建筑。');
        if(typeof id==='string')seen.add(id);
        const resolved=target(record,id,'platforms',f.platforms+'['+index+'].'+f.platformId);
        if(resolved){const key=world(record)+'/'+String(id),list=owners.get(key)??[];list.push(record);owners.set(key,list);}
      }
    }
    if(is(record,'platformFootprints'))target(record,rawFieldValue(record,model.fields.platformFootprints.stationAreaId),'stationAreas',model.fields.platformFootprints.stationAreaId);
    if(is(record,'stationAreas')) {
      const id=rawFieldValue(record,model.fields.stationAreas.displayLineId);
      if(id!==undefined&&id!==null&&id!=='')target(record,id,'displayLines',model.fields.stationAreas.displayLineId);
    }
    if(is(record,'turnouts')) {
      const parsed=parseTurnout(record,config,model,records);
      for(const d of parsed.diagnostics)add(record,d.path,d.message,'rail-v2-turnout-invalid');
      if(Object.prototype.hasOwnProperty.call(record,'Connect'))add(record,'Connect','TOJ 不再保存 Connect。');
      const rows=rawFieldValue(record,model.fields.turnouts.lines);
      if(Array.isArray(rows))for(const [index,row] of rows.entries())if(row&&typeof row==='object')for(const field of ['Overtaking','getin','getout','NextOT'])if(Object.prototype.hasOwnProperty.call(row,field))add(record,model.fields.turnouts.lines+'['+index+'].'+field,'TOJ 不保存乘客站台开关。');
    }
  }
  for(const [key,list] of owners)if(new Set(list.map(r=>String(r.ID))).size>1)for(const record of list)add(record,model.fields.stations.platforms,'站台 '+key+' 同时属于多个建筑，需明确处理，不能产生免费跨建筑连接。');
  return issues;
}
