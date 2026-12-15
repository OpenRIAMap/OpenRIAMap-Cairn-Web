# WorkflowAnnotationsInput：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="workflowannotationsinput-bcad94b26760"></a>
## 标签扩展值 · select · L17

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L17](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L17) |
| 类型／读值／回退 | `select`；`String(row.value??'')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择是/否"}, {"value": "true", "label": "是"}, {"value": "false", "label": "否"}]` |
| 分支／依赖 | `row.type==='bool'；!(row.type==='null')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change({value:event.target.value===''?undefined:event.target.value==='true'})
```

</details>

<a id="workflowannotationsinput-f67c545215d9"></a>
## 标签扩展值 · input · L17

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L17](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L17) |
| 类型／读值／回退 | `row.type==='number'?'number':'text'`；`String(row.value??'')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(row.type==='json')；!(row.type==='bool')；!(row.type==='null')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change({value:event.target.value})
```

</details>

<a id="workflowannotationsinput-8891be6f2ed8"></a>
## {control.label.zh\|\|control.label.en\|\|'标签与扩展'} · summary · L18

展开／收起“{control.label.zh||control.label.en||'标签与扩展'}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L18](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L18) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowannotationsinput-b6a899cb49cd"></a>
## 标签扩展所属输出 · select · L19

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L19](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L19) |
| 类型／读值／回退 | `select`；`output.id` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "output.id", "label": "{workflowOutputLabel(output,index,config.application?.preferences.language)}"}]` |
| 分支／依赖 | `!control.outputId&&workflow.outputs.length&gt;1` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setOutputId(event.target.value)
```

</details>

<a id="workflowannotationsinput-8bf798200bb7"></a>
## 已有自动填写路径与来源 · summary · L20

展开／收起“已有自动填写路径与来源”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L20](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L20) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `automatic.length` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowannotationsinput-ba09919ce678"></a>
## 扩展组名 · input · L28

填写当前对象的稳定标识或保存路径。相关公式和输出通过它定位；不能重复、为空或使用 __proto__ 等不安全路径。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L28](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L28) |
| 类型／读值／回退 | `text`；`row.group??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `extension` |
| 重复行／动态项来源 | `rows；(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change({group:event.target.value})
```

</details>

<a id="workflowannotationsinput-8b8429de8eec"></a>
## 标签已注册字段 · select · L28

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L28](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L28) |
| 类型／读值／回退 | `select`；`known?row.key:'__other__'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "__other__", "label": "其他字段（自行填写）"}, {"value": "field.key.slice(5)", "label": " （ {field.key.slice(5)} ）"}]` |
| 分支／依赖 | `!(extension)` |
| 重复行／动态项来源 | `rows；(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const field=fields.find(field=>field.key===`tags.${event.target.value}`);change({key:field?event.target.value:'',type:field?.type==='number'||field?.optionValueType==='number'?'number':field?.type==='boolean'||field?.optionValueType==='boolean'?'bool':'text',value:field?.type==='boolean'||field?.optionValueType==='boolean'?false:''});}
```

</details>

<a id="workflowannotationsinput-a545469355d9"></a>
## extension?'扩展字段名':'标签字段名 · input · L29

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L29](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L29) |
| 类型／读值／回退 | `text`；`row.key` |
| 范围／单位／锁定 | `{"readOnly": "Boolean(known)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows；(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change({key:event.target.value})
```

</details>

<a id="workflowannotationsinput-3fa973b07f89"></a>
## 标签扩展值类型 · select · L30

选择当前值或模块采用的受控格式。类型决定保存结构，显示格式只决定呈现；输出字段、默认值及已绑定对照必须保持兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L30](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L30) |
| 类型／读值／回退 | `select`；`row.type` |
| 范围／单位／锁定 | `{"disabled": "row.type==='json'\|\|Boolean(known)"}` |
| 选项／格式 | `[{"value": "text", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "bool", "label": "布尔"}, {"value": "null", "label": "null"}, {"value": "json", "label": "已有复杂对象 / 数组（只读保留）"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows；(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change({type:event.target.value as AnnotationRow['type'],value:event.target.value==='bool'?false:event.target.value==='null'?null:''})
```

</details>

<a id="workflowannotationsinput-0a9321ef6738"></a>
## 标签扩展值 · select · L31

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L31](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L31) |
| 类型／读值／回退 | `select`；`String(row.value??'')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "请选择"}, {"value": "option.value", "label": "{optionLabel(option,config.application?.preferences.language??'zh')}"}]` |
| 分支／依赖 | `known?.options?.length&&(known.type==='enum'\|\|known.input==='select')` |
| 重复行／动态项来源 | `rows；(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change({value:event.target.value})
```

</details>

<a id="workflowannotationsinput-b15581338085"></a>
## 删除 {extension?'扩展':'标签'} 行 · button · L32

删除 {extension?'扩展':'标签'} 行；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L32](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L32) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows；(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setRows(rows.filter((_,i)=>i!==index))
```

</details>

<a id="workflowannotationsinput-a8236841f929"></a>
## 添加 {extension?'扩展':'标签'} 行 · button · L34

添加 {extension?'扩展':'标签'} 行；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L34](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L34) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['tags','extensions'] as const).filter(namespace=&gt;control.tagsExtensions?.[namespace==='tags'?'tagsEnabled':'extensionsEnabled']!==false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setRows([...rows,blankAnnotation(extension)])
```

</details>

<a id="workflowannotationsinput-13c8d7a74918"></a>
## 已有复杂数据（只读保留） · summary · L36

展开／收起“已有复杂数据（只读保留）”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowAnnotationsInput；[源码 L36](../../../../../src/configStudio/WorkflowAnnotationsInput.tsx#L36) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `current.advanced\|\|current.advancedText` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |
