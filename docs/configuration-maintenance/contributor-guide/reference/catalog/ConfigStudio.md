# ConfigStudio：逐控件参考

[所属区域](../controls/01-workspace-and-files.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/ConfigStudio.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

<a id="configstudio-19e685bf58b7"></a>
## {label} · input · L157

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L157](../../../../../src/configStudio/ConfigStudio.tsx#L157) |
| 类型／读值／回退 | `number`；`value ?? ''` |
| 范围／单位／锁定 | `{"min": "min", "max": "max", "step": "step", "disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange(event.target.value === '' ? undefined : Number(event.target.value))
```

</details>

<a id="configstudio-51e5ad18d37d"></a>
## {label} · input · L163

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L163](../../../../../src/configStudio/ConfigStudio.tsx#L163) |
| 类型／读值／回退 | `range`；`resolved` |
| 范围／单位／锁定 | `{"min": "0", "max": "1", "step": "0.05"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange(Number(event.target.value))
```

</details>

<a id="configstudio-d0503ecb3634"></a>
## {label} · input · L163

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L163](../../../../../src/configStudio/ConfigStudio.tsx#L163) |
| 类型／读值／回退 | `number`；`resolved` |
| 范围／单位／锁定 | `{"min": "0", "max": "1", "step": "0.05"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange(Math.min(1, Math.max(0, Number(event.target.value))))
```

</details>

<a id="configstudio-cf0a3c812053"></a>
## 字段条件分支（同一 Zoom 规则内） · summary · L195

展开／收起“字段条件分支（同一 Zoom 规则内）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L195](../../../../../src/configStudio/ConfigStudio.tsx#L195) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-752e9a357340"></a>
## 条件 · select · L204

设置此旧格式规则适用的缩放或字段条件。较新契约使用必填 Zoom 和非分类字段组合，旧条件需迁移后再保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L204](../../../../../src/configStudio/ConfigStudio.tsx#L204) |
| 类型／读值／回退 | `select`；`conditionKind` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "fieldEquals", "label": "字段等于"}, {"value": "fieldIn", "label": "字段属于（多值）"}, {"value": "fieldPresent", "label": "字段存在/为空"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateCondition(event.target.value as typeof conditionKind)
```

</details>

<a id="configstudio-c008df6cac1c"></a>
## 字段 · select · L204

选择当前操作读取的记录字段。保存的是字段路径；分类层级由上级分类树限定，这里用于读取业务值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L204](../../../../../src/configStudio/ConfigStudio.tsx#L204) |
| 类型／读值／回退 | `select`；`sourceField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateCondition(conditionKind, event.target.value)
```

</details>

<a id="configstudio-87071d2a72f0"></a>
## 字段存在时命中 · input · L204

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L204](../../../../../src/configStudio/ConfigStudio.tsx#L204) |
| 类型／读值／回退 | `checkbox`；`source.kind === 'fieldPresent' ? source.present : true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `conditionKind === 'fieldPresent'` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateCondition(conditionKind, sourceField, '', event.target.checked)
```

</details>

<a id="configstudio-0b86f5853893"></a>
## {conditionKind === 'fieldIn' ? '匹配值（逗号分隔）' : '匹配值'} · input · L204

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L204](../../../../../src/configStudio/ConfigStudio.tsx#L204) |
| 类型／读值／回退 | `text`；`sourceValue` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(conditionKind === 'fieldPresent')` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateCondition(conditionKind, sourceField, event.target.value)
```

</details>

<a id="configstudio-8f9d0870bfd6"></a>
## 删除分支 · button · L204

删除分支；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L204](../../../../../src/configStudio/ConfigStudio.tsx#L204) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...rule, conditionalOverrides: overrides.filter((_, current) => current !== index) })
```

</details>

<a id="configstudio-dad01863b722"></a>
## 该分支显示种类 · select · L205

选择该分类分支在当前几何下显示、隐藏或尚未配置。最终规则仍按各条 Zoom 区间及字段条件解析。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L205](../../../../../src/configStudio/ConfigStudio.tsx#L205) |
| 类型／读值／回退 | `select`；`override.representation ?? rule.representation ?? 'geometry'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{name}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch(index, { ...override, representation: event.target.value as RenderRuleConditionalOverride['representation'] })
```

</details>

<a id="configstudio-fa2f400e9dbe"></a>
## 覆盖显示效果 · input · L205

控制当前分类或几何显示规则是否生效。未配置的规则不会被当作完整渲染规则；具体 Zoom 和字段范围仍需通过核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L205](../../../../../src/configStudio/ConfigStudio.tsx#L205) |
| 类型／读值／回退 | `checkbox`；`Boolean(baseStyle)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch(index, { ...override, style: event.target.checked ? clone(rule.style ?? defaultStyle(geometry)) : undefined })
```

</details>

<a id="configstudio-076a22723191"></a>
## 覆盖 Label 效果 · input · L205

为当前交互状态单独覆盖标签外观，未开启时沿用常规标签设置；不会改变文字来源与源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L205](../../../../../src/configStudio/ConfigStudio.tsx#L205) |
| 类型／读值／回退 | `checkbox`；`Boolean(branchLabel)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch(index, { ...override, label: event.target.checked ? clone(rule.label ?? defaultLabel(geometry)) : undefined })
```

</details>

<a id="configstudio-e4333a04da0f"></a>
## 点大小 · NumberField · L206

本项用于“点大小”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L206](../../../../../src/configStudio/ConfigStudio.tsx#L206) |
| 类型／读值／回退 | `NumberField`；`baseStyle.size` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `baseStyle` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch(index, { ...override, style: { ...baseStyle, size: value } })
```

</details>

<a id="configstudio-72837a664238"></a>
## 描边粗细 · NumberField · L206

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L206](../../../../../src/configStudio/ConfigStudio.tsx#L206) |
| 类型／读值／回退 | `NumberField`；`baseStyle.weight` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.5"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `baseStyle` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch(index, { ...override, style: { ...baseStyle, weight: value } })
```

</details>

<a id="configstudio-59618da42723"></a>
## 描边透明度 · OpacityField · L206

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L206](../../../../../src/configStudio/ConfigStudio.tsx#L206) |
| 类型／读值／回退 | `OpacityField`；`baseStyle.strokeOpacity` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `baseStyle` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch(index, { ...override, style: { ...baseStyle, strokeOpacity: value } })
```

</details>

<a id="configstudio-e4e1e2649244"></a>
## 填色透明度 · OpacityField · L206

设置当前描边或填充的不透明程度，0 为完全透明，1 为完全不透明；不会改变碰撞几何或源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L206](../../../../../src/configStudio/ConfigStudio.tsx#L206) |
| 类型／读值／回退 | `OpacityField`；`baseStyle.fillOpacity ?? 0.88` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `baseStyle` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch(index, { ...override, style: { ...baseStyle, fillOpacity: value } })
```

</details>

<a id="configstudio-a3e932399109"></a>
## 条件描边 · ColorBindingEditor · L206

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L206](../../../../../src/configStudio/ConfigStudio.tsx#L206) |
| 类型／读值／回退 | `ColorBindingEditor`；`baseStyle.stroke ?? { mode: 'fixed', color: '#334155' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `baseStyle` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(stroke) => patch(index, { ...override, style: { ...baseStyle, stroke } })
```

</details>

<a id="configstudio-118291829505"></a>
## 条件填色 · ColorBindingEditor · L206

本项用于“条件填色”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L206](../../../../../src/configStudio/ConfigStudio.tsx#L206) |
| 类型／读值／回退 | `ColorBindingEditor`；`baseStyle.fill ?? { mode: 'fixed', color: '#334155' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `baseStyle` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(fill) => patch(index, { ...override, style: { ...baseStyle, fill } })
```

</details>

<a id="configstudio-07766f40cf3e"></a>
## 显示 Label · input · L207

控制当前规则是否生成标签，几何显示独立由规则的显示种类决定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L207](../../../../../src/configStudio/ConfigStudio.tsx#L207) |
| 类型／读值／回退 | `checkbox`；`branchLabel.visible` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `branchLabel` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch(index, { ...override, label: { ...branchLabel, visible: event.target.checked } })
```

</details>

<a id="configstudio-0201454c76ef"></a>
## 样式 · select · L207

选择当前文字或符号的已登记外观预设，再按需要调整其局部属性。实际碰撞尺寸和点击使用最终渲染结果。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L207](../../../../../src/configStudio/ConfigStudio.tsx#L207) |
| 类型／读值／回退 | `select`；`branchLabel.style?.family ?? 'gm-outline'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "family.value", "label": "{family.label}"}]` |
| 分支／依赖 | `branchLabel` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch(index, { ...override, label: { ...branchLabel, style: { ...(branchLabel.style ?? { size: 14 }), family: event.target.value as RenderLabelVisualStyle['family'] } } })
```

</details>

<a id="configstudio-8b6a9313bce1"></a>
## Label 大小 · NumberField · L207

本项用于“Label 大小”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L207](../../../../../src/configStudio/ConfigStudio.tsx#L207) |
| 类型／读值／回退 | `NumberField`；`branchLabel.style?.size ?? 14` |
| 范围／单位／锁定 | `{"min": "6", "max": "72"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `branchLabel` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch(index, { ...override, label: { ...branchLabel, style: { ...(branchLabel.style ?? { family: 'gm-outline' }), size: value ?? 14 } } })
```

</details>

<a id="configstudio-fd4e2837c652"></a>
## 来源 · select · L207

单一来源按字段和回退读取；组合来源用字段模板组装文字。组合模板中双引号表示字段引用，未加引号的内容为字面值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L207](../../../../../src/configStudio/ConfigStudio.tsx#L207) |
| 类型／读值／回退 | `select`；`branchLabel.source ?? 'Name'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `branchLabel` |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch(index, { ...override, label: { ...branchLabel, source: event.target.value } })
```

</details>

<a id="configstudio-8873b394333e"></a>
## 条件分支高级设置 · summary · L208

展开／收起“条件分支高级设置”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L208](../../../../../src/configStudio/ConfigStudio.tsx#L208) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `overrides` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-cf8083dd9035"></a>
## 添加字段条件分支 · button · L214

添加字段条件分支；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L214](../../../../../src/configStudio/ConfigStudio.tsx#L214) |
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
add
```

</details>

<a id="configstudio-2ebbd442195d"></a>
## 扩展规则（引擎默认值，可按规则覆盖） · summary · L231

展开／收起“扩展规则（引擎默认值，可按规则覆盖）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L231](../../../../../src/configStudio/ConfigStudio.tsx#L231) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-f090e62dda31"></a>
## 屏幕阈值 · select · L233

选择采用当前规则的屏幕长度／面积门槛，还是沿用全局默认。它用于控制过小几何的显示，单位按线长或面积分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L233](../../../../../src/configStudio/ConfigStudio.tsx#L233) |
| 类型／读值／回退 | `select`；`screen.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "inherit", "label": "继承全局"}, {"value": "override", "label": "本规则覆盖"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, screenGate: { ...screen, mode: event.target.value as 'inherit' | 'override' } })
```

</details>

<a id="configstudio-dc2765a87b1e"></a>
## 最小屏幕面积 px² · NumberField · L234

本项用于“最小屏幕面积 px²”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L234](../../../../../src/configStudio/ConfigStudio.tsx#L234) |
| 类型／读值／回退 | `NumberField`；`screen.minScreenAreaPx` |
| 范围／单位／锁定 | `{"min": "0", "disabled": "screen.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, screenGate: { ...screen, minScreenAreaPx: value } })
```

</details>

<a id="configstudio-b6913288eac6"></a>
## 最小屏幕长度 px · NumberField · L235

路径达到此长度才采用对应沿线文字方式；短于阈值会转入所选回退。带 px 的项使用屏幕长度，世界值项使用原坐标距离。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L235](../../../../../src/configStudio/ConfigStudio.tsx#L235) |
| 类型／读值／回退 | `NumberField`；`screen.minScreenLengthPx` |
| 范围／单位／锁定 | `{"min": "0", "disabled": "screen.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, screenGate: { ...screen, minScreenLengthPx: value } })
```

</details>

<a id="configstudio-1a7e1507a50e"></a>
## Pane 覆盖 · select · L236

控制渲染所在图层和相对显示顺序。Pane 与 zIndex 影响绘制先后，不改变字段分类或源几何。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L236](../../../../../src/configStudio/ConfigStudio.tsx#L236) |
| 类型／读值／回退 | `select`；`ext.pane ?? 'auto'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "auto", "label": "自动（引擎默认）"}, {"value": "overlay", "label": "普通线/面"}, {"value": "overlay-top", "label": "顶层线/面"}, {"value": "point", "label": "普通点"}, {"value": "point-top", "label": "顶层点"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, pane: event.target.value as NonNullable<typeof ext.pane> })
```

</details>

<a id="configstudio-1c98c69175a7"></a>
## 点击容差 px · NumberField · L237

设置当前交互状态是否显示标签以及外观覆盖。未覆写时采用全局默认；点击范围继续与实际几何和标签位置一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L237](../../../../../src/configStudio/ConfigStudio.tsx#L237) |
| 类型／读值／回退 | `NumberField`；`ext.hitTolerancePx` |
| 范围／单位／锁定 | `{"min": "0", "max": "80"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, hitTolerancePx: value })
```

</details>

<a id="configstudio-9304a3544e8f"></a>
## Label 最大字符数 · NumberField · L239

本项用于“Label 最大字符数”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L239](../../../../../src/configStudio/ConfigStudio.tsx#L239) |
| 类型／读值／回退 | `NumberField`；`labelText.maxChars??10` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, maxChars: value } })
```

</details>

<a id="configstudio-ec5eda0bfe54"></a>
## 多行 Label · input · L240

允许标签按配置换行显示，碰撞和点击按实际多行尺寸计算，不改变记录内原始文字。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L240](../../../../../src/configStudio/ConfigStudio.tsx#L240) |
| 类型／读值／回退 | `checkbox`；`labelText.multiline!==false` |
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
(event) => patch({ ...ext, labelText: { ...labelText, multiline: event.target.checked } })
```

</details>

<a id="configstudio-a4d2ef7ab54c"></a>
## 按可用空间自动换行 · input · L241

允许文字根据实际可用空间换行；仍受多行开关、最大行数、每行字符和碰撞约束，原名称不改变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L241](../../../../../src/configStudio/ConfigStudio.tsx#L241) |
| 类型／读值／回退 | `checkbox`；`labelText.adaptiveWrap??true` |
| 范围／单位／锁定 | `{"disabled": "labelText.multiline===false"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({...ext,labelText:{...labelText,adaptiveWrap:event.target.checked}})
```

</details>

<a id="configstudio-30cd19fadc4a"></a>
## 每行最少显示字符数 · NumberField · L242

约束自适应换行后的最小行字符数，和总字符上限、行数上限联合生效，不能当总长度限制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L242](../../../../../src/configStudio/ConfigStudio.tsx#L242) |
| 类型／读值／回退 | `NumberField`；`labelText.minCharsPerLine??5` |
| 范围／单位／锁定 | `{"min": "0", "disabled": "labelText.multiline===false"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value=>patch({...ext,labelText:{...labelText,minCharsPerLine:value}})
```

</details>

<a id="configstudio-729c761040e6"></a>
## 多行对齐 · select · L243

选择多行文字左／中／右对齐，作用于展示排版，不改变原文本或几何坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L243](../../../../../src/configStudio/ConfigStudio.tsx#L243) |
| 类型／读值／回退 | `select`；`labelText.align??'left'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "left", "label": "左对齐"}, {"value": "center", "label": "居中"}, {"value": "right", "label": "右对齐"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({...ext,labelText:{...labelText,align:event.target.value as 'left'|'center'|'right'}})
```

</details>

<a id="configstudio-71aa1f44372f"></a>
## 最大行数 · NumberField · L244

限制此 Label 展示行数，超出内容由实际截断／回退设置处理；原记录完整保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L244](../../../../../src/configStudio/ConfigStudio.tsx#L244) |
| 类型／读值／回退 | `NumberField`；`labelText.maxLines??3` |
| 范围／单位／锁定 | `{"min": "1", "disabled": "labelText.multiline===false"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, maxLines: value } })
```

</details>

<a id="configstudio-9cac9e22e2f4"></a>
## 截断后缀 · input · L245

限制可展示的文字长度或指定截断后缀。原记录文本完整保留，碰撞与点击按实际展示文字计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L245](../../../../../src/configStudio/ConfigStudio.tsx#L245) |
| 类型／读值／回退 | `text`；`labelText.suffix ?? '...'` |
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
(event) => patch({ ...ext, labelText: { ...labelText, suffix: event.target.value } })
```

</details>

<a id="configstudio-91d60d3cdfc5"></a>
## 候选锚点策略 · select · L247

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L247](../../../../../src/configStudio/ConfigStudio.tsx#L247) |
| 类型／读值／回退 | `select`；`ext.anchor?.strategy ?? 'inherit'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{label}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, anchor: { ...ext.anchor, strategy: event.target.value as NonNullable<typeof ext.anchor>['strategy'] } })
```

</details>

<a id="configstudio-92687d6a14ad"></a>
## 大要素优先视窗中心 · input · L248

浏览较大几何的局部时，优先尝试靠近视窗中心的合法候选，避免标签始终落在屏外的整体中心。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L248](../../../../../src/configStudio/ConfigStudio.tsx#L248) |
| 类型／读值／回退 | `checkbox`；`Boolean(ext.anchor?.preferViewportCenter)` |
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
(event) => patch({ ...ext, anchor: { ...ext.anchor, preferViewportCenter: event.target.checked } })
```

</details>

<a id="configstudio-f560bf0423da"></a>
## 密度预算 · select · L249

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L249](../../../../../src/configStudio/ConfigStudio.tsx#L249) |
| 类型／读值／回退 | `select`；`density.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "inherit", "label": "继承"}, {"value": "override", "label": "本规则覆盖"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, density: { ...density, mode: event.target.value as 'inherit' | 'override' } })
```

</details>

<a id="configstudio-37fa1a7fb57a"></a>
## {candidate} · input · L250

本项用于“{candidate}”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L250](../../../../../src/configStudio/ConfigStudio.tsx#L250) |
| 类型／读值／回退 | `checkbox`；`Boolean(ext.anchor?.candidates?.includes(candidate))` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `anchorCandidates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => { const next = new Set(ext.anchor?.candidates ?? []); if (event.target.checked) next.add(candidate); else next.delete(candidate); patch({ ...ext, anchor: { ...ext.anchor, candidates: [...next] } }); }
```

</details>

<a id="configstudio-17ffa942c6bf"></a>
## 密度网格 px · NumberField · L251

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L251](../../../../../src/configStudio/ConfigStudio.tsx#L251) |
| 类型／读值／回退 | `NumberField`；`density.gridSizePx` |
| 范围／单位／锁定 | `{"min": "1", "disabled": "density.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, density: { ...density, gridSizePx: value } })
```

</details>

<a id="configstudio-942b6e99c570"></a>
## 每格最多 Label · NumberField · L251

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L251](../../../../../src/configStudio/ConfigStudio.tsx#L251) |
| 类型／读值／回退 | `NumberField`；`density.maxLabelsPerGrid` |
| 范围／单位／锁定 | `{"min": "1", "disabled": "density.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, density: { ...density, maxLabelsPerGrid: value } })
```

</details>

<a id="configstudio-9dba1b488759"></a>
## 每格最多符号 · NumberField · L251

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L251](../../../../../src/configStudio/ConfigStudio.tsx#L251) |
| 类型／读值／回退 | `NumberField`；`density.maxSymbolsPerGrid` |
| 范围／单位／锁定 | `{"min": "1", "disabled": "density.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, density: { ...density, maxSymbolsPerGrid: value } })
```

</details>

<a id="configstudio-68bbf5844b56"></a>
## 线标签算法 · select · L253

设置沿线或中文逐字标签的排布策略。严格沿线会限制偏移；可读方向、竖排和失败回退共同决定短线与弯曲处的显示。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L253](../../../../../src/configStudio/ConfigStudio.tsx#L253) |
| 类型／读值／回退 | `select`；`lineLabel.profile` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "inherit", "label": "继承"}, {"value": "standard", "label": "标准"}, {"value": "network", "label": "网络"}, {"value": "strict-on-line", "label": "严格沿线"}]` |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, lineLabel: { ...lineLabel, profile: event.target.value as NonNullable<typeof ext.lineLabel>['profile'] } })
```

</details>

<a id="configstudio-0b0f19a5241f"></a>
## 线文字模式 · select · L253

设置沿线或中文逐字标签的排布策略。严格沿线会限制偏移；可读方向、竖排和失败回退共同决定短线与弯曲处的显示。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L253](../../../../../src/configStudio/ConfigStudio.tsx#L253) |
| 类型／读值／回退 | `select`；`lineLabel.textMode ?? 'auto'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "auto", "label": "自动"}, {"value": "rotatedLabel", "label": "旋转文字"}, {"value": "textPath", "label": "沿线字形"}]` |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, lineLabel: { ...lineLabel, textMode: event.target.value as NonNullable<typeof lineLabel.textMode> } })
```

</details>

<a id="configstudio-c6d17bf2cabe"></a>
## 端点留白比例 · NumberField · L253

为线端或文字路径两端保留空间，避免标签贴到端点。带 px 的项使用屏幕像素，比例项按路径长度计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L253](../../../../../src/configStudio/ConfigStudio.tsx#L253) |
| 类型／读值／回退 | `NumberField`；`lineLabel.endpointPaddingRatio` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.01"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, lineLabel: { ...lineLabel, endpointPaddingRatio: value } })
```

</details>

<a id="configstudio-f70c733a19df"></a>
## 端点最小留白 px · NumberField · L253

为线端或文字路径两端保留空间，避免标签贴到端点。带 px 的项使用屏幕像素，比例项按路径长度计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L253](../../../../../src/configStudio/ConfigStudio.tsx#L253) |
| 类型／读值／回退 | `NumberField`；`lineLabel.endpointPaddingMinPx` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, lineLabel: { ...lineLabel, endpointPaddingMinPx: value } })
```

</details>

<a id="configstudio-c4c0cbfc76ff"></a>
## 最大转角 · NumberField · L253

限制文字沿路径允许的角度变化，或决定何时切换直立／竖排。单位为度；更严格的限制可提升可读性，也会增加回退或隐藏。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L253](../../../../../src/configStudio/ConfigStudio.tsx#L253) |
| 类型／读值／回退 | `NumberField`；`lineLabel.maxTurnAngleDeg` |
| 范围／单位／锁定 | `{"min": "0", "max": "180"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, lineLabel: { ...lineLabel, maxTurnAngleDeg: value } })
```

</details>

<a id="configstudio-fcd590de7457"></a>
## 最小线长 px · NumberField · L253

路径达到此长度才采用对应沿线文字方式；短于阈值会转入所选回退。带 px 的项使用屏幕长度，世界值项使用原坐标距离。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L253](../../../../../src/configStudio/ConfigStudio.tsx#L253) |
| 类型／读值／回退 | `NumberField`；`lineLabel.minLengthPx` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, lineLabel: { ...lineLabel, minLengthPx: value } })
```

</details>

<a id="configstudio-8444a1822cbd"></a>
## 渲染规则 {index + 1} · {rule.minZoom ?? 0} ≤ Zoom ≤ {rule.maxZoom ?? 8} · summary · L306

展开／收起“渲染规则 {index + 1} · {rule.minZoom ?? 0} ≤ Zoom ≤ {rule.maxZoom ?? 8}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L306](../../../../../src/configStudio/ConfigStudio.tsx#L306) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-d5599b69167c"></a>
## 下界 · NumberField · L307

当前范围包含的最小值。Zoom 使用逻辑 0–8；指标边界使用所选指标本身的单位。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L307](../../../../../src/configStudio/ConfigStudio.tsx#L307) |
| 类型／读值／回退 | `NumberField`；`rule.minZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => update(rule.id, { minZoom: value })
```

</details>

<a id="configstudio-8abb47c8ceb3"></a>
## 上界 · NumberField · L307

当前范围包含的最大值，必须不小于下界。规则的边界值也属于适用范围。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L307](../../../../../src/configStudio/ConfigStudio.tsx#L307) |
| 类型／读值／回退 | `NumberField`；`rule.maxZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => update(rule.id, { maxZoom: value })
```

</details>

<a id="configstudio-6464e0ebc411"></a>
## 显示种类 · select · L307

选择此区间显示几何、点符号、仅标签或隐藏。其他外观和交互设置仍由该条完整规则控制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L307](../../../../../src/configStudio/ConfigStudio.tsx#L307) |
| 类型／读值／回退 | `select`；`rule.representation ?? 'geometry'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{name}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(rule.id, { representation: event.target.value as ZoomPriorityRule['representation'] })
```

</details>

<a id="configstudio-7d9457346cbe"></a>
## 删除 · button · L307

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L307](../../../../../src/configStudio/ConfigStudio.tsx#L307) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rules.length &gt; 1` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...profile, zoomPriority: { rules: rules.filter((item) => item.id !== rule.id) } })
```

</details>

<a id="configstudio-86884d82fc2a"></a>
## 显示效果 · select · L308

控制当前分类或几何显示规则是否生效。未配置的规则不会被当作完整渲染规则；具体 Zoom 和字段范围仍需通过核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `select`；`pointLike ? style.pointShape ?? 'circle' : style.dashPreset ?? 'solid'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{name}"}, {"value": "value", "label": "{name}"}]` |
| 分支／依赖 | `rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateStyle(pointLike ? { pointShape: event.target.value as RenderStyle['pointShape'] } : { dashPreset: event.target.value as RenderStyle['dashPreset'] })
```

</details>

<a id="configstudio-3ba48c3b2f0d"></a>
## 大小 · NumberField · L308

设置当前标签字号或点符号的屏幕大小，单位为像素；不放大源坐标，也不改变几何类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `NumberField`；`style.size` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ size: value })
```

</details>

<a id="configstudio-89652b004ffd"></a>
## 描边粗细 · NumberField · L308

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `NumberField`；`style.weight` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.5"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ weight: value })
```

</details>

<a id="configstudio-95a98a773382"></a>
## 线端 · select · L308

选择线段端点呈现为平头、圆头或方头。只影响描边外观，原始折线坐标保持不变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `select`；`style.lineCap ?? 'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "round", "label": "圆"}, {"value": "butt", "label": "平"}, {"value": "square", "label": "方"}]` |
| 分支／依赖 | `geometry !== 'Point'；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateStyle({ lineCap: event.target.value as RenderStyle['lineCap'] })
```

</details>

<a id="configstudio-b4e304f2bba3"></a>
## 转角 · select · L308

选择线段转弯处采用尖角、圆角或斜角连接，避免较粗线条在锐角处产生不合适外观。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `select`；`style.lineJoin ?? 'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "round", "label": "圆"}, {"value": "miter", "label": "尖"}, {"value": "bevel", "label": "斜"}]` |
| 分支／依赖 | `geometry !== 'Point'；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateStyle({ lineJoin: event.target.value as RenderStyle['lineJoin'] })
```

</details>

<a id="configstudio-4d7ba6f33cc9"></a>
## 描边 · ColorBindingEditor · L308

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `ColorBindingEditor`；`style.stroke ?? { mode: 'fixed', color: '#334155' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(stroke) => updateStyle({ stroke })
```

</details>

<a id="configstudio-019e2f0380b3"></a>
## 填色 · ColorBindingEditor · L308

设置当前交互状态的填充颜色；描边颜色与不透明度分别控制，未覆写部分仍使用原规则。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `ColorBindingEditor`；`style.fill ?? { mode: 'fixed', color: '#334155' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `supportsFill；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(fill) => updateStyle({ fill })
```

</details>

<a id="configstudio-f268adab642d"></a>
## 描边透明度 · OpacityField · L308

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `OpacityField`；`style.strokeOpacity` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ strokeOpacity: value })
```

</details>

<a id="configstudio-f1e644626d1a"></a>
## 填色透明度 · OpacityField · L308

设置当前描边或填充的不透明程度，0 为完全透明，1 为完全不透明；不会改变碰撞几何或源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `OpacityField`；`style.fillOpacity ?? (geometry === 'Polygon' ? 0.24 : 0.88)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `supportsFill；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ fillOpacity: value })
```

</details>

<a id="configstudio-50439bbae5bf"></a>
## 图标覆盖（本 Zoom 规则） · summary · L308

展开／收起“图标覆盖（本 Zoom 规则）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-81cd302832e2"></a>
## 使用外部图标字段 · input · L308

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `checkbox`；`Boolean(style.icon)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateStyle({ icon: event.target.checked ? { source: fields.find((field) => /icon|image|picture/i.test(field)) ?? fields[0] ?? 'iconUrl', size: [32, 32], anchor: [16, 16], fallback: 'circle' } : undefined })
```

</details>

<a id="configstudio-79ccab32321c"></a>
## 图标 URL 字段 · select · L308

从此字段读取点图标地址。启用外部图标后使用所设尺寸和锚点，失败行为由图标回退设置控制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `select`；`style.icon.source` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `style.icon；pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateStyle({ icon: { ...style.icon!, source: event.target.value } })
```

</details>

<a id="configstudio-93a65c2c8a58"></a>
## 宽度 px · NumberField · L308

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `NumberField`；`style.icon.size[0]` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon；pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ icon: { ...style.icon!, size: [value ?? 32, style.icon!.size[1]] } })
```

</details>

<a id="configstudio-7e4519b8a04d"></a>
## 高度 px · NumberField · L308

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `NumberField`；`style.icon.size[1]` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon；pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ icon: { ...style.icon!, size: [style.icon!.size[0], value ?? 32] } })
```

</details>

<a id="configstudio-f0cd9a704c30"></a>
## URL 缺失时 · select · L308

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `select`；`style.icon.fallback` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "circle", "label": "使用本规则点样式"}, {"value": "hide", "label": "隐藏"}]` |
| 分支／依赖 | `style.icon；pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateStyle({ icon: { ...style.icon!, fallback: event.target.value as typeof style.icon.fallback } })
```

</details>

<a id="configstudio-703283ff511e"></a>
## 锚点 X px · NumberField · L308

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `NumberField`；`style.icon.anchor[0]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon；pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ icon: { ...style.icon!, anchor: [value ?? 16, style.icon!.anchor[1]] } })
```

</details>

<a id="configstudio-4b25a6ac99e2"></a>
## 锚点 Y px · NumberField · L308

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L308](../../../../../src/configStudio/ConfigStudio.tsx#L308) |
| 类型／读值／回退 | `NumberField`；`style.icon.anchor[1]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon；pointLike；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateStyle({ icon: { ...style.icon!, anchor: [style.icon!.anchor[0], value ?? 16] } })
```

</details>

<a id="configstudio-69cd690824a1"></a>
## 显示 Label · input · L309

控制当前规则是否生成标签，几何显示独立由规则的显示种类决定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `checkbox`；`label.visible` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ visible: event.target.checked })
```

</details>

<a id="configstudio-34118796e492"></a>
## 样式 · select · L309

选择当前文字或符号的已登记外观预设，再按需要调整其局部属性。实际碰撞尺寸和点击使用最终渲染结果。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `select`；`visual.family` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "item.value", "label": "{item.label}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateVisual({ family: event.target.value as RenderLabelVisualStyle['family'], ...(textOnlyFamilies.has(event.target.value as RenderLabelVisualStyle['family']) ? {} : { modifiers: {} }) })
```

</details>

<a id="configstudio-5314772171ba"></a>
## 大小 · NumberField · L309

设置当前标签字号或点符号的屏幕大小，单位为像素；不放大源坐标，也不改变几何类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `NumberField`；`visual.size` |
| 范围／单位／锁定 | `{"min": "6", "max": "72"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateVisual({ size: value ?? 14 })
```

</details>

<a id="configstudio-55013b103143"></a>
## 来源 · select · L309

单一来源按字段和回退读取；组合来源用字段模板组装文字。组合模板中双引号表示字段引用，未加引号的内容为字面值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `select`；`label.source ?? 'Name'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ source: event.target.value })
```

</details>

<a id="configstudio-de1e280d8d4c"></a>
## 斜体 · input · L309

为当前标签文字应用斜体，不改变内容、坐标或保存值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `checkbox`；`Boolean(visual.modifiers?.italic)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `textOnlyFamilies.has(visual.family)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateVisual({ modifiers: { ...visual.modifiers, italic: event.target.checked } })
```

</details>

<a id="configstudio-ae7d24716cd1"></a>
## 下划线 · input · L309

为当前标签文字添加下划线，只影响文字外观。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `checkbox`；`Boolean(visual.modifiers?.underline)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `textOnlyFamilies.has(visual.family)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateVisual({ modifiers: { ...visual.modifiers, underline: event.target.checked } })
```

</details>

<a id="configstudio-861a0b990fb0"></a>
## 回退来源（逗号分隔，按顺序） · input · L309

按逗号填写备用字段路径，主来源为空时依次读取。优先顺序按填写顺序，英文不自动读取中文。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `text`；`(label.fallbackSources ?? []).join(', ')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ fallbackSources: event.target.value.split(',').map((value) => value.trim()).filter(Boolean) })
```

</details>

<a id="configstudio-d72c4a58aa6f"></a>
## 主来源格式 · select · L309

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `select`；`label.valueFormat ?? 'plain'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "plain", "label": "原文"}, {"value": "floorLabel", "label": "楼层号格式"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ valueFormat: event.target.value as NonNullable<typeof label.valueFormat> })
```

</details>

<a id="configstudio-6aa22a013f0f"></a>
## 标签位置 · select · L309

选择标签相对几何锚点的九方向位置，再叠加 X/Y 屏幕偏移。中心会保持中心，不自动改成靠近模式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `select`；`label.placement ?? 'center'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{text}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ placement: event.target.value as NonNullable<typeof label.placement> })
```

</details>

<a id="configstudio-d3acdd613155"></a>
## X 偏移 px · NumberField · L309

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `NumberField`；`label.offsetX` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateLabel({ offsetX: value })
```

</details>

<a id="configstudio-ad535411c8e2"></a>
## Y 偏移 px · NumberField · L309

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `NumberField`；`label.offsetY` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateLabel({ offsetY: value })
```

</details>

<a id="configstudio-1e9a667a6238"></a>
## 首个回退格式 · select · L309

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `select`；`label.fallbackValueFormats?.[(label.fallbackSources ?? [])[0] ?? ''] ?? 'plain'` |
| 范围／单位／锁定 | `{"disabled": "!(label.fallbackSources ?? []).length"}` |
| 选项／格式 | `[{"value": "plain", "label": "原文"}, {"value": "floorLabel", "label": "楼层号格式"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => { const source = (label.fallbackSources ?? [])[0]; if (!source) return; updateLabel({ fallbackValueFormats: { ...label.fallbackValueFormats, [source]: event.target.value as 'plain' | 'floorLabel' } }); }
```

</details>

<a id="configstudio-c7518c6e1362"></a>
## 显示锚点圆点 · input · L309

显示标签锚点的装饰或指示圆点，不改变真实几何。BUD 的真实点符号不依赖此装饰实现。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `checkbox`；`Boolean(label.withDot)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ withDot: event.target.checked })
```

</details>

<a id="configstudio-799180e483d5"></a>
## 圆点位置 · select · L309

选择标签附带圆点的位置。它属于标签外观，不改动真实几何点或坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `select`；`label.dotAnchorMode ?? 'anchorRight'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "anchorRight", "label": "标签右侧"}, {"value": "inline", "label": "文字前"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ dotAnchorMode: event.target.value as NonNullable<typeof label.dotAnchorMode> })
```

</details>

<a id="configstudio-dbd784b4a2d8"></a>
## visual.family === 'rle-line-color' ? '线路文字颜色' : '胶囊背景颜色 · ColorBindingEditor · L309

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L309](../../../../../src/configStudio/ConfigStudio.tsx#L309) |
| 类型／读值／回退 | `ColorBindingEditor`；`visual.color ?? { mode: 'fixed', color: '#2563eb' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visual.family === 'rle-line-color' \|\| visual.family === 'rle-pill-color'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(color) => updateVisual({ color })
```

</details>

<a id="configstudio-41705cbe3f3b"></a>
## 整体几何 zLevel · NumberField · L310

本项用于“整体几何 zLevel”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`rule.geometryStack?.zLevel` |
| 范围／单位／锁定 | `{"min": "0", "max": "9999"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => update(rule.id, { geometryStack: { ...rule.geometryStack, zLevel: value ?? 300 } })
```

</details>

<a id="configstudio-5cab881be973"></a>
## Label 角色 · select · L310

忽略、弱化、普通、重要或必显标记参与标签保留与碰撞决策。它不改变几何 zLevel，实际优先分数还由独立指标计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `select`；`label.collision.role` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{role}", "label": "{role}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateLabel({ collision: { ...label.collision, role: event.target.value as typeof label.collision.role } })
```

</details>

<a id="configstudio-ae1d1d6a295c"></a>
## Label 优先级 · NumberField · L310

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`label.collision.basePriority` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateLabel({ collision: { ...label.collision, basePriority: value ?? 0 } })
```

</details>

<a id="configstudio-32f1b4474bba"></a>
## 基础显示权重 · NumberField · L310

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`rule.priority?.base` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => update(rule.id, { priority: { ...(rule.priority ?? { mode: 'replace' }), base: value } })
```

</details>

<a id="configstudio-31f5953f98e5"></a>
## 动态指标 · select · L310

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `select`；`rule.priority?.metric?.kind ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "不启用"}, {"value": "kind", "label": ""}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => { const kind = event.target.value; update(rule.id, { priority: { ...(rule.priority ?? { mode: 'replace' }), metric: kind ? { kind: kind as NonNullable<NonNullable<ZoomPriorityRule['priority']>['metric']>['kind'], multiplier: 1, rounding: 'floor' } : undefined } }); }
```

</details>

<a id="configstudio-ac91e6414419"></a>
## 权重合成 · select · L310

选择指标贡献与固定值相加、相乘或按策略合成。几何显示顺序与 Label 碰撞优先级独立计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `select`；`rule.priority?.mode ?? 'replace'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "replace", "label": "指标替代基础权重"}, {"value": "add", "label": "基础权重 + 指标"}]` |
| 分支／依赖 | `rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateRule({ ...rule, priority: { ...rule.priority!, mode: event.target.value as NonNullable<ZoomPriorityRule['priority']>['mode'] } })
```

</details>

<a id="configstudio-598766505b71"></a>
## 倍率 · NumberField · L310

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`rule.priority.metric.multiplier` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, multiplier: value ?? 1 } } })
```

</details>

<a id="configstudio-8d0be3442210"></a>
## 除数 · NumberField · L310

用正数缩放当前指标贡献，防止面积或长度过大压倒其他优先级。必须大于零，原始几何和字段值不变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`rule.priority.metric.divisor` |
| 范围／单位／锁定 | `{"min": "0.0001"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, divisor: value } } })
```

</details>

<a id="configstudio-1e514e5344a6"></a>
## 指标字段 · select · L310

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `select`；`rule.priority.metric.field ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `rule.priority.metric.kind === 'field'；rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, field: event.target.value } } })
```

</details>

<a id="configstudio-b8a04e64339b"></a>
## 指标下限（可空） · NumberField · L310

本项用于“指标下限（可空）”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`rule.priority.metric.min` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, min: value } } })
```

</details>

<a id="configstudio-66ca765ff9b7"></a>
## 指标上限（可空） · NumberField · L310

本项用于“指标上限（可空）”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `NumberField`；`rule.priority.metric.max` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, max: value } } })
```

</details>

<a id="configstudio-21c82b74a0ad"></a>
## 取整方式 · select · L310

选择保持小数、向下取整、四舍五入或向上取整，用于指标计算结果，不改动原字段值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L310](../../../../../src/configStudio/ConfigStudio.tsx#L310) |
| 类型／读值／回退 | `select`；`rule.priority.metric.rounding` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "none", "label": "不取整"}, {"value": "floor", "label": "向下取整"}, {"value": "round", "label": "四舍五入"}, {"value": "ceil", "label": "向上取整"}]` |
| 分支／依赖 | `rule.priority?.metric` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, rounding: event.target.value as NonNullable<NonNullable<ZoomPriorityRule['priority']>['metric']>['rounding'] } } })
```

</details>

<a id="configstudio-af059521b889"></a>
## 添加渲染规则（复制上一条） · button · L315

添加渲染规则（复制上一条）；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L315](../../../../../src/configStudio/ConfigStudio.tsx#L315) |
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
append
```

</details>

<a id="configstudio-336ba5aa5c45"></a>
## summary · summary · L395

展开／收起“summary”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L395](../../../../../src/configStudio/ConfigStudio.tsx#L395) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-89174a6efb31"></a>
## 下界 · NumberField · L396

当前范围包含的最小值。Zoom 使用逻辑 0–8；指标边界使用所选指标本身的单位。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L396](../../../../../src/configStudio/ConfigStudio.tsx#L396) |
| 类型／读值／回退 | `NumberField`；`rule.minZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateRule(rule.id, { minZoom: value })
```

</details>

<a id="configstudio-8955c23c457e"></a>
## 上界 · NumberField · L396

当前范围包含的最大值，必须不小于下界。规则的边界值也属于适用范围。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L396](../../../../../src/configStudio/ConfigStudio.tsx#L396) |
| 类型／读值／回退 | `NumberField`；`rule.maxZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateRule(rule.id, { maxZoom: value })
```

</details>

<a id="configstudio-08cca3a71bf4"></a>
## 显示种类 · select · L396

选择此区间显示几何、点符号、仅标签或隐藏。其他外观和交互设置仍由该条完整规则控制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L396](../../../../../src/configStudio/ConfigStudio.tsx#L396) |
| 类型／读值／回退 | `select`；`rule.representation ?? 'geometry'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{text}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateRule(rule.id, { representation: event.target.value as ZoomPriorityRule['representation'] })
```

</details>

<a id="configstudio-7d9457346cbe-1"></a>
## 删除 · button · L396

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L396](../../../../../src/configStudio/ConfigStudio.tsx#L396) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rules.length &gt; 1` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...profile, zoomPriority: { rules: rules.filter((item) => item.id !== rule.id) } })
```

</details>

<a id="configstudio-a3a0cd742e66"></a>
## 修复显示种类草稿 · button · L399

本项用于“修复显示种类草稿”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L399](../../../../../src/configStudio/ConfigStudio.tsx#L399) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `repair.style；repair.problem \|\| repair.style` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => updateRule(rule.id, { style: repair.style })
```

</details>

<a id="configstudio-21519111942b"></a>
## 显示效果 · select · L402

控制当前分类或几何显示规则是否生效。未配置的规则不会被当作完整渲染规则；具体 Zoom 和字段范围仍需通过核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `select`；`pointLike ? style.pointShape ?? 'circle' : style.dashPreset ?? 'solid'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "circle", "label": "圆圈"}, {"value": "square", "label": "方块"}, {"value": "triangle", "label": "三角"}, {"value": "regular4", "label": "正方形"}, {"value": "regular5", "label": "五边形"}, {"value": "regular6", "label": "六边形"}, {"value": "solid", "label": "实线描边"}, {"value": "dash", "label": "虚线描边"}, {"value": "dotDash", "label": "点-短线虚线"}, {"value": "dotDotDash", "label": "点-点-短线虚线"}]` |
| 分支／依赖 | `!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setStyle(pointLike ? { pointShape: event.target.value as RenderStyle['pointShape'] } : { dashPreset: event.target.value as RenderStyle['dashPreset'] })
```

</details>

<a id="configstudio-6b3446d5aec1"></a>
## 大小 px · NumberField · L402

设置当前符号的屏幕像素大小，碰撞和点击会随实际符号边界更新。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `NumberField`；`style.size` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `pointLike；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setStyle({ size: value })
```

</details>

<a id="configstudio-fae6aa84290d"></a>
## 描边粗细 · NumberField · L402

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `NumberField`；`style.weight` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.5"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setStyle({ weight: value })
```

</details>

<a id="configstudio-daaf8c63ffee"></a>
## 线端 · select · L402

选择线段端点呈现为平头、圆头或方头。只影响描边外观，原始折线坐标保持不变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `select`；`style.lineCap ?? 'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "round", "label": "圆"}, {"value": "butt", "label": "平"}, {"value": "square", "label": "方"}]` |
| 分支／依赖 | `geometry !== 'Point'；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setStyle({ lineCap: event.target.value as RenderStyle['lineCap'] })
```

</details>

<a id="configstudio-469fe47ecbc3"></a>
## 转角 · select · L402

选择线段转弯处采用尖角、圆角或斜角连接，避免较粗线条在锐角处产生不合适外观。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `select`；`style.lineJoin ?? 'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "round", "label": "圆"}, {"value": "miter", "label": "尖"}, {"value": "bevel", "label": "斜"}]` |
| 分支／依赖 | `geometry !== 'Point'；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setStyle({ lineJoin: event.target.value as RenderStyle['lineJoin'] })
```

</details>

<a id="configstudio-22e822d9f2fe"></a>
## 描边 · ColorBindingEditor · L402

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `ColorBindingEditor`；`style.stroke ?? { mode: 'fixed', color: '#334155' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(stroke) => setStyle({ stroke })
```

</details>

<a id="configstudio-2da01bfb0fd5"></a>
## 填色 · ColorBindingEditor · L402

设置当前交互状态的填充颜色；描边颜色与不透明度分别控制，未覆写部分仍使用原规则。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `ColorBindingEditor`；`style.fill ?? { mode: 'fixed', color: '#334155' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `supportsFill；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(fill) => setStyle({ fill })
```

</details>

<a id="configstudio-23952ba5bdaa"></a>
## 描边透明度 · OpacityField · L402

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `OpacityField`；`style.strokeOpacity` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setStyle({ strokeOpacity: value })
```

</details>

<a id="configstudio-030accb8a30b"></a>
## 填色透明度 · OpacityField · L402

设置当前描边或填充的不透明程度，0 为完全透明，1 为完全不透明；不会改变碰撞几何或源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `OpacityField`；`style.fillOpacity ?? (geometry === 'Polygon' ? 0.24 : 0.88)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `supportsFill；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setStyle({ fillOpacity: value })
```

</details>

<a id="configstudio-50439bbae5bf-1"></a>
## 图标覆盖（本 Zoom 规则） · summary · L402

展开／收起“图标覆盖（本 Zoom 规则）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `pointLike；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-183540f50832"></a>
## 使用图标字段 · input · L402

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `checkbox`；`Boolean(style.icon)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `pointLike；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setStyle({ icon: event.target.checked ? { source: fields.find((field) => /icon|image|picture/i.test(field)) ?? fields[0] ?? 'iconUrl', size: [32, 32], anchor: [16, 16], fallback: 'circle' } : undefined })
```

</details>

<a id="configstudio-a99bc7534ef7"></a>
## 图标 URL 字段 · select · L402

从此字段读取点图标地址。启用外部图标后使用所设尺寸和锚点，失败行为由图标回退设置控制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `select`；`style.icon.source` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `style.icon；pointLike；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setStyle({ icon: { ...style.icon!, source: event.target.value } })
```

</details>

<a id="configstudio-9a9fd775339d"></a>
## 图标宽 px · NumberField · L402

本项用于“图标宽 px”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `NumberField`；`style.icon.size[0]` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon；pointLike；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setStyle({ icon: { ...style.icon!, size: [value ?? 32, style.icon!.size[1]] } })
```

</details>

<a id="configstudio-0b5e2ff94cca"></a>
## 图标高 px · NumberField · L402

本项用于“图标高 px”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `NumberField`；`style.icon.size[1]` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon；pointLike；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setStyle({ icon: { ...style.icon!, size: [style.icon!.size[0], value ?? 32] } })
```

</details>

<a id="configstudio-c271da02fd00"></a>
## 线端 · SelectSetting · L402

选择线段端点呈现为平头、圆头或方头。只影响描边外观，原始折线坐标保持不变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `SelectSetting`；`style.lineCap??'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['round','圆头'],['butt','平头'],['square','方头']]` |
| 分支／依赖 | `config.contractRevision&gt;=19；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
lineCap=>setStyle({lineCap})
```

</details>

<a id="configstudio-341923ed4e71"></a>
## 转角 · SelectSetting · L402

选择线段转弯处采用尖角、圆角或斜角连接，避免较粗线条在锐角处产生不合适外观。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L402](../../../../../src/configStudio/ConfigStudio.tsx#L402) |
| 类型／读值／回退 | `SelectSetting`；`style.lineJoin??'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['round','圆角'],['miter','尖角'],['bevel','斜角']]` |
| 分支／依赖 | `config.contractRevision&gt;=19；!(config.contractRevision &gt;= 12 && pointLike)；rule.representation !== 'hidden'` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
lineJoin=>setStyle({lineJoin})
```

</details>

<a id="configstudio-2a0842ea5737"></a>
## label · C19LabelEditor · L404

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `C19LabelEditor`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=19` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
setLabel
```

</details>

<a id="configstudio-93331a5e9b65"></a>
## 显示 Label · input · L404

控制当前规则是否生成标签，几何显示独立由规则的显示种类决定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `checkbox`；`label.visible` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setLabel({ visible: event.target.checked })
```

</details>

<a id="configstudio-649aa87932fb"></a>
## label · LabelSourceEditor · L404

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `LabelSourceEditor`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
setLabel
```

</details>

<a id="configstudio-c4c9b5a9c366"></a>
## 回退来源（逗号分隔，按顺序） · input · L404

按逗号填写备用字段路径，主来源为空时依次读取。优先顺序按填写顺序，英文不自动读取中文。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `text`；`(label.fallbackSources ?? []).join(', ')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setLabel({ fallbackSources: event.target.value.split(',').map((value) => value.trim()).filter(Boolean) })
```

</details>

<a id="configstudio-99fbdde7cef4"></a>
## 主来源格式 · select · L404

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `select`；`label.valueFormat ?? 'plain'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "plain", "label": "原文"}, {"value": "floorLabel", "label": "楼层号格式"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setLabel({ valueFormat: event.target.value as NonNullable<typeof label.valueFormat> })
```

</details>

<a id="configstudio-e96d139b758f"></a>
## 标签位置 · select · L404

选择标签相对几何锚点的九方向位置，再叠加 X/Y 屏幕偏移。中心会保持中心，不自动改成靠近模式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `select`；`label.placement ?? (geometry === 'LineString' ? 'aboveLine' : 'center')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{text}"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setLabel({ placement: event.target.value as NonNullable<typeof label.placement> })
```

</details>

<a id="configstudio-fc250792e7cf"></a>
## X 偏移 px · NumberField · L404

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `NumberField`；`label.offsetX` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setLabel({ offsetX: value })
```

</details>

<a id="configstudio-b2b14909c691"></a>
## Y 偏移 px · NumberField · L404

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L404](../../../../../src/configStudio/ConfigStudio.tsx#L404) |
| 类型／读值／回退 | `NumberField`；`label.offsetY` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setLabel({ offsetY: value })
```

</details>

<a id="configstudio-1bdd078115c6"></a>
## 几何 zLevel · NumberField · L405

设置真实几何所在的基础绘制层级；较高层级覆盖较低层级，同层内再比较显示权重。Label 碰撞优先级单独设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L405](../../../../../src/configStudio/ConfigStudio.tsx#L405) |
| 类型／读值／回退 | `NumberField`；`rule.geometryStack?.zLevel` |
| 范围／单位／锁定 | `{"min": "0", "max": "9999"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => updateRule(rule.id, { geometryStack: { ...rule.geometryStack!, zLevel: value ?? 300 } })
```

</details>

<a id="configstudio-34dd2a7cbc19"></a>
## Label 角色 · select · L405

忽略、弱化、普通、重要或必显标记参与标签保留与碰撞决策。它不改变几何 zLevel，实际优先分数还由独立指标计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L405](../../../../../src/configStudio/ConfigStudio.tsx#L405) |
| 类型／读值／回退 | `select`；`label.collision.role` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{role}", "label": "{role}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => setLabel({ collision: { ...label.collision, role: e.target.value as typeof label.collision.role } })
```

</details>

<a id="configstudio-f90cf155c263"></a>
## Label 基础碰撞优先级 · NumberField · L405

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L405](../../../../../src/configStudio/ConfigStudio.tsx#L405) |
| 类型／读值／回退 | `NumberField`；`label.collision.basePriority` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => setLabel({ collision: { ...label.collision, basePriority: value ?? 0 } })
```

</details>

<a id="configstudio-a2c6d9d4abee"></a>
## 基础显示权重 · NumberField · L405

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L405](../../../../../src/configStudio/ConfigStudio.tsx#L405) |
| 类型／读值／回退 | `NumberField`；`rule.priority?.base` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => updateRule(rule.id, { priority: { mode: 'add', ...rule.priority, base: value } })
```

</details>

<a id="configstudio-dd093a84cb68"></a>
## 有效扩展值与来源 · summary · L409

展开／收起“有效扩展值与来源”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L409](../../../../../src/configStudio/ConfigStudio.tsx#L409) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=19)` |
| 重复行／动态项来源 | `rules` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-f93d77c25ee9"></a>
## 添加渲染规则 · button · L412

添加渲染规则；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L412](../../../../../src/configStudio/ConfigStudio.tsx#L412) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision &gt;= 7)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
append
```

</details>

<a id="configstudio-31bf2f408a45"></a>
## {geometryLabel[geometry]} {profile.renderState==='unconfigured'?'尚未配置显示 · ':''} {expanded ? '渲染规则已展开' : '仅显示启用状态'} · button · L425

控制当前分类或几何显示规则是否生效。未配置的规则不会被当作完整渲染规则；具体 Zoom 和字段范围仍需通过核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L425](../../../../../src/configStudio/ConfigStudio.tsx#L425) |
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
() => setExpanded((value) => !value)
```

</details>

<a id="configstudio-b15061f901de"></a>
## 启用 · input · L425

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L425](../../../../../src/configStudio/ConfigStudio.tsx#L425) |
| 类型／读值／回退 | `checkbox`；`profile.enabled` |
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
(event) => { onChange({ ...profile, enabled: event.target.checked }); if (event.target.checked) setExpanded(true); }
```

</details>

<a id="configstudio-3e5a343530b1"></a>
## 允许多部件 · input · L425

允许一条记录包含多个独立点、线或面部件。绘制和最终保存都会按当前分类的能力校验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L425](../../../../../src/configStudio/ConfigStudio.tsx#L425) |
| 类型／读值／回退 | `checkbox`；`profile.allowMultipleParts` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=15；expanded` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({...profile,allowMultipleParts:event.target.checked})
```

</details>

<a id="configstudio-44677d2f34bf"></a>
## 允许多部件 · input · L425

允许一条记录包含多个独立点、线或面部件。绘制和最终保存都会按当前分类的能力校验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L425](../../../../../src/configStudio/ConfigStudio.tsx#L425) |
| 类型／读值／回退 | `checkbox`；`profile.allowMultipleParts` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=15)；expanded` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...profile, allowMultipleParts: event.target.checked })
```

</details>

<a id="configstudio-91c500cac38f"></a>
## 锚点 · select · L425

选择标签或显示符号以整体几何中心还是各部件中心定位。偏移是后续的屏幕位置调整，不改变原始坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L425](../../../../../src/configStudio/ConfigStudio.tsx#L425) |
| 类型／读值／回退 | `select`；`profile.anchor ?? 'featureBbox'` |
| 范围／单位／锁定 | `{"disabled": "!profile.allowMultipleParts"}` |
| 选项／格式 | `[{"value": "featureBbox", "label": "完整要素 bbox 中心"}, {"value": "perPart", "label": "各部件中心"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=15)；expanded` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...profile, anchor: event.target.value as GeometryProfile['anchor'] })
```

</details>

<a id="configstudio-18bfaca59d74"></a>
## {text} · input · L425

本项用于“{text}”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L425](../../../../../src/configStudio/ConfigStudio.tsx#L425) |
| 类型／读值／回退 | `checkbox`；`Boolean(triggers[key])` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(config.contractRevision&gt;=15)；expanded` |
| 重复行／动态项来源 | `triggerLabels` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => toggle(key, event.target.checked)
```

</details>

<a id="configstudio-7dd556c888fe"></a>
## 添加字段 · button · L434

添加字段；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L434](../../../../../src/configStudio/ConfigStudio.tsx#L434) |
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
add
```

</details>

<a id="configstudio-0cc1b60cfe29"></a>
## 字段名 · input · L437

这是记录中实际保存和读取的字段路径。根字段填写名称，标签与扩展使用 tags.xxx 或 extensions.组.xxx；改名后须核对渲染、信息卡、搜索及输出中的引用。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `text`；`field.key` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { key: event.target.value })
```

</details>

<a id="configstudio-d1735c19d7cc"></a>
## 数据类型 · select · L437

定义记录实际保存的数据类型。枚举的存储值类型由其对照表决定；改动后会核验工作流输出、现有绑定和字段引用是否兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `select`；`field.type` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "{type}", "label": "{type}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { type: event.target.value as FieldDefinition['type'] })
```

</details>

<a id="configstudio-8bce3499a9b2"></a>
## 值数量 · select · L437

单值保存一个值，多值保存数组。工作流重复组与输出目标的数量必须一致，不能靠显示格式转换记录结构。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `select`；`field.cardinality` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "single", "label": "单值"}, {"value": "multiple", "label": "允许多值"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { cardinality: event.target.value as FieldDefinition['cardinality'] })
```

</details>

<a id="configstudio-7ac434901e5c"></a>
## 输入控件 · select · L437

指定字段适合使用的输入形式，供预填工作流时生成控件。它不直接改变已保存工作流，也不改变字段的实际保存类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `select`；`field.input` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "{input}", "label": "{input}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { input: event.target.value as FieldDefinition['input'] })
```

</details>

<a id="configstudio-ef8cb12569e7"></a>
## 必填 · input · L437

开启后不允许缺少该值。字段定义用于记录校验，工作流控件用于采集输入校验；条件必填和控件启用条件分别设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `checkbox`；`Boolean(field.required)` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { required: event.target.checked })
```

</details>

<a id="configstudio-32ce69b4649c"></a>
## 删除 · button · L437

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `isLocal` |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...node, fields: node.fields.filter((item) => item.fieldId !== field.fieldId) })
```

</details>

<a id="configstudio-135761e9f6af"></a>
## 建立覆盖 · button · L437

本项用于“建立覆盖”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(isLocal)` |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => addOverride(field)
```

</details>

<a id="configstudio-fa803d6ce06a"></a>
## 名称（zh） · input · L437

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `text`；`field.labels.zh` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { labels: { ...field.labels, zh: event.target.value } })
```

</details>

<a id="configstudio-0bdc83cf06f2"></a>
## 名称（en） · input · L437

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `text`；`field.labels.en` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { labels: { ...field.labels, en: event.target.value } })
```

</details>

<a id="configstudio-8fafefefd63e"></a>
## 定义（zh） · textarea · L437

用中文说明此字段保存什么内容，供设计时查阅。这里不设置工作流默认值或输入提示。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `textarea`；`field.description.zh` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { description: { ...field.description, zh: event.target.value } })
```

</details>

<a id="configstudio-782ab454bd72"></a>
## 定义（en） · textarea · L437

用英文说明字段含义；留空会保持空值，不从中文自动生成英文。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `textarea`；`field.description.en` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { description: { ...field.description, en: event.target.value } })
```

</details>

<a id="configstudio-317a79500572"></a>
## 枚举选项（用逗号分隔） · input · L437

旧版字段用逗号列出枚举值。新版使用完整的中英文名称与存储值对照，迁移后可逐行编辑。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L437](../../../../../src/configStudio/ConfigStudio.tsx#L437) |
| 类型／读值／回退 | `text`；`(field.options ?? []).map((option) =&gt; option.value).join(', ')` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field.type === 'enum'` |
| 重复行／动态项来源 | `effective` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(field.fieldId, { options: event.target.value.split(',').map((item) => item.trim()).filter(Boolean).map((value) => ({ value, label: { zh: value, en: '' } })) })
```

</details>

<a id="configstudio-32ac953759c5"></a>
## {geometryLabel[geometry]} 预制（下级可继承） · summary · L446

展开／收起“{geometryLabel[geometry]} 预制（下级可继承）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L446](../../../../../src/configStudio/ConfigStudio.tsx#L446) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `presets` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-d2bf39ec39e1"></a>
## {field.key} {order} · summary · L454

展开／收起“{field.key} {order}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L454](../../../../../src/configStudio/ConfigStudio.tsx#L454) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-b2f43daa9e27"></a>
## 字段名 · input · L456

这是记录中实际保存和读取的字段路径。根字段填写名称，标签与扩展使用 tags.xxx 或 extensions.组.xxx；改名后须核对渲染、信息卡、搜索及输出中的引用。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L456](../../../../../src/configStudio/ConfigStudio.tsx#L456) |
| 类型／读值／回退 | `text`；`shortKey` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setShortKey(event.target.value)
```

</details>

<a id="configstudio-4496f4615bed"></a>
## 数据类型 · select · L457

定义记录实际保存的数据类型。枚举的存储值类型由其对照表决定；改动后会核验工作流输出、现有绑定和字段引用是否兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L457](../../../../../src/configStudio/ConfigStudio.tsx#L457) |
| 类型／读值／回退 | `select`；`field.type` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "type", "label": "{type}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ type: event.target.value as FieldDefinition['type'],...(event.target.value==='nested'?{input:'nested',cardinality:'single',valueSchema:field.valueSchema??{type:'object',properties:{}}}:{}) })
```

</details>

<a id="configstudio-633bf730f801"></a>
## 值数量 · select · L458

单值保存一个值，多值保存数组。工作流重复组与输出目标的数量必须一致，不能靠显示格式转换记录结构。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L458](../../../../../src/configStudio/ConfigStudio.tsx#L458) |
| 类型／读值／回退 | `select`；`field.cardinality` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "single", "label": "单值"}, {"value": "multiple", "label": "允许多值"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ cardinality: event.target.value as FieldDefinition['cardinality'] })
```

</details>

<a id="configstudio-f6bf513d855c"></a>
## 输入控件 · select · L459

指定字段适合使用的输入形式，供预填工作流时生成控件。它不直接改变已保存工作流，也不改变字段的实际保存类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L459](../../../../../src/configStudio/ConfigStudio.tsx#L459) |
| 类型／读值／回退 | `select`；`field.input` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "input", "label": "{input}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ input: event.target.value as FieldDefinition['input'] })
```

</details>

<a id="configstudio-08fc454b8ae6"></a>
## 必填 · input · L462

开启后不允许缺少该值。字段定义用于记录校验，工作流控件用于采集输入校验；条件必填和控件启用条件分别设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L462](../../../../../src/configStudio/ConfigStudio.tsx#L462) |
| 类型／读值／回退 | `checkbox`；`Boolean(field.required)` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ required: event.target.checked })
```

</details>

<a id="configstudio-dd2b0c29a3fa"></a>
## 删除 · button · L463

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L463](../../../../../src/configStudio/ConfigStudio.tsx#L463) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `local` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
onDelete
```

</details>

<a id="configstudio-bbce936fc30a"></a>
## {field.inheritance==='sealed'?'固定继承':'建立覆盖'} · button · L463

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L463](../../../../../src/configStudio/ConfigStudio.tsx#L463) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "field.inheritance==='sealed'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(local)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
onOverride
```

</details>

<a id="configstudio-391f9336715b"></a>
## 名称（zh） · input · L465

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L465](../../../../../src/configStudio/ConfigStudio.tsx#L465) |
| 类型／读值／回退 | `text`；`field.labels.zh` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ labels: { ...field.labels, zh: event.target.value } })
```

</details>

<a id="configstudio-6c957c864e70"></a>
## 名称（en） · input · L465

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L465](../../../../../src/configStudio/ConfigStudio.tsx#L465) |
| 类型／读值／回退 | `text`；`field.labels.en` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ labels: { ...field.labels, en: event.target.value } })
```

</details>

<a id="configstudio-633b45da63f1"></a>
## 定义（zh） · textarea · L465

用中文说明此字段保存什么内容，供设计时查阅。这里不设置工作流默认值或输入提示。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L465](../../../../../src/configStudio/ConfigStudio.tsx#L465) |
| 类型／读值／回退 | `textarea`；`field.description.zh` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ description: { ...field.description, zh: event.target.value } })
```

</details>

<a id="configstudio-3a63f533eaf2"></a>
## 定义（en） · textarea · L465

用英文说明字段含义；留空会保持空值，不从中文自动生成英文。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L465](../../../../../src/configStudio/ConfigStudio.tsx#L465) |
| 类型／读值／回退 | `textarea`；`field.description.en` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onUpdate({ description: { ...field.description, en: event.target.value } })
```

</details>

<a id="configstudio-d0446f43621a"></a>
## 普通表格格式 · input · L465

将字段保存为普通表格的行数组，并使用逐行输入组件。列设置决定允许的列键、列名、类型及必填性；切换格式后需核验已有数据和输出绑定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L465](../../../../../src/configStudio/ConfigStudio.tsx#L465) |
| 类型／读值／回退 | `checkbox`；`field.format==='table'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `contractRevision&gt;=21` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onUpdate(e.target.checked?{format:'table',input:'table',type:'json',cardinality:'single',table:field.table??{columns:[]}}:{format:'plain',input:'text',table:undefined})
```

</details>

<a id="configstudio-cbca6ac39d1e"></a>
## 添加字段 · button · L494

添加字段；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L494](../../../../../src/configStudio/ConfigStudio.tsx#L494) |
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
() => add(scope)
```

</details>

<a id="configstudio-423123df1d6f"></a>
## 代码 · input · L506

填写当前父级以下一级的新分类代码。代码与名称分开保存；不能重复现有路径，也不能跳过中间层级。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L506](../../../../../src/configStudio/ConfigStudio.tsx#L506) |
| 类型／读值／回退 | `text`；`String(node.path[level] ?? '')` |
| 范围／单位／锁定 | `{"disabled": "true"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `levels.filter((level) =&gt; Boolean(node.path[level]))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-6967e8bd50f3"></a>
## 名称（zh） · input · L506

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L506](../../../../../src/configStudio/ConfigStudio.tsx#L506) |
| 类型／读值／回退 | `text`；`label.zh` |
| 范围／单位／锁定 | `{"disabled": "level!==(['class','kind','skind','skind2'] as const)[pathDepth(node.path)-1]"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `levels.filter((level) =&gt; Boolean(node.path[level]))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateClassificationLabel(level, 'zh', event.target.value)
```

</details>

<a id="configstudio-976b003a5a45"></a>
## 名称（en） · input · L506

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L506](../../../../../src/configStudio/ConfigStudio.tsx#L506) |
| 类型／读值／回退 | `text`；`label.en` |
| 范围／单位／锁定 | `{"disabled": "level!==(['class','kind','skind','skind2'] as const)[pathDepth(node.path)-1]"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `levels.filter((level) =&gt; Boolean(node.path[level]))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateClassificationLabel(level, 'en', event.target.value)
```

</details>

<a id="configstudio-a0be95cf2800"></a>
## {section==='interaction'?'交互参数':'引擎参数'} · summary · L518

展开／收起“{section==='interaction'?'交互参数':'引擎参数'}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L518](../../../../../src/configStudio/ConfigStudio.tsx#L518) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-acd55efd4357"></a>
## World 系统字段 · input · L521

World 由活动世界自动注入，是系统必填身份。无需在各条渲染规则或输入控件中重复设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L521](../../../../../src/configStudio/ConfigStudio.tsx#L521) |
| 类型／读值／回退 | `text`；`World（活动世界自动赋值）` |
| 范围／单位／锁定 | `{"disabled": "true"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-bbcb8b04b2a7"></a>
## 面最小屏幕面积 px² · NumberField · L522

面投影到屏幕后达到此面积才通过相应显示门槛，单位为平方像素。零表示不额外限制，源几何面积不改变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L522](../../../../../src/configStudio/ConfigStudio.tsx#L522) |
| 类型／读值／回退 | `NumberField`；`engine.screenGateDefaults.polygonMinScreenAreaPx` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => onChange({ ...engine, screenGateDefaults: { ...engine.screenGateDefaults, polygonMinScreenAreaPx: value } })
```

</details>

<a id="configstudio-28edd735921e"></a>
## 线最小屏幕长度 px · NumberField · L523

路径达到此长度才采用对应沿线文字方式；短于阈值会转入所选回退。带 px 的项使用屏幕长度，世界值项使用原坐标距离。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L523](../../../../../src/configStudio/ConfigStudio.tsx#L523) |
| 类型／读值／回退 | `NumberField`；`engine.screenGateDefaults.lineMinScreenLengthPx` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => onChange({ ...engine, screenGateDefaults: { ...engine.screenGateDefaults, lineMinScreenLengthPx: value } })
```

</details>

<a id="configstudio-8c74b72eb3d0"></a>
## {key} · input · L525

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L525](../../../../../src/configStudio/ConfigStudio.tsx#L525) |
| 类型／读值／回退 | `text`；`value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='interaction'` |
| 重复行／动态项来源 | `Object.entries(engine.paneDefaults)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...engine, paneDefaults: { ...engine.paneDefaults, [key]: event.target.value } })
```

</details>

<a id="configstudio-d23d72faa576"></a>
## {geometryLabel[geometry]} 通用候选、密度与稳定性默认 · summary · L526

展开／收起“{geometryLabel[geometry]} 通用候选、密度与稳定性默认”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L526](../../../../../src/configStudio/ConfigStudio.tsx#L526) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!section；section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-c3616b40e856"></a>
## 进入视角最小 Zoom · NumberField · L531

主结构上下文视角可以开始进入的逻辑 Zoom，范围 0–8；鼠标距离等其他全局激活条件仍须同时满足。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L531](../../../../../src/configStudio/ConfigStudio.tsx#L531) |
| 类型／读值／回退 | `NumberField`；`contextView.minZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&lt;19；section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => onChange({ ...engine, contextView: { ...contextView, minZoom: value ?? 6 } })
```

</details>

<a id="configstudio-035d8cad1b7c"></a>
## 激活半径 px · NumberField · L532

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L532](../../../../../src/configStudio/ConfigStudio.tsx#L532) |
| 类型／读值／回退 | `NumberField`；`contextView.activationRadiusPx` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => onChange({ ...engine, contextView: { ...contextView, activationRadiusPx: value ?? 0 } })
```

</details>

<a id="configstudio-73adba077683"></a>
## 保持半径 px · NumberField · L533

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L533](../../../../../src/configStudio/ConfigStudio.tsx#L533) |
| 类型／读值／回退 | `NumberField`；`contextView.retainRadiusPx` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => onChange({ ...engine, contextView: { ...contextView, retainRadiusPx: value ?? 0 } })
```

</details>

<a id="configstudio-f3dffd4c1d67"></a>
## {geometryLabel[type]} 无匹配规则时 · select · L536

本项用于“{geometryLabel[type]} 无匹配规则时”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L536](../../../../../src/configStudio/ConfigStudio.tsx#L536) |
| 类型／读值／回退 | `select`；`engine.missingRenderRule?.[type]??'hidden'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "hidden", "label": "隐藏"}, {"value": "geometryOnly", "label": "仅几何"}]` |
| 分支／依赖 | `section==='common'；section!=='interaction'` |
| 重复行／动态项来源 | `geometries` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...engine,missingRenderRule:{...engine.missingRenderRule,[type]:e.target.value==='geometryOnly'?'geometryOnly':'hidden'}})
```

</details>

<a id="configstudio-54d273fb8419"></a>
## 几何 · select · L540

选择点、线、面或暂不指定。未完成的空几何节点可暂存普通草稿后继续添加子分类；最终分类仍须解析为明确几何，子级不能违反祖先固定的几何类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L540](../../../../../src/configStudio/ConfigStudio.tsx#L540) |
| 类型／读值／回退 | `select`；`geometry` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "item", "label": "{geometryLabel[item]}"}]` |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setGeometry(event.target.value as GeometryKind)
```

</details>

<a id="configstudio-40a4c4b87082"></a>
## 默认点击容差 px · NumberField · L541

设置当前交互状态是否显示标签以及外观覆盖。未覆写时采用全局默认；点击范围继续与实际几何和标签位置一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L541](../../../../../src/configStudio/ConfigStudio.tsx#L541) |
| 类型／读值／回退 | `NumberField`；`baseline.hitTolerancePx` |
| 范围／单位／锁定 | `{"min": "0", "max": "80"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => onChange({ ...engine, interactionBaselines: { ...engine.interactionBaselines, [geometry]: { ...baseline, hitTolerancePx: value ?? 0 } } })
```

</details>

<a id="configstudio-87155617e6ed"></a>
## 启用 · input · L546

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L546](../../../../../src/configStudio/ConfigStudio.tsx#L546) |
| 类型／读值／回退 | `checkbox`；`baseline[state].enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateState(state, { enabled: event.target.checked })
```

</details>

<a id="configstudio-3d44940547a5"></a>
## 描边颜色 · input · L547

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L547](../../../../../src/configStudio/ConfigStudio.tsx#L547) |
| 类型／读值／回退 | `color`；`baseline[state].strokeColor` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateState(state, { strokeColor: event.target.value })
```

</details>

<a id="configstudio-05c153f42c4d"></a>
## 描边粗细 · NumberField · L548

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L548](../../../../../src/configStudio/ConfigStudio.tsx#L548) |
| 类型／读值／回退 | `NumberField`；`baseline[state].strokeWidth` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.5"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateState(state, { strokeWidth: value ?? 0 })
```

</details>

<a id="configstudio-331861f0e7f7"></a>
## 描边透明度 · OpacityField · L549

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L549](../../../../../src/configStudio/ConfigStudio.tsx#L549) |
| 类型／读值／回退 | `OpacityField`；`baseline[state].strokeOpacity` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateState(state, { strokeOpacity: value })
```

</details>

<a id="configstudio-0507063ce981"></a>
## 填色颜色 · input · L550

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L550](../../../../../src/configStudio/ConfigStudio.tsx#L550) |
| 类型／读值／回退 | `color`；`baseline[state].fillColor ?? baseline[state].strokeColor` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateState(state, { fillColor: event.target.value })
```

</details>

<a id="configstudio-0f9e11959c16"></a>
## 填色透明度 · OpacityField · L551

设置当前描边或填充的不透明程度，0 为完全透明，1 为完全不透明；不会改变碰撞几何或源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L551](../../../../../src/configStudio/ConfigStudio.tsx#L551) |
| 类型／读值／回退 | `OpacityField`；`baseline[state].fillOpacity` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateState(state, { fillOpacity: value })
```

</details>

<a id="configstudio-aa4e2cc51863"></a>
## zIndex 偏移 · NumberField · L552

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L552](../../../../../src/configStudio/ConfigStudio.tsx#L552) |
| 类型／读值／回退 | `NumberField`；`baseline[state].zIndexOffset` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateState(state, { zIndexOffset: value })
```

</details>

<a id="configstudio-62683f47d023"></a>
## Label 优先级 · NumberField · L553

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L553](../../../../../src/configStudio/ConfigStudio.tsx#L553) |
| 类型／读值／回退 | `NumberField`；`baseline[state].labelPriority` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => updateState(state, { labelPriority: value })
```

</details>

<a id="configstudio-101d1d8b5073"></a>
## 强制显示 Label · input · L554

设置当前交互状态是否显示标签以及外观覆盖。未覆写时采用全局默认；点击范围继续与实际几何和标签位置一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L554](../../../../../src/configStudio/ConfigStudio.tsx#L554) |
| 类型／读值／回退 | `checkbox`；`baseline[state].forceShowLabel !== false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='common'` |
| 重复行／动态项来源 | `interactionStates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updateState(state, { forceShowLabel: event.target.checked })
```

</details>

<a id="configstudio-d5ef4463afec"></a>
## 新建绑定 · button · L582

本项用于“新建绑定”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L582](../../../../../src/configStudio/ConfigStudio.tsx#L582) |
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
create
```

</details>

<a id="configstudio-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L590

本项用于“HelpControl”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L590](../../../../../src/configStudio/ConfigStudio.tsx#L590) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-423003768793"></a>
## binding.label.zh · input · L590

本项用于“binding.label.zh”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L590](../../../../../src/configStudio/ConfigStudio.tsx#L590) |
| 类型／读值／回退 | `text`；`binding.label.zh` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(binding.id, { label: { zh: event.target.value, en: binding.label.en } })
```

</details>

<a id="configstudio-fc206d074ffe"></a>
## 启用 · input · L591

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L591](../../../../../src/configStudio/ConfigStudio.tsx#L591) |
| 类型／读值／回退 | `checkbox`；`binding.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(binding.id, { enabled: event.target.checked })
```

</details>

<a id="configstudio-28c7f087cccb"></a>
## 成员显示 · select · L592

设置附属成员仅在主结构上下文激活时显示，或使用当前分支指定的成员显示方式；主附属关联必须可解析。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L592](../../../../../src/configStudio/ConfigStudio.tsx#L592) |
| 类型／读值／回退 | `select`；`binding.profile` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "default", "label": "关联成员"}, {"value": "keep-host-context", "label": "保留主结构上下文"}, {"value": "show-active-member-only", "label": "仅当前成员"}]` |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(binding.id, { profile: event.target.value as ContextBinding['profile'] })
```

</details>

<a id="configstudio-8d2614fe0962"></a>
## 删除 · button · L593

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L593](../../../../../src/configStudio/ConfigStudio.tsx#L593) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...config, contextBindings: bindings.filter((item) => item.id !== binding.id) })
```

</details>

<a id="configstudio-1916eb031ef8"></a>
## 分类 · select · L601

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L601](../../../../../src/configStudio/ConfigStudio.tsx#L601) |
| 类型／读值／回退 | `select`；`current?.nodeId ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择分类"}, {"value": "node.nodeId", "label": "{nodeLabel(node)}"}]` |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `(['host', 'member'] as const)；related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => selectEndpoint(binding, side, event.target.value)
```

</details>

<a id="configstudio-0ce46436a3f0"></a>
## 引用字段 · select · L602

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L602](../../../../../src/configStudio/ConfigStudio.tsx#L602) |
| 类型／读值／回退 | `select`；`endpoint.referenceField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择字段"}, {"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `(['host', 'member'] as const)；related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(binding.id, { [side]: { ...endpoint, referenceField: event.target.value } } as Partial<ContextBinding>)
```

</details>

<a id="configstudio-21adde44a340"></a>
## 附属/单元切换字段（可选） · select · L606

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L606](../../../../../src/configStudio/ConfigStudio.tsx#L606) |
| 类型／读值／回退 | `select`；`binding.memberSelectorField ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "默认 ID"}, {"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `related.length` |
| 重复行／动态项来源 | `related` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(binding.id, { memberSelectorField: event.target.value || undefined })
```

</details>

<a id="configstudio-e7aba568d559"></a>
## · 挂载记录 {records.length} · summary · L617

展开／收起“· 挂载记录 {records.length}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L617](../../../../../src/configStudio/ConfigStudio.tsx#L617) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-6ba42a000766"></a>
## 迁移到 {formatContractRevision(CONTRACT_CAPABILITIES.latest)} 草稿 · button · L964

本项用于“迁移到 {formatContractRevision(CONTRACT_CAPABILITIES.latest)} 草稿”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "hasRegionDraft\|\|packageBusy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workingConfig.contractRevision&lt;CONTRACT_CAPABILITIES.latest` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{try{const base=workingConfig.contractRevision<13?migrateConfigToR13(workingConfig).config:workingConfig;const next=migratePackageToContract({...base,revision:workingConfig.revision});setMigrationAttachment({...getWorkspaceState().migration,report:next.report},next.config,workingConfig);if(next.report.changes.some(change=>change.kind==='unresolved')){setMessage('迁移还有待处理项。请按迁移处理提示修正当前来源配置后重试。');return;}beginCandidate(next.config,'migration');setSelectedId('');setEditorExpanded(true);setMessage('已建立 '+formatContractRevision(next.config.contractRevision)+' 整包候选；区域保存仅暂存，最终从顶部核验保存。');}catch(error){setMessage(String(error));}}
```

</details>

<a id="configstudio-301ea7188abf"></a>
## 读取并核验当前 Web 正式配置，清除本机工作区后恢复默认。 · button · L964

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "hasRegionDraft\|\|packageDraft\|\|packageBusy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void restoreFormalDefault()
```

</details>

<a id="configstudio-22fb6a3c9d4b"></a>
## `完整包 ${formatContractRevision(migrationMinimumRevision())} 起自动迁移到 ${formatContractRevision(CONTRACT_CAPABILITIES.latest)} 候选；原件保留，须核验后保存。` · button · L964

本项用于“`完整包 ${formatContractRevision(migrationMinimumRevision())} 起自动迁移到 ${formatContractRevision(CONTRACT_CAPABILITI”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "importBusy\|\|hasRegionDraft\|\|packageDraft\|\|packageBusy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => uploadRef.current?.click()
```

</details>

<a id="configstudio-7e15c005ea9a"></a>
## 迁移提示 · button · L964

本项用于“迁移提示”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workspace.migration&&migrationVisibility==='closed'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setMigrationVisibility('expanded')
```

</details>

<a id="configstudio-009cab80de83"></a>
## {editorExpanded ? '显示验证器' : '编辑器全屏'} · button · L964

本项用于“{editorExpanded ? '显示验证器' : '编辑器全屏'}”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!selected\|\|activeTab!=='features'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `activeTab==='features'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => setEditorExpanded((value) => !value)
```

</details>

<a id="configstudio-ff3fc8e2d53b"></a>
## 关闭 · button · L964

本项用于“关闭”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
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
() => { if(packageBusy||importBusy)return;onClose(); }
```

</details>

<a id="configstudio-c2b559c71890"></a>
## 取消导入 · button · L964

本项用于“取消导入”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `importing` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>importController.current?.abort()
```

</details>

<a id="configstudio-06ca8f550b97"></a>
## input · input · L964

选择标准原生输入文件；接受扩展名见下表。文件按该入口解析为草稿／候选，选择文件不直接发布。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L964](../../../../../src/configStudio/ConfigStudio.tsx#L964) |
| 类型／读值／回退 | `file`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"accept": ".zip,.json,application/zip,application/json"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => void importPackage(event.target.files?.[0])
```

</details>

<a id="configstudio-8e06ae9ff027"></a>
## 总体规则 · button · L965

本项用于“总体规则”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L965](../../../../../src/configStudio/ConfigStudio.tsx#L965) |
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
()=>switchTab('general')
```

</details>

<a id="configstudio-ff4b38af2cd6"></a>
## 要素设计 · button · L965

本项用于“要素设计”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L965](../../../../../src/configStudio/ConfigStudio.tsx#L965) |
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
() => switchTab('features')
```

</details>

<a id="configstudio-973f3829ac31"></a>
## 工作流设计 · button · L965

本项用于“工作流设计”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L965](../../../../../src/configStudio/ConfigStudio.tsx#L965) |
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
() => switchTab('workflows')
```

</details>

<a id="configstudio-50d7d7acbc3b"></a>
## 查看上次报告 · button · L966

本项用于“查看上次报告”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L966](../../../../../src/configStudio/ConfigStudio.tsx#L966) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workspace.importedDiagnostic` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setShowImported(true)
```

</details>

<a id="configstudio-8e14a585b1ab"></a>
## 确认并重新核验 · button · L968

本项用于“确认并重新核验”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L968](../../../../../src/configStudio/ConfigStudio.tsx#L968) |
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
()=>{if(importReview)applyImportedPackage(importReview,true);setImportReview(undefined);}
```

</details>

<a id="configstudio-9e85f58e3d02"></a>
## 核验整包草稿 · button · L971

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L971](../../../../../src/configStudio/ConfigStudio.tsx#L971) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "hasRegionDraft\|\|packageBusy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `packageCandidate` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
validatePackageCandidate
```

</details>

<a id="configstudio-3045a26f906d"></a>
## 保存整包草稿 · button · L972

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L972](../../../../../src/configStudio/ConfigStudio.tsx#L972) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "hasRegionDraft\|\|packageBusy\|\|!packageReport?.valid"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `packageCandidate` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => void savePackageCandidate()
```

</details>

<a id="configstudio-e46ece2ba14d"></a>
## 放弃整包草稿 · button · L973

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L973](../../../../../src/configStudio/ConfigStudio.tsx#L973) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "hasRegionDraft\|\|packageBusy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `packageCandidate` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => void discardPackageCandidate()
```

</details>

<a id="configstudio-e12947c567f6"></a>
## 样例状态 · select · L975

切换验证器的几何尺度和多部件样例，使用当前有效规则观察标签、偏移、碰撞及点击。只改变验证样例，不保存为分类数据。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L975](../../../../../src/configStudio/ConfigStudio.tsx#L975) |
| 类型／读值／回退 | `select`；`activeScenario` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "item.id", "label": "{item.label}"}]` |
| 分支／依赖 | `activeScenario；selected && !editorExpanded；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setScenario(event.target.value)
```

</details>

<a id="configstudio-aa85b39f8472"></a>
## 要素全局设置 · summary · L977

展开／收起“要素全局设置”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L977](../../../../../src/configStudio/ConfigStudio.tsx#L977) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workingConfig.contractRevision&gt;=19；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-53c48cd9be6c"></a>
## 下载旧引擎草稿原件 · button · L996

本项用于“下载旧引擎草稿原件”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L996](../../../../../src/configStudio/ConfigStudio.tsx#L996) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `engineDraft&&!engineDraft.section；workingConfig.contractRevision&gt;=19；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void captureImportOriginal(new File([JSON.stringify(engineDraft,null,2)],'旧引擎草稿.json',{type:'application/json'})).then(downloadOriginal).catch(error=>setMessage(String(error)))
```

</details>

<a id="configstudio-f7622dd977b5"></a>
## 读取旧草稿 · {title} · button · L997

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L997](../../../../../src/configStudio/ConfigStudio.tsx#L997) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "engineDraft.recovered?.includes(section)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `engineDraft&&!engineDraft.section；workingConfig.contractRevision&gt;=19；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | `([['common','通用设置'],['interactionBaselines','统一交互基准']] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{try{if(workingConfig.engine)setEngineDraft(splitLegacyEngineDraft(workingConfig.engine,engineDraft,section));}catch(error){setMessage(String(error));}}
```

</details>

<a id="configstudio-743bcf1d3969"></a>
## 放弃旧引擎草稿 · button · L998

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L998](../../../../../src/configStudio/ConfigStudio.tsx#L998) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `engineDraft&&!engineDraft.section；workingConfig.contractRevision&gt;=19；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{if(window.confirm('放弃未恢复的旧引擎草稿？'))setEngineDraft(null);}
```

</details>

<a id="configstudio-a321d4616b31"></a>
## 核验整棵 Class 树 · button · L1000

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1000](../../../../../src/configStudio/ConfigStudio.tsx#L1000) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "editing\|\|categoryHasDraft"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
validateTree
```

</details>

<a id="configstudio-d07c9e644dfe"></a>
## 保存 Class 树到总配置 · button · L1000

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1000](../../../../../src/configStudio/ConfigStudio.tsx#L1000) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "editing\|\|categoryHasDraft\|\|!treeReport?.valid"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void saveTree()
```

</details>

<a id="configstudio-932a858c5c58"></a>
## 放弃导入 Class 树 · button · L1000

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1000](../../../../../src/configStudio/ConfigStudio.tsx#L1000) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
discardTree
```

</details>

<a id="configstudio-9f3abae198db"></a>
## 注入差异 · summary · L1000

展开／收起“注入差异”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1000](../../../../../src/configStudio/ConfigStudio.tsx#L1000) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="configstudio-2638ddfee1e3"></a>
## 编辑分类 · CategoryPathPicker · L1001

本项用于“编辑分类”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1001](../../../../../src/configStudio/ConfigStudio.tsx#L1001) |
| 类型／读值／回退 | `CategoryPathPicker`；`selected?.path??{class:''}` |
| 范围／单位／锁定 | `{"disabled": "editing\|\|categoryHasDraft"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
path=>{const node=config.nodes.find(item=>classificationPathKey(item.path)===classificationPathKey(path));setSelectedId(node?.nodeId??'');setEditorExpanded(!node);}
```

</details>

<a id="configstudio-5d5e90c8dfb4"></a>
## 删除当前分类及其子分类 · button · L1001

删除当前分类及其子分类；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1001](../../../../../src/configStudio/ConfigStudio.tsx#L1001) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!selected\|\|hasRegionDraft\|\|Boolean(treeSession)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
requestCategoryDeletion
```

</details>

<a id="configstudio-54a069ae3be3"></a>
## 核验分类草稿 · button · L1001

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1001](../../../../../src/configStudio/ConfigStudio.tsx#L1001) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `draftConfig&&!editing&&!treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
validate
```

</details>

<a id="configstudio-a39b4f0ac890"></a>
## 保存分类草稿 · button · L1001

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1001](../../../../../src/configStudio/ConfigStudio.tsx#L1001) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!report?.valid"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `draftConfig&&!editing&&!treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void save()
```

</details>

<a id="configstudio-a87e80d0b241"></a>
## 放弃分类草稿 · button · L1001

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1001](../../../../../src/configStudio/ConfigStudio.tsx#L1001) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `draftConfig&&!editing&&!treeSession；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void discard()
```

</details>

<a id="configstudio-77516b743dbf"></a>
## 核验全局草稿 · button · L1002

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!selected；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
validate
```

</details>

<a id="configstudio-e36fc16b2e78"></a>
## 保存 · button · L1002

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing\|\|!report?.valid"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!selected；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
save
```

</details>

<a id="configstudio-8af6bb1db6af"></a>
## 放弃草稿 · button · L1002

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!selected；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
discard
```

</details>

<a id="configstudio-f60263ea9451"></a>
## {editing ? '已读取草稿' : '读取分类'} · button · L1002

本项用于“{editing ? '已读取草稿' : '读取分类'}”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
readSelected
```

</details>

<a id="configstudio-ec481956727d"></a>
## 核验 · button · L1002

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
validate
```

</details>

<a id="configstudio-e36fc16b2e78-1"></a>
## 保存 · button · L1002

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing \|\| (treeSession?Boolean(report&&categoryDraftReport(report).issues.some(issue=&gt;issue.severity==='error'&&issue.path.startsWith('nodes/'+selectedId)))\|\|!report:!report?.valid)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
save
```

</details>

<a id="configstudio-e89b7103e907"></a>
## 暂存节点 · button · L1002

本项用于“暂存节点”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!treeSession；!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void stageCategoryNode()
```

</details>

<a id="configstudio-8af6bb1db6af-1"></a>
## 放弃草稿 · button · L1002

该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!editing"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
discard
```

</details>

<a id="configstudio-9e18d98bea47"></a>
## selected.inheritDown?.[key] ?? (key!=='search') · input · L1002

本项用于“selected.inheritDown?.[key] ?? (key!=='search')”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1002](../../../../../src/configStudio/ConfigStudio.tsx#L1002) |
| 类型／读值／回退 | `checkbox`；`selected.inheritDown?.[key] ?? (key!=='search')` |
| 范围／单位／锁定 | `{"disabled": "!editing\|\|(config.contractRevision&gt;=18&&key!=='fields'&&!selected.inheritDown?.fields)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | `(config.contractRevision&gt;=18?['fields','display','card','search'] as const:['fields','display','card'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => {try{setConfig(changeNodeInheritance(config,selected.nodeId,key,event.target.checked));}catch(error){setMessage(String(error));}}
```

</details>

<a id="configstudio-660eb06a3c74"></a>
## 几何类型 · select · L1003

选择点、线、面或暂不指定。上级可保持空置；最终分类须直接指定或继承明确几何。绘制输出和渲染规则必须与之兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1003](../../../../../src/configStudio/ConfigStudio.tsx#L1003) |
| 类型／读值／回退 | `select`；`geometry ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "暂不指定"}, {"value": "item", "label": "{geometryLabel[item]}"}]` |
| 分支／依赖 | `editing；!(!selected)；!(activeTab === 'workflows')；!(activeTab==='general')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => { const next = event.target.value as GeometryKind; updateSelected((node) => ({ ...node, geometryType: next || undefined, geometryProfiles: next ? { [next]: node.geometryProfiles[next] ?? editableGeometryProfile(next, config.contractRevision) } : {} })); }
```

</details>

<a id="configstudio-394d89a62e9b"></a>
## 取消保存 · button · L1004

本项用于“取消保存”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1004](../../../../../src/configStudio/ConfigStudio.tsx#L1004) |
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
()=>finishImpact(false)
```

</details>

<a id="configstudio-9eaf1d82f2b7"></a>
## Confirm application changes · button · L1004

本项用于“Confirm application changes”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1004](../../../../../src/configStudio/ConfigStudio.tsx#L1004) |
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
()=>finishImpact(true)
```

</details>

<a id="configstudio-2e4583834ca8"></a>
## 按上游约束修正后继续 · button · L1004

本项用于“按上游约束修正后继续”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1004](../../../../../src/configStudio/ConfigStudio.tsx#L1004) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `importConflict` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{try{applyCategoryImport(prepareCategoryImport(config,importConflict.artifact,true));}catch(error){setMessage(String(error));}}
```

</details>

<a id="configstudio-7040b32c9d62"></a>
## 取消导入 · button · L1004

本项用于“取消导入”。该文件同时承载区域事务、分类字段和内嵌渲染编辑。先按实际面板定位；顶部整包操作、节点草稿保存、Class 树暂存和显示验证器属于不同状态。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ConfigStudio；[源码 L1004](../../../../../src/configStudio/ConfigStudio.tsx#L1004) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `importConflict` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setImportConflict(null)
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### geometries
```tsx
['Point', 'LineString', 'Polygon']
```

### interactionStates
```tsx
['hover', 'selected', 'searchResult', 'editing', 'deletionMarked']
```

### anchorCandidates
```tsx
['C', 'N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW'] as const
```

### labelPlacementOptions
```tsx
[
  ['center', '中心'], ['N', '上方'], ['S', '下方'], ['E', '右侧'], ['W', '左侧'],
  ['NE', '右上'], ['NW', '左上'], ['SE', '右下'], ['SW', '左下'],
  ['aboveLine', '线条上方'], ['belowLine', '线条下方'], ['near', '近锚点（兼容旧包）'],
]
```

### next
```tsx
[...rules]
```

### levels
```tsx
['class', 'kind', 'skind', 'skind2']
```

### next
```tsx
[...node.fields],from=next.findIndex(item=>item.fieldId===move.from);if(from<0)return;const [item]=next.splice(from,1),to=next.findIndex(item=>item.fieldId===move.to);if(to<0)return;next.splice(to+(move.after?1:0),0,item);onChange({...node,fields:next});}} onStep={offset=>{const group=fields.filter(item=>local.has(item.fieldId)),at=group.findIndex(item=>item.fieldId===field.fieldId),target=group[at+offset]
```

### next
```tsx
[...node.fields],a=next.findIndex(item=>item.fieldId===field.fieldId),b=next.findIndex(item=>item.fieldId===target.fieldId);[next[a],next[b]]=[next[b],next[a]]
```

### recovered
```tsx
[...source.recovered??[],current.section]
```

### opened
```tsx
[...(previous[activeTab]??[]).filter(value=>!rendered.has(value)),...details().flatMap(item=>item.open?[key(item)]:[])]
```
