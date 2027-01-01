import {useRef,useState,useEffect} from 'react';
import {useModern} from './ModernStudio';
import {webMessage} from '../i18n/web';
import type {ReactNode} from 'react';
import type {WorkflowStep,WorkflowControl,WorkflowDefinition,WorkflowLayoutItem} from './types';
import {WorkflowFold} from './WorkflowFold';
import {HelpLabel,HelpControl} from './SettingHelp';
import {FoldOrderControls,FoldDropArea} from './FoldOrderControls';
import {layoutContainer,layoutItemId,moveWorkflowLayout,type LayoutMove} from './workflowLayout';

export function WorkflowLayoutEditor({workflow,step,forms,onMove,onChange,renderControl}:{workflow:WorkflowDefinition;step:WorkflowStep;forms:WorkflowStep[];onMove?:(m:LayoutMove)=>void;onChange:(forms:WorkflowStep[])=>void;renderControl:(control:WorkflowControl,order:ReactNode)=>ReactNode}){
  const scope='workflow-controls:'+workflow.id,move=(value:LayoutMove)=>onMove?onMove(value):onChange(moveWorkflowLayout(forms,value));
  const modern=useModern();
  const [query,filter]=useState('');
  const [active,select]=useState('');
  const sheet=useRef<HTMLDetailsElement>(null);
  const definitions=useRef<HTMLDetailsElement>(null);
  const reveal=(control:string,part:'position'|'control')=>{
    const section=part==='position'?sheet.current:definitions.current;
    if(!section)return;
    select(control);filter('');section.open=true;
    requestAnimationFrame(()=>{
      const element=Array.from(section.querySelectorAll<HTMLElement>('[data-layout-id]')).find(e=>e.dataset.layoutId===control);
      if(!element)return;
      let at:HTMLElement|null=part==='control'?element.querySelector('details'):element;
      for(;at;at=at.parentElement)if(at instanceof HTMLDetailsElement)at.open=true;
      element.scrollIntoView({block:'nearest'});
      element.querySelector<HTMLElement>(part==='control'?'summary':'button')?.focus({preventScroll:true});
    });
  };
  useEffect(()=>{
    const go=(event:Event)=>{
      const path=(event as CustomEvent<string>).detail;
      const prefix='workflows/'+workflow.id+'/steps/'+step.id+'/controls/';
      if(path?.startsWith(prefix))reveal(path.slice(prefix.length).split('/')[0],'control');
    };
    window.addEventListener('cairn:workflow-target',go);
    return()=>window.removeEventListener('cairn:workflow-target',go);
  });
  const relocate=(container:string,id:string,group:boolean,locked=false)=><HelpControl context="WorkflowLayoutEditor" compact><select
    className="wd-move" aria-label={'移动 '+id} value="" disabled={locked} onChange={e=>{
      const toContainer=e.target.value;
      if(toContainer)move({from:id,to:'',after:true,fromContainer:container,toContainer,into:'end'});
    }}>
    <option value="">移至…</option>
    {forms.map(page=><optgroup key={page.id} label={page.label.zh||page.id}>
      <option value={layoutContainer(page.id)}>页面末尾 · {page.label.zh||page.id}</option>
      {!group&&page.sections?.map(s=><option key={s.id} value={layoutContainer(page.id,s.id)}>分组 · {s.label.zh||s.id}</option>)}
    </optgroup>)}
  </select></HelpControl>;

  const patch=(next:WorkflowStep)=>onChange(forms.map(page=>page.id===step.id?next:page));
  const render=(items:WorkflowLayoutItem[],sectionId?:string):ReactNode=>{
    const container=layoutContainer(step.id,sectionId);
    return <FoldDropArea scope={scope} container={container} sectionContainer={!!sectionId} onMove={move}>{items.map((item,index)=>{
      const id=layoutItemId(item),order=<FoldOrderControls layoutMode scope={scope} container={container} id={id} index={index} count={items.length} section={item.kind==='section'} sectionContainer={item.kind==='section'?layoutContainer(step.id,item.sectionId):undefined} topLevelOnly={item.kind==='control'&&['classificationPicker','tagsExtensions'].includes(step.controls?.find(c=>c.id===item.controlId)?.kind??'')} label={item.kind==='section'?webMessage('web.WorkflowLayoutEditor.e02531a7e077'):webMessage('web.WorkflowLayoutEditor.0e9879fd8345')} onMove={move} onStep={offset=>{const target=items[index+offset];if(target)move({from:id,to:layoutItemId(target),after:offset>0,fromContainer:container,toContainer:container});}}/>;
      if(item.kind==='control'){const control=step.controls?.find(c=>c.id===item.controlId);if(modern&&control)return <div key={'control:'+id} className="wd-position wd-row" data-layout-id={id} data-current={active===id}>
        <button type="button" onClick={()=>reveal(id,'control')} title={control.id}>{control.label.zh||control.id} {control.slot&&<code>{control.slot}</code>}</button>
        {order}{relocate(container,id,false,control.systemManaged)}
      </div>;return control?<div key={'control:'+id} className="contents">{renderControl(control,order)}</div>:null;}
      const section=step.sections?.find(s=>s.id===item.sectionId);if(!section)return null;
      return <WorkflowFold key={'section:'+id} section title={webMessage('web.WorkflowLayoutEditor.766709a8a695')+(section.label.zh||section.label.en)} foldKey={'section:'+step.id+':'+id} path={'steps/'+step.id+'/sections/'+id} order={modern?<>{order}{relocate(container,id,true)}</>:order}>
        <div className="cm-flex-grid gap-2"><HelpLabel context="V3WorkflowEditor">{webMessage('web.WorkflowLayoutEditor.4fff16c105b2')}<input aria-label={webMessage('web.WorkflowLayoutEditor.4fff16c105b2')} value={section.label.zh} onChange={e=>patch({...step,sections:step.sections?.map(s=>s.id===id?{...s,label:{...s.label,zh:e.target.value}}:s)})}/></HelpLabel><HelpLabel context="V3WorkflowEditor"><input type="checkbox" checked={section.initialOpen===true} onChange={e=>patch({...step,sections:step.sections?.map(s=>s.id===id?{...s,initialOpen:e.target.checked}:s)})}/>{webMessage('web.WorkflowLayoutEditor.ea8c60834f6f')}</HelpLabel><button type="button" onClick={()=>patch({...step,sections:step.sections?.filter(s=>s.id!==id),layout:step.layout?.flatMap(row=>row.kind==='section'&&row.sectionId===id?row.children:[row])})}>{webMessage('web.WorkflowLayoutEditor.87b591eb70b0')}</button></div>
        <div className="cm-section-children mt-3 border-t pt-3" aria-label={webMessage('web.WorkflowLayoutEditor.8b9be33b73e2')+section.label.zh}>{render(item.children,id)}</div>
      </WorkflowFold>;
    })}</FoldDropArea>;
  };
  if(modern)return <div className="wd-layout" data-workflow-layout={step.id}>
    <details ref={sheet} open data-fold-key={'position:'+step.id}><summary>排布与分组</summary>
      <p>选择名称可定位控件定义。上下移动只调整排布。</p>
      {render(step.layout??[])}
    </details>
    <details ref={definitions} open data-fold-key={'controls:'+step.id}><summary>控件清单</summary>
      <HelpControl context="WorkflowLayoutEditor" compact><input type="search" data-live-filter="true" placeholder="名称、槽位或标识" aria-label="筛选控件定义" value={query} onChange={e=>filter(e.target.value)}/></HelpControl>
      {(step.controls??[]).map(control=><div key={control.id} data-layout-id={control.id} data-current={active===control.id}
        hidden={![control.id,control.label.zh,control.label.en,control.slot].join(' ').toLowerCase().includes(query.toLowerCase().trim())}>
          {renderControl(control,<button type="button" className="wd-pointer" onClick={e=>{e.preventDefault();e.stopPropagation();reveal(control.id,'position')}}>定位排布</button>)}
      </div>)}
    </details>
  </div>;
  return <div data-workflow-layout={step.id}>{render(step.layout??[])}</div>;
}
