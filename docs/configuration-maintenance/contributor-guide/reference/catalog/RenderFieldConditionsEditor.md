# RenderFieldConditionsEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="renderfieldconditionseditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L13

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L13](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L13) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderfieldconditionseditor-b8bce7827821"></a>
## `条件组合方式 ${depth}` · select · L13

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L13](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L13) |
| 类型／读值／回退 | `select`；`value.op` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "all", "label": "全部满足 AND"}, {"value": "any", "label": "任一满足 OR"}, {"value": "not", "label": "否定 NOT"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => { const op = e.target.value as RenderFieldGroup['op']; onChange(op === 'not' ? { op, items: [value] } : { ...value, op }); }
```

</details>

<a id="renderfieldconditionseditor-0be2cb53e7d0-1"></a>
## HelpControl · HelpControl · L16

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L16](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L16) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderfieldconditionseditor-c12c9c9fbc0b"></a>
## 条件字段 · select · L16

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L16](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L16) |
| 类型／读值／回退 | `select`；`item.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "item.field", "label": "待核验路径： {item.field}"}, {"value": "field.key", "label": "{field.labels.zh \|\| field.key} （ {field.key} ）"}]` |
| 分支／依赖 | `!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => { const field = fields.find(field => field.key === e.target.value); replace(index, item.kind === 'fieldPresent' ? { ...item, field: e.target.value } : item.kind === 'fieldIn' ? { ...item, field: e.target.value, values: field?.options?.[0] ? [field.options[0].value] : [] } : { ...item, field: e.target.value, value: field?.options?.[0]?.value ?? '' }); }
```

</details>

<a id="renderfieldconditionseditor-0be2cb53e7d0-2"></a>
## HelpControl · HelpControl · L17

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L17](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L17) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderfieldconditionseditor-8346c329190e"></a>
## 字段条件操作 · select · L17

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L17](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L17) |
| 类型／读值／回退 | `select`；`item.kind` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "fieldEquals", "label": "等于保存值"}, {"value": "fieldIn", "label": "属于保存值列表"}, {"value": "fieldPresent", "label": "有值 / 无值"}]` |
| 分支／依赖 | `!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => replace(index, e.target.value === 'fieldPresent' ? { kind: 'fieldPresent', field: item.field, present: true } : e.target.value === 'fieldIn' ? { kind: 'fieldIn', field: item.field, values: [] } : { kind: 'fieldEquals', field: item.field, value: '' })
```

</details>

<a id="renderfieldconditionseditor-0be2cb53e7d0-3"></a>
## HelpControl · HelpControl · L18

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L18](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L18) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `item.kind === 'fieldPresent'；!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderfieldconditionseditor-1782f02ae44d"></a>
## 字段存在条件 · select · L18

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L18](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L18) |
| 类型／读值／回退 | `select`；`String(item.present)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "true", "label": "有非空值"}, {"value": "false", "label": "无值 / 空值"}]` |
| 分支／依赖 | `item.kind === 'fieldPresent'；!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => replace(index, { ...item, present: e.target.value === 'true' })
```

</details>

<a id="renderfieldconditionseditor-0be2cb53e7d0-4"></a>
## HelpControl · HelpControl · L19

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L19](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L19) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `fields.find(field =&gt; field.key === item.field)?.options?.length；!(item.kind === 'fieldPresent')；!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderfieldconditionseditor-6bea3b5fe727"></a>
## 字段条件保存值 · select · L19

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L19](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L19) |
| 类型／读值／回退 | `select`；`item.kind === 'fieldIn' ? item.values : item.value` |
| 范围／单位／锁定 | `{"multiple": "item.kind === 'fieldIn'"}` |
| 选项／格式 | `[{"value": "option.value", "label": "{option.label.zh \|\| option.value} （ {option.value} ）"}]` |
| 分支／依赖 | `fields.find(field =&gt; field.key === item.field)?.options?.length；!(item.kind === 'fieldPresent')；!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => replace(index, item.kind === 'fieldIn' ? { ...item, values: [...e.target.selectedOptions].map(option => option.value) } : { ...item, value: e.target.value })
```

</details>

<a id="renderfieldconditionseditor-0be2cb53e7d0-5"></a>
## HelpControl · HelpControl · L20

字段条件与必填 Zoom 同时成立才命中本规则，禁止使用分类字段。AND/OR/NOT 及括号可表达复杂关系，行号引用必须有效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L20](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L20) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(fields.find(field =&gt; field.key === item.field)?.options?.length)；!(item.kind === 'fieldPresent')；!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderfieldconditionseditor-b27e6ebc3c8c"></a>
## 字段条件保存值 · input · L20

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L20](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L20) |
| 类型／读值／回退 | `text`；`item.kind === 'fieldIn' ? item.values.join(', ') : item.value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(fields.find(field =&gt; field.key === item.field)?.options?.length)；!(item.kind === 'fieldPresent')；!(item.kind==='fieldCompare')；!('op' in item)` |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => replace(index, item.kind === 'fieldIn' ? { ...item, values: e.target.value.split(',').map(value => value.trim()).filter(Boolean) } : { ...item, value: e.target.value })
```

</details>

<a id="renderfieldconditionseditor-d0547dc313b5"></a>
## 删除条件 · button · L22

删除条件；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L22](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L22) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `value.items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...value, items: value.items.filter((_, i) => i !== index) })
```

</details>

<a id="renderfieldconditionseditor-dafd8c25d6c8"></a>
## 添加字段条件 · button · L24

添加字段条件；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L24](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L24) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.op !== 'not'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...value, items: [...value.items, leaf(fields)] })
```

</details>

<a id="renderfieldconditionseditor-bf84cdb023b8"></a>
## 添加组合 · button · L24

添加组合；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L24](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L24) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `depth &lt; 3；value.op !== 'not'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...value, items: [...value.items, { op: 'all', items: [leaf(fields)] }] })
```

</details>

<a id="renderfieldconditionseditor-0ffc43ca8ad5"></a>
## 启用字段组合条件（仅非分类字段） · input · L32

本规则同时满足必填 Zoom 范围和这些字段条件时生效。Class/Kind/SKind/SKind2 由分类树限定，不能重复加入。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFieldConditionsEditor；[源码 L32](../../../../../src/configStudio/RenderFieldConditionsEditor.tsx#L32) |
| 类型／读值／回退 | `checkbox`；`Boolean(value)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange(e.target.checked ? config.contractRevision>=9?{op:'all',items:[],formula:{expression:'C1',manual:false,terms:[{id:'C1',relation:'AND',condition:{kind:'fieldCompare',field:fields[0]?.key??'Name',operator:'present'}}]}}:{ op: 'all', items: [leaf(fields)] } : undefined)
```

</details>
