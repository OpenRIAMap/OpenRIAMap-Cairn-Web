import {enabled,inScope} from '../foundation/workflowAvailability';
import type {Result} from '../../../src/core/foundation/diagnostics';
import type {ClassificationPath,ConfigPackageV3,WorkflowDefinition,WorkflowStep} from '../../../src/core/foundation/types';
import type {MultipartGeometry,MultipartCoord} from '../../../src/core/foundation/geometry';
import {validateMultipartGeometry} from '../../../src/core/geometry/multipartGeometry';
import {copy} from '../configuration/material';
import {workflowConditionContext,workflowControlActive} from '../../../src/core/workflow/conditions';
import {activeOutputIds,drawingKey,enabledDrawing,captureDrawingSnapshot,serializeDrawingCapture,type WorkflowDrawingCapture} from '../../../src/core/workflow/workflowDrawing';
import {workflowControlsInOrder} from '../../../src/core/workflow/workflowLayout';
import {normalizeV3WorkflowSlots,type createAssembler,type OutputRow} from '../../../src/core/workflow/assembly';
import {instant,permitted,reply,text,type Binding,type Intent,type Issue,type RecordData,type Task} from '../../../src/core/workflow/operation';
import type {createExternal} from './external';

import {formDetails,valuesFor,deliverGroup,type FeatureGroup,type GroupEvidence} from './payload';
export type {FeatureGroup,OrderedOutput,GroupEvidence} from './payload';
export interface Form extends ReturnType<typeof formDetails> {
  flowRef:string;intent:Intent;mode:WorkflowDefinition['mode'];steps:WorkflowStep[];
  outputs:WorkflowDefinition['outputs'];componentKey?:string;
}
export interface Evaluation extends ReturnType<typeof valuesFor>,ReturnType<typeof formDetails> {flowRef:string;intent:Intent;pages:{id:string;controls:string[]}[];outputs:string[];pending:string[];issues:Issue[]}

export interface Input {
  inputs:RecordData;
  captures:Record<string,WorkflowDrawingCapture>;
  classifications:Record<string,ClassificationPath|undefined>;
  references?:Record<string,string>;
}
export interface Provider {
  contextRef:string;worldId:string;
  lookup(id:string):RecordData|undefined;
}
export interface Rules {
  resolve(flow:WorkflowDefinition):WorkflowDefinition;
  fields(flow:WorkflowDefinition,slots:RecordData,steps:WorkflowStep[]):Issue[];
  allowsParts(flow:WorkflowDefinition,step:WorkflowStep,paths:Input['classifications']):boolean;
  assemble:ReturnType<typeof createAssembler>['assemble'];
  records(flow:WorkflowDefinition,rows:OutputRow[]):Issue[];
  prepare(flow:WorkflowDefinition,rows:OutputRow[],slots:RecordData,world:string):RecordData[];
  reference?(flow:WorkflowDefinition,field:string,id:string,record:RecordData):boolean;
  // Resolved from the trusted task journal, never from supplied record metadata.
  evidence?(task:Task,records:RecordData[]):GroupEvidence;
  date(instant:string):Date;
}
export function activePages(flow:WorkflowDefinition,slots:RecordData,paths:Input['classifications']){
  const context=workflowConditionContext(flow,normalizeV3WorkflowSlots(flow,slots),paths);
  return {context,steps:flow.steps.filter(s=>s.kind!=='geometry'||enabledDrawing(s,flow,context))};
}
// Web previews and the portable runner share the same ordered assembly and checks.
export function evaluateBatch(config:ConfigPackageV3,flow:WorkflowDefinition,slots:RecordData,
  options:{classifications:Input['classifications'];coordinates:Record<string,MultipartCoord[]|MultipartGeometry>;
    world:string;now:Date;context?:Binding['context']},rules:Rules){
  const {steps}=activePages(flow,slots,options.classifications);
  const assembled=rules.assemble(flow,slots,{...options,config});
  return {...assembled,issues:[...rules.fields(flow,slots,steps),...rules.records(flow,assembled.outputs)]};
}
export function createWorkflow(bound:Binding,config:ConfigPackageV3,rules:Rules,external?:ReturnType<typeof createExternal>){
  const binding={...bound};
  const {context,contextRef,worldId}=binding;
  function locate(flowRef:string,intent:Intent,op:string){
    if(context.projectId!==config.projectId||!permitted(binding,'workflow.'+op,intent))throw Error('CONTEXT_MISMATCH');
    const flows=config.workflows.filter(x=>x.id===flowRef);
    if(flows.length!==1)throw Error('DEPENDENCY_MISSING');
    const flow=flows[0];
    if(flow.editor?.dedicated&&intent!=='edit')throw Error('INTENT_MISMATCH');
    if(flow.mode==='external'&&(flow.external?.purpose==='edit')!==(intent==='edit'))throw Error('INTENT_MISMATCH');
    if(!enabled(config,worldId,flowRef,intent)||!inScope(context,'workflow.'+op,worldId,flowRef,intent))throw Error('WORKFLOW_DISABLED');
    return flow.mode==='composed'?rules.resolve(flow):flow;
  }
  function describe(flowRef:string,intent:Intent):Result<Form>{
    const r=reply('workflow','describe',contextRef,worldId);
    try{
      const flow=locate(flowRef,intent,'describe');
      return r.ok({flowRef,intent,mode:flow.mode,...copy(JSON.parse(JSON.stringify(formDetails(flow)))),steps:copy(JSON.parse(JSON.stringify(flow.steps))),
        outputs:copy(JSON.parse(JSON.stringify(flow.outputs))),
        ...(flow.external?{componentKey:flow.external.componentKey}:{})});
    }catch(e){return r.fail(e instanceof Error?e.message:'WORKFLOW_INVALID');}
  }
  function inspect(task:Task,input:Input,op:'evaluate'|'complete',view?:Provider){
    if(!text(task.taskId)||task.contextRef!==contextRef||task.worldId!==worldId||!instant(task.evaluationTime)||
      !text(task.locale)||input.inputs.World!==undefined&&input.inputs.World!==worldId||
      view&&(view.contextRef!==contextRef||view.worldId!==worldId))throw Error('CONTEXT_MISMATCH');
    const flow=locate(task.flowRef,task.intent,op);
    const pending:string[]=[],issues:Issue[]=[];
    if(task.intent==='edit'&&!task.originalRefs?.length)pending.push('originalRefs');
    if(flow.mode!=='composed')return {flow,pages:[],outputs:[],pending,issues};
    const {context:values,steps}=activePages(flow,input.inputs,input.classifications);
    const pages=steps.map(step=>{
      const controls=workflowControlsInOrder(step).filter(c=>workflowControlActive(flow,c,values,input.classifications));
      if(step.kind==='geometry'){
        const id=drawingKey(step),capture=input.captures[id];
        if(!capture)pending.push(id);
        else try{
          const {geometry}=serializeDrawingCapture(step,capture,values);
          if(geometry.parts.length>1&&!rules.allowsParts(flow,step,input.classifications))throw Error('MULTIPART_UNSUPPORTED');
        }catch(e){issues.push({stepId:step.id,message:String(e)});}
      }
      return {id:step.id,controls:controls.map(c=>c.id)};
    });
    for(const [field,id] of Object.entries(input.references??{})){
      const row=view?.lookup(id);
      if(!row||row.ID!==id||values[field]!==id||!rules.reference?.(flow,field,id,row))pending.push('reference/'+field);
    }
    const issuesFromFields=rules.fields(flow,input.inputs,steps.filter(s=>s.kind!=='geometry'));
    return {flow,pages,outputs:activeOutputIds(flow,values),pending,issues:[...issues,...issuesFromFields]};
  }
  function evaluate(task:Task,raw:Input,view?:Provider):Result<Evaluation>{
    const r=reply('workflow','evaluate',contextRef,worldId);
    try{
      const {flow,pages,outputs,pending,issues}=inspect(task,copy(raw),'evaluate',view);
      if(flow.mode==='external')return r.fail('EXTERNAL_STATE_UNSUPPORTED');
      const value={flowRef:flow.id,intent:task.intent,pages,outputs,pending,issues,
        ...copy(JSON.parse(JSON.stringify(formDetails(flow)))),
        ...copy(valuesFor(flow,raw.inputs,activePages(flow,raw.inputs,raw.classifications).context,raw.classifications))};
      return issues.length||pending.length?r.limited(value,issues.length?'FIELD_REQUIRED':'DEPENDENCY_MISSING'):r.ok(value);
    }catch(e){return r.fail(e instanceof Error?e.message:'WORKFLOW_INVALID');}
  }
  function complete(task:Task,raw:Input,view?:Provider,signal?:{readonly aborted:boolean}):Result<FeatureGroup>{
    const r=reply('workflow','complete',contextRef,worldId);
    if(signal?.aborted)return r.fail('CANCELLED');
    try{
      const input=copy(raw);
      const {flow,pending,issues}=inspect(task,input,'complete',view);
      if(pending.length)return r.missing('DEPENDENCY_MISSING',pending);
      if(flow.mode==='external'){
        if(!external)return r.fail('EXTERNAL_STATE_UNSUPPORTED');
        const step=external.invoke({task,level:'L0',direction:'send',input:input.inputs});
        if(step.status!=='ok'||step.value.kind!=='candidate')return r.fail(step.diagnostics[0]?.code??'DEPENDENCY_MISSING');
        if(context.disposed||signal?.aborted)return r.fail('CANCELLED');
        const records=step.value.records;
        return r.ok(deliverGroup(task,records,undefined,step.value.outputIds,[],rules.evidence?.(task,copy(records))));
      }
      // Dedicated editors must retain unknown fields and originals, never synthesize a create.
      if(task.intent!=='create')return r.fail('EDIT_ADAPTER_REQUIRED');
      if(issues.length)return r.fail('FIELD_REQUIRED',issues[0].message);
      const snapshot=captureDrawingSnapshot(flow,input.inputs,input.captures);
      const coordinates:Record<string,MultipartGeometry>={};
      for(const step of flow.steps){
        if(step.kind!=='geometry'||!enabledDrawing(step,flow,snapshot.slots))continue;
        const id=drawingKey(step);
        const {geometry}=serializeDrawingCapture(step,snapshot.captures[id],snapshot.slots);
        if(validateMultipartGeometry(geometry))return r.fail('GEOMETRY_INVALID');
        coordinates[id]=geometry;
      }
      const batch=evaluateBatch(config,flow,snapshot.slots,{world:worldId,context,coordinates,
        classifications:input.classifications,now:rules.date(task.evaluationTime)},rules);
      if(batch.issues.length)return r.fail('FIELD_REQUIRED',batch.issues[0].message);
      const records=rules.prepare(flow,batch.outputs,batch.slots,worldId);
      if(!records.length||records.length!==batch.outputs.length)return r.fail('DEPENDENCY_MISSING');
      if(context.disposed||signal?.aborted)return r.fail('CANCELLED');
      return r.ok(deliverGroup(task,records,batch.outputs,undefined,formDetails(flow).dependencies,
        rules.evidence?.(task,copy(records))));
    }catch(e){return e instanceof Error&&e.message==='WORKFLOW_DISABLED'?r.fail(e.message):r.fail('WORKFLOW_INVALID',String(e));}
  }
  return {describe,evaluate,complete};
}
