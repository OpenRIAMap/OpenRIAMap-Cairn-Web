import {integrate,subset,transferTree,type VisualFragment,type VisualConflict} from './categoryVisuals';
import {inspectConfigZip} from './archivePolicy';
import {supportsContract,type CategoryContractRevision} from './contract';
import {migrateContract,type MigrationReport} from './contractMigration';
import { dictionaryDependencies, dictionaryTableIds, remapDictionaryDependencies, type DictionaryFieldDependency } from './dictionaryDependencies';
import { linkCardInheritance } from './cardInheritance';
import { syncSystemClassification } from './systemClassification';
import { incomingNodeFieldSettings } from './nodeFieldSettings';
import JSZip from 'jszip';
import type { CategoryNode, ClassificationPath, ConfigPackageV3, ConfigValidationReport, FieldDefinition, LookupTable, RenderLogicTemplate, RenderDensityGroup } from './types';
import { classificationPathKey, parentClassificationPath, pathDepth, resolveIncomingFields, resolveCardConfiguration, inheritanceControls, validateConfigPackage } from './runtime';
import { validateNativeStructure } from './nativeContractValidation';
import { createBlankV32Package } from './v32Defaults';
import { migrateConfigToR9 } from './r9Migration';
import { resolveLogicModules } from './c19Render';
import { newConfigId } from './renderRuleTemplates';

export type CategoryArtifactPayload={visuals?:VisualFragment;schemaVersion:'cairnmap.category-artifact.v1'|'cairnmap.category-artifact.v2';contractRevision:CategoryContractRevision;resources?:ConfigPackageV3['resources'];fieldDependencies?:DictionaryFieldDependency[];lookupTables?:LookupTable[];renderDependencies?:{templates:RenderLogicTemplate[];groups:RenderDensityGroup[]};kind:'node'|'classTree';projectId:string;classCode:string;path:ClassificationPath;nodes:CategoryNode[];ancestors:ClassificationPath[];engineFingerprint:string};
export type CategoryArtifact={payload:CategoryArtifactPayload;sha256:string};
// Export/read context belongs to the local operation, never to the file format.
// Imports always validate against their destination rather than this source.
const artifactContexts=new WeakMap<CategoryArtifact,ConfigPackageV3>();
export function categoryStableText(value:unknown):string {if(Array.isArray(value))return '['+value.map(categoryStableText).join(',')+']';if(value&&typeof value==='object')return '{'+Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+categoryStableText(v)).join(',')+'}';return JSON.stringify(value);}
async function digest(value:unknown):Promise<string>{return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(categoryStableText(value))))].map(b=>b.toString(16).padStart(2,'0')).join('');}
function inheritedFieldText(field:FieldDefinition,config:ConfigPackageV3):string{
  const {fieldId:_id,overrideOf:_override,...definition}=field;
  if(config.contractRevision>=10){const original=config.nodes.flatMap(node=>node.fields).find(row=>row.fieldId===field.fieldId);definition.inheritance=original?.inheritance??field.inheritance;if(field.optionsTableId||field.optionTable)delete definition.options;}
  return categoryStableText(definition);
}

function checkPayload(payload:CategoryArtifactPayload,context?:ConfigPackageV3) {
  if(!payload||!supportsContract('category',payload.contractRevision)||payload.schemaVersion!==(payload.contractRevision>=10?'cairnmap.category-artifact.v2':'cairnmap.category-artifact.v1')||!['node','classTree'].includes(payload.kind)||!payload.classCode||!Array.isArray(payload.nodes)||!payload.nodes.length||payload.nodes.length>2048||!Array.isArray(payload.ancestors))throw Error('文件不是受支持的单分类/Class 树输出。');
  const paths=new Set(payload.nodes.filter(node=>node?.path&&typeof node.path.class==='string').map(node=>classificationPathKey(node.path)));
  const referenceContext=context?{...context,nodes:[...context.nodes.filter(node=>payload.kind==='classTree'?node.path.class!==payload.classCode:!paths.has(classificationPathKey(node.path))),...payload.nodes]}:undefined;
  const shape=validateNativeStructure({...createBlankV32Package(),contractRevision:payload.contractRevision,lookupTables:payload.lookupTables,resources:payload.resources,nodes:payload.nodes,workflows:[],...(payload.renderDependencies?{engine:{...createBlankV32Package().engine!,renderTemplates:payload.renderDependencies.templates,densityGroups:payload.renderDependencies.groups}}:{})},{referenceContext});if(shape.length)throw Error(shape.map(i=>`${i.path}：${i.message}`).join('\n'));
  if(payload.contractRevision>=19){
    const dependencies=payload.renderDependencies;
    if(!dependencies||new Set(dependencies.templates.map(item=>item.id)).size!==dependencies.templates.length||
      new Set(dependencies.groups.map(item=>item.id)).size!==dependencies.groups.length)
      throw Error('c19 分类文件须携带完整且唯一的渲染依赖。');
    const known=new Set(dependencies.templates.map(item=>item.id));
    for(const node of payload.nodes)for(const profile of Object.values(node.geometryProfiles))
      if(profile.zoomPriority.rules.some(rule=>!rule.logic?.templateId||!known.has(rule.logic.templateId)))
        throw Error('c19 分类文件缺少规则所引用的模板。');
  }
  if(payload.nodes.some(node=>node.path.class!==payload.classCode)||payload.path?.class!==payload.classCode)throw Error('分类文件包含其他 Class 或范围身份不一致。');
  const ids=payload.nodes.map(node=>node.nodeId);if(new Set(ids).size!==ids.length||paths.size!==payload.nodes.length)throw Error('分类文件内部节点 ID/路径重复。');
  for(const node of payload.nodes){const levels=['class','kind','skind','skind2'] as const;for(let index=1;index<levels.length;index++)if(node.path[levels[index]]&&!node.path[levels[index-1]])throw Error('分类路径层级不连续。');}
  if(payload.kind==='node'){if(payload.nodes.length!==1||classificationPathKey(payload.nodes[0].path)!==classificationPathKey(payload.path)||payload.nodes[0].children.length)throw Error('单分类文件必须只有一个节点且不带从属树。');}
  else {
    if(pathDepth(payload.path)!==1||!payload.nodes.some(node=>pathDepth(node.path)===1))throw Error('Class 树必须包含其 Class 根。');
    for(const node of payload.nodes){const parent=parentClassificationPath(node.path);if(parent&&!paths.has(classificationPathKey(parent)))throw Error('Class 树中间祖先缺失。');for(const child of node.children)if(!ids.includes(child))throw Error('Class 树存在悬空子节点。');}
    for(const node of payload.nodes){const parent=parentClassificationPath(node.path);if(parent&&!payload.nodes.find(n=>classificationPathKey(n.path)===classificationPathKey(parent))!.children.includes(node.nodeId))throw Error('Class 树父子连接不完整。');}
  }
}
function categoryRenderDependencies(config:ConfigPackageV3,nodes:CategoryNode[]) {
  const templateIds=new Set<string>(),groupIds=new Set<string>();
  const collect=(collision:RenderLogicTemplate['modules']['collision'])=>{
    if(collision.groupId)groupIds.add(collision.groupId);
    for(const target of [...collision.collision?.blocks??[],...collision.collision?.collideWith??[]])
      if(target.startsWith('group:'))groupIds.add(target.slice(6));
  };
  for(const node of nodes)for(const geometry of ['Point','LineString','Polygon'] as const)
    for(const rule of node.geometryProfiles[geometry]?.zoomPriority.rules??[]){
      if(rule.logic?.templateId)templateIds.add(rule.logic.templateId);
      collect(resolveLogicModules(config,geometry,rule).collision);
    }
  const templates=(config.engine?.renderTemplates??[]).filter(item=>templateIds.has(item.id));
  for(const template of templates)collect(template.modules.collision);
  const groups=(config.engine?.densityGroups??[]).filter(item=>groupIds.has(item.id));
  return structuredClone({templates,groups});
}
export async function createCategoryArtifact(config:ConfigPackageV3,nodeId:string,kind:'node'|'classTree',effects=false):Promise<CategoryArtifact> {
  const report=validateConfigPackage(config);if(!report.valid)throw Error('配置未通过核验，不能导出分类文件。');
  if(!supportsContract('category',config.contractRevision))throw Error('请先迁移并保存原生配置，再导出分类。');
  const selected=config.nodes.find(n=>n.nodeId===nodeId);if(!selected)throw Error('请选择要导出的分类。');
  const path=kind==='classTree'?{class:selected.path.class}:selected.path;
  const nodes=structuredClone(kind==='classTree'?config.nodes.filter(n=>n.path.class===path.class):[selected]);if(kind==='node')nodes[0].children=[];
  const ancestors:ClassificationPath[]=[];let parent=parentClassificationPath(path);while(parent){ancestors.unshift(parent);parent=parentClassificationPath(parent);}
  const tableIds=dictionaryTableIds(config,nodes);
  const lookupTables=config.lookupTables?.filter(table=>tableIds.has(table.id));
  const renderDependencies=config.contractRevision>=19?categoryRenderDependencies(config,nodes):undefined;
  const payload:CategoryArtifactPayload={...(config.contractRevision===28?{visuals:subset(config,nodes,effects)}:{}),renderDependencies,schemaVersion:config.contractRevision>=10?'cairnmap.category-artifact.v2':'cairnmap.category-artifact.v1',contractRevision:config.contractRevision as CategoryContractRevision,...(config.contractRevision>=12&&config.resources?{resources:structuredClone(config.resources)}:{}),...(lookupTables?.length?{lookupTables:structuredClone(lookupTables)}:{}),...(config.contractRevision>=11?{fieldDependencies:dictionaryDependencies(config,nodes)}:{}),kind,projectId:config.projectId,classCode:path.class,path,nodes,ancestors,engineFingerprint:await digest(config.engine)};checkPayload(payload,config);const artifact={payload,sha256:await digest(payload)};artifactContexts.set(artifact,config);return artifact;
}
export async function categoryArtifactBlob(artifact:CategoryArtifact,zip=true):Promise<Blob> {
  checkPayload(artifact.payload,artifactContexts.get(artifact));if(artifact.sha256!==await digest(artifact.payload))throw Error('分类内容摘要无效。');
  if(!zip)return new Blob([JSON.stringify(artifact,null,2)],{type:'application/json'});
  const archive=new JSZip();archive.file('category.json',JSON.stringify(artifact.payload));archive.file('manifest.json',JSON.stringify({schemaVersion:'cairnmap.category-manifest.v1',sha256:artifact.sha256}));return archive.generateAsync({type:'blob',compression:'DEFLATE'});
}
export async function readCategoryArtifact(file:File,context?:ConfigPackageV3):Promise<CategoryArtifact> {
  if(file.size>50*1024*1024)throw Error('分类文件超过 50 MiB。');
  let artifact:CategoryArtifact;
  if(file.name.toLowerCase().endsWith('.zip')) {const bytes=new Uint8Array(await file.arrayBuffer());inspectConfigZip(bytes);const zip=await JSZip.loadAsync(bytes),body=zip.file('category.json'),manifest=zip.file('manifest.json');if(!body||!manifest)throw Error('ZIP 不是分类输出文件。');const header=JSON.parse(await manifest.async('string'));if(header.schemaVersion!=='cairnmap.category-manifest.v1')throw Error('分类 manifest 类型无效。');artifact={payload:JSON.parse(await body.async('string')),sha256:header.sha256};}
  else if(file.name.toLowerCase().endsWith('.json'))artifact=JSON.parse(await file.text());else throw Error('只接受分类 JSON/ZIP。');
  checkPayload(artifact.payload,context);if(artifact.sha256!==await digest(artifact.payload))throw Error('分类文件摘要不一致，拒绝导入。');if(context)artifactContexts.set(artifact,context);return artifact;
}
export type CategoryImportResult={config:ConfigPackageV3;selectedId:string;classCode:string;kind:'node'|'classTree';conflicts:string[];changes:string[];report:ConfigValidationReport;migration?:MigrationReport};

/** Candidate only: never mutates the saved package or merges old tree nodes. */
export function prepareCategoryImport(input:ConfigPackageV3,artifact:CategoryArtifact,fixConflicts=false,visualChoice:VisualConflict=fixConflicts?'rename':'cancel'):CategoryImportResult {
  checkPayload(artifact.payload,input);if(input.contractRevision<9)throw Error('请先明确升级总配置，再导入分类。');
  if(artifact.payload.contractRevision<13&&input.contractRevision>=14)throw Error('组件自动迁移从 c13 开始；请先明确迁移来源完整包到 c13，再重新导出该组件。');
  const config=structuredClone(input),migration=artifact.payload.contractRevision>=13&&artifact.payload.contractRevision<config.contractRevision?migrateContract(artifact.payload,config.contractRevision,artifact.payload.kind,config):undefined,payload=migration?.document??artifact.payload,changes:string[]=[],conflicts:string[]=[];
  if(payload.resources){if(payload.contractRevision<12)throw Error('图标资源能力需要契约 c12 分类文件。');for(const resource of payload.resources.iconLibraries){const existing=config.resources?.iconLibraries.find(item=>item.library===resource.library);if(existing&&categoryStableText(existing)!==categoryStableText(resource))throw Error('分类文件的图库资源版本与当前总配置冲突；请使用受支持的同一版本重新导出。');if(!existing)config.resources={iconLibraries:[...config.resources?.iconLibraries??[],structuredClone(resource)]};}}
  if(payload.contractRevision>config.contractRevision)throw Error(`请先将总配置迁移到 c${payload.contractRevision} 或更高的受支持契约，再导入新版分类。`);
  if(payload.contractRevision<10&&config.contractRevision>=10)throw Error(`旧 c${payload.contractRevision} 分类文件未携带完整 contextBindings 与新版结构身份/搜索模块所需迁移上下文，不能可靠转换；直接覆盖还可能丢失当前主结构设置。请先在配置工作台导入原旧版完整配置包，升级后重新导出该单分类或 Class 树，再导入本包。原文件及当前配置未修改。`);
  for(const node of payload.nodes){const identities=new Map<string,string>();for(const field of node.fields){if(identities.has(field.fieldId))throw Error(`分类 ${classificationPathKey(node.path)} 的字段 ID ${field.fieldId} 重复，涉及 ${identities.get(field.fieldId)} / ${field.key}。存在歧义，不能猜测引用。请修复原文件后再导入。`);identities.set(field.fieldId,field.key);}if(node.card?.mode==='fields'&&new Set(node.card.items.map(item=>item.id)).size!==node.card.items.length)throw Error(`分类 ${classificationPathKey(node.path)} 的信息卡条目 ID 重复，请修复原文件后再导入。`);}
  for(const table of payload.lookupTables??[]){const existing=config.lookupTables?.find(row=>row.id===table.id);if(existing&&categoryStableText(existing)!==categoryStableText(table))throw Error(`对照表 ${table.id} 与主配置存在差异，不能覆盖其他引用。请先统一表格后导入。`);if(!existing)config.lookupTables=[...config.lookupTables??[],structuredClone(table)];}
  for (const [imported, current, name] of [
    [payload.renderDependencies?.templates, config.engine?.renderTemplates, '模板'],
    [payload.renderDependencies?.groups, config.engine?.densityGroups, '密度组'],
  ] as const) for (const dependency of imported ?? []) {
    const existing=current?.find(item=>item.id===dependency.id);
    if(!existing)throw Error(`缺少分类依赖${name} ${dependency.id}，请先在要素全局设置中登记。`);
    if(categoryStableText(existing)!==categoryStableText(dependency))throw Error(`分类依赖${name} ${dependency.id} 的定义与当前配置不一致，请先核对全局设置。`);
  }
  if(payload.kind==='node') {
    let parent=parentClassificationPath(payload.path);while(parent){if(!config.nodes.some(n=>classificationPathKey(n.path)===classificationPathKey(parent!)))throw Error(parent.kind?`不存在上级 ${classificationPathKey(parent)}，请选择导入整体分类树或逐级上传保存`:'不存在上级Class，请选择导入整体分类树或逐级上传保存');parent=parentClassificationPath(parent);}
  }
  const incoming=structuredClone(payload.nodes),old=config.nodes.filter(n=>payload.kind==='classTree'?n.path.class===payload.classCode:classificationPathKey(n.path)===classificationPathKey(payload.path));
  const retained=config.nodes.filter(n=>!old.some(item=>item.nodeId===n.nodeId)),used=new Set(retained.map(n=>n.nodeId)),idMap=new Map<string,string>();
  for(const node of incoming){const previous=old.find(n=>classificationPathKey(n.path)===classificationPathKey(node.path));let id=previous?.nodeId??node.nodeId;if(used.has(id)){conflicts.push(`节点 ID 冲突：${id}`);id=newConfigId('node');}used.add(id);idMap.set(node.nodeId,id);node.nodeId=id;}
  for(const node of incoming){node.children=node.children.map(id=>idMap.get(id)??id);if(node.card?.mode==='fields')for(const item of node.card.items)if(item.inheritFrom)item.inheritFrom.nodeId=idMap.get(item.inheritFrom.nodeId)??item.inheritFrom.nodeId;}
  if(payload.kind==='node')incoming[0].children=old[0]?.children??[];
  if(config.contractRevision>=10&&payload.kind==='node'&&incoming[0].card?.mode==='fields'&&old[0]?.card?.mode==='fields'){
    const previous=old[0].card.items,used=new Set<string>();
    for(const item of incoming[0].card.items){const exact=previous.find(row=>row.id===item.id),matches=previous.filter(row=>row.source===item.source&&row.renderer===item.renderer&&row.section===item.section&&!used.has(row.id)),match=exact??(matches.length===1?matches[0]:undefined);if(match&&!used.has(match.id)){item.id=match.id;used.add(match.id);}}
  }
  const fieldIds=new Set(retained.flatMap(n=>n.fields.map(f=>f.fieldId)));
  for(const node of incoming){const parent=parentClassificationPath(node.path),upstream=parent?resolveIncomingFields({...config,nodes:[...retained,...incoming]},node.path):[];
    for(const field of node.fields){const fixed=upstream.find(f=>f.key===(field.overrideOf??field.key));if(fixed){if(inheritedFieldText(field,config)!==inheritedFieldText(fixed,config))conflicts.push(`固定继承字段冲突：${classificationPathKey(node.path)} / ${field.key}`);}}
    node.fields=node.fields.filter(field=>{const fixed=upstream.find(f=>f.key===(field.overrideOf??field.key));if(!fixed)return true;return !fixConflicts&&inheritedFieldText(field,config)!==inheritedFieldText(fixed,config);});
    if(config.contractRevision>=10){const inherited=incomingNodeFieldSettings({...config,nodes:[...retained,...incoming]},node);for(const module of ['structure','search'] as const){const fixed=inherited[module],local=node.fieldSettings?.[module];if(fixed&&local&&(module==='structure'||inherited.search?.inheritance==='sealed')){if(categoryStableText(fixed)!==categoryStableText(local))conflicts.push(`固定继承模块冲突：${classificationPathKey(node.path)} / ${module}`);if(fixConflicts||categoryStableText(fixed)===categoryStableText(local))delete node.fieldSettings![module];}}}
    const previous=old.find(n=>classificationPathKey(n.path)===classificationPathKey(node.path));
    for(const field of node.fields){const same=previous?.fields.find(f=>f.key===field.key);if(same)field.fieldId=same.fieldId;else if(fieldIds.has(field.fieldId)){conflicts.push(`字段 ID 冲突：${field.fieldId}`);field.fieldId=newConfigId('field');}fieldIds.add(field.fieldId);}
  }
  for(const node of retained)node.children=node.children.map(id=>old.find(n=>n.nodeId===id)?incoming.find(n=>classificationPathKey(n.path)===classificationPathKey(old.find(n=>n.nodeId===id)!.path))?.nodeId??id:id);
  config.nodes=[...retained,...incoming];
  integrate(config,payload.visuals,old,incoming,idMap,visualChoice,conflicts,changes);
  if(payload.contractRevision>=11)remapDictionaryDependencies(config,incoming,structuredClone(payload.fieldDependencies??[]));
  if(config.contractRevision>=10&&payload.kind==='node'){const node=incoming[0],parent=parentClassificationPath(node.path),owner=parent?config.nodes.find(row=>classificationPathKey(row.path)===classificationPathKey(parent)):undefined;if(owner&&inheritanceControls(owner).card)linkCardInheritance(node,resolveCardConfiguration(config,owner.path),owner.nodeId);}
  if(payload.kind==='node'){const parent=parentClassificationPath(payload.path),owner=parent?config.nodes.find(n=>classificationPathKey(n.path)===classificationPathKey(parent)):undefined;if(owner&&!owner.children.includes(incoming[0].nodeId))owner.children.push(incoming[0].nodeId);}
  config.workflows=syncSystemClassification(config).workflows;
  const newPaths=new Set(incoming.map(n=>classificationPathKey(n.path)));for(const node of old)if(!newPaths.has(classificationPathKey(node.path)))changes.push(`删除 ${classificationPathKey(node.path)}`);for(const node of incoming)changes.push(`${old.some(n=>classificationPathKey(n.path)===classificationPathKey(node.path))?'替换':'新增'} ${classificationPathKey(node.path)}`);
  return {config,selectedId:incoming.find(n=>classificationPathKey(n.path)===classificationPathKey(payload.path))!.nodeId,classCode:payload.classCode,kind:payload.kind,conflicts,changes,report:validateConfigPackage(config),migration:migration?.report};
}

/** Replace exactly this Class, using current global/other-Class content. */
export function prepareClassTreeCommit(current:ConfigPackageV3,baseline:ConfigPackageV3,staged:ConfigPackageV3,classCode:string):ConfigPackageV3 {
  if(current.contractRevision<9)current=migrateConfigToR9(current);
  if(baseline.contractRevision<9)baseline=migrateConfigToR9(baseline);
  const tree=(config:ConfigPackageV3)=>config.nodes.filter(node=>node.path.class===classCode);
  if(categoryStableText(tree(current))!==categoryStableText(tree(baseline)))throw Error('主配置中的同 Class 树已发生变化，请重新导入/核验，未覆盖较新的修改。');
  const outside=(config:ConfigPackageV3)=>({...config,studioWorking:undefined,studioAuthoring:undefined,lookupTables:undefined,resources:undefined,nodes:config.nodes.filter(node=>node.path.class!==classCode),workflows:config.workflows.map(workflow=>({...workflow,steps:workflow.steps.map(step=>({...step,controls:step.controls?.filter(control=>!(control.kind==='classificationPicker'&&control.systemManaged))}))}))});
  // Class-only saves may add a declared library used by this tree, but cannot
  // replace/remove shared capabilities or overwrite a concurrent version.
  const libraries=[...current.resources?.iconLibraries??[]];
  for(const original of baseline.resources?.iconLibraries??[])if(!staged.resources?.iconLibraries.some(row=>categoryStableText(row)===categoryStableText(original)))throw Error('Class 树模式不能修改或删除共享图库资源。');
  const treeText=JSON.stringify(tree(staged));
  for(const resource of staged.resources?.iconLibraries??[]){
    const original=baseline.resources?.iconLibraries.find(row=>row.library===resource.library);
    if(original)continue;
    if(!treeText.includes('"kind":"icon"'))throw Error('Class 树包含范围外的新图库资源。');
    const existing=libraries.find(row=>row.library===resource.library);
    if(existing&&categoryStableText(existing)!==categoryStableText(resource))throw Error('图库资源已由其他保存修改，请重新导入。');
    if(!existing)libraries.push(structuredClone(resource));
  }
  const needed=dictionaryTableIds(staged,tree(staged));
  const tables=[...current.lookupTables??[]];
  for(const table of staged.lookupTables??[]){const original=baseline.lookupTables?.find(row=>row.id===table.id);if(original){if(categoryStableText(original)!==categoryStableText(table))throw Error('Class 树模式不能修改共享对照表。');continue;}if(!needed.has(table.id))throw Error('Class 树包含范围外的新对照表。');const existing=tables.find(row=>row.id===table.id);if(existing&&categoryStableText(existing)!==categoryStableText(table))throw Error(`对照表 ${table.id} 已由其他保存修改，请重新导入。`);if(!existing)tables.push(structuredClone(table));}
  if(baseline.lookupTables?.some(table=>!staged.lookupTables?.some(row=>row.id===table.id)))throw Error('Class 树模式不能删除共享对照表。');
  if(categoryStableText(outside(staged))!==categoryStableText(outside(baseline)))throw Error('暂存 Class 树修改了范围外内容，不能注入。');
  const nodes=tree(staged);if(!nodes.some(node=>pathDepth(node.path)===1))throw Error('暂存树缺少 Class 根。');
  const candidate={...current,...(libraries.length?{resources:{iconLibraries:libraries}}:{}),...(tables.length?{lookupTables:tables}:{}),nodes:[...current.nodes.filter(node=>node.path.class!==classCode),...structuredClone(nodes)]};
  transferTree(current,baseline,staged,candidate,classCode);
  candidate.workflows=syncSystemClassification(candidate).workflows;
  const report=validateConfigPackage(candidate);if(!report.valid)throw Error(report.issues.filter(issue=>issue.severity==='error').map(issue=>`${issue.path}：${issue.message}`).join('\n'));return candidate;
}
