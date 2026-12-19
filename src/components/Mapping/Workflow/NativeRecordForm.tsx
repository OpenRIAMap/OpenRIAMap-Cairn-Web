import AppButton from '@/components/ui/AppButton';
import {c26RelationIssues} from '@/configStudio/c26Validation';
import {confirmTurnoutLocation} from '@/configStudio/turnoutDraft';
import {railwayModel} from '@/core/project/railwayModel';
import {matchesClassificationRange} from '@/configStudio/classificationScope';
import {buildWorkflowEditRecord} from '@/configStudio/workflowEditing';
import {rawFieldValue} from '@/configStudio/featureRelations';
import {resolveEffectiveFields} from '@/configStudio/runtime';
import {recordFieldRequired} from '@/configStudio/optionalFieldValues';
import {fieldValueErrors,emptyFieldValue} from '@/configStudio/fieldValueValidation';
import type {MultipartGeometry} from '@/core/geometry/multipartGeometry';
import {workflowConditionMatches} from '@/configStudio/workflowExpression';
import {workflowConditionContext} from '@/configStudio/c21Workflow';
import {RequiredFieldsHint} from '@/configStudio/RequiredFieldsHint';
import {classificationPathKey} from '@/configStudio/runtime';
import {FeatureEditActions} from '../Editor/FeatureEditActions';
import {useEffect,useRef,useState} from 'react';
import {WorkflowFormLayout} from '@/configStudio/WorkflowFormLayout';
import {datasetOptions,workflowControlActive} from '@/configStudio/c21Workflow';
import type {ConfigPackageV3,MountedFeatureRecord,ClassificationPath,WorkflowControl} from '@/configStudio/types';
import {workflowClassificationCaption,workflowCategoryOptions} from '@/configStudio/workflowCategoryOptions';
import {ControlInput} from '@/configStudio/V3WorkflowRunner';
import {WorkflowAnnotationsInput} from '@/configStudio/WorkflowAnnotationsInput';
import {workflowEditClassifications,type WorkflowEditDraft,type WorkflowEditPlan} from '@/configStudio/workflowEditing';
export function NativeRecordForm({config,plan,draft,onChange,records,world,editor,onEditorChange,onCancel,onSave,saveDisabled=false,mode='edit',hideClassification=false,onClassificationChange,idActions,turnoutDrawing}:{
 config:ConfigPackageV3;plan:WorkflowEditPlan;draft:WorkflowEditDraft;onChange:(draft:WorkflowEditDraft)=>void;records:MountedFeatureRecord[];world:string;editor:string;onEditorChange:(value:string)=>void;onCancel:()=>void;onSave?:()=>void;saveDisabled?:boolean;mode?:'create'|'edit';hideClassification?:boolean;onClassificationChange?:(path:ClassificationPath)=>void;idActions?:{inspect:()=>void;batch:()=>void};turnoutDrawing?:{enable:(enabled:boolean)=>void;clear:()=>void;read:()=>MultipartGeometry|null};
}){
 const model=railwayModel(config),isTurnout=!!model&&matchesClassificationRange(config.application!.preferences.railwayRoles!.selectors.turnouts??[],draft.classification)&&!!turnoutDrawing;
 const save=()=>{if(!onSave)return;const record={...buildWorkflowEditRecord(plan,{}, {...draft,initialSlots:{}}),World:world,Class:draft.classification.class,Kind:draft.classification.kind} as MountedFeatureRecord;const oldId=String(draft.initialSlots?.EDIT_ID??record.ID),all=[...records.filter(r=>String(r.ID)!==oldId),record],warnings=c26RelationIssues(config,all,'warning').filter(issue=>issue.severity==='warning');if(warnings.length&&!window.confirm('存在缺失引用，可先本地保存，审核发布前须修复：\n'+warnings.slice(0,8).map(i=>i.message).join('\n')+'\n继续本地保存？'))return;onSave();};
 const [turnoutStep,setTurnoutStep]=useState<0|1|2>(0),[turnoutError,setTurnoutError]=useState(''),[exits,setExits]=useState<string[]>([]);
 const defaultKey=model?.fields.turnouts.defaultLine,defaultSlot=plan.bindings.find(binding=>binding.target===defaultKey)?.slot;
 useEffect(()=>{if(isTurnout)turnoutDrawing?.enable(false);},[isTurnout]);
 const enterDrawing=()=>{try{const raw={...buildWorkflowEditRecord(plan,{}, {...draft,initialSlots:{}}),World:world},problems=resolveEffectiveFields(config,draft.classification).filter(field=>field.key!==defaultKey).flatMap(field=>{const value=rawFieldValue(raw,field.key);return [...(recordFieldRequired(field,raw)&&emptyFieldValue(value)?[field.labels.zh+' 必填']:[]),...fieldValueErrors(field,value)];});if(!editor.trim())problems.unshift('填写人必填');if(problems.length)throw Error(problems.join('\n'));setTurnoutError('');turnoutDrawing?.enable(true);setTurnoutStep(1);}catch(e){setTurnoutError((e as Error).message);}};
 const confirmLocation=()=>{try{const geometry=turnoutDrawing?.read();if(!geometry)throw Error('请先绘制道岔点。');const raw={...buildWorkflowEditRecord(plan,{}, {...draft,initialSlots:{}}),World:world},result=confirmTurnoutLocation(config,{...raw,World:world,Class:draft.classification.class,Kind:draft.classification.kind} as MountedFeatureRecord,geometry,records);if(!defaultSlot)throw Error('编辑方案未绑定 Default 字段。');onChange({...draft,slots:{...draft.slots,[defaultSlot]:result.defaultLine}});setExits(result.exits);turnoutDrawing?.enable(false);setTurnoutError('');setTurnoutStep(2);}catch(e){setTurnoutError((e as Error).message);}};
 const backToInfo=()=>{if(!window.confirm('返回信息页会清除当前道岔位置和 Default，是否继续？'))return;turnoutDrawing?.enable(false);turnoutDrawing?.clear();if(defaultSlot)onChange({...draft,slots:{...draft.slots,[defaultSlot]:undefined}});setTurnoutStep(0);setExits([]);};
 const [errors,setErrors]=useState<string[]>([]),[errorRevision,setErrorRevision]=useState(0);
 useEffect(()=>{const handler=(event:Event)=>{const detail=(event as CustomEvent<{workflowId:string;controlIds:string[]}>).detail;if(detail.workflowId===plan.workflow.id){setErrors(detail.controlIds);setErrorRevision(n=>n+1);}};window.addEventListener('cairn:workflow-input-errors',handler);return()=>window.removeEventListener('cairn:workflow-input-errors',handler);},[plan.workflow.id]);
 const change=(key:string,value:unknown)=>{setErrors(current=>current.filter(id=>!controls.some(c=>c.id===id&&(c.slot??c.id)===key)));onChange({...draft,slots:{...draft.slots,[key]:value}});};
 const fallbackClassification=plan.controls.some(c=>c.kind==='classificationPicker')?undefined:{id:'edit-classification',kind:'classificationPicker',label:{zh:'类型',en:''},columns:1,outputId:plan.workflow.outputs[0].id} as WorkflowControl;
 const originalControls=fallbackClassification?[fallbackClassification,...plan.controls]:plan.controls;
 const controls=originalControls.filter((c,i,all)=>c.kind!=='classificationPicker'||all.findIndex(v=>v.kind==='classificationPicker')===i);
 const classificationOptions=workflowCategoryOptions(config,config.contractRevision>=21?workflowEditClassifications(plan,draft.classification,mode):plan.classifications,plan.classifications);
 const datasetContext=useRef('');
 useEffect(()=>{const key=JSON.stringify([world,draft.classification,config.lookupTables?.find(t=>t.functionKind==='dataset')]);if(datasetContext.current&&datasetContext.current!==key){const slots={...draft.slots};let dirty=false;for(const c of controls.filter(c=>c.kind==='dataset')){const slot=c.slot??c.id;if(slots[slot]&&!datasetOptions(config,world,draft.classification).some(o=>o.value===slots[slot])){delete slots[slot];dirty=true;}}if(dirty)onChange({...draft,slots});}datasetContext.current=key;},[world,draft.classification,config.lookupTables,draft,onChange]);
 const renderControl=(control:WorkflowControl)=><fieldset disabled={control.kind==='classificationPicker'&&plan.classifications.length===1} key={control.id} data-edit-control={control.id} data-input-invalid={errors.includes(control.id)||undefined} className="space-y-1 text-sm">
   {control.kind!=='tagsExtensions'?<span>{control.kind==='classificationPicker'?workflowClassificationCaption(config,control,plan.workflow.outputs[0]):control.label.zh}{control.required&&(!control.requiredWhen?.length||control.requiredWhen.every(condition=>workflowConditionMatches(condition,workflowConditionContext(plan.workflow,draft.slots,{[plan.workflow.outputs[0].id]:draft.classification}))))?' *':''}</span>:null}
   {control.kind==='classificationPicker'?<select aria-label="工作流分类" className="w-full rounded border px-2 py-1" value={classificationPathKey(draft.classification)} onChange={event=>{const option=classificationOptions.find(o=>o.key===event.target.value);if(!option)return;if(onClassificationChange)onClassificationChange(option.path);else onChange({...draft,classification:option.path,slots:{...draft.slots,[control.slot??control.id]:option.value}});}}>{classificationOptions.map(option=><option key={option.key} value={option.key}>{option.label}</option>)}</select>:control.kind==='tagsExtensions'?<WorkflowAnnotationsInput invalid={errors.includes(control.id)} validationSignal={errorRevision} config={config} workflow={plan.workflow} control={control} value={draft.slots[control.id]} classifications={{[plan.workflow.outputs[0].id]:draft.classification}} onChange={value=>change(control.id,value)}/>:<ControlInput sourceId={String(draft.slots.EDIT_ID??'')} classificationPaths={[draft.classification]} output={plan.workflow.outputs[0]} control={control} value={draft.slots[control.slot??control.id]} config={config} records={records} world={world} fixedGeometry={plan.workflow.outputs[0].geometry.selected} onChange={value=>change(control.slot??control.id,value)}/>}
  </fieldset>;
 return <section aria-label="V3 工作流式编辑" className="config-editor space-y-3 rounded border bg-white p-3">
  <h4 className="font-medium">{isTurnout?`道岔 ${turnoutStep+1}/3 · `:''}{plan.workflow.label.zh} · {mode==='create'?'新建':'编辑'}</h4><RequiredFieldsHint/>
  {!isTurnout||turnoutStep===0?<><label className="block text-sm">ID<input aria-label={mode==='create'?'新建要素 ID':'编辑要素 ID'} className="mt-1 w-full rounded border px-2 py-1" value={String(draft.slots.EDIT_ID??'')} onChange={event=>change('EDIT_ID',event.target.value)}/></label>{idActions&&mode==='edit'?<div className="space-y-2 text-sm"><div className="flex flex-wrap gap-2"><AppButton className="border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" onClick={idActions.inspect}>检查关联</AppButton><AppButton className="border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" onClick={idActions.batch}>ID 批量修改</AppButton></div><p className="text-xs text-slate-500">普通保存仅修改本要素；缺失引用可本地保留，审核发布前仍须修复。</p></div>:null}
  <p className="text-xs text-slate-600">{mode==='create'?'使用编辑方案填写新要素；保存时生成创建信息。':'原几何已恢复。保存替换当前图层；未修改字段和创建信息保留。'}</p>
  </>:null}
  {/* Legacy editors synthesize this UI control; it is not a persisted layout reference. */}
  {(!isTurnout||turnoutStep===0)&&fallbackClassification&&!hideClassification?renderControl(fallbackClassification):null}
  {!isTurnout||turnoutStep===0?<WorkflowFormLayout validationSignal={errorRevision} step={plan.workflow.steps.find(s=>s.kind==='form')!} errors={errors} controls={controls.filter(control=>(!isTurnout||control.slot!==defaultSlot)&&(!hideClassification||control.kind!=='classificationPicker')&&workflowControlActive(plan.workflow,control,draft.slots,{[plan.workflow.outputs[0].id]:draft.classification}))} render={renderControl}/>:null}
  {isTurnout&&turnoutStep===1?<p>在地图上定位一个道岔点；每个声明端口必须距相应线路或指定端点不超过 3 格。</p>:null}
  {isTurnout&&turnoutStep===2?<label className="block">Default *<select aria-label="道岔默认出口" className="w-full rounded border p-2" value={String(defaultSlot?draft.slots[defaultSlot]??'':'')} onChange={e=>defaultSlot&&change(defaultSlot,e.target.value)}><option value="">请选择有效出口</option>{exits.map(id=><option key={id} value={id}>{id}</option>)}</select></label>:null}
  {!isTurnout||turnoutStep===0?<label className="block text-sm">{mode==='create'?'填写人':'编辑人'}<input aria-label="工作流编辑人" className="mt-1 w-full rounded border px-2 py-1" value={editor} onChange={event=>onEditorChange(event.target.value)}/></label>:null}
  {turnoutError?<p role="alert" className="whitespace-pre-wrap text-red-700">{turnoutError}</p>:null}
  {isTurnout?<div className="flex gap-2"><button onClick={onCancel}>放弃</button>{turnoutStep===0?<button disabled={saveDisabled} onClick={enterDrawing}>确认信息并绘制</button>:turnoutStep===1?<><button onClick={backToInfo}>返回信息页</button><button disabled={saveDisabled} onClick={confirmLocation}>确认位置并设置 Default</button></>:<><button onClick={()=>{turnoutDrawing?.enable(true);setTurnoutStep(1);}}>返回定位</button><button disabled={saveDisabled||!defaultSlot||!draft.slots[defaultSlot]} onClick={save}>确认并保存</button></>}</div>:onSave?<FeatureEditActions mode={mode} onCancel={onCancel} onSave={save} saveDisabled={saveDisabled}/>:<button type="button" className="rounded border px-3 py-1" onClick={onCancel}>{mode==='create'?'放弃此新建':'放弃要素编辑'}</button>}
 </section>;
}
