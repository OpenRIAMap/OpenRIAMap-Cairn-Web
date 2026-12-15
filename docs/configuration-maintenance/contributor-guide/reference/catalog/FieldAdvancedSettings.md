# FieldAdvancedSettings：逐控件参考

[所属区域](../controls/04-classification-and-fields.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/FieldAdvancedSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

字段结构、格式、默认值、空字符串、引用、继承和场景声明；工作流已经存在的控件不保证随字段声明自动改写。nested 子结构与 inheritanceTarget 的分类／投影需一起核验。

<a id="fieldadvancedsettings-6e92d485aea4"></a>
## {contractRevision&gt;=9?'记录校验与字段格式':'默认值、提示、条件与引用'} · summary · L7

展开／收起“{contractRevision>=9?'记录校验与字段格式':'默认值、提示、条件与引用'}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="fieldadvancedsettings-5503157d43c0"></a>
## 输入提示 · input · L7

这是空输入框内的提示文字，用来说明填写方法，不会作为字段内容保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `text`；`field.placeholder ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `contractRevision&lt;9` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ placeholder: event.target.value })
```

</details>

<a id="fieldadvancedsettings-1cbe4b6b51b2"></a>
## 使用默认值 · input · L7

开启后填写控件的初始值，关闭则保持未设置。默认值须符合保存类型，并属于当前有效下拉选项；0 和 false 都是有效值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `checkbox`；`field.defaultValue !== undefined` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `contractRevision&lt;9` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ defaultValue: event.target.checked ? field.cardinality === 'multiple' ? [] : field.type === 'boolean' ? false : field.type === 'number' ? 0 : field.type === 'json' ? {} : '' : undefined })
```

</details>

<a id="fieldadvancedsettings-40938d5a847f"></a>
## 使用默认值 · input · L7

开启后填写控件的初始值，关闭则保持未设置。默认值须符合保存类型，并属于当前有效下拉选项；0 和 false 都是有效值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `text`；`field.defaultValue === undefined ? '' : typeof field.defaultValue === 'object' ? JSON.stringify(field.defaultValue) : String(field.defaultValue)` |
| 范围／单位／锁定 | `{"disabled": "field.defaultValue === undefined"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `contractRevision&lt;9` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => { let value: unknown = event.target.value; if (field.cardinality !== 'multiple' && (field.type === 'number' || field.type==='enum' && field.optionValueType==='number') && event.target.value.trim()) value = Number(event.target.value); if (field.cardinality !== 'multiple' && (field.type === 'boolean' || field.type==='enum' && field.optionValueType==='boolean') && ['true','false'].includes(event.target.value)) value = event.target.value === 'true'; if (field.type === 'json' || field.cardinality === 'multiple') try { value = JSON.parse(event.target.value); } catch { /* Keep editable invalid text; validation blocks save. */ } onChange({ defaultValue: value }); }
```

</details>

<a id="fieldadvancedsettings-a933f33f071b"></a>
## 空字符串 · select · L7

选择空文本是否从输出中省略。保留模式会显式保存空字符串，适用于需要区分未提供与已清空的字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`field.emptyValue ?? 'omit'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "omit", "label": "省略"}, {"value": "preserve", "label": "保留"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ emptyValue: event.target.value as 'omit' | 'preserve' })
```

</details>

<a id="fieldadvancedsettings-c9b3756960ce"></a>
## 检查已有数据 · input · L7

开启后将此字段的约束用于核验已挂载记录。默认避免追溯阻断旧数据，新采集和编辑输出仍须符合当前合法定义。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `checkbox`；`field.validateExistingData ?? false` |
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
event => onChange({ validateExistingData: event.target.checked })
```

</details>

<a id="fieldadvancedsettings-d3c58e8dc842"></a>
## 选项保存值类型 · select · L7

定义下拉选中后实际保存的类型，与显示名称无关。数字和布尔必须与输出字段类型一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`field.optionValueType ?? (field.type==='number'?'number':field.type==='boolean'?'boolean':'string')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "string", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "boolean", "label": "布尔"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({optionValueType:event.target.value as FieldDefinition['optionValueType']})
```

</details>

<a id="fieldadvancedsettings-102db5b8919c"></a>
## 显示格式 · select · L7

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`field.format ?? 'plain'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({format:event.target.value as FieldDefinition['format'],inheritanceTarget:event.target.value==='inheritanceTarget'?field.inheritanceTarget??emptyInheritanceTarget():undefined})
```

</details>

<a id="fieldadvancedsettings-ffde07b27291"></a>
## 字段值结构模板 · select · L7

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`Object.entries(VALUE_SCHEMA_TEMPLATES).find(([,entry])=&gt;JSON.stringify(entry.schema)===JSON.stringify(field.valueSchema))?.[0]??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "不声明结构"}, {"value": "key", "label": "{entry.label}"}]` |
| 分支／依赖 | `field.type==='json'&&contractRevision&gt;=13&&contractRevision&lt;20` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({valueSchema:e.target.value?structuredClone(VALUE_SCHEMA_TEMPLATES[e.target.value].schema):undefined})
```

</details>

<a id="fieldadvancedsettings-b3eeee95610a"></a>
## 字段坐标结构 · select · L7

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`field.coordinateFormat??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "普通 JSON"}, {"value": "coordP", "label": "CoordP 数组"}, {"value": "pointObject", "label": "单点对象 &#123;x,y,z&#125;"}, {"value": "coordL", "label": "CoordL 数组"}, {"value": "coordG", "label": "CoordG 数组"}]` |
| 分支／依赖 | `field.type==='json'&&(contractRevision&lt;20\|\|field.key!=='TGTcoordinate')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({coordinateFormat:event.target.value as FieldDefinition['coordinateFormat']||undefined})
```

</details>

<a id="fieldadvancedsettings-7fd945d7dc65"></a>
## 继承 · select · L7

选择这一模块是否从指定来源复制或向子级继承。字段与信息卡名称、来源和对照的固定继承优先，显示规则使用软继承；未同步的本地部分由新草稿自行配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`field.inheritance ?? 'overridable'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ inheritance: event.target.value as FieldDefinition['inheritance'] })
```

</details>

<a id="fieldadvancedsettings-da2de12a20f7"></a>
## {scene === 'workflow' ? '可用于新工作流输入' : '可用于信息卡'} · input · L7

本项用于“{scene === 'workflow' ? '可用于新工作流输入' : '可用于信息卡'}”。字段结构、格式、默认值、空字符串、引用、继承和场景声明；工作流已经存在的控件不保证随字段声明自动改写。nested 子结构与 inheritanceTarget 的分类／投影需一起核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `checkbox`；`field.scenes?.[scene] !== false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['workflow','infocard'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ scenes: { ...field.scenes, [scene]: event.target.checked } })
```

</details>

<a id="fieldadvancedsettings-33bc10633f20"></a>
## 字段引用 · input · L7

声明此字段按哪个分类及匹配字段关联其他记录，供搜索和预填生成引用输入。它不会自动创建目标记录或修改目标 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `checkbox`；`Boolean(field.reference)` |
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
event => onChange({ reference: event.target.checked ? { classCode: '', matchField: 'ID', displayField: 'Name' } : undefined })
```

</details>

<a id="fieldadvancedsettings-392221e873f1"></a>
## {key} · input · L7

字段结构、格式、默认值、空字符串、引用、继承和场景声明；工作流已经存在的控件不保证随字段声明自动改写。nested 子结构与 inheritanceTarget 的分类／投影需一起核验。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `text`；`field.reference?.[key] ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field.reference` |
| 重复行／动态项来源 | `(contractRevision&gt;=9?['classCode','matchField'] as const:['classCode','matchField','displayField'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ reference: { ...field.reference!, [key]: event.target.value } })
```

</details>

<a id="fieldadvancedsettings-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L7

本项用于“HelpControl”。字段结构、格式、默认值、空字符串、引用、继承和场景声明；工作流已经存在的控件不保证随字段声明自动改写。nested 子结构与 inheritanceTarget 的分类／投影需一起核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="fieldadvancedsettings-6ddc23ba5c6a"></a>
## 总是必填 字段等于 字段属于 字段存在 · select · L7

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `select`；`condition.kind` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "always", "label": "总是必填"}, {"value": "fieldEquals", "label": "字段等于"}, {"value": "fieldIn", "label": "字段属于"}, {"value": "fieldPresent", "label": "字段存在"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ requiredWhen: conditions.map((item,i) => i === index ? event.target.value === 'always' ? { kind: 'always' } : event.target.value === 'fieldPresent' ? { kind: 'fieldPresent', field: 'Name', present: true } : event.target.value === 'fieldIn' ? { kind: 'fieldIn', field: 'Name', values: [] } : { kind: 'fieldEquals', field: 'Name', value: '' } : item) })
```

</details>

<a id="fieldadvancedsettings-0be2cb53e7d0-1"></a>
## HelpControl · HelpControl · L7

本项用于“HelpControl”。字段结构、格式、默认值、空字符串、引用、继承和场景声明；工作流已经存在的控件不保证随字段声明自动改写。nested 子结构与 inheritanceTarget 的分类／投影需一起核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `'field' in condition` |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="fieldadvancedsettings-1573d6a1970a"></a>
## condition.field · input · L7

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `text`；`condition.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `'field' in condition` |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ requiredWhen: conditions.map((item,i) => i === index ? { ...item, field: event.target.value } as Condition : item) })
```

</details>

<a id="fieldadvancedsettings-f8ae6e239dde"></a>
## 有值时必填 · input · L7

选中表示指定条件字段存在值时要求填写，取消则在字段为空时要求填写。0 与 false 仍按有效值处理。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `checkbox`；`condition.present` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `condition.kind === 'fieldPresent'` |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ requiredWhen: conditions.map((item,i) => i === index ? { ...condition, present: event.target.checked } : item) })
```

</details>

<a id="fieldadvancedsettings-0be2cb53e7d0-2"></a>
## HelpControl · HelpControl · L7

本项用于“HelpControl”。字段结构、格式、默认值、空字符串、引用、继承和场景声明；工作流已经存在的控件不保证随字段声明自动改写。nested 子结构与 inheritanceTarget 的分类／投影需一起核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `condition.kind === 'fieldEquals' \|\| condition.kind === 'fieldIn'；!(condition.kind === 'fieldPresent')` |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="fieldadvancedsettings-217e0645cbab"></a>
## condition.kind === 'fieldEquals' ? condition.value : condition.values.join(',') · input · L7

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `text`；`condition.kind === 'fieldEquals' ? condition.value : condition.values.join(',')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `condition.kind === 'fieldEquals' \|\| condition.kind === 'fieldIn'；!(condition.kind === 'fieldPresent')` |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ requiredWhen: conditions.map((item,i) => i === index ? condition.kind === 'fieldEquals' ? { ...condition, value: event.target.value } : { ...condition, values: event.target.value.split(',').map(value => value.trim()).filter(Boolean) } : item) })
```

</details>

<a id="fieldadvancedsettings-32c230fec306"></a>
## 删除条件 · button · L7

删除条件；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `conditions` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ requiredWhen: conditions.filter((_,i) => i !== index) })
```

</details>

<a id="fieldadvancedsettings-dc75a94db71b"></a>
## 添加条件必填 · button · L7

添加条件必填；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | FieldAdvancedSettings；[源码 L7](../../../../../src/configStudio/FieldAdvancedSettings.tsx#L7) |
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
() => onChange({ requiredWhen: [...conditions, { kind: 'fieldPresent', field: 'Name', present: true }] })
```

</details>
