import {HelpControl,HelpLabel} from './SettingHelp';
import {useEffect, useState} from 'react';
import type { ConfigPackageV3, MountedFeatureRecord, WorkflowDefinition, WorkflowStep } from './types';
import { ConfigDialog } from './ConfigDialog';
import { V3WorkflowRunner, type V3WorkflowValueMap } from './V3WorkflowRunner';
import { isQuickMappingWorkflow } from './workflowEditing';
import { affectedWorlds, availableAfter, type Availability } from './studioTransaction';


export function WorldLinks({config, workflow, value, change, directory}:{
  config:ConfigPackageV3; workflow:WorkflowDefinition; value?:Availability;
  change?:(value:Availability)=>void; directory?:(id:string)=>void;
}){
  const live=availableAfter(config,workflow,value)??{};
  const allowed=isQuickMappingWorkflow(workflow);
  const affected=affectedWorlds(config,workflow,value);
  if(!config.application||config.contractRevision<18)return <p>此配置版本未启用按世界分配工作流。</p>;
  return <section className="cm-panel wd-worlds">
    <h3>可用世界</h3>
    <p>保存前涉及的世界　{affected.map(w=>w.label.zh||w.id).join('、')||'无'}</p>
    {!allowed&&<p>专用编辑或未开放快捷入口的定义不能加入世界入口。保存会移除其原有入口。</p>}
    {config.application.worlds.map(w=>{
      const list=live[w.id]??[],at=list.indexOf(workflow.id);
      const set=(ids:string[])=>change?.({...live,[w.id]:ids});
      return <div key={w.id} className="wd-row">
        <HelpLabel context="WorkflowWorldAssignment"><input type="checkbox" disabled={!change||!allowed||(at<0&&!w.enabled)} checked={at>=0}
          onChange={e=>set(e.target.checked?[...list,workflow.id]:list.filter(id=>id!==workflow.id))}/> {w.label.zh||w.id} {w.enabled?'':'（停用）'}</HelpLabel>
        <small>{at>=0?'第 '+(at+1)+' 项':'未分配'}</small>
        {directory&&<button type="button" onClick={()=>directory(w.id)}>定位入口顺序</button>}
      </div>
    })}
    <p>勾选只改变这条工作流的入口，新入口排在末尾。顺序由世界入口清单单独管理。</p>
  </section>;
}

export function ExternalRefs({config,workflow,jump}:{config:ConfigPackageV3;workflow:WorkflowDefinition;jump?:(id:string)=>void}){
  const external=workflow.external;
  return <section className="cm-panel">
    <h3>宿主组件　{external?.componentKey}</h3>
    <p>由宿主处理{external?.purpose==='edit'?'专用编辑':'外部采集'}。这里只检查引用，不启动测绘。</p>
    {external?.roleBindings?.map(r=>{
      const target=config.workflows.find(f=>f.id===r.captureWorkflowId);
      return <div key={r.role} className="wd-row">
        <b>{r.label?.zh||r.role}</b><code>{r.captureWorkflowId}</code>
        <button type="button" disabled={!target||!jump} onClick={()=>target&&jump?.(target.id)}>{target?'定位引用':'引用缺失'}</button>
      </div>
    })}
    {!external?.roleBindings?.length&&<small>该宿主没有公开可定位的角色引用。</small>}
  </section>;
}

export function Trial({config,workflow,records,onPreviewSlotsChange}:{
  config:ConfigPackageV3;workflow:WorkflowDefinition;records:MountedFeatureRecord[];
  onPreviewSlotsChange:(slots:V3WorkflowValueMap)=>void;
}){
  const [session,start]=useState<{page?:string;revision:number}>();
  const [page,pick]=useState('');
  const exposed=workflow.mode==='composed'&&!workflow.editor?.dedicated;
  const selected=workflow.steps.find(s=>s.id===page)??workflow.steps.find(s=>s.kind==='form')??workflow.steps[0];
  useEffect(()=>{
    const open=(event:Event)=>{
      const id=(event as CustomEvent<string>).detail;
      if(workflow.steps.some(s=>s.id===id)){pick(id);start({page:id,revision:0})}
    };
    window.addEventListener('cairn:trial-page',open);
    return()=>window.removeEventListener('cairn:trial-page',open);
  },[workflow]);
  if(!exposed)return <p className="wd-note">当前工作流使用宿主专用界面，试填需在对应宿主完成。</p>;
  const close=()=>{start(undefined);onPreviewSlotsChange({})};
  return <div className="wd-trial wd-row">
    <button type="button" onClick={()=>start({revision:0})}>从头试填</button>
    <HelpControl context="WorkflowDesk" compact><select aria-label="试填页面" value={selected?.id??''} onChange={e=>pick(e.target.value)}>
      {workflow.steps.map(s=><option key={s.id} value={s.id}>{s.label.zh||s.id} · {s.id}</option>)}
    </select></HelpControl>
    <button type="button" disabled={!selected} onClick={()=>start({page:selected?.id,revision:0})}>检查当前页</button>
    {session&&<ConfigDialog open title={session.page?'检查当前页':'从头试填'} onClose={close} className="wd-trial-dialog">
      <p>本次输入独立保留在弹窗中。关闭后清空，不提交测绘数据。{session.page?'只检查此页，用默认值判断条件。完整流程请从头试填。':''}</p>
      <button type="button" className="wd-restart" onClick={()=>start({...session,revision:session.revision+1})}>清空重试</button>
      <V3WorkflowRunner key={session.revision} config={config} workflow={workflow} records={records}
        studioPage={session.page} onPreviewSlotsChange={onPreviewSlotsChange}/>
    </ConfigDialog>}
  </div>;
}

export function PageActions({page}:{page:WorkflowStep}){
  return <div className="wd-row">
    <button type="button" onClick={()=>window.dispatchEvent(new CustomEvent('cairn:trial-page',{detail:page.id}))}>试填本页</button>
    <small>定义 {page.controls?.length??0} · 分组 {page.sections?.length??0}</small>
  </div>;
}
