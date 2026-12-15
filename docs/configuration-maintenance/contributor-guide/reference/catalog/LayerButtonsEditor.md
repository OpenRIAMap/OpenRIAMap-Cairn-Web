# LayerButtonsEditor：逐控件参考

[所属区域](../controls/02-general-rules.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/LayerButtonsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="layerbuttonseditor-21b5901e0845"></a>
## {item.names.zh\|\|item.names.en\|\|item.id} （ {item.id} ） · input · L15

选择这个按钮是否加入当前标题所示的默认、互斥或联动目标集合。这里只保存目标 ID，整体预览用于检查最终开关行为。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonIds；[源码 L15](../../../../../src/configStudio/LayerButtonsEditor.tsx#L15) |
| 类型／读值／回退 | `checkbox`；`value.includes(item.id)` |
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
event=>onChange(event.target.checked?[...value,item.id]:value.filter(id=>id!==item.id))
```

</details>

<a id="layerbuttonseditor-786dcdd028f9"></a>
## 删除按钮 · button · L22

删除按钮；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L22](../../../../../src/configStudio/LayerButtonsEditor.tsx#L22) |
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
onDelete
```

</details>

<a id="layerbuttonseditor-6537c4a18008"></a>
## ID · input · L26

这是配置对象的稳定身份，其他规则通过它定位。修改后须核对引用，空值或重复身份会阻断保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L26](../../../../../src/configStudio/LayerButtonsEditor.tsx#L26) |
| 类型／读值／回退 | `text`；`button.id` |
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
event=>{const id=event.target.value,old=button.id,replace=(rows:string[]|undefined)=>rows?.map(row=>row===old?id:row);onChange({...value,fallback:replace(value.fallback)!,byWorld:Object.fromEntries(Object.entries(value.byWorld).map(([world,rows])=>[world,replace(rows)!])),items:value.items.map((item,at)=>{const next=at===index?{...item,id}:item;return {...next,behavior:next.behavior?{...next.behavior,exclusiveWith:replace(next.behavior.exclusiveWith),enableWhenEnabled:replace(next.behavior.enableWhenEnabled),disableWhenEnabled:replace(next.behavior.disableWhenEnabled),linkedButtons:next.behavior.linkedButtons?.map(row=>({...row,targetId:row.targetId===old?id:row.targetId}))}:undefined};})});}
```

</details>

<a id="layerbuttonseditor-d12dc234ee75"></a>
## `名称 ${locale}` · input · L27

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L27](../../../../../src/configStudio/LayerButtonsEditor.tsx#L27) |
| 类型／读值／回退 | `text`；`button.names[locale]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['zh','en'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({names:{...button.names,[locale]:event.target.value}})
```

</details>

<a id="layerbuttonseditor-ed2b9551a0c0"></a>
## 尺寸 · select · L28

调整当前符号、图片或文字的屏幕尺寸。带 px 的项使用屏幕像素；边界与点击按真实尺寸重新计算，不能用它改动源坐标。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L28](../../../../../src/configStudio/LayerButtonsEditor.tsx#L28) |
| 类型／读值／回退 | `select`；`button.size` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "size", "label": "{size} px"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patch({size:Number(event.target.value) as ApplicationButton['size']})
```

</details>

<a id="layerbuttonseditor-fba4d1c8c978"></a>
## 分组 · input · L29

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L29](../../../../../src/configStudio/LayerButtonsEditor.tsx#L29) |
| 类型／读值／回退 | `text`；`button.group` |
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
event=>patch({group:event.target.value})
```

</details>

<a id="layerbuttonseditor-747dcf23f6e2"></a>
## 选择图标（ {button.iconKey} ） · button · L32

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L32](../../../../../src/configStudio/LayerButtonsEditor.tsx#L32) |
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
()=>setIcons(true)
```

</details>

<a id="layerbuttonseditor-b5f961aff68c"></a>
## `配色 ${entry.label}` · button · L32

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L32](../../../../../src/configStudio/LayerButtonsEditor.tsx#L32) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `Object.entries(BUTTON_TONES)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>patch({tone:tone as ApplicationButton['tone']})
```

</details>

<a id="layerbuttonseditor-0f071f3fbe96"></a>
## 显示内容 · ClassificationScopeEditor · L33

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L33](../../../../../src/configStudio/LayerButtonsEditor.tsx#L33) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`button.criteria.scope??button.criteria.paths??[]` |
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
value=>{patch({criteria:Array.isArray(value)?{paths:value}:{scope:value}});setMessage('请核对分类加减后的显示内容。');}
```

</details>

<a id="layerbuttonseditor-5f58c94d6605"></a>
## 默认与互斥联动 · summary · L34

展开／收起“默认与互斥联动”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="layerbuttonseditor-85a2840a93ee"></a>
## 记忆按钮状态 · input · L34

开启后将这个按钮的开关状态保存在浏览器中，下次进入时恢复。关闭则使用该世界的默认状态，不改变互斥和联动规则。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `checkbox`；`behavior.persistState!==false` |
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
event=>patchBehavior({persistState:event.target.checked})
```

</details>

<a id="layerbuttonseditor-992ed2659d74"></a>
## 互斥组 · input · L34

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `text`；`behavior.exclusiveGroup??''` |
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
event=>patchBehavior({exclusiveGroup:event.target.value||null})
```

</details>

<a id="layerbuttonseditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L34

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(behavior.linkedButtons??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="layerbuttonseditor-d3b9a381e2a0"></a>
## 联动目标按钮 · select · L34

选择本条状态联动影响的另一个按钮 ID，不能指向自身或缺失按钮。核验会检查开关冲突和循环。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `select`；`row.targetId` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择按钮"}, {"value": "item.id", "label": "{item.names.zh\|\|item.id}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(behavior.linkedButtons??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patchBehavior({linkedButtons:behavior.linkedButtons!.map((item,i)=>i===at?{...item,targetId:event.target.value}:item)})
```

</details>

<a id="layerbuttonseditor-0be2cb53e7d0-1"></a>
## HelpControl · HelpControl · L34

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(behavior.linkedButtons??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="layerbuttonseditor-3a409e5b7162"></a>
## 联动方式 · select · L34

可在本按钮开启时开启目标、关闭目标，或让目标开关镜像本按钮状态。整体预览与主图使用相同转换算法。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `select`；`row.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "enableWhenThisEnabled", "label": "开启时开启目标"}, {"value": "disableWhenThisEnabled", "label": "开启时关闭目标"}, {"value": "mirrorThisState", "label": "目标跟随本按钮状态"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(behavior.linkedButtons??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>patchBehavior({linkedButtons:behavior.linkedButtons!.map((item,i)=>i===at?{...item,mode:event.target.value as typeof row.mode}:item)})
```

</details>

<a id="layerbuttonseditor-ad7f3c8cd53b"></a>
## 删除联动 · button · L34

删除联动；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(behavior.linkedButtons??[])` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>patchBehavior({linkedButtons:behavior.linkedButtons!.filter((_,i)=>i!==at)})
```

</details>

<a id="layerbuttonseditor-08dcf9835ecc"></a>
## 添加状态联动 · button · L34

添加状态联动；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L34](../../../../../src/configStudio/LayerButtonsEditor.tsx#L34) |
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
()=>patchBehavior({linkedButtons:[...behavior.linkedButtons??[],{targetId:'',mode:'mirrorThisState'}]})
```

</details>

<a id="layerbuttonseditor-9653411eb304"></a>
## 最多同时开启按钮数 · input · L39

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L39](../../../../../src/configStudio/LayerButtonsEditor.tsx#L39) |
| 类型／读值／回退 | `number`；`value.maxActive` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange({...value,maxActive:Number(event.target.value)})
```

</details>

<a id="layerbuttonseditor-3f53926dbc98"></a>
## 按世界覆盖默认值 · summary · L39

展开／收起“按世界覆盖默认值”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L39](../../../../../src/configStudio/LayerButtonsEditor.tsx#L39) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="layerbuttonseditor-eede8ba7ef13"></a>
## {world.label.zh\|\|world.id} · input · L39

开启后为这个世界单独配置默认按钮，未开启时使用全局默认列表。它只决定初始状态，用户记忆与互斥联动继续按规则处理。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerWorldDefaults；[源码 L39](../../../../../src/configStudio/LayerButtonsEditor.tsx#L39) |
| 类型／读值／回退 | `checkbox`；`Boolean(value.byWorld[world.id])` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `config.application?.worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const byWorld={...value.byWorld};if(event.target.checked)byWorld[world.id]=[...value.fallback];else delete byWorld[world.id];onChange({...value,byWorld});}
```

</details>

<a id="layerbuttonseditor-6e60cd95790a"></a>
## 添加图层按钮 · button · L39

添加图层按钮；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | LayerButtonsEditor；[源码 L39](../../../../../src/configStudio/LayerButtonsEditor.tsx#L39) |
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
()=>onChange({...value,items:[...value.items,{id:'',names:{zh:'',en:''},size:36,group:'default',tone:'blue',iconKey:'map',criteria:{paths:[{class:''}]}}]})
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### items
```tsx
[...value.items],[moved]=items.splice(from,1);items.splice(to,0,moved);onChange({...value,items});}}/><strong>{button.id||'新按钮'}</strong><button type="button" className="ml-auto text-rose-700" onClick={onDelete}>删除按钮</button></div>
    <header className="flex min-w-0 flex-wrap items-start gap-3 border-b pb-3">
      <div aria-label={`单按钮预览 ${button.id}`} className="flex shrink-0 items-center gap-2 rounded border bg-white p-3">{[true,false].map(active=><div key={String(active)} className="grid justify-items-center gap-1 text-xs"><ToolIconButton label={name} active={active} icon={resolveRuleButtonIcon(button.iconKey)} tone={button.tone} style={{width:button.size,height:button.size}}/><span>{active?'开启':'关闭'}</span></div>)}<ToolIconButton label={`${name}（禁用）`} disabled icon={resolveRuleButtonIcon(button.iconKey)} tone={button.tone} style={{width:button.size,height:button.size}}/></div>
      <div className="cm-flex-grid min-w-0 flex-1 basis-80 gap-2 text-xs">
        <SettingField title="ID" help="按钮的稳定身份，默认值和联动通过它定位。修改会一并改写当前按钮配置中的引用，不能与其他按钮重复。"><input className={input} value={button.id} onChange={event=>{const id=event.target.value,old=button.id,replace=(rows:string[]|undefined)=>rows?.map(row=>row===old?id:row);onChange({...value,fallback:replace(value.fallback)!,byWorld:Object.fromEntries(Object.entries(value.byWorld).map(([world,rows])=>[world,replace(rows)!])),items:value.items.map((item,at)=>{const next=at===index?{...item,id}:item;return {...next,behavior:next.behavior?{...next.behavior,exclusiveWith:replace(next.behavior.exclusiveWith),enableWhenEnabled:replace(next.behavior.enableWhenEnabled),disableWhenEnabled:replace(next.behavior.disableWhenEnabled),linkedButtons:next.behavior.linkedButtons?.map(row=>({...row,targetId:row.targetId===old?id:row.targetId}))}:undefined};})});}}/></SettingField>
        {(['zh','en'] as const).map(locale=><SettingField key={locale} title={`名称 ${locale}`} help={locale==='zh'?'按钮的中文提示名称；只修改显示文字，不修改 ID。':'英文界面的按钮名称；留空时不生成中文英文副本。'}><input className={input} value={button.names[locale]} onChange={event=>patch({names:{...button.names,[locale]:event.target.value}})}/></SettingField>)}
        <SettingField title="尺寸" help="实际按钮边长，单位像素；主图与两种预览使用同一个尺寸。"><select className={input} value={button.size} onChange={event=>patch({size:Number(event.target.value) as ApplicationButton['size']})}>{[28,36,44].map(size=><option key={size} value={size}>{size}px</option>)}</select></SettingField>
        <SettingField title="分组" help="保存按钮的分组标记。当前主图尚未按此字段组织布局；互斥关系由下方互斥组独立控制。"><input className={input} value={button.group} onChange={event=>patch({group:event.target.value})}/></SettingField>
      </div>
    </header>
    <section className="mt-3 rounded border bg-white p-2"><h4 className="text-sm font-medium">外观<ModuleHelp title="按钮外观" text="选择已注册 SVG 图标与配色。色卡显示真实开启状态，关闭和禁用效果在头部预览，悬停时显示按钮提示；这些预览不写入主图开关偏好。"/></h4><button type="button" className="my-2 rounded border px-3 py-1 text-sm" onClick={()=>setIcons(true)}>选择图标（{button.iconKey}）</button><div className="flex flex-wrap gap-2">{Object.entries(BUTTON_TONES).map(([tone,entry])=><button type="button" aria-label={`配色 ${entry.label}`} aria-pressed={button.tone===tone} key={tone} className={`flex items-center gap-1 rounded border-2 px-2 py-1 text-xs ${entry.active} ${button.tone===tone?'border-violet-600':'border-transparent'}`} onClick={()=>patch({tone:tone as ApplicationButton['tone']})}>{resolveRuleButtonIcon(button.iconKey)}{entry.label}</button>)}</div></section>
    <section className="mt-3 rounded border bg-white p-2"><h4 className="font-medium">显示内容<ModuleHelp title="按钮显示内容" text="每行四级分类同时满足；不限定后级时包含全部下辖。各行和各开启按钮取并集，记录不会重复。改变父级会清除原下级，新增 Class 需要明确加入相应按钮。"/></h4><ClassificationScopeEditor config={config} label="显示内容" value={button.criteria.scope??button.criteria.paths??[]} onChange={value=>{patch({criteria:Array.isArray(value)?{paths:value}:{scope:value}});setMessage('请核对分类加减后的显示内容。');}}/>{message?<p role="status" className="mt-2 text-xs text-slate-600">{message}</p>:null}</section>
    <details className="mt-3 rounded border bg-white p-2"><summary>默认与互斥联动</summary><div className="mt-2 space-y-2"><HelpLabel context="LayerButtonsEditor" className="text-sm"><input type="checkbox" checked={behavior.persistState!==false} onChange={event=>patchBehavior({persistState:event.target.checked})}/>记忆按钮状态</HelpLabel><SettingField title="互斥组" help="相同非空互斥组中的按钮不能同时开启；与头部只存储标记的分组无关。"><input className={input} value={behavior.exclusiveGroup??''} onChange={event=>patchBehavior({exclusiveGroup:event.target.value||null})}/></SettingField>{(['exclusiveWith','enableWhenEnabled','disableWhenEnabled'] as const).map((key,at)=><ButtonIds key={key} title={['与这些按钮互斥','开启时同时开启','开启时同时关闭'][at]} items={value.items.filter(item=>item.id!==button.id)} value={behavior[key]??[]} onChange={rows=>patchBehavior({[key]:rows})}/>)}{(behavior.linkedButtons??[]).map((row,at)=><div key={at} className="cm-flex-grid gap-2"><HelpControl context="LayerButtonsEditor"><select aria-label="联动目标按钮" className={input} value={row.targetId} onChange={event=>patchBehavior({linkedButtons:behavior.linkedButtons!.map((item,i)=>i===at?{...item,targetId:event.target.value}:item)})}><option value="">选择按钮</option>{value.items.filter(item=>item.id!==button.id).map(item=><option key={item.id} value={item.id}>{item.names.zh||item.id}</option>)}</select></HelpControl><HelpControl context="LayerButtonsEditor"><select aria-label="联动方式" className={input} value={row.mode} onChange={event=>patchBehavior({linkedButtons:behavior.linkedButtons!.map((item,i)=>i===at?{...item,mode:event.target.value as typeof row.mode}:item)})}><option value="enableWhenThisEnabled">开启时开启目标</option><option value="disableWhenThisEnabled">开启时关闭目标</option><option value="mirrorThisState">目标跟随本按钮状态</option></select></HelpControl><button type="button" onClick={()=>patchBehavior({linkedButtons:behavior.linkedButtons!.filter((_,i)=>i!==at)})}>删除联动</button></div>)}<button type="button" className="rounded border px-2 py-1" onClick={()=>patchBehavior({linkedButtons:[...behavior.linkedButtons??[],{targetId:'',mode:'mirrorThisState'}]})}>添加状态联动</button></div></details>
    {icons?<ConfigDialog open title="图标图库" onClose={()=>setIcons(false)}><Suspense fallback={<p>正在加载图标目录…</p>}><IconGallery value={button.iconKey} onChange={iconKey=>{patch({iconKey});setIcons(false);}}/></Suspense></ConfigDialog>:null}
  </article>;
}
export function LayerButtonsEditor({config,value,onChange}:{config:ConfigPackageV3;value:ApplicationButtons;onChange:(value:ApplicationButtons)=>void}){
  return <div data-layer-buttons-editor><SettingField title="最多同时开启按钮数" help="大于零时限制开启数量，超限会关闭最早开启的按钮；零表示不限制。整体预览和主图共用这一规则。"><input type="number" className={input} min={0} value={value.maxActive} onChange={event=>onChange({...value,maxActive:Number(event.target.value)})}/></SettingField><ButtonIds title="默认开启按钮" items={value.items} value={value.fallback} onChange={fallback=>onChange({...value,fallback})}/><details className="mt-2 rounded border p-2"><summary>按世界覆盖默认值</summary>{config.application?.worlds.map((world:ApplicationWorld)=><fieldset key={world.id} className="mt-2"><HelpLabel context="LayerWorldDefaults"><input type="checkbox" checked={Boolean(value.byWorld[world.id])} onChange={event=>{const byWorld={...value.byWorld};if(event.target.checked)byWorld[world.id]=[...value.fallback]
```
