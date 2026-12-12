import type {ConfigPackageV3, ConfigValidationIssue, MountedFeatureRecord} from './types';
import {classificationScopeProblems, resolveClassificationScope, matchesClassificationRange} from './classificationScope';
import {resolveEffectiveFields} from './runtime';
import {fieldReferenceDeclarations, FeatureRelationSnapshot, parseFieldPath, schemaReferenceDeclarations} from './featureRelations';
import {rawClassification} from '../core/project/navigationDefinition';

/** Exact retired slots; no global deletion by key name. */
export const RAIL_RETIRED_PATHS = {
  stationAreas:['platforms','Platforms','PLFS','PLFs','PFBID','STBuilding','StBuilding','stBuilding','stationBuilding','stationBuildingId'],
  platformFootprints:['LineID'],
  stations:['Stations','stations','stationsgroup','stationsGroup','StationsGroup','Stationsgroup'],
} as const;

export function c26ConfigurationProblems(config:ConfigPackageV3,referenceContext:ConfigPackageV3=config):Array<{path:string;message:string}> {
  const issues:Array<{path:string;message:string}>=[];
  const add=(path:string,message:string)=>issues.push({path:'config/'+path,message});
  const model=config.application?.preferences.railwayRoles?.model;
  if(config.contractRevision<26&&model)add('application/preferences/railwayRoles/model','铁路显式模型版本最低要求 c26。');
  for(const workflow of config.workflows??[])for(const step of workflow.steps)for(const control of step.controls??[]){
    if(control.structuredField){
      const field=config.nodes.find(node=>node.nodeId===control.structuredField!.nodeId)?.fields.find(field=>field.fieldId===control.structuredField!.fieldId);
      if(config.contractRevision<26||control.kind!=='json'||field?.type!=='nested'||!field.valueSchema)add('workflows/'+workflow.id+'/controls/'+control.id,'嵌套体控件必须在 c26 中绑定有效的嵌套体字段。');
    }
    if(control.search?.excludeSourceId!==undefined&&config.contractRevision<26)add('workflows/'+workflow.id+'/controls/'+control.id,'排除自身搜索需要 c26。');
  }
  for(const node of config.nodes) {
    for(const field of node.fields) {
      const at=`nodes/${node.nodeId}/fields/${field.fieldId}`;
      const declarations=[...(field.inheritanceTarget?[{path:field.key,target:field.inheritanceTarget}]:[]),...schemaReferenceDeclarations(field.valueSchema,field.key)];
      if(config.contractRevision<26&&(field.type==='nested'||field.inheritanceTarget||declarations.length))add(at,'嵌套体和继承目标最低要求 c26。');
      if(field.type==='nested'&&(field.cardinality!=='single'||!field.valueSchema||!['array','object'].includes(field.valueSchema.type??'')))add(at,'嵌套体需要单一 object/array 容器及值结构声明。');
      if(field.format==='inheritanceTarget'&&(!field.inheritanceTarget||!['string','reference'].includes(field.type)))add(at,'继承目标格式需要字符串和明确的继承声明。');
      for(const {path,target} of declarations) {
        for(const message of classificationScopeProblems(target.targetScope,referenceContext))add(at+'/'+path,message);
        const targets=resolveClassificationScope(referenceContext,target.targetScope);
        if(!targets.length)add(at+'/'+path,'继承目标范围不能为空。');
        for(const key of [target.matchField,...target.fields])try{parseFieldPath(key);}catch(error){add(at+'/'+path,(error as Error).message);}
        if(new Set(target.fields).size!==target.fields.length)add(at+'/'+path,'继承字段重复。');
        for(const targetPath of targets) {
          const fs=resolveEffectiveFields(referenceContext,targetPath),match=fs.find(f=>f.key===target.matchField);
          if(target.matchField!=='ID'&&(!match||!['string','reference','number','enum'].includes(match.type)||match.cardinality!=='single'))add(at+'/'+path,'目标匹配字段必须是单个标量。');
          for(const selected of target.fields){const first=selected.split(/[.[]/)[0];if(!['ID','Name','World','Class','Kind','SKind','SKind2'].includes(first)&&!fs.some(f=>f.key===first||f.key.startsWith(first+'.')))add(at+'/'+path,'未定义的目标字段：'+selected);}
        }
      }
    }
    if(node.card?.mode==='fields')for(const item of node.card.items) {
      if((item.renderer==='capsules'||item.capsules)&&config.contractRevision<26)add(`nodes/${node.nodeId}/card/${item.id}`,'通用集合胶囊最低要求 c26。');
      if(item.renderer==='capsules') {
        const v=item.capsules;
        if(!v?.sources.length||!v.nameField||!v.colorField)add(`nodes/${node.nodeId}/card/${item.id}`,'胶囊来源、名称与颜色字段必须明确。');
        if(v)for(const path of [...v.sources,v.nameField,v.colorField])try{parseFieldPath(path);}catch(error){add(`nodes/${node.nodeId}/card/${item.id}`,(error as Error).message);}
        if(v?.terminalScope)for(const message of classificationScopeProblems(v.terminalScope,referenceContext))add(`nodes/${node.nodeId}/card/${item.id}`,message);
        if(v?.collection==='terminalTargets'&&!v.terminalScope)add(`nodes/${node.nodeId}/card/${item.id}`,'末端目标集合必须声明目标范围。');
      }
    }
  }
  if(config.contractRevision<26){const inspect=(value:unknown,path:string)=>{if(!value||typeof value!=='object')return;const object=value as Record<string,unknown>;if(object.mode==='classificationLineChoice'||object.kind==='field'&&object.fallbackField!==undefined)add(path,'分类线优先显示与字段取色回退需要 c26。');for(const [key,child] of Object.entries(object))inspect(child,path+'/'+key);};inspect(config.nodes.map(node=>node.geometryProfiles),'nodes/geometryProfiles');inspect(config.engine?.renderTemplates,'engine/renderTemplates');}
  if(config.contractRevision>=26)issues.push(...staticProjectionCycles(referenceContext).map(message=>({path:'config/nodes',message})));
  return issues;
}

/** Nodes are field queries, not relation classes: A.ref.B.ID need not expand B.ref. */
function staticProjectionCycles(config:ConfigPackageV3):string[] {
  const errors:string[]=[],done=new Set<string>(),active:string[]=[];let budget=30000;
  const visit=(nodeIndex:number,path:string):void=>{
    const node=config.nodes[nodeIndex],key=node.nodeId+':'+path;
    if(done.has(key))return;
    if(active.includes(key)){errors.push('字段继承展开循环：'+[...active,key].join(' → '));return;}
    if(--budget<0){if(!errors.length)errors.push('字段继承静态展开超过规模保护。');return;}
    active.push(key);
    const fields=resolveEffectiveFields(config,node.path),specs=fields.flatMap(fieldReferenceDeclarations);
    const spec=specs.filter(d=>path===d.path||path.startsWith(d.path+'.')).sort((a,b)=>b.path.length-a.path.length)[0];
    if(spec) {
      const suffix=path.slice(spec.path.length).replace(/^\./,'');
      const queries=suffix?[suffix]:spec.target.fields;
      for(const [index,target] of config.nodes.entries())if(matchesClassificationRange(spec.target.targetScope,target.path))for(const query of queries)visit(index,query);
    }
    active.pop();done.add(key);
  };
  config.nodes.forEach((node,index)=>resolveEffectiveFields(config,node.path).flatMap(fieldReferenceDeclarations).filter(d=>d.target.fields.length).forEach(d=>visit(index,d.path)));
  return [...new Set(errors)].slice(0,20);
}

export function c26RelationIssues(config:ConfigPackageV3,records:MountedFeatureRecord[],missing:'warning'|'error'='error'):ConfigValidationIssue[] {
  if(config.contractRevision<26||!records.length)return [];
  const snapshot=new FeatureRelationSnapshot(config,records,'validation');
  const issues:ConfigValidationIssue[]=snapshot.validate(missing).map(d=>({severity:d.severity,code:'reference-'+d.code,path:'mounted/'+d.sourceId+'/'+d.path,message:d.message+(d.targetId?' '+d.targetId:''),targetId:d.targetId,affectedFeatures:[{id:d.sourceId,name:d.sourceId}]}));
  if(config.application?.preferences.railwayRoles?.model?.version==='rail-v2') {
    const selectors=config.application.preferences.railwayRoles.selectors;
    for(const record of records)for(const role of ['stationAreas','stations','platformFootprints'] as const)if(matchesClassificationRange(selectors[role]??[],rawClassification(record)))for(const path of RAIL_RETIRED_PATHS[role])if(Object.prototype.hasOwnProperty.call(record,path))issues.push({severity:'error',code:'rail-retired-reference',path:`mounted/${record.ID}/${path}`,message:'新铁路模型不接受退役字段；请使用显式迁移入口。',affectedFeatures:[{id:String(record.ID),name:String(record.Name??record.ID)}]});
  }
  return issues;
}
