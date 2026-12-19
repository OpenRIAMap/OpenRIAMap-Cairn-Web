import {workflowConditionMatches} from './workflowExpression';
import {workflowControlsInOrder} from './workflowLayout';
import type {WorkflowDefinition,WorkflowStep} from './types';

const idSlots = new Set(['CAP_BUREAU','CAP_LINE','CAP_SECTION','CAP_STATION','CAP_PLATFORM','CAP_SUFFIX',
  'CAP_ABBR','FIELD_BUREAU','FIELD_LINE','TOJ_CAT_ABBR','TOJ_ABBR']);

export function railCaptureIdIssues(workflow:WorkflowDefinition,values:Record<string,unknown>,steps:WorkflowStep[]=workflow.steps) {
  if(workflow.editor?.enabled)return [];
  const formulas=workflow.outputs.flatMap(output=>output.assignments.filter(item=>item.target==='ID').map(item=>item.expression));
  return steps.flatMap(step=>workflowControlsInOrder(step).flatMap(control=>{
    const slot=control.slot;
    if(!slot||!idSlots.has(slot)||!workflowConditionMatches(control.when,values)||
       !formulas.some(formula=>new RegExp('\\b'+slot+'\\b').test(formula)))return [];
    const value=String(values[slot]??'').trim();
    return value&&!/^[A-Za-z0-9_-]+$/.test(value)
      ? [{stepId:step.id,controlId:control.id,message:control.label.zh+'只能使用英文字母、数字、下划线和连字符。'}] : [];
  }));
}
