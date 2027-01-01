import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {resolveSettingHelp} from '../../src/configStudio/settingHelpCatalog';
import {AUDIT_PRICE_LABELS,AUDIT_ENDPOINT_LABELS} from '../../src/core/audit/auditSettings';
for(const title of [...Object.values(AUDIT_PRICE_LABELS),...Object.values(AUDIT_ENDPOINT_LABELS)]){const help=resolveSettingHelp(title,'AuditSettings');assert.equal(help.kind,'exact');assert(help.text.length>25);}
const sites=JSON.parse(fs.readFileSync('docs/90_roadmap-and-history/runtime-v32-postc-v11-20261015/help-control-sites.json','utf8')) as Array<{file:string;kind:string;title:string}>;
const settingContext=(file:string)=>path.posix.basename(file.replace(/\\/g,'/'),'.tsx');
for(const file of ['src\\configStudio\\LayerButtonsEditor.tsx','src/configStudio/LayerButtonsEditor.tsx']){
  assert.equal(settingContext(file),'LayerButtonsEditor','inventory paths must resolve on Windows and Linux');
  assert.equal(resolveSettingHelp('（ ）',settingContext(file)).kind,'semantic');
}
const missing=[...new Set(sites.filter(row=>row.title&&resolveSettingHelp(row.title,settingContext(row.file)).kind==='context').map(row=>`${settingContext(row.file)}/${row.title}`))];
assert.deepEqual(missing,[],'static setting sites must have semantic explanations');
const {inventory}=await import('./instrument-setting-help.mjs');assert.equal(inventory.length,0,'new controls need local help integration');
for(const [title,context] of [['symbol','ExtraRuleSettings'],['NE','RenderRuleExtensionsEditor'],['tags.custom','NodeFieldSettingsEditor'],['custom','LabelSourceEditor'],['1','GeneralParameterEditor:sources/github/sourceIds/0']]){const result=resolveSettingHelp(title,context);assert.notEqual(result.kind,'context');assert(result.text.length>25);assert(result.key.includes(title));}
for(const [title,context] of [['世界','ApplicationWorldSelect'],['普通表格格式','ConfigStudio'],...['列键','列名','类型','必填'].map(title=>[title,'TableDefinitionEditor']),...['所属分栏','分栏标题','初始展开'].map(title=>[title,'V3WorkflowEditor'])])assert.notEqual(resolveSettingHelp(title,context).kind,'context',`${context}/${title} needs specific c21 help`);
console.log(`setting-help: ${sites.length} static sites, dynamic field/event/direction semantics and new-control coverage passed`);
for(const [context,title] of [["StudioDesk", "检索分类"], ["FieldDeck", "字段列表行数"], ["FieldDeck", "筛选当前组字段"], ["MapSamples", "选样世界"], ["MapSamples", "筛选地图要素"], ["WorkflowDesk", "试填页面"], ["WorkflowLayoutEditor", "筛选控件定义"], ["WorkflowLayoutEditor", "移动 sample"], ["ApplicationWorldsEditor", "移动到位置 sample"], ["WorkflowWorldAssignment", "sample"]])assert.equal(resolveSettingHelp(title,context).kind,'exact',context+'/'+title);
