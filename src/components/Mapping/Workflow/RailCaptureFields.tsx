import {coreMessage} from '../../../i18n/web';
import {railCaptureIdIssues} from '@/configStudio/railCaptureIdValidation';
import {useMemo} from 'react';
import type {ClassificationPath,ConfigPackageV3,MountedFeatureRecord,WorkflowDefinition,WorkflowControl} from '@/configStudio/types';
import {ControlInput} from '@/configStudio/V3WorkflowRunner';
import {WorkflowFormLayout} from '@/configStudio/WorkflowFormLayout';
import {WorkflowAnnotationsInput} from '@/configStudio/WorkflowAnnotationsInput';
import {workflowControlActive} from '@/configStudio/c21Workflow';
import {schemaReferenceDeclarations,rawFieldValue,snapshotForRecords} from '@/configStudio/featureRelations';
import {resolveEffectiveFields} from '@/configStudio/runtime';
import {recordCategory} from '@/configStudio/multipartPolicy';

/** Read-only projections of selected creation references; stored values stay IDs. */
function SelectedReferences({config,control,value,records,world}:{config:ConfigPackageV3;control:WorkflowControl;value:unknown;records:MountedFeatureRecord[];world:string}){
  const relations=useMemo(()=>snapshotForRecords(config,records,world),[config,records,world]);
  const field=control.structuredField&&config.nodes.find(n=>n.nodeId===control.structuredField!.nodeId)?.fields.find(f=>f.fieldId===control.structuredField!.fieldId);
  const rows=field?.valueSchema?schemaReferenceDeclarations(field.valueSchema,'value').flatMap(({path,target})=>{
    const selected=[rawFieldValue({value},path)].flat(Infinity).filter((id):id is string=>typeof id==='string'&&!!id.trim());
    return selected.map(id=>{
      const targets=relations.targets({World:world} as MountedFeatureRecord,id,target);
      if(targets.length!==1)return id+'：'+(targets.length?'引用不唯一':'未找到引用目标');
      const record=targets[0],fields=resolveEffectiveFields(config,recordCategory(record));
      const values=target.fields.flatMap(key=>{
        const v=rawFieldValue(record,key);if(v===undefined||v===null||typeof v==='object')return [];
        const definition=fields.find(f=>f.key===key),option=definition?.options?.find(o=>String(o.value)===String(v));
        return [(definition?.labels.zh||key)+'：'+(option?.label.zh||String(v))];
      });
      return values.length?id+' · '+values.join(' · '):'';
    }).filter(Boolean);
  }):[];
  return rows.length?<div className="space-y-1 text-xs text-gray-600" aria-label={coreMessage('core.RailCaptureFields.9aad3df6b3c7')}>{rows.map((row,index)=><p key={index} className="break-words">{row}</p>)}</div>:null;
}

/** Creation-only view. The ordinary editing renderer and its layout are not changed. */
export function RailCaptureFields({config,workflow,path,slots,onChange,records,world,omit=[]}:{config:ConfigPackageV3;workflow:WorkflowDefinition;path:ClassificationPath;slots:Record<string,unknown>;onChange:(slots:Record<string,unknown>)=>void;records:MountedFeatureRecord[];world:string;omit?:string[]}){
  const output=workflow.outputs[0],classes={[output.id]:path};
  const errors=new Map(railCaptureIdIssues(workflow,slots).map(issue=>[issue.controlId,issue.message]));
  return <div className="config-editor space-y-3">{workflow.steps.filter(step=>step.kind==='form').map(step=><div key={step.id} className="cm-flex-grid gap-3"><WorkflowFormLayout step={step} controls={(step.controls??[]).filter(c=>c.kind!=='classificationPicker'&&!omit.includes(c.slot??c.id)&&workflowControlActive(workflow,c,slots,classes))} render={control=>control.kind==='tagsExtensions'?<WorkflowAnnotationsInput key={control.id} config={config} workflow={workflow} control={control} classifications={classes} value={slots[control.id]} onChange={value=>onChange({...slots,[control.id]:value})}/>:<div key={control.id} data-workflow-control={control.id} className="block min-w-0 space-y-1 text-sm"><span>{control.label.zh}{control.required?' *':''}</span><ControlInput config={config} control={control} value={slots[control.slot??control.id]} records={records} world={world} output={output} classificationPaths={[path]} fixedGeometry={output.geometry.selected} onChange={value=>onChange({...slots,[control.slot??control.id]:value})}/>{errors.has(control.id)?<p role="alert" className="text-xs text-red-600">{errors.get(control.id)}</p>:null}{control.structuredField?<SelectedReferences config={config} control={control} value={slots[control.slot??control.id]} records={records} world={world}/>:null}</div>}/></div>)}</div>;
}
