import {webMessage} from '../../../i18n/web';
import {NativeWorkflowEditPanel} from '../Workflow/NativeWorkflowEditPanel';
import {compileWorkflowEditPlan,type WorkflowEditDraft,type WorkflowEditPlan} from '@/configStudio/workflowEditing';
import {initializeFullEditor,fullEditorWorkflow,prepareFullEditorCreate} from '@/configStudio/fullEditor';
import {externalRolePaths} from '@/configStudio/externalBindings';
import {EXTERNAL_ROLES} from '@/configStudio/externalCapabilities';
import type {ConfigPackageV3,ExternalRole} from '@/configStudio/types';
import type {MultipartGeometry} from '@/core/geometry/multipartGeometry';
export type DraftBundle={config:ConfigPackageV3;plan:WorkflowEditPlan;draft:WorkflowEditDraft;role:ExternalRole};
export function createMergeDraft(config:ConfigPackageV3,role:ExternalRole):DraftBundle{
 const candidates=config.workflows.filter(workflow=>workflow.mode==='external'&&workflow.external?.purpose!=='edit').flatMap(workflow=>{try{return externalRolePaths(config,workflow,role).map(path=>({workflow,path}));}catch{return [];}});
 if(candidates.length!==1)throw Error(EXTERNAL_ROLES[role].label+webMessage('web.NativeMergeForm.191d22f784de'));
 const snapshot=structuredClone(config),path=candidates[0].path,workflow=fullEditorWorkflow(snapshot,path,EXTERNAL_ROLES[role].geometry);
 if(workflow.mode!=='composed')throw Error(webMessage('web.NativeMergeForm.7ee8d49caf41'));
 const plan=compileWorkflowEditPlan(workflow,snapshot);
 return {config:snapshot,plan,draft:initializeFullEditor(snapshot,plan,path),role};
}
export function prepareMergeDraft(bundle:DraftBundle,geometry:MultipartGeometry,world:string,actor:string,others:Record<string,unknown>[]){
 if(bundle.role==='stationBuilding'&&geometry.parts.length>1)throw Error(webMessage('web.NativeMergeForm.225d57f02fcd'));
 return prepareFullEditorCreate(bundle.config,bundle.plan.workflow,bundle.draft,geometry,world,actor,others);
}
export type MergeFormProps={config:ConfigPackageV3;world:string;editor:string;onEditorChange:(value:string)=>void;records:Record<string,unknown>[]};
export function NativeMergeForm({bundle,onChange,onRemove,world,editor,onEditorChange,records}:MergeFormProps&{bundle:DraftBundle;onChange:(bundle:DraftBundle)=>void;onRemove:()=>void}){
 return <NativeWorkflowEditPanel config={bundle.config} plan={bundle.plan} draft={bundle.draft} world={world} records={records} editor={editor} onEditorChange={onEditorChange} onChange={draft=>onChange({...bundle,draft})} onCancel={onRemove} mode="create" hideClassification/>;
}
