# LabelPlacementSettings：逐控件参考


首选优先候选补充：真实Point固定符号的非中心aroundAnchor自动路径，先检查标签位置及其X/Y，失败后才按数组顺序检查去重备选。列表缺少首选不会取消首选，空列表只检查首选；最多八个总位置，失败隐藏。历史缓存不能抢占首选，拖动冻结保留。工作台显示实际执行顺序与首选失败诊断，不写新c27字段、不重排正式配置；其他模式保持原语义。详见[权威显示说明](../../../05-display.md)。

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/LabelPlacementSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="labelplacementsettings-328b4695777c"></a>
## 候选位移方式 · select · L6

相对配置方向时，候选偏移加在既有标签位置上；围绕几何锚点时，候选从原始锚点独立计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelPlacementSettings；[源码 L6](../../../../../src/configStudio/LabelPlacementSettings.tsx#L6) |
| 类型／读值／回退 | `select`；`anchor.candidatePlacement ?? 'relativeToPlacement'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "relativeToPlacement", "label": "相对配置方向"}, {"value": "aroundAnchor", "label": "围绕几何锚点"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, extensions: { ...rule.extensions, anchor: { ...anchor, candidatePlacement: event.target.value as typeof anchor.candidatePlacement } } })
```

</details>

<a id="labelplacementsettings-a1406c6d3fb4"></a>
## 标签附加圆点 · input · L7

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelPlacementSettings；[源码 L7](../../../../../src/configStudio/LabelPlacementSettings.tsx#L7) |
| 类型／读值／回退 | `checkbox`；`Boolean(rule.label.withDot)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `allowDecoration && rule.label` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, label: { ...rule.label!, withDot: event.target.checked } })
```

</details>

<a id="labelplacementsettings-db4350241163"></a>
## 圆点布局 · select · L7

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelPlacementSettings；[源码 L7](../../../../../src/configStudio/LabelPlacementSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`rule.label.dotAnchorMode ?? 'inline'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "inline", "label": "标签内部"}, {"value": "anchorRight", "label": "锚点右侧"}]` |
| 分支／依赖 | `allowDecoration && rule.label` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, label: { ...rule.label!, dotAnchorMode: event.target.value as 'inline' | 'anchorRight' } })
```

</details>

<a id="labelplacementsettings-88a2eeeb05fc"></a>
## 粗体 · input · L8

为当前标签文字加粗，碰撞尺寸和点击范围将按实际字体重新计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelPlacementSettings；[源码 L8](../../../../../src/configStudio/LabelPlacementSettings.tsx#L8) |
| 类型／读值／回退 | `checkbox`；`rule.label.style.modifiers?.bold ?? false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.label?.style && rule.label.style.family !== 'custom_pill_1'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, label: { ...rule.label!, style: { ...rule.label!.style!, modifiers: { ...rule.label!.style?.modifiers, bold: event.target.checked } } } })
```

</details>

## 首选 X/Y 与两种候选路径（本轮候选补充）

aroundAnchor 帮助明确：真实点固定符号的非中心标签，首选只定位一次；其他方向继承推导的边界间距，不复制整段 X/Y。右侧首选的 X 控制法向距离，Y 只校正首选对齐。最多八方向、0–8 CSS px，不能放置则隐藏。显式候选坐标、relativeToPlacement、面／线／中心保持原义；不显示尚未实现的分方向覆写或预设控件。
