import type {WorkflowStep,WorkflowControl,WorkflowLayoutItem} from '../foundation/types';

/** c21's effective grouping order, also used by the explicit c22 migration. */
export function legacyWorkflowLayout(step:WorkflowStep):WorkflowLayoutItem[]{
  const result:WorkflowLayoutItem[]=[],seen=new Set<string>();
  for(const control of step.controls??[]){
    if(!control.sectionId){result.push({kind:'control',controlId:control.id});continue;}
    if(!step.sections?.some(section=>section.id===control.sectionId))throw Error(`控件 ${control.id} 引用了不存在的分栏 ${control.sectionId}`);
    if(seen.has(control.sectionId))continue;seen.add(control.sectionId);
    result.push({kind:'section',sectionId:control.sectionId,children:(step.controls??[]).filter(item=>item.sectionId===control.sectionId).map(item=>({kind:'control',controlId:item.id}))});
  }
  const empty=(step.sections??[]).filter(s=>!seen.has(s.id)).map(s=>({kind:'section' as const,sectionId:s.id,children:[]}));
  const tags=result.findIndex(item=>item.kind==='control'&&step.controls?.find(c=>c.id===item.controlId)?.kind==='tagsExtensions');
  result.splice(tags<0?result.length:tags,0,...empty);return result;
}
export const workflowLayout=(step:WorkflowStep):WorkflowLayoutItem[]=>step.layout??legacyWorkflowLayout(step);
export function orderedWorkflowControls(step:WorkflowStep):WorkflowControl[]{
  const byId=new Map((step.controls??[]).map(c=>[c.id,c]));
  return workflowLayout(step).flatMap(item=>item.kind==='control'?[item]:item.children).flatMap(item=>{const c=byId.get(item.controlId);return c?[c]:[];});
}
/** Layout is authoritative in c22; preserve historical flat validation order otherwise. */
export const workflowControlsInOrder=(step:WorkflowStep):WorkflowControl[]=>step.layout?orderedWorkflowControls(step):step.controls??[];
