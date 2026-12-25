import {webMessage} from '../i18n/web';
import {ClassificationScopeEditor} from './ClassificationScopeEditor';
import {CategoryPathPicker} from './CategoryPathPicker';
import {workflowClassificationGroup} from './workflowClassificationGroup';
import type {ClassificationPath,ConfigPackageV3,WorkflowDefinition} from './types';

/** A missing legacy scope can be initialized from the actual candidate set;
 * an explicit scope is always retained until the author changes it. */
export function proposedWorkflowEditorScope(config:ConfigPackageV3,workflow:WorkflowDefinition):ClassificationPath {
  if(workflow.editor?.scope)return workflow.editor.scope;
  const paths=workflow.outputs.flatMap(output=>workflowClassificationGroup(config,output).paths);
  if(!paths.length)return workflow.target??{class:''};
  const scope:ClassificationPath={class:''};
  for(const key of ['class','kind','skind','skind2'] as const){
    const value=paths[0][key];
    if(!value||!paths.every(path=>path[key]===value))break;
    scope[key]=value;
  }
  return scope;
}

export function WorkflowEditorScope({config,workflow,onChange}:{config:ConfigPackageV3;workflow:WorkflowDefinition;onChange:(workflow:WorkflowDefinition)=>void}) {
  if(workflow.mode!=='composed')return null;
  return <section className="cm-subsection space-y-2" aria-label={webMessage('web.WorkflowEditorScope.591ea75e1197')}>
    <h4 className="text-sm font-medium">{webMessage('web.WorkflowEditorScope.669d76949055')}</h4>
    <p className="text-xs text-slate-500">{webMessage('web.WorkflowEditorScope.803c2260327c')}</p>
    {config.contractRevision>=18?<ClassificationScopeEditor config={config} label={webMessage('web.WorkflowEditorScope.669d76949055')} value={workflow.editor?.range??[]} onChange={range=>onChange({...workflow,editor:{...workflow.editor,enabled:workflow.editor?.enabled??false,range:Array.isArray(range)?{rows:range.map((path,index)=>({id:String(index),condition:'include',path}))}:range,scope:undefined}})}/>:<CategoryPathPicker config={config} scopeMode label={webMessage('web.WorkflowEditorScope.669d76949055')} value={proposedWorkflowEditorScope(config,workflow)} onChange={scope=>onChange({...workflow,editor:{...workflow.editor,enabled:workflow.editor?.enabled??false,scope}})}/>}
  </section>;
}
