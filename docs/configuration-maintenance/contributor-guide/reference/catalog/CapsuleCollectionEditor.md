# CapsuleCollectionEditor：逐控件参考

[所属区域](../controls/06-cards-search-structures.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/CapsuleCollectionEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

胶囊按来源路径读取名称和颜色，再按首／末保留和通用／固定结构模式去重。去重胜出项的颜色与跳转身份一起保留；只存在一种固定结构时不剥除名称。

<a id="capsulecollectioneditor-a6c900831052"></a>
## 读取方式 · select · L11

原始值保留源记录字段；继承虚拟视图按合法继承声明读取目标投影，不把目标对象写回原始 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L11](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L11) |
| 类型／读值／回退 | `select`；`value.sourceMode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "raw", "label": "原始值"}, {"value": "inherited", "label": "继承虚拟视图"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({sourceMode:e.target.value as CapsuleCollection['sourceMode']})
```

</details>

<a id="capsulecollectioneditor-2d2e8c5df2be"></a>
## 胶囊集合来源 · textarea · L12

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L12](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L12) |
| 类型／读值／回退 | `textarea`；`value.sources.join('\n')` |
| 范围／单位／锁定 | `{"rows": "3"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({sources:e.target.value.split('\n').map(s=>s.trim()).filter(Boolean)})
```

</details>

<a id="capsulecollectioneditor-67ae1e0a24b4"></a>
## 集合形态 · select · L14

来源集合项直接使用配置来源路径；末端目标模式沿已声明继承关系寻找指定分类范围内的目标，再按项内路径取名／色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L14](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L14) |
| 类型／读值／回退 | `select`；`value.collection` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "values", "label": "来源集合项"}, {"value": "terminalTargets", "label": "已声明继承中的末端目标"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({collection:e.target.value as CapsuleCollection['collection'],...(e.target.value==='terminalTargets'?{terminalScope:value.terminalScope??{rows:[]}}:{})})
```

</details>

<a id="capsulecollectioneditor-b8a3a60ca5c2"></a>
## 末端目标范围 · ClassificationScopeEditor · L15

本项用于“末端目标范围”。胶囊按来源路径读取名称和颜色，再按首／末保留和通用／固定结构模式去重。去重胜出项的颜色与跳转身份一起保留；只存在一种固定结构时不剥除名称。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L15](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L15) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`value.terminalScope??{rows:[]}` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.collection==='terminalTargets'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
scope=>update({terminalScope:{rows:scopeRows(scope)}})
```

</details>

<a id="capsulecollectioneditor-e263df79c049"></a>
## 项内名称路径 · input · L16

相对于每个集合项读取最终显示文字；不自动拼接同名字段。去重在解析名称之后执行，胜出的目标身份与颜色一起保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L16](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L16) |
| 类型／读值／回退 | `text`；`value.nameField` |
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
e=>update({nameField:e.target.value})
```

</details>

<a id="capsulecollectioneditor-8b953d860b15"></a>
## 项内颜色路径 · input · L17

相对于每个集合项读取配置颜色，继承路径只能读取声明投影。缺失或无效值按本模块的隐藏或显式回退设置处理。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L17](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L17) |
| 类型／读值／回退 | `text`；`value.colorField` |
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
e=>update({colorField:e.target.value})
```

</details>

<a id="capsulecollectioneditor-ee9711eb6c24"></a>
## 按最终文字去重 · select · L18

关闭时保留各项；首次/末次决定同组保留的来源及相对顺序。c27可继续选择通用或固定结构模式；未迁移的历史声明仍按完整名称精确比较。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L18](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L18) |
| 类型／读值／回退 | `select`；`value.deduplicate` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "none", "label": "不去重"}, {"value": "first", "label": "保留首次"}, {"value": "last", "label": "保留末次"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({deduplicate:e.target.value as CapsuleCollection['deduplicate']})
```

</details>

<a id="capsulecollectioneditor-654d7f9a1e3e"></a>
## 胶囊去重模式 · select · L20

在已选择保留首次／末次后，再选通用相似归组或固定结构；历史缺模式的配置按原精确名称去重，不凭文档自动迁移。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L20](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L20) |
| 类型／读值／回退 | `select`；`value.deduplication?.mode??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "历史配置：完整名称精确去重（尚未迁移）"}, {"value": "general", "label": "通用"}, {"value": "fixed", "label": "固定结构"}]` |
| 分支／依赖 | `config.contractRevision&gt;=27&&value.deduplicate!=='none'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({deduplication:e.target.value==='fixed'?{mode:'fixed',position:'end',structures:['']}:{mode:'general'}})
```

</details>

<a id="capsulecollectioneditor-935550f34ede"></a>
## 胶囊固定结构位置 · select · L22

固定结构位于名称首部或尾部，按字面匹配所列结构；其余正文完全一致且有不同结构参与时才合并。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L22](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L22) |
| 类型／读值／回退 | `select`；`value.deduplication.position` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "start", "label": "首部"}, {"value": "end", "label": "尾部"}]` |
| 分支／依赖 | `value.deduplication?.mode==='fixed'；config.contractRevision&gt;=27&&value.deduplicate!=='none'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>value.deduplication?.mode==='fixed'&&update({deduplication:{...value.deduplication,position:e.target.value as 'start'|'end'}})
```

</details>

<a id="capsulecollectioneditor-e70cc6bf18bf"></a>
## 胶囊固定结构 '+(index+1) · input · L23

填写一条按字面匹配的名称结构，不是正则表达式；与首／尾位置及其他不同结构共同限定合并范围。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L23](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L23) |
| 类型／读值／回退 | `text`；`structure` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.deduplication?.mode==='fixed'；config.contractRevision&gt;=27&&value.deduplicate!=='none'` |
| 重复行／动态项来源 | `value.deduplication.structures` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>value.deduplication?.mode==='fixed'&&update({deduplication:{...value.deduplication,structures:value.deduplication.structures.map((s,i)=>i===index?e.target.value:s)}})
```

</details>

<a id="capsulecollectioneditor-eaf0094eed51"></a>
## 删除固定结构 '+(index+1) · AppButton · L23

删除固定结构 '+(index+1)；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L23](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L23) |
| 类型／读值／回退 | `AppButton`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.deduplication?.mode==='fixed'；config.contractRevision&gt;=27&&value.deduplicate!=='none'` |
| 重复行／动态项来源 | `value.deduplication.structures` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>value.deduplication?.mode==='fixed'&&update({deduplication:{...value.deduplication,structures:value.deduplication.structures.filter((_,i)=>i!==index)}})
```

</details>

<a id="capsulecollectioneditor-23903e343855"></a>
## 添加固定结构 · AppButton · L23

添加固定结构；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L23](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L23) |
| 类型／读值／回退 | `AppButton`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.deduplication?.mode==='fixed'；config.contractRevision&gt;=27&&value.deduplicate!=='none'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>value.deduplication?.mode==='fixed'&&update({deduplication:{...value.deduplication,structures:[...value.deduplication.structures,'']}})
```

</details>

<a id="capsulecollectioneditor-1104c7512a1b"></a>
## 缺少名称或有效颜色时 · select · L27

明确选择隐藏该项或使用当前模块配置的回退值。不会从其他线路、相近要素或固定业务颜色中猜测缺失值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L27](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L27) |
| 类型／读值／回退 | `select`；`value.missing` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "hide", "label": "隐藏该项"}, {"value": "fallback", "label": "使用显式回退"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({missing:e.target.value as CapsuleCollection['missing']})
```

</details>

<a id="capsulecollectioneditor-17d9ddbb4fa0"></a>
## 回退文字 · input · L28

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L28](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L28) |
| 类型／读值／回退 | `text`；`value.fallbackText??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.missing==='fallback'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({fallbackText:e.target.value})
```

</details>

<a id="capsulecollectioneditor-ebdc4e0671d5"></a>
## 回退颜色 · input · L28

来源颜色为空、无效或关联失败时采用的颜色。它只补足显示，不向数据写入颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L28](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L28) |
| 类型／读值／回退 | `text`；`value.fallbackColor??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.missing==='fallback'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update({fallbackColor:e.target.value||undefined})
```

</details>

<a id="capsulecollectioneditor-19501b6b8442"></a>
## 允许跳转到明确的目标要素 · input · L29

开启后仅对可唯一确认身份的目标提供跳转；纯文本集合项继续作为文本显示，不推断未知 ID 或扩大查询范围。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CapsuleCollectionEditor；[源码 L29](../../../../../src/configStudio/CapsuleCollectionEditor.tsx#L29) |
| 类型／读值／回退 | `checkbox`；`value.clickable??false` |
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
e=>update({clickable:e.target.checked})
```

</details>
