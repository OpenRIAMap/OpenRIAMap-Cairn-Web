# CategoryCreationPanel：逐控件参考

[所属区域](../controls/04-classification-and-fields.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/CategoryCreationPanel.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

新建当前父级的下一层分类，Class 无父级。初始化为父级继承、独立模板副本或空白；字段同步是显示／卡片／搜索同步的依赖。创建后进入草稿，不自动建立采集与编辑方案。

<a id="categorycreationpanel-e29bfd52879d"></a>
## 新增分类 · button · L16

本项用于“新增分类”。新建当前父级的下一层分类，Class 无父级。初始化为父级继承、独立模板副本或空白；字段同步是显示／卡片／搜索同步的依赖。创建后进入草稿，不自动建立采集与编辑方案。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L16](../../../../../src/configStudio/CategoryCreationPanel.tsx#L16) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "depth&gt;=4\|\|Boolean(lockedClass&&!parent)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!open` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{setOpen(true);setMode(parent?'parent':'blank');setMessages([]);setError('');}
```

</details>

<a id="categorycreationpanel-a4aff50b2622"></a>
## 分类创建报告 · summary · L16

展开／收起“分类创建报告”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L16](../../../../../src/configStudio/CategoryCreationPanel.tsx#L16) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `messages.length；!open` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="categorycreationpanel-1626ddb3932a"></a>
## 新分类代码 · input · L17

当前层级的新稳定分类值；父路径决定层级，不能与已有同父分类重复，也不能使用危险对象键。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `text`；`code` |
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
event=>setCode(event.target.value)
```

</details>

<a id="categorycreationpanel-a7e36b737136"></a>
## 新分类名称 zh · input · L17

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `text`；`zh` |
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
event=>setZh(event.target.value)
```

</details>

<a id="categorycreationpanel-3c56d26066e2"></a>
## 新分类名称 en · input · L17

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `text`；`en` |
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
event=>setEn(event.target.value)
```

</details>

<a id="categorycreationpanel-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L17

本项用于“HelpControl”。新建当前父级的下一层分类，Class 无父级。初始化为父级继承、独立模板副本或空白；字段同步是显示／卡片／搜索同步的依赖。创建后进入草稿，不自动建立采集与编辑方案。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="categorycreationpanel-d626d00d4b5c"></a>
## 初始化状态 · select · L17

选择继承父级、使用其他分类模板或最小空白。点击创建草稿时才复制所选设置并核验依赖，父级固定向下继承的内容始终保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `select`；`mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "parent", "label": "继承父级"}, {"value": "template", "label": "使用其他分类模板"}, {"value": "blank", "label": "纯空白 / 仅最小继承"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setMode(event.target.value as typeof mode)
```

</details>

<a id="categorycreationpanel-9c007b0fc6ed"></a>
## 分类模板来源 · CategoryPathPicker · L17

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `CategoryPathPicker`；`sourcePath` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `mode==='template'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
setSourcePath
```

</details>

<a id="categorycreationpanel-ae2408b47189"></a>
## {['同步字段设计','同步几何设置','同步显示渲染设置','同步信息卡设置','同步搜索设置'][index]} · input · L17

选择这一模块是否从指定来源复制或向子级继承。字段与信息卡名称、来源和对照的固定继承优先，显示规则使用软继承；未同步的本地部分由新草稿自行配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `checkbox`；`sync[key]??false` |
| 范围／单位／锁定 | `{"disabled": "config.contractRevision&gt;=18&&['display','card','search'].includes(key)&&!sync.fields"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `mode!=='blank'` |
| 重复行／动态项来源 | `(config.contractRevision&gt;=18?['fields','geometry','display','card','search'] as const:['fields','geometry','display','card'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSync({...sync,[key]:event.target.checked,...(config.contractRevision>=18&&key==='fields'&&!event.target.checked?{display:false,card:false,search:false}:{})})
```

</details>

<a id="categorycreationpanel-5af5e272d93a"></a>
## 新分类几何 · select · L17

空白初始化时选点／线／面或暂不指定；同步模板几何时沿来源锁定，不以切换显示样式改变真实几何类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `select`；`geometryLocked?sourceType??'':geometry` |
| 范围／单位／锁定 | `{"disabled": "geometryLocked"}` |
| 选项／格式 | `[{"value": "", "label": "暂不指定"}, {"value": "key", "label": "{label}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setGeometry(event.target.value as GeometryKind|'')
```

</details>

<a id="categorycreationpanel-62cae4fa987a"></a>
## 新分类多部件 · input · L17

声明该几何是否支持多个部件；不等于开关内洞，最终仍从既有绘图工具编辑结构。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `checkbox`；`geometryLocked?capability?.allowMultipleParts??false:Boolean(geometry)&&multiple` |
| 范围／单位／锁定 | `{"disabled": "geometryLocked\|\|!geometry"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setMultiple(event.target.checked)
```

</details>

<a id="categorycreationpanel-901026aa2367"></a>
## 新分类部件显示模式 · select · L17

本项用于“新分类部件显示模式”。新建当前父级的下一层分类，Class 无父级。初始化为父级继承、独立模板副本或空白；字段同步是显示／卡片／搜索同步的依赖。创建后进入草稿，不自动建立采集与编辑方案。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `select`；`geometryLocked?capability?.anchor??'featureBbox':multiple?anchor:'featureBbox'` |
| 范围／单位／锁定 | `{"disabled": "geometryLocked\|\|!multiple"}` |
| 选项／格式 | `[{"value": "featureBbox", "label": "完整中心"}, {"value": "perPart", "label": "各部件中心"}]` |
| 分支／依赖 | `config.contractRevision&lt;15` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setAnchor(event.target.value as LabelAnchor)
```

</details>

<a id="categorycreationpanel-7381f401198e"></a>
## 创建分类草稿 · button · L17

本项用于“创建分类草稿”。新建当前父级的下一层分类，Class 无父级。初始化为父级继承、独立模板副本或空白；字段同步是显示／卡片／搜索同步的依赖。创建后进入草稿，不自动建立采集与编辑方案。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "busy\|\|!code.trim()"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{setBusy(true);setError('');setTimeout(()=>{try{const result=initializeCategory(config,{parentId:parent?.nodeId,code,labels:{zh,en},mode,sourceId:source?.nodeId,sync,geometry,multiple,anchor},{allowUnfinishedGeometry:true});setMessages(result.report.actions);onCreate(result.config,result.node);setOpen(false);setCode('');setZh('');setEn('');}catch(reason){setError(String(reason));}finally{setBusy(false);}},0);}
```

</details>

<a id="categorycreationpanel-8b73703727f7"></a>
## 取消新增分类 · button · L17

本项用于“取消新增分类”。新建当前父级的下一层分类，Class 无父级。初始化为父级继承、独立模板副本或空白；字段同步是显示／卡片／搜索同步的依赖。创建后进入草稿，不自动建立采集与编辑方案。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryCreationPanel；[源码 L17](../../../../../src/configStudio/CategoryCreationPanel.tsx#L17) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "busy"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setOpen(false)
```

</details>
