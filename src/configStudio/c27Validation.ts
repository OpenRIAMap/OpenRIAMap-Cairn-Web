import type {ConfigPackageV3} from './types';
import {EXTERNAL_ROLES} from './externalCapabilities';
import {externalRolePaths,expandBindingGroup} from './externalBindings';
import {classificationPathKey} from './runtime';

export function c27ConfigurationProblems(config:ConfigPackageV3):Array<{path:string;message:string}> {
  const issues:Array<{path:string;message:string}>=[];
  for(const node of config.nodes)if(node.card?.mode==='fields')for(const item of node.card.items){
    const mode=item.capsules?.deduplication;if(!mode)continue;
    const path=`config/nodes/${node.nodeId}/card/${item.id}/capsules/deduplication`;
    if(config.contractRevision<27)issues.push({path,message:'通用/固定结构去重需要c27。'});
    if(mode.mode==='fixed'&&(!mode.structures.length||mode.structures.some(s=>!s.trim())||new Set(mode.structures).size!==mode.structures.length))issues.push({path,message:'固定结构需要非空且不重复的字面结构条目。'});
  }
  for(const workflow of config.workflows)for(const binding of workflow.external?.roleBindings??[]){
    if(!binding.captureWorkflowId)continue;
    const path=`config/workflows/${workflow.id}/external/roleBindings/${binding.role}/captureWorkflowId`;
    const capture=config.workflows.find(w=>w.id===binding.captureWorkflowId);
    if(config.contractRevision<27)issues.push({path,message:'独立采集表单绑定需要c27。'});
    if(!capture||capture.mode!=='composed'||capture.outputs.length!==1||capture.editor?.enabled)issues.push({path,message:'采集表单须指向有效的单输出组合采集工作流，不能借用再编辑方案。'});
    else try{
      const rolePaths=new Set(externalRolePaths(config,workflow,binding.role).map(classificationPathKey));
      const output=capture.outputs[0],paths=output.classificationGroup?expandBindingGroup(config,output.classificationGroup,output.geometry.selected):output.classification?[output.classification]:[];
      if(capture.outputs[0].geometry.selected!==EXTERNAL_ROLES[binding.role].geometry||!paths.length||paths.some(p=>!rolePaths.has(classificationPathKey(p))))issues.push({path,message:'采集表单的分类和几何必须属于绑定角色的实际输出范围。'});
    }catch{issues.push({path,message:'采集表单或角色的输出范围无效。'});}
  }
  for(const workflow of config.workflows)if(workflow.external?.roleBindings?.some(b=>b.captureWorkflowId)){
    const supported=['displayLine','railLine','stationArea','platformFootprint','platform','stationBuilding','stationBuildingPoint'];
    if(workflow.external.roleBindings.some(b=>supported.includes(b.role)&&!b.captureWorkflowId))issues.push({path:`config/workflows/${workflow.id}/external/roleBindings`,message:'启用独立采集时，本组件的相关输出角色都须绑定采集表单。'});
  }
  return issues;
}
