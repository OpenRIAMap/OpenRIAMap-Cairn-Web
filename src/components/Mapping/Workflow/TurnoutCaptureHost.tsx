import {useEffect,useState} from 'react';
import type {ConfigPackageV3,MountedFeatureRecord,WorkflowDefinition} from '@/configStudio/types';
import {compileWorkflowEditPlan} from '@/configStudio/workflowEditing';
import {initializeFullEditor,prepareFullEditorCreate} from '@/configStudio/fullEditor';
import {NativeRecordForm} from './NativeRecordForm';
import type {WorkflowBridge,WorkflowDrawingDraft} from './WorkflowHost';
import type {V3WorkflowRunResult} from '@/configStudio/workflowKernel';
export function TurnoutCaptureHost({config,workflow,bridge,records,onSubmit,onExit}:{config:ConfigPackageV3;workflow:WorkflowDefinition;bridge:WorkflowBridge;records:MountedFeatureRecord[];onSubmit:(result:V3WorkflowRunResult)=>void;onExit:()=>void}){
  const [plan]=useState(()=>compileWorkflowEditPlan(workflow,config)),[draft,setDraft]=useState(()=>initializeFullEditor(config,plan,plan.classifications[0])),[editor,setEditor]=useState(bridge.getEditorId()),[error,setError]=useState(''),[saved,setSaved]=useState<WorkflowDrawingDraft|null>(null);
  useEffect(()=>()=>{bridge.suspendDrawMode();},[]);
  const enable=(active:boolean)=>{if(active){bridge.setDrawingTarget?.(draft.classification,false);bridge.setDrawMode('point');if(saved)bridge.restoreDrawingDraft?.(saved);}else{const drawing=bridge.getDrawingDraft?.();if(drawing)setSaved(drawing);bridge.suspendDrawMode();}};
  const save=()=>{try{const geometry=saved?.geometry;if(!geometry)throw Error('请先确认道岔点。');const record=prepareFullEditorCreate(config,plan.workflow,draft,geometry,bridge.getCurrentWorldId(),editor,records);onSubmit([{outputId:workflow.outputs[0].id,classification:draft.classification,geometry:'Point',record}] as V3WorkflowRunResult);onExit();}catch(e){setError((e as Error).message);}};
  return <div>{error?<p role="alert" className="whitespace-pre-wrap text-red-700">{error}</p>:null}<NativeRecordForm config={config} plan={plan} draft={draft} onChange={setDraft} records={records} world={bridge.getCurrentWorldId()} editor={editor} onEditorChange={value=>{setEditor(value);bridge.setEditorId(value);}} onCancel={onExit} onSave={save} mode="create" hideClassification turnoutDrawing={{enable,clear:()=>{setSaved(null);bridge.clearTempPoints();},read:()=>bridge.getDrawingGeometry?.()??saved?.geometry??null}}/></div>;
}
