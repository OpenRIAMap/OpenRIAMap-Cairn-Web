import {useModern} from './ModernStudio';
import {webMessage} from '../i18n/web';
import {AuditDefaultsEditor,AuditReviewSettingsEditor} from './AuditSettingsEditor';
import { C19_EXTERNAL_LAYERS } from './c19Render';
import {AnnouncementsEditor} from './AnnouncementsEditor';
import {RichTextEditor} from './RichTextComponents';
import type {RichTextDocument} from './richText';
import {HelpLabel} from './SettingHelp';
import {validateStudioModule} from './studioModuleValidation';
import {LayerButtonsEditor} from './LayerButtonsEditor';
import { NavigationSettingsEditor, SharedRailwayRolesEditor } from './NavigationSettingsEditor';
import { transitionApplicationButtons } from '../core/project/applicationButtons';
import { useEffect,useState } from 'react';
import type { ApplicationSection, ApplicationSettings, ApplicationSources, ApplicationWorld } from '../core/project/applicationTypes';
import { isWorldGroups } from '../core/project/applicationResources';
import { ResourceGroupsEditor } from './ResourceGroupsEditor';
import { ApplicationWorldsEditor } from './ApplicationWorldsEditor';
import { defaultApplicationSettings } from '../core/project/applicationDefaults';
import { ParameterEditor, type FormValue } from './GeneralParameterEditor';
import { ModuleHelp } from './ModuleHelp';
import { resolveRuleButtonIcon } from '../components/Rules/ButtonRule/ruleButtonIconRegistry';
import ToolIconButton from '../components/Toolbar/ToolIconButton';
import type { ConfigPackageV3 } from './types';

export type RelatedSourceDraft={baseline:string;value:ApplicationSources};
export type GeneralDrafts=Partial<Record<ApplicationSection,{baseline:string;value:ApplicationSettings[ApplicationSection];relatedSources?:RelatedSourceDraft}>>;
const sections:Array<[ApplicationSection,string,string]>=[['titles','标题和标签页名','分别设置地图页标题和浏览器标签页名称。'],['worlds','世界与地图','定义世界身份、中心、注册投影参数、瓦片和逻辑缩放映射。'],['buttons','图层按钮','预览按钮的实际样式，使用 ↑↓ 排序；设置分类过滤、世界默认值、互斥和联动。'],['sources','数据仓库与来源','配置现役正式发布数据与独立媒体来源；切换仍需显式应用，不自动混用镜像版本。'],['modules','模块开关与接口','控制现有模块入口和加载方式；测绘、测量、审核通过同一个工作区生命周期处理切换。'],['review','审核配置','配置同源 Cookie 审核协议的公开路径。禁用或空接口不会发出请求；服务端凭据仅保留引用名。'],['navigation','路径规划设置','微调现有算法的参数和参与范围；共享铁路角色在其他应用设置中定义。'],['announcements','公告设置','地图完成数据加载后显示；每个公告使用独立编号。'],['about','关于设置','整体控制关于面板正文及其链接。'],['externalLayers','外部层级设置','设置几何、正式 Label 与玩家的外部绘制层级。'],['preferences','其他应用设置','编辑语言、搜索数量与延迟、地图交互和工具栏显示。英文空值保持为空。']];
export function GeneralRulesEditor({config,drafts,onDraftsChange,onSave,onValidate,isolated=false}:{config:ConfigPackageV3;isolated?:boolean;onValidate:()=>void;drafts:GeneralDrafts;onDraftsChange:(value:GeneralDrafts)=>void;onSave:(section:ApplicationSection,value:ApplicationSettings[ApplicationSection],baseline:string,relatedSources?:RelatedSourceDraft)=>Promise<boolean>}){
  const modern=useModern();
  const groups=[['titles','worlds','about','announcements'],['buttons','externalLayers'],['sources','modules','review'],['navigation','preferences']];
  const headings=['项目与世界','地图显示','服务与审核','出行与偏好'];
  const present=sections.filter(([key])=>key==='titles'?config.contractRevision>=21:key==='externalLayers'?config.contractRevision>=19:(key!=='navigation'||config.contractRevision>=13)&&(!['announcements','about','workflowAvailability'].includes(key)||config.contractRevision>=18));
  const [current, choose]=useState<ApplicationSection>(()=>present.find(([key])=>drafts[key])?.[0]??present[0]?.[0]);
  const [compact, fold]=useState(false);
  const active=present.some(([key])=>key===current)?current:present[0]?.[0];
  useEffect(()=>{
    if(!modern)return;
    const onTarget=(e:Event)=>{
      const id=(e as CustomEvent).detail;
      if(sections.some(([key])=>key===id))choose(id);
    };
    window.addEventListener('cairn:application-section',onTarget);
    return()=>window.removeEventListener('cairn:application-section',onTarget);
  },[modern]);
  const [reports,setReports]=useState<Partial<Record<ApplicationSection,string[]>>>({}),[busy,setBusy]=useState(false),[simulated,setSimulated]=useState<string[]>([]);
  const application=config.application??defaultApplicationSettings();
  if(config.contractRevision<10)return <section className="cm-panel m-3">{webMessage('web.GeneralRulesEditor.5da7ce38779b')}{config.contractRevision}{webMessage('web.GeneralRulesEditor.4e2727ecd31c')}</section>;
  return <div data-index={compact?"closed":"open"} className="sd-general cm-authoring-pane h-full overflow-auto rounded-xl border bg-white p-4"><div className="sd-summary flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{webMessage('web.GeneralRulesEditor.a8c87d1ae39b')}</h2><button type="button" className="rounded border px-3 py-1 text-sm" onClick={onValidate}>{webMessage('web.GeneralRulesEditor.a673f74e725c')}</button></div><p className="my-2 text-sm text-slate-600">{webMessage('web.GeneralRulesEditor.59c833635385')}{isolated?webMessage('web.GeneralRulesEditor.9c816380bd5f'):webMessage('web.GeneralRulesEditor.e32763fb059d')}{modern?'切页可暂存草稿，保存前仍需核验。':webMessage('web.GeneralRulesEditor.0e5811a4cca1')}</p>
    {modern&&<nav aria-label="总体规则目录">
      <button type="button" className="sd-index-toggle" aria-expanded={!compact} onClick={()=>fold(!compact)}>{compact?'展开目录':'收起目录'}</button>
      {!compact&&groups.map((keys,g)=><div key={headings[g]}>
        <small>{headings[g]}</small>
        {present.filter(([k])=>keys.includes(k)).map(([key,title])=>
          <button type="button" key={key} data-jump={key} aria-current={active===key}
            onClick={e=>{
              choose(key);
              e.currentTarget.closest('.sd-general')?.querySelector('.sd-sections')?.scrollTo(0,0);
              if(window.matchMedia('(max-width:900px)').matches)fold(true);
            }}>{title}{drafts[key]&&<span> · 试稿</span>}</button>)}
      </div>)}
    </nav>}
    <div className="sd-sections space-y-4">{present.map(([key,title,help])=>{
      const draft=drafts[key],value=draft?.value??application[key],patch=(next:FormValue)=>{setReports(p=>({...p,[key]:undefined}));onDraftsChange({...drafts,[key]:{...draft,baseline:draft?.baseline??JSON.stringify(application[key]),value:next as ApplicationSettings[ApplicationSection]}})};
      const sourceLocked=key==='sources'&&Boolean(drafts.worlds?.relatedSources),effectiveSources=draft?.relatedSources?.value??application.sources;
      return <section hidden={modern&&key!==active} data-application-section={key} key={key} className="rounded-xl border-2 border-slate-200 bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{title} <ModuleHelp title={title} text={help}/></h3><div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border bg-white px-2 py-1 text-sm" disabled={Boolean(draft)||busy||sourceLocked} onClick={()=>{setReports(p=>({...p,[key]:undefined}));let value=structuredClone(application[key]);if(key==='buttons'){const buttons=value as ApplicationSettings['buttons'];buttons.items=buttons.items.map(item=>({...item,behavior:{exclusiveWith:[],exclusiveGroup:'',linkedButtons:[],disableWhenEnabled:[],enableWhenEnabled:[],persistState:true,...item.behavior},criteria:config.contractRevision>=11?item.criteria:{classCode:[],kind:[],skind:[],skind2:[],...item.criteria}}));}onDraftsChange({...drafts,[key]:{baseline:JSON.stringify(application[key]),value}});}}>{webMessage('web.GeneralRulesEditor.f0d74a436526')}</button>
        <button type="button" data-studio-check={active===key?"":undefined} className="rounded border bg-white px-2 py-1 text-sm" disabled={!draft||busy} onClick={()=>setReports({...reports,[key]:validateStudioModule({...config,application:{...application,[key]:value,...(draft?.relatedSources?{sources:draft.relatedSources.value}:{})}},[],isolated?['application/'+key,...(draft?.relatedSources?['application/sources']:[])]:undefined).issues.filter(issue=>issue.path.startsWith('application/')).map(issue=>`${issue.path}：${issue.message}`)})}>{webMessage('web.GeneralRulesEditor.c6e0be6585a6')}</button>
        <button type="button" className="rounded border bg-emerald-600 px-2 py-1 text-sm text-white" disabled={!draft||busy} onClick={async()=>{if(!draft)return;setBusy(true);try{const okay=await onSave(key,value,draft.baseline,draft.relatedSources);if(okay){const next={...drafts};delete next[key];onDraftsChange(next);setReports({...reports,[key]:[]});}}finally{setBusy(false);}}}>{webMessage('web.GeneralRulesEditor.a3030bf8f16d')}</button>
        <button type="button" className="rounded border bg-white px-2 py-1 text-sm" disabled={!draft||busy} onClick={()=>{const next={...drafts};delete next[key];onDraftsChange(next);setReports({...reports,[key]:undefined});}}>{webMessage('web.GeneralRulesEditor.70403791a994')}</button>
      </div></div>
      {key==='buttons'?<div className="my-3 rounded border bg-white p-3"><p className="mb-2 text-xs text-slate-500">{webMessage('web.GeneralRulesEditor.30c6863b469a')}</p><div className="flex flex-wrap gap-1">{(value as ApplicationSettings['buttons']).items.map(button=><div key={button.id} style={{width:button.size,height:button.size}}><ToolIconButton style={{width:button.size,height:button.size}} label={button.names[application.preferences.language]} icon={resolveRuleButtonIcon(button.iconKey)} tone={button.tone} active={simulated.includes(button.id)} onClick={()=>setSimulated(current=>transitionApplicationButtons(current,button.id,value as ApplicationSettings['buttons']))}/></div>)}</div></div>:null}
      {draft?<div className="mt-3">{key==='externalLayers'?<div className="cm-flex-grid gap-2">{([
      ['path',webMessage('web.GeneralRulesEditor.c21c1b3b72c3')],['highlightPath',webMessage('web.GeneralRulesEditor.e69ef533ae1b')],['point',webMessage('web.GeneralRulesEditor.3a792f78af4f')],['topPoint',webMessage('web.GeneralRulesEditor.85a449a66565')],['featureLabel',webMessage('web.GeneralRulesEditor.dcdd1b625aa7')],['playerAvatar',webMessage('web.GeneralRulesEditor.21aaba90fdb1')],['playerTooltip',webMessage('web.GeneralRulesEditor.f83d189d4dfb')]
    ] as const).map(([layer,label])=><HelpLabel context="GeneralRulesEditor" key={layer}>{label}<input type="number" step={1} value={(value as ApplicationSettings['externalLayers'])?.[layer]??C19_EXTERNAL_LAYERS[layer]} onChange={e=>patch({...C19_EXTERNAL_LAYERS,...value as ApplicationSettings['externalLayers'],[layer]:e.target.value===''?undefined:Number(e.target.value)} as unknown as FormValue)}/></HelpLabel>)}</div>:key==='announcements'?<AnnouncementsEditor projectId={config.projectId} value={value as NonNullable<ApplicationSettings['announcements']>} onChange={next=>patch(next as unknown as FormValue)}/>:key==='about'?<RichTextEditor documentId={`${config.projectId}:about`} label={webMessage('web.GeneralRulesEditor.52d25a9e30ba')} value={value as RichTextDocument} onChange={next=>patch(next as unknown as FormValue)}/>:key==='navigation'&&value?<NavigationSettingsEditor config={config} value={value as NonNullable<ApplicationSettings['navigation']>} onChange={next=>patch(next as unknown as FormValue)}/>:key==='preferences'&&config.contractRevision>=13?<><ParameterEditor field={key} path={key} value={{...(value as ApplicationSettings['preferences']),railwayRoles:undefined,pictureControls:undefined,auditCalculationDefaults:undefined,roadContinuousRendering:undefined} as unknown as FormValue} onChange={next=>patch({...next as object,railwayRoles:(value as ApplicationSettings['preferences']).railwayRoles,pictureControls:(value as ApplicationSettings['preferences']).pictureControls,auditCalculationDefaults:(value as ApplicationSettings['preferences']).auditCalculationDefaults,roadContinuousRendering:(value as ApplicationSettings['preferences']).roadContinuousRendering} as FormValue)}/>{config.contractRevision>=24?<fieldset className="cm-panel mt-3"><legend>{webMessage('web.GeneralRulesEditor.13d51a752e77')}</legend><HelpLabel context="RoadContinuousRendering"><input aria-label={webMessage('web.GeneralRulesEditor.e10632195b32')} type="checkbox" checked={(value as ApplicationSettings['preferences']).roadContinuousRendering===true} onChange={event=>patch({...value as ApplicationSettings['preferences'],roadContinuousRendering:event.target.checked} as unknown as FormValue)}/>{webMessage('web.GeneralRulesEditor.e10632195b32')}</HelpLabel><p className="mt-1 text-xs">{webMessage('web.GeneralRulesEditor.60491adf1d6f')}</p></fieldset>:null}{config.contractRevision>=18?<fieldset className="cm-panel mt-3"><legend>{webMessage('web.GeneralRulesEditor.3c6bef8f4da8')}</legend>{(['allowUpload','allowExternalLink'] as const).map((field,index)=><HelpLabel context="PictureControls" key={field}><input type="checkbox" checked={(value as ApplicationSettings['preferences']).pictureControls?.[field]!==false} onChange={event=>patch({...value as ApplicationSettings['preferences'],pictureControls:{allowUpload:true,allowExternalLink:true,...(value as ApplicationSettings['preferences']).pictureControls,[field]:event.target.checked}} as unknown as FormValue)}/>{['是否允许上传图片','是否允许选择图片链接'][index]}</HelpLabel>)}</fieldset>:null}{config.contractRevision>=22?<AuditDefaultsEditor value={value as ApplicationSettings['preferences']} onChange={next=>patch(next as unknown as FormValue)}/>:null}{(value as ApplicationSettings['preferences']).railwayRoles?<SharedRailwayRolesEditor config={config} value={(value as ApplicationSettings['preferences']).railwayRoles!} onChange={railwayRoles=>patch({...value as ApplicationSettings['preferences'],railwayRoles} as unknown as FormValue)}/>:null}</>:key==='review'&&config.contractRevision>=22?<AuditReviewSettingsEditor value={value as ApplicationSettings['review']} onChange={next=>patch(next as unknown as FormValue)}/>:key==='buttons'&&config.contractRevision>=11?<LayerButtonsEditor config={config} value={value as ApplicationSettings['buttons']} onChange={next=>patch(next as unknown as FormValue)}/>:key==='sources'&&isWorldGroups(value as ApplicationSources)?<ResourceGroupsEditor application={application} value={value as import('../core/project/applicationTypes').ApplicationWorldGroups} onChange={next=>patch(next as unknown as FormValue)}/>:key==='worlds'&&(isWorldGroups(effectiveSources)||(modern&&config.contractRevision>=21))?<ApplicationWorldsEditor worlds={value as ApplicationWorld[]} sources={effectiveSources} bindingsLocked={Boolean(drafts.sources)} onChange={next=>patch(next as unknown as FormValue)} onSourcesChange={(sources,worlds)=>onDraftsChange({...drafts,worlds:{baseline:draft.baseline,value:worlds??value,relatedSources:JSON.stringify(sources)===JSON.stringify(application.sources)?undefined:{baseline:draft.relatedSources?.baseline??JSON.stringify(application.sources),value:sources}}})}/>:<ParameterEditor field={key} path={key} value={value as unknown as FormValue} onChange={patch}/>}</div>:<p className="mt-2 text-xs text-slate-600">{help} {sourceLocked?webMessage('web.GeneralRulesEditor.e18d38e1e39a'):webMessage('web.GeneralRulesEditor.eba10c91c241')}</p>}
      {reports[key]?.length?<div role="alert" className="mt-2 space-y-1 text-xs text-red-700">{reports[key]!.map((message,index)=><p key={index}>{message}</p>)}</div>:reports[key]?<p className="mt-2 text-xs text-green-700">{webMessage('web.GeneralRulesEditor.8a2dbb93b9e5')}</p>:null}
    </section>;})}</div>
  </div>;
}
