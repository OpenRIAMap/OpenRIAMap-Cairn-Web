# PointSymbolEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/PointSymbolEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="pointsymboleditor-c1796174aac5"></a>
## 图片宽 px · NumericSetting · L21

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L21](../../../../../src/configStudio/PointSymbolEditor.tsx#L21) |
| 类型／读值／回退 | `NumericSetting`；`value.sizePx.width` |
| 范围／单位／锁定 | `{"min": "1", "max": "2048"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
width => onChange({ ...value, sizePx: { ...value.sizePx, width } })
```

</details>

<a id="pointsymboleditor-2b9063906728"></a>
## 图片高 px · NumericSetting · L21

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L21](../../../../../src/configStudio/PointSymbolEditor.tsx#L21) |
| 类型／读值／回退 | `NumericSetting`；`value.sizePx.height` |
| 范围／单位／锁定 | `{"min": "1", "max": "2048"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
height => onChange({ ...value, sizePx: { ...value.sizePx, height } })
```

</details>

<a id="pointsymboleditor-229ad48f3d4d"></a>
## 图片来源 · SelectSetting · L28

固定图片、按字段分类逐行映射、直接读取字段地址或绑定外部要素字段；切换不改变各来源的保存含义。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L28](../../../../../src/configStudio/PointSymbolEditor.tsx#L28) |
| 类型／读值／回退 | `SelectSetting`；`value.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[["fixed", '固定'], ["valueMap", '字段分类映射'], ["fieldUrl", '字段值'], ["externalFieldUrl", '外部字段绑定']]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
mode => { drafts.current[value.mode] = structuredClone(value); const prior = drafts.current[mode]; if (prior) { onChange(structuredClone(prior)); return; } onChange(mode === 'fixed' ? { mode, ...(config.contractRevision>=17?{sourceForm:'url' as const}:{}), url: '', presentation: presentation(config.contractRevision) } : mode === 'valueMap' ? { mode, field: '', entries: [] } : mode === 'fieldUrl' ? { mode, field: '', presentation: presentation(config.contractRevision) } : { mode, targetIdField: '', targetUrlField: '', presentation: presentation(config.contractRevision) }); }
```

</details>

<a id="pointsymboleditor-6f03e62fa83f"></a>
## value · ImageReferenceEditor · L32

这是由上级调用提供标题和取值的公共输入；具体业务参数请在其调用位置查同一标题的条目。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L32](../../../../../src/configStudio/PointSymbolEditor.tsx#L32) |
| 类型／读值／回退 | `ImageReferenceEditor`；`value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'fixed'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
reference=>onChange({...value,...reference})
```

</details>

<a id="pointsymboleditor-1461df461c1d"></a>
## 图标 URL 字段 · SymbolFieldSelect · L33

从此字段读取点图标地址。启用外部图标后使用所设尺寸和锚点，失败行为由图标回退设置控制。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L33](../../../../../src/configStudio/PointSymbolEditor.tsx#L33) |
| 类型／读值／回退 | `SymbolFieldSelect`；`value.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'fieldUrl'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
field => onChange({ ...value, field })
```

</details>

<a id="pointsymboleditor-06f462ff8b10"></a>
## 目标要素 ID 所在字段 · SymbolFieldSelect · L34

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L34](../../../../../src/configStudio/PointSymbolEditor.tsx#L34) |
| 类型／读值／回退 | `SymbolFieldSelect`；`value.targetIdField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'externalFieldUrl'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
targetIdField => onChange({ ...value, targetIdField })
```

</details>

<a id="pointsymboleditor-a199e7bccdf3"></a>
## 目标要素的图片 URL 字段路径 · input · L34

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L34](../../../../../src/configStudio/PointSymbolEditor.tsx#L34) |
| 类型／读值／回退 | `text`；`value.targetUrlField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'externalFieldUrl'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e => onChange({ ...value, targetUrlField: e.target.value })
```

</details>

<a id="pointsymboleditor-a51d3c6dc511"></a>
## 图片映射字段 · SymbolFieldSelect · L35

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L35](../../../../../src/configStudio/PointSymbolEditor.tsx#L35) |
| 类型／读值／回退 | `SymbolFieldSelect`；`value.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'valueMap'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
field => onChange({ ...value, field, entries: [] })
```

</details>

<a id="pointsymboleditor-59a036f388f5"></a>
## row.value · MappingValue · L35

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L35](../../../../../src/configStudio/PointSymbolEditor.tsx#L35) |
| 类型／读值／回退 | `MappingValue`；`row.value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'valueMap'` |
| 重复行／动态项来源 | `value.entries` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
scalar => onChange({ ...value, entries: value.entries.map((entry, i) => i === index ? { ...row, value: scalar } : entry) })
```

</details>

<a id="pointsymboleditor-0bdc55d95055"></a>
## row · ImageReferenceEditor · L35

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L35](../../../../../src/configStudio/PointSymbolEditor.tsx#L35) |
| 类型／读值／回退 | `ImageReferenceEditor`；`row` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'valueMap'` |
| 重复行／动态项来源 | `value.entries` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
reference=>onChange({...value,entries:value.entries.map((entry,i)=>i===index?{...row,...reference}:entry)})
```

</details>

<a id="pointsymboleditor-b0a7261e702e"></a>
## 删除图片行 · button · L35

删除图片行；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L35](../../../../../src/configStudio/PointSymbolEditor.tsx#L35) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'valueMap'` |
| 重复行／动态项来源 | `value.entries` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...value, entries: entries.filter((_, i) => i !== index) })
```

</details>

<a id="pointsymboleditor-fb62fbc12d5b"></a>
## 添加图片映射行 · button · L35

添加图片映射行；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L35](../../../../../src/configStudio/PointSymbolEditor.tsx#L35) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!field"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.mode === 'valueMap'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...value, entries: [...entries, { value: nextValue(), ...(config.contractRevision>=17?{sourceForm:'url' as const}:{}), url: '', presentation: presentation(config.contractRevision) }] })
```

</details>

<a id="pointsymboleditor-8887868c3c87"></a>
## 图标设置 · SelectSetting · L42

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L42](../../../../../src/configStudio/PointSymbolEditor.tsx#L42) |
| 类型／读值／回退 | `SelectSetting`；`value.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[["single", '单个图标'], ["valueMap", '字段分类映射']]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
mode => { drafts.current[value.mode] = structuredClone(value); onChange(structuredClone(drafts.current[mode] ?? (mode === 'single' ? { mode, item: defaultIconItem(props.config.contractRevision) } : { mode, field: '', entries: [] }))); }
```

</details>

<a id="pointsymboleditor-67fd99e91ba3"></a>
## 图标映射字段 · SymbolFieldSelect · L43

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L43](../../../../../src/configStudio/PointSymbolEditor.tsx#L43) |
| 类型／读值／回退 | `SymbolFieldSelect`；`value.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(value.mode === 'single')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
field => onChange({ ...value, field, entries: [] })
```

</details>

<a id="pointsymboleditor-52ed1e282d30"></a>
## row.value · MappingValue · L43

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L43](../../../../../src/configStudio/PointSymbolEditor.tsx#L43) |
| 类型／读值／回退 | `MappingValue`；`row.value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(value.mode === 'single')` |
| 重复行／动态项来源 | `entries` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
scalar => onChange({ ...value, entries: entries.map((entry, i) => i === index ? { ...row, value: scalar } : entry) })
```

</details>

<a id="pointsymboleditor-8df1d0afd86c"></a>
## 删除图标行 · button · L43

删除图标行；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L43](../../../../../src/configStudio/PointSymbolEditor.tsx#L43) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(value.mode === 'single')` |
| 重复行／动态项来源 | `entries` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange({ ...value, entries: entries.filter((_, i) => i !== index) })
```

</details>

<a id="pointsymboleditor-b0ee9a594f1b"></a>
## 添加图标映射行 · button · L43

添加图标映射行；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L43](../../../../../src/configStudio/PointSymbolEditor.tsx#L43) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!field"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(value.mode === 'single')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => { const text = field?.options?.find(o => !entries.some(row => String(row.value) === o.value))?.value ?? (field?.type === 'number' ? '0' : field?.type === 'boolean' ? 'false' : ''); onChange({ ...value, entries: [...entries, { value: field ? parseScalar(field, text) : text, item: defaultIconItem(props.config.contractRevision) }] }); }
```

</details>

<a id="pointsymboleditor-0b0664d16ed5"></a>
## {preview.active === 'fallback' ? '取消回退预览' : '显示回退效果'} · button · L48

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L48](../../../../../src/configStudio/PointSymbolEditor.tsx#L48) |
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
() => preview.toggle('fallback')
```

</details>

<a id="pointsymboleditor-9940266792f0"></a>
## 确认改用基础点回退并保留图片配置 · button · L58

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L58](../../../../../src/configStudio/PointSymbolEditor.tsx#L58) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!style.pointSymbol && style.icon?.fallback === 'hide'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onChange(r12PointStyle(style,true))
```

</details>

<a id="pointsymboleditor-80511ac42ad3"></a>
## 点状显示 · SelectSetting · L59

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L59](../../../../../src/configStudio/PointSymbolEditor.tsx#L59) |
| 类型／读值／回退 | `SelectSetting`；`symbol.kind` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[["shape", '基础形状'], ["icon", '图标'], ["externalImage", '外部图片']]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
kind => { drafts.current[symbol.kind] = structuredClone(symbol); const prior = drafts.current[kind]; if (prior) { set(structuredClone(prior)); return; } const fallback = symbol.kind === 'shape' ? symbol.shape : symbol.fallback; set(kind === 'shape' ? { kind, shape: structuredClone(fallback) } : kind === 'icon' ? { kind, icon: { mode: 'single', item: defaultIconItem(props.config.contractRevision) }, fallback: structuredClone(fallback) } : { kind, image: { mode: 'fixed', ...(props.config.contractRevision>=17?{sourceForm:'url' as const}:{}), url: '', presentation: presentation(props.config.contractRevision) }, fallback: structuredClone(fallback) }); }
```

</details>

<a id="pointsymboleditor-9987231e827c"></a>
## 形状设置 · SelectSetting · L71

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | PointSymbolEditor；[源码 L71](../../../../../src/configStudio/PointSymbolEditor.tsx#L71) |
| 类型／读值／回退 | `SelectSetting`；`symbol.mapping?'valueMap':'fixed'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[['fixed','固定'],['valueMap','字段分类映射']]` |
| 分支／依赖 | `c19` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
mode=>onChange({...symbol,mapping:mode==='valueMap'?{field:'',entries:[]}:undefined})
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### next
```tsx
[...entries], [moved] = next.splice(from, 1); next.splice(to, 0, moved); onChange({ ...value, entries: next }); }} /><button type="button" className="text-xs text-rose-700" onClick={() => onChange({ ...value, entries: entries.filter((_, i) => i !== index) })}>删除图片行</button><MappingPreviewButton preview={preview} row={keys[index]} index={index} /></div></section>)}<button type="button" disabled={!field} className="rounded border px-3 py-1 text-sm" onClick={() => onChange({ ...value, entries: [...entries, { value: nextValue(), ...(config.contractRevision>=17?{sourceForm:'url' as const}:{}), url: '', presentation: presentation(config.contractRevision) }] })}>添加图片映射行</button></> : <ImagePresentationEditor config={config} path={path} fields={fields} value={value.presentation} onChange={presentation => onChange({ ...value, presentation })} />}
  </section>;
}
function IconSourceEditor(props: Context & { value: Extract<PointSymbol, { kind: 'icon' }>['icon']
```

### next
```tsx
[...entries], [moved] = next.splice(from, 1); next.splice(to, 0, moved); onChange({ ...value, entries: next }); }} /><button type="button" className="text-xs text-rose-700" onClick={() => onChange({ ...value, entries: entries.filter((_, i) => i !== index) })}>删除图标行</button><MappingPreviewButton preview={preview} row={keys[index]} index={index} /></div></section>)}<button type="button" disabled={!field} className="rounded border px-3 py-1 text-sm" onClick={() => { const text = field?.options?.find(o => !entries.some(row => String(row.value) === o.value))?.value ?? (field?.type === 'number' ? '0' : field?.type === 'boolean' ? 'false' : ''); onChange({ ...value, entries: [...entries, { value: field ? parseScalar(field, text) : text, item: defaultIconItem(props.config.contractRevision) }] }); }}>添加图标映射行</button></>}
  </section>;
}
function FallbackEditor(props: Context & { value: BasePointStyle; onChange: (value: BasePointStyle) => void }) {
  const preview = useMappingPreview([{ id: 'fallback', pins: [] }]);
  return <fieldset className="cm-subsection space-y-3"><legend className="px-1 font-medium">显示效果（回退）</legend><p className="text-xs text-slate-500">仅在图标／图片缺失或加载失败时使用。Label 和整体符号偏移继续遵循规则。</p><button type="button" aria-pressed={preview.active === 'fallback'} className="rounded border px-3 py-1 text-xs" onClick={() => preview.toggle('fallback')}>{preview.active === 'fallback' ? '取消回退预览' : '显示回退效果'}</button><BasePointStyleEditor {...props} />{props.config.contractRevision>=19?<SymbolBehaviorEditor value={props.value.behavior} onChange={behavior=>props.onChange({...props.value,behavior})}/>:null}</fieldset>;
}
export function PointSymbolEditor(props: Context & { value: RenderStyle; onChange: (value: RenderStyle) => void }) {
  const { value: style, onChange } = props, symbol = style.pointSymbol ?? { kind: 'shape' as const, shape: basePointFromLegacy(style) }, drafts = useRef<Partial<Record<PointSymbol['kind'], PointSymbol>>>({});
  const imageDrafts=useRef<Partial<Record<ImageSource['mode'],ImageSource>>>({}), iconDrafts=useRef<Partial<Record<'single'|'valueMap',Extract<PointSymbol,{kind:'icon'}>['icon']>>>({});
  const set = (pointSymbol: PointSymbol) => {
    const { halo:_halo,pointShape: _shape, icon: _icon, size: _size, weight: _weight, stroke: _stroke, fill: _fill, strokeOpacity: _opacity, fillOpacity: _fillOpacity, lineCap: _cap, lineJoin: _join, ...other } = style;
    if(props.config.contractRevision>=19&&pointSymbol.kind==='shape')pointSymbol={...pointSymbol,mode:pointSymbol.mapping?'valueMap':'fixed'};
    onChange({ ...other, pointSymbol: props.config.contractRevision>=19?mapSymbolItems(pointSymbol,item=>({...item,behavior:item.behavior??defaultSymbolBehavior()})):pointSymbol });
  };
  if (!style.pointSymbol && style.icon?.fallback === 'hide') return <section className="cm-subsection space-y-2" role="alert"><p>旧图片配置使用 hide 回退。c12 需要明确确认基础点回退；确认后可以调整完整回退样式。</p><button type="button" className="rounded border px-3 py-1" onClick={() => onChange(r12PointStyle(style,true))}>确认改用基础点回退并保留图片配置</button></section>;
  return <section className="cm-subsection space-y-3" aria-label="点状显示效果"><h5 className="font-medium">显示效果</h5><SelectSetting label="点状显示" value={symbol.kind} choices={[["shape", '基础形状'], ["icon", '图标'], ["externalImage", '外部图片']]} onChange={kind => {
    drafts.current[symbol.kind] = structuredClone(symbol); const prior = drafts.current[kind]
```
