# CollisionMetricEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/CollisionMetricEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

Label 独立碰撞分数的固定／动态指标、合成及上下界，决定碰撞时谁优先保留；不是图形 zLevel，也不保证不受预算和可见性约束。

<a id="collisionmetriceditor-a382cde3e868"></a>
## Label 独立碰撞指标 · summary · L9

展开／收起“Label 独立碰撞指标”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CollisionMetricEditor；[源码 L9](../../../../../src/configStudio/CollisionMetricEditor.tsx#L9) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="collisionmetriceditor-2199b7b8bb13"></a>
## 保留导入 r5 的碰撞 / C 优先级联动 · input · L9

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CollisionMetricEditor；[源码 L9](../../../../../src/configStudio/CollisionMetricEditor.tsx#L9) |
| 类型／读值／回退 | `checkbox`；`label.collision.compatibility === 'r5DisplayPriority'` |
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
event => onChange({ ...rule, label: { ...label, collision: { ...label.collision, compatibility: event.target.checked ? 'r5DisplayPriority' : undefined } } })
```

</details>

<a id="collisionmetriceditor-1056858cb37e"></a>
## 指标 · select · L10

选择用于比较显示或碰撞优先级的指标，例如几何面积、长度、部件数或数值字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CollisionMetricEditor；[源码 L10](../../../../../src/configStudio/CollisionMetricEditor.tsx#L10) |
| 类型／读值／回退 | `select`；`metric?.kind ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "仅基础优先级"}, {"value": "{kind}", "label": "{kind}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => update(event.target.value ? { kind: event.target.value as NonNullable<RenderPriority['metric']>['kind'], multiplier: 1, rounding: 'floor' } : undefined)
```

</details>

<a id="collisionmetriceditor-f83551a4d0f3"></a>
## {({multiplier:'倍率',divisor:'除数',min:'指标下限',max:'指标上限'})[key]} · input · L11

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CollisionMetricEditor；[源码 L11](../../../../../src/configStudio/CollisionMetricEditor.tsx#L11) |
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
event => update({ ...metric, [key]: event.target.value === '' ? undefined : Number(event.target.value) })
```

</details>

<a id="collisionmetriceditor-ee0aaaa39b38"></a>
## 取整 · select · L12

选择保持小数、向下取整、四舍五入或向上取整，用于控制指标最终贡献；不修改原字段值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CollisionMetricEditor；[源码 L12](../../../../../src/configStudio/CollisionMetricEditor.tsx#L12) |
| 类型／读值／回退 | `select`；`metric.rounding` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{key}", "label": "{key}"}]` |
| 分支／依赖 | `metric` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => update({ ...metric, rounding: event.target.value as typeof metric.rounding })
```

</details>

<a id="collisionmetriceditor-07d4467dddb3"></a>
## 指标字段 · select · L13

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CollisionMetricEditor；[源码 L13](../../../../../src/configStudio/CollisionMetricEditor.tsx#L13) |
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
event => update({ ...metric, field: event.target.value })
```

</details>
