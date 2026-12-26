import type {ClassificationPath,WorkflowControl,WorkflowDefinition} from '../foundation/types';
import {workflowConditionMatches} from './workflowExpression';
/** Stable output IDs are available alongside historical single-output/index tokens. */
export function workflowConditionContext(workflow:WorkflowDefinition,slots:Record<string,unknown>,selections:Record<string,ClassificationPath|undefined>={}):Record<string,unknown>{
 const context={...slots};
 workflow.outputs.forEach((output,index)=>{
  const picker=workflow.steps.flatMap(s=>s.controls??[]).find(c=>c.kind==='classificationPicker'&&c.outputId===output.id);
  let selected=selections[output.id]??(typeof slots[`${output.id}.Class`]==='string'?{class:String(slots[`${output.id}.Class`]),kind:String(slots[`${output.id}.Kind`]??''),skind:String(slots[`${output.id}.Skind`]??''),skind2:String(slots[`${output.id}.Skind2`]??'')}:undefined)??output.classification;
  if(!selected&&picker)try{selected=JSON.parse(String(slots[picker.slot??picker.id]??''));}catch{/* Unselected. */}
  const values={Class:selected?.class??'',Kind:selected?.kind??'',Skind:selected?.skind??'',Skind2:selected?.skind2??''};
  for(const [key,value] of Object.entries(values)){if(index===0)context[key]=value;context[`${key}_${index+1}`]=value;context[`${output.id}.${key}`]=value;}
 });return context;
}
export function workflowControlActive(workflow:WorkflowDefinition,control:WorkflowControl,slots:Record<string,unknown>,selections:Record<string,ClassificationPath|undefined>={}):boolean{
 return workflowConditionMatches(control.when,workflowConditionContext(workflow,slots,selections));
}
/** Preserve hidden drafts; only a successful output snapshot drops inactive values. */
export function activeWorkflowSlots(workflow:WorkflowDefinition,slots:Record<string,unknown>,selections:Record<string,ClassificationPath|undefined>={}):Record<string,unknown>{
 const result={...slots};for(const c of workflow.steps.flatMap(s=>s.controls??[]))if(c.slot&&!workflowControlActive(workflow,c,slots,selections))delete result[c.slot];return result;
}
