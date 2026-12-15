# WorkflowEditingSettings：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowEditingSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

启用编辑后检查三页单输出绘制资格、显式分类加减范围和受控回填。直接槽位赋值可识别，复杂表达式不能盲目逆推；保存后还需实际记录回填／修改验证。

<a id="workfloweditingsettings-f25792525fe1"></a>
## 在便捷测绘中可选 · input · L13

控制此工作流是否出现在便捷测绘列表。专供编辑的方案保持关闭，但仍可用于匹配要素的工作流式再编辑。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L13](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L13) |
| 类型／读值／回退 | `checkbox`；`workflow.quickMapping!==false&&!workflow.editor?.dedicated&&workflow.external?.purpose!=='edit'` |
| 范围／单位／锁定 | `{"disabled": "workflow.editor?.dedicated\|\|workflow.external?.purpose==='edit'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...workflow,quickMapping:e.target.checked})
```

</details>

<a id="workfloweditingsettings-a395173ed87d"></a>
## 编辑用标准工作流 · input · L13

开启时立即检查三页、单要素绘制、无额外绘制和无启用条件，并试验原记录回灌。失败会保留关闭状态并报告原因。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L13](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L13) |
| 类型／读值／回退 | `checkbox`；`Boolean(workflow.editor?.enabled)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>e.target.checked?enable():onChange({...workflow,editor:{...workflow.editor,enabled:false}})
```

</details>

<a id="workfloweditingsettings-392d0a51c0fa"></a>
## 受控回填映射（直接 slot 赋值自动识别） · summary · L15

展开／收起“受控回填映射（直接 slot 赋值自动识别）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workfloweditingsettings-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L15

本项用于“HelpControl”。启用编辑后检查三页单输出绘制资格、显式分类加减范围和受控回填。直接槽位赋值可识别，复杂表达式不能盲目逆推；保存后还需实际记录回填／修改验证。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | `(workflow.editor?.backfill??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workfloweditingsettings-11a9bc360462"></a>
## `回填槽位 ${index+1}` · select · L15

本项用于“`回填槽位 ${index+1}`”。启用编辑后检查三页单输出绘制资格、显式分类加减范围和受控回填。直接槽位赋值可识别，复杂表达式不能盲目逆推；保存后还需实际记录回填／修改验证。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `select`；`binding.slot` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择槽位"}, {"value": "c.slot", "label": "{c.slot} · {c.label.zh}"}]` |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | `(workflow.editor?.backfill??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...workflow,editor:{...workflow.editor,enabled:workflow.editor?.enabled??false,backfill:workflow.editor!.backfill!.map((b,i)=>i===index?{...b,slot:e.target.value}:b)}})
```

</details>

<a id="workfloweditingsettings-0be2cb53e7d0-1"></a>
## HelpControl · HelpControl · L15

本项用于“HelpControl”。启用编辑后检查三页单输出绘制资格、显式分类加减范围和受控回填。直接槽位赋值可识别，复杂表达式不能盲目逆推；保存后还需实际记录回填／修改验证。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | `(workflow.editor?.backfill??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workfloweditingsettings-8b74acecc41a"></a>
## `回填字段 ${index+1}` · input · L15

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `text`；`binding.target` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | `(workflow.editor?.backfill??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...workflow,editor:{...workflow.editor,enabled:workflow.editor?.enabled??false,backfill:workflow.editor!.backfill!.map((b,i)=>i===index?{...b,target:e.target.value}:b)}})
```

</details>

<a id="workfloweditingsettings-5c94ac20be26"></a>
## 删除映射 · button · L15

删除映射；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | `(workflow.editor?.backfill??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...workflow,editor:{...workflow.editor,enabled:workflow.editor?.enabled??false,backfill:workflow.editor!.backfill!.filter((_,i)=>i!==index)}})
```

</details>

<a id="workfloweditingsettings-56331f470264"></a>
## 添加回填映射 · button · L15

添加回填映射；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L15](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L15) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode==='composed'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...workflow,editor:{...workflow.editor,enabled:workflow.editor?.enabled??false,backfill:[...(workflow.editor?.backfill??[]),{slot:'',target:''}]}})
```

</details>

<a id="workfloweditingsettings-13591b68984d"></a>
## 关闭报告 · button · L16

本项用于“关闭报告”。启用编辑后检查三页单输出绘制资格、显式分类加减范围和受控回填。直接槽位赋值可识别，复杂表达式不能盲目逆推；保存后还需实际记录回填／修改验证。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowEditingSettings；[源码 L16](../../../../../src/configStudio/WorkflowEditingSettings.tsx#L16) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!test?.busy` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setTest(null)
```

</details>
