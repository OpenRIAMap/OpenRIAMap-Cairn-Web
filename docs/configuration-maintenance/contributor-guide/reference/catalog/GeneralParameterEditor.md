# GeneralParameterEditor：逐控件参考

[所属区域](../controls/02-general-rules.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/GeneralParameterEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

<a id="generalparametereditor-076823288d45"></a>
## {title} · input · L9

本项用于“{title}”。按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | `GeneralParameterEditor:${path}`；[源码 L9](../../../../../src/configStudio/GeneralParameterEditor.tsx#L9) |
| 类型／读值／回退 | `checkbox`；`value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `typeof value==='boolean'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange(event.target.checked)
```

</details>

<a id="generalparametereditor-5269320a78ee"></a>
## {title} · select · L12

本项用于“{title}”。按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | `GeneralParameterEditor:${path}`；[源码 L12](../../../../../src/configStudio/GeneralParameterEditor.tsx#L12) |
| 类型／读值／回退 | `select`；`String(value)` |
| 范围／单位／锁定 | `{"disabled": "readonly"}` |
| 选项／格式 | `[{"value": "choice", "label": "{descriptions[choice]??choice}"}]` |
| 分支／依赖 | `choices；typeof value==='string'\|\|typeof value==='number'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange(typeof value==='number'?Number(event.target.value):event.target.value)
```

</details>

<a id="generalparametereditor-1ebd618a1fc2"></a>
## {title} · input · L12

本项用于“{title}”。按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | `GeneralParameterEditor:${path}`；[源码 L12](../../../../../src/configStudio/GeneralParameterEditor.tsx#L12) |
| 类型／读值／回退 | `typeof value==='number'?'number':'text'`；`value` |
| 范围／单位／锁定 | `{"readOnly": "readonly"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(choices)；typeof value==='string'\|\|typeof value==='number'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange(typeof value==='number'?Number(event.target.value):event.target.value)
```

</details>

<a id="generalparametereditor-65989ae2dd19"></a>
## item · ParameterEditor · L15

按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L15](../../../../../src/configStudio/GeneralParameterEditor.tsx#L15) |
| 类型／读值／回退 | `ParameterEditor`；`item` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field==='worldToMap'\|\|field==='mapToWorld'；Array.isArray(value)` |
| 重复行／动态项来源 | `value` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>onChange(value.map((row,at)=>at===index?next:row))
```

</details>

<a id="generalparametereditor-a6b97fddd09e"></a>
## 删除 · button · L18

删除；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L18](../../../../../src/configStudio/GeneralParameterEditor.tsx#L18) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!fixed；Array.isArray(value)` |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange(rows.filter((_,at)=>at!==index))
```

</details>

<a id="generalparametereditor-4a7d6cea5142"></a>
## row · ParameterEditor · L19

本项用于“row”。按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L19](../../../../../src/configStudio/GeneralParameterEditor.tsx#L19) |
| 类型／读值／回退 | `ParameterEditor`；`row` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `Array.isArray(value)` |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>onChange(rows.map((item,at)=>at===index?next:item))
```

</details>

<a id="generalparametereditor-48d8eaf57656"></a>
## 添加 {title} · button · L20

添加 {title}；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L20](../../../../../src/configStudio/GeneralParameterEditor.tsx#L20) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!fixed；Array.isArray(value)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{const seed=rows[0];const next=typeof seed==='object'&&seed!==null?structuredClone(seed):typeof seed==='number'?0:'';if(next&&typeof next==='object'&&!Array.isArray(next)){if('id'in next)next.id='';if('label'in next)next.label={zh:'',en:''};if('names'in next)next.names={zh:'',en:''};}onChange([...rows,next]);}
```

</details>

<a id="generalparametereditor-8da79a6ae16c"></a>
## rows! · ParameterEditor · L22

本项用于“rows!”。按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L22](../../../../../src/configStudio/GeneralParameterEditor.tsx#L22) |
| 类型／读值／回退 | `ParameterEditor`；`rows!` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field==='byWorld'&&value&&typeof value==='object'&&!Array.isArray(value)` |
| 重复行／动态项来源 | `Object.entries(value)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>onChange({...value,[key]:next})
```

</details>

<a id="generalparametereditor-4873a2aaebaa"></a>
## 删除此世界默认值 · button · L22

删除此世界默认值；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L22](../../../../../src/configStudio/GeneralParameterEditor.tsx#L22) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field==='byWorld'&&value&&typeof value==='object'&&!Array.isArray(value)` |
| 重复行／动态项来源 | `Object.entries(value)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{const next={...value};delete next[key];onChange(next);}
```

</details>

<a id="generalparametereditor-c896ab8d1831"></a>
## 添加世界 ID · input · L22

添加世界 ID；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | `GeneralParameterEditor:${path}`；[源码 L22](../../../../../src/configStudio/GeneralParameterEditor.tsx#L22) |
| 类型／读值／回退 | `text`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field==='byWorld'&&value&&typeof value==='object'&&!Array.isArray(value)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onKeyDown**
```tsx
event=>{if(event.key==='Enter'){event.preventDefault();const key=event.currentTarget.value.trim();if(key&&!Object.prototype.hasOwnProperty.call(value,key)){onChange({...value,[key]:[]});event.currentTarget.value='';}}}
```

</details>

<a id="generalparametereditor-97225b87a21d"></a>
## item! · ParameterEditor · L23

本项用于“item!”。按当前对象的类型生成输入；布尔、数值、字符串、对象和数组有不同控件。只读名单与调用者锁定优先；界面未提供的属性不可凭 schema 私自新增。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | GeneralParameterEditor；[源码 L23](../../../../../src/configStudio/GeneralParameterEditor.tsx#L23) |
| 类型／读值／回退 | `ParameterEditor`；`item!` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value&&typeof value==='object'` |
| 重复行／动态项来源 | `Object.entries(value).filter(([,item])=&gt;item!==undefined)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>onChange({...value,[key]:next})
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### next
```tsx
[...rows],item=next.splice(from,1)[0]
```
