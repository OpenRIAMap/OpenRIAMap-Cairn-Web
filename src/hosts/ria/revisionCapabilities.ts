import type {ConfigPackageV3} from '../../configStudio/types';
type Client='web'|'xaero'|'rail'|'form';
const controls=new Set(['toggle','table','textarea','select','featureSearch','classificationPicker','tagsExtensions','json','group','dataset','number','text']);
export function revisionCapabilities(c:ConfigPackageV3,host:Client,world:string,flowId?:string,contextRef?:string,taskRef?:string,missing:string[]=[]){
 const reasons:string[]=[];
 const list=c.application?.workflowAvailability?.[world];
 if(c.projectId!=='openriamap-ria'||!Number.isSafeInteger(c.revision)||![27,28].includes(c.contractRevision))reasons.push('项目或契约不兼容');
 if(!c.application?.worlds.some(x=>x.id===world&&x.enabled)||!Array.isArray(list))reasons.push('世界不可用');
 const shared=reasons.length===0;
 const task=c.workflows?.find(x=>x.id===flowId);
 if(flowId&&(!task||!list?.includes(flowId)))reasons.push('流程不可用');
 const external=task?.external?.componentKey;
 const railway=external==='railwayWorkflow';
 if(host==='rail'&&(!railway||!task?.external?.roleBindings?.length))reasons.push('铁路角色不可用');
 if(task?.mode==='external'&&(!external||!['railwayWorkflow','stationWorkflow','tradePointWorkflow','tradePointEditor'].includes(external)||
   (host==='form'&&!railway)))reasons.push('缺少专用实现');
 if(task?.steps.some(step=>step.controls?.some(control=>!controls.has(control.kind))))reasons.push('含未支持控件');
 if(taskRef&&taskRef!==contextRef)reasons.push('原任务仍需原修订');
 reasons.push(...missing);
 const canEdit=shared&&!!task&&!reasons.length;
 const partOnly=host==='rail'||(host==='form'&&railway);
 return {projectId:c.projectId,revision:c.revision,contract:c.contractRevision,world,host,
   browse:shared&&['web','xaero'].includes(host)&&!missing.length,edit:canEdit,resume:canEdit&&!!taskRef,
   assemble:canEdit&&!partOnly,part:canEdit&&railway,needsServer:true,reasons};
}
