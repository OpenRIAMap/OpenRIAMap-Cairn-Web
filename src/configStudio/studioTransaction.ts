import type { ConfigPackageV3,WorkflowDefinition,WorkflowStep,WorkflowValueCondition } from './types';
import { moveWorkflowLayout, workflowLayoutProblems, type LayoutMove } from './workflowLayout';
import { validateWorkflowDefinition } from './runtime';
import { isQuickMappingWorkflow } from './workflowEditing';

const flatten = (condition?:WorkflowValueCondition):string[] => !condition ? [] :
  [condition.token, ...condition.all?.flatMap(flatten)??[], ...condition.any?.flatMap(flatten)??[]];

function dependencies(pages:WorkflowStep[]){
  const producers=new Map<string,number>();
  const blocked=new Set<string>();
  pages.forEach((page,index)=>{
    for(const c of page.controls??[])if(c.slot)producers.set(c.slot,index);
  });
  pages.forEach((page,index)=>{
    for (const token of flatten(page.when))
      if((producers.get(token)??-1)>=index)blocked.add(`页面 ${page.id} 需要先填写 ${token}`);
    for(const c of page.controls??[]){
      const conditional=[...flatten(c.when),...c.requiredWhen?.flatMap(flatten)??[]];
      for(const token of conditional)
        if((producers.get(token)??-1)>index)blocked.add(`控件 ${c.id} 的条件需要前页或本页的 ${token}`);
    }
  });
  return blocked;
}

function checkPages(pages:WorkflowStep[]){
  const seen = new Set<string>();
  const ids = new Set<string>();
  for(const page of pages){
    if(!page.id || ids.has(page.id))throw Error('页面标识为空或重复');
    ids.add(page.id);
    const problem=workflowLayoutProblems(page)[0];
    if(problem)throw Error(problem);
    for(const c of page.controls??[]){
      if(seen.has(c.id))throw Error('控件标识冲突 · '+c.id);
      seen.add(c.id);
    }
  }
}

export function checkReorder(workflow:WorkflowDefinition, pages:WorkflowStep[],config:ConfigPackageV3){
  const before=workflow.steps.filter(step=>step.kind==='form');
  checkPages(before);
  checkPages(pages);
  if(before.length!==pages.length||before.some(p=>!pages.some(page=>page.id===p.id)))throw Error('移动时页面集合发生变化');
  const old=dependencies(before);
  for(const message of dependencies(pages))if(!old.has(message))throw Error(message);
  let cursor=0;
  const next={...workflow,steps:workflow.steps.map(step=>step.kind==='form'?pages[cursor++]:step)};
  const errors=(value:WorkflowDefinition)=>validateWorkflowDefinition(value,config).issues.filter(i=>i.severity==='error');
  const known=new Set(errors(workflow).map(i=>JSON.stringify([i.code,i.path,i.message])));
  const conflict=errors(next).find(i=>!known.has(JSON.stringify([i.code,i.path,i.message])));
  if(conflict)throw Error(conflict.message);
  return pages;
}

/** The returned pages are committed together. No mutation is observable on a rejected move. */
export function moveChecked(workflow:WorkflowDefinition,move:LayoutMove,config:ConfigPackageV3){
  const before=workflow.steps.filter(step=>step.kind==='form');
  if(!move.from||workflow.mode!=='composed')throw Error('只能调整组装工作流的普通表单');
  const next=moveWorkflowLayout(before,move);
  if(next===before)throw Error('排布未改变，请检查目标分组、系统控件或重复标识');
  const moved=new Map(next.flatMap(p=>(p.controls??[]).map(c=>[c.id,p.id])));
  for(const page of before){
    for(const c of page.controls??[]){
      if(!moved.has(c.id))throw Error('移动后的控件缺失');
      if(moved.get(c.id)!==page.id&&(c.systemManaged||c.kind==='classificationPicker'||c.kind==='tagsExtensions'))
        throw Error('系统控件须留在原页面');
    }
    const after=next.find(p=>p.id===page.id)!;
    if(JSON.stringify(after.controls)===JSON.stringify(page.controls))after.controls=page.controls;
  }
  return checkReorder(workflow,next,config);
}

export type Availability = Record<string,string[]>;

export function availableAfter(config:ConfigPackageV3,workflow:WorkflowDefinition,edit?:Availability){
  const original=config.application?.workflowAvailability;
  if(!original && !edit)return;
  if(isQuickMappingWorkflow(workflow))return edit??original;
  return Object.fromEntries(Object.entries(edit??original??{}).map(([world,ids])=>[world,ids.filter(id=>id!==workflow.id)]));
}

export function affectedWorlds(config:ConfigPackageV3,workflow:WorkflowDefinition,edit?:Availability){
  const next=availableAfter(config,workflow,edit);
  return (config.application?.worlds??[]).filter(w=>
    config.application?.workflowAvailability?.[w.id]?.includes(workflow.id)||next?.[w.id]?.includes(workflow.id)
  );
}
