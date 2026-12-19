import {isFeatureIdSegment} from '@/core/project/featureIdSyntax';
import {railCaptureIdIssues} from '@/configStudio/railCaptureIdValidation';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Plus,Trash2,X} from 'lucide-react';
import AppButton from '../../ui/AppButton';
import type {ClassificationPath,ConfigPackageV3,MountedFeatureRecord,WorkflowControl,WorkflowDefinition} from '@/configStudio/types';
import {resolveWorkflowFields} from '@/configStudio/fieldReuse';
import {expandBindingGroup} from '@/configStudio/externalBindings';
import {captureInitialSlots,capturePreview,captureInputIssues,buildRailCapture} from '@/configStudio/railCaptureDefinition';
import {confirmTurnoutLocation} from '@/configStudio/turnoutDraft';
import {railwayModel} from '@/core/project/railwayModel';
import {resolveEffectiveFields} from '@/configStudio/runtime';
import {fieldValueErrors,emptyFieldValue} from '@/configStudio/fieldValueValidation';
import {recordFieldRequired} from '@/configStudio/optionalFieldValues';
import {rawFieldValue} from '@/configStudio/featureRelations';
import {workflowControlActive} from '@/configStudio/c21Workflow';
import {ControlInput} from '@/configStudio/V3WorkflowRunner';
import {WorkflowFormLayout} from '@/configStudio/WorkflowFormLayout';
import {WorkflowAnnotationsInput} from '@/configStudio/WorkflowAnnotationsInput';
import {captureButton} from './RailCaptureDrawing';
import type {WorkflowBridge,WorkflowDrawingDraft} from './WorkflowHost';
import type {V3WorkflowRunResult} from '@/configStudio/workflowKernel';
import type {MultipartGeometry} from '@/core/geometry/multipartGeometry';

type PrivatePoint={geometry:MultipartGeometry;drawing?:WorkflowDrawingDraft};
function TurnoutDrawing({bridge,path,initial,onBack,onConfirm}:{bridge:WorkflowBridge;path:ClassificationPath;initial?:PrivatePoint;onBack:()=>void;onConfirm:(point:PrivatePoint)=>void}){
  const current=useRef({bridge,initial});current.current={bridge,initial};
  useEffect(()=>{bridge.setDrawingTarget?.(path,false);bridge.setDrawMode('point');if(initial?.drawing)bridge.restoreDrawingDraft?.(initial.drawing);else if(initial)bridge.setDrawingGeometry?.(initial.geometry);return()=>{current.current.bridge.suspendDrawMode();current.current.bridge.clearTempPoints();};},[]);
  return <section className="space-y-3" aria-label="定位道岔"><p>在地图上定位一个点。每个端口到相应运行线或指定端点不得超过 3 格。</p><div className="flex flex-wrap gap-2"><AppButton className={captureButton} onClick={onBack}><ArrowLeft size={17}/>返回信息</AppButton><AppButton className={captureButton} onClick={()=>{const drawing=bridge.getDrawingDraft?.(),geometry=drawing?.geometry??bridge.getDrawingGeometry?.();if(geometry)onConfirm({geometry:structuredClone(geometry),...(drawing?{drawing:structuredClone(drawing)}:{})});else onConfirm({geometry:{type:'Point',parts:[]}});}}><Check size={17}/>确认位置</AppButton></div></section>;
}

/** Creation-only host. The ordinary re-edit framework and its appearance are untouched. */
export function TurnoutCaptureHost({config,workflow:source,bridge,records,onSubmit,onExit}:{config:ConfigPackageV3;workflow:WorkflowDefinition;bridge:WorkflowBridge;records:MountedFeatureRecord[];onSubmit:(result:V3WorkflowRunResult)=>void|Promise<void>;onExit:()=>void}){
  const workflow=useMemo(()=>resolveWorkflowFields(config,source),[config,source]),output=workflow.outputs[0];
  const paths=output.classificationGroup?expandBindingGroup(config,output.classificationGroup,'Point'):output.classification?[output.classification]:[];
  const path=paths[0],world=bridge.getCurrentWorldId(),model=railwayModel(config);
  const [slots,setSlots]=useState(()=>captureInitialSlots(workflow)),[actor,setActor]=useState(bridge.getEditorId()),[step,setStep]=useState(0),[point,setPoint]=useState<PrivatePoint>(),[exits,setExits]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const submitting=useRef(false),rowKeys=useRef<string[]>([]);
  const defaultKey=model?.fields.turnouts.defaultLine??'Default',defaultSlot=output.assignments.find(a=>a.target===defaultKey)?.expression;
  const allControls=workflow.steps.flatMap(s=>s.controls??[]),defaultControl=allControls.find(c=>(c.slot??c.id)===defaultSlot);
  // Existing deployed c26/r174 formula used manual ID. Keep it usable until the accompanying c27 configuration is activated.
  const legacyManual=output.assignments.some(a=>a.target==='ID'&&a.expression.trim()==='ID')&&!allControls.some(c=>c.slot==='ID');
  const preview=()=>{if(!path)throw Error('道岔输出分类未配置。');return capturePreview(config,workflow,path,slots,world);};
  const change=(key:string,value:unknown)=>{setSlots(s=>({...s,[key]:value}));setError('');};
  const attempt=(fn:()=>void)=>{try{fn();setError('');}catch(e){setError((e as Error).message);}};
  const info=()=>{
    if(!actor.trim())throw Error('填写人必填。');if(paths.length!==1)throw Error('道岔采集需要唯一的实际输出分类。');
    const formOnly={...workflow,steps:workflow.steps.map(s=>({...s,controls:s.controls?.filter(c=>(c.slot??c.id)!==defaultSlot)}))};
    const problems=captureInputIssues(config,formOnly,slots),raw=preview();
    for(const field of resolveEffectiveFields(config,path).filter(f=>f.key!==defaultKey)){
      const value=rawFieldValue(raw,field.key);if(recordFieldRequired(field,raw)&&emptyFieldValue(value))problems.push(field.labels.zh+' 必填');problems.push(...fieldValueErrors(field,value));
    }
    const id=String(raw.ID??'').trim();if(!isFeatureIdSegment(id))problems.push('自动组装的道岔 ID 格式无效，请核对所属分类代号和简称。');if(records.some(r=>r.World===world&&r.ID===id))problems.push('ID 已存在：'+id);
    if(problems.length)throw Error([...new Set(problems)].join('\n'));
    bridge.setEditorId(actor.trim());setStep(1);
  };
  const confirm=(value:PrivatePoint)=>attempt(()=>{const result=confirmTurnoutLocation(config,{...preview(),World:world,Class:path.class,Kind:path.kind} as MountedFeatureRecord,value.geometry,records);if(!defaultSlot)throw Error('采集方案未绑定默认出口。');const old=String(slots[defaultSlot]??'');change(defaultSlot,result.exits.includes(old)?old:result.defaultLine);setExits(result.exits);setPoint(value);setStep(2);});
  const save=async()=>{if(submitting.current)return;submitting.current=true;setBusy(true);setError('');try{
    if(!point||!defaultSlot)throw Error('请先确认道岔位置。');
    const raw=preview(),location=confirmTurnoutLocation(config,{...raw,World:world,Class:path.class,Kind:path.kind} as MountedFeatureRecord,point.geometry,records);
    if(!location.exits.includes(String(raw[defaultKey]??'')))throw Error('请选择有效的默认出口。');
    const record=buildRailCapture(config,workflow,path,slots,point.geometry,world,actor,records);
    await onSubmit([{outputId:output.id,classification:path,geometry:'Point',record}] as V3WorkflowRunResult);onExit();
  }catch(e){setError((e as Error).message);submitting.current=false;}finally{setBusy(false);}};
  const formErrors=new Map(railCaptureIdIssues(workflow,slots).map(issue=>[issue.controlId,issue.message]));
  const render=(control:WorkflowControl)=>{
    const key=control.slot??control.id,value=slots[key];
    if(control.kind==='tagsExtensions')return <WorkflowAnnotationsInput config={config} workflow={workflow} control={control} classifications={{[output.id]:path}} value={slots[control.id]} onChange={v=>change(control.id,v)}/>;
    const input=(c:WorkflowControl,v:unknown,update:(v:unknown)=>void)=><ControlInput config={config} control={c} value={v} records={records} world={world} output={output} classificationPaths={[path]} fixedGeometry="Point" onChange={update}/>;
    if(control.kind==='group'&&control.group){const group=control.group,rows=Array.isArray(value)?value as Record<string,unknown>[]:[];while(rowKeys.current.length<rows.length)rowKeys.current.push(crypto.randomUUID());rowKeys.current.length=rows.length;
      return <fieldset data-workflow-control={control.id} className="min-w-0 space-y-3"><legend>{control.label.zh}{control.required?' *':''}</legend>{rows.map((row,i)=><fieldset key={rowKeys.current[i]} className="min-w-0 space-y-3 rounded border p-3"><legend>第 {i+1} 项</legend><div className="cm-flex-grid gap-3">{group.itemFields.map(field=><label key={field.key} className="block min-w-0 space-y-1 text-sm"><span>{field.label.zh}{field.required?' *':''}</span>{input({...field,id:control.id+'-'+field.key,columns:1},row[field.key],v=>change(key,rows.map((r,j)=>j===i?{...r,[field.key]:v}:r)))}</label>)}</div><AppButton className={captureButton} onClick={()=>{rowKeys.current.splice(i,1);change(key,rows.filter((_,j)=>j!==i));}}><Trash2 size={17}/>删除第 {i+1} 项</AppButton></fieldset>)}<AppButton className={captureButton} onClick={()=>change(key,[...rows,Object.fromEntries(group.itemFields.filter(f=>f.defaultValue!==undefined).map(f=>[f.key,structuredClone(f.defaultValue)]))])}><Plus size={17}/>{group.addLabel?.zh??'添加一项'}</AppButton></fieldset>;
    }
    return <label data-workflow-control={control.id} className="block min-w-0 space-y-1 text-sm"><span>{control.label.zh}{control.required?' *':''}</span>{input(control,value,v=>change(key,v))}{formErrors.has(control.id)?<p role="alert" className="text-xs text-red-600">{formErrors.get(control.id)}</p>:null}</label>;
  };
  let id='';try{id=String(preview().ID??'');}catch{/* incomplete form has no preview yet */}
  return <section aria-label="铁路道岔采集" className="config-editor space-y-3"><h3 className="text-sm font-semibold">道岔 {step+1}/3 · {['道岔信息','定位道岔','默认出口与输出'][step]}</h3>{error?<p role="alert" className="whitespace-pre-wrap text-red-700">{error}</p>:null}
    {step===0?<><label className="block space-y-1 text-sm"><span>填写人 *</span><input aria-label="工作流编辑人" className="w-full rounded border px-2 py-1" value={actor} onChange={e=>setActor(e.target.value)}/></label><p className="text-sm">铁路道岔 · {path?.class}/{path?.kind}</p>{legacyManual?<label className="block space-y-1 text-sm">要素 ID *<input aria-label="新建要素 ID" className="w-full rounded border px-2 py-1" value={String(slots.ID??'')} onChange={e=>change('ID',e.target.value)}/></label>:null}{workflow.steps.filter(s=>s.kind==='form').map(s=><WorkflowFormLayout key={s.id} step={s} controls={(s.controls??[]).filter(c=>c.kind!=='classificationPicker'&&(c.slot??c.id)!==defaultSlot&&workflowControlActive(workflow,c,slots,{[output.id]:path}))} render={render}/>)}<p className="break-all text-sm" aria-label="道岔 ID 预览">自动 ID：{id||'等待填写'}</p><div className="flex flex-wrap gap-2"><AppButton className={captureButton} onClick={onExit}><X size={17}/>退出</AppButton><AppButton className={captureButton} onClick={()=>attempt(info)}><ArrowRight size={17}/>下一步：定位道岔</AppButton></div></>:null}
    {step===1&&path?<TurnoutDrawing bridge={bridge} path={path} initial={point} onBack={()=>{if(window.confirm('返回信息页会清除当前道岔位置和默认出口，是否继续？')){setPoint(undefined);if(defaultSlot)change(defaultSlot,undefined);setExits([]);setStep(0);}}} onConfirm={confirm}/>:null}
    {step===2?<><label className="block space-y-1 text-sm"><span>{defaultControl?.label.zh??'默认出口'} *</span><select aria-label="道岔默认出口" className="w-full rounded border px-2 py-1" value={String(defaultSlot?slots[defaultSlot]??'':'')} onChange={e=>defaultSlot&&change(defaultSlot,e.target.value)}><option value="">请选择有效出口</option>{exits.map(id=><option key={id} value={id}>{String(records.find(r=>r.World===world&&r.ID===id)?.Name??id)} ({id})</option>)}</select></label><div className="flex flex-wrap gap-2"><AppButton className={captureButton} disabled={busy} onClick={()=>{setError('');setStep(1);}}><ArrowLeft size={17}/>返回定位</AppButton><AppButton className={captureButton} disabled={busy} onClick={save}><Check size={17}/>{busy?'正在输出':'输出道岔'}</AppButton></div></>:null}
  </section>;
}
