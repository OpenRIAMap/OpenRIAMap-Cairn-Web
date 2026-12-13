import type {ConfigPackageV3, WorkflowDefinition, WorkflowStep, WorkflowLayoutItem} from './types';
import {reconcileWorkflowLayout} from './workflowLayout';

const text=(zh:string)=>({zh,en:''});
function reconcile(step:WorkflowStep) {if(step.kind==='form')Object.assign(step,reconcileWorkflowLayout(step));}

/** F05/F09-F13/F15 only. Apply to the freshly verified formal configuration. */
export function buildRailFollowupConfiguration(source:ConfigPackageV3):ConfigPackageV3 {
  if(source.contractRevision!==27)throw Error('本轮配置补丁需要当前 c27 基线。');
  const config=structuredClone(source);
  const node=(kind:string)=>{
    const found=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind===kind&&!n.path.skind);
    if(!found)throw Error('缺少铁路分类：'+kind);return found;
  };
  const owner=config.workflows.find(w=>w.external?.componentKey==='stationWorkflow');
  const capture=(role:string)=>{
    const id=owner?.external?.roleBindings?.find(b=>b.role===role)?.captureWorkflowId;
    const found=config.workflows.find(w=>w.id===id);if(!found)throw Error('缺少既有采集定义：'+role);return found;
  };
  const rail=config.workflows.find(w=>w.external?.componentKey==='railwayWorkflow');
  for(const binding of rail?.external?.roleBindings??[]) {
    const workflow=config.workflows.find(w=>w.id===binding.captureWorkflowId);
    if(!workflow)throw Error('缺少既有线路采集定义。');
    for(const step of workflow.steps)for(const c of step.controls??[]) {
      if(c.slot==='FIELD_STARTPLF')c.label={...c.label,zh:'起点车站（仅标注）'};
      if(c.slot==='FIELD_ENDPLF')c.label={...c.label,zh:'终点车站（仅标注）'};
    }
  }
  const retire=(kind:string,key:string,workflow:WorkflowDefinition)=>{
    node(kind).fields=node(kind).fields.filter(f=>f.key!==key);
    const card=node(kind).card;
    if(card?.mode==='fields')card.items=card.items.filter(item=>item.source!==key);
    const removedSlots=new Set(workflow.outputs.flatMap(o=>o.assignments.filter(a=>a.target===key).map(a=>a.expression)));
    for(const output of workflow.outputs)output.assignments=output.assignments.filter(a=>a.target!==key);
    for(const step of workflow.steps) {
      step.controls=step.controls?.filter(c=>!removedSlots.has(c.slot??c.id));reconcile(step);
    }
  };
  for(const [kind,key,role] of [['PFB','height','platformFootprint'],['PLF','Connect','platform']]) {
    const editor=config.workflows.find(w=>w.id==='v3-editor-'+kind.toLowerCase());
    if(!editor)throw Error('缺少既有编辑定义：'+kind);
    retire(kind,key,capture(role));retire(kind,key,editor);
  }
  const lines=node('PLF').fields.find(f=>f.key==='lines')?.valueSchema?.items;
  if(!lines?.properties)throw Error('缺少经行运行线嵌套定义。');
  delete lines.properties.NextOT;
  if(lines.required)lines.required=lines.required.filter(key=>key!=='NextOT');
  if(lines.defaultValue&&typeof lines.defaultValue==='object'&&!Array.isArray(lines.defaultValue))delete (lines.defaultValue as Record<string,unknown>).NextOT;
  const sta=node('STA');
  if(!sta.fields.some(f=>f.key==='bureau')) {
    const field=node('RLE').fields.find(f=>f.key==='bureau');if(!field)throw Error('缺少路局代码字段定义。');
    sta.fields.push({...structuredClone(field),fieldId:'c27-followup-sta-bureau',required:false});
  }
  const area=capture('stationArea');
  if(!area.outputs[0].assignments.some(a=>a.target==='bureau'))area.outputs[0].assignments.push({id:'c27-followup-sta-bureau',target:'bureau',expression:'CAP_BUREAU'});
  const first=['FIELD_NAME','FIELD_DPLID','FIELD_DPLALL','CAP_BUREAU','CAP_LINE','CAP_SECTION','CAP_STATION'];
  for(const step of area.steps) {
    if(step.kind!=='form')continue;
    for(const c of step.controls??[])if(c.slot==='CAP_STATION')c.label={...c.label,zh:'当前车站在该线路上的编号'};
    const controls=step.controls??[], leading=first.flatMap(slot=>controls.filter(c=>c.slot===slot)), ids=new Set(leading.map(c=>c.id));
    step.controls=[...leading,...controls.filter(c=>!ids.has(c.id))];
    reconcile(step);
    step.layout=[...leading.map(c=>({kind:'control' as const,controlId:c.id})),...(step.layout??[]).flatMap<WorkflowLayoutItem>(item=>item.kind==='control'?(ids.has(item.controlId)?[]:[item]):[{...item,children:item.children.filter(c=>!ids.has(c.controlId))}])];
  }
  for(const step of capture('platform').steps)for(const c of step.controls??[])if(c.slot==='CAP_STATION')c.label={...c.label,zh:'当前车站内编号'};
  const editor=config.workflows.find(w=>w.id==='v3-editor-sta'), info=editor?.steps.find(s=>s.kind==='form');
  if(!editor||!info)throw Error('缺少既有站场编辑定义。');
  if(!editor.outputs[0].assignments.some(a=>a.target==='bureau')) {
    info.controls??=[];
    info.controls.push({id:'c27-followup-editor-sta-bureau',slot:'FOLLOWUP_BUREAU',kind:'text',label:text('路局代码'),required:false,columns:1});
    editor.outputs[0].assignments.push({id:'c27-followup-editor-sta-bureau',target:'bureau',expression:'FOLLOWUP_BUREAU'});
    reconcile(info);
  }
  config.revision=source.revision+1;
  return config;
}
