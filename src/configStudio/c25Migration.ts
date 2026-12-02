import type { ConfigPackageV3, GeometryKind, RenderRuleExtensions, ZoomPriorityRule } from './types';
import type { MigrationChange } from './contractMigration';
import type { C20RetirementSource } from './c20Migration';
type Text = NonNullable<RenderRuleExtensions['labelText']>;

function defaults(previous:Text|undefined,along:boolean,align:Text['align']):Text {
  if(along)return {...previous,maxChars:25,minCharsPerLine:0,maxLines:1,multiline:false,adaptiveWrap:false,align:previous?.align??align};
  return {...previous,maxChars:previous?.maxChars??10,maxLines:previous?.maxLines??3,
    multiline:previous?.multiline??true,adaptiveWrap:previous?.adaptiveWrap??true,
    minCharsPerLine:previous?.minCharsPerLine??Math.min(5,previous?.maxChars??10),align:previous?.align??align};
}
/** Whole packages and category fragments use the same render-only migration. */
export function migrateC25Text(source:C20RetirementSource,changes:MigrationChange[],context?:ConfigPackageV3):void {
  const templates=source.engine?.renderTemplates??source.renderDependencies?.templates??context?.engine?.renderTemplates??[];
  const report=(path:string,before:unknown,after:unknown)=>{if(JSON.stringify(before)!==JSON.stringify(after))changes.push({id:'c24-c25:'+path,kind:'converted',component:'render',path,
    message:'新增空间自适应换行和行内对齐；贴线文字使用 25／0／1 单行策略。',before,after});};
  for(const template of source.engine?.renderTemplates??source.renderDependencies?.templates??[]){
    const along=template.geometry==='LineString'&&template.modules.line.lineLabel?.mode==='strictOnLine';
    const align=template.geometry==='Polygon'&&!template.id.includes('symbol')?'center':'left';
    const before=template.modules.text.labelText;template.modules.text.labelText=defaults(before,along,align);
    report(`renderTemplates/${template.id}/modules/text/labelText`,before,template.modules.text.labelText);
  }
  const rule=(value:ZoomPriorityRule,geometry:GeometryKind,path:string)=>{
    const template=templates.find(row=>row.id===value.logic?.templateId);
    const mode=value.extensions?.lineLabel?.mode??value.logic?.overrides.line?.lineLabel?.mode??template?.modules.line.lineLabel?.mode;
    const along=geometry==='LineString'&&mode==='strictOnLine';
    const point=geometry==='Point'||value.representation==='point'||value.representation==='geometryWithPoint';
    const align=geometry==='Polygon'&&!point?'center':'left';
    const inherited={...template?.modules.text.labelText,...value.logic?.overrides.text?.labelText,...value.extensions?.labelText};
    const before=value.logic?value.logic.overrides.text?.labelText:value.extensions?.labelText;
    const text=defaults({...inherited,...before},along,align);
    // Templates/modules are the sole c19+ authority. Emitting legacy root
    // extensions would be editable-looking but rejected by full validation.
    if(before?.align===undefined)text.align=align;
    if(value.logic){value.logic={...value.logic,overrides:{...value.logic.overrides,text:{...value.logic.overrides.text,labelText:text}}};}
    else value.extensions={...value.extensions,labelText:text};
    report(path+(value.logic?'/logic/overrides/text/labelText':'/extensions/labelText'),before,text);
    for(const branch of value.conditionalOverrides??[]){
      const effective={...value,...branch,when:value.when,extensions:{...value.extensions,...branch.extensions,labelText:{...value.extensions?.labelText,...branch.extensions?.labelText,align:branch.extensions?.labelText?.align}},logic:value.logic,conditionalOverrides:undefined};
      rule(effective,geometry,path+'/conditionalOverrides/'+branch.id);
      branch.extensions=effective.extensions;
    }
  };
  for(const node of source.nodes??[])for(const [geometry,profile]of Object.entries(node.geometryProfiles))if(profile)
    for(const row of profile.zoomPriority.rules)rule(row,geometry as GeometryKind,`nodes/${node.nodeId}/geometryProfiles/${geometry}/rules/${row.id}`);
}
