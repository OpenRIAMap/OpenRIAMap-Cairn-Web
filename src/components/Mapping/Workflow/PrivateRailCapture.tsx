import {coreMessage} from '../../../i18n/web';
import {useEffect,useRef,useState} from 'react';
import type {ClassificationPath,ConfigPackageV3,ExternalRole,MountedFeatureRecord,WorkflowDefinition} from '@/configStudio/types';
import {externalRolePaths} from '@/configStudio/externalBindings';
import {EXTERNAL_ROLES} from '@/configStudio/externalCapabilities';
import {compileWorkflowEditPlan,buildWorkflowEditRecord,hydrateWorkflowEdit,type WorkflowEditDraft} from '@/configStudio/workflowEditing';
import {fullEditorWorkflow,initializeFullEditor,prepareFullEditorCreate} from '@/configStudio/fullEditor';
import {rawFieldValue} from '@/configStudio/featureRelations';
import {resolveEffectiveFields} from '@/configStudio/runtime';
import {fieldValueErrors,emptyFieldValue} from '@/configStudio/fieldValueValidation';
import {recordFieldRequired} from '@/configStudio/optionalFieldValues';
import {ControlInput} from '@/configStudio/V3WorkflowRunner';
import {WorkflowFormLayout} from '@/configStudio/WorkflowFormLayout';
import {WorkflowAnnotationsInput} from '@/configStudio/WorkflowAnnotationsInput';
import {validateMultipartGeometry} from '#cairn/data';
import type {MultipartGeometry} from '#cairn/foundation';
import type {WorkflowBridge,WorkflowDrawingDraft} from './WorkflowHost';

export type PrivateRailPageDraft={section?:string;path?:ClassificationPath;draft?:WorkflowEditDraft;geometry?:MultipartGeometry;drawing?:WorkflowDrawingDraft};
export type PrivateRailFeature={key:string;role:ExternalRole;path:ClassificationPath;record:MountedFeatureRecord;geometry:MultipartGeometry;drawing?:WorkflowDrawingDraft};
/** Only the active page owns a drawing. Completed features stay private in the
 * caller until its final atomic batch commit. No preview or public layer leak. */
export function PrivateRailCapture({config,workflow,bridge,role,itemKey,initial,initialValues={},paused,onPause,fixedGeometry,fixedValues={},records,onComplete,onBack}:{config:ConfigPackageV3;workflow:WorkflowDefinition;bridge:WorkflowBridge;role:ExternalRole;itemKey:string;initial?:PrivateRailFeature;initialValues?:Record<string,unknown>;paused?:PrivateRailPageDraft;onPause?:(value:PrivateRailPageDraft)=>void;fixedGeometry?:MultipartGeometry;fixedValues?:Record<string,unknown>;records:MountedFeatureRecord[];onComplete:(value:PrivateRailFeature)=>void;onBack:()=>void}){
  const paths=externalRolePaths(config,workflow,role),[path,setPath]=useState<ClassificationPath|undefined>(paused?.path??initial?.path??(paths.length===1?paths[0]:undefined));
  const kind=EXTERNAL_ROLES[role].geometry,[stage,setStage]=useState<'info'|'geometry'>('info'),[error,setError]=useState('');
  const plan=path?compileWorkflowEditPlan(fullEditorWorkflow(config,path,kind),config):undefined;
  const [draft,setDraft]=useState<WorkflowEditDraft|undefined>(()=>{
    if(!path)return undefined;const p=compileWorkflowEditPlan(fullEditorWorkflow(config,path,kind),config);
    if(paused?.draft)return structuredClone(paused.draft);
    if(initial)return hydrateWorkflowEdit(p,initial.record);
    const d=initializeFullEditor(config,p,path);d.slots.EDIT_ID=initialValues.ID??'';
    for(const b of p.bindings){const value=rawFieldValue(initialValues,b.target);if(value!==undefined)d.slots[b.slot]=structuredClone(value);}
    return d;
  });
  const [section,setSection]=useState(paused?.section??'');
  const suggestId=()=>{if(!plan||!draft)return;const record=buildWorkflowEditRecord(plan,{}, {...draft,initialSlots:{}}),world=config.application?.worlds.find(item=>item.id===bridge.getCurrentWorldId());if(!world||!String(record.bureau??'').trim()||!String(record.line??'').trim()){setError(coreMessage('core.PrivateRailCapture.824eef986e01'));return;}const id=[world.prefix+'R'+String(record.bureau).trim()+String(record.line).trim(),section.trim()].filter(Boolean).join('_');setDraft({...draft,slots:{...draft.slots,EDIT_ID:id}});setError('');};
  const saved=useRef<{geometry?:MultipartGeometry;drawing?:WorkflowDrawingDraft}>({geometry:paused?.geometry??initial?.geometry,drawing:paused?.drawing??initial?.drawing}),active=useRef(false),bridgeRef=useRef(bridge);bridgeRef.current=bridge;
  useEffect(()=>{
    if(stage!=='geometry'||!path)return;const b=bridgeRef.current;active.current=true;b.setDrawingTarget?.(path,false);b.setDrawMode(kind==='Point'?'point':kind==='LineString'?'polyline':'polygon');
    if(saved.current.drawing)b.restoreDrawingDraft?.(saved.current.drawing);else if(saved.current.geometry)b.setDrawingGeometry?.(saved.current.geometry);
    return()=>{if(active.current){const drawing=b.getDrawingDraft?.();if(drawing)saved.current={geometry:drawing.geometry,drawing};active.current=false;b.suspendDrawMode();}};
  },[stage,path,kind]);
  const archive=()=>{const b=bridgeRef.current,drawing=b.getDrawingDraft?.();if(drawing)saved.current={geometry:drawing.geometry,drawing};else saved.current.geometry=b.getDrawingGeometry?.()??saved.current.geometry;};
  const next=()=>{if(!plan||!draft)return;try{
    const raw={...buildWorkflowEditRecord(plan,{}, {...draft,initialSlots:{}}),World:bridge.getCurrentWorldId(),...fixedValues},issues=resolveEffectiveFields(config,draft.classification).flatMap(field=>{const value=rawFieldValue(raw,field.key);return [...(recordFieldRequired(field,raw)&&emptyFieldValue(value)?[field.labels.zh+' 必填']:[]),...fieldValueErrors(field,value)];});
    if(!String(draft.slots.EDIT_ID??'').trim())issues.unshift('ID 必填');if(!bridge.getEditorId().trim())issues.unshift('填写人必填');if(issues.length)throw Error(issues.join('\n'));
    setError('');if(fixedGeometry){saved.current.geometry=fixedGeometry;complete();}else setStage('geometry');
  }catch(e){setError((e as Error).message);}};
  const complete=()=>{if(!plan||!draft||!path)return;try{
    if(bridge.prepareDrawingTransition?.()===false)throw Error(coreMessage('core.PrivateRailCapture.bd519de30ff7'));if(!fixedGeometry)archive();const geometry=fixedGeometry??saved.current.geometry,invalid=validateMultipartGeometry(geometry??null);if(!geometry||invalid)throw Error(invalid??'请先绘制完整几何。');if(geometry.type!==kind)throw Error(coreMessage('core.PrivateRailCapture.9554a8e53844'));
    const slots={...draft.slots};for(const binding of plan.bindings)if(Object.prototype.hasOwnProperty.call(fixedValues,binding.target))slots[binding.slot]=fixedValues[binding.target];
    const record=prepareFullEditorCreate(config,plan.workflow,{...draft,slots},geometry,bridge.getCurrentWorldId(),bridge.getEditorId(),records);
    active.current=false;bridge.suspendDrawMode();bridge.clearTempPoints();onComplete({key:itemKey,role,path,record:record as MountedFeatureRecord,geometry,drawing:saved.current.drawing});
  }catch(e){setError((e as Error).message);}};
  return <section aria-label={coreMessage('core.PrivateRailCapture.c6398ca6454e')+EXTERNAL_ROLES[role].label} className="space-y-3 rounded border bg-white p-3"><h3 className="font-semibold">{EXTERNAL_ROLES[role].label} · {stage==='info'?coreMessage('core.PrivateRailCapture.e7028601e7da'):coreMessage('core.PrivateRailCapture.88262ff08d14')}</h3>{error?<p role="alert" className="whitespace-pre-wrap text-red-700">{error}</p>:null}
    {!path?<label>{coreMessage('core.PrivateRailCapture.9f80a570c78b')}<select aria-label={coreMessage('core.PrivateRailCapture.550bbf8a5612')} value="" onChange={e=>{const p=paths.find(v=>JSON.stringify(v)===e.target.value);if(p){setPath(p);const value=compileWorkflowEditPlan(fullEditorWorkflow(config,p,kind),config);setDraft(initializeFullEditor(config,value,p));}}}><option value="">{coreMessage('core.PrivateRailCapture.da590a8fe3ce')}</option>{paths.map(p=><option key={JSON.stringify(p)} value={JSON.stringify(p)}>{[p.class,p.kind,p.skind,p.skind2].filter(Boolean).join('/')}</option>)}</select></label>:null}
    {stage==='info'&&draft&&plan?<><label className="block">{coreMessage('core.PrivateRailCapture.3843971dcfde')}<input className="w-full rounded border p-1" aria-label={coreMessage('core.PrivateRailCapture.9a5188d20165')} value={String(draft.slots.EDIT_ID??'')} onChange={e=>setDraft({...draft,slots:{...draft.slots,EDIT_ID:e.target.value}})}/></label><WorkflowFormLayout step={plan.workflow.steps.find(s=>s.kind==='form')!} controls={plan.controls.filter(c=>c.kind!=='classificationPicker'&&!plan.bindings.some(b=>b.slot===c.slot&&Object.prototype.hasOwnProperty.call(fixedValues,b.target)))} render={control=>control.kind==='tagsExtensions'?<WorkflowAnnotationsInput key={control.id} config={config} workflow={plan.workflow} control={control} classifications={{[plan.workflow.outputs[0].id]:draft.classification}} value={draft.slots[control.id]} onChange={value=>setDraft({...draft,slots:{...draft.slots,[control.id]:value}})}/>:<label key={control.id} className="block text-sm">{control.label.zh}{control.required?' *':''}<ControlInput sourceId={String(draft.slots.EDIT_ID??'')} classificationPaths={[draft.classification]} control={control} value={draft.slots[control.slot??control.id]} config={config} records={records} world={bridge.getCurrentWorldId()} onChange={value=>setDraft({...draft,slots:{...draft.slots,[control.slot??control.id]:value}})}/></label>}/><label>{coreMessage('core.PrivateRailCapture.e372d165aa7b')}<input className="w-full rounded border p-1" value={bridge.getEditorId()} onChange={e=>{bridge.setEditorId(e.target.value);setError('');}}/></label></>:null}
    {stage==='info'&&['railLine','displayLine'].includes(role)?<div className="space-y-2"><label>{coreMessage('core.PrivateRailCapture.a11a32df5a5c')}<input aria-label={coreMessage('core.PrivateRailCapture.355cb8aec8a8')} value={section} onChange={e=>setSection(e.target.value)}/></label><button type="button" onClick={suggestId}>{coreMessage('core.PrivateRailCapture.74e23211097d')}</button><p className="text-xs">{coreMessage('core.PrivateRailCapture.85e36c4d06f3')}</p></div>:null}
    {stage==='geometry'?<p>{coreMessage('core.PrivateRailCapture.c8f2ba1a20e9')}</p>:null}
    <div className="flex gap-2"><button type="button" onClick={()=>{if(stage==='geometry'){archive();setStage('info');}else {onPause?.({path,draft:structuredClone(draft),section,...saved.current});onBack();}}}>{coreMessage('core.PrivateRailCapture.572cf45ba436')}</button>{stage==='info'?<button type="button" disabled={!draft} onClick={next}>{coreMessage('core.PrivateRailCapture.43407c599026')}</button>:<button type="button" onClick={complete}>{coreMessage('core.PrivateRailCapture.f786d82e3908')}</button>}</div>
  </section>;
}
