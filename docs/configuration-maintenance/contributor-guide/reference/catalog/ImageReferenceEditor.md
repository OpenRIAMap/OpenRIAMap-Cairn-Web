# ImageReferenceEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/ImageReferenceEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

显式区分 URL 与内部图片库来源，保存来源标记和地址。不同形式的临时输入可保留，但取消选择不提交；不能从 URL 前缀自行推断来源形式。

<a id="imagereferenceeditor-feaed2abc01f"></a>
## 来源形式 · select · L34

URL 使用填写的地址，图片库从 Web 内置文件中选择。c17 明确保存所选形式，重新打开或导入不会根据地址猜测。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ImageReferenceEditor；[源码 L34](../../../../../src/configStudio/ImageReferenceEditor.tsx#L34) |
| 类型／读值／回退 | `select`；`sourceForm ?? ''` |
| 范围／单位／锁定 | `{"disabled": "loading"}` |
| 选项／格式 | `[{"value": "", "label": "请选择来源形式（待核验）"}, {"value": "url", "label": "URL"}, {"value": "library", "label": "图片库"}]` |
| 分支／依赖 | `contractRevision &gt;= 17` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => { if (sourceForm === 'url' || sourceForm === 'library') drafts.current[sourceForm] = value.url; const next = event.target.value as ImageSourceForm; onChange({ ...value, sourceForm: next, url: drafts.current[next] ?? '' }); }
```

</details>

<a id="imagereferenceeditor-2839477a9141"></a>
## button · button · L43

本项用于“button”。显式区分 URL 与内部图片库来源，保存来源标记和地址。不同形式的临时输入可保留，但取消选择不提交；不能从 URL 前缀自行推断来源形式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ImageReferenceEditor；[源码 L43](../../../../../src/configStudio/ImageReferenceEditor.tsx#L43) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "loading"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `sourceForm === 'library'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
choose
```

</details>

<a id="imagereferenceeditor-50d6372fcf52"></a>
## 图片 URL · input · L48

填写 HTTP(S) 或站内图片地址。即使填写图片库地址，URL 形式仍保持 URL；宽高、锚点、Halo 在外部设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ImageReferenceEditor；[源码 L48](../../../../../src/configStudio/ImageReferenceEditor.tsx#L48) |
| 类型／读值／回退 | `text`；`value.url` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `sourceForm === 'url'；!(sourceForm === 'library')` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...value, url: event.target.value })
```

</details>

<a id="imagereferenceeditor-7f98a0c4be4e"></a>
## 重试打开图片库 · button · L49

本项用于“重试打开图片库”。显式区分 URL 与内部图片库来源，保存来源标记和地址。不同形式的临时输入可保留，但取消选择不提交；不能从 URL 前缀自行推断来源形式。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ImageReferenceEditor；[源码 L49](../../../../../src/configStudio/ImageReferenceEditor.tsx#L49) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `loadProblem` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
choose
```

</details>
