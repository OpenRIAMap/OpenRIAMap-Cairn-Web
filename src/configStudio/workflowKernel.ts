import {empty,validateFields} from '../core/workflow/fields';
import {snapshotForRecords,type FeatureRelationSnapshot} from './featureRelations';
import {matchesClassificationRange} from './classificationScope';
import {datasetOptions} from './c21Workflow';
import {normalizeTableRows,tableValueErrors} from './ordinaryTable';
import {matchesSearchQuery} from './searchMatch';
import {workflowClassificationGroup,outputAcceptsClassification,recordClassificationEligible} from './workflowClassificationGroup';
import { tagRecordErrors } from './standardTagFields';
import { validateStructuredValue } from './valueSchema';
import type { ContextHandle } from '../core/foundation/context';
import { applicationWorld } from '../core/project/applicationRuntime';
import {recordFieldRequired} from './optionalFieldValues';
import {fieldValueErrors} from './fieldValueValidation';
import { resolveNodeFieldSettings } from './nodeFieldSettings';
import { normalizeRuleSourceWorldId } from '../core/project/worldIdentity';
import type { ClassificationPath, ConfigPackageV3, MountedFeatureRecord, SearchProfile, WorkflowDefinition } from './types';
import { normalizeSearchProfile, pathMatchesScope, readRecordPath, hasCategoryNode, hasDescendants, resolveGeometryProfile, resolveEffectiveFields, resolveWorkflowSelectOptions } from './runtime';

import { type WorkflowDrawingCapture } from './workflowDrawing';
import { resolveWorkflowFields } from './fieldReuse';
import { finalizeV3WorkflowRecord } from './workflowRecord';
import { readMultipartGeometry, type MultipartCoord, type MultipartGeometry } from '../core/geometry/multipartGeometry';
import {evaluateWorkflowExpression} from './workflowExpression';
import {createAssembler,normalizeV3WorkflowSlots} from '../core/workflow/assembly';
export {normalizeV3WorkflowSlots};

export type V3WorkflowValueMap = Record<string, unknown>;
export type V3WorkflowRunResult = Array<{ outputId: string; classification: ClassificationPath; geometry: string; record: Record<string, unknown> }> & { executionSlots?:V3WorkflowValueMap };
export type V3WorkflowInputIssue = { stepId?: string; controlId?: string; message: string };
export type V3SearchCandidate = { id: string; display: string; returned: unknown; record: MountedFeatureRecord };
export type V3GeometryCapture = WorkflowDrawingCapture;

export function resolveV3WorldPrefix(world: unknown, config?: ConfigPackageV3): string {
  const raw = normalizeV3WorldId(world, config);
  const worlds = config?.application?.worlds;
  if (!worlds) return applicationWorld(raw).prefix;
  const matched = worlds.find(w => w.id === raw);
  if (!matched) throw Error('WORLD_UNKNOWN');
  return matched.prefix;
}

/** One canonical World value is used by workflow output, search, and the
 * map executor.  Imports may still carry legacy numeric, Chinese, or prefix
 * values, but they never create a second logical world namespace. */
export function normalizeV3WorldId(world: unknown, config?: ConfigPackageV3): string {
  return normalizeRuleSourceWorldId(String(world ?? ''), config?.application?.worlds);
}

type WorldInput = {world?: string; config?: ConfigPackageV3; context?: ContextHandle};
function workflowWorld(options: WorldInput, slots: V3WorkflowValueMap) {
  const {config, context} = options;
  const input = options.world ?? slots.World;
  if (context) {
    if (config && context.projectId !== config.projectId) throw Error('CONTEXT_MISMATCH');
    const result = context.resolveWorld(input == null ? undefined : {by:'id',value:String(input)}, 'capture');
    if (result.status !== 'ok') throw Error(result.diagnostics[0].code);
    const world = result.value;
    if (config?.application && !config.application.worlds.some(w => w.enabled &&
      w.id === world.worldId && w.prefix === world.prefix && w.numericCode === world.numericCode)) {
      throw Error('CONTEXT_MISMATCH');
    }
    return {id:world.worldId, prefix:world.prefix};
  }
  // Old configurations without an application retain the Web default and alias rules.
  const id = normalizeV3WorldId(input ?? (config?.application ? '' : 'zth'), config);
  return {id, prefix:resolveV3WorldPrefix(id, config)};
}

/** The editor and runner use exactly the same safe parser/evaluator. */
export const evaluateV3Expression = evaluateWorkflowExpression;


// Bind c27 lookup, record and legacy world semantics without importing the host into Core.
export const {resolvedClassification,workflowOutputSystem,assemble:assembleWorkflow}=createAssembler({
  // Several RIA registries reference the editor during module initialization.
  // Defer reads of their live exports until the first evaluation, irrespective of import order.
  workflowWorld,now:()=>Date.now(),
  resolveWorkflowFields:(...args)=>resolveWorkflowFields(...args),
  workflowClassificationGroup:(...args)=>workflowClassificationGroup(...args),
  recordClassificationEligible:(...args)=>recordClassificationEligible(...args),
  outputAcceptsClassification:(...args)=>outputAcceptsClassification(...args),
  normalizeTableRows:value=>normalizeTableRows(value),
  datasetOptions:(...args)=>datasetOptions(...args),
  finalizeV3WorkflowRecord:(...args)=>finalizeV3WorkflowRecord(...args),
});
/** Compatibility only. Portable consumers receive slots and rows separately. */
export function evaluateV3WorkflowOutputs(workflow: WorkflowDefinition, slots: V3WorkflowValueMap, options: WorldInput & { classifications?: Record<string, ClassificationPath | undefined>; config?: ConfigPackageV3; coordinates?: Record<string, MultipartCoord[] | MultipartGeometry>; now?: Date } = {}): V3WorkflowRunResult {
  const {outputs,slots:actual}=assembleWorkflow(workflow,slots,options);
  Object.defineProperty(outputs,'executionSlots',{value:actual,enumerable:false});
  return outputs;
}

export {empty};

export function recordPath(record: MountedFeatureRecord): ClassificationPath {
  return { class: String(record.Class ?? ''), ...(record.Kind ? { kind: String(record.Kind) } : {}), ...(record.Skind ?? record.SKind ? { skind: String(record.Skind ?? record.SKind) } : {}), ...(record.Skind2 ?? record.SKind2 ? { skind2: String(record.Skind2 ?? record.SKind2) } : {}) };
}

export function displaySearchTemplate(template: string, record: MountedFeatureRecord,read:(record:MountedFeatureRecord,path:string)=>unknown=readRecordPath): string {
  return template.replace(/{{\s*([A-Za-z][A-Za-z0-9_.*\[\]-]*)\s*}}/g, (_all, field: string) => String(read(record, field) ?? 'Null'));
}

/** Query actual mounted records. The returned value is deliberately one field,
 * while ID/Name are only the human-facing choice label. */
export function findV3SearchCandidates(records: MountedFeatureRecord[], profile: SearchProfile | undefined, query: string, world?: string,config?:ConfigPackageV3,relations?:FeatureRelationSnapshot): V3SearchCandidate[] {
  const snapshot=relations??(config&&config.contractRevision>=26?snapshotForRecords(config,records,world??''):undefined);
  const read=(record:MountedFeatureRecord,path:string)=>snapshot?snapshot.read(record,path,'auto'):readRecordPath(record,path);
  const search = normalizeSearchProfile(profile);
  const needle = query.trim().toLocaleLowerCase();
  if (!search || needle.length < (search.minQueryLength ?? 1)) return [];
  const matches = (value: string) => matchesSearchQuery(value,needle,search.matcher);
  return records.filter((record) => {
    if (search.cacheScope !== 'loadedWorlds' && world && String(record.World ?? '').trim() && normalizeV3WorldId(record.World, config) !== normalizeV3WorldId(world, config)) return false;
    if(search.targetRole==='main'){const role=config?resolveNodeFieldSettings(config,recordPath(record)).value.structure:undefined;if(!role?.enabled||role.role!=='main')return false;}
    else if(search.scope?!matchesClassificationRange(search.scope,recordPath(record)):!pathMatchesScope(recordPath(record),search.target))return false;
    return (search.queryFields ?? []).some((field) => matches(String(read(record, field) ?? '')));
  }).slice(0, search.maxResults ?? 30).map((record, index) => ({ id: String(record.ID ?? index), display: displaySearchTemplate(search.displayTemplate ?? '{{ID}} ({{Name}})', record,read), returned: read(record, search.returnField ?? 'ID'), record }));
}

export function validateV3WorkflowInputs(workflow: WorkflowDefinition, slots: V3WorkflowValueMap, steps = workflow.steps, config?: ConfigPackageV3, unchangedTables?:Record<string,unknown>): V3WorkflowInputIssue[] {
  return validateFields({
    resolveWorkflowFields,resolveWorkflowSelectOptions,
    tableValueErrors:(table,value,required)=>tableValueErrors(table,normalizeTableRows(value),required),
    accepts(config,workflow,control,value){
      const path=decodePath(value);
      if(!path)return false;
      return config.contractRevision>=15?
        workflow.outputs.some(output=>output.id===control.outputId&&outputAcceptsClassification(config,output,path)):
        hasCategoryNode(config,path)&&!hasDescendants(config,path)&&pathMatchesScope(path,control.classificationScope??{class:''});
    }
  },workflow,slots,steps,config,unchangedTables);
}

/** Creation validates the assembled record, not only its form slots. */
export function validateV3WorkflowRecords(config: ConfigPackageV3, workflow: WorkflowDefinition, result: V3WorkflowRunResult, original?:Record<string,unknown>): V3WorkflowInputIssue[] {
  const issues: V3WorkflowInputIssue[] = [];
  for (const output of result) {
    const definition = workflow.outputs.find(item => item.id === output.outputId);
    if (!definition || !recordClassificationEligible(config,output.classification,definition.geometry.selected)||!outputAcceptsClassification(config,definition,output.classification)) { issues.push({ message: `输出 ${output.outputId} 的分类无效。` }); continue; }
    for(const message of tagRecordErrors(config,output.classification,output.record))issues.push({message});
    const geometry=readMultipartGeometry(output.record,definition.geometry.selected).geometry;
    if(geometry&&geometry.parts.length>1&&resolveGeometryProfile(config,output.classification,definition.geometry.selected)?.allowMultipleParts===false)issues.push({message:`输出 ${output.outputId} 的分类只允许单部件几何。`});
    if (!String(output.record.ID ?? '').trim()) issues.push({ message: `输出 ${output.outputId} 缺少有效 ID。` });
    if(config.contractRevision>=10){const role=resolveNodeFieldSettings(config,output.classification).value.structure;if(role?.enabled&&role.role==='member'){
      const host=role.hostField?readRecordPath(output.record,role.hostField):undefined,selector=role.selectorField?readRecordPath(output.record,role.selectorField):undefined;
      if(typeof host!=='string'||!host.trim())issues.push({message:`输出 ${output.outputId} 缺少单值主结构 ID（${role.hostField}）。`});
      if(!['string','number','boolean'].includes(typeof selector)||typeof selector==='string'&&!selector.trim()||typeof selector==='number'&&!Number.isFinite(selector))issues.push({message:`输出 ${output.outputId} 缺少有效附属层级（${role.selectorField}）。`});
    }}
    for (const field of resolveEffectiveFields(config, output.classification)) {
      const value = readRecordPath(output.record, field.key);
      if(field.format==='table'&&original&&JSON.stringify(recordPath(original))===JSON.stringify(output.classification)&&JSON.stringify(value)===JSON.stringify(readRecordPath(original,field.key)))continue;
      const required = recordFieldRequired(field,output.record);
      if (required && empty(value)) issues.push({ message: `输出 ${output.outputId} 的 ${field.key} 为必填项。` });
      if (empty(value)) continue;
      if(config.contractRevision>=15){for(const message of fieldValueErrors(field,value))issues.push({message});continue;}
      if(field.valueSchema)for(const message of validateStructuredValue(value,field.valueSchema,field.key))issues.push({message});
      const values = field.cardinality === 'multiple' ? Array.isArray(value) ? value : [value] : [value];
      if (field.cardinality === 'multiple' && !Array.isArray(value)) issues.push({ message: `${field.key} 必须是数组。` });
      if (['string','reference'].includes(field.type)&&values.some(item=>typeof item!=='string'))issues.push({message:`${field.key} 必须是文本值。`});
      if (field.type === 'enum'&&field.optionValueType&&values.some(item=>typeof item!==field.optionValueType))issues.push({message:`${field.key} 的选项保存值类型不符。`});
      if (field.type === 'number' && values.some(item => typeof item !== 'number' || !Number.isFinite(item))) issues.push({ message: `${field.key} 必须是有限数值。` });
      if (field.type === 'boolean' && values.some(item => typeof item !== 'boolean')) issues.push({ message: `${field.key} 必须是布尔值。` });
      if (field.type === 'enum' && field.options?.length && values.some(item => !field.options!.some(option => option.value === String(item)))) issues.push({ message: `${field.key} 不是有效选项值。` });
    }
  }
  return issues;
}

export function decodePath(value: string): ClassificationPath | undefined { try { const parsed = JSON.parse(value); return parsed?.class ? parsed as ClassificationPath : undefined; } catch { return undefined; } }

