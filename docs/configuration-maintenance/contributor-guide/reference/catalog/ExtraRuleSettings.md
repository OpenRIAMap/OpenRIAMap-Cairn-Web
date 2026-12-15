# ExtraRuleSettings：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/ExtraRuleSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="extrarulesettings-e55d62b6498d"></a>
## {choice} · input · L8

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L8](../../../../../src/configStudio/ExtraRuleSettings.tsx#L8) |
| 类型／读值／回退 | `checkbox`；`(value ?? effective)?.includes(choice) ?? false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `choices` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange(event.target.checked ? [...(value ?? effective ?? []), choice] : (value ?? effective ?? []).filter(item => item !== choice))
```

</details>

<a id="extrarulesettings-cb457c4b051a"></a>
## 恢复继承 · button · L8

选择这一模块是否从指定来源复制或向子级继承。字段与信息卡名称、来源和对照的固定继承优先，显示规则使用软继承；未同步的本地部分由新草稿自行配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L8](../../../../../src/configStudio/ExtraRuleSettings.tsx#L8) |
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
() => onChange(undefined)
```

</details>

<a id="extrarulesettings-cd4af760173c"></a>
## 候选、碰撞对象与稳定/密度策略 · summary · L15

展开／收起“候选、碰撞对象与稳定/密度策略”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L15](../../../../../src/configStudio/ExtraRuleSettings.tsx#L15) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="extrarulesettings-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L16

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L16](../../../../../src/configStudio/ExtraRuleSettings.tsx#L16) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="extrarulesettings-7f3cd072e38b"></a>
## 候选名称 · input · L16

为这个备用屏幕偏移取一个可辨认名称，便于调整顺序和诊断。实际位置由同一行 X/Y 像素偏移决定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L16](../../../../../src/configStudio/ExtraRuleSettings.tsx#L16) |
| 类型／读值／回退 | `text`；`offset.name` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => patch({ ...ext, anchor: { ...anchor, candidateOffsetsPx: offsets.map((item, i) => i === index ? { ...item, name: event.target.value } : item) } })
```

</details>

<a id="extrarulesettings-9169710f73b7"></a>
## {axis.toUpperCase()} · input · L16

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L16](../../../../../src/configStudio/ExtraRuleSettings.tsx#L16) |
| 类型／读值／回退 | `number`；`offset[axis]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['x','y'] as const)；offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => patch({ ...ext, anchor: { ...anchor, candidateOffsetsPx: offsets.map((item, i) => i === index ? { ...item, [axis]: Number(event.target.value) } : item) } })
```

</details>

<a id="extrarulesettings-2f0870a3b477"></a>
## 删除 · button · L16

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L16](../../../../../src/configStudio/ExtraRuleSettings.tsx#L16) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => patch({ ...ext, anchor: { ...anchor, candidateOffsetsPx: offsets.filter((_, i) => i !== index) } })
```

</details>

<a id="extrarulesettings-076eeacf3a98"></a>
## 添加候选偏移 · button · L16

添加候选偏移；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L16](../../../../../src/configStudio/ExtraRuleSettings.tsx#L16) |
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
() => patch({ ...ext, anchor: { ...anchor, candidateOffsetsPx: [...offsets, { name: `offset${offsets.length + 1}`, x: 0, y: 0 }] } })
```

</details>

<a id="extrarulesettings-15974cf42631"></a>
## 检测碰撞对象 · Choices · L17

设置标签要避让或阻挡的对象及屏幕碰撞边界。留白使用像素，增大更容易避让但可能减少显示；几何、文字和点击共享实际位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L17](../../../../../src/configStudio/ExtraRuleSettings.tsx#L17) |
| 类型／读值／回退 | `Choices`；`collision.collideWith` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `['symbol','requiredLabel','importantLabel','optionalLabel','softLabel','geometry']` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, collision: { ...collision, collideWith: value as typeof collision.collideWith } })
```

</details>

<a id="extrarulesettings-340524fd0a39"></a>
## 阻挡标签对象 · Choices · L18

设置标签要避让或阻挡的对象及屏幕碰撞边界。留白使用像素，增大更容易避让但可能减少显示；几何、文字和点击共享实际位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L18](../../../../../src/configStudio/ExtraRuleSettings.tsx#L18) |
| 类型／读值／回退 | `Choices`；`collision.blocks` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `['optionalLabel','softLabel','poiLabel','structureLabel']` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, collision: { ...collision, blocks: value as typeof collision.blocks } })
```

</details>

<a id="extrarulesettings-3f528ce743ec"></a>
## 复用前一个锚点 · input · L19

平移缩放后优先尝试上次成功的标签位置，减少跳动。文字、几何或世界变化仍会正确失效重算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L19](../../../../../src/configStudio/ExtraRuleSettings.tsx#L19) |
| 类型／读值／回退 | `checkbox`；`effective.stability?.keepPreviousAnchor ?? true` |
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
event => patch({ ...ext, stability: { ...stability, keepPreviousAnchor: event.target.checked } })
```

</details>

<a id="extrarulesettings-b0004d759217"></a>
## 缓存失效条件 · Choices · L20

控制旧标签位置何时可复用以及哪些变化必须重算。文字、几何、世界和缩放变化不会沿用失效缓存，避免旧尺寸影响碰撞。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L20](../../../../../src/configStudio/ExtraRuleSettings.tsx#L20) |
| 类型／读值／回退 | `Choices`；`stability.invalidateWhen` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `['zoomBucketChanged','featureGeometryChanged','featureTextChanged','modeChanged','worldChanged','labelOutOfViewport','collisionFailedRepeatedly']` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, stability: { ...stability, invalidateWhen: value as typeof stability.invalidateWhen } })
```

</details>

<a id="extrarulesettings-20d473568857"></a>
## 保留选中 · input · L22

密度预算或降级时优先保留选中目标的标签，便于定位；普通未选中标签继续遵守当前策略。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L22](../../../../../src/configStudio/ExtraRuleSettings.tsx#L22) |
| 类型／读值／回退 | `checkbox`；`effective.density?.preserveSelected ?? true` |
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
event => patch({ ...ext, density: { ...(density.mode === 'inherit' ? {} : density), mode: 'override', preserveSelected: event.target.checked } })
```

</details>

<a id="extrarulesettings-a8605cd9e8f1"></a>
## 保留必显 · input · L22

密度预算不足时仍优先保留标记为必显的标签。其他碰撞和可见条件仍使用同一有效规则。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ExtraRuleSettings；[源码 L22](../../../../../src/configStudio/ExtraRuleSettings.tsx#L22) |
| 类型／读值／回退 | `checkbox`；`effective.density?.preserveRequired ?? true` |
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
event => patch({ ...ext, density: { ...(density.mode === 'inherit' ? {} : density), mode: 'override', preserveRequired: event.target.checked } })
```

</details>
