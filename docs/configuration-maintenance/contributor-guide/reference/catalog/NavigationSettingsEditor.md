# NavigationSettingsEditor：逐控件参考

[所属区域](../controls/02-general-rules.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/NavigationSettingsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="navigationsettingseditor-457d53719e06"></a>
## title · ClassificationScopeEditor · L14

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L14](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L14) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`rows` |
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
onChange
```

</details>

<a id="navigationsettingseditor-9490ee5db728"></a>
## 铁路数据模型 · select · L20

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L20](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L20) |
| 类型／读值／回退 | `select`；`value.model?.version??'legacy-v1'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "legacy-v1", "label": "旧模型（迁移前）"}, {"value": "rail-v2", "label": "主引用与有向道岔模型"}]` |
| 分支／依赖 | `config.contractRevision&gt;=26` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,model:e.target.value==='rail-v2'?defaultRailwayModelV2():{version:'legacy-v1'}})
```

</details>

<a id="navigationsettingseditor-f52ef45ac660"></a>
## role+'.'+binding · input · L20

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L20](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L20) |
| 类型／读值／回退 | `text`；`path as string` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `value.model?.version==='rail-v2'；config.contractRevision&gt;=26` |
| 重复行／动态项来源 | `Object.entries(fields)；Object.entries(value.model.fields)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{if(value.model?.version!=='rail-v2')return;onChange({...value,model:{...value.model,fields:{...value.model.fields,[role]:{...fields,[binding]:e.target.value}}}});}
```

</details>

<a id="navigationsettingseditor-ddda6e4f621c"></a>
## title · input · L23

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L23](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L23) |
| 类型／读值／回退 | `number`；`Number.isFinite(value)?value:''` |
| 范围／单位／锁定 | `{"min": "zero?0:0.000001", "step": "any"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange(e.target.value.trim()?Number(e.target.value):NaN)
```

</details>

<a id="navigationsettingseditor-eb3a99d13c0b"></a>
## teleport?'返回主城绑定表格':'出行方式绑定表格 · select · L28

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L28](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L28) |
| 类型／读值／回退 | `select`；`id` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择表格"}, {"value": "t.id", "label": "{t.label.zh\|\|t.label.en} （ {t.id} ）"}, {"value": "id", "label": "无效绑定： {id}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange(teleport?{...value,teleport:{...value.teleport,hubTableId:e.target.value}}:{...value,road:{...value.road,travelModesTableId:e.target.value}})
```

</details>

<a id="navigationsettingseditor-ae90393f00c8"></a>
## 启用 · input · L30

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L30](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L30) |
| 类型／读值／回退 | `checkbox`；`value[key].enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['rail','teleport','road'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,[key]:{...value[key],enabled:e.target.checked}})
```

</details>

<a id="navigationsettingseditor-f8330c6bbbd1"></a>
## `显示名称 ${language}` · input · L30

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NavigationSettingsEditor；[源码 L30](../../../../../src/configStudio/NavigationSettingsEditor.tsx#L30) |
| 类型／读值／回退 | `text`；`value[key].name[language]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['zh','en'] as const)；(['rail','teleport','road'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,[key]:{...value[key],name:{...value[key].name,[language]:e.target.value}}})
```

</details>
