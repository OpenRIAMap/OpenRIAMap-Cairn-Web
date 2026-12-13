import type {ConfigPackageV3} from './types';
import {reconcileWorkflowLayout} from './workflowLayout';

/** Narrow authoring patch on the latest formal c27, not a replay of migration. */
export function buildRailUsabilityConfiguration(source:ConfigPackageV3):ConfigPackageV3{
  if(source.contractRevision!==27)throw Error('本轮配置补丁需要当前c27基线。');
  const config=structuredClone(source),plf=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='PLF'&&!n.path.skind);
  const fields=plf?.fields.find(f=>f.key==='lines')?.valueSchema?.items?.properties;
  if(!fields)throw Error('缺少当前PLF经行运行线声明。');
  for(const [key,label]of Object.entries({ID:'运行线 ID',Avaliable:'可使用性',Overtaking:'越行',getin:'可上车',getout:'可下车',NextOT:'下一站越行'})){
    const field=fields[key];if(!field)throw Error('缺少经行运行线字段：'+key);
    field.labels={...field.labels,zh:label,en:field.labels?.en??''};
    if(field.type==='boolean')field.input='toggle';
  }
  const owner=config.workflows.find(w=>w.external?.componentKey==='stationWorkflow');
  const id=owner?.external?.roleBindings?.find(b=>b.role==='platform')?.captureWorkflowId;
  const workflow=config.workflows.find(w=>w.id===id);if(!workflow)throw Error('缺少当前站台采集定义。');
  for(const step of workflow.steps){
    if(!step.controls)continue;
    step.controls=step.controls.filter(c=>c.slot!=='CAP_MANUAL_ID');
    const suffix=step.controls.find(c=>c.slot==='CAP_SUFFIX');
    if(suffix){suffix.label={zh:'自定义站台后缀',en:''};suffix.required=true;suffix.when={token:'CAP_MANUAL_MODE',operator:'equals',value:true};suffix.valueNormalization='trim';}
    if(step.kind==='form')Object.assign(step,reconcileWorkflowLayout(step));
  }
  const standard=workflow.outputs[0].assignments.find(a=>a.target==='ID'&&a.when?.value===false);
  const manual=workflow.outputs[0].assignments.find(a=>a.target==='ID'&&a.when?.value===true);
  if(!standard||!manual)throw Error('站台ID组装定义不完整。');
  manual.expression=standard.expression;
  config.revision=source.revision+1;
  return config;
}
