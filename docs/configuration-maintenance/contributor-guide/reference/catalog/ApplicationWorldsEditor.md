# ApplicationWorldsEditor：逐控件参考

[所属区域](../controls/02-general-rules.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/ApplicationWorldsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

世界 ID 绑定来源、资源、快捷工作流和投影；简称用于世界前缀，显示名与远端世界键分开。世界中心使用世界坐标，投影矩阵与瓦片设置由已注册投影策略约束。

<a id="applicationworldseditor-d112445bba6e"></a>
## 删除世界 · button · L10

删除世界；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L10](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L10) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{const next=worlds.filter((_,i)=>i!==index);onChange(next);if(groups&&groups.bindings[world.id]){const bindings={...groups.bindings};delete bindings[world.id];onSourcesChange({...groups,bindings},next);}}
```

</details>

<a id="applicationworldseditor-7653eeff011c"></a>
## 世界 ID · input · L12

世界稳定键，用于配置来源、资源及工作流可用性关联；不是可以任意改写的显示名。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L12](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L12) |
| 类型／读值／回退 | `text`；`world.id` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const id=event.target.value;update(index,{id});if(groups&&groups.bindings[world.id]){const bindings={...groups.bindings,[id]:groups.bindings[world.id]};delete bindings[world.id];onSourcesChange({...groups,bindings},worlds.map((row,i)=>i===index?{...row,id}:row));}}
```

</details>

<a id="applicationworldseditor-c68a42266d88"></a>
## 简称 · input · L13

用于该世界的前缀／简称；改动可能影响使用世界前缀 token 的新 ID 组装，需明确授权和兼容评估。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L13](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L13) |
| 类型／读值／回退 | `text`；`world.prefix` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{prefix:event.target.value})
```

</details>

<a id="applicationworldseditor-bc57f5e39d23"></a>
## 世界编号 · input · L14

世界对应的数字身份，按本字段的整数／有效值约束填写，不替代世界字符串 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L14](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L14) |
| 类型／读值／回退 | `number`；`world.numericCode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{numericCode:Number(event.target.value)})
```

</details>

<a id="applicationworldseditor-e63586186222"></a>
## `名称 ${locale}` · input · L15

本项用于“`名称 ${locale}`”。世界 ID 绑定来源、资源、快捷工作流和投影；简称用于世界前缀，显示名与远端世界键分开。世界中心使用世界坐标，投影矩阵与瓦片设置由已注册投影策略约束。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L15](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L15) |
| 类型／读值／回退 | `text`；`world.label[locale]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['zh','en'] as const)；worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{label:{...world.label,[locale]:event.target.value}})
```

</details>

<a id="applicationworldseditor-9e7ebccf6761"></a>
## 远端世界键 · input · L16

读取该世界远端数据时使用的键；与本地世界 ID 分开，空值回退以当前读取器为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L16](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L16) |
| 类型／读值／回退 | `text`；`world.remoteWorldId??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{remoteWorldId:event.target.value||undefined})
```

</details>

<a id="applicationworldseditor-fef771167e30"></a>
## 来源配置组 · select · L17

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L17](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L17) |
| 类型／读值／回退 | `select`；`groups.bindings[world.id]??''` |
| 范围／单位／锁定 | `{"disabled": "bindingsLocked"}` |
| 选项／格式 | `[{"value": "", "label": "使用全局默认组"}, {"value": "group.id", "label": "{group.label.zh\|\|group.label.en} （ {group.id} ） {!group.enabled?' · 已停用':''}"}]` |
| 分支／依赖 | `groups` |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const bindings={...groups.bindings};if(event.target.value)bindings[world.id]=event.target.value;else delete bindings[world.id];onSourcesChange({...groups,bindings});}
```

</details>

<a id="applicationworldseditor-3cb7d10294c9"></a>
## 地图链接 · input · L18

本世界的链接地址设置，不是瓦片根地址或数据仓库地址；更改后检查链接行为。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L18](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L18) |
| 类型／读值／回退 | `text`；`world.mapLink` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{mapLink:event.target.value})
```

</details>

<a id="applicationworldseditor-6dc9f49d73df"></a>
## `中心 ${axis.toUpperCase()}` · input · L19

本项用于“`中心 ${axis.toUpperCase()}`”。世界 ID 绑定来源、资源、快捷工作流和投影；简称用于世界前缀，显示名与远端世界键分开。世界中心使用世界坐标，投影矩阵与瓦片设置由已注册投影策略约束。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L19](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L19) |
| 类型／读值／回退 | `number`；`world.center[axis]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(['x','y','z'] as const)；worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{center:{...world.center,[axis]:Number(event.target.value)}})
```

</details>

<a id="applicationworldseditor-5ab2752bf2a4"></a>
## 启用世界 · input · L20

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L20](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L20) |
| 类型／读值／回退 | `checkbox`；`world.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update(index,{enabled:event.target.checked})
```

</details>

<a id="applicationworldseditor-bb7e3d2c9d63"></a>
## 默认世界 · input · L21

决定初次未指定世界时的默认选择；和用户已保存世界状态、当前运行世界不是同一项。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L21](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L21) |
| 类型／读值／回退 | `checkbox`；`world.default` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `worlds` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>onChange(worlds.map((row,i)=>({...row,default:i===index?event.target.checked:false})))
```

</details>

<a id="applicationworldseditor-72a6d6894749"></a>
## 添加世界与地图 · button · L24

添加世界与地图；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ApplicationWorldsEditor；[源码 L24](../../../../../src/configStudio/ApplicationWorldsEditor.tsx#L24) |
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
()=>{const used=new Set(worlds.map(world=>world.numericCode));let code=0;while(used.has(code))code++;onChange([...worlds,{id:'',prefix:'',numericCode:code,label:{zh:'',en:''},enabled:true,default:false,center:{x:0,y:64,z:0},mapLink:''}]);}
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### next
```tsx
[...worlds]
```
