# NodeFieldSettingsEditor：逐控件参考

[所属区域](../controls/06-cards-search-structures.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

搜索来源及主／成员结构规则依赖有效字段。Name／ID 等系统搜索资格与额外字段分开；主关系不能用同名、同色猜测。

<a id="nodefieldsettingseditor-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L16

将 HelpControl 字段加入此分类的粗搜索匹配来源。Name 和 ID 始终必选；选择其他字段只增加可搜索内容，不改变搜索结果的返回字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L16](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L16) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="nodefieldsettingseditor-9b7271b7ffae"></a>
## {optional?'不设置':'请选择字段'} · select · L16

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L16](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L16) |
| 类型／读值／回退 | `select`；`value??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "{optional?'不设置':'请选择字段'}"}, {"value": "key", "label": "{fields.find(field=&gt;field.key===key)?.labels.zh??key} （ {key} ）"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>change(event.target.value)
```

</details>

<a id="nodefieldsettingseditor-01bd9f7cd448"></a>
## 可被主页／导航搜索 · input · L19

控制这个分类是否允许出现在主页与导航搜索中。关闭只移除搜索入口，不隐藏地图或删除记录。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L19](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L19) |
| 类型／读值／回退 | `checkbox`；`search.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({enabled:event.target.checked})
```

</details>

<a id="nodefieldsettingseditor-78ba886e8a38"></a>
## 固定搜索控制向下继承 · input · L20

选择这一模块是否从指定来源复制或向子级继承。字段与信息卡名称、来源和对照的固定继承优先，显示规则使用软继承；未同步的本地部分由新草稿自行配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L20](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L20) |
| 类型／读值／回退 | `checkbox`；`search.inheritance==='sealed'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&lt;18；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({inheritance:event.target.checked?'sealed':'overridable'})
```

</details>

<a id="nodefieldsettingseditor-df01a874869a"></a>
## {key} · input · L21

搜索来源及主／成员结构规则依赖有效字段。Name／ID 等系统搜索资格与额外字段分开；主关系不能用同名、同色猜测。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L21](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L21) |
| 类型／读值／回退 | `checkbox`；`search.queryFields.includes(key)\|\|key==='Name'\|\|key==='ID'` |
| 范围／单位／锁定 | `{"disabled": "key==='Name'\|\|key==='ID'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='structure'` |
| 重复行／动态项来源 | `keys` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({queryFields:event.target.checked?[...new Set([...search.queryFields,key])]:search.queryFields.filter(field=>field!==key)})
```

</details>

<a id="nodefieldsettingseditor-8b974ae86b3a"></a>
## 排序优先级（越小越先） · input · L21

设置显示排序或标签碰撞的指标贡献、固定值和上下限。显示权重与 Label 独立碰撞指标分开计算，较高碰撞分数优先保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L21](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L21) |
| 类型／读值／回退 | `number`；`search.priority??100` |
| 范围／单位／锁定 | `{"min": "0"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({priority:Number(event.target.value)})
```

</details>

<a id="nodefieldsettingseditor-4206a6e48d0d"></a>
## 显示模式 · select · L22

选择当前模块的显示策略。使用隐藏时不产生对应显示，继承或默认模式读取其上级有效设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L22](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L22) |
| 类型／读值／回退 | `select`；`search.subtitle.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "classification", "label": "显示分类"}, {"value": "classificationField", "label": "显示分类+（本要素字段）"}, {"value": "field", "label": "显示本要素字段"}]` |
| 分支／依赖 | `section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({subtitle:{...search.subtitle,mode:event.target.value as CategorySearch['subtitle']['mode']}})
```

</details>

<a id="nodefieldsettingseditor-bb8c8a4543fc"></a>
## 分类名称 zh（留空用最深分类名） · input · L23

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L23](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L23) |
| 类型／读值／回退 | `text`；`search.subtitle.classificationLabel?.zh??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.subtitle.mode!=='field'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({subtitle:{...search.subtitle,classificationLabel:{zh:event.target.value,en:search.subtitle.classificationLabel?.en??''}}})
```

</details>

<a id="nodefieldsettingseditor-982b268ed152"></a>
## 分类名称 en · input · L23

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L23](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L23) |
| 类型／读值／回退 | `text`；`search.subtitle.classificationLabel?.en??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.subtitle.mode!=='field'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({subtitle:{...search.subtitle,classificationLabel:{zh:search.subtitle.classificationLabel?.zh??'',en:event.target.value}}})
```

</details>

<a id="nodefieldsettingseditor-0572d261cf73"></a>
## 解释方式 · select · L24

选择搜索副标题显示字段原值、值对照意义，还是把值作为目标 ID 读取外部字段。不同方式需配置相应的对照或目标字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L24](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L24) |
| 类型／读值／回退 | `select`；`search.subtitle.valueMode??'value'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "value", "label": "显示值"}, {"value": "meaning", "label": "显示值对照意义"}, {"value": "reference", "label": "显示值连接外部字段"}]` |
| 分支／依赖 | `search.subtitle.mode!=='classification'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({subtitle:{...search.subtitle,valueMode:event.target.value as CategorySearch['subtitle']['valueMode']}})
```

</details>

<a id="nodefieldsettingseditor-97ebdff9c37e"></a>
## 目标显示字段（不限分类） · input · L24

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L24](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L24) |
| 类型／读值／回退 | `text`；`search.subtitle.referenceDisplayField??'Name'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.subtitle.valueMode==='reference'；search.subtitle.mode!=='classification'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({subtitle:{...search.subtitle,referenceDisplayField:event.target.value}})
```

</details>

<a id="nodefieldsettingseditor-1e5bbf7b7655"></a>
## 缺省／旧分类名称 · summary · L26

展开／收起“缺省／旧分类名称”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L26](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L26) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.subtitle.mode!=='field'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="nodefieldsettingseditor-13637bf2f14e"></a>
## 名称 {language} · input · L26

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L26](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L26) |
| 类型／读值／回退 | `text`；`search.subtitle.fallbackClassificationLabel?.[language]??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.subtitle.mode!=='field'；section!=='structure'` |
| 重复行／动态项来源 | `(['zh','en'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({subtitle:{...search.subtitle,fallbackClassificationLabel:{zh:'',en:'',...search.subtitle.fallbackClassificationLabel,[language]:event.target.value}}})
```

</details>

<a id="nodefieldsettingseditor-8d951f385bf1"></a>
## 清除 · button · L27

本项用于“清除”。搜索来源及主／成员结构规则依赖有效字段。Name／ID 等系统搜索资格与额外字段分开；主关系不能用同名、同色猜测。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L27](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L27) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.subtitle.mode!=='classification'&&search.subtitle.valueMode==='meaning'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>setSearch({subtitle:{...search.subtitle,valueOptions:undefined,prefillAudit:undefined,valueMode:'value'}})
```

</details>

<a id="nodefieldsettingseditor-63cdec192409"></a>
## 显示模式 · select · L28

选择当前模块的显示策略。使用隐藏时不产生对应显示，继承或默认模式读取其上级有效设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L28](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L28) |
| 类型／读值／回退 | `select`；`search.extension.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "none", "label": "无"}, {"value": "nameColorCapsule", "label": "名称+颜色胶囊"}, {"value": "lineChips", "label": "关联线路胶囊"}]` |
| 分支／依赖 | `section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({extension:{...search.extension,mode:event.target.value as CategorySearch['extension']['mode']}})
```

</details>

<a id="nodefieldsettingseditor-118b0f27d930"></a>
## 显示胶囊名称 · input · L29

控制标题所述能力是否在当前模块生效。关闭保留配置和源数据；继承项仍遵守父级固定设置，最终行为以有效规则为准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L29](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L29) |
| 类型／读值／回退 | `checkbox`；`search.extension.displayName!==false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.extension.mode==='nameColorCapsule'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({extension:{...search.extension,displayName:event.target.checked}})
```

</details>

<a id="nodefieldsettingseditor-4dcfaf747da6"></a>
## 回退颜色 · input · L29

来源颜色为空、无效或关联失败时采用的颜色。它只补足显示，不向数据写入颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L29](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L29) |
| 类型／读值／回退 | `color`；`search.extension.fallbackColor??'#64748b'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `search.extension.mode==='nameColorCapsule'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({extension:{...search.extension,fallbackColor:event.target.value}})
```

</details>

<a id="nodefieldsettingseditor-0f86e671f356"></a>
## 关联线路来源 · select · L30

按当前站台、站场或站房的关联层级收集线路，显示名称和颜色胶囊；重复线路分段会合并。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L30](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L30) |
| 类型／读值／回退 | `select`；`search.extension.lineChipSource??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "请选择"}, {"value": "platform", "label": "当前站台(向下一层关联)"}, {"value": "station", "label": "当前站场(向下二层关联)"}, {"value": "stationBuilding", "label": "当前车站建筑(向下三层关联)"}]` |
| 分支／依赖 | `search.extension.mode==='lineChips'；section!=='structure'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setSearch({extension:{...search.extension,lineChipSource:event.target.value as 'platform'|'station'|'stationBuilding'}})
```

</details>

<a id="nodefieldsettingseditor-fcc344c538a2"></a>
## 启用包含关系 · input · L33

为分类声明主结构或附属结构身份。附属结构按主结构 ID 绑定，允许挂靠任意合法主结构分类。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L33](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L33) |
| 类型／读值／回退 | `checkbox`；`role.enabled` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `section!=='search'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setRole({enabled:event.target.checked})
```

</details>

<a id="nodefieldsettingseditor-7b90200726ce"></a>
## 自身身份 · select · L33

选择当前分类作为主结构还是附属结构。附属结构必须通过字段指向主结构 ID 并提供层级选择值，允许关联任意合法主结构分类。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L33](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L33) |
| 类型／读值／回退 | `select`；`role.role` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "main", "label": "主结构"}, {"value": "member", "label": "附属结构"}]` |
| 分支／依赖 | `role.enabled；section!=='search'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>update('structure',event.target.value==='main'?{enabled:true,role:'main',...(config.contractRevision>=18?{floorViewMinZoom:6}:{})}:{enabled:true,role:'member',...(config.contractRevision>=18?{allowIndependentDisplay:false}:{})})
```

</details>

<a id="nodefieldsettingseditor-b2feffc7826e"></a>
## 附属显示策略 · select · L33

选择附属结构如何随主结构视角显示及切换。关联使用主结构 ID 和附属层级字段，设置随字段设计继承。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L33](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L33) |
| 类型／读值／回退 | `select`；`role.visibility??'activeLevel'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "activeLevel", "label": "只显示当前层级"}, {"value": "allMembers", "label": "保留全部附属单元"}]` |
| 分支／依赖 | `!(role.role==='main')；role.enabled；section!=='search'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setRole({visibility:event.target.value as StructureRole['visibility']})
```

</details>

<a id="nodefieldsettingseditor-73a6bca9d693"></a>
## 最小开启楼层视角阈值 · input · L33

本项用于“最小开启楼层视角阈值”。搜索来源及主／成员结构规则依赖有效字段。Name／ID 等系统搜索资格与额外字段分开；主关系不能用同名、同色猜测。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L33](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L33) |
| 类型／读值／回退 | `number`；`role.floorViewMinZoom??6` |
| 范围／单位／锁定 | `{"min": "0", "max": "8", "step": "any"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `role.role==='main'；config.contractRevision&gt;=18&&role.enabled；section!=='search'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setRole({floorViewMinZoom:event.target.value.trim()?Number(event.target.value):NaN})
```

</details>

<a id="nodefieldsettingseditor-af50b4b2f4ba"></a>
## 是否允许独立显示 · input · L33

选择是或否，取消选择表示未填写。false 是有效值；默认值和必填设置决定是否允许保持空值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NodeFieldSettingsEditor；[源码 L33](../../../../../src/configStudio/NodeFieldSettingsEditor.tsx#L33) |
| 类型／读值／回退 | `checkbox`；`role.allowIndependentDisplay===true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(role.role==='main')；config.contractRevision&gt;=18&&role.enabled；section!=='search'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setRole({allowIndependentDisplay:event.target.checked})
```

</details>
