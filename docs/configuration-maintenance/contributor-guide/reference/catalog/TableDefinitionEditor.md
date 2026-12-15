# TableDefinitionEditor：逐控件参考

[所属区域](../controls/03-feature-global.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/TableDefinitionEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="tabledefinitioneditor-45dec762db58"></a>
## 列键 · input · L5

此键用于表格每一行中的实际保存属性，须唯一且保持稳定。修改已有列键不会迁移历史数据；仅调整显示名称时请修改列名。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableDefinitionEditor；[源码 L5](../../../../../src/configStudio/TableDefinitionEditor.tsx#L5) |
| 类型／读值／回退 | `text`；`c.key` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `table.columns` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...table,columns:table.columns.map((v,i)=>i===index?{...v,key:e.target.value}:v)})
```

</details>

<a id="tabledefinitioneditor-e3741a173047"></a>
## 列名 · input · L5

设置表头和输入提示中展示的名称。修改列名不改变列键及已保存的单元格内容，也不会调整列的必填性。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableDefinitionEditor；[源码 L5](../../../../../src/configStudio/TableDefinitionEditor.tsx#L5) |
| 类型／读值／回退 | `text`；`c.label.zh` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `table.columns` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...table,columns:table.columns.map((v,i)=>i===index?{...v,label:{...v.label,zh:e.target.value}}:v)})
```

</details>

<a id="tabledefinitioneditor-fb2d18ba9feb"></a>
## 类型 · select · L5

文本列可填写带单位的文字或多行内容；数字列仅接受有限数字，零为有效值。修改类型后须重新核验已有单元格内容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableDefinitionEditor；[源码 L5](../../../../../src/configStudio/TableDefinitionEditor.tsx#L5) |
| 类型／读值／回退 | `select`；`c.type` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "text", "label": "文本"}, {"value": "number", "label": "数字"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `table.columns` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...table,columns:table.columns.map((v,i)=>i===index?{...v,type:e.target.value as 'text'|'number'}:v)})
```

</details>

<a id="tabledefinitioneditor-77065be2c586"></a>
## 必填 · input · L5

开启后，只要添加了这一行就必须填写此列。整张表能否为空由字段或工作流控件的必填设置决定；空白行会在保存时归一化。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableDefinitionEditor；[源码 L5](../../../../../src/configStudio/TableDefinitionEditor.tsx#L5) |
| 类型／读值／回退 | `checkbox`；`!!c.required` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `table.columns` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...table,columns:table.columns.map((v,i)=>i===index?{...v,required:e.target.checked}:v)})
```

</details>

<a id="tabledefinitioneditor-9c7ae4b9f211"></a>
## 删除列 · button · L5

删除列；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableDefinitionEditor；[源码 L5](../../../../../src/configStudio/TableDefinitionEditor.tsx#L5) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `table.columns` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...table,columns:table.columns.filter((_,i)=>i!==index)})
```

</details>

<a id="tabledefinitioneditor-dcdec58ba05f"></a>
## 添加列 · button · L5

添加列；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | TableDefinitionEditor；[源码 L5](../../../../../src/configStudio/TableDefinitionEditor.tsx#L5) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "table.columns.length&gt;=16"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...table,columns:[...table.columns,{key:'column'+(table.columns.length+1),label:{zh:'新列',en:''},type:'text'}]})
```

</details>
