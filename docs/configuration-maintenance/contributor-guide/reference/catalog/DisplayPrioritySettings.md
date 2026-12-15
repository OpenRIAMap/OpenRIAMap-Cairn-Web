# DisplayPrioritySettings：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/DisplayPrioritySettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="displayprioritysettings-0aa8eab0b3f8"></a>
## 显示权重合成与边界 · summary · L7

展开／收起“显示权重合成与边界”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | DisplayPrioritySettings；[源码 L7](../../../../../src/configStudio/DisplayPrioritySettings.tsx#L7) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="displayprioritysettings-0da8a482b597"></a>
## 合成 · select · L8

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | DisplayPrioritySettings；[源码 L8](../../../../../src/configStudio/DisplayPrioritySettings.tsx#L8) |
| 类型／读值／回退 | `select`；`priority.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "add", "label": "基础权重 + 指标"}, {"value": "replace", "label": "指标替代基础权重"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, priority: { ...priority, mode: e.target.value as typeof priority.mode } })
```

</details>

<a id="displayprioritysettings-4810804ef48b"></a>
## 显示权重指标 · select · L9

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | DisplayPrioritySettings；[源码 L9](../../../../../src/configStudio/DisplayPrioritySettings.tsx#L9) |
| 类型／读值／回退 | `select`；`metric?.kind ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "仅基础权重"}, {"value": "{kind}", "label": "{kind}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, priority: { ...priority, metric: e.target.value ? { kind: e.target.value as NonNullable<typeof metric>['kind'], multiplier: 1, rounding: 'floor' } : undefined } })
```

</details>

<a id="displayprioritysettings-1e7609c663ba"></a>
## {({multiplier:'指标倍率',divisor:'指标除数',min:'指标下限',max:'指标上限'})[key]} · input · L10

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | DisplayPrioritySettings；[源码 L10](../../../../../src/configStudio/DisplayPrioritySettings.tsx#L10) |
| 类型／读值／回退 | `number`；`metric[key] ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `metric` |
| 重复行／动态项来源 | `(['multiplier','divisor','min','max'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, priority: { ...priority, metric: { ...metric, [key]: e.target.value === '' ? key === 'multiplier' ? 1 : undefined : Number(e.target.value) } } })
```

</details>

<a id="displayprioritysettings-06732250c93e"></a>
## 取整 · select · L10

选择保持小数、向下取整、四舍五入或向上取整，用于控制指标最终贡献；不修改原字段值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | DisplayPrioritySettings；[源码 L10](../../../../../src/configStudio/DisplayPrioritySettings.tsx#L10) |
| 类型／读值／回退 | `select`；`metric.rounding` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `metric` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, priority: { ...priority, metric: { ...metric, rounding: e.target.value as typeof metric.rounding } } })
```

</details>

<a id="displayprioritysettings-7badb098adce"></a>
## 指标字段 · select · L10

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | DisplayPrioritySettings；[源码 L10](../../../../../src/configStudio/DisplayPrioritySettings.tsx#L10) |
| 类型／读值／回退 | `select`；`metric.field ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择字段"}, {"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `metric.kind === 'field'；metric` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, priority: { ...priority, metric: { ...metric, field: e.target.value } } })
```

</details>
