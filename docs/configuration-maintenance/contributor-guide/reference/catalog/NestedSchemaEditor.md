# NestedSchemaEditor：逐控件参考

[所属区域](../controls/04-classification-and-fields.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/NestedSchemaEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

逐层编辑 object／array／标量、对象键、数组项、必填、约束及继承声明。改当前层类型会重置该层结构，不迁移已发布记录；外层单值不排除内部数组。

<a id="nestedschemaeditor-c7b04a7bdc3d"></a>
## 继承目标分类范围 · ClassificationScopeEditor · L16

本项用于“继承目标分类范围”。逐层编辑 object／array／标量、对象键、数组项、必填、约束及继承声明。改当前层类型会重置该层结构，不迁移已发布记录；外层单值不排除内部数组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L16](../../../../../src/configStudio/NestedSchemaEditor.tsx#L16) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`value.targetScope` |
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
targetScope=>onChange({...value,targetScope:{rows:scopeRows(targetScope)}})
```

</details>

<a id="nestedschemaeditor-74ce10af0e0b"></a>
## 继承目标匹配字段 · select · L17

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L17](../../../../../src/configStudio/NestedSchemaEditor.tsx#L17) |
| 类型／读值／回退 | `select`；`value.matchField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{k}", "label": "{k}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,matchField:e.target.value})
```

</details>

<a id="nestedschemaeditor-b3f62fc979f0"></a>
## 搜索显示字段 · select · L18

决定粗搜索候选中展示的说明字段，仅影响候选显示；实际保存和解析仍使用匹配字段，不以名称自动建立主关系。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L18](../../../../../src/configStudio/NestedSchemaEditor.tsx#L18) |
| 类型／读值／回退 | `select`；`value.displayField??'Name'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{k}", "label": "{k}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,displayField:e.target.value})
```

</details>

<a id="nestedschemaeditor-46b49cb89a65"></a>
## 排除自身 · input · L19

开启后当前正在编辑的源 ID 不作为目标候选。用于 VirtualTransfer 等不能自指的关系；不会自动排除其他世界或其他分类的规则核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L19](../../../../../src/configStudio/NestedSchemaEditor.tsx#L19) |
| 类型／读值／回退 | `checkbox`；`value.excludeSelf??false` |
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
e=>onChange({...value,excludeSelf:e.target.checked})
```

</details>

<a id="nestedschemaeditor-585514f32bb2"></a>
## {f.labels.zh\|\|f.key} · {f.key} · {f.type} {f.cardinality==='multiple'?'[]':''} · input · L21

本项用于“{f.labels.zh||f.key} · {f.key} · {f.type} {f.cardinality==='multiple'?'[]':''}”。逐层编辑 object／array／标量、对象键、数组项、必填、约束及继承声明。改当前层类型会重置该层结构，不迁移已发布记录；外层单值不排除内部数组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L21](../../../../../src/configStudio/NestedSchemaEditor.tsx#L21) |
| 类型／读值／回退 | `checkbox`；`chosen.has(f.key)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `fields` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,fields:e.target.checked?[...value.fields,f.key]:value.fields.filter(k=>k!==f.key)})
```

</details>

<a id="nestedschemaeditor-1805e8b745ff"></a>
## 移除 · AppButton · L22

本项用于“移除”。逐层编辑 object／array／标量、对象键、数组项、必填、约束及继承声明。改当前层类型会重置该层结构，不迁移已发布记录；外层单值不排除内部数组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L22](../../../../../src/configStudio/NestedSchemaEditor.tsx#L22) |
| 类型／读值／回退 | `AppButton`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `value.fields.filter(k=&gt;!fields.some(f=&gt;f.key===k))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...value,fields:value.fields.filter(f=>f!==k)})
```

</details>

<a id="nestedschemaeditor-2850c906d5be"></a>
## 嵌套结构类型 · select · L32

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L32](../../../../../src/configStudio/NestedSchemaEditor.tsx#L32) |
| 类型／读值／回退 | `select`；`value.type??'object'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{type}", "label": "{type}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{ const type=e.target.value as ValueSchema['type']; onChange({type,...(value.labels?{labels:value.labels}:{}),...(type==='array'?{items:{type:'object',properties:{}}}:type==='object'?{properties:{},required:[]}:{} )}); }
```

</details>

<a id="nestedschemaeditor-ddfb1f07edc4"></a>
## 名称 · input · L36

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L36](../../../../../src/configStudio/NestedSchemaEditor.tsx#L36) |
| 类型／读值／回退 | `text`；`value.labels?.zh??''` |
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
e=>update({labels:{zh:e.target.value,en:value.labels?.en??''}})
```

</details>

<a id="nestedschemaeditor-fb5f3b60c66f"></a>
## {k==='minItems'?'最少项数':'最多项数'} · input · L37

本项用于“{k==='minItems'?'最少项数':'最多项数'}”。逐层编辑 object／array／标量、对象键、数组项、必填、约束及继承声明。改当前层类型会重置该层结构，不迁移已发布记录；外层单值不排除内部数组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L37](../../../../../src/configStudio/NestedSchemaEditor.tsx#L37) |
| 类型／读值／回退 | `number`；`value[k]??''` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='array'` |
| 重复行／动态项来源 | `(['minItems','maxItems'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({[k]:e.target.value===''?undefined:Number(e.target.value)})
```

</details>

<a id="nestedschemaeditor-e7e98baa8c4f"></a>
## 数组项结构 · summary · L37

展开／收起“数组项结构”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L37](../../../../../src/configStudio/NestedSchemaEditor.tsx#L37) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='array'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="nestedschemaeditor-d5dfe45b7f81"></a>
## {child.labels?.zh\|\|key} · {key} · summary · L39

展开／收起“{child.labels?.zh||key} · {key}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L39](../../../../../src/configStudio/NestedSchemaEditor.tsx#L39) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | `Object.entries(properties)` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="nestedschemaeditor-1a4355a28b85"></a>
## 字段键 · input · L40

定义对象内实际保存的稳定键。重命名不会自动修改已有记录、卡片或工作流路径，保存前须通过全局核验并制定数据迁移。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L40](../../../../../src/configStudio/NestedSchemaEditor.tsx#L40) |
| 类型／读值／回退 | `text`；`key` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | `Object.entries(properties)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onBlur**
```tsx
e=>{const next=e.target.value.trim();if(next===key)return;if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(next)||['__proto__','prototype','constructor'].includes(next)||Object.prototype.hasOwnProperty.call(properties,next)){e.target.value=key;return;}onChange({...value,properties:Object.fromEntries(Object.entries(properties).map(([k,v])=>[k===key?next:k,v])),required:value.required?.map(k=>k===key?next:k)});}
```

</details>

<a id="nestedschemaeditor-8a8b55948059"></a>
## 必填 · input · L41

开启后不允许缺少该值。字段定义用于记录校验，工作流控件用于采集输入校验；条件必填和控件启用条件分别设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L41](../../../../../src/configStudio/NestedSchemaEditor.tsx#L41) |
| 类型／读值／回退 | `checkbox`；`value.required?.includes(key)??false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | `Object.entries(properties)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({required:e.target.checked?[...value.required??[],key]:(value.required??[]).filter(k=>k!==key)})
```

</details>

<a id="nestedschemaeditor-b4443aa22e1a"></a>
## 删除子字段 · AppButton · L42

删除子字段；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L42](../../../../../src/configStudio/NestedSchemaEditor.tsx#L42) |
| 类型／读值／回退 | `AppButton`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | `Object.entries(properties)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>update({properties:Object.fromEntries(Object.entries(properties).filter(([k])=>k!==key)),required:value.required?.filter(k=>k!==key)})
```

</details>

<a id="nestedschemaeditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L45

本项用于“HelpControl”。逐层编辑 object／array／标量、对象键、数组项、必填、约束及继承声明。改当前层类型会重置该层结构，不迁移已发布记录；外层单值不排除内部数组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L45](../../../../../src/configStudio/NestedSchemaEditor.tsx#L45) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="nestedschemaeditor-369d6458e764"></a>
## 新子字段键 · input · L45

输入本层对象的新属性键，允许字母、数字和下划线，不能重复或使用原型链键。添加后仍需配置类型、必填和继承声明。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L45](../../../../../src/configStudio/NestedSchemaEditor.tsx#L45) |
| 类型／读值／回退 | `text`；`newKey` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>setNewKey(e.target.value)
```

</details>

<a id="nestedschemaeditor-bb8235cb6327"></a>
## 添加子字段 · AppButton · L45

添加子字段；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L45](../../../../../src/configStudio/NestedSchemaEditor.tsx#L45) |
| 类型／读值／回退 | `AppButton`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!/^[A-Za-z_][A-Za-z0-9_]*$/.test(newKey)\|\|['__proto__','prototype','constructor'].includes(newKey)\|\|Object.prototype.hasOwnProperty.call(properties,newKey)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='object'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{update({properties:{...properties,[newKey]:{type:'string',labels:{zh:newKey,en:''}}}});setNewKey('');}
```

</details>

<a id="nestedschemaeditor-eb4b2a257af0"></a>
## 继承目标格式 · input · L48

将原始字符串作为目标匹配值，按声明的世界和分类范围唯一解析。仅投影已选择字段，不将目标对象替换写回原始 ID；缺失可本地警告，发布前需修复。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L48](../../../../../src/configStudio/NestedSchemaEditor.tsx#L48) |
| 类型／读值／回退 | `checkbox`；`!!value.inheritanceTarget` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='string'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({inheritanceTarget:e.target.checked?emptyInheritanceTarget():undefined})
```

</details>

<a id="nestedschemaeditor-f8cb394c1675"></a>
## 允许值（逗号分隔，可留空） · input · L49

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NestedSchemaEditor；[源码 L49](../../../../../src/configStudio/NestedSchemaEditor.tsx#L49) |
| 类型／读值／回退 | `text`；`value.enum?.join(',')??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.type==='number'\|\|value.type==='string'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({enum:e.target.value.trim()?e.target.value.split(',').map(s=>value.type==='number'?Number(s.trim()):s.trim()):undefined})
```

</details>
