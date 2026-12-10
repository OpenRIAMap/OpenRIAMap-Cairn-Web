import {matchesRenderFields} from './renderRuleConditions';
import type {ConfigPackageV3,FieldDefinition,InheritanceTarget,ValueSchema,WorkflowDefinition,ClassificationPath,CardItem} from './types';
import {migratePackageToContract} from './contractMigration';
import {defaultRailwayModelV2} from '../core/project/railwayModel';
import {resolveEffectiveFields} from './runtime';
import {workflowControlFromField} from './workflowFieldControl';
import {syncWorkflowClassification} from './systemClassification';
import {RAIL_RETIRED_PATHS} from './c26Validation';
const scope=(...kinds:string[])=>({rows:kinds.map(kind=>({id:'c26-'+kind,condition:'include' as const,path:{class:'RIL',kind}}))});
const target=(kinds:string[],fields:string[],excludeSelf=false):InheritanceTarget=>({targetScope:scope(...kinds),matchField:'ID',displayField:'Name',fields,...(excludeSelf?{excludeSelf:true}:{})});
const text=(value:string)=>({zh:value,en:''});
const field=(kind:string,key:string,label:string,type:FieldDefinition['type']='string',required=false):FieldDefinition=>({fieldId:'c26-'+kind+'-'+key,key,labels:text(label),description:text(''),type,input:type==='boolean'?'toggle':type==='nested'?'nested':'text',cardinality:'single',required});
function reference(kind:string,key:string,label:string,kinds:string[],fields:string[],required=false){return {...field(kind,key,label,'string',required),input:'featureSearch' as const,format:'inheritanceTarget' as const,inheritanceTarget:target(kinds,fields,key==='VirtualTransfer')};}
function collection(kind:string,key:string,label:string,idTarget:InheritanceTarget,extra:Record<string,ValueSchema>={},required=false):FieldDefinition{return {...field(kind,key,label,'nested',required),valueSchema:{type:'array',items:{type:'object',properties:{ID:{type:'string',labels:text('要素 ID'),input:'featureSearch',inheritanceTarget:idTarget},...extra},required:['ID']}}};}
/** Explicit full-package authoring operation, never a runtime data migration. */
export function buildC26RailConfiguration(source:ConfigPackageV3){
  const migrated=migratePackageToContract(source,26),config=migrated.config;
  const get=(kind:string)=>{const node=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind===kind&&!n.path.skind);if(!node)throw Error('本轮候选缺少 RIL/'+kind);return node;};
  const rle=get('RLE'),plf=get('PLF'),sta=get('STA'),pfb=get('PFB'),stb=get('STB'),sbp=get('SBP'),root=config.nodes.find(n=>n.path.class==='RIL'&&!n.path.kind)!;
  if(config.nodes.some(n=>n.path.class==='RIL'&&['DPL','TOJ'].includes(n.path.kind??'')))throw Error('新分类已存在，不能覆盖用户设计。');
  const dpl=structuredClone(rle);dpl.nodeId='c26-ril-dpl';dpl.path={class:'RIL',kind:'DPL'};dpl.classificationLabels={...dpl.classificationLabels,kind:text('铁路展示线')};dpl.fields=dpl.fields.filter(f=>f.key!=='direction').map(f=>({...f,fieldId:'c26-DPL-'+f.key}));
  const toj=structuredClone(plf);toj.nodeId='c26-ril-toj';toj.path={class:'RIL',kind:'TOJ'};toj.classificationLabels={...toj.classificationLabels,kind:text('铁路道岔')};toj.fields=toj.fields.filter(f=>!['Connect','lines'].includes(f.key)).map(f=>({...f,fieldId:'c26-TOJ-'+f.key}));
  config.nodes.push(dpl,toj);root.children.push(dpl.nodeId,toj.nodeId);
  const model=defaultRailwayModelV2(),roles=config.application!.preferences.railwayRoles!;roles.model=model;roles.selectors.displayLines=scope('DPL');roles.selectors.turnouts=scope('TOJ');roles.selectors.platformFootprints=scope('PFB');config.application!.navigation!.rail.selectors.turnouts=scope('TOJ');
  const switches=Object.fromEntries(['Avaliable','Overtaking','getin','getout','NextOT'].map(key=>[key,{type:'boolean',labels:text(key)} as ValueSchema]));
  const previous=plf.fields.find(f=>f.key==='lines')!;Object.assign(previous,collection('PLF','lines','经行运行线',target(['RLE'],['ID','Name','color']),switches,true));
  plf.fields.push(reference('PLF','staID','所属站场',['STA'],['ID','Name','DPLID.ID','DPLID.Name','DPLID.color']));
  // Real passenger platforms retain their existing control fields. Ghost
  // platforms move through the separately confirmed business migration.
  for(const node of [sta,stb,sbp]){const retired=node===sta?RAIL_RETIRED_PATHS.stationAreas:RAIL_RETIRED_PATHS.stations;node.fields=node.fields.filter(f=>!(retired as readonly string[]).includes(f.key));if(node.card?.mode==='fields')node.card.items=node.card.items.filter(item=>!(retired as readonly string[]).includes(item.source));}
  sta.fields.push(reference('STA','DPLID','站场展示线',['DPL'],['ID','Name','color']));
  for(const node of [stb,sbp])node.fields.push(collection(node.path.kind!,'platforms','包含站台',target(['PLF'],['ID','Name','lines[*].ID','staID.DPLID'])));
  stb.fields.push(reference('STB','VirtualTransfer','虚拟换乘建筑',['STB','SBP'],['ID','Name']));
  pfb.fields=pfb.fields.filter(f=>f.key!=='LineID');pfb.fields.push(reference('PFB','staID','所属站场',['STA'],['ID','Name','DPLID.ID','DPLID.Name','DPLID.color'],true),{...field('PFB','color','站台轮廓备用色'),format:'plain'});
  const situation=toj.fields.find(f=>f.key==='Situation');if(situation)situation.labels=text('道岔启用');
  toj.fields.push(collection('TOJ','lines','道岔运行线',target(['RLE'],['ID','Name','color']),{Avaliable:{type:'boolean',labels:text('允许此线路'),defaultValue:true,input:'toggle'},IOMode:{type:'number',enum:[0,1,2],labels:text('接入方式'),defaultValue:0,input:'select'}},true),{...field('TOJ','Auto','自动道岔','boolean',true)},reference('TOJ','Default','默认出口',['RLE'],['ID','Name'],true),field('TOJ','MultiDir','多方向直行','boolean'),{...field('TOJ','Control','人工操作说明'),input:'textarea'});
  const direction=rle.fields.find(f=>f.key==='direction')!;if(direction.optionTable)direction.optionTable.rows=direction.optionTable.rows.filter(o=>o.value!=='3');if(direction.options)direction.options=direction.options.filter(o=>o.value!=='3');
  const directions=[0,1,2,4,5,6,7];
  if(rle.geometryProfiles.LineString)rle.geometryProfiles.LineString.zoomPriority.rules=rle.geometryProfiles.LineString.zoomPriority.rules.filter(rule=>!rule.when?.fields||directions.some(value=>matchesRenderFields(rule.when?.fields,()=>value)));
  if(dpl.geometryProfiles.LineString)dpl.geometryProfiles.LineString.zoomPriority.rules=dpl.geometryProfiles.LineString.zoomPriority.rules.filter(rule=>!rule.when?.fields||matchesRenderFields(rule.when.fields,()=>3)).map(rule=>{if(rule.when?.fields)delete rule.when.fields;return rule;});
  if(dpl.geometryProfiles.LineString){const rows=dpl.geometryProfiles.LineString.zoomPriority.rules;dpl.geometryProfiles.LineString.zoomPriority.rules=rows.filter((rule,index)=>!rows.slice(index+1).some(other=>JSON.stringify(other.when)===JSON.stringify(rule.when)));}
  const primary=scope('DPL'),overlay=scope('RLE'),visibility={mode:'classificationLineChoice' as const,classificationLineChoice:{primaryScope:primary,overlayScope:overlay,switchZoom:8}};
  for(const node of [rle,dpl])for(const profile of Object.values(node.geometryProfiles))if(profile)for(const rule of profile.zoomPriority.rules){if(rule.logic)rule.logic.overrides.visibility={...rule.logic.overrides.visibility,visibility};}
  const ghost=toj.geometryProfiles.Point?.zoomPriority.rules.filter(rule=>JSON.stringify(rule.when).includes('Connect')||rule.representation==='hidden'&&!rule.when?.fields)??[];
  if(ghost.length)toj.geometryProfiles.Point!.zoomPriority.rules=ghost.map(rule=>{if(rule.when)delete rule.when.fields;return rule;});
  if(plf.geometryProfiles.Point)plf.geometryProfiles.Point.zoomPriority.rules=plf.geometryProfiles.Point.zoomPriority.rules.filter(rule=>!JSON.stringify(rule.when).includes('Connect'));
  for(const profile of Object.values(pfb.geometryProfiles))if(profile)for(const rule of profile.zoomPriority.rules)for(const key of ['fill','stroke'] as const){const binding=rule.style?.[key];if(binding?.mode==='relatedLine')rule.style![key]={mode:'field',field:'staID.DPLID.color',fallbackField:'color',fallbackColor:binding.fallbackColor};}
  const capsules=(id:string,source:string,terminal:string):CardItem=>({id,source,visible:true,renderer:'capsules',section:'main',hideWhenEmpty:true,label:text('经行线路'),capsules:{sourceMode:'inherited',sources:[source],collection:'terminalTargets',terminalScope:scope(terminal),nameField:'Name',colorField:'color',deduplicate:'first',missing:'hide',clickable:true}});
  for(const node of [plf,sta,stb,sbp,toj,dpl,pfb])if(node.card?.mode==='fields'){
    const removed=new Set(node===dpl?['direction']:node===toj?['Connect']:node===pfb?['LineID']:[]);node.card.items=node.card.items.filter(item=>!removed.has(item.source)&&item.renderer!=='lineChips');
    node.card.items.forEach(item=>{delete item.prefillAudit;});
    if(node===plf||node===toj)node.card.items.push(capsules('c26-'+node.path.kind+'-lines','lines[*].ID','RLE'));
    if(node===sta)node.card.items.push(capsules('c26-STA-display','DPLID','DPL'));
    if(node===stb||node===sbp)node.card.items.push(capsules('c26-'+node.path.kind+'-lines','platforms[*].ID','RLE'));
  }
  // Rebuild only this round's exact RIL edit routes from current effective
  // fields. Other workflows and every unrelated classification remain intact.
  const routeKinds=['RLE','DPL','TOJ','PLF','STA','PFB','STB','SBP'];
  config.workflows=config.workflows.filter(w=>!routeKinds.some(kind=>w.id==='v3-editor-'+kind.toLowerCase()));
  for(const kind of routeKinds)config.workflows.push(railEditor(config,{class:'RIL',kind},'v3-editor-'+kind.toLowerCase(),false));
  const capture=railEditor(config,{class:'RIL',kind:'TOJ'},'c26-create-toj',true);config.workflows.push(capture);
  for(const ids of Object.values(config.application!.workflowAvailability??{}))if(!ids.includes(capture.id))ids.push(capture.id);
  for(const workflow of config.workflows)if(workflow.external?.componentKey==='railwayWorkflow')workflow.external.roleBindings?.push({role:'displayLine',label:text('展示线'),classificationGroup:{selectors:[{id:'c26-display',mode:'self',path:{class:'RIL',kind:'DPL'}}]}});
  else if(workflow.external?.componentKey==='stationWorkflow')workflow.external.roleBindings=workflow.external.roleBindings?.filter(binding=>binding.role!=='stationFloor');
  config.revision=source.revision+1;config.displayName=text('铁路继承与道岔 c26 候选（未激活）');
  return {config,migration:migrated.report};
}
function railEditor(config:ConfigPackageV3,path:ClassificationPath,id:string,capture:boolean):WorkflowDefinition{
  const node=config.nodes.find(n=>JSON.stringify(n.path)===JSON.stringify(path))!,geometry=node.geometryType!,outputId=id+'-output';
  const workflow:WorkflowDefinition={id,label:text((node.classificationLabels?.kind?.zh??path.kind!)+(capture?'采集':'（专供编辑）')),mode:'composed',quickMapping:capture,actor:{required:true},...(capture?{}:{editor:{enabled:true,dedicated:true,range:scope(path.kind!)}}),steps:[{id:id+'-actor',kind:'actor',label:text('填写人')},{id:id+'-info',kind:'form',label:text('信息'),controls:[]},{id:id+'-geometry',kind:'geometry',label:text('绘制'),outputId,geometry:[geometry],drawing:{enabledFromThisPage:true,keepDrawingWhenBack:true,allowBack:true,multiple:node.geometryProfiles[geometry]?.allowMultipleParts??false}}],outputs:[{id:outputId,classificationGroup:{selectors:[{id:id+'-scope',mode:'self',path}]},geometry:{selected:geometry},assignments:[{id:id+'-id',target:'ID',expression:'ID'}]}]};
  const fields=resolveEffectiveFields(config,path).filter(f=>f.key!=='ID'&&!f.key.startsWith('tags.')&&!f.key.startsWith('extensions.'));
  fields.forEach((f,index)=>{const slot='F'+(index+1),control=f.type==='json'?{id:id+'-'+index,slot,columns:1 as const,kind:'json' as const,label:f.labels,required:f.required}:workflowControlFromField(f,slot,id+'-'+index,config);if(f.key==='MultiDir')control.defaultValue=false;workflow.steps[1].controls!.push(control);workflow.outputs[0].assignments.push({id:id+'-bind-'+index,target:f.key,expression:slot});});
  return syncWorkflowClassification(config,workflow);
}
