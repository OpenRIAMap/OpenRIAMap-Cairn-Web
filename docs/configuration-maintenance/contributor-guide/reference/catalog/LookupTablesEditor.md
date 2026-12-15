# LookupTablesEditor：逐控件参考

[所属区域](../controls/03-feature-global.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/LookupTablesEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

表 ID、用途、名称、保存值类型和逐行选项构成共享表。展示文本与实际值分开；绑定方随保存更新、预填方不变；系统表身份和用途有锁定。

<a id="lookuptableseditor-2d327db00cd0"></a>
## 表格 ID · input · L15

公共表的稳定索引。自定义表改名会同步当前配置内引用；三张系统标准表的 ID 固定不可修改。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L15](../../../../../src/configStudio/LookupTablesEditor.tsx#L15) |
| 类型／读值／回退 | `text`；`text` |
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
event=>setText(event.target.value)
```

**onBlur**
```tsx
()=>{if(!onRename(text.trim()))setText(id);}
```

</details>

<a id="lookuptableseditor-c7ebb3f00a0d"></a>
## 标签值输入类型 · select · L18

声明所选标签的真实值类型，控制工作流使用文本、数字、布尔还是下拉填写。标签名目录和值选项是两套不同的对照。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L18](../../../../../src/configStudio/LookupTablesEditor.tsx#L18) |
| 类型／读值／回退 | `select`；`value.type` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "text", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "bool", "label": "是 / 否"}, {"value": "select", "label": "下拉值选项"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const type=event.target.value as TagFieldMetadata['type'];onChange({kind:'tagField',type,...(type==='select'?{valueTable:{valueType:'string',rows:[]}}:{})});}
```

</details>

<a id="lookuptableseditor-748db8890581"></a>
## 输入格式 · select · L18

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L18](../../../../../src/configStudio/LookupTablesEditor.tsx#L18) |
| 类型／读值／回退 | `select`；`value.format??'plain'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "plain", "label": "普通文本"}, {"value": "externalLink", "label": "外部链接"}, {"value": "date", "label": "日期"}]` |
| 分支／依赖 | `value.type==='text'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({...value,format:event.target.value as TagFieldMetadata['format']})
```

</details>

<a id="lookuptableseditor-37c81abd14bd"></a>
## {key==='id'?'返回点 ID':key==='zh'?'名称 zh':key==='en'?'名称 en':key} · input · L22

本项用于“{key==='id'?'返回点 ID':key==='zh'?'名称 zh':key==='en'?'名称 en':key}”。表 ID、用途、名称、保存值类型和逐行选项构成共享表。展示文本与实际值分开；绑定方随保存更新、预填方不变；系统表身份和用途有锁定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L22](../../../../../src/configStudio/LookupTablesEditor.tsx#L22) |
| 类型／读值／回退 | `['x','y','z'].includes(key)?'number':'text'`；`key==='zh'\|\|key==='en'?point.label[key]:point[key]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['id','zh','en','x','y','z'] as const)；value.returnPoints` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({...value,returnPoints:value.returnPoints.map((row,i)=>i!==index?row:key==='zh'||key==='en'?{...row,label:{...row.label,[key]:event.target.value}}:{...row,[key]:key==='id'?event.target.value:Number(event.target.value)})})
```

</details>

<a id="lookuptableseditor-fc86160e61ee"></a>
## 删除返回点 · button · L22

删除返回点；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L22](../../../../../src/configStudio/LookupTablesEditor.tsx#L22) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `value.returnPoints` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...value,returnPoints:value.returnPoints.filter((_,i)=>i!==index)})
```

</details>

<a id="lookuptableseditor-58d04b913317"></a>
## 添加返回点 · button · L23

添加返回点；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L23](../../../../../src/configStudio/LookupTablesEditor.tsx#L23) |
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
()=>onChange({...value,returnPoints:[...value.returnPoints,{id:'',label:{zh:'',en:''},x:0,y:-64,z:0}]})
```

</details>

<a id="lookuptableseditor-622b197c43dd"></a>
## 预留对照表格 · summary · L31

展开／收起“预留对照表格”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L31](../../../../../src/configStudio/LookupTablesEditor.tsx#L31) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="lookuptableseditor-de8c5cda98e5"></a>
## {table.label.zh\|\|table.label.en} （ {table.id} ） {table.rows.length} 项 · {tableReferences(config,table.id).length} 处引用 · summary · L32

展开／收起“{table.label.zh||table.label.en} （ {table.id} ） {table.rows.length} 项 · {tableReferences(config”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L32](../../../../../src/configStudio/LookupTablesEditor.tsx#L32) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="lookuptableseditor-2aa3856a1b6c"></a>
## 表格名 · input · L33

公共表的中文名称，供搜索和选择时识别。引用通过稳定表格 ID 定位，改名称不会改变引用身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L33](../../../../../src/configStudio/LookupTablesEditor.tsx#L33) |
| 类型／读值／回退 | `text`；`table.label.zh` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(table.id,{label:{...table.label,zh:event.target.value}})
```

</details>

<a id="lookuptableseditor-1ef6df9d3cb8"></a>
## 名称 en · input · L34

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L34](../../../../../src/configStudio/LookupTablesEditor.tsx#L34) |
| 类型／读值／回退 | `text`；`table.label.en` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(table.id,{label:{...table.label,en:event.target.value}})
```

</details>

<a id="lookuptableseditor-eb04a271cb7a"></a>
## 存储值类型 · select · L36

定义对照行的实际保存类型。数字和布尔会按类型转换，字符串保留原文；绑定方会核验类型和默认值兼容性。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L36](../../../../../src/configStudio/LookupTablesEditor.tsx#L36) |
| 类型／读值／回退 | `select`；`table.valueType` |
| 范围／单位／锁定 | `{"disabled": "config.contractRevision&gt;=11&&isStandardTable(table.id)"}` |
| 选项／格式 | `[{"value": "string", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "boolean", "label": "布尔"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(table.id,{valueType:event.target.value as LookupTable['valueType']})
```

</details>

<a id="lookuptableseditor-cf4fa8501118"></a>
## 功能值格式 · select · L37

选择表格附带的功能数据：速度、枢纽或标签字段元数据。普通名称对照无需功能值，功能格式会执行对应的结构校验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L37](../../../../../src/configStudio/LookupTablesEditor.tsx#L37) |
| 类型／读值／回退 | `select`；`table.functionKind` |
| 范围／单位／锁定 | `{"disabled": "config.contractRevision&gt;=11&&isStandardTable(table.id)"}` |
| 选项／格式 | `[{"value": "none", "label": "无"}, {"value": "speed", "label": "速度（方块/秒）"}, {"value": "teleportHub", "label": "枢纽（世界、返回点）"}, {"value": "dataset", "label": "数据集（世界、分类范围）"}, {"value": "tagField", "label": "标签字段目录"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const kind=event.target.value as LookupTable['functionKind'];update(table.id,{functionKind:kind,rows:table.rows.map(row=>({...row,functionValue:kind==='none'?undefined:kind==='speed'?1:kind==='dataset'?{world:'',scope:{rows:[]}}:kind==='tagField'?{kind:'tagField',type:'text'}:{world:'zth',...(config.contractRevision<21?{range:100}:{}),returnPoints:[]}}))});}
```

</details>

<a id="lookuptableseditor-85985b2c4bdd"></a>
## {key==='value'?'存储值':`名称 ${key}`} · input · L41

本项用于“{key==='value'?'存储值':`名称 ${key}`}”。表 ID、用途、名称、保存值类型和逐行选项构成共享表。展示文本与实际值分开；绑定方随保存更新、预填方不变；系统表身份和用途有锁定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L41](../../../../../src/configStudio/LookupTablesEditor.tsx#L41) |
| 类型／读值／回退 | `text`；`key==='value'?row.value:row.label[key]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['zh','en','value'] as const)；table.rows；(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(table.id,{rows:table.rows.map((item,i)=>i!==index?item:key==='value'?{...item,value:event.target.value}:{...item,label:{...item.label,[key]:event.target.value}})})
```

</details>

<a id="lookuptableseditor-695d5255fdfa"></a>
## 功能值（方块/秒） · input · L42

设置此出行方式的速度，单位为方块每秒，必须为正数。只有已经接入该表的模块才会读取，当前路径规划接入另行进行。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L42](../../../../../src/configStudio/LookupTablesEditor.tsx#L42) |
| 类型／读值／回退 | `number`；`typeof row.functionValue==='number'?row.functionValue:''` |
| 范围／单位／锁定 | `{"min": "0.001", "step": "any"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `table.functionKind==='speed'` |
| 重复行／动态项来源 | `table.rows；(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(table.id,{rows:table.rows.map((item,i)=>i!==index?item:{...item,functionValue:Number(event.target.value)})})
```

</details>

<a id="lookuptableseditor-c0d3afe0132f"></a>
## 删除行 · button · L43

删除行；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L43](../../../../../src/configStudio/LookupTablesEditor.tsx#L43) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `table.rows；(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>update(table.id,{rows:table.rows.filter((_,i)=>i!==index)})
```

</details>

<a id="lookuptableseditor-05214a649ecf"></a>
## 应用分类范围 · ClassificationScopeEditor · L45

本项用于“应用分类范围”。表 ID、用途、名称、保存值类型和逐行选项构成共享表。展示文本与实际值分开；绑定方随保存更新、预填方不变；系统表身份和用途有锁定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L45](../../../../../src/configStudio/LookupTablesEditor.tsx#L45) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`row.functionValue.scope` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `table.functionKind==='dataset'&&row.functionValue&&typeof row.functionValue==='object'&&'scope' in row.functionValue` |
| 重复行／动态项来源 | `table.rows；(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
scope=>update(table.id,{rows:table.rows.map((item,i)=>i===index?{...item,functionValue:{...(row.functionValue as import('./types').DatasetEntry),scope:Array.isArray(scope)?{rows:scope.map((path,j)=>({id:String(j),condition:'include',path}))}:scope}}:item)})
```

</details>

<a id="lookuptableseditor-9cf13338ab84"></a>
## 添加选项 · button · L48

添加选项；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L48](../../../../../src/configStudio/LookupTablesEditor.tsx#L48) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>update(table.id,{rows:[...table.rows,{value:'',label:{zh:'',en:''},functionValue:table.functionKind==='speed'?1:table.functionKind==='teleportHub'?{world:'zth',...(config.contractRevision<21?{range:100}:{}),returnPoints:[]}:table.functionKind==='dataset'?{world:'',scope:{rows:[]}}:table.functionKind==='tagField'?{kind:'tagField',type:'text'}:undefined}]})
```

</details>

<a id="lookuptableseditor-cd8db912da17"></a>
## 删除表格 · button · L48

删除表格；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L48](../../../../../src/configStudio/LookupTablesEditor.tsx#L48) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "config.contractRevision&gt;=11&&isStandardTable(table.id)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(config.lookupTables??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{const refs=tableReferences(config,table.id);if(refs.length){setMessage(`不能删除，仍被引用：${refs.join('；')}`);return;}setMessage('');onChange({...config,lookupTables:config.lookupTables?.filter(row=>row.id!==table.id)});}
```

</details>

<a id="lookuptableseditor-12a389634bad"></a>
## 添加对照 · button · L50

添加对照；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LookupTablesEditor；[源码 L50](../../../../../src/configStudio/LookupTablesEditor.tsx#L50) |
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
()=>{let index=1;while(config.lookupTables?.some(table=>table.id===`table-${index}`))index++;setOpenTables(previous=>new Set([...previous,`table-${index}`]));onChange({...config,lookupTables:[...config.lookupTables??[],{id:`table-${index}`,label:{zh:'新对照表',en:''},valueType:'string',functionKind:'none',rows:[]}]});}
```

</details>
