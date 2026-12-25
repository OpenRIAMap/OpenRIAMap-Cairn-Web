import {webMessage} from '../i18n/web';
import {assertWorkflowFieldBinding} from './workflowBinding';
import {HelpControl,HelpLabel} from './SettingHelp';
import { useState } from 'react';
import { FieldPrefill } from './FieldPrefillDialog';
import { prefillGroupField, prefillWorkflowControl } from './fieldPrefillModel';
import { canonicalDictionaryOwner } from './dictionaryContract';
import type { ConfigPackageV3, WorkflowControl, WorkflowDefinition, WorkflowGroupField } from './types';

export function WorkflowPrefill({config,workflow,value,onChange,onImport,groupField=false}:{config:ConfigPackageV3;workflow:WorkflowDefinition;value:WorkflowControl|WorkflowGroupField;onChange:(value:WorkflowControl|WorkflowGroupField)=>void;onImport?:(value:WorkflowControl,key:string,outputId?:string)=>void;groupField?:boolean}) {
  const [bind,setBind]=useState(false),[outputId,setOutputId]=useState(workflow.outputs[0]?.id??'');
  return <div className="cm-action-bar cm-reference-status text-xs"><FieldPrefill config={config} initialPath={workflow.outputs[0]?.classification} single={groupField} onApply={(field,audit)=>{
    if(groupField){const next=prefillGroupField(value as WorkflowGroupField,field,audit);onChange(config.contractRevision>=11?canonicalDictionaryOwner(next):next);return;}
    const generated=prefillWorkflowControl(value as WorkflowControl,field,audit),control=config.contractRevision>=11?canonicalDictionaryOwner(generated):generated;
    const output=workflow.outputs.find(output=>output.id===outputId),existing=output?.assignments.find(item=>item.target===field.key);
    if(bind)assertWorkflowFieldBinding(config,workflow,control,field.key,outputId);
    if(bind&&existing&&existing.expression!==control.slot)throw Error(webMessage('web.WorkflowPrefill.1673ea1df916'));
    if(onImport)onImport(control,field.key,bind&&!existing?outputId:undefined);else onChange(control);
  }}/>{onImport&&!groupField?<><HelpLabel context="WorkflowPrefill"><input type="checkbox" checked={bind} onChange={event=>setBind(event.target.checked)}/>{webMessage('web.WorkflowPrefill.f53db24bc42a')}</HelpLabel>{bind?<HelpControl context="WorkflowPrefill"><select aria-label={webMessage('web.WorkflowPrefill.f926b9989d6b')} value={outputId} onChange={event=>setOutputId(event.target.value)}>{workflow.outputs.map((output,index)=><option key={output.id} value={output.id}>{webMessage('web.WorkflowPrefill.ac045250fa32')}{index+1}</option>)}</select></HelpControl>:null}</>:null}{config.contractRevision<11&&value.kind==='select'&&!value.optionsTableId?<span>{webMessage('web.WorkflowPrefill.78c405341ac6')}{value.options?.length??0}{webMessage('web.WorkflowPrefill.aade25ebe338')}<button type="button" className="ml-2 rounded border px-2 py-1" onClick={()=>onChange({...value,options:undefined,prefillAudit:undefined})}>{webMessage('web.WorkflowPrefill.bce2377283c2')}</button></span>:null}</div>;
}
