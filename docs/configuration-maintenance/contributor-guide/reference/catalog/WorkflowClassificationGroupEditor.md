# WorkflowClassificationGroupEditor：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="workflowclassificationgroupeditor-5f0c1c22e858"></a>
## 分类 {index+1} · {row.mode==='self'?'指定分类本身':'指定分类下所有末端分类'} · {classificationPathKey(row.path)\|\|'未指定'} · summary · L11

展开／收起“分类 {index+1} · {row.mode==='self'?'指定分类本身':'指定分类下所有末端分类'} · {classificationPathKey(row.path)||'”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L11](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L11) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowclassificationgroupeditor-3f170314797d"></a>
## 分类指定方式 '+(index+1) · select · L11

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L11](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L11) |
| 类型／读值／回退 | `select`；`row.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "self", "label": "指定分类本身"}, {"value": "leafDescendants", "label": "指定分类下所有末端分类"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{if(row.condition==='exclude'&&e.target.value==='self'&&!window.confirm('切换后此行将成为精确纳入项，不再是排除范围。'))return;change(rows.map(item=>item.id===row.id?{...item,mode:e.target.value as WorkflowClassificationSelector['mode'],condition:e.target.value==='self'?undefined:'include'}:item));}
```

</details>

<a id="workflowclassificationgroupeditor-50c26022e48b"></a>
## 条件 · select · L11

设置此旧格式规则适用的缩放或字段条件。较新契约使用必填 Zoom 和非分类字段组合，旧条件需迁移后再保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L11](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L11) |
| 类型／读值／回退 | `select`；`row.condition??'include'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "include", "label": "+"}, {"value": "exclude", "label": "−"}]` |
| 分支／依赖 | `config.contractRevision&gt;=18&&row.mode==='leafDescendants'` |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change(rows.map(item=>item.id===row.id?{...item,condition:event.target.value as 'include'|'exclude'}:item))
```

</details>

<a id="workflowclassificationgroupeditor-bb59670606a6"></a>
## 分类 '+(index+1) · CategoryPathPicker · L11

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L11](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L11) |
| 类型／读值／回退 | `CategoryPathPicker`；`row.path` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
path=>change(rows.map(item=>item.id===row.id?{...item,path}:item))
```

</details>

<a id="workflowclassificationgroupeditor-be89ea12256f"></a>
## 删除分类 · button · L11

删除分类；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L11](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L11) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>change(rows.filter(item=>item.id!==row.id))
```

</details>

<a id="workflowclassificationgroupeditor-6b872d376cc4"></a>
## 添加分类 · button · L12

添加分类；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L12](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L12) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{const row:WorkflowClassificationSelector={id:output.id+'-selector-'+crypto.randomUUID(),mode:'self',path:{class:''}};change([...rows,row]);openAddedSetting('selector:'+output.id+':'+row.id);}
```

</details>

<a id="workflowclassificationgroupeditor-aa52471ea295"></a>
## 此绘制页固定类型 · select · L13

本分类组共用一个点、线或面类型；仅可选择启用此类型的候选分类。每次运行只生成当前所选分类的一条记录，不为每条分类设置新增绘制页。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L13](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L13) |
| 类型／读值／回退 | `select`；`output.geometry.selected` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "Point", "label": "点"}, {"value": "LineString", "label": "线"}, {"value": "Polygon", "label": "面"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...output,geometry:{selected:e.target.value as GeometryKind}})
```

</details>

<a id="workflowclassificationgroupeditor-f33fc2569752"></a>
## 分类组有效候选 · {result.paths.length} 项 · summary · L14

展开／收起“分类组有效候选 · {result.paths.length} 项”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowClassificationGroupEditor；[源码 L14](../../../../../src/configStudio/WorkflowClassificationGroupEditor.tsx#L14) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |
