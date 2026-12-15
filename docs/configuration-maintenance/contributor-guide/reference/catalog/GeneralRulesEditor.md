# GeneralRulesEditor：逐控件参考

[所属区域](../controls/02-general-rules.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/GeneralRulesEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="generalruleseditor-40eca515dcfc"></a>
## 整包核验 · button · L30

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L30](../../../../../src/configStudio/GeneralRulesEditor.tsx#L30) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
onValidate
```

</details>

<a id="generalruleseditor-9dc5a3976d3e"></a>
## 读取/编辑 · button · L35

按本区域的读取、草稿、核验与保存流程执行该动作，先处理未完成改动。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L35](../../../../../src/configStudio/GeneralRulesEditor.tsx#L35) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "Boolean(draft)\|\|busy\|\|sourceLocked"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{let value=structuredClone(application[key]);if(key==='buttons'){const buttons=value as ApplicationSettings['buttons'];buttons.items=buttons.items.map(item=>({...item,behavior:{exclusiveWith:[],exclusiveGroup:'',linkedButtons:[],disableWhenEnabled:[],enableWhenEnabled:[],persistState:true,...item.behavior},criteria:config.contractRevision>=11?item.criteria:{classCode:[],kind:[],skind:[],skind2:[],...item.criteria}}));}onDraftsChange({...drafts,[key]:{baseline:JSON.stringify(application[key]),value}});}
```

</details>

<a id="generalruleseditor-fdd582ad1223"></a>
## 核验 · button · L36

按本区域的读取、草稿、核验与保存流程执行该动作，先处理未完成改动。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L36](../../../../../src/configStudio/GeneralRulesEditor.tsx#L36) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!draft\|\|busy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setReports({...reports,[key]:validateStudioModule({...config,application:{...application,[key]:value,...(draft?.relatedSources?{sources:draft.relatedSources.value}:{})}},[],isolated?['application/'+key,...(draft?.relatedSources?['application/sources']:[])]:undefined).issues.filter(issue=>issue.path.startsWith('application/')).map(issue=>`${issue.path}：${issue.message}`)})
```

</details>

<a id="generalruleseditor-403276cc06ec"></a>
## 保存 · button · L37

按本区域的读取、草稿、核验与保存流程执行该动作，先处理未完成改动。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L37](../../../../../src/configStudio/GeneralRulesEditor.tsx#L37) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!draft\|\|busy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
async()=>{if(!draft)return;setBusy(true);try{const okay=await onSave(key,value,draft.baseline,draft.relatedSources);if(okay){const next={...drafts};delete next[key];onDraftsChange(next);setReports({...reports,[key]:[]});}}finally{setBusy(false);}}
```

</details>

<a id="generalruleseditor-6cc558e5dc6d"></a>
## 放弃草稿 · button · L38

按本区域的读取、草稿、核验与保存流程执行该动作，先处理未完成改动。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L38](../../../../../src/configStudio/GeneralRulesEditor.tsx#L38) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!draft\|\|busy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{const next={...drafts};delete next[key];onDraftsChange(next);setReports({...reports,[key]:[]});}
```

</details>

<a id="generalruleseditor-430879625b44"></a>
## button.names[application.preferences.language] · ToolIconButton · L40

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L40](../../../../../src/configStudio/GeneralRulesEditor.tsx#L40) |
| 类型／读值／回退 | `ToolIconButton`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `key==='buttons'` |
| 重复行／动态项来源 | `(value as ApplicationSettings['buttons']).items；sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setSimulated(current=>transitionApplicationButtons(current,button.id,value as ApplicationSettings['buttons']))
```

</details>

<a id="generalruleseditor-6858a2de99ce"></a>
## {label} · input · L43

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L43](../../../../../src/configStudio/GeneralRulesEditor.tsx#L43) |
| 类型／读值／回退 | `number`；`(value as ApplicationSettings['externalLayers'])?.[layer]??C19_EXTERNAL_LAYERS[layer]` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `key==='externalLayers'；draft` |
| 重复行／动态项来源 | `([ ['path','普通线／面'],['highlightPath','高亮线／面'],['point','普通点／图标／图片'],['topPoint','顶层点符号'],['featureLabel','正式要素 Label'],['playerAvatar','玩家头像'],['playerTooltip','玩家悬停提示'] ] as const)；sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch({...C19_EXTERNAL_LAYERS,...value as ApplicationSettings['externalLayers'],[layer]:e.target.value===''?undefined:Number(e.target.value)} as unknown as FormValue)
```

</details>

<a id="generalruleseditor-c51b2f69bd04"></a>
## 关于 · RichTextEditor · L43

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L43](../../../../../src/configStudio/GeneralRulesEditor.tsx#L43) |
| 类型／读值／回退 | `RichTextEditor`；`value as RichTextDocument` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `key==='about'；!(key==='announcements')；!(key==='externalLayers')；draft` |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>patch(next as unknown as FormValue)
```

</details>

<a id="generalruleseditor-9f8d834b1560"></a>
## {...(value as ApplicationSettings['preferences']),railwayRoles:undefined,pictureControls:undefined,auditCalculationDefaults:undefined,roadContinuousRendering:undefined} as unknown  · ParameterEditor · L43

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L43](../../../../../src/configStudio/GeneralRulesEditor.tsx#L43) |
| 类型／读值／回退 | `ParameterEditor`；`{...(value as ApplicationSettings['preferences']),railwayRoles:undefined,pictureControls:undefined,auditCalculationDefaults:undefined,roadContinuousRendering:undefined} as unknown as FormValue` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `key==='preferences'&&config.contractRevision&gt;=13；!(key==='navigation'&&value)；!(key==='about')；!(key==='announcements')；!(key==='externalLayers')；draft` |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>patch({...next as object,railwayRoles:(value as ApplicationSettings['preferences']).railwayRoles,pictureControls:(value as ApplicationSettings['preferences']).pictureControls,auditCalculationDefaults:(value as ApplicationSettings['preferences']).auditCalculationDefaults,roadContinuousRendering:(value as ApplicationSettings['preferences']).roadContinuousRendering} as FormValue)
```

</details>

<a id="generalruleseditor-63113b6aa5d7"></a>
## 道路连续显示 · input · L43

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RoadContinuousRendering；[源码 L43](../../../../../src/configStudio/GeneralRulesEditor.tsx#L43) |
| 类型／读值／回退 | `checkbox`；`(value as ApplicationSettings['preferences']).roadContinuousRendering===true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=24；key==='preferences'&&config.contractRevision&gt;=13；!(key==='navigation'&&value)；!(key==='about')；!(key==='announcements')；!(key==='externalLayers')；draft` |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({...value as ApplicationSettings['preferences'],roadContinuousRendering:event.target.checked} as unknown as FormValue)
```

</details>

<a id="generalruleseditor-8ed45286d589"></a>
## {['是否允许上传图片','是否允许选择图片链接'][index]} · input · L43

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PictureControls；[源码 L43](../../../../../src/configStudio/GeneralRulesEditor.tsx#L43) |
| 类型／读值／回退 | `checkbox`；`(value as ApplicationSettings['preferences']).pictureControls?.[field]!==false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=18；key==='preferences'&&config.contractRevision&gt;=13；!(key==='navigation'&&value)；!(key==='about')；!(key==='announcements')；!(key==='externalLayers')；draft` |
| 重复行／动态项来源 | `(['allowUpload','allowExternalLink'] as const)；sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({...value as ApplicationSettings['preferences'],pictureControls:{allowUpload:true,allowExternalLink:true,...(value as ApplicationSettings['preferences']).pictureControls,[field]:event.target.checked}} as unknown as FormValue)
```

</details>

<a id="generalruleseditor-e22918fcf65f"></a>
## value as unknown as FormValue · ParameterEditor · L43

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralRulesEditor；[源码 L43](../../../../../src/configStudio/GeneralRulesEditor.tsx#L43) |
| 类型／读值／回退 | `ParameterEditor`；`value as unknown as FormValue` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(key==='worlds'&&isWorldGroups(effectiveSources))；!(key==='sources'&&isWorldGroups(value as ApplicationSources))；!(key==='buttons'&&config.contractRevision&gt;=11)；!(key==='review'&&config.contractRevision&gt;=22)；!(key==='preferences'&&config.contractRevision&gt;=13)；!(key==='navigation'&&value)；!(key==='about')；!(key==='announcements')；!(key==='externalLayers')；draft` |
| 重复行／动态项来源 | `sections.filter(([key])=&gt;key==='titles'?config.contractRevision&gt;=21:key==='externalLayers'?config.contractRevision&gt;=19:(key!=='navigation'\|\|config.contractRevision&gt;=13)&&(!['announcements','about','workflowAvailability'].includes(key)\|\|config.contractRevision&gt;=18))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
patch
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### sections
```tsx
[['titles','标题和标签页名','分别设置地图页标题和浏览器标签页名称。'],['worlds','世界与地图','定义世界身份、中心、注册投影参数、瓦片和逻辑缩放映射。'],['buttons','图层按钮','预览按钮的实际样式，使用 ↑↓ 排序；设置分类过滤、世界默认值、互斥和联动。'],['sources','数据仓库与来源','配置现役正式发布数据与独立媒体来源；切换仍需显式应用，不自动混用镜像版本。'],['modules','模块开关与接口','控制现有模块入口和加载方式；测绘、测量、审核通过同一个工作区生命周期处理切换。'],['review','审核配置','配置同源 Cookie 审核协议的公开路径。禁用或空接口不会发出请求；服务端凭据仅保留引用名。'],['navigation','路径规划设置','微调现有算法的参数和参与范围；共享铁路角色在其他应用设置中定义。'],['announcements','公告设置','地图完成数据加载后显示；每个公告使用独立编号。'],['about','关于设置','整体控制关于面板正文及其链接。'],['externalLayers','外部层级设置','设置几何、正式 Label 与玩家的外部绘制层级。'],['preferences','其他应用设置','编辑语言、搜索数量与延迟、地图交互和工具栏显示。英文空值保持为空。']]
```
