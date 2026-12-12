import type {ConfigPackageV3,ExternalRole,FieldDefinition,WorkflowControl,WorkflowDefinition} from './types';
import {migratePackageToContract} from './contractMigration';
import {resolveEffectiveFields} from './runtime';
import {workflowControlFromField} from './workflowFieldControl';
import {syncWorkflowClassification} from './systemClassification';
import {captureFieldSlot} from './railCaptureDefinition';
import {reconcileWorkflowLayout} from './workflowLayout';
import {normalizedRecordWorld} from './featureRelations';
import type {MountedFeatureRecord} from './types';

const text=(zh:string)=>({zh,en:''});
const roleKinds:Partial<Record<ExternalRole,string>>={displayLine:'DPL',railLine:'RLE',stationArea:'STA',platformFootprint:'PFB',platform:'PLF',stationBuilding:'STB',stationBuildingPoint:'SBP'};
const parameter=(key:string,label:string,required=false):WorkflowControl=>({id:key,slot:key,kind:'text',columns:1,label:text(label),required,valueNormalization:'trim'});
/** Explicit authoring of the reviewed changes on a current c26 snapshot. */
export function buildC27RailConfiguration(source:ConfigPackageV3){
  const {config,report}=migratePackageToContract(source,27);
  const get=(kind:string)=>{const n=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind===kind&&!n.path.skind);if(!n)throw Error('当前配置缺少RIL/'+kind);return n;};
  const sta=get('STA'),plf=get('PLF');
  if(!sta.fields.some(f=>f.key==='DPLALL'))sta.fields.push({fieldId:'c27-sta-dplall',key:'DPLALL',labels:text('全部展示线'),description:text(''),type:'nested',input:'nested',cardinality:'single',required:false,valueSchema:{type:'array',items:{type:'object',required:['ID'],properties:{ID:{type:'string',labels:text('展示线'),input:'featureSearch',inheritanceTarget:{targetScope:{rows:[{id:'c27-dplall',condition:'include',path:{class:'RIL',kind:'DPL'}}]},matchField:'ID',displayField:'Name',fields:['ID','Name','color']}}}}}});
  const lines=plf.fields.find(f=>f.key==='lines')?.valueSchema?.items?.properties;
  if(lines){const items=plf.fields.find(f=>f.key==='lines')!.valueSchema!.items!;items.defaultValue??={Avaliable:true,Overtaking:false,getin:true,getout:true};lines.stationCode??={type:'string',labels:text('线路内车站编号')};lines.stationDistance??={type:'number',labels:text('线路里程（方块）')};for(const [key,value]of Object.entries({Avaliable:true,Overtaking:false,getin:true,getout:true}))if(lines[key]&&lines[key].defaultValue===undefined)lines[key].defaultValue=value;}
  const fixColor=(value:unknown):void=>{if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(fixColor);return;}const row=value as Record<string,unknown>;if(row.mode==='relatedLine'&&row.strategy==='stationFirstPlatform'){const fallbackColor=row.fallbackColor;for(const key of Object.keys(row))delete row[key];Object.assign(row,{mode:'field',field:'DPLID.color',...(fallbackColor?{fallbackColor}:{})});}else Object.values(row).forEach(fixColor);};fixColor(sta.geometryProfiles);
  for(const kind of ['STA','PLF','STB','SBP']){const node=get(kind);if(node.card?.mode!=='fields')continue;
    for(const item of node.card.items){if(item.renderer!=='capsules'||!item.id.startsWith('c26-'))continue;
      const settings=item.capsules!;
      if(kind==='STA'){item.source='DPLALL';settings.sources=['DPLALL[*].ID'];}
      if(kind==='PLF'||kind==='STB'||kind==='SBP'){settings.sources=[kind==='PLF'?'lines[*].ID':'platforms[*].ID.lines[*].ID'];settings.deduplicate='first';settings.deduplication={mode:'fixed',position:'end',structures:['-上行','-下行']};}
    }
  }
  // Add one control to the existing STA editing definition; its renderer,
  // pages, actions and every unrelated editor remain unchanged.
  for(const workflow of config.workflows.filter(w=>w.editor?.enabled&&w.mode==='composed')){
    const output=workflow.outputs[0],isSta=output?.classificationGroup?.selectors.some(s=>s.path.class==='RIL'&&s.path.kind==='STA');
    if(isSta&&!output.assignments.some(a=>a.target==='DPLALL')){const field=sta.fields.find(f=>f.key==='DPLALL')!,slot='C27_DPLALL',form=workflow.steps.find(s=>s.kind==='form');if(form){form.controls??=[];form.controls.push(workflowControlFromField(field,slot,'c27-editor-sta-dplall',config));output.assignments.push({id:'c27-editor-sta-dplall',target:'DPLALL',expression:slot});}}
  }
  for(const workflow of config.workflows.filter(w=>w.id==='v3-editor-sta'))for(const form of workflow.steps.filter(s=>s.kind==='form'))Object.assign(form,reconcileWorkflowLayout(form));
  for(const owner of config.workflows.filter(w=>['railwayWorkflow','stationWorkflow'].includes(w.external?.componentKey??''))){
    for(const binding of owner.external?.roleBindings??[]){const kind=roleKinds[binding.role];if(!kind)continue;
      const node=get(kind),id='c27-capture-'+kind.toLowerCase();
      let capture=config.workflows.find(w=>w.id===id);
      if(!capture){capture=createCapture(config,node.path.kind!,binding.role);config.workflows.push(capture);}
      binding.captureWorkflowId=id;
    }
  }
  config.revision=source.revision+1;config.displayName=text('铁路显示与采集修复 c27 候选（未激活）');
  return {config,report};
}
function createCapture(config:ConfigPackageV3,kind:string,role:ExternalRole):WorkflowDefinition{
  const node=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind===kind&&!n.path.skind)!,id='c27-capture-'+kind.toLowerCase(),out=id+'-output';
  const controls:WorkflowControl[]=[],assignments:WorkflowDefinition['outputs'][number]['assignments']=[];
  for(const field of resolveEffectiveFields(config,node.path).filter(f=>f.key!=='ID'&&f.scenes?.workflow!==false&&!['Floors','platforms','iconUrl','VirtualTransfer'].includes(f.key)&&!f.key.startsWith('tags.')&&!f.key.startsWith('extensions.'))){
    const slot=captureFieldSlot(field.key),definition:FieldDefinition={...field,...(role==='platform'&&['Situation','Connect'].includes(field.key)?{defaultValue:true}:{})};
    const control=workflowControlFromField(definition,slot,id+'-'+slot,config);
    if(['DPL','RLE'].includes(kind)&&['bureau','line'].includes(field.key))control.required=true;
    if(kind==='RLE'&&field.key==='direction')control.defaultValue=0;
    controls.push(control);assignments.push({id:id+'-bind-'+slot,target:field.key,expression:slot});
  }
  const params:WorkflowControl[]=[];
  if(['RLE','DPL'].includes(kind)){params.push(parameter('CAP_SECTION','区段代码'),parameter('CAP_SUFFIX','运行方向后缀'),parameter('CAP_NAME_SUFFIX','运行方向名称后缀'));}
  if(['STA','PFB','PLF'].includes(kind))params.push(parameter('CAP_BUREAU','路局代码',true),parameter('CAP_LINE','线路编号',true),parameter('CAP_SECTION','区段代码'),parameter('CAP_STATION','当前车站编号',true));
  if(kind==='PLF')params.push(parameter('CAP_PLATFORM','站台编号',true),parameter('CAP_SUFFIX','运行方向后缀'),{...parameter('CAP_MANUAL_MODE','自控数量模式',true),kind:'select',valueNormalization:'none',optionValueType:'boolean',options:[{value:'false',label:text('标准上下行')},{value:'true',label:text('自行控制数量')}],defaultValue:false},{...parameter('CAP_MANUAL_ID','本PLF完整ID（自控数量）',true),when:{token:'CAP_MANUAL_MODE',operator:'equals',value:true}});
  if(['STB','SBP'].includes(kind))params.push({...parameter('CAP_ABBR','站体简称',true),valueNormalization:'abbr'});
  if(['DPL','RLE'].includes(kind)){const at=controls.findIndex(c=>c.slot==='FIELD_LINE')+1;controls.splice(at,0,...params);}else if(['STB','SBP','STA'].includes(kind)){const at=controls.findIndex(c=>c.slot==='FIELD_NAME')+1;controls.splice(at,0,...params);}else controls.unshift(...params);
  let expression='';
  if(['DPL','RLE'].includes(kind))expression='join("_",WorldPrefix+"R"+FIELD_BUREAU+FIELD_LINE,CAP_SECTION'+(kind==='RLE'?',CAP_SUFFIX':'')+')';
  if(['STA','PFB'].includes(kind))expression='WorldPrefix+"R"+CAP_BUREAU+CAP_LINE+"'+kind+'_"+CAP_STATION';
  if(kind==='PLF')expression='WorldPrefix+"R"+CAP_BUREAU+CAP_LINE+"PLF_"+CAP_STATION+"_"+coalesce(CAP_SUFFIX,CAP_PLATFORM)';
  if(['STB','SBP'].includes(kind))expression='WorldPrefix+"'+kind+'_"+CAP_ABBR';
  if(kind==='RLE'){const name=assignments.find(a=>a.target==='Name');if(name)name.expression='FIELD_NAME+coalesce(CAP_NAME_SUFFIX,"")';}
  if(kind==='PLF')assignments.unshift({id:id+'-id',target:'ID',expression,when:{token:'CAP_MANUAL_MODE',operator:'equals',value:false}},{id:id+'-manual-id',target:'ID',expression:'CAP_MANUAL_ID',when:{token:'CAP_MANUAL_MODE',operator:'equals',value:true}});
  else assignments.unshift({id:id+'-id',target:'ID',expression});
  return syncWorkflowClassification(config,{id,label:text((node.classificationLabels?.kind?.zh??kind)+'采集表单'),mode:'composed',actor:{required:true},steps:[{id:id+'-actor',kind:'actor',label:text('填写者')},{id:id+'-info',kind:'form',label:text('信息'),controls},{id:id+'-draw',kind:'geometry',label:text('绘制'),outputId:out,geometry:[node.geometryType!],drawing:{enabledFromThisPage:true,allowBack:true,keepDrawingWhenBack:true}}],outputs:[{id:out,label:text(node.classificationLabels?.kind?.zh??kind),classificationGroup:{selectors:[{id:id+'-path',mode:'self',path:node.path}]},geometry:{selected:node.geometryType!},assignments}]});
}

export function seedStationDisplayLists(records:readonly Record<string,unknown>[],config?:ConfigPackageV3):Record<string,unknown>[]{
  const world=(r:Record<string,unknown>)=>config?normalizedRecordWorld(config,r as MountedFeatureRecord):String(r.World??'');
  return records.map(r=>{
    const targets=typeof r.DPLID==='string'?records.filter(t=>t.Class==='RIL'&&t.Kind==='DPL'&&t.ID===r.DPLID&&world(t)===world(r)):[];
    return r.Class==='RIL'&&r.Kind==='STA'&&!Object.prototype.hasOwnProperty.call(r,'DPLALL')&&targets.length===1?{...structuredClone(r),DPLALL:[{ID:r.DPLID}]}:structuredClone(r);
  });
}
