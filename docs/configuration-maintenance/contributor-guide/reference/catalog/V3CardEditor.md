# V3CardEditor：逐控件参考

[所属区域](../controls/06-cards-search-structures.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/V3CardEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

卡片条目有来源、显示名称、显示器、分区、可见性和绑定；硬继承可能锁定来源／名称而仍允许外观调整。卡片与地图 Label 独立，勿改变未要求的布局。

<a id="v3cardeditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L47

本项用于“HelpControl”。卡片条目有来源、显示名称、显示器、分区、可见性和绑定；硬继承可能锁定来源／名称而仍允许外观调整。卡片与地图 Label 独立，勿改变未要求的布局。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L47](../../../../../src/configStudio/V3CardEditor.tsx#L47) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3cardeditor-6a3f2c7220e7"></a>
## placeholder · input · L47

本项用于“placeholder”。卡片条目有来源、显示名称、显示器、分区、可见性和绑定；硬继承可能锁定来源／名称而仍允许外观调整。卡片与地图 Label 独立，勿改变未要求的布局。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L47](../../../../../src/configStudio/V3CardEditor.tsx#L47) |
| 类型／读值／回退 | `text`；`value` |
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
(event) => onChange(event.target.value)
```

</details>

<a id="v3cardeditor-074aa7688fd5"></a>
## 按 ID 指向任意主结构 · input · L61

使用当前字段值按 ID 查找所有合法主结构，不限定单一 Class。目标仍须在同一世界且能唯一解析。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L61](../../../../../src/configStudio/V3CardEditor.tsx#L61) |
| 类型／读值／回退 | `checkbox`；`true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=10&&item.relation?.targetRole==='main'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
()=>onChange({...item,relation:{...item.relation,targetRole:undefined,targetClassification:{class:''}}})
```

</details>

<a id="v3cardeditor-de6c9d46d039"></a>
## 目标显示字段 · input · L61

填写关联目标需要展示的字段路径，通常为 Name。按 ID 查找目标后读取此字段，不限制目标必须属于单一分类。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L61](../../../../../src/configStudio/V3CardEditor.tsx#L61) |
| 类型／读值／回退 | `text`；`item.relation.targetDisplayField??'Name'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=10&&item.relation?.targetRole==='main'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({...item,relation:{...item.relation,targetDisplayField:event.target.value}})
```

</details>

<a id="v3cardeditor-058ade68677b"></a>
## 按 ID 指向任意主结构 · input · L63

使用当前字段值按 ID 查找所有合法主结构，不限定单一 Class。目标仍须在同一世界且能唯一解析。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L63](../../../../../src/configStudio/V3CardEditor.tsx#L63) |
| 类型／读值／回退 | `checkbox`；`false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=10` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
()=>onChange({...item,relation:{...item.relation,targetRole:'main',targetClassification:undefined,targetMatchField:'ID',targetDisplayField:'Name'}})
```

</details>

<a id="v3cardeditor-1039c8a67ab7"></a>
## 目标范围 · ClassificationScopeEditor · L66

本项用于“目标范围”。卡片条目有来源、显示名称、显示器、分区、可见性和绑定；硬继承可能锁定来源／名称而仍允许外观调整。卡片与地图 Label 独立，勿改变未要求的布局。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L66](../../../../../src/configStudio/V3CardEditor.tsx#L66) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`item.relation?.targetScope??(target.class?[target]:[])` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=18` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>onChange({...item,relation:{...item.relation,targetClassification:undefined,targetScope:Array.isArray(next)?{rows:next.map((path,index)=>({id:String(index),condition:'include',path}))}:next,targetMatchField:'',targetDisplayField:''}})
```

</details>

<a id="v3cardeditor-52ac9a3254bc"></a>
## Class · select · L66

选择一级分类。后续 Kind、SKind、SKind2 只列此分支；留空表示尚未选择一级分类。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L66](../../../../../src/configStudio/V3CardEditor.tsx#L66) |
| 类型／读值／回退 | `select`；`target.class` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择 Class"}, {"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=18)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updatePath({ class: event.target.value, kind: undefined, skind: undefined, skind2: undefined })
```

</details>

<a id="v3cardeditor-292b1e56fdde"></a>
## Kind · select · L67

选择当前 Class 下的第二级分类。在范围规则中不限定此项会包含全部下辖；新增分类时它表示实际分类身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L67](../../../../../src/configStudio/V3CardEditor.tsx#L67) |
| 类型／读值／回退 | `select`；`target.kind ?? ''` |
| 范围／单位／锁定 | `{"disabled": "!target.class&&!item.relation?.targetScope"}` |
| 选项／格式 | `[{"value": "", "label": "所有 Kind"}, {"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=18)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updatePath({ kind: event.target.value || undefined, skind: undefined, skind2: undefined })
```

</details>

<a id="v3cardeditor-6bb34e99557b"></a>
## Skind · select · L68

选择当前 Kind 下的第三级分类，保存分类代码，显示名称只用于识别。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L68](../../../../../src/configStudio/V3CardEditor.tsx#L68) |
| 类型／读值／回退 | `select`；`target.skind ?? ''` |
| 范围／单位／锁定 | `{"disabled": "!target.class&&!item.relation?.targetScope"}` |
| 选项／格式 | `[{"value": "", "label": "所有 Skind"}, {"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=18)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updatePath({ skind: event.target.value || undefined, skind2: undefined })
```

</details>

<a id="v3cardeditor-3553e79169c4"></a>
## Skind2 · select · L69

选择当前 SKind 下的第四级分类，保存分类代码，不能跳过中间父级。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L69](../../../../../src/configStudio/V3CardEditor.tsx#L69) |
| 类型／读值／回退 | `select`；`target.skind2 ?? ''` |
| 范围／单位／锁定 | `{"disabled": "!target.class&&!item.relation?.targetScope"}` |
| 选项／格式 | `[{"value": "", "label": "所有 Skind2"}, {"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=18)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => updatePath({ skind2: event.target.value || undefined })
```

</details>

<a id="v3cardeditor-6a4de06e9aed"></a>
## 目标匹配字段 · select · L71

用目标分类的此字段与当前来源值匹配，通常是 ID。更换目标分类后须重新选择，避免沿用不兼容字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L71](../../../../../src/configStudio/V3CardEditor.tsx#L71) |
| 类型／读值／回退 | `select`；`item.relation?.targetMatchField ?? ''` |
| 范围／单位／锁定 | `{"disabled": "!target.class&&!item.relation?.targetScope"}` |
| 选项／格式 | `[{"value": "", "label": "选择字段"}, {"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...item, relation: { ...item.relation, targetClassification: target, targetMatchField: event.target.value } })
```

</details>

<a id="v3cardeditor-d99bc4bab489"></a>
## 目标展示字段 · select · L72

关联成功后读取目标记录的此字段作为显示文字，常用 Name；它不改变关联使用的匹配字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L72](../../../../../src/configStudio/V3CardEditor.tsx#L72) |
| 类型／读值／回退 | `select`；`item.relation?.targetDisplayField ?? ''` |
| 范围／单位／锁定 | `{"disabled": "!target.class&&!item.relation?.targetScope"}` |
| 选项／格式 | `[{"value": "", "label": "选择字段"}, {"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...item, relation: { ...item.relation, targetClassification: target, targetDisplayField: event.target.value } })
```

</details>

<a id="v3cardeditor-36c65e2e1341"></a>
## 可点击跳转 · input · L75

开启后允许关系显示项点击定位目标要素。目标范围、ID 和展示字段必须能解析，不能以错误目标替代。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L75](../../../../../src/configStudio/V3CardEditor.tsx#L75) |
| 类型／读值／回退 | `checkbox`；`item.relation?.clickable !== false` |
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
(event) => onChange({ ...item, relation: { ...item.relation, targetClassification: target, clickable: event.target.checked } })
```

</details>

<a id="v3cardeditor-7dafcbb9786c"></a>
## 多目标列表 · input · L76

此来源允许保存或解析多个目标，信息卡逐项显示关联目标；单目标字段无需开启。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L76](../../../../../src/configStudio/V3CardEditor.tsx#L76) |
| 类型／读值／回退 | `checkbox`；`Boolean(item.relation?.multiple)` |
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
(event) => onChange({ ...item, relation: { ...item.relation, targetClassification: target, multiple: event.target.checked } })
```

</details>

<a id="v3cardeditor-da49e145234a"></a>
## 对象内 ID 路径（可选） · input · L77

当来源是对象或对象数组时，填写其中存储目标 ID 的子路径；直接存 ID 字符串时留空。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L77](../../../../../src/configStudio/V3CardEditor.tsx#L77) |
| 类型／读值／回退 | `text`；`item.relation?.sourceValuePath ?? ''` |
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
(event) => onChange({ ...item, relation: { ...item.relation, targetClassification: target, sourceValuePath: event.target.value || undefined } })
```

</details>

<a id="v3cardeditor-8d2f9dfdc7ca"></a>
## 添加卡片项 · button · L100

添加卡片项；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L100](../../../../../src/configStudio/V3CardEditor.tsx#L100) |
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

<a id="v3cardeditor-f3327854470d"></a>
## 显示剩余字段 · input · L101

自动展示未被明确卡片项使用或排除的字段，避免遗漏扩展内容。具体显示项仍优先使用各自设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `checkbox`；`card.remaining?.enabled ?? false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { section: 'other', includeSystem: true, ...card.remaining, enabled: event.target.checked } } })
```

</details>

<a id="v3cardeditor-4c2cdce6c1ef"></a>
## 显示系统元数据 · input · L101

允许剩余字段区域展示 ID、创建人和时间等系统信息；关闭只影响剩余字段，不删除记录内容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `checkbox`；`card.remaining?.includeSystem !== false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { enabled: true, section: 'other', ...card.remaining, includeSystem: event.target.checked } } })
```

</details>

<a id="v3cardeditor-776afc08ca05"></a>
## 隐藏空值 · input · L101

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `checkbox`；`card.remaining?.hideWhenEmpty ?? false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { enabled: true, section: 'other', includeSystem: true, ...card.remaining, hideWhenEmpty: event.target.checked } } })
```

</details>

<a id="v3cardeditor-b6d00fd4e1da"></a>
## 排除路径（逗号分隔） · input · L101

这些路径不进入自动剩余字段显示。明确配置的卡片项不因这里排除而删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `text`；`card.remaining?.exclude?.join(',') ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { enabled: true, section: 'other', includeSystem: true, ...card.remaining, exclude: event.target.value.split(',').map(value => value.trim()).filter(Boolean) } } })
```

</details>

<a id="v3cardeditor-5b4ed52613b1"></a>
## 排序 · select · L101

选择自动剩余字段沿记录原顺序还是按路径字母排序；手工卡片项顺序另行调整。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `select`；`card.remaining?.order ?? 'record'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "record", "label": "原记录顺序"}, {"value": "alphabetical", "label": "按路径排序"}]` |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { enabled: true, section: 'other', includeSystem: true, ...card.remaining, order: event.target.value as 'record' | 'alphabetical' } } })
```

</details>

<a id="v3cardeditor-281931f95768"></a>
## 区域 · select · L101

选择信息卡的主要信息或其他信息分区。顺序在同一分区内按条目排列生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `select`；`card.remaining?.section ?? 'other'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "other", "label": "其他信息"}, {"value": "main", "label": "主要信息"}]` |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { enabled: true, includeSystem: true, ...card.remaining, section: event.target.value as 'main' | 'other' } } })
```

</details>

<a id="v3cardeditor-4f3c738ae1e8"></a>
## {key === 'maxDepth' ? '对象最大深度' : '数组直接显示上限'} · input · L101

本项用于“{key === 'maxDepth' ? '对象最大深度' : '数组直接显示上限'}”。卡片条目有来源、显示名称、显示器、分区、可见性和绑定；硬继承可能锁定来源／名称而仍允许外观调整。卡片与地图 Label 独立，勿改变未要求的布局。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L101](../../../../../src/configStudio/V3CardEditor.tsx#L101) |
| 类型／读值／回退 | `number`；`card.remaining?.[key] ?? (key === 'maxDepth' ? 3 : 50)` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `card.mode === 'fields'` |
| 重复行／动态项来源 | `(['maxDepth','maxArrayLength'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...node, card: { ...card, remaining: { enabled: true, includeSystem: true, section: 'other', ...card.remaining, [key]: Number(event.target.value) } } })
```

</details>

<a id="v3cardeditor-677427bfe396"></a>
## {item.label?.zh\|\|item.label?.en\|\|item.source\|\|'未命名显示单元'} {item.source\|\|'未选择字段'} {item.inheritFrom?' · 固定继承':item.fieldBinding?' · 字段绑定':' · 本地设置'} · summary · L102

展开／收起“{item.label?.zh||item.label?.en||item.source||'未命名显示单元'} {item.source||'未选择字段'} {item.inheritFr”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L102](../../../../../src/configStudio/V3CardEditor.tsx#L102) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3cardeditor-9cffbba89af8"></a>
## 显示名称 · input · L105

信息卡此行的显示标题，不改动记录字段名。绑定或硬继承时由有效来源决定，需按规则解除后才能独立编辑。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L105](../../../../../src/configStudio/V3CardEditor.tsx#L105) |
| 类型／读值／回退 | `text`；`item.labelMode==='field' ? resolveSelectableFields(config,node.path).find(field=&gt;field.key===item.source)?.labels.zh ?? item.source : item.label?.zh ?? ''` |
| 范围／单位／锁定 | `{"disabled": "Boolean(item.inheritFrom\|\|item.fieldBinding)\|\|item.labelMode==='field'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { label: { zh: event.target.value, en: item.label?.en ?? '' } })
```

</details>

<a id="v3cardeditor-efe095af5972"></a>
## 显示器 · select · L106

选择文本、标签、胶囊、关联线路、媒体或关系跳转等展示方式。不同显示器会出现对应的必要设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L106](../../../../../src/configStudio/V3CardEditor.tsx#L106) |
| 类型／读值／回退 | `select`；`item.renderer` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "{label}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { renderer: event.target.value as CardItem['renderer'], capsules:event.target.value==='capsules'?item.capsules??defaultCapsuleCollection(item.source):item.capsules, relation: event.target.value === 'relationLink' ? item.relation ?? { targetClassification: { class: '' }, targetMatchField: '', targetDisplayField: '', clickable: true } : item.relation })
```

</details>

<a id="v3cardeditor-4e13362d4521"></a>
## 区域 · select · L107

选择信息卡的主要信息或其他信息分区。顺序在同一分区内按条目排列生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L107](../../../../../src/configStudio/V3CardEditor.tsx#L107) |
| 类型／读值／回退 | `select`；`item.section ?? 'main'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "main", "label": "主要信息"}, {"value": "other", "label": "其他信息"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { section: event.target.value as 'main' | 'other' })
```

</details>

<a id="v3cardeditor-a7d6d4f3423a"></a>
## 删除 · button · L108

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L108](../../../../../src/configStudio/V3CardEditor.tsx#L108) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "Boolean(item.inheritFrom)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => setItems(items.filter((entry) => entry.id !== item.id))
```

</details>

<a id="v3cardeditor-fca1a1cc3ccb"></a>
## 覆写显示名称 · input · L110

旧版信息卡允许标题脱离字段名称。新版使用独立预填或明确字段绑定，绑定与硬继承的名称不可直接覆写。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `checkbox`；`item.labelMode!=='field'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&lt;9` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(item.id,{labelMode:event.target.checked?'override':'field'})
```

</details>

<a id="v3cardeditor-01f4daefd849"></a>
## 覆写值对照 · input · L110

旧版在信息卡保留一套本地值对照。新版明确区分可编辑副本和实时绑定，修改对照不会改动实际记录值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `checkbox`；`item.valueMode==='override'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&lt;9` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(item.id,{valueMode:event.target.checked?'override':'field',valueOptions:event.target.checked?structuredClone(resolveSelectableFields(config,node.path).find(field=>field.key===item.source)?.options??[]):undefined})
```

</details>

<a id="v3cardeditor-83fb5112fab4"></a>
## 名称（en） · input · L110

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `text`；`item.labelMode==='field'?resolveSelectableFields(config,node.path).find(field=&gt;field.key===item.source)?.labels.en??'':item.label?.en??''` |
| 范围／单位／锁定 | `{"disabled": "Boolean(item.inheritFrom\|\|item.fieldBinding)\|\|item.labelMode==='field'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => update(item.id, { label: { zh: item.label?.zh ?? '', en: event.target.value } })
```

</details>

<a id="v3cardeditor-6bf7f3702946"></a>
## 回退来源 · input · L110

按顺序尝试主字段为空时的其他字段。它是读值策略，不会向记录写入兼容字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `text`；`item.fallbackSources?.join(',') ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => update(item.id, { fallbackSources: event.target.value.split(',').map(value => value.trim()).filter(Boolean) })
```

</details>

<a id="v3cardeditor-a0f6a66293b6"></a>
## 放在剩余字段之后 · input · L110

将本条显示项放在自动显示的剩余字段后面；未开启剩余字段时仍保留条目自身的分区和顺序。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `checkbox`；`item.afterRemaining ?? false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => update(item.id, { afterRemaining: event.target.checked })
```

</details>

<a id="v3cardeditor-7fb94a19c312"></a>
## 显示 · input · L110

控制当前显示单元是否启用。关闭保留其配置，之后可以重新打开；不会删除源记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `checkbox`；`item.visible` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { visible: event.target.checked })
```

</details>

<a id="v3cardeditor-44899e243713"></a>
## 空值隐藏 · input · L110

字段没有可展示值时隐藏本条信息卡行。数字 0 与布尔 false 仍是有效内容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `checkbox`；`item.hideWhenEmpty !== false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { hideWhenEmpty: event.target.checked })
```

</details>

<a id="v3cardeditor-9ed31ef0a1f6"></a>
## 文本格式 · select · L110

设置信息卡文本如何显示，例如枚举、日期、世界或外部链接。仅影响展示，原记录值保持不变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L110](../../../../../src/configStudio/V3CardEditor.tsx#L110) |
| 类型／读值／回退 | `select`；`item.options?.format ?? ''` |
| 范围／单位／锁定 | `{"disabled": "Boolean(item.inheritFrom\|\|item.fieldBinding)"}` |
| 选项／格式 | `[{"value": "", "label": "{config.contractRevision&gt;=9?'原样文本':'跟随字段格式'}"}, {"value": "value", "label": "{label}"}]` |
| 分支／依赖 | `item.renderer === 'text'` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { options: { ...item.options, format: event.target.value?event.target.value as NonNullable<CardItem['options']>['format']:undefined } })
```

</details>

<a id="v3cardeditor-c43bef3f7b95"></a>
## 链接显示文字 · select · L111

选择链接显示完整地址还是原输入文字；跳转仍使用解析后的合法链接目标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L111](../../../../../src/configStudio/V3CardEditor.tsx#L111) |
| 类型／读值／回退 | `select`；`item.options.linkText ?? 'href'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "href", "label": "完整地址"}, {"value": "raw", "label": "输入文本"}]` |
| 分支／依赖 | `item.options?.format === 'externalLink'` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => update(item.id, { options: { ...item.options, linkText: event.target.value as 'raw' | 'href' } })
```

</details>

<a id="v3cardeditor-814510a75c4c"></a>
## 回退颜色 · input · L113

来源颜色为空、无效或关联失败时采用的颜色。它只补足显示，不向数据写入颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L113](../../../../../src/configStudio/V3CardEditor.tsx#L113) |
| 类型／读值／回退 | `color`；`item.options?.fallbackColor ?? '#64748b'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `item.renderer === 'colorCapsule' \|\| item.renderer === 'nameColorCapsule'` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { options: { ...item.options, fallbackColor: event.target.value } })
```

</details>

<a id="v3cardeditor-7c1503c95ccf"></a>
## 标签颜色 · input · L114

设置标签背景或文字的受控颜色表现。可以用实际预览检查对比度，记录字段值不因此改变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L114](../../../../../src/configStudio/V3CardEditor.tsx#L114) |
| 类型／读值／回退 | `color`；`item.options?.tagColor ?? '#475569'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `item.renderer === 'tag'` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { options: { ...item.options, tagColor: event.target.value } })
```

</details>

<a id="v3cardeditor-aecc3f6c2870"></a>
## 关联线路来源 · select · L115

按当前站台、站场或站房的关联层级收集线路，显示名称和颜色胶囊；重复线路分段会合并。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L115](../../../../../src/configStudio/V3CardEditor.tsx#L115) |
| 类型／读值／回退 | `select`；`item.options?.lineChipSource ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择来源"}, {"value": "value", "label": "{label}"}]` |
| 分支／依赖 | `item.renderer === 'lineChips'` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { options: { ...item.options, lineChipSource: event.target.value as NonNullable<CardItem['options']>['lineChipSource'] } })
```

</details>

<a id="v3cardeditor-983e841404b1"></a>
## 图片来源 · select · L116

选择使用外部图片链接还是正式媒体索引。媒体索引按当前世界与来源组解析，不混用其他服务器数据。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L116](../../../../../src/configStudio/V3CardEditor.tsx#L116) |
| 类型／读值／回退 | `select`；`item.options?.mediaSource ?? 'external-url'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "external-url", "label": "外部链接"}, {"value": "picture-index", "label": "Picture Index"}]` |
| 分支／依赖 | `item.renderer === 'media'` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => update(item.id, { options: { ...item.options, mediaSource: event.target.value as 'external-url' | 'picture-index' } })
```

</details>

<a id="v3cardeditor-94e0beb82cbd"></a>
## 清除 · button · L117

本项用于“清除”。卡片条目有来源、显示名称、显示器、分区、可见性和绑定；硬继承可能锁定来源／名称而仍允许外观调整。卡片与地图 Label 独立，勿改变未要求的布局。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L117](../../../../../src/configStudio/V3CardEditor.tsx#L117) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(item.inheritFrom)；!(config.contractRevision&lt;9)；!(config.contractRevision&lt;9&&item.valueMode==='override')；!(config.contractRevision&gt;=11)` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>update(item.id,clearCardMapping(item))
```

</details>

<a id="v3cardeditor-56fafaeea843"></a>
## 解除字段绑定 · button · L118

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3CardEditor；[源码 L118](../../../../../src/configStudio/V3CardEditor.tsx#L118) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `item.fieldBinding；config.contractRevision&gt;=11&&!item.inheritFrom` |
| 重复行／动态项来源 | `items` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{try{update(item.id,unbindCardField(config,raw));}catch(error){window.alert(String(error));}}
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### renderers
```tsx
[
  ['text', '普通文字'],
  ['tag', '标签'],
  ['colorCapsule', '颜色胶囊'],
  ['nameColorCapsule', '名称 + 颜色胶囊'],
  ['relationLink', '目标要素跳转'],
  ['lineChips', '关联线路胶囊'],
  ['capsules', '集合胶囊'],
  ['media', '图片 / 外链'],
]
```

### formats
```tsx
[
  ['plain', '原样文本'], ['externalLink', '外部链接'], ['boolean', '是 / 否'], ['json', 'JSON'], ['classification', '分类显示名称'], ['enum', '枚举显示文本'], ['date', '日期'], ['world', '世界'],
]
```

### lineChipSources
```tsx
[
  ['platform', '当前站台(向下一层关联)'], ['station', '当前站场(向下二层关联)'], ['stationBuilding', '当前车站建筑(向下三层关联)'],
]
```

### systemPaths
```tsx
['ID', 'Name', 'World', 'Type', 'Class', 'Kind', 'SKind', 'SKind2', 'CreateBy', 'CreateTime', 'ModifityTime', 'ModifityBy']
```

### next
```tsx
[...items],from=next.findIndex(row=>row.id===move.from),target=next.find(row=>row.id===move.to);if(from<0||!target||target.inheritFrom)return;const [moved]=next.splice(from,1),to=next.findIndex(row=>row.id===move.to);next.splice(to+(move.after?1:0),0,{...moved,section:target.section});setItems(next);}} onStep={offset=>{const same=items.filter(row=>row.section===item.section),at=same.findIndex(row=>row.id===item.id),target=same[at+offset]
```

### next
```tsx
[...items],a=next.findIndex(row=>row.id===item.id),b=next.findIndex(row=>row.id===target.id);[next[a],next[b]]=[next[b],next[a]]
```
