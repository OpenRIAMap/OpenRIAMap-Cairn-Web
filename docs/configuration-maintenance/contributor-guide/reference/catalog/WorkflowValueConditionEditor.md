# WorkflowValueConditionEditor：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

从已经可得的槽位读取空／存在／等于／属于和组合条件。false、0 是有值，比较保持类型；未来页值不能提前使用，编辑用途允许条件另受资格限制。

<a id="workflowvalueconditioneditor-42924b24b3b1"></a>
## {title} · summary · L6

展开／收起“{title}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowvalueconditioneditor-86a2d2e89e60"></a>
## 启用条件 · input · L6

开启后按先前槽位或字段条件决定模块是否执行。关闭表示无条件执行；不能引用尚未获得的输入。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `checkbox`；`Boolean(value)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange(e.target.checked?{token:tokens[0]??'',operator:'present'}:undefined)
```

</details>

<a id="workflowvalueconditioneditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L6

本项用于“HelpControl”。从已经可得的槽位读取空／存在／等于／属于和组合条件。false、0 是有值，比较保持类型；未来页值不能提前使用，编辑用途允许条件另受资格限制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowvalueconditioneditor-377972637125"></a>
## 条件组合方式 · select · L6

全部表示 AND，任意表示 OR，否定表示 NOT。组合内只读取先前已获得的槽位，不能引用未来输入。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `select`；`group?value.all?'all':'any':'single'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "single", "label": "单个条件"}, {"value": "all", "label": "全部满足"}, {"value": "any", "label": "任意满足"}]` |
| 分支／依赖 | `value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange(e.target.value==='single'?group?.[0]??value:{token:'',operator:'present',[e.target.value]:group??[value]})
```

</details>

<a id="workflowvalueconditioneditor-04a1768d44cf"></a>
## 删除条件 · button · L6

删除条件；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group；value` |
| 重复行／动态项来源 | `group` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...value,[value.all?'all':'any']:group.filter((_,i)=>i!==index)})
```

</details>

<a id="workflowvalueconditioneditor-b170dfb1044b"></a>
## 添加条件 · button · L6

添加条件；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...value,[value.all?'all':'any']:[...group,{token:tokens[0]??'',operator:'present'}]})
```

</details>

<a id="workflowvalueconditioneditor-e1ef0ed9a401"></a>
## 先前槽位 · input · L6

选择执行到此模块之前已经获得的输入槽位，作为条件判断来源。不能引用尚未采集或已失效的槽位。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `text`；`value.token` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(group)；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,token:e.target.value})
```

</details>

<a id="workflowvalueconditioneditor-fc355839ff6a"></a>
## 判断 · select · L6

通过 AND、OR、NOT 和括号组合条件，优先级为 NOT→AND→OR。编号引用须存在；无比较值的存在／为空运算不需填写右值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `select`；`value.operator` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "empty", "label": "为空"}, {"value": "present", "label": "有值"}, {"value": "equals", "label": "等于"}, {"value": "in", "label": "属于"}]` |
| 分支／依赖 | `!(group)；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,operator:e.target.value as WorkflowValueCondition['operator']})
```

</details>

<a id="workflowvalueconditioneditor-bec6aeda64d4"></a>
## 比较值 · select · L6

条件右侧与字段值比较的值，应符合字段类型。存在／为空等无值运算不需要填写右侧值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `select`；`typeof value.value==='number'?'number':typeof value.value==='boolean'?'boolean':'string'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "string", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "boolean", "label": "布尔"}]` |
| 分支／依赖 | `value.operator==='equals'；value.operator==='equals'\|\|value.operator==='in'；!(group)；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,value:e.target.value==='number'?Number(value.value??0):e.target.value==='boolean'?value.value===true||value.value==='true':String(value.value??'')})
```

</details>

<a id="workflowvalueconditioneditor-c29cfa43f291"></a>
## 比较值 · input · L6

条件右侧与字段值比较的值，应符合字段类型。存在／为空等无值运算不需要填写右侧值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `text`；`String(value.value??'')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.operator==='equals'；value.operator==='equals'\|\|value.operator==='in'；!(group)；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,value:typeof value.value==='number'?Number(e.target.value):typeof value.value==='boolean'?e.target.value==='true':e.target.value})
```

</details>

<a id="workflowvalueconditioneditor-1708f5187349"></a>
## 属于比较值类型 · select · L6

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `select`；`typeof value.values?.[0]==='number'?'number':typeof value.values?.[0]==='boolean'?'boolean':'string'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "string", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "boolean", "label": "布尔"}]` |
| 分支／依赖 | `!(value.operator==='equals')；value.operator==='equals'\|\|value.operator==='in'；!(group)；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,values:(value.values??['']).map(item=>e.target.value==='number'?Number(item):e.target.value==='boolean'?item===true||item==='true':String(item))})
```

</details>

<a id="workflowvalueconditioneditor-9b05b0beace6"></a>
## 比较值 · input · L6

条件右侧与字段值比较的值，应符合字段类型。存在／为空等无值运算不需要填写右侧值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowValueConditionEditor；[源码 L6](../../../../../src/configStudio/WorkflowValueConditionEditor.tsx#L6) |
| 类型／读值／回退 | `text`；`(value.values??[]).join(',')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(value.operator==='equals')；value.operator==='equals'\|\|value.operator==='in'；!(group)；value` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,values:e.target.value.split(',').map(item=>typeof value.values?.[0]==='number'?Number(item.trim()):typeof value.values?.[0]==='boolean'?item.trim()==='true':item.trim())})
```

</details>
