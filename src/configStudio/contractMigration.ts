import {migrateC25Text} from './c25Migration';
import {CONTRACT_CAPABILITIES,formatContractRevision,isNativeConfigRevision} from './contract';
import {defaultHalo} from './halo';
import {validateNativeStructure} from './nativeContractValidation';
import {migrateC15Nodes,migrateC15Workflow} from './c15Migration';
import {migrateC16Nodes,migrateC16Workflow} from './c16Migration';
import {migrateC17Nodes} from './c17Migration';
import {migrateC18Nodes,migrateC18Workflow,migrateC18Application,migrateC18Ranges} from './c18Migration';
import {migrateC20Settings,type C20RetirementSource} from './c20Migration';
import {migrateC21Package,migrateC21Workflow,migrateC21LookupTables} from './c21Migration';
import {migrateC19Render} from './c19Migration';
import {syncWorkflowClassification} from './systemClassification';
import type {CategoryNode,ConfigPackageV3,GeometryKind,GeometryProfile,LookupTable,RenderStyle,WorkflowDefinition} from './types';

export type MigrationKind='package'|'node'|'classTree'|'workflow';
export type MigrationChange={id:string;kind:'default'|'converted'|'removed'|'optional'|'unresolved';component:string;path:string;message:string;before?:unknown;after?:unknown};
export type MigrationReport={schemaVersion:'cairnmap.contract-migration.v1';source:number;target:number;steps:string[];migratorVersion:string;changes:MigrationChange[];dismissed:string[];sourceSha256?:string;resultSha256?:string};
type Document=C20RetirementSource & {contractRevision:number;lookupTables?:LookupTable[];workflow?:WorkflowDefinition;workflows?:WorkflowDefinition[]};
export type MigrationStep={from:number;to:number;kinds:readonly MigrationKind[];apply:(document:Document,changes:MigrationChange[],context?:ConfigPackageV3)=>void};
const change=(changes:MigrationChange[],path:string,after:unknown)=>changes.push({id:`c13-c14:${path}`,kind:'default',component:'render',path,message:'新增必填 Halo 设置，默认关闭以保留原显示。',after:structuredClone(after)});

/** Same component transform is used by full packages, node and Class-tree imports.
 * Partial condition styles intentionally inherit the parent halo. */
export function addC14ProfileDefaults(profile:GeometryProfile,geometry:GeometryKind,changes:MigrationChange[]=[],root="geometryProfile"):void {
  const style=(value:RenderStyle,at:string,geometry:GeometryKind,point:boolean,partial:boolean)=>{
    const set=(host:{halo?:import('./types').HaloSettings},path:string)=>{if(!host.halo){host.halo=defaultHalo();change(changes,path,host.halo);}};
    const symbol=value.pointSymbol;
    if(symbol){
      if(symbol.kind==='shape')set(symbol.shape,at+'/pointSymbol/shape/halo');
      else {
        set(symbol.fallback,at+'/pointSymbol/fallback/halo');
        if(symbol.kind==='icon'){
          if(symbol.icon.mode==='single')set(symbol.icon.item,at+'/pointSymbol/icon/item/halo');
          else symbol.icon.entries.forEach((row,i)=>set(row.item,`${at}/pointSymbol/icon/entries/${i}/item/halo`));
        }else if(symbol.image.mode==='valueMap')symbol.image.entries.forEach((row,i)=>set(row.presentation,`${at}/pointSymbol/image/entries/${i}/presentation/halo`));
        else set(symbol.image.presentation,at+'/pointSymbol/image/presentation/halo');
      }
    } else if(!partial&&!point&&geometry!=='Point')set(value,at+'/halo');
  };
  for(const rule of profile.zoomPriority.rules){
    const at=`${root}/rules/${rule.id}/style`;
    const point=geometry==='Point'||rule.representation==='point';
    if(rule.style||(!point&&rule.representation!=='hidden'&&rule.representation!=='labelOnly')){
      rule.style??={};style(rule.style,at,geometry as GeometryKind,point,rule.representation==='hidden'||rule.representation==='labelOnly');
    }
    for(const branch of rule.conditionalOverrides??[])if(branch.style)style(branch.style,`${at}/conditionalOverrides/${branch.id}`,geometry as GeometryKind,branch.representation==='point'||point,true);
  }
}

export function addC14NodeDefaults(nodes:CategoryNode[],changes:MigrationChange[]=[]):void {
  for(const node of nodes)for(const [geometry,profile] of Object.entries(node.geometryProfiles))if(profile)addC14ProfileDefaults(profile,geometry as GeometryKind,changes,`nodes/${node.nodeId}/geometryProfiles/${geometry}`);
}

import {migrateWorkflowLayout} from './workflowLayout';
import {AUDIT_DEFAULT_PRICES,AUDIT_ENDPOINT_KEYS} from '../core/audit/auditSettings';

export const MIGRATION_STEPS:readonly MigrationStep[]=[{
  from:13,to:14,kinds:['package','node','classTree','workflow'],
  apply(document,changes){
    if(document.nodes)addC14NodeDefaults(document.nodes,changes);
    changes.push({id:'c13-c14:identity',kind:'converted',component:document.workflow?'workflow':'contract',path:'contractRevision',message:'c13 → c14；未变化的字段、工作流、信息卡及全局规则保持原值。',before:13,after:14});
  },
},{
  from:14,to:15,kinds:['package','node','classTree','workflow'],
  apply(document,changes,context){
    if(document.nodes)migrateC15Nodes(document.nodes,changes);
    const config='schemaVersion' in document&&document.schemaVersion==='cairnmap.config-package.v3'?document as ConfigPackageV3:context;
    for(const workflow of document.workflow?[document.workflow]:document.workflows??[])migrateC15Workflow(workflow,config,changes);
    if(config){const target={...config,contractRevision:15 as const};if(document.workflow)document.workflow=syncWorkflowClassification(target,document.workflow);if(document.workflows)document.workflows=document.workflows.map(workflow=>syncWorkflowClassification(target,workflow));}
  },
},{
  from:15,to:16,kinds:['package','node','classTree','workflow'],
  apply(document,changes,context){
    const config='schemaVersion' in document&&document.schemaVersion==='cairnmap.config-package.v3'?document as ConfigPackageV3:context;
    for(const workflow of document.workflow?[document.workflow]:document.workflows??[])migrateC16Workflow(workflow,config,changes);
    if(document.nodes)migrateC16Nodes(document.nodes,config,changes);
    changes.push({id:'c15-c16:identity',kind:'converted',component:'contract',path:'contractRevision',message:'c15 → c16；新增专用绑定，普通内容保持。',before:15,after:16});
  },
},{
  from:16,to:17,kinds:['package','node','classTree','workflow'],
  apply(document,changes){
    if(document.nodes)migrateC17Nodes(document.nodes,changes);
    changes.push({id:'c16-c17:identity',kind:'converted',component:'contract',path:'contractRevision',message:'c16 → c17；固定及映射图片明确保存来源形式，工作流和其他规则保持。',before:16,after:17});
  },
},{
  from:17,to:18,kinds:['package','node','classTree','workflow'],
  apply(document,changes,context){
    const config='schemaVersion' in document&&document.schemaVersion==='cairnmap.config-package.v3'?document as ConfigPackageV3:context;
    if(document.nodes)migrateC18Nodes(document.nodes,config,changes);
    if(config===document)migrateC18Application(config,changes);
    if(document.workflow)document.workflow=migrateC18Workflow(document.workflow,config);
    if(document.workflows)document.workflows=document.workflows.map(workflow=>migrateC18Workflow(workflow,config));
    migrateC18Ranges(document,changes);
    changes.push({id:'c17-c18:identity',kind:'converted',component:'contract',path:'contractRevision',message:'c17 → c18；配置发布修订 r 保持为正式基线。',before:17,after:18});
  },
},{
  from:18,to:19,kinds:['package','node','classTree','workflow'],
  apply(document,changes,context){
    const full = 'schemaVersion' in document && document.schemaVersion === 'cairnmap.config-package.v3';
    if (document.nodes) migrateC19Render(document.nodes, full ? document as ConfigPackageV3 : undefined, full ? undefined : context, changes);
    changes.push({id:'c18-c19:identity',kind:'converted',component:'contract',path:'contractRevision',message:'c18 → c19；配置发布修订 r 保持正式基线。',before:18,after:19});
  },
},{
  from:19,to:20,kinds:['package','node','classTree','workflow'],
  apply(document,changes){
    migrateC20Settings(document,changes);
    changes.push({id:'c19-c20:identity',kind:'converted',component:'contract',path:'contractRevision',message:'c19 → c20；配置发布修订 r 保持正式基线。',before:19,after:20});
  },
},{from:20,to:21,kinds:['package','node','classTree','workflow'],apply(document,changes,context){
 if('schemaVersion' in document&&document.schemaVersion==='cairnmap.config-package.v3')migrateC21Package(document as ConfigPackageV3,changes);
 else {migrateC21LookupTables(document.lookupTables??[],context?.application);if(document.workflow)document.workflow=migrateC21Workflow(document.workflow,context);for(const n of document.nodes??[])if(!n.fields.some(f=>f.key==='tags.dataset'))n.fields.push({fieldId:'system-tags-dataset',key:'tags.dataset',scope:'tags',type:'string',cardinality:'single',input:'select',dynamicSource:'dataset-directory',labels:{zh:'所属数据集',en:'Dataset'},description:{zh:'',en:''}});}
}},{from:21,to:22,kinds:['package','node','classTree','workflow'],apply(document,changes){
 if(document.workflow)document.workflow=migrateWorkflowLayout(document.workflow);
 if(document.workflows)document.workflows=document.workflows.map(migrateWorkflowLayout);
 if('application' in document&&document.application){const app=(document as ConfigPackageV3).application!;app.preferences.auditCalculationDefaults={...AUDIT_DEFAULT_PRICES};for(const key of AUDIT_ENDPOINT_KEYS)app.review[key]=app.review.control;}
 changes.push({id:'c21-c22:layout',kind:'converted',component:'workflow',path:'contractRevision',message:'c21 → c22；分栏显式排序，审计默认值为 0，读取接口沿用现役 control。',before:21,after:22});
}},{from:22,to:23,kinds:['package','node','classTree','workflow'],apply(_document,changes){
 changes.push({id:'c22-c23:output-label',kind:'optional',component:'workflow',path:'contractRevision',message:'c22 -> c23: optional output display names; identity, data and layout preserved.',before:22,after:23});
}},{from:23,to:24,kinds:['package','node','classTree','workflow'],apply(document,changes){
 if('application' in document&&document.application)(document as ConfigPackageV3).application!.preferences.roadContinuousRendering=false;
 changes.push({id:'c23-c24:road-continuity',kind:'optional',component:'application',path:'application/preferences/roadContinuousRendering',message:'c23 → c24：道路连续显示默认关闭，保留已有道路样式、数据和导航规则。',before:23,after:24});
}},{from:24,to:25,kinds:['package','node','classTree','workflow'],apply(document,changes,context){
 migrateC25Text(document,changes,context);
}},{from:25,to:26,kinds:['package','node','classTree','workflow'],apply(document,changes){
 const full=document as unknown as ConfigPackageV3;
 if(full.application?.preferences.railwayRoles&&!full.application.preferences.railwayRoles.model)full.application.preferences.railwayRoles.model={version:'legacy-v1'};
 changes.push({id:'c25-c26:declared-relations',kind:'optional',component:'contract',path:'contractRevision',message:'新增通用嵌套体与继承能力；铁路旧模型保持，正式铁路转换须单独预检并配对激活。',before:25,after:26});
}},{from:26,to:27,kinds:['package','node','classTree','workflow'],apply(_document,changes){
 changes.push({id:'c26-c27:explicit-capsule-modes',kind:'optional',component:'contract',path:'contractRevision',message:'c27新增通用/固定结构去重及独立采集表单绑定；没有模式声明的历史集合保持精确名称去重，其他内容不自动改写。',before:26,after:27});
}}];

/** Injected registries are for window/chain tests; production always uses known capabilities. */
export function migrationChain(source:number,target:number,kind:MigrationKind,steps:readonly MigrationStep[]=MIGRATION_STEPS,known:readonly number[]=CONTRACT_CAPABILITIES.native):MigrationStep[]{
  if(!known.includes(source)||!known.includes(target))throw Error(`未知契约：${formatContractRevision(source)} → ${formatContractRevision(target)}。`);
  if(source>target)throw Error('不支持契约降级，请先明确升级当前工作稿。');
  if(source<Math.max(CONTRACT_CAPABILITIES.migration.baseline,target-CONTRACT_CAPABILITIES.migration.previousVersions))throw Error('来源超出自动迁移窗口；请使用受支持的完整包历史迁移工具。');
  const result:MigrationStep[]=[];
  for(let version=source;version<target;version++){
    const matches=steps.filter(step=>step.from===version&&step.to===version+1&&step.kinds.includes(kind));
    if(matches.length!==1)throw Error(`缺少或重复的 ${formatContractRevision(version)} → ${formatContractRevision(version+1)} ${kind} 迁移步骤。`);
    result.push(matches[0]);
  }
  return result;
}
export function migrateContract<T extends Document>(input:T,target:number,kind:MigrationKind,context?:ConfigPackageV3):{document:T;report:MigrationReport}{
  const chain=migrationChain(input.contractRevision,target,kind),document=structuredClone(input),changes:MigrationChange[]=[];
  const full=(value:Document)=>'schemaVersion' in value&&value.schemaVersion==='cairnmap.config-package.v3';
  const check=(value:Document)=>{
    // Validate fragments at every hop with the same strict node/workflow shapes.
    // Their real dependency and business checks still run against the destination
    // package; this wrapper must not invent project bindings for a fragment.
    const shape=full(value)?value:{schemaVersion:'cairnmap.config-package.v3',packageId:'migration-structure',projectId:'migration-structure',revision:0,displayName:{zh:'',en:''},contractRevision:value.contractRevision,registries:{cardLayouts:[],cardComponents:[],displayProfiles:[],specialDisplayLogic:[],workflowControls:[],workflowBlocks:[]},nodes:value.nodes??[],workflows:value.workflow?[value.workflow]:[]};
    const nodes=Array.isArray(value.nodes)?value.nodes:[];
    const referenceContext=!full(value)&&context&&(kind==='node'||kind==='classTree')?{...context,nodes:[...context.nodes.filter(node=>!nodes.some(candidate=>candidate?.path&&(kind==='classTree'?candidate.path.class===node.path.class:(['class','kind','skind','skind2'] as const).every(key=>(candidate.path[key]??'')===(node.path[key]??''))))),...nodes]}:undefined;
    const issues=validateNativeStructure(shape,{referenceContext});if(issues.length)throw Error(issues.map(issue=>`${issue.path}：${issue.message}`).join('\n'));
  };
  check(document);
  for(const step of chain){step.apply(document,changes,context);document.contractRevision=step.to;check(document);}
  return {document,report:{schemaVersion:'cairnmap.contract-migration.v1',source:input.contractRevision,target,steps:chain.map(step=>`c${step.from} → c${step.to}`),migratorVersion:target>=27?'c27-1':target>=26?'c26-1':target>=25?'c25-1':target>=24?'c24-1':target>=23?'c23-1':target>=22?'c22-1':target>=21?'c21-1':target>=20?'c20-1':target>=19?'c19-1':'c18-1',changes,dismissed:[]}};
}
export function migratePackageToContract(input:ConfigPackageV3,target:number=CONTRACT_CAPABILITIES.latest){
  if(!isNativeConfigRevision(input.contractRevision))throw Error('未知契约，不能升级。');
  const result=migrateContract(input,target,'package');
  return {config:result.document,report:result.report};
}
/** Stable historical entrypoint: adding c15 must not change what "to c14" means. */
export const migratePackageToC14=(input:ConfigPackageV3)=>migratePackageToContract(input,14);
export const migratePackageToC15=(input:ConfigPackageV3)=>migratePackageToContract(input,15);
export const migratePackageToC16=(input:ConfigPackageV3)=>migratePackageToContract(input,16);
export const migratePackageToC17=(input:ConfigPackageV3)=>migratePackageToContract(input,17);
