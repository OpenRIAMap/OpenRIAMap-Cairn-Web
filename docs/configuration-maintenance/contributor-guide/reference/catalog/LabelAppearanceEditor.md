# LabelAppearanceEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/LabelAppearanceEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="labelappearanceeditor-4cf996b01d4e"></a>
## Label 样式 · SelectSetting · L18

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L18](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L18) |
| 类型／读值／回退 | `SelectSetting`；`value.family` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[["gm-bw", capabilities ? '白字黑边' : '黑白文字'], ["gm-outline", capabilities ? '黑字白边' : '描边文字'], ["gm-wtb", capabilities ? '浅蓝字深蓝边' : '白字黑边'], ["structure-label", '结构文字'], ["bubble-dark", '深色气泡'], ["rle-line-color", '线路颜色文字'], ["rle-pill-color", '线路颜色胶囊'], ...(config.contractRevision &gt;= 12 ? [["custom_pill_1", '自定义胶囊1'] as const] : [])]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
changeFamily
```

</details>

<a id="labelappearanceeditor-47418904657a"></a>
## 字号 px · NumericSetting · L18

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L18](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L18) |
| 类型／读值／回退 | `NumericSetting`；`value.size` |
| 范围／单位／锁定 | `{"min": "6", "max": "72"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.family !== 'custom_pill_1'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
size => onChange({ ...value, size })
```

</details>

<a id="labelappearanceeditor-47418904657a-1"></a>
## 字号 px · NumericSetting · L19

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L19](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L19) |
| 类型／读值／回退 | `NumericSetting`；`value.size` |
| 范围／单位／锁定 | `{"min": "6", "max": "72"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.family === 'custom_pill_1'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
size => onChange({ ...value, size })
```

</details>

<a id="labelappearanceeditor-cb7294021b72"></a>
## label · NumericSetting · L19

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L19](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L19) |
| 类型／读值／回退 | `NumericSetting`；`pill[key]` |
| 范围／单位／锁定 | `{"min": "key === 'lineHeightRatio' ? 0.0001 : 0", "max": "10"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.family === 'custom_pill_1'` |
| 重复行／动态项来源 | `([['lineHeightRatio', '行高比例'], ['paddingYRatio', '上下内边距比例'], ['paddingXRatio', '左右内边距比例'], ['radiusRatio', '圆角比例']] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
number => onChange({ ...value, pill: { ...pill, [key]: number } })
```

</details>

<a id="labelappearanceeditor-3cf290613cba"></a>
## 描边宽度 px · NumericSetting · L19

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L19](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L19) |
| 类型／读值／回退 | `NumericSetting`；`pill.strokeWidth` |
| 范围／单位／锁定 | `{"min": "0", "max": "72"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.family === 'custom_pill_1'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
strokeWidth => onChange({ ...value, pill: { ...pill, strokeWidth } })
```

</details>

<a id="labelappearanceeditor-9b57f27fe474"></a>
## label · ColorBindingEditor · L19

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L19](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L19) |
| 类型／读值／回退 | `ColorBindingEditor`；`pill[key]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.family === 'custom_pill_1'` |
| 重复行／动态项来源 | `([['textColor', '文字颜色'], ['backgroundColor', '背景颜色'], ['strokeColor', '描边颜色']] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
binding => onChange({ ...value, pill: { ...pill, [key]: binding } })
```

</details>

<a id="labelappearanceeditor-295d9950bf2b"></a>
## {key === 'italic' ? '斜体' : key === 'underline' ? '下划线' : '粗体'} · input · L19

调整符号或文字的方向和排版外观。沿线模式还须满足路径可读性约束；这些设置不修改原坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L19](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L19) |
| 类型／读值／回退 | `checkbox`；`capabilities?.[key]!==false && Boolean(value.modifiers?.[key])` |
| 范围／单位／锁定 | `{"disabled": "capabilities?.[key]===false"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `capabilities \|\| ['gm-bw', 'gm-outline', 'gm-wtb', 'structure-label'].includes(value.family)；!(value.family === 'custom_pill_1')` |
| 重复行／动态项来源 | `(capabilities ? ['bold','italic','underline'] as const : ['italic','underline'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...value, modifiers: { ...value.modifiers, [key]: e.target.checked } })
```

</details>

<a id="labelappearanceeditor-32198e55308f"></a>
## value.family === 'rle-pill-color' ? '胶囊背景颜色' : '文字颜色 · ColorBindingEditor · L19

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LabelAppearanceEditor；[源码 L19](../../../../../src/configStudio/LabelAppearanceEditor.tsx#L19) |
| 类型／读值／回退 | `ColorBindingEditor`；`value.color ?? { mode: 'fixed', color: '#2563eb' }` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.family.startsWith('rle-')；!(value.family === 'custom_pill_1')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
color => onChange({ ...value, color })
```

</details>
