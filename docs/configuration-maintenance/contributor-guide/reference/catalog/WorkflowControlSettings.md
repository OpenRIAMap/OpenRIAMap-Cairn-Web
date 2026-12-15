# WorkflowControlSettings：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowControlSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

当前输入的必填、默认存在开关、默认内容、英文名、提示、格式及保存值处理。隐藏／启用条件与输出 assignment 条件分开，默认值类型必须匹配目标字段。

<a id="workflowcontrolsettings-f91dcb88625d"></a>
## 填写设置 · summary · L17

展开／收起“填写设置”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L17](../../../../../src/configStudio/WorkflowControlSettings.tsx#L17) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowcontrolsettings-e51a55bfdb57"></a>
## 必填 · input · L17

开启后不允许缺少该值。字段定义用于记录校验，工作流控件用于采集输入校验；条件必填和控件启用条件分别设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L17](../../../../../src/configStudio/WorkflowControlSettings.tsx#L17) |
| 类型／读值／回退 | `checkbox`；`Boolean(value.required)` |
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
event => patch({ required: event.target.checked })
```

</details>

<a id="workflowcontrolsettings-82afcec4c372"></a>
## 使用默认值 · input · L19

开启后填写控件的初始值，关闭则保持未设置。默认值须符合保存类型，并属于当前有效下拉选项；0 和 false 都是有效值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L19](../../../../../src/configStudio/WorkflowControlSettings.tsx#L19) |
| 类型／读值／回退 | `checkbox`；`value.defaultValue !== undefined` |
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
event => patch({ defaultValue: event.target.checked ? value.kind === 'toggle' ? false : ['group','table'].includes(value.kind) ? [] : '' : undefined })
```

</details>

<a id="workflowcontrolsettings-8af73c66cddc"></a>
## 输入默认值 · input · L19

设置控件初次打开时的值。数字、布尔和下拉须符合真实保存类型，重复组使用数组；已有编辑记录优先回灌原值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L19](../../../../../src/configStudio/WorkflowControlSettings.tsx#L19) |
| 类型／读值／回退 | `text`；`defaultText` |
| 范围／单位／锁定 | `{"disabled": "value.defaultValue === undefined"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => setDefault(event.target.value)
```

</details>

<a id="workflowcontrolsettings-4424a865e1d9"></a>
## 英文显示名称 · input · L20

名称用于当前对象的界面展示，稳定 ID 和实际保存值分别设置。zh/en 至少保留一个有效名称；英文不会从中文自动填入。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L20](../../../../../src/configStudio/WorkflowControlSettings.tsx#L20) |
| 类型／读值／回退 | `text`；`value.label.en` |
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
event => patch({ label: { ...value.label, en: event.target.value } })
```

</details>

<a id="workflowcontrolsettings-e63f52576534"></a>
## 输入提示 · input · L21

这是空输入框内的提示文字，用来说明填写方法，不会作为字段内容保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L21](../../../../../src/configStudio/WorkflowControlSettings.tsx#L21) |
| 类型／读值／回退 | `text`；`value.placeholder ?? ''` |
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
event => patch({ placeholder: event.target.value })
```

</details>

<a id="workflowcontrolsettings-269ac51f3320"></a>
## 输入行数 · input · L22

设置多行文本或 JSON 控件的初始显示高度，以行数计；用户内容仍完整保存，不按此行数截断。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L22](../../../../../src/configStudio/WorkflowControlSettings.tsx#L22) |
| 类型／读值／回退 | `number`；`value.rows ?? 3` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.kind === 'textarea' \|\| value.kind === 'json'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => patch({ rows: Number(event.target.value) })
```

</details>

<a id="workflowcontrolsettings-9e777d4e2c3e"></a>
## 输入填写格式 · select · L23

设置此控件的填写格式。预填可以带入基础格式，之后可按当前工作流需要修改。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L23](../../../../../src/configStudio/WorkflowControlSettings.tsx#L23) |
| 类型／读值／回退 | `select`；`value.fieldFormat??'plain'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "plain", "label": "普通文字"}, {"value": "externalLink", "label": "外部链接"}, {"value": "boolean", "label": "是 / 否"}, {"value": "json", "label": "JSON 内容"}, {"value": "date", "label": "日期"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({fieldFormat:event.target.value as Settings['fieldFormat']})
```

</details>

<a id="workflowcontrolsettings-7dead7e7f153"></a>
## 选项保存值类型 · select · L24

定义下拉选中后实际保存的类型，与显示名称无关。数字和布尔必须与输出字段类型一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L24](../../../../../src/configStudio/WorkflowControlSettings.tsx#L24) |
| 类型／读值／回退 | `select`；`value.optionValueType??'string'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "string", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "boolean", "label": "布尔"}]` |
| 分支／依赖 | `value.kind==='select'&&!value.optionTable&&!value.optionsFieldRef&&!value.optionsTableId` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({optionValueType:event.target.value as Settings['optionValueType']})
```

</details>

<a id="workflowcontrolsettings-2b94078788de"></a>
## 保存值处理 · select · L25

保存前可保留原输入、去首尾空白、规范标识缩写或转为数值。处理后的值仍必须符合目标字段类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowControlSettings；[源码 L25](../../../../../src/configStudio/WorkflowControlSettings.tsx#L25) |
| 类型／读值／回退 | `select`；`value.valueNormalization ?? 'none'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "none", "label": "保留输入"}, {"value": "trim", "label": "去首尾空白"}, {"value": "abbr", "label": "标识缩写"}, {"value": "number", "label": "数值"}]` |
| 分支／依赖 | `!['number','toggle','json','group','table','dataset','runtimeValue','classificationPicker','tagsExtensions'].includes(value.kind)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...value, valueNormalization: event.target.value as WorkflowControl['valueNormalization'] })
```

</details>
