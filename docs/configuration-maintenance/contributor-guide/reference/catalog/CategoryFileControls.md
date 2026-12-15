# CategoryFileControls：逐控件参考

[所属区域](../controls/04-classification-and-fields.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/CategoryFileControls.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

导入标准分类文件，或导出当前节点／完整 Class 树。编辑状态、节点选择和契约控制按钮资格；Class 树导入替换整树，工作流独立。

<a id="categoryfilecontrols-357c01cb0610"></a>
## 导入分类 · button · L11

导入标准分类文件，或导出当前节点／完整 Class 树。编辑状态、节点选择和契约控制按钮资格；Class 树导入替换整树，工作流独立。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryFileControls；[源码 L11](../../../../../src/configStudio/CategoryFileControls.tsx#L11) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "editing"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>file.current?.click()
```

</details>

<a id="categoryfilecontrols-6afff001bf19"></a>
## input · input · L11

选择标准原生输入文件；接受扩展名见下表。文件按该入口解析为草稿／候选，选择文件不直接发布。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryFileControls；[源码 L11](../../../../../src/configStudio/CategoryFileControls.tsx#L11) |
| 类型／读值／回退 | `file`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"accept": ".json,.zip", "hidden": "true"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const selected=event.target.files?.[0];if(selected)onImport(selected);event.target.value='';}
```

</details>

<a id="categoryfilecontrols-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L11

本项用于“HelpControl”。导入标准分类文件，或导出当前节点／完整 Class 树。编辑状态、节点选择和契约控制按钮资格；Class 树导入替换整树，工作流独立。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryFileControls；[源码 L11](../../../../../src/configStudio/CategoryFileControls.tsx#L11) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="categoryfilecontrols-afbf67cdde85"></a>
## 分类导出范围 · select · L11

选择当前操作限定的实际分类路径。每级只取当前父级下的子分类；停在父级表示该分支范围，新增分类则必须保存具体身份。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryFileControls；[源码 L11](../../../../../src/configStudio/CategoryFileControls.tsx#L11) |
| 类型／读值／回退 | `select`；`kind` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "node", "label": "当前具体分类"}, {"value": "classTree", "label": "当前 Class 从属分类树"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>setKind(event.target.value as typeof kind)
```

</details>

<a id="categoryfilecontrols-416f9e127f41"></a>
## 导出分类 · button · L11

导入标准分类文件，或导出当前节点／完整 Class 树。编辑状态、节点选择和契约控制按钮资格；Class 树导入替换整树，工作流独立。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryFileControls；[源码 L11](../../../../../src/configStudio/CategoryFileControls.tsx#L11) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "editing\|\|!selectedId\|\|!supportsContract('category',config.contractRevision)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>void createCategoryArtifact(config,selectedId,kind).then(async artifact=>{const url=URL.createObjectURL(await categoryArtifactBlob(artifact)),link=document.createElement('a');link.href=url;link.download=`${artifact.payload.classCode}-${kind}-${editVersionName(config,getWorkspaceState().editAudit?.checkpoints.slice(-1)[0]?.savedAt)}.cairn-category.zip`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('分类文件已导出。');}).catch(error=>setMessage(String(error)))
```

</details>
