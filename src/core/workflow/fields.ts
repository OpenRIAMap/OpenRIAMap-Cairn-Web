import type {ConfigPackageV3,WorkflowDefinition,WorkflowControl,WorkflowGroupField} from '../foundation/types';
import type {Issue} from './operation';
import {workflowConditionMatches} from './workflowExpression';
import {workflowControlsInOrder} from './workflowLayout';
import {workflowConditionContext} from './conditions';
import {coerceWorkflowValues} from './workflowValues';
import {annotationsForOutput} from './workflowAnnotations';
import {activeOutputIds} from './workflowDrawing';

export interface FieldServices {
  resolveWorkflowFields(config:ConfigPackageV3,flow:WorkflowDefinition):WorkflowDefinition;
  resolveWorkflowSelectOptions(config:ConfigPackageV3,field:WorkflowControl|WorkflowGroupField):WorkflowControl['options'];
  tableValueErrors(table:WorkflowControl['table'],value:unknown,required:boolean):string[];
  accepts(config:ConfigPackageV3,flow:WorkflowDefinition,control:WorkflowControl,value:string):boolean;
}
export function empty(value: unknown): boolean { return value === undefined || value === null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0); }

export function validateFields(services:FieldServices,workflow:WorkflowDefinition,slots:Record<string,unknown>,
  steps=workflow.steps,config?:ConfigPackageV3,unchangedTables?:Record<string,unknown>):Issue[]{
  const {resolveWorkflowFields,resolveWorkflowSelectOptions,tableValueErrors}=services;
  if (workflow.mode !== 'composed') return [];
  if(config){workflow=resolveWorkflowFields(config,workflow);steps=resolveWorkflowFields(config,{...workflow,steps}).steps;}
  slots=coerceWorkflowValues(workflow,slots);
  slots=workflowConditionContext(workflow,slots);
  const issues: Issue[] = [];
  for (const step of steps) if (step.kind === 'actor' && workflow.actor?.required !== false && empty(slots.actor)) issues.push({ stepId: step.id, message: '填写人为必填项。' });
  const isRequired=(field:WorkflowControl|WorkflowGroupField)=>field.required&&(!field.requiredWhen?.length||field.requiredWhen.every(condition=>workflowConditionMatches(condition,slots)));
  const validateValue = (field: WorkflowControl | WorkflowGroupField, value: unknown, report: (message: string) => void) => {
    if (isRequired(field) && empty(value)) report(`${field.label.zh} 为必填项。`);
    if (empty(value)) return;
    if(field.kind==='toggle'&&typeof value!=='boolean')report(`${field.label.zh} 必须选择是或否。`);
    if (field.kind === 'number' && !Number.isFinite(Number(value))) report(`${field.label.zh} 必须是有限数值。`);
    if (field.kind === 'select' && !field.options?.some((option) => option.value === String(value))) report(`${field.label.zh} 必须选择有效的保存值。`);
    if (field.kind === 'json') try { if (typeof value === 'string') JSON.parse(value); } catch { report(`${field.label.zh} 必须是有效 JSON。`); }
  };
  for (const step of steps) for (const control of workflowControlsInOrder(step)) {
    if (!workflowConditionMatches(control.when, slots) || ['classificationPicker','tagsExtensions'].includes(control.kind) && control.outputId && !activeOutputIds(workflow,slots).includes(control.outputId)) continue;
    const value = slots[control.slot ?? control.id];
    const report = (message: string) => issues.push({ stepId: step.id, controlId: control.id, message });
    if(control.kind==='table'){const slot=control.slot??control.id;if(unchangedTables&&Object.prototype.hasOwnProperty.call(unchangedTables,slot)&&JSON.stringify(value)===JSON.stringify(unchangedTables[slot]))continue;for(const message of tableValueErrors(control.table,value,Boolean(isRequired(control))))report(message);continue;}
    if(control.kind==='classificationPicker' && config && !empty(value)){
      if(!services.accepts(config,workflow,control,String(value)))report('请选择范围内最终子分类。');
    }
    if(control.kind==='tagsExtensions'){
      try {for(const output of workflow.outputs.filter(output=>!control.outputId||control.outputId===output.id))annotationsForOutput({...workflow,steps:[{...step,controls:[control]}]},slots,output.id);}catch(error){report(error instanceof Error?error.message:'标签/扩展无效。');}continue;
    }
    validateValue(config && control.kind === 'select' ? { ...control, options: resolveWorkflowSelectOptions(config, control) } : control, value, report);
    if (control.kind !== 'group') continue;
    const group = control.group; const scalar = group?.storage === 'scalar';
    const rows = Array.isArray(value) ? value : [];
    if (!empty(value) && !Array.isArray(value)) report(`${control.label.zh} 必须是数组。`);
    const minItems = Math.max(group?.minItems ?? 0, isRequired(control) || group?.optional === false ? 1 : 0);
    if (rows.length < minItems) report(`${control.label.zh} 至少需要 ${minItems} 项。`);
    for (const [rowIndex, row] of rows.entries()) {
      if (!scalar && (!row || typeof row !== 'object' || Array.isArray(row))) { report(`${control.label.zh} 第 ${rowIndex + 1} 项必须是字段对象。`); continue; }
      if (scalar && row !== null && typeof row === 'object') { report(`${control.label.zh} 第 ${rowIndex + 1} 项必须是纯值。`); continue; }
      for (const field of group?.itemFields ?? []) validateValue(config ? {...field,options:resolveWorkflowSelectOptions(config,field)} : field, scalar ? row : row[field.key], (message) => report(`第 ${rowIndex + 1} 项：${message}`));
    }
  }
  for (const step of steps) for (const point of step.drawing?.auxiliaryPoints ?? []) {
    if (!workflowConditionMatches(point.when, slots)) continue;
    const value = slots[point.slot] as { x?: number; y?: number; z?: number } | undefined;
    if (point.required && !value || value && (!Number.isFinite(value.x) || !Number.isFinite(value.z) || value.y !== undefined && !Number.isFinite(value.y))) issues.push({ stepId: step.id, controlId: point.id, message: `${point.label.zh} 必须采用有效点坐标。` });
  }
  if (steps.some((step) => step.kind === 'tagsExtensions')) for (const field of ['tags', 'extensions']) {
    if (empty(slots[field])) continue;
    try {
      const value = typeof slots[field] === 'string' ? JSON.parse(slots[field] as string) : slots[field];
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    } catch { issues.push({ message: `${field} 必须是有效 JSON 对象。` }); }
  }
  return issues;
}
