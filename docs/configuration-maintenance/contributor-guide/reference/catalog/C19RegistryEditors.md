# C19RegistryEditors：逐控件参考

[所属区域](../controls/03-feature-global.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/C19RegistryEditors.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

<a id="c19registryeditors-7bbd2d9b44dc"></a>
## {title} · {rows.length} 项 · summary · L27

展开／收起“{title} · {rows.length} 项”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L27](../../../../../src/configStudio/C19RegistryEditors.tsx#L27) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="c19registryeditors-1f658d8a272a"></a>
## {template ? '已保存模板' : '密度组'} · select · L100

本项用于“{template ? '已保存模板' : '密度组'}”。注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L100](../../../../../src/configStudio/C19RegistryEditors.tsx#L100) |
| 类型／读值／回退 | `select`；`current?.id ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择 {noun}"}, {"value": "item.id", "label": "{caption(item)}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => { onSelection(event.target.value); setDeleteError(''); }
```

</details>

<a id="c19registryeditors-02206ad2317f"></a>
## 添加 {noun} · button · L103

添加 {noun}；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L103](../../../../../src/configStudio/C19RegistryEditors.tsx#L103) |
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
start
```

</details>

<a id="c19registryeditors-e92eb5280b32"></a>
## 检查当前引用状态 · button · L106

本项用于“检查当前引用状态”。注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L106](../../../../../src/configStudio/C19RegistryEditors.tsx#L106) |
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
() => { setReport({ config, engine, usage: registryUsage(config, engine, section) }); if (reportPanel.current) reportPanel.current.open = true; setDeleteError(''); }
```

</details>

<a id="c19registryeditors-cf6e191bc0d2"></a>
## 删除所选 {noun} · button · L111

删除所选 {noun}；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L111](../../../../../src/configStudio/C19RegistryEditors.tsx#L111) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "Boolean(deleteReason)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
remove
```

</details>

<a id="c19registryeditors-783cf09bd714"></a>
## 当前引用状态 · {checkedItems.length} 个 {noun} {stale ? ' · 已过期' : ''} · summary · L116

展开／收起“当前引用状态 · {checkedItems.length} 个 {noun} {stale ? ' · 已过期' : ''}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L116](../../../../../src/configStudio/C19RegistryEditors.tsx#L116) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `usage` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="c19registryeditors-8aeee557a535"></a>
## {caption(item)} · {saved?.length ? `已引用 ${saved.length} 项` : '未引用'} {registryItemProtected(section, item.id) ? ' · 内置保护' : ''} · summary · L121

展开／收起“{caption(item)} · {saved?.length ? `已引用 ${saved.length} 项` : '未引用'} {registryItemProtected(sect”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L121](../../../../../src/configStudio/C19RegistryEditors.tsx#L121) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `usage` |
| 重复行／动态项来源 | `checkedItems` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="c19registryeditors-a127efcb8aa1"></a>
## 几何 · select · L133

选择点、线、面或暂不指定。未完成的空几何节点可暂存普通草稿后继续添加子分类；最终分类仍须解析为明确几何，子级不能违反祖先固定的几何类型。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L133](../../../../../src/configStudio/C19RegistryEditors.tsx#L133) |
| 类型／读值／回退 | `select`；`draft.geometry` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "请选择几何"}, {"value": "geometry", "label": "{geometryLabels[geometry]}"}]` |
| 分支／依赖 | `template；draft` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onCreation({ ...draft, geometry: event.target.value as GeometryKind | '', source: '' })
```

</details>

<a id="c19registryeditors-ae12d13f2e59"></a>
## 初始化 · select · L136

选择新分类从哪里预填设置。模板是创建时的副本，父级硬继承仍优先；缺失字段等不可实现的组合会阻断创建。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L136](../../../../../src/configStudio/C19RegistryEditors.tsx#L136) |
| 类型／读值／回退 | `select`；`draft.source` |
| 范围／单位／锁定 | `{"disabled": "template && !draft.geometry"}` |
| 选项／格式 | `[{"value": "", "label": "空白 {noun}"}, {"value": "item.id", "label": "复制 {caption(item)}"}]` |
| 分支／依赖 | `draft` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onCreation({ ...draft, source: event.target.value })
```

</details>

<a id="c19registryeditors-185496fd29a5"></a>
## {key === 'name' ? '名称' : '说明'} {language} · input · L140

本项用于“{key === 'name' ? '名称' : '说明'} {language}”。注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L140](../../../../../src/configStudio/C19RegistryEditors.tsx#L140) |
| 类型／读值／回退 | `text`；`draft[key][language]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `draft` |
| 重复行／动态项来源 | `(['zh', 'en'] as const)；(['name', 'description'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onCreation({ ...draft, [key]: { ...draft[key], [language]: event.target.value } })
```

</details>

<a id="c19registryeditors-3695927aca82"></a>
## 核验并创建 · button · L144

注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L144](../../../../../src/configStudio/C19RegistryEditors.tsx#L144) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `draft` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
create
```

</details>

<a id="c19registryeditors-de5502bdcb62"></a>
## 取消创建 · button · L145

本项用于“取消创建”。注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L145](../../../../../src/configStudio/C19RegistryEditors.tsx#L145) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `draft` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onCreation(null)
```

</details>

<a id="c19registryeditors-26261814127d"></a>
## 名称 {lang} · input · L164

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L164](../../../../../src/configStudio/C19RegistryEditors.tsx#L164) |
| 类型／读值／回退 | `text`；`template.name[lang]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `template` |
| 重复行／动态项来源 | `(['zh','en'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>persist({...template,name:{...template.name,[lang]:e.target.value}})
```

</details>

<a id="c19registryeditors-824ae639ce4a"></a>
## 说明 {lang} · input · L165

本项用于“说明 {lang}”。注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L165](../../../../../src/configStudio/C19RegistryEditors.tsx#L165) |
| 类型／读值／回退 | `text`；`template.description[lang]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `template` |
| 重复行／动态项来源 | `(['zh','en'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>persist({...template,description:{...template.description,[lang]:e.target.value}})
```

</details>

<a id="c19registryeditors-550fd91843dc"></a>
## 保存影响范围 · {references.length} 条规则 · summary · L167

展开／收起“保存影响范围 · {references.length} 条规则”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L167](../../../../../src/configStudio/C19RegistryEditors.tsx#L167) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `template` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="c19registryeditors-3be23222b62d"></a>
## {LOGIC_MODULE_NAMES[part]} · summary · L170

展开／收起“{LOGIC_MODULE_NAMES[part]}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L170](../../../../../src/configStudio/C19RegistryEditors.tsx#L170) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `template` |
| 重复行／动态项来源 | `LOGIC_MODULES.filter(part=&gt;moduleApplies(part,template.geometry))` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="c19registryeditors-33b099aa41e7"></a>
## 覆写统一交互基准 · input · L171

开启后在模板内编辑一套完整交互视觉。关闭后重新沿用要素全局设置中的统一基准。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L171](../../../../../src/configStudio/C19RegistryEditors.tsx#L171) |
| 类型／读值／回退 | `checkbox`；`Boolean(template.modules.interaction.interaction)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='interaction'；template` |
| 重复行／动态项来源 | `LOGIC_MODULES.filter(part=&gt;moduleApplies(part,template.geometry))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>persist({...template,modules:{...template.modules,interaction:e.target.checked?{interaction:interactionSnapshot({...config,engine},template.geometry)}:{}}})
```

</details>

<a id="c19registryeditors-2da38552d11f"></a>
## {label} · input · L183

注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L183](../../../../../src/configStudio/C19RegistryEditors.tsx#L183) |
| 类型／读值／回退 | `number`；`value[key]??''` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `([ ['gridSizePx','网格尺寸 px'],['maxLabelsPerGrid','每格 Label 上限'],['maxSymbolsPerGrid','每格符号上限'], ] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>change({...value,[key]:e.target.value===''&&key!=='gridSizePx'?undefined:Number(e.target.value)})
```

</details>

<a id="c19registryeditors-49d6c2049206"></a>
## 名称 {lang} · input · L194

编辑对应语言的显示名称，保留稳定代码／ID。英文为空不会据此自动生成翻译。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L194](../../../../../src/configStudio/C19RegistryEditors.tsx#L194) |
| 类型／读值／回退 | `text`；`group.name[lang]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group` |
| 重复行／动态项来源 | `(['zh','en'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>persist({...group,name:{...group.name,[lang]:e.target.value}})
```

</details>

<a id="c19registryeditors-03a1b2e839ec"></a>
## 说明 {lang} · input · L195

本项用于“说明 {lang}”。注册的逻辑模板／密度组以稳定 ID 被其他规则引用。读取进入独立草稿，核验保存后影响全部绑定者；同名不代表同 ID。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L195](../../../../../src/configStudio/C19RegistryEditors.tsx#L195) |
| 类型／读值／回退 | `text`；`group.description[lang]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group` |
| 重复行／动态项来源 | `(['zh','en'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>persist({...group,description:{...group.description,[lang]:e.target.value}})
```

</details>

<a id="c19registryeditors-0da2e9f4f418"></a>
## 下界 · input · L201

当前范围包含的最小值。Zoom 使用逻辑 0–8；指标边界使用所选指标本身的单位。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L201](../../../../../src/configStudio/C19RegistryEditors.tsx#L201) |
| 类型／读值／回退 | `number`；`segment.minZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group` |
| 重复行／动态项来源 | `group.zoomGrids` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>set({...segment,minZoom:Number(e.target.value)})
```

</details>

<a id="c19registryeditors-1d823b5ff275"></a>
## 上界 · input · L202

当前范围包含的最大值，必须不小于下界。规则的边界值也属于适用范围。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L202](../../../../../src/configStudio/C19RegistryEditors.tsx#L202) |
| 类型／读值／回退 | `number`；`segment.maxZoom` |
| 范围／单位／锁定 | `{"min": "0", "max": "8"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group` |
| 重复行／动态项来源 | `group.zoomGrids` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>set({...segment,maxZoom:Number(e.target.value)})
```

</details>

<a id="c19registryeditors-6c897a114ce2"></a>
## 删除分段 · button · L204

删除分段；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L204](../../../../../src/configStudio/C19RegistryEditors.tsx#L204) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group` |
| 重复行／动态项来源 | `group.zoomGrids` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>persist({...group,zoomGrids:group.zoomGrids.filter((_,i)=>i!==index)})
```

</details>

<a id="c19registryeditors-0afa7181a8f0"></a>
## 添加 Zoom 分段 · button · L207

添加 Zoom 分段；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RegistryEditors；[源码 L207](../../../../../src/configStudio/C19RegistryEditors.tsx#L207) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `group` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>persist({...group,zoomGrids:[...group.zoomGrids,{minZoom:0,maxZoom:8,grid:structuredClone(group.defaultGrid)}]})
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### fields
```tsx
[...new Set((references.length?references.map(ref=>ref.node.path):[path]).flatMap(scope=>resolveSelectableFields(config,scope).map(field=>field.key)))]
```
