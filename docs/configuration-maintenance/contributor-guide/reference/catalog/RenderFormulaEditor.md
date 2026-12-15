# RenderFormulaEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/RenderFormulaEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="renderformulaeditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L20

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L20](../../../../../src/configStudio/RenderFormulaEditor.tsx#L20) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-4e90e2064f47"></a>
## `条件 ${term.id} 前置关系` · select · L20

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L20](../../../../../src/configStudio/RenderFormulaEditor.tsx#L20) |
| 类型／读值／回退 | `select`；`term.relation` |
| 范围／单位／锁定 | `{"disabled": "Boolean(formula.manual)"}` |
| 选项／格式 | `[{"value": "AND", "label": "{index?'AND':'起始 AND'}"}, {"value": "OR", "label": "OR"}, {"value": "NOT", "label": "{index?'AND NOT':'NOT'}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>save({...formula,terms:formula.terms.map((t,i)=>i===index?{...t,relation:e.target.value as typeof t.relation}:t)})
```

</details>

<a id="renderformulaeditor-0be2cb53e7d0-1"></a>
## HelpControl · HelpControl · L21

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L21](../../../../../src/configStudio/RenderFormulaEditor.tsx#L21) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-d0af54c2ff61"></a>
## `条件 ${term.id} 字段` · select · L21

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L21](../../../../../src/configStudio/RenderFormulaEditor.tsx#L21) |
| 类型／读值／回退 | `select`；`condition.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "condition.field", "label": "待核验 {condition.field}"}, {"value": "f.key", "label": "{f.labels.zh\|\|f.key} （ {f.key} ）"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch(index,defaultCondition(fields.find(f=>f.key===e.target.value)))
```

</details>

<a id="renderformulaeditor-0be2cb53e7d0-2"></a>
## HelpControl · HelpControl · L22

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L22](../../../../../src/configStudio/RenderFormulaEditor.tsx#L22) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-bbf76c2341e2"></a>
## `条件 ${term.id} 比较` · select · L22

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L22](../../../../../src/configStudio/RenderFormulaEditor.tsx#L22) |
| 类型／读值／回退 | `select`；`operator` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "op", "label": "{title}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{const op=e.target.value as keyof typeof ops;patch(index,{kind:'fieldCompare',field:condition.field,operator:op,...(['present','empty'].includes(op)?{}:op==='in'||op==='notIn'?{values:[]}:{value:field?parseScalar(field,field.options?.[0]?.value??(scalarType(field)==='number'?'0':scalarType(field)==='boolean'?'false':'')):''})});}
```

</details>

<a id="renderformulaeditor-0be2cb53e7d0-3"></a>
## HelpControl · HelpControl · L23

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L23](../../../../../src/configStudio/RenderFormulaEditor.tsx#L23) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field?.options?.length；!['present','empty'].includes(operator)` |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-8fb21a34ffff"></a>
## `条件 ${term.id} 值` · select · L23

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L23](../../../../../src/configStudio/RenderFormulaEditor.tsx#L23) |
| 类型／读值／回退 | `select`；`multiple?list.map(String):String(scalar??'')` |
| 范围／单位／锁定 | `{"multiple": "multiple"}` |
| 选项／格式 | `[{"value": "o.value", "label": "{o.label.zh\|\|o.value} / {o.label.en} （ {o.value} ）"}]` |
| 分支／依赖 | `field?.options?.length；!['present','empty'].includes(operator)` |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch(index,{kind:'fieldCompare',field:condition.field,operator,...(multiple?{values:[...e.target.selectedOptions].map(o=>parseScalar(field,o.value))}:{value:parseScalar(field,e.target.value)})})
```

</details>

<a id="renderformulaeditor-0be2cb53e7d0-4"></a>
## HelpControl · HelpControl · L23

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L23](../../../../../src/configStudio/RenderFormulaEditor.tsx#L23) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field&&scalarType(field)==='boolean'&&!multiple；!(field?.options?.length)；!['present','empty'].includes(operator)` |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-13c9053dc7a7"></a>
## `条件 ${term.id} 值` · select · L23

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L23](../../../../../src/configStudio/RenderFormulaEditor.tsx#L23) |
| 类型／读值／回退 | `select`；`String(scalar)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "false", "label": "false"}, {"value": "true", "label": "true"}]` |
| 分支／依赖 | `field&&scalarType(field)==='boolean'&&!multiple；!(field?.options?.length)；!['present','empty'].includes(operator)` |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>setValue(e.target.value)
```

</details>

<a id="renderformulaeditor-0be2cb53e7d0-5"></a>
## HelpControl · HelpControl · L23

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L23](../../../../../src/configStudio/RenderFormulaEditor.tsx#L23) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(field&&scalarType(field)==='boolean'&&!multiple)；!(field?.options?.length)；!['present','empty'].includes(operator)` |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-17f69223e961"></a>
## `条件 ${term.id} 值` · input · L23

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L23](../../../../../src/configStudio/RenderFormulaEditor.tsx#L23) |
| 类型／读值／回退 | `field&&scalarType(field)==='number'&&!multiple?'number':'text'`；`multiple?list.join(', '):String(scalar??'')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(field&&scalarType(field)==='boolean'&&!multiple)；!(field?.options?.length)；!['present','empty'].includes(operator)` |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>setValue(e.target.value)
```

</details>

<a id="renderformulaeditor-c2e799506fd6"></a>
## 删除 {term.id} · button · L24

删除 {term.id}；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L24](../../../../../src/configStudio/RenderFormulaEditor.tsx#L24) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `formula.terms` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>save({...formula,terms:formula.terms.filter(t=>t.id!==term.id)})
```

</details>

<a id="renderformulaeditor-d7ae48c3bf58"></a>
## 添加条件行 · button · L26

添加条件行；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L26](../../../../../src/configStudio/RenderFormulaEditor.tsx#L26) |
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
()=>{const id='C'+(Math.max(0,...formula.terms.map(t=>Number(t.id.slice(1))))+1);save({...formula,terms:[...formula.terms,{id,relation:'AND',condition:defaultCondition(fields[0])}]});}
```

</details>

<a id="renderformulaeditor-f386a23254d6"></a>
## 手动组合公式（行连接关系暂停；排序保留编号，删除引用须修复公式） · input · L27

通过 AND、OR、NOT 和括号组合条件，优先级为 NOT→AND→OR。编号引用须存在；无比较值的存在／为空运算不需填写右值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L27](../../../../../src/configStudio/RenderFormulaEditor.tsx#L27) |
| 类型／读值／回退 | `checkbox`；`Boolean(formula.manual)` |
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
e=>save({...formula,manual:e.target.checked})
```

</details>

<a id="renderformulaeditor-0be2cb53e7d0-6"></a>
## HelpControl · HelpControl · L28

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L28](../../../../../src/configStudio/RenderFormulaEditor.tsx#L28) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-0815f6451a59"></a>
## 组合公式 · textarea · L28

通过 AND、OR、NOT 和括号组合条件，优先级为 NOT→AND→OR。编号引用须存在；无比较值的存在／为空运算不需填写右值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L28](../../../../../src/configStudio/RenderFormulaEditor.tsx#L28) |
| 类型／读值／回退 | `textarea`；`formula.expression` |
| 范围／单位／锁定 | `{"readOnly": "!formula.manual"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>save({...formula,manual:true,expression:e.target.value})
```

</details>

<a id="renderformulaeditor-a8c33478f431"></a>
## {token} · button · L29

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L29](../../../../../src/configStudio/RenderFormulaEditor.tsx#L29) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `['AND','OR','NOT','(',')',...formula.terms.map(t=&gt;t.id),...(formula.groups??[]).map(g=&gt;g.id)]` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>insert(token)
```

</details>

<a id="renderformulaeditor-706bea576946"></a>
## 命名条件组 {group.id} · summary · L30

展开／收起“命名条件组 {group.id}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L30](../../../../../src/configStudio/RenderFormulaEditor.tsx#L30) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(formula.groups??[])` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-0be2cb53e7d0-7"></a>
## HelpControl · HelpControl · L30

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L30](../../../../../src/configStudio/RenderFormulaEditor.tsx#L30) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(formula.groups??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-1ffa49edc669"></a>
## `条件组 ${group.id} 公式` · input · L30

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L30](../../../../../src/configStudio/RenderFormulaEditor.tsx#L30) |
| 类型／读值／回退 | `text`；`group.expression` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(formula.groups??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>save({...formula,groups:formula.groups!.map(g=>g.id===group.id?{...g,expression:e.target.value}:g)})
```

</details>

<a id="renderformulaeditor-bb3125951e85"></a>
## 删除组 · button · L30

删除组；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L30](../../../../../src/configStudio/RenderFormulaEditor.tsx#L30) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(formula.groups??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>save({...formula,groups:formula.groups!.filter(g=>g.id!==group.id)})
```

</details>

<a id="renderformulaeditor-09d283c94be4"></a>
## 添加命名条件组 · button · L31

添加命名条件组；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L31](../../../../../src/configStudio/RenderFormulaEditor.tsx#L31) |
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
()=>save({...formula,groups:[...(formula.groups??[]),{id:'G'+(Math.max(0,...(formula.groups??[]).map(g=>Number(g.id.slice(1))))+1),expression:formula.terms[0]?.id??''}]})
```

</details>

<a id="renderformulaeditor-6aa14f0954e7"></a>
## 记录条件预览 · summary · L33

展开／收起“记录条件预览”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L33](../../../../../src/configStudio/RenderFormulaEditor.tsx#L33) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-0be2cb53e7d0-8"></a>
## HelpControl · HelpControl · L33

编号条件通过 AND/OR/NOT 及括号组合；启用手动公式后行连接关系暂停，排序保留编号，删除引用后必须修复公式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L33](../../../../../src/configStudio/RenderFormulaEditor.tsx#L33) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderformulaeditor-032079275a09"></a>
## 条件预览记录 · textarea · L33

用临时 JSON 记录检查字段条件是否成立。预览数据不写入配置或要素，安全解析不执行脚本。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderFormulaEditor；[源码 L33](../../../../../src/configStudio/RenderFormulaEditor.tsx#L33) |
| 类型／读值／回退 | `textarea`；`sample` |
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
e=>setSample(e.target.value)
```

</details>
