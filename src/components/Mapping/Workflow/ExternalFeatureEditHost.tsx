import {coreMessage} from '../../../i18n/web';
import {FeatureEditActions} from '../Editor/FeatureEditActions';
import {specializedFormView} from './specialized/registration';
import type {ConfigPackageV3,WorkflowDefinition} from '@/configStudio/types';
import {trpExternalEditPaths,type TrpExternalEditSession} from '@/configStudio/trpExternalEditing';
import type {MultipartGeometry} from '@/core/geometry/multipartGeometry';
import {validateExternalEditBinding} from '@/configStudio/externalEditRegistry';
import {WorkflowAnnotationsInput} from '@/configStudio/WorkflowAnnotationsInput';
import {workflowCategoryOptions} from '@/configStudio/workflowCategoryOptions';
import {classificationPathKey} from '@/configStudio/runtime';
import type {ClassificationPath} from '@/configStudio/types';
import {recordClassification} from '@/configStudio/workflowEditing';
import {CLASSIFICATION_DRAFT_KEY} from '@/components/Common/workflowEditorParser';
import WorkflowStyleEditPanel from '../Editor/WorkflowStyleEditPanel';
import type {WorkflowBridge} from './WorkflowHost';
export type ExternalFeatureEditContext={initialRecord:Record<string,unknown>;featureIdentity:{layerId:number;originalId:string};activeWorld:string;originalGeometry:MultipartGeometry;currentGeometry?:MultipartGeometry;editor:string;onEditorChange:(editor:string)=>void;onUpdate:()=>void;onCancel:()=>void;saveDisabled?:boolean};
export function ExternalFeatureEditHost({config,workflow,session,onDraftChange,context,bridge,hideClassification=false,onClassificationChange}:{hideClassification?:boolean;config:ConfigPackageV3;workflow:WorkflowDefinition;session:TrpExternalEditSession;onDraftChange:(session:TrpExternalEditSession)=>void;context:ExternalFeatureEditContext;bridge:WorkflowBridge;onClassificationChange?:(path:ClassificationPath)=>void}) {
 const errors=validateExternalEditBinding(workflow);if(errors.length)return <p role="alert">{errors.join('\n')}</p>;
 const captureBridge:WorkflowBridge={...bridge,getCaptureContext:()=>({config,workflow})};
 const scope=session.annotationPlan.scope,encoded=String(session.values[CLASSIFICATION_DRAFT_KEY]??''),[kind,skind,skind2]=encoded.split('||'),path={class:scope.class,...(kind?{kind}:{}),...(skind?{skind}:{}),...(skind2?{skind2}:{})};
 const annotationControl=session.annotationPlan.controls[0];
 const options=workflowCategoryOptions(config,trpExternalEditPaths(config,workflow));
 return <section aria-label={coreMessage('core.ExternalFeatureEditHost.a435e1d157ed')} className="config-editor rounded border bg-white p-3"><strong>{coreMessage('core.ExternalFeatureEditHost.ae6527a4e37a')}{workflow.external?.version}</strong><p className="mt-1 text-xs text-slate-600">{coreMessage('core.ExternalFeatureEditHost.8af5eb008871')}{context.featureIdentity.originalId}{coreMessage('core.ExternalFeatureEditHost.3ead15a7696d')}</p><WorkflowStyleEditPanel editorIdentityLast view={session.view} values={session.values} unparsedEntries={session.unparsed} onChangeValue={(key,value)=>onDraftChange({...session,values:{...session.values,[key]:value}})} onChangeUnparsedEntries={unparsed=>onDraftChange({...session,unparsed})} bridge={captureBridge} editorId={context.editor} onChangeEditorId={context.onEditorChange} idFirst classificationContent={hideClassification?<p className="text-xs">{coreMessage('core.ExternalFeatureEditHost.a1e658de4b6a')}</p>:<label className="block text-xs">{coreMessage('core.ExternalFeatureEditHost.b7a03da645ab')}<select aria-label={coreMessage('core.ExternalFeatureEditHost.852be96ba9a0')} className="mt-1 w-full rounded border px-2 py-1" disabled={options.length===1} value={classificationPathKey(kind?path:recordClassification(context.initialRecord))} onChange={event=>{const selected=options.find(option=>option.key===event.target.value)?.path;if(!selected)return;if(onClassificationChange)onClassificationChange(selected);else onDraftChange({...session,view:specializedFormView(config,workflow,selected,'tradePoint'),values:{...session.values,[CLASSIFICATION_DRAFT_KEY]:[selected.kind??'',selected.skind??'',selected.skind2??''].join('||')}});}}>{options.map(option=><option key={option.key} value={option.key}>{option.label}</option>)}</select></label>} extraContent={<WorkflowAnnotationsInput config={config} workflow={session.annotationPlan.workflow} control={annotationControl} classifications={{[session.annotationPlan.workflow.outputs[0].id]:path}} value={{[session.annotationPlan.workflow.outputs[0].id]:session.annotations[session.annotationPlan.workflow.outputs[0].id]}} onChange={annotations=>onDraftChange({...session,annotations})}/>} />
 <FeatureEditActions onCancel={context.onCancel} onSave={context.onUpdate} saveDisabled={context.saveDisabled}/></section>;
}
