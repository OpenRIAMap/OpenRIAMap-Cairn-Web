# TableOptionsEditor：逐控件参考

[所属区域](../controls/03-feature-global.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/TableOptionsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="tableoptionseditor-7caa7f3e7ed0"></a>
## 对照保存值类型 · select · L16

统一对照主体的保存类型。更改后逐行核验值；实时绑定时由来源决定，须解除绑定才可本地修改。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L16](../../../../../src/configStudio/TableOptionsEditor.tsx#L16) |
| 类型／读值／回退 | `select`；`table.valueType` |
| 范围／单位／锁定 | `{"disabled": "disabled\|\|bound"}` |
| 选项／格式 | `[{"value": "string", "label": "文本"}, {"value": "number", "label": "数字"}, {"value": "boolean", "label": "布尔"}]` |
| 分支／依赖 | `config.contractRevision&gt;=11` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange(localOptions(config,value,{...table,valueType:event.target.value as typeof table.valueType}))
```

</details>

<a id="tableoptionseditor-50d18bed3b5e"></a>
## 解除对照绑定 · button · L20

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L20](../../../../../src/configStudio/TableOptionsEditor.tsx#L20) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `bound` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>run(()=>onChange(bindOptionsTable(config,value)))
```

</details>

<a id="tableoptionseditor-a7ca0d6c0611"></a>
## 预填表格 · button · L20

选择当前模块的来源分类、字段或公共表。预填复制完整基础信息后可编辑；绑定直接取用来源，解除时才复制为独立副本。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L20](../../../../../src/configStudio/TableOptionsEditor.tsx#L20) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(bound)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{setMode('prefill');setTableId('');setError('');}
```

</details>

<a id="tableoptionseditor-ab45f81d5f05"></a>
## 绑定 · button · L20

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L20](../../../../../src/configStudio/TableOptionsEditor.tsx#L20) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(bound)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{setMode('bind');setTableId('');setError('');}
```

</details>

<a id="tableoptionseditor-28da101bee3f"></a>
## 清除 · button · L20

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L20](../../../../../src/configStudio/TableOptionsEditor.tsx#L20) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(bound)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange(localOptions(config,value,{...table,rows:[]}))
```

</details>

<a id="tableoptionseditor-dbf30a95495f"></a>
## 对照来源表格 · select · L24

选择当前模块的来源分类、字段或公共表。预填复制完整基础信息后可编辑；绑定直接取用来源，解除时才复制为独立副本。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L24](../../../../../src/configStudio/TableOptionsEditor.tsx#L24) |
| 类型／读值／回退 | `select`；`tableId` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择表格"}, {"value": "row.id", "label": "{row.label.zh\|\|row.label.en} （ {row.id} ）"}]` |
| 分支／依赖 | `mode` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setTableId(event.target.value)
```

</details>

<a id="tableoptionseditor-cd9fd1fa5c3f"></a>
## {mode==='bind'?'绑定表格':'导入预填'} · button · L25

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableOptionsEditor；[源码 L25](../../../../../src/configStudio/TableOptionsEditor.tsx#L25) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!tableId\|\|disabled"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `mode` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>run(()=>{const table=config.lookupTables?.find(row=>row.id===tableId);if(!table)throw Error('表格不存在。');onChange(mode==='bind'?bindOptionsTable(config,value,table.id):prefillOptionTable(config,value,{valueType:table.valueType,rows:table.rows.map(({value,label})=>({value,label}))}));setMode(undefined);})
```

</details>
