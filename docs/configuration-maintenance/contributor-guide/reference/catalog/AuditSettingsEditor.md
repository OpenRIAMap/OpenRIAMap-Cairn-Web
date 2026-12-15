# AuditSettingsEditor：逐控件参考

[所属区域](../controls/02-general-rules.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/AuditSettingsEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

审核界面的公开接口与计算默认参数，不是后台执行凭据。数值默认参与既有审计计算，改动需运营授权；凭据引用只读。

<a id="auditsettingseditor-e655ef20662f"></a>
## 默认'+AUDIT_PRICE_LABELS[key] · input · L8

本项用于“默认'+AUDIT_PRICE_LABELS[key]”。审核界面的公开接口与计算默认参数，不是后台执行凭据。数值默认参与既有审计计算，改动需运营授权；凭据引用只读。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | AuditDefaults；[源码 L8](../../../../../src/configStudio/AuditSettingsEditor.tsx#L8) |
| 类型／读值／回退 | `text`；`value.auditCalculationDefaults?.[key]??'0'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `(Object.keys(AUDIT_DEFAULT_PRICES) as Array&lt;keyof typeof AUDIT_DEFAULT_PRICES&gt;)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,auditCalculationDefaults:{...AUDIT_DEFAULT_PRICES,...value.auditCalculationDefaults,[key]:e.target.value}})
```

**onBlur**
```tsx
e=>{if(!e.target.value)onChange({...value,auditCalculationDefaults:{...AUDIT_DEFAULT_PRICES,...value.auditCalculationDefaults,[key]:'0'}});}
```

</details>

<a id="auditsettingseditor-a7ec3d3ed4c9"></a>
## simple as unknown as FormValue · ParameterEditor · L13

本项用于“simple as unknown as FormValue”。审核界面的公开接口与计算默认参数，不是后台执行凭据。数值默认参与既有审计计算，改动需运营授权；凭据引用只读。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | AuditSettingsEditor；[源码 L13](../../../../../src/configStudio/AuditSettingsEditor.tsx#L13) |
| 类型／读值／回退 | `ParameterEditor`；`simple as unknown as FormValue` |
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
next=>onChange({...value,...next as object})
```

</details>

<a id="auditsettingseditor-5bc17b1485ec"></a>
## AUDIT_ENDPOINT_LABELS[key] · input · L13

本项用于“AUDIT_ENDPOINT_LABELS[key]”。审核界面的公开接口与计算默认参数，不是后台执行凭据。数值默认参与既有审计计算，改动需运营授权；凭据引用只读。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | AuditEndpoints；[源码 L13](../../../../../src/configStudio/AuditSettingsEditor.tsx#L13) |
| 类型／读值／回退 | `text`；`value[key]??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `AUDIT_ENDPOINT_KEYS` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,[key]:e.target.value})
```

</details>

<a id="auditsettingseditor-390ebfa4fff0"></a>
## serverReferences · ParameterEditor · L13

本项用于“serverReferences”。审核界面的公开接口与计算默认参数，不是后台执行凭据。数值默认参与既有审计计算，改动需运营授权；凭据引用只读。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | AuditSettingsEditor；[源码 L13](../../../../../src/configStudio/AuditSettingsEditor.tsx#L13) |
| 类型／读值／回退 | `ParameterEditor`；`serverReferences` |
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
next=>onChange({...value,serverReferences:next as ApplicationReview['serverReferences']})
```

</details>
