# RenderRuleExtensionsEditor：逐控件参考


首选优先候选补充：真实Point固定符号的非中心aroundAnchor自动路径，先检查标签位置及其X/Y，失败后才按数组顺序检查去重备选。列表缺少首选不会取消首选，空列表只检查首选；最多八个总位置，失败隐藏。历史缓存不能抢占首选，拖动冻结保留。工作台显示实际执行顺序与首选失败诊断，不写新c27字段、不重排正式配置；其他模式保持原语义。详见[权威显示说明](../../../05-display.md)。

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="renderruleextensionseditor-f1f1c95c53da"></a>
## {label} · input · L13

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L13](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L13) |
| 类型／读值／回退 | `number`；`number` |
| 范围／单位／锁定 | `{"min": "signed ? undefined : min", "max": "max", "step": "step", "disabled": "disabled"}` |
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

<a id="renderruleextensionseditor-3ca532bafbd2"></a>
## {label} · input · L17

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L17](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L17) |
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
(event) => onChange(event.target.checked)
```

</details>

<a id="renderruleextensionseditor-55f8e4de59fb"></a>
## {label} · select · L21

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L21](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L21) |
| 类型／读值／回退 | `select`；`String(value ?? '')` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | `[{"value": "", "label": "未设置（继承）"}, {"value": "key", "label": "{text}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange(event.target.value || undefined)
```

</details>

<a id="renderruleextensionseditor-878c923c26d3"></a>
## 扩展规则 · summary · L68

展开／收起“扩展规则”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L68](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L68) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!embedded` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-44af4112a928"></a>
## 通用文字、Pane 与点击 · summary · L70

展开／收起“通用文字、Pane 与点击”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-882773045e86"></a>
## 屏幕阈值 · Select · L70

选择采用当前规则的屏幕长度／面积门槛，还是沿用全局默认。它用于控制过小几何的显示，单位按线长或面积分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`ext.screenGate?.mode ?? 'inherit'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['inherit', '继承全局'], ['override', '本规则覆盖']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(mode) => patch({ ...ext, screenGate: { ...ext.screenGate, mode: (mode ?? 'inherit') as 'inherit' | 'override' } })
```

</details>

<a id="renderruleextensionseditor-ebbf5c116617"></a>
## 面最小屏幕面积 px² · NumberInput · L70

面投影到屏幕后达到此面积才通过相应显示门槛，单位为平方像素。零表示不额外限制，源几何面积不改变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`ext.screenGate?.minScreenAreaPx` |
| 范围／单位／锁定 | `{"disabled": "ext.screenGate?.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon'；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, screenGate: { ...ext.screenGate, mode: ext.screenGate?.mode ?? 'inherit', minScreenAreaPx: value } })
```

</details>

<a id="renderruleextensionseditor-63eae85b0199"></a>
## 线最小屏幕长度 px · NumberInput · L70

路径达到此长度才采用对应沿线文字方式；短于阈值会转入所选回退。带 px 的项使用屏幕长度，世界值项使用原坐标距离。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`ext.screenGate?.minScreenLengthPx` |
| 范围／单位／锁定 | `{"disabled": "ext.screenGate?.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, screenGate: { ...ext.screenGate, mode: ext.screenGate?.mode ?? 'inherit', minScreenLengthPx: value } })
```

</details>

<a id="renderruleextensionseditor-09dc3cf0515a"></a>
## Pane · Select · L70

控制渲染所在图层和相对显示顺序。Pane 与 zIndex 影响绘制先后，不改变字段分类或源几何。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`ext.pane ?? 'auto'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['auto', '自动'], ['overlay', '普通线面'], ['overlay-top', '顶层线面'], ['point', '普通点'], ['point-top', '顶层点']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, pane: value as any })
```

</details>

<a id="renderruleextensionseditor-ea02c61719d2"></a>
## 几何 zIndex 偏移 · input · L70

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `number`；`rule.geometryStack.zIndexOffset ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.geometryStack；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, geometryStack: { ...rule.geometryStack!, zIndexOffset: e.target.value === '' ? undefined : Number(e.target.value) } })
```

</details>

<a id="renderruleextensionseditor-f77af4775ead"></a>
## 几何 Pane 名称覆盖 · input · L70

控制渲染所在图层和相对显示顺序。Pane 与 zIndex 影响绘制先后，不改变字段分类或源几何。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `text`；`rule.geometryStack.pane ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.geometryStack；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...rule, geometryStack: { ...rule.geometryStack!, pane: e.target.value || undefined } })
```

</details>

<a id="renderruleextensionseditor-778758f20ad9"></a>
## 点击容差 px · NumberInput · L70

设置当前交互状态是否显示标签以及外观覆盖。未覆写时采用全局默认；点击范围继续与实际几何和标签位置一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`ext.hitTolerancePx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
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

<a id="renderruleextensionseditor-c977598ffbc0"></a>
## Label 最大字符 · NumberInput · L70

限制标签最多展示的字符数，超长内容使用截断和回退策略。完整文字仍保存在记录中。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`labelText.maxChars ?? 10` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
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

<a id="renderruleextensionseditor-2f49d4ab0bc1"></a>
## Label 最小字符 · NumberInput · L70

控制截断后至少保留的字符数量，避免标签失去可辨认内容；仍须满足实际可用空间。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`labelText.minChars` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, minChars: value } })
```

</details>

<a id="renderruleextensionseditor-71721c93e347"></a>
## Label 最大行 · NumberInput · L70

限制文字标签最多显示的行数，碰撞和点击按实际行高计算，不改变原文本保存内容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`labelText.maxLines ?? 3` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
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

<a id="renderruleextensionseditor-a4dcb4c75674"></a>
## 截断后缀 · input · L70

限制可展示的文字长度或指定截断后缀。原记录文本完整保留，碰撞与点击按实际展示文字计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `text`；`labelText.suffix ?? '...'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, labelText: { ...labelText, suffix: event.target.value || undefined } })
```

</details>

<a id="renderruleextensionseditor-884bd5b755c6"></a>
## 空文字处理 · Select · L70

决定主来源和回退来源都没有文字时隐藏标签、显示 ID、显示分类还是使用占位内容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`labelText.emptyBehavior` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hide', '隐藏'], ['showID', '显示 ID'], ['showKind', '显示分类'], ['placeholder', '占位']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, emptyBehavior: value as any } })
```

</details>

<a id="renderruleextensionseditor-34340484f4ad"></a>
## 文字透明度（0–1） · NumberInput · L70

设置当前描边或填充的不透明程度，0 为完全透明，1 为完全不透明；不会改变碰撞几何或源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`labelText.opacity` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.05"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, opacity: value } })
```

</details>

<a id="renderruleextensionseditor-db2296c74a77"></a>
## 允许截断 · Toggle · L70

限制可展示的文字长度或指定截断后缀。原记录文本完整保留，碰撞与点击按实际展示文字计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Toggle`；`labelText.abbreviationEnabled ?? true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, abbreviationEnabled: value } })
```

</details>

<a id="renderruleextensionseditor-61b5ee114fa1"></a>
## 允许多行 · Toggle · L70

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Toggle`；`labelText.multiline ?? true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, multiline: value } })
```

</details>

<a id="renderruleextensionseditor-882773045e86-1"></a>
## 屏幕阈值 · Select · L70

选择采用当前规则的屏幕长度／面积门槛，还是沿用全局默认。它用于控制过小几何的显示，单位按线长或面积分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`ext.screenGate?.mode ?? 'inherit'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['inherit', '继承全局'], ['override', '本规则覆盖']]` |
| 分支／依赖 | `part === 'admission'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(mode) => patch({ ...ext, screenGate: { ...ext.screenGate, mode: (mode ?? 'inherit') as 'inherit' | 'override' } })
```

</details>

<a id="renderruleextensionseditor-ebbf5c116617-1"></a>
## 面最小屏幕面积 px² · NumberInput · L70

面投影到屏幕后达到此面积才通过相应显示门槛，单位为平方像素。零表示不额外限制，源几何面积不改变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`ext.screenGate?.minScreenAreaPx` |
| 范围／单位／锁定 | `{"disabled": "ext.screenGate?.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon'；part === 'admission'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, screenGate: { ...ext.screenGate, mode: ext.screenGate?.mode ?? 'inherit', minScreenAreaPx: value } })
```

</details>

<a id="renderruleextensionseditor-63eae85b0199-1"></a>
## 线最小屏幕长度 px · NumberInput · L70

路径达到此长度才采用对应沿线文字方式；短于阈值会转入所选回退。带 px 的项使用屏幕长度，世界值项使用原坐标距离。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`ext.screenGate?.minScreenLengthPx` |
| 范围／单位／锁定 | `{"disabled": "ext.screenGate?.mode !== 'override'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString'；part === 'admission'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, screenGate: { ...ext.screenGate, mode: ext.screenGate?.mode ?? 'inherit', minScreenLengthPx: value } })
```

</details>

<a id="renderruleextensionseditor-09dc3cf0515a-1"></a>
## Pane · Select · L70

控制渲染所在图层和相对显示顺序。Pane 与 zIndex 影响绘制先后，不改变字段分类或源几何。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`ext.pane ?? 'auto'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['auto', '自动'], ['overlay', '普通线面'], ['overlay-top', '顶层线面'], ['point', '普通点'], ['point-top', '顶层点']]` |
| 分支／依赖 | `part === 'admission'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, pane: value as any })
```

</details>

<a id="renderruleextensionseditor-778758f20ad9-1"></a>
## 点击容差 px · NumberInput · L70

设置当前交互状态是否显示标签以及外观覆盖。未覆写时采用全局默认；点击范围继续与实际几何和标签位置一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`ext.hitTolerancePx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'admission'` |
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

<a id="renderruleextensionseditor-c977598ffbc0-1"></a>
## Label 最大字符 · NumberInput · L70

限制标签最多展示的字符数，超长内容使用截断和回退策略。完整文字仍保存在记录中。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`labelText.maxChars ?? 10` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'text'` |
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

<a id="renderruleextensionseditor-71721c93e347-1"></a>
## Label 最大行 · NumberInput · L70

限制文字标签最多显示的行数，碰撞和点击按实际行高计算，不改变原文本保存内容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `NumberInput`；`labelText.maxLines ?? 3` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'text'` |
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

<a id="renderruleextensionseditor-a4dcb4c75674-1"></a>
## 截断后缀 · input · L70

限制可展示的文字长度或指定截断后缀。原记录文本完整保留，碰撞与点击按实际展示文字计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `text`；`labelText.suffix ?? '...'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'text'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, labelText: { ...labelText, suffix: event.target.value || undefined } })
```

</details>

<a id="renderruleextensionseditor-db2296c74a77-1"></a>
## 允许截断 · Toggle · L70

限制可展示的文字长度或指定截断后缀。原记录文本完整保留，碰撞与点击按实际展示文字计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Toggle`；`labelText.abbreviationEnabled ?? true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'text'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, abbreviationEnabled: value } })
```

</details>

<a id="renderruleextensionseditor-61b5ee114fa1-1"></a>
## 允许多行 · Toggle · L70

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Toggle`；`labelText.multiline ?? true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'text'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, labelText: { ...labelText, multiline: value } })
```

</details>

<a id="renderruleextensionseditor-f7393e876de2"></a>
## 无标签文字 · Select · L70

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`fallback.whenNoLabelText` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hideLabel', '隐藏'], ['showID', '显示 ID'], ['showClassKind', '显示分类'], ['placeholder', '占位']]` |
| 分支／依赖 | `part === 'text'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, fallback: { ...fallback, whenNoLabelText: value as any } })
```

</details>

<a id="renderruleextensionseditor-5dc105418dcf"></a>
## 几何无效 · Select · L70

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L70](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L70) |
| 类型／读值／回退 | `Select`；`fallback.whenGeometryInvalid` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['skip', '跳过']]` |
| 分支／依赖 | `part === 'text'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, fallback: { ...fallback, whenGeometryInvalid: value as any } })
```

</details>

<a id="renderruleextensionseditor-6517cc9e3eba"></a>
## 跨要素可见性与上下文关系 · summary · L71

展开／收起“跨要素可见性与上下文关系”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-1a9da61a05bf"></a>
## 可见性模式 · Select · L71

选择普通显示或按同 ID、关联记录、方向、主附属上下文等关系决定可见。选定模式后须配置对应有效字段与范围。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `Select`；`visibility.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['inherit', '继承'], ['always', '总是显示'], ['sameId', '同 ID 关系'], ['coincidentPoint', '重合点关系'], ['lineContainmentChoice', '贴线互斥选择'],...(config&&config.contractRevision&gt;=26?[['classificationLineChoice','按分类贴线互斥'] as [string,string]]:[]), ['activeContextMember', '仅活动上下文成员']]` |
| 分支／依赖 | `!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setVisibilityMode((value ?? 'inherit') as typeof visibility.mode)
```

</details>

<a id="renderruleextensionseditor-55285f30e95c"></a>
## 上下文绑定 · select · L71

选择已登记的主附属上下文关系，使成员显隐与当前激活主结构和层级同步。不能引用不存在或不适用的绑定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `select`；`visibility.activeContextMember?.bindingId ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "任意匹配绑定"}, {"value": "binding.id", "label": "{binding.id}"}]` |
| 分支／依赖 | `visibility.mode === 'activeContextMember'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, activeContextMember: { ...visibility.activeContextMember, bindingId: event.target.value || undefined } } })
```

</details>

<a id="renderruleextensionseditor-83a967d5527d"></a>
## 必须先选附属项 · Toggle · L71

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `Toggle`；`visibility.activeContextMember?.requireSelector` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'activeContextMember'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, visibility: { ...visibility, activeContextMember: { ...visibility.activeContextMember, requireSelector: value } } })
```

</details>

<a id="renderruleextensionseditor-b9620b7ee970"></a>
## 目标分类 · select · L71

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `select`；`targetNode(visibility.sameId?.target)?.nodeId ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择分类"}, {"value": "node.nodeId", "label": ""}]` |
| 分支／依赖 | `visibility.mode === 'sameId'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, sameId: { ...visibility.sameId!, target: selectTarget(event.target.value) } } })
```

</details>

<a id="renderruleextensionseditor-83dace4cbe78"></a>
## 本要素匹配字段 · select · L71

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `select`；`visibility.sameId?.sourceField ?? 'ID'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `visibility.mode === 'sameId'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, sameId: { ...visibility.sameId!, sourceField: event.target.value } } })
```

</details>

<a id="renderruleextensionseditor-34fa5e8832a7"></a>
## 目标匹配字段 · input · L71

用目标分类的此字段与当前来源值匹配，通常是 ID。更换目标分类后须重新选择，避免沿用不兼容字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `text`；`visibility.sameId?.targetField ?? 'ID'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'sameId'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, sameId: { ...visibility.sameId!, targetField: event.target.value } } })
```

</details>

<a id="renderruleextensionseditor-bc8716b951f4"></a>
## 命中后 · Select · L71

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `Select`；`visibility.sameId?.behavior` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hideIfExists', '隐藏当前'], ['showIfExists', '仅命中时允许显示当前要素']]` |
| 分支／依赖 | `visibility.mode === 'sameId'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, visibility: { ...visibility, sameId: { ...visibility.sameId!, behavior: (value ?? 'hideIfExists') as any } } })
```

</details>

<a id="renderruleextensionseditor-de676bf1a3cf"></a>
## 目标分类 · select · L71

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `select`；`targetNode(visibility.coincidentPoint?.target)?.nodeId ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择分类"}, {"value": "node.nodeId", "label": ""}]` |
| 分支／依赖 | `visibility.mode === 'coincidentPoint'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, coincidentPoint: { ...visibility.coincidentPoint!, target: selectTarget(event.target.value) } } })
```

</details>

<a id="renderruleextensionseditor-8acab023a57c"></a>
## 目标条件字段 · input · L71

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `text`；`visibility.coincidentPoint?.targetField ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'coincidentPoint'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, coincidentPoint: { ...visibility.coincidentPoint!, targetField: event.target.value || undefined } } })
```

</details>

<a id="renderruleextensionseditor-91b33cb4bc7f"></a>
## 目标字段等于 · input · L71

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `text`；`visibility.coincidentPoint?.targetEquals ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'coincidentPoint'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, coincidentPoint: { ...visibility.coincidentPoint!, targetEquals: event.target.value || undefined } } })
```

</details>

<a id="renderruleextensionseditor-4894385ac817"></a>
## 目标字段不等于 · input · L71

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `text`；`visibility.coincidentPoint?.targetNotEquals??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part；visibility.mode === 'coincidentPoint'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({...ext,visibility:{...visibility,coincidentPoint:{...visibility.coincidentPoint!,targetNotEquals:event.target.value||undefined}}})
```

</details>

<a id="renderruleextensionseditor-3640f1dddf0e"></a>
## 命中后 · Select · L71

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `Select`；`visibility.coincidentPoint?.behavior` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hideIfExists', '隐藏当前'], ['showIfExists', '仅命中时允许显示当前要素']]` |
| 分支／依赖 | `visibility.mode === 'coincidentPoint'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, visibility: { ...visibility, coincidentPoint: { ...visibility.coincidentPoint!, behavior: (value ?? 'hideIfExists') as any } } })
```

</details>

<a id="renderruleextensionseditor-f320c249efdb"></a>
## i?'高 Zoom 覆盖分类':'低 Zoom 主分类 · ClassificationScopeEditor · L71

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`visibility.classificationLineChoice?.[scope]??{rows:[]}` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode==='classificationLineChoice'&&config；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | `(['primaryScope','overlayScope'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value=>patch({...ext,visibility:{...visibility,classificationLineChoice:{...visibility.classificationLineChoice!,[scope]:value}}})
```

</details>

<a id="renderruleextensionseditor-8deb3e2c49fa"></a>
## 切换 Zoom · NumberInput · L71

在此逻辑 Zoom 开始采用较高缩放的可见值集合，仍与当前规则本身的 Zoom 区间同时成立。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `NumberInput`；`visibility.classificationLineChoice?.switchZoom` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode==='classificationLineChoice'&&config；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value=>patch({...ext,visibility:{...visibility,classificationLineChoice:{...visibility.classificationLineChoice!,switchZoom:value??8}}})
```

</details>

<a id="renderruleextensionseditor-6147930ce7f7"></a>
## 方向/类型字段 · select · L71

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `select`；`visibility.lineContainmentChoice?.field ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `visibility.mode === 'lineContainmentChoice'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, lineContainmentChoice: { ...visibility.lineContainmentChoice!, field: event.target.value } } })
```

</details>

<a id="renderruleextensionseditor-1a241c1a048e"></a>
## 低 Zoom 主值 · input · L71

方向等可见性字段在较低逻辑 Zoom 只保留的主显示值。例如铁路展示线可仅保留 direction=3。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `text`；`visibility.lineContainmentChoice?.primaryValue ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'lineContainmentChoice'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, lineContainmentChoice: { ...visibility.lineContainmentChoice!, primaryValue: event.target.value } } })
```

</details>

<a id="renderruleextensionseditor-8ab114ebcb0b"></a>
## 高 Zoom 覆盖值（逗号） · input · L71

达到切换 Zoom 后额外允许显示的字段值，按逗号分隔。它与低 Zoom 主值共同决定方向过滤。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `text`；`(visibility.lineContainmentChoice?.overlayValues ?? []).join(',')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'lineContainmentChoice'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, visibility: { ...visibility, lineContainmentChoice: { ...visibility.lineContainmentChoice!, overlayValues: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) } } })
```

</details>

<a id="renderruleextensionseditor-074bb7b659ad"></a>
## 切换 Zoom · NumberInput · L71

在此逻辑 Zoom 开始采用较高缩放的可见值集合，仍与当前规则本身的 Zoom 区间同时成立。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L71](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L71) |
| 类型／读值／回退 | `NumberInput`；`visibility.lineContainmentChoice?.switchZoom` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `visibility.mode === 'lineContainmentChoice'；!part \|\| part==='visibility'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, visibility: { ...visibility, lineContainmentChoice: { ...visibility.lineContainmentChoice!, switchZoom: value ?? 8 } } })
```

</details>

<a id="renderruleextensionseditor-98e97afb2e58"></a>
## 面候选点与大面策略 · summary · L72

展开／收起“面候选点与大面策略”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-d3a8128567a1"></a>
## 候选模式 · Select · L72

选择面标签候选如何从几何内部生成。所有候选仍必须位于合法面内，并通过边距、碰撞和密度检查。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `Select`；`polygon.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['none', '无'], ['fixedInterior', '固定面内'], ['autoInteriorGrid', '自动面内网格'], ['largeFeatureGrid', '大面网格'], ['viewportAwareCandidateSet', '视窗候选集'], ['gridByWorldUnits', '世界单位网格']]` |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, mode: value as any } })
```

</details>

<a id="renderruleextensionseditor-a00c1bad445c"></a>
## 候选数量 · NumberInput · L72

限制候选采样数量或相邻候选距离，平衡可放置位置与计算量。像素项使用屏幕距离；减少数量可能降低拥挤位置的显示机会。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.count` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, count: value } })
```

</details>

<a id="renderruleextensionseditor-bc26c316fa1b"></a>
## 网格尺寸 · NumberInput · L72

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.gridSize` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, gridSize: value } })
```

</details>

<a id="renderruleextensionseditor-efd48b34ce2f"></a>
## 最小网格尺寸 · NumberInput · L72

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.gridMinSize` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, gridMinSize: value } })
```

</details>

<a id="renderruleextensionseditor-ec69e3d9d926"></a>
## 候选上限 · NumberInput · L72

限制候选采样数量或相邻候选距离，平衡可放置位置与计算量。像素项使用屏幕距离；减少数量可能降低拥挤位置的显示机会。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.maxCandidates` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, maxCandidates: value } })
```

</details>

<a id="renderruleextensionseditor-80a1e4d212c5"></a>
## 扫描上限 · NumberInput · L72

限制一次生成和检查的候选数量，平衡显示机会与计算量。超过预算按超额候选策略处理。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.scanMax` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, scanMax: value } })
```

</details>

<a id="renderruleextensionseditor-cb2b4b8839c4"></a>
## 大面候选阈值 px² · NumberInput · L72

面投影面积超过此平方像素阈值时使用大面候选策略，改善视窗只看到局部大面的标签位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.minScreenAreaPx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, minScreenAreaPx: value } })
```

</details>

<a id="renderruleextensionseditor-9e9c82c92843"></a>
## 候选切换阈值 · NumberInput · L72

控制新候选需要比旧位置好多少才切换，或需要移动多少屏幕像素才重算。增大可减少标签跳动，过大可能保留不理想位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `NumberInput`；`polygon.switchThreshold` |
| 范围／单位／锁定 | `{"min": "0", "step": "0.01"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part；geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, switchThreshold: value } })
```

</details>

<a id="renderruleextensionseditor-417f57c153f9"></a>
## 超额候选处理 · Select · L72

候选数量超过扫描预算时如何缩减或选择候选。结果仍接受相同的面内与碰撞约束。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `Select`；`polygon.overflow` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['rankedPrune', '按排名裁剪'], ['seededPrune', '稳定种子裁剪']]` |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, overflow: value as any } })
```

</details>

<a id="renderruleextensionseditor-dd5292c62c99"></a>
## 复用上次候选 · Toggle · L72

控制旧标签位置何时可复用以及哪些变化必须重算。文字、几何、世界和缩放变化不会沿用失效缓存，避免旧尺寸影响碰撞。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `Toggle`；`polygon.preferPreviousCandidate` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, preferPreviousCandidate: value } })
```

</details>

<a id="renderruleextensionseditor-20484aa012ae"></a>
## 允许视窗回退候选 · Toggle · L72

控制视窗内可见候选的搜索范围、间隔和碰撞矩形。缓冲使用屏幕像素；稳定候选优先，视窗回退仍须满足碰撞与预算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `Toggle`；`polygon.allowViewportFallback` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, allowViewportFallback: value } })
```

</details>

<a id="renderruleextensionseditor-42ab6331cc1b"></a>
## 偏好视窗中心 · Toggle · L72

给靠近当前视窗中心的面候选增加选择优势，便于局部浏览大面；不移动真实几何中心。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L72](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L72) |
| 类型／读值／回退 | `Toggle`；`polygon.preferViewportCenter` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && (!part \|\| part==='candidates')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, polygonCandidates: { ...polygon, preferViewportCenter: value } })
```

</details>

<a id="renderruleextensionseditor-222b55ed73c9"></a>
## 面候选权重与切换 · summary · L73

展开／收起“面候选权重与切换”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon'；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-38b317dbf9ae"></a>
## 面候选权重 · Select · L73

决定候选比较时是否按距中心等指标评分。它调整标签位置选择，与要素显示层级和碰撞重要性分别设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Select`；`polygon.weightMode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[["none","无"],["distanceToCenter","距离中心"]]` |
| 分支／依赖 | `geometry === 'Polygon'；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, polygonCandidates: { ...polygon, weightMode: value as any } })
```

</details>

<a id="renderruleextensionseditor-1b556b86dff0"></a>
## label · NumberInput · L73

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `NumberInput`；`polygon[key]` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon'；!part` |
| 重复行／动态项来源 | `([['weightedSwitchThreshold','权重切换阈值'],['reuseBonus','复用加权'],['edgePenalty','边缘惩罚']] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, polygonCandidates: { ...polygon, [key]: value } })
```

</details>

<a id="renderruleextensionseditor-1074986d113c"></a>
## 面候选偏向视窗 · Toggle · L73

优先考虑当前视窗可见的合法面内候选，使大面局部浏览仍能找到可读标签。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`polygon.viewportPreference` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon'；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, polygonCandidates: { ...polygon, viewportPreference: value } })
```

</details>

<a id="renderruleextensionseditor-3179d8b75a97"></a>
## 候选锚点与稳定性 · summary · L73

展开／收起“候选锚点与稳定性”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-f9270cff47f0"></a>
## 锚点策略 · Select · L73

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Select`；`ext.anchor?.strategy ?? 'inherit'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `geometry === 'LineString' ? [['inherit', '继承'], ['featureCenter', '要素中心'], ['lineCenter', '线中点'], ['lineCandidates', '线候选点']] : geometry === 'Polygon' ? [['inherit', '继承'], ['featureCenter', '要素中心'], ['interior', '面内'], ['visibleInterior', '可见面内']] : [['inherit', '继承'], ['featureCenter', '要素中心']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, strategy: value as any } })
```

</details>

<a id="renderruleextensionseditor-a15114f2c698"></a>
## 锚点 X 偏移 px · NumberInput · L73

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `NumberInput`；`ext.anchor?.offsetPx?.x` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, offsetPx: { x: value ?? 0, y: ext.anchor?.offsetPx?.y ?? 0 } } })
```

</details>

<a id="renderruleextensionseditor-785da32790fb"></a>
## 锚点 Y 偏移 px · NumberInput · L73

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `NumberInput`；`ext.anchor?.offsetPx?.y` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, offsetPx: { x: ext.anchor?.offsetPx?.x ?? 0, y: value ?? 0 } } })
```

</details>

<a id="renderruleextensionseditor-ee517fdc602e"></a>
## 允许面外锚点 · Toggle · L73

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`ext.anchor?.allowOutsideGeometry` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, allowOutsideGeometry: value } })
```

</details>

<a id="renderruleextensionseditor-ada64b5e2c14"></a>
## 要求锚点在面内 · Toggle · L73

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`ext.anchor?.requireInsideGeometry` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, requireInsideGeometry: value } })
```

</details>

<a id="renderruleextensionseditor-f5e194ba04b8"></a>
## candidate · Toggle · L73

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`ext.anchor?.candidates?.includes(candidate)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | `anchorCandidates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(checked) => { const values = new Set(ext.anchor?.candidates ?? []); if (checked) values.add(candidate); else values.delete(candidate); patch({ ...ext, anchor: { ...ext.anchor, candidates: [...values] } }); }
```

</details>

<a id="renderruleextensionseditor-721d23537ad7"></a>
## 稳定候选 · Toggle · L73

启用后优先保留已通过约束的旧候选，减少平移缩放跳动；文字、几何和世界变化仍会失效重算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`stability.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, enabled: value } })
```

</details>

<a id="renderruleextensionseditor-3cd703fbb0a2"></a>
## 缓存键 · Select · L73

选择稳定位置缓存按哪些上下文区分。配置只缓存派生的屏幕候选，不能混用不同世界、文字或几何的结果。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Select`；`stability.cacheKey` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['featureID', '要素 ID'], ['featureID+zoomBucket', 'ID + Zoom 桶'], ['featureID+mode', 'ID + 模式'], ['custom', '自定义']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, cacheKey: value as any } })
```

</details>

<a id="renderruleextensionseditor-f858eb355f92"></a>
## Zoom 桶尺寸 · NumberInput · L73

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `NumberInput`；`stability.zoomBucketSize` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, zoomBucketSize: value } })
```

</details>

<a id="renderruleextensionseditor-4eab947ea898"></a>
## 稳定滞后 px · NumberInput · L73

移动未超过此屏幕像素距离时保留旧候选，减少微小平移抖动；失效或碰撞失败仍会重新计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `NumberInput`；`stability.hysteresisPx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, hysteresisPx: value } })
```

</details>

<a id="renderruleextensionseditor-6b62d1cb2b63"></a>
## 平移冻结 · Toggle · L73

地图平移期间先保留已放置标签，减少连续重排；平移结束后按结束重算设置刷新。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`stability.freezeDuringPan` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, freezeDuringPan: value } })
```

</details>

<a id="renderruleextensionseditor-570dc3e9f693"></a>
## 移动结束重算 · Toggle · L73

地图停止平移后重新核验候选、碰撞与密度，避免冻结位置长期沿用。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`stability.recomputeOnMoveEnd` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, recomputeOnMoveEnd: value } })
```

</details>

<a id="renderruleextensionseditor-363632208a45"></a>
## 缩放结束重算 · Toggle · L73

地图缩放完成后使用新的逻辑 Zoom、投影尺寸和可见规则重新计算标签。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`stability.recomputeOnZoomEnd` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, recomputeOnZoomEnd: value } })
```

</details>

<a id="renderruleextensionseditor-502aeaeb46eb"></a>
## 复用前候选 · Toggle · L73

控制旧标签位置何时可复用以及哪些变化必须重算。文字、几何、世界和缩放变化不会沿用失效缓存，避免旧尺寸影响碰撞。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L73](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L73) |
| 类型／读值／回退 | `Toggle`；`stability.keepPreviousCandidate` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, keepPreviousCandidate: value } })
```

</details>

<a id="renderruleextensionseditor-222b55ed73c9-1"></a>
## 面候选权重与切换 · summary · L74

展开／收起“面候选权重与切换”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && part==='candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-38b317dbf9ae-1"></a>
## 面候选权重 · Select · L74

决定候选比较时是否按距中心等指标评分。它调整标签位置选择，与要素显示层级和碰撞重要性分别设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Select`；`polygon.weightMode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[["none","无"],["distanceToCenter","距离中心"]]` |
| 分支／依赖 | `geometry === 'Polygon' && part==='candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, polygonCandidates: { ...polygon, weightMode: value as any } })
```

</details>

<a id="renderruleextensionseditor-1b556b86dff0-1"></a>
## label · NumberInput · L74

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `NumberInput`；`polygon[key]` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && part==='candidates'` |
| 重复行／动态项来源 | `([['weightedSwitchThreshold','权重切换阈值'],['reuseBonus','复用加权'],['edgePenalty','边缘惩罚']] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, polygonCandidates: { ...polygon, [key]: value } })
```

</details>

<a id="renderruleextensionseditor-1074986d113c-1"></a>
## 面候选偏向视窗 · Toggle · L74

优先考虑当前视窗可见的合法面内候选，使大面局部浏览仍能找到可读标签。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`polygon.viewportPreference` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'Polygon' && part==='candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, polygonCandidates: { ...polygon, viewportPreference: value } })
```

</details>

<a id="renderruleextensionseditor-f9270cff47f0-1"></a>
## 锚点策略 · Select · L74

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Select`；`ext.anchor?.strategy ?? 'inherit'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `geometry === 'LineString' ? [['inherit', '继承'], ['featureCenter', '要素中心'], ['lineCenter', '线中点'], ['lineCandidates', '线候选点']] : geometry === 'Polygon' ? [['inherit', '继承'], ['featureCenter', '要素中心'], ['interior', '面内'], ['visibleInterior', '可见面内']] : [['inherit', '继承'], ['featureCenter', '要素中心']]` |
| 分支／依赖 | `part === 'candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, strategy: value as any } })
```

</details>

<a id="renderruleextensionseditor-a15114f2c698-1"></a>
## 锚点 X 偏移 px · NumberInput · L74

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `NumberInput`；`ext.anchor?.offsetPx?.x` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, offsetPx: { x: value ?? 0, y: ext.anchor?.offsetPx?.y ?? 0 } } })
```

</details>

<a id="renderruleextensionseditor-785da32790fb-1"></a>
## 锚点 Y 偏移 px · NumberInput · L74

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `NumberInput`；`ext.anchor?.offsetPx?.y` |
| 范围／单位／锁定 | `{"step": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, offsetPx: { x: ext.anchor?.offsetPx?.x ?? 0, y: value ?? 0 } } })
```

</details>

<a id="renderruleextensionseditor-ee517fdc602e-1"></a>
## 允许面外锚点 · Toggle · L74

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`ext.anchor?.allowOutsideGeometry` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, allowOutsideGeometry: value } })
```

</details>

<a id="renderruleextensionseditor-ada64b5e2c14-1"></a>
## 要求锚点在面内 · Toggle · L74

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`ext.anchor?.requireInsideGeometry` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, anchor: { ...ext.anchor, requireInsideGeometry: value } })
```

</details>

<a id="renderruleextensionseditor-f5e194ba04b8-1"></a>
## candidate · Toggle · L74

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`ext.anchor?.candidates?.includes(candidate)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'candidates'` |
| 重复行／动态项来源 | `anchorCandidates` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(checked) => { const values = new Set(ext.anchor?.candidates ?? []); if (checked) values.add(candidate); else values.delete(candidate); patch({ ...ext, anchor: { ...ext.anchor, candidates: [...values] } }); }
```

</details>

<a id="renderruleextensionseditor-721d23537ad7-1"></a>
## 稳定候选 · Toggle · L74

启用后优先保留已通过约束的旧候选，减少平移缩放跳动；文字、几何和世界变化仍会失效重算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`stability.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, enabled: value } })
```

</details>

<a id="renderruleextensionseditor-3cd703fbb0a2-1"></a>
## 缓存键 · Select · L74

选择稳定位置缓存按哪些上下文区分。配置只缓存派生的屏幕候选，不能混用不同世界、文字或几何的结果。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Select`；`stability.cacheKey` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['featureID', '要素 ID'], ['featureID+zoomBucket', 'ID + Zoom 桶'], ['featureID+mode', 'ID + 模式'], ['custom', '自定义']]` |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, cacheKey: value as any } })
```

</details>

<a id="renderruleextensionseditor-f858eb355f92-1"></a>
## Zoom 桶尺寸 · NumberInput · L74

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `NumberInput`；`stability.zoomBucketSize` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, zoomBucketSize: value } })
```

</details>

<a id="renderruleextensionseditor-4eab947ea898-1"></a>
## 稳定滞后 px · NumberInput · L74

移动未超过此屏幕像素距离时保留旧候选，减少微小平移抖动；失效或碰撞失败仍会重新计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `NumberInput`；`stability.hysteresisPx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, hysteresisPx: value } })
```

</details>

<a id="renderruleextensionseditor-6b62d1cb2b63-1"></a>
## 平移冻结 · Toggle · L74

地图平移期间先保留已放置标签，减少连续重排；平移结束后按结束重算设置刷新。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`stability.freezeDuringPan` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, freezeDuringPan: value } })
```

</details>

<a id="renderruleextensionseditor-570dc3e9f693-1"></a>
## 移动结束重算 · Toggle · L74

地图停止平移后重新核验候选、碰撞与密度，避免冻结位置长期沿用。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`stability.recomputeOnMoveEnd` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, recomputeOnMoveEnd: value } })
```

</details>

<a id="renderruleextensionseditor-363632208a45-1"></a>
## 缩放结束重算 · Toggle · L74

地图缩放完成后使用新的逻辑 Zoom、投影尺寸和可见规则重新计算标签。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`stability.recomputeOnZoomEnd` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, recomputeOnZoomEnd: value } })
```

</details>

<a id="renderruleextensionseditor-502aeaeb46eb-1"></a>
## 复用前候选 · Toggle · L74

控制旧标签位置何时可复用以及哪些变化必须重算。文字、几何、世界和缩放变化不会沿用失效缓存，避免旧尺寸影响碰撞。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`stability.keepPreviousCandidate` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, stability: { ...stability, keepPreviousCandidate: value } })
```

</details>

<a id="renderruleextensionseditor-b6efcf394a3c"></a>
## 中心候选优先 · Toggle · L74

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L74](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L74) |
| 类型／读值／回退 | `Toggle`；`stability.preferCenterCandidate` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value=>patch({...ext,stability:{...stability,preferCenterCandidate:value}})
```

</details>

<a id="renderruleextensionseditor-5010414fd87e"></a>
## 完整贴线 / CJK 标签算法 · summary · L75

展开／收起“完整贴线 / CJK 标签算法”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L75](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L75) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString' && (!part \|\| part==='line')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-023ccc39015b"></a>
## label · Select · L75

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L75](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L75) |
| 类型／读值／回退 | `Select`；`line[key]` |
| 范围／单位／锁定 | `{"disabled": "disabledLine(String(key))"}` |
| 选项／格式 | `options.filter(([value])=&gt;value!=='scriptAware'\|\|(config?.contractRevision??0)&gt;=12)` |
| 分支／依赖 | `geometry === 'LineString' && (!part \|\| part==='line')` |
| 重复行／动态项来源 | `lineSelects.filter(([key])=&gt;key!=='textPathLengthMode'\|\|(config?.contractRevision??0)&gt;=12)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setLine({ ...line, [key]: value } as RenderLineLabelExtension)
```

</details>

<a id="renderruleextensionseditor-dfcfa397b065"></a>
## label · NumberInput · L75

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L75](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L75) |
| 类型／读值／回退 | `NumberInput`；`line[key]` |
| 范围／单位／锁定 | `{"min": "min", "step": "step", "disabled": "disabledLine(String(key))"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString' && (!part \|\| part==='line')` |
| 重复行／动态项来源 | `lineNumbers` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setLine({ ...line, [key]: value } as RenderLineLabelExtension)
```

</details>

<a id="renderruleextensionseditor-2fc072e9a89b"></a>
## label · Toggle · L75

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L75](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L75) |
| 类型／读值／回退 | `Toggle`；`line[key]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString' && (!part \|\| part==='line')` |
| 重复行／动态项来源 | `lineBooleans.filter(([key])=&gt;!disabledLine(String(key)))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => setLine({ ...line, [key]: value } as RenderLineLabelExtension)
```

</details>

<a id="renderruleextensionseditor-ed83aa2cd79c"></a>
## 重定位碰撞范围（逗号分隔） · input · L75

设置标签要避让或阻挡的对象及屏幕碰撞边界。留白使用像素，增大更容易避让但可能减少显示；几何、文字和点击共享实际位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L75](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L75) |
| 类型／读值／回退 | `text`；`(line.repositionCollisionScope ?? []).join(',')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `geometry === 'LineString' && (!part \|\| part==='line')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => setLine({ ...line, repositionCollisionScope: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) as any })
```

</details>

<a id="renderruleextensionseditor-696981a76c1e"></a>
## 碰撞、密度与回退 · summary · L76

展开／收起“碰撞、密度与回退”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="renderruleextensionseditor-f62b7618ff72"></a>
## `碰撞框 ${key} 调整 px` · NumberInput · L76

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`collision.boundsAdjustment?.[key]` |
| 范围／单位／锁定 | `{"min": "-80", "max": "80"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | `(['x','y','width','height'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, collision: { ...collision, boundsAdjustment: { ...collision.boundsAdjustment, [key]: value } } })
```

</details>

<a id="renderruleextensionseditor-6db0532263dd"></a>
## 碰撞留白 px · NumberInput · L76

设置标签要避让或阻挡的对象及屏幕碰撞边界。留白使用像素，增大更容易避让但可能减少显示；几何、文字和点击共享实际位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`collision.paddingPx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, collision: { ...collision, paddingPx: value } })
```

</details>

<a id="renderruleextensionseditor-3c6953df53e2"></a>
## 碰撞隐藏策略 · Select · L76

选择碰撞失败后隐藏、强显、不阻挡地显示，或仅显示几何。它仅影响当前标签，不改动源数据。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`collision.hidePolicy` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hide', '隐藏'], ['abbreviateThenHide', '截断后隐藏'], ['forceShow', '强制显示'], ['showWithoutBlocking', '显示但不阻挡'], ['geometryOnly', '仅几何']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, collision: { ...collision, hidePolicy: value as any } })
```

</details>

<a id="renderruleextensionseditor-a53b2d3f6c34"></a>
## 允许重叠 · Toggle · L76

允许此标签与已检测对象重叠。只有少数特殊标签需要开启；它不改动几何或点击位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Toggle`；`collision.allowOverlap` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, collision: { ...collision, allowOverlap: value } })
```

</details>

<a id="renderruleextensionseditor-c88988c81a56"></a>
## 密度策略 · Select · L76

继承使用全局密度默认；本规则覆盖则采用当前预算、网格和编号降低顺序。空覆写按明确的最终回退处理。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`density.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['inherit', '继承'], ['override', '本规则覆盖']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, density: { ...density, mode: (value ?? 'inherit') as any } })
```

</details>

<a id="renderruleextensionseditor-e525df481577"></a>
## 启用密度预算 · Toggle · L76

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Toggle`；`density.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, density: { ...density, mode: 'override', enabled: value } })
```

</details>

<a id="renderruleextensionseditor-fe9c33bebdb9"></a>
## 每屏 Label 上限 · NumberInput · L76

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`rule.label.collision.densityLimit` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `rule.label；!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => onChange({ ...rule, label: { ...rule.label!, collision: { ...rule.label!.collision, densityLimit: value } } })
```

</details>

<a id="renderruleextensionseditor-300a035f9332"></a>
## 密度网格 px · NumberInput · L76

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`density.gridSizePx` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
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

<a id="renderruleextensionseditor-ef493bf58534"></a>
## 每格标签数 · NumberInput · L76

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`density.maxLabelsPerGrid` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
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

<a id="renderruleextensionseditor-efdfe367ec53"></a>
## 每格符号数 · NumberInput · L76

限制单轮、网格或视窗内的标签／符号数量。预算不足时按已编号的密度降低顺序处理；保留选中和必显设置继续生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`density.maxSymbolsPerGrid` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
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

<a id="renderruleextensionseditor-0754ce007d9e"></a>
## 重要性字段 · input · L76

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `text`；`density.importanceField ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => patch({ ...ext, density: { ...density, importanceField: event.target.value || undefined } })
```

</details>

<a id="renderruleextensionseditor-f7393e876de2-1"></a>
## 无标签文字 · Select · L76

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`fallback.whenNoLabelText` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hideLabel', '隐藏'], ['showID', '显示 ID'], ['showClassKind', '显示分类'], ['placeholder', '占位']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, fallback: { ...fallback, whenNoLabelText: value as any } })
```

</details>

<a id="renderruleextensionseditor-f3f0d8a7bac1"></a>
## 碰撞失败 · Select · L76

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`fallback.whenCollisionFailed` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hideLabel', '隐藏'], ['abbreviate', '截断'], ['forceShow', '强制显示'], ['showGeometryOnly', '仅几何']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, fallback: { ...fallback, whenCollisionFailed: value as any } })
```

</details>

<a id="renderruleextensionseditor-f723d8fb17b8"></a>
## 规则缺失 · Select · L76

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`fallback.whenRuleMissing` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['geometryOnly', '仅几何'], ['hidden', '隐藏']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, fallback: { ...fallback, whenRuleMissing: value as any } })
```

</details>

<a id="renderruleextensionseditor-5dc105418dcf-1"></a>
## 几何无效 · Select · L76

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`fallback.whenGeometryInvalid` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['skip', '跳过']]` |
| 分支／依赖 | `!part` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, fallback: { ...fallback, whenGeometryInvalid: value as any } })
```

</details>

<a id="renderruleextensionseditor-f62b7618ff72-1"></a>
## `碰撞框 ${key} 调整 px` · NumberInput · L76

扩展只覆盖少数特殊规则需要的参数，留空采用全局有效值。候选、稳定性、密度和碰撞策略共同作用，保存后用主图及验证器对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`collision.boundsAdjustment?.[key]` |
| 范围／单位／锁定 | `{"min": "-80", "max": "80"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'collision'` |
| 重复行／动态项来源 | `(['x','y','width','height'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
value => patch({ ...ext, collision: { ...collision, boundsAdjustment: { ...collision.boundsAdjustment, [key]: value } } })
```

</details>

<a id="renderruleextensionseditor-6db0532263dd-1"></a>
## 碰撞留白 px · NumberInput · L76

设置标签要避让或阻挡的对象及屏幕碰撞边界。留白使用像素，增大更容易避让但可能减少显示；几何、文字和点击共享实际位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `NumberInput`；`collision.paddingPx` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, collision: { ...collision, paddingPx: value } })
```

</details>

<a id="renderruleextensionseditor-3c6953df53e2-1"></a>
## 碰撞隐藏策略 · Select · L76

选择碰撞失败后隐藏、强显、不阻挡地显示，或仅显示几何。它仅影响当前标签，不改动源数据。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Select`；`collision.hidePolicy` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['hide', '隐藏'], ['abbreviateThenHide', '截断后隐藏'], ['forceShow', '强制显示'], ['showWithoutBlocking', '显示但不阻挡'], ['geometryOnly', '仅几何']]` |
| 分支／依赖 | `part === 'collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, collision: { ...collision, hidePolicy: value as any } })
```

</details>

<a id="renderruleextensionseditor-a53b2d3f6c34-1"></a>
## 允许重叠 · Toggle · L76

允许此标签与已检测对象重叠。只有少数特殊标签需要开启；它不改动几何或点击位置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | RenderRuleExtensionsEditor；[源码 L76](../../../../../src/configStudio/RenderRuleExtensionsEditor.tsx#L76) |
| 类型／读值／回退 | `Toggle`；`collision.allowOverlap` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part === 'collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(value) => patch({ ...ext, collision: { ...collision, allowOverlap: value } })
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### anchorCandidates
```tsx
['C', 'N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW'] as const
```

### lineNumbers
```tsx
[
  ['anchorSamples', '锚点采样数', 1, 1], ['candidateSpacing', '候选间隔', 0, 1], ['candidateMinSpacing', '候选最小间隔', 0, 1], ['candidateMax', '候选上限', 1, 1], ['shortThresholdMultiplier', '短线倍率', 0, 0.1], ['endpointPaddingRatio', '端点留白比例', 0, 0.01], ['endpointPaddingMinPx', '端点最小留白 px', 0, 1], ['candidateHysteresisPx', '候选滞后 px', 0, 1], ['minLengthPx', '最小线长 px', 0, 1], ['maxTurnAngleDeg', '最大转角', 0, 1],
  ['textPathMinLengthPx', '路径最小长度 px', 0, 1], ['textPathPaddingPx', '路径两端留白（每端 px）', 0, 1], ['textPathMaxAngleDeltaDeg', '路径最大角差', 0, 1], ['textPathMaxTotalBendDeg', '路径总弯折', 0, 1], ['textPathCollisionPaddingPx', '路径碰撞留白 px', 0, 1], ['textPathLetterSpacingPx', '普通字距 px', 0, 0.1], ['textPathCurvedLetterSpacingPx', '弯曲字距 px', 0, 0.1], ['textPathCurvedSpacingMinBendDeg', '启用弯曲字距的累计弯折阈值 °', 0, 1], ['textPathVerticalAngleThresholdDeg', '竖排角度阈值', 0, 1], ['textPathVerticalLengthRatio', '竖排长度比例', 0, 0.01],
  ['candidateSwitchThreshold', '候选切换阈值', 0, 0.01], ['candidateReuseBonus', '候选复用加成', 0, 0.01], ['candidateEdgePenalty', '候选边缘惩罚', 0, 0.01], ['centerSwitchThreshold', '中心切换阈值', 0, 0.01], ['centerReuseBonus', '中心复用加成', 0, 0.01], ['svgVerticalCjkMinLengthPx', 'SVG 竖排最小长度', 0, 1], ['svgVerticalCjkLetterSpacingPx', 'SVG 竖排字距', 0, 0.1],
  ['advancedTextMaxLabels', '高级文字最大标签数', 1, 1], ['advancedTextMaxCandidatesPerPass', '单轮最大候选数', 1, 1], ['cjkGlyphUprightAngleThresholdDeg', 'CJK 直立角度阈值', 0, 1], ['cjkGlyphSpacingPx', 'CJK 字形间距', 0, 0.1], ['cjkGlyphCollisionPaddingPx', 'CJK 碰撞留白', 0, 1], ['cjkGlyphMinPathLengthPx', '字形最小路径长度 px', 0, 1], ['cjkGlyphMaxCount', 'CJK 最大字形数（中文片段）', 1, 1], ['cjkGlyphMaxAngleDeltaDeg', 'CJK 最大角差', 0, 1], ['cjkGlyphMaxTotalBendDeg', 'CJK 最大总弯折', 0, 1],
  ['textPathHalfLengthMultiplier', '路径半长倍率', 0, 0.1], ['textPathMinHalfLengthWorld', '路径最小半长世界值', 0, 1], ['textPathMaxHalfLengthWorld', '路径最大半长世界值', 0, 1], ['textPathMaxHalfLengthRatio', '路径最大半长比例', 0, 0.01], ['cjkGlyphMinAdvanceScale', 'CJK 最小推进比例', 0, 0.01], ['repositionAttemptsPerDirection', '重定位单向尝试数', 0, 1], ['viewportCandidateBufferPx', '视窗候选缓冲 px', 0, 1], ['viewportCandidateMaxTargets', '视窗候选最大目标', 0, 1], ['viewportCandidateMinIntervalPx', '视窗候选最小间隔', 0, 1],
]
```

### lineBooleans
```tsx
[
  ['preferPreviousCandidate', '复用上次候选'], ['textPathPreferReadableDirection', '路径优先易读方向'], ['candidateViewportPreference', '候选偏好视窗'], ['advancedTextEnabled', '启用高级线文字'], ['cjkGlyphPreferReadableDirection', 'CJK 优先易读方向'], ['cjkGlyphAllowTextPathFallback', 'CJK 允许路径回退'], ['simpleFallbackEnabled', '启用简单回退'], ['simpleFallbackRotate', '简单回退旋转'], ['repositionStrictSvg', '重定位严格 SVG'], ['avoidLineGeometry', '避开线几何'], ['avoidPolygonGeometry', '避开面几何'], ['avoidPointSymbols', '避开点符号'],
]
```

### lineSelects
```tsx
[
  ['textPathLengthMode', '路径长度门槛', [['fixed', '固定最小长度'], ['actualText', '按实际文字宽度与留白']]],
  ['profile', '贴线预设', [['inherit', '继承'], ['standard', '标准'], ['network', '网络'], ['strict-on-line', '严格沿线']]],
  ['mode', '贴线限制', [['free', '可偏移'], ['strictOnLine', '严格在线上']]], ['textMode', '线文字模式', [['auto', '自动'], ['rotatedLabel', '旋转文字'], ['textPath', '文字沿路径']]], ['longMode', '长线候选分配', [['evenSplit', '等分']]], ['candidateOrdering', '候选排序', [['startToEnd', '起点到终点'], ['centerOut', '从中间向外']]], ['candidateWeightMode', '候选权重', [['none', '无'], ['distanceToCenter', '距中心']]], ['centerWeightMode', '中心权重', [['none', '无'], ['distanceToCenter', '距中心']]],
  ['textPathFallback', '路径回退', [['rotatedLabel', '旋转文字'], ['hide', '隐藏'], ['svgStraightLabel', 'SVG 直线']]], ['orientationPolicy', '方向策略', [['autoCjkUpright', '中文自动直立'], ['scriptAware', '中英分流：英文连续贴线'], ['alwaysTextPath', '总是路径文字'], ['alwaysRotated', '总是旋转']]], ['cjkVerticalRenderMode', '中文竖排', [['legacyVertical', '旧竖排'], ['svgVertical', 'SVG 竖排'], ['auto', '自动']]], ['advancedTextBudgetGroup', '高级文字预算组', [['network', '网络'], ['surface', '面'], ['none', '无']]], ['cjkGlyphRotationPolicy', 'CJK 旋转策略', [['uprightWhenSteep', '陡峭时直立'], ['followLine', '跟随线'], ['alwaysUpright', '总是直立']]], ['cjkGlyphPathMode', 'CJK 字形路径', [['off', '关闭'], ['auto', '自动'], ['force', '强制']]], ['textCollisionRectMode', '文字碰撞矩形', [['pathBox', '路径框'], ['textBox', '文字框'], ['compactTextBox', '紧凑文字框']]], ['cjkGlyphCompactMode', 'CJK 紧凑模式', [['off', '关闭'], ['auto', '自动']]], ['cjkGlyphFallbackMode', 'CJK 回退', [['simpleLineLabel', '简单线标签'], ['textPathIfAllowed', '允许时路径文字'], ['hide', '隐藏'], ['rotatedLabel', '旋转文字']]], ['repositionMode', '链长重定位', [['off', '关闭'], ['chainageSearch', '链长搜索']]], ['repositionStepMode', '重定位步长', [['labelSpan', '标签跨度'], ['fixedWorld', '固定世界值'], ['fixedPx', '固定像素']]], ['repositionFailure', '重定位失败', [['hide', '隐藏'], ['simpleLineLabel', '简单标签']]], ['viewportRectMode', '视窗矩形', [['rawMetrics', '原始度量'], ['anchorNormalized', '锚点标准化'], ['auto', '自动']]], ['viewportCandidateMode', '视窗候选', [['off', '关闭'], ['stableFirstViewportFallback', '稳定优先视窗回退']]],
]
```

## 已选候选顺序（本轮候选补充）

候选模块的方向勾选下显示当前有序列表，每项有前移／后移按钮；首尾按钮禁用。写入现有 `anchor.candidates` 数组，模块级调用继续由 C19RuleLogicEditor 写 `logic.overrides.candidates`；不新增字段。继承锁定仍由父级控制。固定符号自动贴邻时首选独立优先，列表仅控制失败后的备选；即使开启复用前候选，重算也不得越过合法首选或更早备选。空备选仅检查首选；其余模式保持既有顺序与复用语义。参见[练习08](../../examples/08-primary-eight-neighbors.md)。
