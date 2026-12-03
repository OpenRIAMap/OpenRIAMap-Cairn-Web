import type { ConfigPackageV3, RenderRuleExtensions } from './types';
export function c25TextProblems(config:ConfigPackageV3):Array<{path:string;message:string}>{
  const issues:Array<{path:string;message:string}>=[];
  const inspect=(text:RenderRuleExtensions['labelText'],path:string)=>{
    if(!text)return;
    const present=text.adaptiveWrap!==undefined||text.minCharsPerLine!==undefined||text.align!==undefined;
    if(present&&config.contractRevision<25)issues.push({path,message:'空间自适应换行、每行最少字符数和多行对齐最低要求契约 c25。'});
    if(text.minCharsPerLine!==undefined&&(!Number.isSafeInteger(text.minCharsPerLine)||text.minCharsPerLine<0))issues.push({path:path+'/minCharsPerLine',message:'每行最少显示字符数必须为大于或等于 0 的整数。'});
    if(text.minCharsPerLine!==undefined&&text.maxChars!==undefined&&text.minCharsPerLine>text.maxChars)issues.push({path:path+'/minCharsPerLine',message:'每行最少字符数不能大于每行最多字符数。'});
  };
  for(const template of config.engine?.renderTemplates??[])inspect(template.modules.text.labelText,'config/engine/renderTemplates/'+template.id+'/modules/text/labelText');
  for(const node of config.nodes)for(const [geometry,profile]of Object.entries(node.geometryProfiles))if(profile)for(const rule of profile.zoomPriority.rules){
    const path=`config/nodes/${node.nodeId}/geometryProfiles/${geometry}/rules/${rule.id}`;
    inspect(rule.extensions?.labelText,path+'/extensions/labelText');inspect(rule.logic?.overrides.text?.labelText,path+'/logic/overrides/text/labelText');
    const template=config.engine?.renderTemplates?.find(row=>row.id===rule.logic?.templateId);
    const authored=rule.logic?.overrides.text?.labelText??rule.extensions?.labelText;
    if(authored?.minCharsPerLine!==undefined&&authored.maxChars===undefined)inspect({...template?.modules.text.labelText,...authored},path+'/logic/effective/text/labelText');
    for(const branch of rule.conditionalOverrides??[])inspect(branch.extensions?.labelText,path+'/conditionalOverrides/'+branch.id+'/extensions/labelText');
  }
  return issues;
}
