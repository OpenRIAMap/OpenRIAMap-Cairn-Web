import type {ClassificationPath,ConfigPackageV3,DatasetEntry,WorkflowDefinition} from './types';
export {workflowConditionContext, workflowControlActive, activeWorkflowSlots} from '#cairn/workflow';
import {matchesClassificationRange} from './classificationScope';
import {normalizeRuleSourceWorldId} from '../core/project/worldIdentity';
export const DATASET_TABLE_ID='dataset-directory';
export function datasetOptions(config:ConfigPackageV3,world:string,path:ClassificationPath|undefined){
 if(!path?.class)return [];
 return (config.lookupTables?.find(t=>t.id===DATASET_TABLE_ID)?.rows??[]).filter(row=>{const entry=row.functionValue as DatasetEntry|undefined;return entry&&entry.world===normalizeRuleSourceWorldId(world)&&entry.scope&&matchesClassificationRange(entry.scope,path);});
}
export function groupTagControls(workflow:WorkflowDefinition):void{
 for(const step of workflow.steps.filter(s=>s.kind==='form')){
  const tags=(step.controls??[]).filter(c=>c.kind==='dataset'||c.kind!=='tagsExtensions'&&c.kind!=='classificationPicker'&&c.slot&&workflow.outputs.some(o=>o.assignments.some(a=>a.target.startsWith('tags.')&&a.expression.trim()===c.slot)));
  if(!tags.length)continue;step.sections??=[];let section=step.sections.find(s=>s.id==='extra-tag-information');if(!section){section={id:'extra-tag-information',label:{zh:'额外标签信息',en:'Additional tags'},initialOpen:false};step.sections.push(section);}for(const c of tags)if(!c.sectionId)c.sectionId=section.id;
 }
}
