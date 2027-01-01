import {evaluateBatch} from '../core/workflow/runtime';
import {riaWorkflowRules} from '../hosts/ria/workflow';
import {webMessage} from '../i18n/web';
import {WorkflowToggleInput as ToggleInput} from './WorkflowToggleInput';
import {NestedValueInput} from './NestedValueInput';
import {FeatureSearchInput} from './FeatureSearchInput';
import {prefillUser,rememberSessionUser} from '@/store/userPrefill';
import {RequiredFieldsHint} from './RequiredFieldsHint';
import {outputAcceptsClassification,workflowClassificationGroup} from './workflowClassificationGroup';
import {OrdinaryTableInput} from './OrdinaryTableInput';
import {WorkflowFormLayout} from './WorkflowFormLayout';
import {datasetOptions,workflowConditionContext} from './c21Workflow';
import {workflowClassificationCaption} from './workflowCategoryOptions';
import {WorkflowGroupCategoryInput} from './WorkflowGroupCategoryInput';
import {drawingAllowsParts} from './multipartPolicy';


import { coerceWorkflowValues } from './workflowValues';

import { WorkflowCategoryInput } from './WorkflowCategoryInput';
import { WorkflowAnnotationsInput } from './WorkflowAnnotationsInput';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties } from 'react';

import type { ClassificationPath, GeometryKind, ConfigPackageV3, MountedFeatureRecord, WorkflowControl, WorkflowDefinition, WorkflowGroupField, WorkflowStep } from './types';
import { optionLabel, resolveWorkflowSelectOptions } from './runtime';

import { enabledDrawing, drawingKey, captureDrawingSnapshot, serializeDrawingCapture, type WorkflowDrawingCapture, type WorkflowDrawingTarget } from './workflowDrawing';
import {migrateWorkflowDrawings} from './workflowDrawingMigration';
import { resolveWorkflowFields } from './fieldReuse';

import { flattenMultipartCoordinates, multipartGeometryFromSinglePath, type MultipartCoord, type MultipartGeometry } from '../core/geometry/multipartGeometry';
import { workflowConditionMatches } from './workflowExpression';

export {resolveV3WorldPrefix,normalizeV3WorldId,evaluateV3Expression,normalizeV3WorkflowSlots,workflowOutputSystem,evaluateV3WorkflowOutputs,findV3SearchCandidates,validateV3WorkflowInputs,validateV3WorkflowRecords} from './workflowKernel';
export type {V3WorkflowValueMap,V3WorkflowRunResult,V3WorkflowInputIssue,V3SearchCandidate,V3GeometryCapture} from './workflowKernel';
import { normalizeV3WorldId, normalizeV3WorkflowSlots, evaluateV3WorkflowOutputs, validateV3WorkflowInputs, decodePath, type V3WorkflowValueMap, type V3WorkflowRunResult, type V3GeometryCapture, type V3WorkflowInputIssue } from './workflowKernel';




function fieldInput(field: WorkflowGroupField, value: unknown, onChange: (value: unknown) => void, records: MountedFeatureRecord[], world?: string,config?:ConfigPackageV3,sourceId?:string) {
  const common = { className: 'w-full rounded border px-2 py-1 text-sm', value: field.kind === 'json' && value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? ''), placeholder: field.placeholder, onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(event.target.value) };
  if (field.kind === 'textarea' || field.kind === 'json') return <textarea {...common} rows={field.rows ?? (field.kind === 'json' ? 4 : 3)} />;
  if (field.kind === 'toggle') return <ToggleInput value={value} onChange={onChange} />;
  if (field.kind === 'select') return <select {...common}><option value="">{webMessage('web.V3WorkflowRunner.da590a8fe3ce')}</option>{(field.options ?? []).map((item) => <option key={item.value} value={item.value}>{optionLabel(item)}</option>)}</select>;
  if (field.kind === 'featureSearch' || field.kind === 'coarseSearch') return <FeatureSearchInput config={config} profile={field.search} records={records} value={value} onChange={onChange} placeholder={field.placeholder} world={world} sourceId={sourceId} />;
  return <input {...common} type={field.kind === 'number' ? 'number' : 'text'} />;
}

function GroupControlInput({ config, control, value, onChange, records, world, sourceId }: { config:ConfigPackageV3; control: WorkflowControl; value: unknown; onChange: (value: unknown) => void; records: MountedFeatureRecord[]; world?: string;sourceId?:string }) {
  const rowIds=useRef<string[]>([]);
  const group = control.group;
  if (!group) return <div className="rounded border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">{webMessage('web.V3WorkflowRunner.c1642788c330')}</div>;
  const scalar = group.storage === 'scalar';
  const rows = Array.isArray(value) ? value.map((item) => scalar ? { '': item } : item).filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) : [];
  while(rowIds.current.length<rows.length)rowIds.current.push(crypto.randomUUID());
  rowIds.current.length=rows.length;
  const makeRow = () => Object.fromEntries(group.itemFields.map(field=>[field.key,field.defaultValue===undefined?field.kind==='toggle'?undefined:'':structuredClone(field.defaultValue)]));
  const serialize = (next: Array<Record<string, unknown>>) => scalar ? next.map((row) => row['']) : next;
  const updateRow = (index: number, key: string, nextValue: unknown) => onChange(serialize(rows.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: nextValue } : row)));
  return <div className="min-w-0 space-y-3 rounded border border-slate-200 bg-slate-50 p-2">{rows.map((row,index)=><fieldset key={rowIds.current[index]} className="min-w-0 rounded border bg-white p-3"><legend className="px-1 text-xs text-slate-500">{webMessage('web.V3WorkflowRunner.9552fe3bd366')}{index+1}{webMessage('web.V3WorkflowRunner.f9d529eacdf3')}</legend><div className="cm-flex-grid">{group.itemFields.map(field=><label key={field.key} className="grid min-w-0 content-start items-start gap-1 self-start text-xs"><span>{field.label.zh}{field.required?' *':''}</span>{fieldInput(field,row[field.key],nextValue=>updateRow(index,field.key,nextValue),records,world,config,sourceId)}</label>)}</div><button type="button" className="mt-2 text-xs text-rose-700" onClick={()=>{rowIds.current.splice(index,1);onChange(serialize(rows.filter((_,i)=>i!==index)));}}>{webMessage('web.V3WorkflowRunner.63310bf627ab')}</button></fieldset>)}<button type="button" className="rounded border bg-white px-2 py-1 text-xs" onClick={()=>{rowIds.current.push(crypto.randomUUID());onChange(serialize([...rows,makeRow()]));}}>{group.addLabel?.zh??`添加${control.label.zh}`}</button></div>;
}

export function ControlInput({ control, value, onChange, config, records, world, fixedGeometry, output, classificationPaths, allowedClassificationPaths, sourceId }: { control: WorkflowControl; value: unknown; onChange: (value: unknown) => void; config: ConfigPackageV3; records: MountedFeatureRecord[]; world?: string; output?:import('./types').WorkflowOutput;classificationPaths?:ClassificationPath[];allowedClassificationPaths?:ClassificationPath[];fixedGeometry?: GeometryKind;sourceId?:string }) {
  if (control.kind === 'group') return <GroupControlInput config={config} control={control} value={value} onChange={onChange} records={records} world={world} sourceId={sourceId} />;
  if(control.kind==='table')return control.table?<OrdinaryTableInput table={control.table} value={value} onChange={onChange}/>:<p role="alert">{webMessage('web.V3WorkflowRunner.64c6272e9d60')}</p>;
  if(control.kind==='dataset'){const options=datasetOptions(config,world??'',classificationPaths?.[0]);return <select aria-label={webMessage('web.V3WorkflowRunner.7daec7b1e07d')} className="w-full rounded border px-2 py-1 text-sm" value={String(value??'')} onChange={e=>onChange(e.target.value||undefined)}><option value="">{webMessage('web.V3WorkflowRunner.484d55613910')}</option>{value&&!options.some(o=>o.value===value)?<option value={String(value)}>{webMessage('web.V3WorkflowRunner.097626962552')}{String(value)}{webMessage('web.V3WorkflowRunner.068af444b4d6')}</option>:null}{options.map(o=><option key={o.value} value={o.value}>{optionLabel(o)}</option>)}</select>;}
  if(control.structuredField){
    const field=config.nodes.find(n=>n.nodeId===control.structuredField!.nodeId)?.fields.find(f=>f.fieldId===control.structuredField!.fieldId);
    if(!field?.valueSchema)return <p role="alert">{webMessage('web.V3WorkflowRunner.606d9102284b')}</p>;
    return <NestedValueInput config={config} schema={field.valueSchema} value={value} onChange={onChange} records={records} world={world} path={field.key} sourceId={sourceId}/>;
  }
  const common = { className: 'w-full rounded border px-2 py-1 text-sm', value: control.kind === 'json' && value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? ''), placeholder: control.placeholder??(control.fieldFormat==='externalLink'?'https://…':control.fieldFormat==='date'?'YYYY-MM-DD':undefined), onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(event.target.value) };
  if (control.kind === 'textarea' || control.kind === 'json') return <textarea {...common} rows={control.rows ?? (control.kind === 'json' ? 4 : 3)} placeholder={control.kind === 'json' ? '{ }' : control.placeholder} />;
  if (control.kind === 'toggle') return <ToggleInput value={value} onChange={onChange} options={resolveWorkflowSelectOptions(config,control)} />;
  if (control.kind === 'select') return <select {...common}><option value="">{webMessage('web.V3WorkflowRunner.da590a8fe3ce')}</option>{resolveWorkflowSelectOptions(config, control).map((item) => <option key={item.value} value={item.value}>{optionLabel(item)}</option>)}</select>;
  if (control.kind === 'classificationPicker') {
    if(config.contractRevision>=15&&output)return <WorkflowGroupCategoryInput config={config} output={output} allowedPaths={allowedClassificationPaths} value={String(value??'')} onChange={onChange}/>;
    return <WorkflowCategoryInput config={config} scope={control.classificationScope??{class:''}} value={String(value??'')} onChange={onChange} geometry={fixedGeometry}/>;
  }
  if (control.kind === 'featureSearch' || control.kind === 'coarseSearch') return <FeatureSearchInput config={config} profile={control.search} records={records} value={value} onChange={onChange} placeholder={control.placeholder} world={world} sourceId={sourceId} />;
  return <input {...common} type={control.kind === 'number' ? 'number' : control.fieldFormat==='externalLink'?'url':'text'} />;
}

/** Usable generic runner. It runs V3-composed flows and performs the same
 * target-scoped search used by saved workflows; external units remain intact. */
import type {Input as HostInput} from '@/core/workflow/index';

export interface WorkflowContinuation {
  initial:HostInput;
  evaluationTime:string;
  pending:number;
  checkpoint:(input:HostInput)=>Promise<void>;
  finish:(input:HostInput)=>Promise<void>;
}

export function V3WorkflowRunner({ config, continuation, workflow:sourceWorkflow, studioPage, records = [], worldId, initialActor = '', onSubmit, onRequestExternal, onRequestGeometry, onCaptureGeometry, onPreviewGeometry, onStepChange, onPreviewSlotsChange, activeDrawingKey, drawingRevision=0, drawingPaused=false, onInvalidateGeometry }: {
  config: ConfigPackageV3; workflow: WorkflowDefinition; records?: MountedFeatureRecord[]; worldId?: string; initialActor?: string;
  /** Isolated editor check. May only restrict a runner that has no host submission callback. */
  studioPage?:string;
  continuation?:WorkflowContinuation;
  onSubmit?: (result: V3WorkflowRunResult, input?: HostInput) => void | Promise<void>;
  onRequestExternal?: (workflow: WorkflowDefinition) => void;
  onRequestGeometry?: (outputId: string, geometry: string) => void | MultipartCoord[] | Promise<void | MultipartCoord[]>;
  activeDrawingKey?:string;
  drawingRevision?:number;
  drawingPaused?:boolean;
  onInvalidateGeometry?:(id:string)=>void;
  onPreviewGeometry?:(id:string,geometry:MultipartGeometry)=>void;
  onCaptureGeometry?: (outputId: string, geometry: string) => MultipartCoord[] | V3GeometryCapture;
  onStepChange?: (step: WorkflowStep | undefined, targets:Record<string,WorkflowDrawingTarget>) => void;
  onPreviewSlotsChange?: (slots: V3WorkflowValueMap) => void;
}) {
  const [coordinates, setCoordinates] = useState<Record<string, MultipartCoord[] | MultipartGeometry>>({});
  const captures=useRef<Record<string,WorkflowDrawingCapture>>(structuredClone(continuation?.initial.captures??{}));
  const liveCapture=useRef<(()=>void)|undefined>();
  const [liveCounts,setLiveCounts]=useState<Record<string,{coordinates:number;parts:number}>>({});
  const [createdAt] = useState(() => continuation?riaWorkflowRules(config).date(continuation.evaluationTime):new Date());
  const [geometryErrors, setGeometryErrors] = useState<Record<string, string>>({});
  const [geometryInputs, setGeometryInputs] = useState<Record<string, string>>({});
  const activeWorld = normalizeV3WorldId(worldId ?? records.find(record => String(record.World ?? '').trim())?.World ?? 'zth');
  const defaults = () => Object.fromEntries(workflow.steps.flatMap(item => item.controls ?? []).flatMap(control => control.defaultValue === undefined ? [] : [[control.slot ?? control.id, structuredClone(control.defaultValue)]]));
  const [page, setPage] = useState(0);
  const workflow=useMemo(()=>resolveWorkflowFields(config,migrateWorkflowDrawings(sourceWorkflow)),[config,sourceWorkflow]);
  const [slots, setSlots] = useState<V3WorkflowValueMap>(() => ({ ...defaults(), actor: prefillUser('',initialActor), ...structuredClone(continuation?.initial.inputs??{}), World: activeWorld }));
  const [classifications, setClassifications] = useState<Record<string, ClassificationPath | undefined>>(()=>structuredClone(continuation?.initial.classifications??{}));
  const [submitted, setSubmitted] = useState<V3WorkflowRunResult | null>(null);
  const [errorRevision,setErrorRevision]=useState(0);
  const [inputIssues, setInputIssues] = useState<V3WorkflowInputIssue[]>([]);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const titleRef = useRef<HTMLDivElement>(null);
  const stepCallback = useRef(onStepChange); stepCallback.current = onStepChange;
  const typedSlots=useMemo(()=>workflowConditionContext(workflow,normalizeV3WorkflowSlots(workflow,slots),classifications),[workflow,slots,classifications]);
  const datasetContext=useRef<string>('');
  useEffect(()=>{const key=JSON.stringify([activeWorld,classifications,config.lookupTables?.find(t=>t.functionKind==='dataset')]);if(datasetContext.current&&datasetContext.current!==key)setSlots(current=>{const next={...current};for(const c of workflow.steps.flatMap(s=>s.controls??[]).filter(c=>c.kind==='dataset')){const slot=c.slot??c.id;if(next[slot]&&!datasetOptions(config,activeWorld,classifications[c.outputId??'']).some(o=>o.value===next[slot]))delete next[slot];}return next;});datasetContext.current=key;},[workflow,activeWorld,classifications,config]);
  const single=studioPage&&!onSubmit&&!onRequestExternal&&!onRequestGeometry&&!onCaptureGeometry ? studioPage:undefined;
  const [pageOkay,confirmPage]=useState<V3WorkflowValueMap>();
  const availableSteps = workflow.mode === 'composed' ? workflow.steps.filter(step=>step.kind!=='geometry'||enabledDrawing(step,workflow,typedSlots)) : [];
  const steps=single?availableSteps.filter(s=>s.id===single):availableSteps;
  const step = steps[Math.min(page,steps.length-1)];
  useEffect(()=>{const issue=inputIssues.find(i=>i.stepId),index=steps.findIndex(s=>s.id===issue?.stepId);if(index>=0&&index!==page)setPage(index);},[inputIssues]);
  const activeTask=workflow.steps.find(task=>task.kind==='geometry'&&drawingKey(task)===activeDrawingKey);
  const activeHeight=activeTask?.drawing?.heightSlot?typedSlots[activeTask.drawing.heightSlot]:undefined;
  const drawingTargets=useMemo(()=>Object.fromEntries(workflow.steps.filter(task=>task.kind==='geometry').map(task=>{
    const output=workflow.outputs.find(output=>output.id===task.outputId);
    const paths=output?workflowClassificationGroup(config,output).paths:[];
    const path=output?(classifications[output.id]??output.classification??(paths.length===1?paths[0]:undefined)):undefined;
    return [drawingKey(task),{path,allowParts:drawingAllowsParts(config,workflow,task,classifications)}];
  })),[config,workflow,classifications]);
  useEffect(() => {
    try{stepCallback.current?.(step,drawingTargets);}
    catch(error){setInputIssues([{stepId:step?.id,message:error instanceof Error?error.message:webMessage('web.V3WorkflowRunner.ddf19c190eb2')}]);}
  }, [step?.id, page, drawingTargets, drawingRevision]);
  useEffect(() => { titleRef.current?.scrollIntoView({block:"start"}); }, [step?.id, page]);
  useEffect(()=>{liveCapture.current?.();},[drawingRevision,activeDrawingKey,drawingPaused,activeHeight,drawingTargets]);
  useEffect(() => { onPreviewSlotsChange?.(typedSlots); }, [typedSlots, onPreviewSlotsChange]);
  useEffect(() => { setSlots(current => ({ ...defaults(), ...current, World: activeWorld })); }, [workflow, activeWorld]);
  const previewState = useMemo(() => {
    try { return { outputs: workflow.mode === 'composed' ? evaluateV3WorkflowOutputs(workflow, slots, { world: activeWorld, classifications, config, coordinates, now: createdAt }) : [], error: '' }; }
    catch (error) { return { outputs: [], error: error instanceof Error ? error.message : '输出表达式无效。' }; }
  }, [workflow, slots, classifications, activeWorld, config, coordinates, createdAt]);
  useEffect(()=>{if(!errorRevision)return;const frame=requestAnimationFrame(()=>{const root=titleRef.current?.closest('[data-workflow-step]');const invalid=root?.querySelector<HTMLElement>('[data-input-invalid="true"]');if(invalid?.getBoundingClientRect().height){invalid.scrollIntoView({block:'nearest'});invalid.querySelector<HTMLElement>('input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)')?.focus();}});return()=>cancelAnimationFrame(frame);},[errorRevision]);
  if (workflow.mode === 'external') return <section className="rounded border bg-violet-50 p-3"><strong>{webMessage('web.V3WorkflowRunner.00c3c3b94abe')}{workflow.label.zh}</strong><button type="button" disabled={!onRequestExternal} className="ml-2 rounded border px-2 py-1" onClick={() => onRequestExternal?.(workflow)}>{webMessage('web.V3WorkflowRunner.1018447f85ec')}</button></section>;
  if(single&&!step)return <p role="status">当前条件未启用此页，请从头试填以补齐上游输入。</p>;
  if (!step) return <p>{webMessage('web.V3WorkflowRunner.5df3e56054e9')}</p>;
  const currentIssues = inputIssues.filter(issue => !issue.stepId || issue.stepId === step.id);
  const collect=(capture:MultipartCoord[]|V3GeometryCapture):WorkflowDrawingCapture=>Array.isArray(capture)?{coordinates:capture}:capture;
  const rejectGeometry=(id:string,message:string)=>{
    delete captures.current[id];
    setCoordinates(current=>{const next={...current};delete next[id];return next;});
    const task=workflow.steps.find(task=>task.kind==='geometry'&&drawingKey(task)===id);
    setSlots(current=>{
      const next={...current};let changed=false;
      for(const slot of [task?.drawing?.captureSlot,task?.drawing?.pointSlot])if(slot)for(const token of [slot,`${slot}_RAW_POINT`,`${slot}_X`,`${slot}_Y`,`${slot}_Z`,`${slot}_HEIGHT`])if(token in next){delete next[token];changed=true;}
      return changed?next:current;
    });
    setGeometryErrors(current=>({...current,[id]:message}));onInvalidateGeometry?.(id);
  };
  const acceptGeometry=(id:string,type:string,capture:MultipartCoord[]|V3GeometryCapture)=>{
    const task=workflow.steps.find(item=>item.kind==='geometry'&&drawingKey(item)===id)!;
    const value=collect(capture);
    const geometry=value.geometry??multipartGeometryFromSinglePath(type as GeometryKind,value.coordinates);
    setLiveCounts(current=>({...current,[id]:{coordinates:flattenMultipartCoordinates(geometry).filter(point=>Number.isFinite(point.x)&&Number.isFinite(point.z)).length,parts:geometry.parts.length}}));
    const result=serializeDrawingCapture(task,value,slots);
    if(result.geometry.parts.length>1&&!drawingAllowsParts(config,workflow,task,classifications))throw Error(task.geometry?.[0]==='Polygon'?webMessage('web.V3WorkflowRunner.83be143e4c39'):webMessage('web.V3WorkflowRunner.34a0d7c40bfa'));
    captures.current[id]={...value,geometry:result.geometry};onPreviewGeometry?.(id,result.geometry);
    setCoordinates(current=>({...current,[id]:result.geometry}));setGeometryInputs(current=>({...current,[id]:JSON.stringify(value.coordinates)}));setGeometryErrors(current=>({...current,[id]:''}));
    setSlots(current=>({...current,...captureDrawingSnapshot({...workflow,steps:[task]},coerceWorkflowValues(workflow,current),{[id]:value}).slots}));
  };
  liveCapture.current=()=>{
    if(!onCaptureGeometry||!activeDrawingKey||drawingPaused)return;
    const task=workflow.steps.find(item=>item.kind==='geometry'&&drawingKey(item)===activeDrawingKey);
    if(!task||!enabledDrawing(task,workflow,typedSlots))return;
    try {
      const capture=onCaptureGeometry(activeDrawingKey,task.geometry![0]);
      acceptGeometry(activeDrawingKey,task.geometry![0],capture);
    } catch(error) {
      const message=error instanceof Error?error.message:webMessage('web.V3WorkflowRunner.a9b455354a55');
      rejectGeometry(activeDrawingKey,message);
    }
  };

  const snapshot=(tasks:WorkflowStep[])=>{
    const final=captureDrawingSnapshot({...workflow,steps:tasks},coerceWorkflowValues(workflow,slots),captures.current,onCaptureGeometry?(id,type)=>collect(onCaptureGeometry(id,type)):undefined);
    for(const task of tasks.filter(item=>item.kind==='geometry'))if(enabledDrawing(task,workflow,final.slots)){
      const id=drawingKey(task),value=final.captures[id],result=serializeDrawingCapture(task,value,final.slots);
      if(result.geometry.parts.length>1&&!drawingAllowsParts(config,workflow,task,classifications))throw Error(task.geometry?.[0]==='Polygon'?webMessage('web.V3WorkflowRunner.83be143e4c39'):webMessage('web.V3WorkflowRunner.34a0d7c40bfa'));
      captures.current[id]={...value,geometry:result.geometry};final.captures[id]=captures.current[id];onPreviewGeometry?.(id,result.geometry);
    }
    const coords=Object.fromEntries(workflow.steps.filter(task=>task.kind==='geometry'&&enabledDrawing(task,workflow,final.slots)&&final.captures[drawingKey(task)]).map(task=>{
      const id=drawingKey(task),value=final.captures[id];
      return [id,value.geometry??multipartGeometryFromSinglePath(task.geometry![0],value.coordinates)];
    }));
    setCoordinates(coords);setSlots(final.slots);return {...final,coordinates:coords};
  };
  const next=()=>{try{
    const final=step.kind==='geometry'?snapshot([step]):{slots};
    const issues=validateV3WorkflowInputs(workflow,final.slots,[step],config);setInputIssues(issues);setErrorRevision(n=>n+1);if(single)confirmPage(issues.length?undefined:final.slots);else if(!issues.length)setPage(value=>Math.min(steps.length-1,value+1));
  }catch(error){setInputIssues([{stepId:step.id,message:error instanceof Error?error.message:webMessage('web.V3WorkflowRunner.a9b455354a55')}]);}};
  const resumeInput=():HostInput=>{
    const keep=new Set(['actor','World',...workflow.steps.flatMap(item=>(item.controls??[]).map(c=>c.slot??c.id))]);
    const inputs=Object.fromEntries(Object.entries(slots).filter(([k,v])=>keep.has(k)&&v!==undefined));
    const references=Object.fromEntries(workflow.steps.flatMap(item=>(item.controls??[]).flatMap(c=>{
      const k=c.slot??c.id,value=inputs[k];
      return (c.kind==='featureSearch'||c.kind==='coarseSearch')&&typeof value==='string'&&value?[[k,value]]:[];
    })));
    // Strip UI-only undefineds before saving an exchange value. Never rewrite received bytes.
    return JSON.parse(JSON.stringify({inputs,captures:captures.current,classifications,references})) as HostInput;
  };
  const checkpoint=async()=>{
    if(!continuation||savingRef.current||submitted)return;
    try{
      savingRef.current=true;setSaving(true);
      if(step.kind==='geometry'&&activeDrawingKey&&geometryErrors[activeDrawingKey])throw Error('请先完成当前轮廓或返回上一步，不会保存损坏的采集。');
      await continuation.checkpoint(resumeInput());
    }catch(error){setInputIssues([{message:error instanceof Error?error.message:String(error)}]);}
    finally{savingRef.current=false;setSaving(false);}
  };
  const submit=async()=>{
    if(savingRef.current||submitted)return;
    try{
      const final=snapshot(workflow.steps);
      const batch=evaluateBatch(config,workflow,final.slots,{world:activeWorld,classifications,coordinates:final.coordinates,now:createdAt},riaWorkflowRules(config));
      const {outputs:output,issues}=batch;
      // Compatibility for Web's legacy array callback only. File consumers replay the raw input.
      Object.defineProperty(output,'executionSlots',{value:batch.slots,enumerable:false});
      if(!output.length)issues.push({message:webMessage('web.V3WorkflowRunner.45c920d523df')});
      setInputIssues(issues);setErrorRevision(n=>n+1);if(issues.length)return;
      savingRef.current=true;setSaving(true);try{if(continuation)await onSubmit?.(output,resumeInput());else await onSubmit?.(output);setSubmitted(output);}finally{savingRef.current=false;setSaving(false);}
    }catch(error){setInputIssues([{message:error instanceof Error?error.message:webMessage('web.V3WorkflowRunner.3461df8deb4d')}]);savingRef.current=false;setSaving(false);}
  };
  const geometryBlocked=step.kind==='geometry'&&Boolean(onCaptureGeometry)&&(drawingPaused||activeDrawingKey!==drawingKey(step)||!captures.current[drawingKey(step)]?.geometry||Boolean(geometryErrors[drawingKey(step)]));
  const navigation=<div className="mt-3 flex justify-between"><button type="button" disabled={page === 0 || saving || step.kind === 'geometry' && step.drawing?.allowBack === false} className="rounded border px-3 py-1 disabled:opacity-40" onClick={() => {setInputIssues([]);if(step.kind==='geometry'&&step.drawing?.keepDrawingWhenBack===false){const key=drawingKey(step);delete captures.current[key];setCoordinates(current=>({...current,[key]:[]}));setGeometryInputs(current=>({...current,[key]:'[]'}));setGeometryErrors(current=>({...current,[key]:''}));setSlots(current=>{const next={...current};for(const slot of [step.drawing?.captureSlot,step.drawing?.pointSlot])if(slot)for(const token of [slot,`${slot}_RAW_POINT`,`${slot}_X`,`${slot}_Y`,`${slot}_Z`,`${slot}_HEIGHT`])delete next[token];return next;});}setPage(value=>Math.max(0,value-1));} }>{webMessage('web.V3WorkflowRunner.c9b9ae7a6144')}</button>
      {single ? <button type="button" disabled={geometryBlocked} className="rounded border px-3 py-1" onClick={next}>核对本页输入</button> : page === steps.length - 1 ? <button type="button" disabled={saving || Boolean(submitted) || geometryBlocked || !!continuation?.pending} className="rounded bg-emerald-600 px-3 py-1 text-white disabled:opacity-40" onClick={() => void submit()}>{saving ? webMessage('web.V3WorkflowRunner.ff509c9ba052') : onSubmit ? webMessage('web.V3WorkflowRunner.c5a93db119a6') : webMessage('web.V3WorkflowRunner.e7d070cb0ddd')}</button> : <button type="button" disabled={saving||geometryBlocked} className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-40" onClick={next}>{webMessage('web.V3WorkflowRunner.8a8542f69648')}</button>}
    </div>;
  return <section data-workflow-step={step.id} className="cm-workflow-page rounded-lg border bg-white p-3">
    {continuation&&<div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-xs" data-resumed-workflow>
      <span>{continuation.pending?'待回填 '+continuation.pending+' 项，请先保存并返回分派。':'本机续填 · 重新核对步骤'}</span>
      <button type="button" className="rounded border px-2 py-1" disabled={saving} onClick={()=>void checkpoint()}>保存进度并返回导入</button>
    </div>}
    {config.contractRevision>=15?Object.entries(classifications).filter(([id,path])=>path&&!workflow.outputs.some(output=>output.id===id&&outputAcceptsClassification(config,output,path))).map(([id])=><p role="alert" className="mb-2 text-sm text-rose-700" key={id}>{webMessage('web.V3WorkflowRunner.1650bbabf579')}<button type="button" className="ml-2 rounded border px-2 py-1" onClick={()=>{setClassifications(current=>({...current,[id]:undefined}));setSlots(current=>{const next={...current};for(const control of workflow.steps.flatMap(step=>step.controls??[]).filter(control=>['classificationPicker','tagsExtensions'].includes(control.kind)&&control.outputId===id))delete next[control.slot??control.id];return next;});}}>{webMessage('web.V3WorkflowRunner.5993bf56ae76')}</button></p>):null}
    {single&&pageOkay===slots&&<p role="status">本页输入通过，整份工作流尚未核验。</p>}
    <div ref={titleRef} className="mb-3 flex flex-wrap justify-between gap-2"><strong>{step.label.zh}</strong><span className="text-xs">{webMessage('web.V3WorkflowRunner.329c6907bd8d')}{activeWorld}{webMessage('web.V3WorkflowRunner.567404228fdc')}{page + 1} / {steps.length}{webMessage('web.V3WorkflowRunner.85ca81cf6abd')}</span></div>
    {step.kind==='form'||step.kind==='actor'?<RequiredFieldsHint/>:null}{step.kind!=="actor"&&step.kind!=="geometry"?navigation:null}
    {step.kind === 'actor' ? <label data-input-invalid={inputIssues.some(issue=>issue.stepId===step.id)||undefined} className="block text-sm"><span>{webMessage('web.V3WorkflowRunner.e372d165aa7b')}{workflow.actor?.required!==false?' *':''}</span><input aria-label={webMessage('web.V3WorkflowRunner.e372d165aa7b')} className="mt-1 w-full rounded border px-2 py-1" value={String(slots.actor ?? '')} onChange={event => {rememberSessionUser(event.target.value);setSlots(current => ({ ...current, actor: event.target.value }));}} /></label> : null}
    {step.kind === 'tagsExtensions' ? <div className="cm-flex-grid gap-2">{(['tags', 'extensions'] as const).filter(key => step.tagsExtensions?.[key === 'tags' ? 'tagsEnabled' : 'extensionsEnabled'] !== false).map(key => <textarea key={key} className="rounded border p-2 text-sm" rows={3} placeholder={webMessage('web.V3WorkflowRunner.450050b6a200',{value0:String(key)})} value={typeof slots[key] === 'object' ? JSON.stringify(slots[key]) : String(slots[key] ?? '')} onChange={event => setSlots(current => ({ ...current, [key]: event.target.value }))} />)}</div> : null}
    {step.kind === 'geometry' ? <div className="rounded border border-dashed p-3 text-sm">
      <p>{webMessage('web.V3WorkflowRunner.78e0617bd125')}{step.geometry?.[0]}{webMessage('web.V3WorkflowRunner.d6be1a3b8077')}{liveCounts[drawingKey(step)]?.coordinates??0}{webMessage('web.V3WorkflowRunner.138e0976141b')}{liveCounts[drawingKey(step)]?webMessage('web.V3WorkflowRunner.44a45dafe3a9',{value0:String(liveCounts[drawingKey(step)].parts)}):null}</p>
      {!onCaptureGeometry||drawingPaused||step.drawing?.enabledFromThisPage===false?<button type="button" className="mt-2 rounded border px-2 py-1" onClick={() => {
        const outputId = drawingKey(step); const geometry = step.geometry![0];
        if (onRequestGeometry) void Promise.resolve().then(()=>onRequestGeometry(outputId, geometry)).then(coords => { if (Array.isArray(coords)) acceptGeometry(outputId, geometry, coords); }).catch(error => rejectGeometry(outputId,error.message));
        else { const coords = geometry === 'Point' ? [{ x: 0, y: -64, z: 0 }] : geometry === 'LineString' ? [{ x: 0, y: -64, z: 0 }, { x: 20, y: -64, z: 10 }] : [{ x: 0, y: -64, z: 0 }, { x: 20, y: -64, z: 0 }, { x: 20, y: -64, z: 20 }, { x: 0, y: -64, z: 0 }]; acceptGeometry(outputId, geometry, coords); }
      }}>{onRequestGeometry ? webMessage('web.V3WorkflowRunner.5464694922e0') : webMessage('web.V3WorkflowRunner.c84bbf303a17')}</button>:null}
      {!onCaptureGeometry ? <label className="mt-2 grid gap-1 text-xs">{webMessage('web.V3WorkflowRunner.f2f33d616523')}<textarea className="w-full rounded border p-2 font-mono" rows={3} value={geometryInputs[drawingKey(step)] ?? '[]'} onChange={event => {
        const outputId = drawingKey(step); setGeometryInputs(current => ({ ...current, [outputId]: event.target.value }));
        try { const coords = JSON.parse(event.target.value); if (!Array.isArray(coords)) throw new Error(webMessage('web.V3WorkflowRunner.6d2c6a0fb08c')); acceptGeometry(outputId, step.geometry![0], coords); }
        catch (error) { rejectGeometry(outputId,error instanceof Error ? error.message : '几何无效。'); }
      }} /></label>:null}
      {geometryErrors[drawingKey(step)] ? <p role="alert" className="text-rose-700">{geometryErrors[drawingKey(step)]}</p> : null}
    </div> : null}
    {step.controls?.length ? <div className="cm-runtime-grid"><WorkflowFormLayout validationSignal={errorRevision} step={step} errors={inputIssues.flatMap(i=>i.controlId?[i.controlId]:[])} controls={step.controls.filter(control => workflowConditionMatches(control.when, typedSlots)&&(!control.outputId||!['classificationPicker','tagsExtensions','dataset'].includes(control.kind)||workflowConditionMatches(workflow.outputs.find(output=>output.id===control.outputId)?.when,typedSlots)))} render={control => <div key={control.id} data-workflow-control={control.id} data-input-invalid={inputIssues.some(issue=>issue.controlId===control.id)||undefined} className="grid min-w-0 content-start gap-1 self-start text-sm" style={{"--cm-columns":control.columns===1?6:control.columns===2?3:2} as CSSProperties}>
      {control.kind!=='tagsExtensions'?<span>{control.kind==='classificationPicker'?workflowClassificationCaption(config,control,workflow.outputs.find(output=>output.id===control.outputId)):control.label.zh}{control.required&&(!control.requiredWhen?.length||control.requiredWhen.every(condition=>workflowConditionMatches(condition,typedSlots))) ? ' *' : ''}</span>:null}{control.kind==='tagsExtensions'?<WorkflowAnnotationsInput invalid={inputIssues.some(issue=>issue.controlId===control.id)} validationSignal={errorRevision} config={config} workflow={workflow} control={control} value={slots[control.id]} classifications={classifications} onChange={value=>{setSlots(current=>({...current,[control.id]:value}));setInputIssues(current=>current.filter(issue=>issue.controlId!==control.id));}}/>:<ControlInput classificationPaths={classifications[control.outputId??'']?[classifications[control.outputId??'']!]:[]} control={control} output={workflow.outputs.find(output=>output.id===control.outputId)} fixedGeometry={workflow.outputs.find(output => output.id === control.outputId)?.geometry.selected} value={slots[control.slot ?? control.id]} config={config} records={records} world={activeWorld} onChange={value => {
        if (control.kind === 'classificationPicker') { const classification = decodePath(String(value)); if (control.outputId) setClassifications(current => ({ ...current, [control.outputId!]: classification })); }
        setSlots(current => ({ ...current, [control.slot ?? control.id]: value })); setInputIssues(current=>current.filter(issue=>issue.controlId!==control.id));
      }} />
    }</div>}/></div> : null}
    {currentIssues.length ? <ul role="alert" className="mt-3 rounded border border-rose-200 bg-rose-50 p-2 text-xs text-rose-800">{currentIssues.map((issue, index) => <li key={index}>{issue.message}</li>)}</ul> : null}
    {navigation}
    {!onSubmit ? <details className="mt-3 rounded border p-2"><summary>{webMessage('web.V3WorkflowRunner.b9e94e252a5b')}</summary>{previewState.error ? <p role="alert">{previewState.error}</p> : <pre className="max-h-64 overflow-auto text-xs">{JSON.stringify(previewState.outputs, null, 2)}</pre>}</details> : null}
    {submitted && !onSubmit ? <pre className="mt-3 max-h-48 overflow-auto rounded bg-slate-950 p-2 text-xs text-emerald-100">{JSON.stringify(submitted, null, 2)}</pre> : null}
  </section>;
}

export default V3WorkflowRunner;
