import {railCaptureIdIssues} from './railCaptureIdValidation';
import {isFeatureIdSegment} from '@/core/project/featureIdSyntax';
import type {ClassificationPath,ConfigPackageV3,ExternalRole,MountedFeatureRecord,WorkflowDefinition} from './types';
import {externalRolePaths,expandBindingGroup} from './externalBindings';
import {evaluateWorkflowExpression,workflowConditionMatches} from './workflowExpression';
import {coerceWorkflowValues} from './workflowValues';
import {evaluateV3WorkflowOutputs,validateV3WorkflowInputs,validateV3WorkflowRecords,normalizeV3WorldId} from './workflowKernel';
import {prepareNativeRecordCreate,nativeSelfOutput} from './nativeRecordSubmission';
import {resolveWorkflowFields} from './fieldReuse';
import {validateMultipartGeometry} from '#cairn/data';
import type {MultipartGeometry} from '#cairn/foundation';
import {recordCategory} from './multipartPolicy';
import {classificationPathKey} from './runtime';
import {c26RelationIssues} from './c26Validation';
import {railModelRecordIssues} from './railModelValidation';
import type {WorkflowBatchArgs} from '../components/Mapping/Workflow/WorkflowHost';

export const captureFieldSlot=(path:string)=>'FIELD_'+path.replace(/[^A-Za-z0-9_]/g,'_').toUpperCase();
export const railParameterSlots=['CAP_BUREAU','CAP_LINE','CAP_SECTION','CAP_STATION'] as const;
export function railCaptureDefinition(config:ConfigPackageV3,owner:WorkflowDefinition,role:ExternalRole){
  const id=owner.external?.roleBindings?.find(binding=>binding.role===role)?.captureWorkflowId;
  const workflow=config.workflows.find(w=>w.id===id);
  if(!workflow||workflow.mode!=='composed'||workflow.editor?.enabled||workflow.outputs.length!==1)throw Error('请在工作台为'+role+'指定独立采集表单。');
  return resolveWorkflowFields(config,workflow);
}
export function railCapturePath(config:ConfigPackageV3,owner:WorkflowDefinition,role:ExternalRole,selected?:ClassificationPath):ClassificationPath{
  const paths=railCapturePaths(config,owner,role);
  if(selected&&paths.some(p=>JSON.stringify(p)===JSON.stringify(selected)))return selected;
  if(paths.length!==1)throw Error('请先选择'+role+'的实际目标分类。');
  return paths[0];
}
export function railCapturePaths(config:ConfigPackageV3,owner:WorkflowDefinition,role:ExternalRole):ClassificationPath[]{
  const output=railCaptureDefinition(config,owner,role).outputs[0];
  const actual=output.classificationGroup?expandBindingGroup(config,output.classificationGroup,output.geometry.selected):output.classification?[output.classification]:[];
  const allowed=new Set(actual.map(classificationPathKey));
  return externalRolePaths(config,owner,role).filter(path=>allowed.has(classificationPathKey(path)));
}
export function captureInitialSlots(workflow:WorkflowDefinition,seeds:Record<string,unknown>={}):Record<string,unknown>{
  const slots:Record<string,unknown>={};
  for(const step of workflow.steps)for(const c of step.controls??[])if(c.slot)slots[c.slot]=c.defaultValue===undefined?undefined:structuredClone(c.defaultValue);
  return {...slots,...structuredClone(seeds)};
}
/** Common data keeps the target form's own configured control identities. */
export function projectRailCaptureSlots(source:WorkflowDefinition,target:WorkflowDefinition,values:Record<string,unknown>):Record<string,unknown>{
  const result=captureInitialSlots(target,values),from=source.steps.flatMap(s=>s.controls??[]);
  for(const control of target.steps.flatMap(s=>s.controls??[]))if(control.kind==='dataset'||control.kind==='tagsExtensions'){
    const prior=from.find(c=>c.kind===control.kind);
    if(prior&&Object.prototype.hasOwnProperty.call(values,prior.slot??prior.id))result[control.slot??control.id]=structuredClone(values[prior.slot??prior.id]);
  }
  return result;
}
export function captureId(config:ConfigPackageV3,workflow:WorkflowDefinition,slots:Record<string,unknown>,world:string):string{
  const prefix=config.application?.worlds.find(w=>w.id===world)?.prefix;if(!prefix)throw Error('当前世界没有有效前缀。');
  const values=coerceWorkflowValues(workflow,slots),system:Record<string,unknown>={World:world,WorldPrefix:prefix};let id='';
  for(const a of workflow.outputs[0].assignments.filter(a=>a.target==='ID'))if(workflowConditionMatches(a.when,values,system)){id=String(evaluateWorkflowExpression(a.expression,values,system)??'');system.ID=id;}
  return id;
}
export function capturePreview(config:ConfigPackageV3,workflow:WorkflowDefinition,path:ClassificationPath,slots:Record<string,unknown>,world:string):Record<string,unknown>{
  return evaluateV3WorkflowOutputs(workflow,coerceWorkflowValues(workflow,slots),{world,config,classifications:{[workflow.outputs[0].id]:path}})[0]?.record??{};
}
export function captureInputIssues(config:ConfigPackageV3,workflow:WorkflowDefinition,slots:Record<string,unknown>,world?:string):string[]{
  // Classification is selected by the dedicated host from the same declared
  // output range, not by a second hidden classification-picker input.
  const steps=workflow.steps.filter(s=>s.kind==='form').map(s=>({...s,controls:(s.controls??[]).filter(c=>c.kind!=='classificationPicker')}));
  const issues=[...railCaptureIdIssues(workflow,slots,steps),...validateV3WorkflowInputs(workflow,coerceWorkflowValues(workflow,slots),steps,config)].map(issue=>issue.message);
  if(world&&!issues.length&&!isFeatureIdSegment(captureId(config,workflow,slots,world)))issues.push('自动组装的 ID 格式无效，请核对组装输入。');
  return issues;
}
export function buildRailCapture(config:ConfigPackageV3,workflow:WorkflowDefinition,path:ClassificationPath,slots:Record<string,unknown>,geometry:MultipartGeometry,world:string,actor:string,records:MountedFeatureRecord[]):MountedFeatureRecord{
  if(!actor.trim())throw Error('填写人必填。');const errors=captureInputIssues(config,workflow,slots,world);if(errors.length)throw Error(errors.join('\n'));
  const output=workflow.outputs[0],value=coerceWorkflowValues(workflow,{...slots,actor:actor.trim()}),result=evaluateV3WorkflowOutputs(workflow,value,{world,config,classifications:{[output.id]:path},coordinates:{[output.id]:geometry}})[0];
  if(!result)throw Error('采集表单没有产生有效输出。');
  if(!isFeatureIdSegment(result.record.ID))throw Error('自动组装的 ID 格式无效，请核对组装输入。');
  return prepareNativeRecordCreate(config,path,geometry,result.record,world,actor,records) as MountedFeatureRecord;
}

/** Read-only precheck of the same complete pool that the existing owner commits. */
export function precheckRailCaptureBatch(config:ConfigPackageV3,workflow:WorkflowDefinition,world:string,writes:WorkflowBatchArgs['writes'],records:MountedFeatureRecord[]):void{
  const ids=new Set<string>(),replaced=new Set<string>(),worldId=normalizeV3WorldId(world);
  for(const item of writes){
    const id=String(item.record.ID??''),path=recordCategory(item.record),sameWorld=records.filter(r=>normalizeV3WorldId(r.World)===worldId&&r.ID===id);
    if(!id||ids.has(id))throw Error('批量输出ID为空或重复：'+id);ids.add(id);
    if(normalizeV3WorldId(item.record.World)!==worldId)throw Error('输出世界与当前工作流不一致。');
    if(!externalRolePaths(config,workflow,item.role).some(p=>classificationPathKey(p)===classificationPathKey(path)))throw Error('输出不在配置的角色范围内：'+id);
    if(item.before){if(sameWorld.length!==1||JSON.stringify(sameWorld[0])!==JSON.stringify(item.before))throw Error('复用站体已变化，请重新选择。');replaced.add(id);}
    else if(sameWorld.length)throw Error('ID已存在：'+id);
    const geometryError=validateMultipartGeometry(item.geometry);if(geometryError)throw Error(id+'：'+geometryError);
    const output=nativeSelfOutput(config,path,item.geometry.type),definition:WorkflowDefinition={id:'capture-batch-check',mode:'composed',label:{zh:'采集整组检查',en:''},steps:[],outputs:[output]};
    const issues=validateV3WorkflowRecords(config,definition,[{outputId:output.id,classification:path,geometry:item.geometry.type,record:item.record}]);
    if(issues.length)throw Error(id+'：'+issues.map(issue=>issue.message).join('\n'));
  }
  const all=records.filter(r=>normalizeV3WorldId(r.World)!==worldId||!replaced.has(String(r.ID))).concat(writes.map(w=>w.record as MountedFeatureRecord));
  const issues=[...c26RelationIssues(config,all,'error'),...railModelRecordIssues(config,all)].filter(issue=>issue.severity==='error'&&issue.affectedFeatures?.some(feature=>ids.has(feature.id)));
  if(issues.length)throw Error(issues.map(issue=>issue.message).join('\n'));
}
