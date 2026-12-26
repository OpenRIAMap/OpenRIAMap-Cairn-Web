import type {ClassificationPath,ConfigPackageV3,WorkflowDefinition,WorkflowOutput,GeometryKind} from '../foundation/types';
import type {ContextHandle} from '../foundation/context';
import type {MultipartCoord,MultipartGeometry} from '../foundation/geometry';
import {clone} from './clone';
import {workflowControlsInOrder} from './workflowLayout';
import {coerceWorkflowValues} from './workflowValues';
import {activeWorkflowSlots} from './conditions';
import {activeOutputIds,enabledDrawing} from './workflowDrawing';
import {annotationsForOutput,mergeAnnotations,annotationPaths} from './workflowAnnotations';
import { evaluateWorkflowExpression, isSafeWorkflowTarget, PROTECTED_WORKFLOW_TARGETS, workflowExpressionTokens, parseWorkflowExpression, workflowOutputAssemblyOrder, workflowCaptureSlots, workflowConditionMatches } from './workflowExpression';
export type V3WorkflowValueMap = Record<string,unknown>;
export type OutputRow = {outputId:string;classification:ClassificationPath;geometry:string;record:V3WorkflowValueMap};
type V3WorkflowRunResult=OutputRow[];
type WorldInput={world?:string;config?:ConfigPackageV3;context?:ContextHandle};
export interface AssemblyServices {
  now():number;
  workflowWorld(options:WorldInput,slots:V3WorkflowValueMap):{id:string;prefix:string};
  resolveWorkflowFields(config:ConfigPackageV3,flow:WorkflowDefinition):WorkflowDefinition;
  workflowClassificationGroup(config:ConfigPackageV3,output:WorkflowOutput):{paths:ClassificationPath[]};
  recordClassificationEligible(config:ConfigPackageV3,path:ClassificationPath,kind:GeometryKind):boolean;
  outputAcceptsClassification(config:ConfigPackageV3,output:WorkflowOutput,path:ClassificationPath):boolean;
  normalizeTableRows(value:unknown):unknown;
  datasetOptions(config:ConfigPackageV3,world:string,path:ClassificationPath):readonly {value:unknown}[];
  finalizeV3WorkflowRecord(config:ConfigPackageV3,output:WorkflowOutput & {classification:ClassificationPath},
    record:V3WorkflowValueMap,input:{coords:MultipartCoord[];geometry?:MultipartGeometry;now:Date;preservePaths?:string[]}):V3WorkflowValueMap;
}
const evaluateV3Expression=evaluateWorkflowExpression;
export function normalizeV3WorkflowSlots(workflow: WorkflowDefinition, raw: V3WorkflowValueMap): V3WorkflowValueMap {
  const slots = coerceWorkflowValues(workflow,raw);
  for (const point of workflow.steps.flatMap(step => step.drawing?.auxiliaryPoints ?? [])) if (!workflowConditionMatches(point.when, slots)) delete slots[point.slot];
  for(const step of workflow.steps.filter(step=>step.kind==='geometry'))if(!enabledDrawing(step,workflow,slots)){
    for(const slot of [step.drawing?.captureSlot,step.drawing?.pointSlot].filter(Boolean) as string[])for(const key of [slot,`${slot}_RAW_POINT`,`${slot}_X`,`${slot}_Y`,`${slot}_Z`,`${slot}_HEIGHT`])delete slots[key];
    for(const control of workflowControlsInOrder(step))if(control.slot)delete slots[control.slot];
  }
  for (const slot of workflowCaptureSlots(workflow)) {
    let raw=slots[`${slot}_RAW_POINT`]??slots[slot];while(Array.isArray(raw)&&Array.isArray(raw[0]))raw=raw[0];
    const point:Record<string,unknown>|undefined=Array.isArray(raw)?{x:raw[0],y:raw[1],z:raw[2]}:raw as Record<string,unknown>|undefined;
    if(!Object.prototype.hasOwnProperty.call(slots,`${slot}_HEIGHT`))slots[`${slot}_HEIGHT`]=typeof point?.y==='number'&&Number.isFinite(point.y)?point.y:undefined;
    for (const axis of ['x','y','z']) {
      const value = point?.[axis];
      slots[`${slot}_${axis.toUpperCase()}`] = typeof value === 'number' && Number.isFinite(value) ? value : undefined;
    }
  }
  return slots;
}


/** Output ordering, classification, field assignments, conditions and geometry bindings.
 * The caller provides its configuration lookups and final record schema. */
export function createAssembler(services:AssemblyServices) {
  const {workflowWorld,resolveWorkflowFields,workflowClassificationGroup,recordClassificationEligible,
    outputAcceptsClassification,normalizeTableRows,datasetOptions,finalizeV3WorkflowRecord}=services;
  function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
    if (!isSafeWorkflowTarget(path)) throw new Error(`无效组装路径：${path}`);
    const parts = String(path ?? '').split('.').filter(Boolean); if (!parts.length) return;
    let cursor = target;
    for (const key of parts.slice(0, -1)) {
      if (!cursor[key] || typeof cursor[key] !== 'object' || Array.isArray(cursor[key])) cursor[key] = {};
      cursor = cursor[key] as Record<string, unknown>;
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function resolvedClassification(output: WorkflowDefinition['outputs'][number], selections: Record<string, ClassificationPath | undefined>, config?:ConfigPackageV3): ClassificationPath {
    const paths=config&&config.contractRevision>=15?workflowClassificationGroup(config,output).paths:[];return selections[output.id] ?? output.classification ?? (paths.length===1?paths[0]:{class:''});
  }

  function parseStructuredOutput(target: string, value: unknown): unknown {
    if (target !== 'tags' && target !== 'extensions') return value;
    if (typeof value !== 'string' || !value.trim()) return value;
    try { return JSON.parse(value); } catch { return value; }
  }

  function workflowOutputSystem(workflow: WorkflowDefinition, slots: V3WorkflowValueMap, options: WorldInput & { classifications?: Record<string, ClassificationPath | undefined>;config?:ConfigPackageV3 }, outputId: string): V3WorkflowValueMap {
    const {id:world, prefix} = workflowWorld(options, slots);
    const values = (classification: ClassificationPath) => ({ World: world, WorldPrefix: prefix, Class: classification.class, Kind: classification.kind ?? '', Skind: classification.skind ?? '', Skind2: classification.skind2 ?? '', Creator: slots.actor ?? '', ID: slots.ID ?? '' });
    const selected = workflow.outputs.find((output) => output.id === outputId) ?? workflow.outputs[0];
    const system: V3WorkflowValueMap = selected ? values(resolvedClassification(selected, options.classifications ?? {},options.config)) : {};
    workflow.outputs.forEach((output, index) => Object.entries(values(resolvedClassification(output, options.classifications ?? {},options.config))).forEach(([key, value]) => { system[`${key}_${index + 1}`] = value; system[`${output.id}.${key}`]=value; }));
    return system;
  }

  function evaluateV3WorkflowOutputs(workflow: WorkflowDefinition, slots: V3WorkflowValueMap, options: WorldInput & { classifications?: Record<string, ClassificationPath | undefined>; config?: ConfigPackageV3; coordinates?: Record<string, MultipartCoord[] | MultipartGeometry>; now?: Date } = {}) {
    if (options.config) workflow=resolveWorkflowFields(options.config,workflow);
    slots = normalizeV3WorkflowSlots(workflow, slots);
    if(options.config?.contractRevision&&options.config.contractRevision>=21){slots=activeWorkflowSlots(workflow,slots,options.classifications);for(const c of workflow.steps.flatMap(workflowControlsInOrder))if(c.kind==='table'&&c.slot&&Array.isArray(slots[c.slot]))slots[c.slot]=normalizeTableRows(slots[c.slot]);}
    const {id:world} = workflowWorld(options, slots);
    const now = options.now ?? new Date(options.context?.now() ?? services.now());
    const assembled = new Map<number, V3WorkflowRunResult[number]>();
    const active=new Set(activeOutputIds(workflow,slots));
    for(const output of workflow.outputs.filter(item=>active.has(item.id)))for(const assignment of output.assignments)for(const token of workflowExpressionTokens(parseWorkflowExpression(assignment.expression))){
      const index=/^(?:ID|Class|Kind|Skind|Skind2)_(\d+)$/.exec(token);if(index&&!active.has(workflow.outputs[Number(index[1])-1]?.id))throw new Error(`输出 ${output.id} 依赖未启用的输出 ${token}。`);
    }
    for (const index of workflowOutputAssemblyOrder(workflow)) {
      const output = workflow.outputs[index];
      if(!active.has(output.id))continue;
      const classification = resolvedClassification(output, options.classifications ?? {},options.config);
      const system = workflowOutputSystem(workflow, slots, { ...options, world }, output.id);
      for (const [otherIndex, result] of assembled) system[`ID_${otherIndex + 1}`] = result.record.ID ?? '';
      if (options.config && (!recordClassificationEligible(options.config,classification,output.geometry.selected)||!outputAcceptsClassification(options.config,output,classification))) throw new Error(`输出 ${output.id} 必须选择最终分类与有效几何。`);
      const record: Record<string, unknown> = { World: world, Class: classification.class, ...(classification.kind ? { Kind: classification.kind } : {}), ...(classification.skind ? { SKind: classification.skind } : {}), ...(classification.skind2 ? { SKind2: classification.skind2 } : {}) };
      const actor = String(slots.actor ?? '').trim(); if (actor) record.Creator = actor;
      for (const namespace of ['tags', 'extensions'] as const) {
        const value = parseStructuredOutput(namespace, slots[namespace]);
        if (value && typeof value === 'object' && !Array.isArray(value)) record[namespace] = clone(value);
      }
      const assignmentOrder = [...output.assignments.filter(assignment => assignment.target === 'ID'), ...output.assignments.filter(assignment => assignment.target !== 'ID')];
      for (const assignment of assignmentOrder) {
        if (!workflowConditionMatches(assignment.when, slots, system)) continue;
        if (PROTECTED_WORKFLOW_TARGETS.has(assignment.target.split('.')[0])) {
          const source = assignment.target === 'SKind' ? 'Skind' : assignment.target === 'SKind2' ? 'Skind2' : assignment.target;
          if (assignment.expression.trim() === source && source in system) continue;
          throw new Error(`系统字段 ${assignment.target} 不能由组装覆盖。`);
        }
        const value = parseStructuredOutput(assignment.target, evaluateV3Expression(assignment.expression, slots, system));
        if (value !== undefined) setPath(record, assignment.target, value);
        system.ID = record.ID ?? '';
        system[`ID_${index + 1}`] = record.ID ?? '';
      }
      const custom=annotationsForOutput(workflow,slots,output.id);
      const dataset=workflow.steps.flatMap(workflowControlsInOrder).find(c=>c.kind==='dataset'&&c.outputId===output.id);
      if(dataset){const value=slots[dataset.slot??dataset.id];if(typeof value==='string'&&value){if(options.config&&!datasetOptions(options.config,world,classification).some(o=>o.value===value))throw Error('所属数据集已不适用于当前世界和分类，请重新选择。');record.tags??={};(record.tags as Record<string,unknown>).dataset=value;}else if(record.tags&&typeof record.tags==='object')delete (record.tags as Record<string,unknown>).dataset;}
      for(const namespace of ['tags','extensions'] as const)if(Object.keys(custom[namespace]).length){
        if(record[namespace]!=null&&(typeof record[namespace]!=='object'||Array.isArray(record[namespace])))throw new Error(`${namespace} 自动组装必须为对象。`);
        record[namespace]??={};mergeAnnotations(record[namespace] as Record<string,unknown>,custom[namespace],namespace);
      }
      record.World = world;
      for(const step of workflow.steps.filter(step=>step.kind==='geometry'&&enabledDrawing(step,workflow,slots)))for(const binding of step.drawing?.bindings??[])if(binding.outputId===output.id){
        const slot=step.drawing?.captureSlot;
        let value=binding.value==='height'?slot?slots[`${slot}_HEIGHT`]:undefined:slot?slots[slot]:undefined;
        if(binding.value==='height'&&value==null&&step.drawing?.heightSlot){const entered=slots[step.drawing.heightSlot];if(entered!==''&&entered!=null&&Number.isFinite(Number(entered)))value=Number(entered);}
        if(binding.value==='geometry'&&step.drawing?.returnFormat==='pointObject'&&value&&typeof value==='object'&&!Array.isArray(value)&&!(typeof (value as Record<string,unknown>).y==='number')){
          const entered=step.drawing.heightSlot?slots[step.drawing.heightSlot]:undefined;value={...value,y:entered!==''&&entered!=null?Number(entered):-64};
        }
        if(value!==undefined)setPath(record,binding.target,value);
      }
      const captured=options.coordinates?.[output.id];
      const geometry=captured&&!Array.isArray(captured)?captured:undefined;
      const finalized = options.config && captured ? finalizeV3WorkflowRecord(options.config,{...output,classification},record,{coords:Array.isArray(captured)?captured:[],geometry,preservePaths:[...annotationPaths(custom.tags,'tags'),...annotationPaths(custom.extensions,'extensions')],now}) : record;
      assembled.set(index, { outputId: output.id, classification, geometry: output.geometry.selected, record: finalized });
    }
    const results=workflow.outputs.flatMap((_,index)=>assembled.has(index)?[assembled.get(index)!]:[]) as V3WorkflowRunResult;
    return {outputs:results,slots:clone(slots)};
  }

  return {resolvedClassification,workflowOutputSystem,assemble:evaluateV3WorkflowOutputs};
}
