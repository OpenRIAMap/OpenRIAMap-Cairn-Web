import type {WorkflowDefinition,ClassificationPath} from '../../../src/core/foundation/types';
import type {MultipartGeometry} from '../../../src/core/foundation/geometry';
import {readMultipartGeometry,validateMultipartGeometry,geometryTypeFromFeatureType} from '../../../src/core/geometry/multipartGeometry';
import {copy,equal,owns} from '../configuration/material';
import {workflowControlsInOrder} from '../../../src/core/workflow/workflowLayout';
import {parseWorkflowExpression,workflowExpressionTokens} from '../../../src/core/workflow/workflowExpression';
import {activeWorkflowSlots} from '../../../src/core/workflow/conditions';
import {text,type Task,type RecordData} from '../../../src/core/workflow/operation';
import {attachment,safeRef,type Attachment} from './exchange';
import type {OutputRow} from '../../../src/core/workflow/assembly';

export type Relation={outputId:string;target:string;sourceOutputId:string};
export type GroupEvidence={
  assets:Attachment[];deletes:{originalRef:string;sha256:string}[];relations:Relation[];
};
export type OrderedOutput={outputId:string;classification:ClassificationPath;geometry:MultipartGeometry;record:RecordData};
export interface FeatureGroup extends GroupEvidence {
  taskId:string;groupId:string;intent:Task['intent'];flowRef:string;contextRef:string;worldId:string;
  orderedOutputs:OrderedOutput[];baselineRefs:string[];records:RecordData[];
}

// Use definition IDs even when an earlier conditional output is absent.
export function formDetails(flow:WorkflowDefinition){
  const fields=flow.steps.flatMap(step=>workflowControlsInOrder(step).map(control=>({stepId:step.id,control})));
  const roles=flow.steps.filter(s=>s.kind==='geometry').map(s=>({stepId:s.id,role:s.geometryRole??'primary',
    outputId:s.outputId??null,geometry:s.geometry??[],drawing:s.drawing??null}));
  const conditions=[
    ...flow.steps.filter(s=>s.when).map(s=>({stepId:s.id,when:s.when})),
    ...fields.filter(f=>f.control.when).map(f=>({stepId:f.stepId,fieldId:f.control.id,when:f.control.when})),
    ...flow.outputs.filter(o=>o.when).map(o=>({outputId:o.id,when:o.when})),
  ];
  const dependencies:Relation[]=[];
  for(const output of flow.outputs)for(const a of output.assignments){
    const tokens=[...workflowExpressionTokens(parseWorkflowExpression(a.expression)),...(a.when?[a.when.token]:[])];
    for(const token of new Set(tokens)){
      const id=/^(?:ID|Class|Kind|Skind|Skind2)_(\d+)$/.exec(token);
      const source=id?flow.outputs[Number(id[1])-1]:flow.outputs.find(o=>token===o.id+'.ID');
      if(source&&source.id!==output.id)dependencies.push({outputId:output.id,target:a.target,sourceOutputId:source.id});
    }
  }
  return {fields,roles,conditions,dependencies};
}

export function valuesFor(flow:WorkflowDefinition,inputs:RecordData,values:RecordData,paths:Record<string,ClassificationPath|undefined>){
  const effective=Object.fromEntries(Object.entries(activeWorkflowSlots(flow,values,paths)).filter(([,v])=>v!==undefined));
  const sources=Object.fromEntries([...new Set([...Object.keys(inputs),...Object.keys(effective)])].map(key=>
    [key,owns(inputs,key)?'input':'derived']));
  return {inputs,effective,sources};
}

export function deliverGroup(task:Task,records:RecordData[],rows:OutputRow[]|undefined,
  externalIds:string[]|undefined,dependencies:Relation[],evidence?:GroupEvidence):FeatureGroup{
  if(!records.length||records.length!==(rows??externalIds)?.length)throw Error('OUTPUT_BINDING_MISSING');
  const ids=new Set<string>();
  const orderedOutputs=records.map((record,index)=>{
    const row=rows?.[index],outputId=row?.outputId??externalIds?.[index];
    if(!text(outputId)||ids.has(outputId)||row&&row.record.ID!==record.ID)throw Error('OUTPUT_BINDING_MISSING');
    ids.add(outputId);
    const classification=row?.classification??{class:String(record.Class??''),
      ...(text(record.Kind)?{kind:record.Kind}:{}),...(text(record.SKind)?{skind:record.SKind}:{}),
      ...(text(record.SKind2)?{skind2:record.SKind2}:{})};
    const type=geometryTypeFromFeatureType(record.Type);
    if(!text(classification.class)||classification.class!==record.Class||!type||row&&type!==row.geometry)
      throw Error('OUTPUT_BINDING_MISMATCH');
    const geometry=readMultipartGeometry(record,type).geometry;
    if(!geometry||validateMultipartGeometry(geometry))throw Error('GEOMETRY_INVALID');
    return {outputId,classification,geometry,record};
  });
  const {assets=[],deletes=[],relations=[]}=evidence??{};
  const baselineRefs=task.originalRefs??[];
  if(!assets.every(attachment)||new Set(assets.map(a=>a.ref)).size!==assets.length||
    !baselineRefs.every(safeRef)||task.intent==='edit'&&!baselineRefs.length||
    deletes.some(d=>!baselineRefs.includes(d.originalRef)||!/^[0-9a-f]{64}$/.test(d.sha256))||
    relations.some(r=>!ids.has(r.outputId)||!ids.has(r.sourceOutputId)||!text(r.target)))throw Error('OUTPUT_EVIDENCE_INVALID');
  const edges=dependencies.filter(r=>ids.has(r.outputId)&&ids.has(r.sourceOutputId))
    .filter(r=>!relations.some(existing=>equal(existing,r)));
  return copy({taskId:task.taskId,groupId:task.taskId,intent:task.intent,contextRef:task.contextRef,
    worldId:task.worldId,flowRef:task.flowRef,orderedOutputs,relations:[...relations,...edges],baselineRefs,assets,deletes,records});
}
