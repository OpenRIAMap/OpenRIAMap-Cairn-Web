import {record,keys,digest,equal} from '@/core/configuration/material';
import {
  createWorkflow,createContext,drawingKey,text,instant,
  type Input,type Binding,type Task,type Provider,type Evaluation,type Form,
} from '@/core/workflow/index';
import type {ConfigPackageV3,MountedFeatureRecord,WorkflowStep} from '@/configStudio/types';
import {outputAcceptsClassification} from '@/configStudio/workflowClassificationGroup';
import {revisionCapabilities} from '@/hosts/ria/revisionCapabilities';
import {riaWorkflowRules} from '@/hosts/ria/workflow';
import {ensure,newId,safeObject,type Evidence} from './evidence';

export interface Environment {
  config:ConfigPackageV3;contextRef:string;worldId:string;
  records:ReadonlyArray<MountedFeatureRecord>;
  /** Immutable source for OID originals, never the pending layer list. */
  originals:ReadonlyArray<MountedFeatureRecord>;
}
export type Candidate={format:'local.candidate/1';task:Task;input:Input};
export type EvaluationSummary={pending:string[];fields:string[];targets:Target[];active:string[]};
export interface Target {key:string;role:string;label:string;type:string;min:number;max:number}
export interface LocalDraft {
  task:Task;input:Input;origin:Evidence;
  /** Original form inputs, not an inferred continuation of another host's session. */
  initial:Input;
}
export function isCandidate(x:unknown):x is Candidate {
  return record(x)&&keys(x,['format','task','input'])&&x.format==='local.candidate/1'&&isTask(x.task)&&isInput(x.input);
}
export function isTask(t:unknown):t is Task {
  return record(t)&&keys(t,['taskId','contextRef','worldId','flowRef','locale','evaluationTime','intent'],['originalRefs'])&&
    [t.taskId,t.contextRef,t.worldId,t.flowRef,t.locale].every(text)&&instant(t.evaluationTime)&&
    (t.intent==='create'||t.intent==='edit')&&
    (t.originalRefs===undefined||Array.isArray(t.originalRefs)&&t.originalRefs.every(text));
}
export function isInput(input:unknown):input is Input{
  return record(input)&&keys(input,['inputs','captures','classifications'],['references'])&&record(input.inputs)&&
    record(input.captures)&&record(input.classifications)&&
    (input.references===undefined||record(input.references)&&Object.values(input.references).every(text));
}
export function sameTask(a:Task,b:Task){
  return (['taskId','worldId','flowRef','intent','contextRef','locale','evaluationTime'] as const).every(k=>a[k]===b[k])&&
    equal(a.originalRefs??[],b.originalRefs??[]);
}
export function withContext<T>(env:Environment,task:Task,run:(binding:Binding,view:Provider)=>T):T {
  const {config,worldId,contextRef}=env;
  ensure(isTask(task)&&task.worldId===worldId,'请切回原世界，检查任务、语言和求值时间。');
  ensure(digest(contextRef)&&task.contextRef===contextRef,'配置摘要不符。请切回原修订或由原端重新导出。');
  const cap=revisionCapabilities(config,'web',worldId,task.flowRef,contextRef,task.contextRef);
  ensure(cap.resume,cap.reasons.join('、'));
  const selection=['workflow.session.save','workflow.session.resume','workflow.session.acceptPart','workflow.describe','workflow.evaluate','workflow.complete'];
  const ctx=createContext({projectId:config.projectId,environmentId:'local-web',locale:task.locale,selection,hostApiVersion:'1.0.0'},
    {worlds:config.application!.worlds,supportedOperations:selection,clock:{now:()=>Date.parse(task.evaluationTime)}});
  ensure(ctx.status==='ok','当前项目未提供对应的工作流。');
  const view:Provider={worldId,contextRef,lookup:id=>{
    const found=env.records.filter(row=>row.ID===id&&row.World===worldId);
    return found.length===1?found[0]:undefined;
  }};
  try{return run({context:ctx.value,worldId,contextRef},view)}
  finally{ctx.value.dispose()}
}
function point(v:unknown){
  return record(v)&&keys(v,['x','z'],['y'])&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&(v.y===undefined||Number.isFinite(v.y));
}
function validateCapture(value:unknown){
  ensure(record(value)&&keys(value,['coordinates'],['geometry','point'])&&Array.isArray(value.coordinates)&&value.coordinates.every(point)&&
    (value.point===undefined||point(value.point)),'采集坐标缺失或含额外数据。');
  if(value.point!==undefined)ensure(equal(value.point,value.coordinates[0]),'单点和首坐标不符。');
}
export function target(step:WorkflowStep):Target{
  const type=step.geometry?.[0],key=drawingKey(step);
  ensure(step.kind==='geometry'&&key&&type,'流程缺少分派目标。');
  return {key,type,role:type==='Point'?'marker':type==='Polygon'?'outline':'track',label:step.label?.zh||key,
    min:type==='Polygon'?3:type==='LineString'?2:1,max:type==='Point'?1:10000};
}
function inspection(env:Environment,input:Input,form:Form,v:Evaluation,view:Provider):EvaluationSummary{
  const active=new Set(v.pages.map(page=>page.id));
  const steps=form.steps.filter(step=>step.kind==='geometry'&&active.has(step.id));
  const targets=steps.map(target);
  const slots=new Set(['World','actor',...form.fields.map(({control:c})=>c.slot??c.id)]);
  const fields:string[]=[];
  for(const {control:c,stepId} of form.fields){
    const key=c.slot??c.id,value=input.inputs[key];
    if(c.slot&&active.has(stepId)&&v.pages.some(p=>p.controls.includes(c.id))&&['toggle','select','text','number','textarea'].includes(c.kind))fields.push(c.slot);
    if(value==null||value==='')continue;
    if(['text','textarea','featureSearch','coarseSearch','dataset','classificationPicker'].includes(c.kind))
      ensure(typeof value==='string','字段 '+key+' 的文本类型不符。');
    if(c.kind==='featureSearch'||c.kind==='coarseSearch'){
      ensure(typeof value==='string'&&view.lookup(value),'引用 '+key+' 在原世界缺失或不唯一。请补回原件。');
    }
    if(c.kind==='group'||c.kind==='table')ensure(Array.isArray(value),'字段 '+key+' 的分组结构不符。');
  }
  for(const step of steps)for(const k of [step.drawing?.pointSlot,step.drawing?.captureSlot,step.drawing?.heightSlot])
    if(k)for(const suffix of ['','_X','_Y','_Z','_RAW_POINT','_HEIGHT'])slots.add(k+suffix);
  for(const key of Object.keys(input.inputs))ensure(slots.has(key),'流程没有输入槽 '+key);
  ensure(input.inputs.actor===undefined||typeof input.inputs.actor==='string','填写人格式错误。');
  for(const [k,c] of Object.entries(input.captures)){
    ensure(targets.filter(t=>t.key===k).length===1,'采集目标不唯一或未启用，请回原端复核 '+k);
    validateCapture(c);
  }
  for(const [k,p] of Object.entries(input.classifications)){
    const output=form.outputs.find(o=>o.id===k);
    ensure(output&&record(p)&&outputAcceptsClassification(env.config,output,p),'分类结果不适用于 '+k);
  }
  const pending=v.pending.map(k=>{
    ensure(!k.startsWith('reference/')&&targets.some(t=>t.key===k),'缺少原件或引用 '+k);
    return '未采集 '+k;
  });
  for(const issue of v.issues){
    // A limited value alone never confers permission to resume.
    const item=form.fields.find(x=>x.control.id===issue.controlId)?.control;
    const key=item?.slot??item?.id??'actor';
    const raw=input.inputs[key];
    ensure(!steps.some(s=>s.id===issue.stepId)&&/必填|至少填写|至少添加/.test(issue.message)&&
      (raw==null||typeof raw==='string'&&!raw.trim()||Array.isArray(raw)&&!raw.length),issue.message);
    pending.push(issue.message);
  }
  return {pending,fields:[...new Set(fields)],targets,active:[...active]};
}
export function evaluate(env:Environment,task:Task,input:Input):EvaluationSummary{
  ensure(isInput(input),'输入不是完整的工作流输入。');safeObject(input);
  ensure(input.inputs.World===undefined||input.inputs.World===task.worldId,'工作流输入和任务世界不符。');
  ensure(task.intent==='create'&&!task.originalRefs,'编辑任务需核对原件和原编辑关系，请回原主持端。');
  return withContext(env,task,(binding,view)=>{
    const engine=createWorkflow(binding,env.config,riaWorkflowRules(env.config));
    const form=engine.describe(task.flowRef,task.intent);
    ensure(form.status==='ok',form.diagnostics[0]?.code||'流程不可用。');
    ensure(form.value.mode==='composed','专用流程须保留在原应用，只接收已登记的分项或可验证的保存点。');
    const evaluated=engine.evaluate(task,input,view);
    ensure(evaluated.status==='ok'||evaluated.status==='limited',evaluated.diagnostics[0]?.code||'输入不能使用。');
    return inspection(env,input,form.value,evaluated.value,view);
  });
}
export function newDraft(env:Environment,candidate:Candidate,origin:Evidence):LocalDraft {
  ensure(isCandidate(candidate),'候选包结构不符。');
  const task={...candidate.task,taskId:newId()};
  const input=structuredClone(candidate.input);
  evaluate(env,task,input);
  return {task,input,origin,initial:structuredClone(input)};
}

export function finishDraft(env:Environment,task:Task,input:Input){
  const check=evaluate(env,task,input);
  ensure(!check.pending.length,check.pending.join(' · '));
  return withContext(env,task,(binding,view)=>{
    const api=createWorkflow(binding,env.config,riaWorkflowRules(env.config));
    const done=api.complete(task,input,view);
    ensure(done.status==='ok',done.diagnostics[0]?.code||'请重新核对有变动的步骤。');
    return done.value.records;
  });
}
