# V3WorkflowRunner：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/V3WorkflowRunner.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

<a id="v3workflowrunner-13ef2f276922"></a>
## textarea · textarea · L42

本项用于“textarea”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L42](../../../../../src/configStudio/V3WorkflowRunner.tsx#L42) |
| 类型／读值／回退 | `textarea`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"rows": "field.rows ?? (field.kind === 'json' ? 4 : 3)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `field.kind === 'textarea' \|\| field.kind === 'json'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3workflowrunner-890259e82e96"></a>
## 请选择 · select · L44

本项用于“请选择”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L44](../../../../../src/configStudio/V3WorkflowRunner.tsx#L44) |
| 类型／读值／回退 | `select`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "请选择"}, {"value": "item.value", "label": "{optionLabel(item)}"}]` |
| 分支／依赖 | `field.kind === 'select'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3workflowrunner-42ea1acb705e"></a>
## input · input · L46

本项用于“input”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L46](../../../../../src/configStudio/V3WorkflowRunner.tsx#L46) |
| 类型／读值／回退 | `field.kind === 'number' ? 'number' : 'text'`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3workflowrunner-b4f1c2991e4d"></a>
## 删除此项 · button · L60

删除此项；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L60](../../../../../src/configStudio/V3WorkflowRunner.tsx#L60) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `rows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{rowIds.current.splice(index,1);onChange(serialize(rows.filter((_,i)=>i!==index)));}
```

</details>

<a id="v3workflowrunner-333c1a403c94"></a>
## {group.addLabel?.zh??`添加${control.label.zh}`} · button · L60

本项用于“{group.addLabel?.zh??`添加${control.label.zh}`}”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L60](../../../../../src/configStudio/V3WorkflowRunner.tsx#L60) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{rowIds.current.push(crypto.randomUUID());onChange(serialize([...rows,makeRow()]));}
```

</details>

<a id="v3workflowrunner-83394a70e3a3"></a>
## 所属数据集 · select · L66

本项用于“所属数据集”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L66](../../../../../src/configStudio/V3WorkflowRunner.tsx#L66) |
| 类型／读值／回退 | `select`；`String(value??'')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "无"}, {"value": "String(value)", "label": "历史引用： {String(value)} （请核对）"}, {"value": "o.value", "label": "{optionLabel(o)}"}]` |
| 分支／依赖 | `control.kind==='dataset'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange(e.target.value||undefined)
```

</details>

<a id="v3workflowrunner-ec94f39b0917"></a>
## control.kind === 'json' ? '{ }' : control.placeholder · textarea · L73

本项用于“control.kind === 'json' ? '{ }' : control.placeholder”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L73](../../../../../src/configStudio/V3WorkflowRunner.tsx#L73) |
| 类型／读值／回退 | `textarea`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"rows": "control.rows ?? (control.kind === 'json' ? 4 : 3)"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `control.kind === 'textarea' \|\| control.kind === 'json'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3workflowrunner-890259e82e96-1"></a>
## 请选择 · select · L75

本项用于“请选择”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L75](../../../../../src/configStudio/V3WorkflowRunner.tsx#L75) |
| 类型／读值／回退 | `select`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "请选择"}, {"value": "item.value", "label": "{optionLabel(item)}"}]` |
| 分支／依赖 | `control.kind === 'select'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3workflowrunner-42ea1acb705e-1"></a>
## input · input · L81

本项用于“input”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L81](../../../../../src/configStudio/V3WorkflowRunner.tsx#L81) |
| 类型／读值／回退 | `control.kind === 'number' ? 'number' : control.fieldFormat==='externalLink'?'url':'text'`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="v3workflowrunner-128d0cffb13a"></a>
## 打开已受控工作流 · button · L147

本项用于“打开已受控工作流”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L147](../../../../../src/configStudio/V3WorkflowRunner.tsx#L147) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "!onRequestExternal"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `workflow.mode === 'external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => onRequestExternal?.(workflow)
```

</details>

<a id="v3workflowrunner-a9868c68d033"></a>
## 上一页 · button · L215

本项用于“上一页”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L215](../../../../../src/configStudio/V3WorkflowRunner.tsx#L215) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "page === 0 \|\| saving \|\| step.kind === 'geometry' && step.drawing?.allowBack === false"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => {setInputIssues([]);if(step.kind==='geometry'&&step.drawing?.keepDrawingWhenBack===false){const key=drawingKey(step);delete captures.current[key];setCoordinates(current=>({...current,[key]:[]}));setGeometryInputs(current=>({...current,[key]:'[]'}));setGeometryErrors(current=>({...current,[key]:''}));setSlots(current=>{const next={...current};for(const slot of [step.drawing?.captureSlot,step.drawing?.pointSlot])if(slot)for(const token of [slot,`${slot}_RAW_POINT`,`${slot}_X`,`${slot}_Y`,`${slot}_Z`,`${slot}_HEIGHT`])delete next[token];return next;});}setPage(value=>Math.max(0,value-1));}
```

</details>

<a id="v3workflowrunner-c8ce32316ff1"></a>
## {saving ? '保存中…' : onSubmit ? '确认保存输出' : '生成预览输出'} · button · L216

本项用于“{saving ? '保存中…' : onSubmit ? '确认保存输出' : '生成预览输出'}”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L216](../../../../../src/configStudio/V3WorkflowRunner.tsx#L216) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "saving \|\| Boolean(submitted) \|\| geometryBlocked"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `page === steps.length - 1` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => void submit()
```

</details>

<a id="v3workflowrunner-44bceae2de5b"></a>
## 下一页 · button · L216

本项用于“下一页”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L216](../../../../../src/configStudio/V3WorkflowRunner.tsx#L216) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | `{"disabled": "saving\|\|geometryBlocked"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!(page === steps.length - 1)` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
next
```

</details>

<a id="v3workflowrunner-0c2bd7f1676d"></a>
## 清除失效选择并重新选取 · button · L219

本项用于“清除失效选择并重新选取”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L219](../../../../../src/configStudio/V3WorkflowRunner.tsx#L219) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=15` |
| 重复行／动态项来源 | `Object.entries(classifications).filter(([id,path])=&gt;path&&!workflow.outputs.some(output=&gt;output.id===id&&outputAcceptsClassification(config,output,path)))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>{setClassifications(current=>({...current,[id]:undefined}));setSlots(current=>{const next={...current};for(const control of workflow.steps.flatMap(step=>step.controls??[]).filter(control=>['classificationPicker','tagsExtensions'].includes(control.kind)&&control.outputId===id))delete next[control.slot??control.id];return next;});}
```

</details>

<a id="v3workflowrunner-23a9ea58b03e"></a>
## 填写人 · input · L222

本项用于“填写人”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L222](../../../../../src/configStudio/V3WorkflowRunner.tsx#L222) |
| 类型／读值／回退 | `text`；`String(slots.actor ?? '')` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `step.kind === 'actor'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => {rememberSessionUser(event.target.value);setSlots(current => ({ ...current, actor: event.target.value }));}
```

</details>

<a id="v3workflowrunner-355d230e95fa"></a>
## `${key} JSON（可选）` · textarea · L223

本项用于“`${key} JSON（可选）`”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L223](../../../../../src/configStudio/V3WorkflowRunner.tsx#L223) |
| 类型／读值／回退 | `textarea`；`typeof slots[key] === 'object' ? JSON.stringify(slots[key]) : String(slots[key] ?? '')` |
| 范围／单位／锁定 | `{"rows": "3"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `step.kind === 'tagsExtensions'` |
| 重复行／动态项来源 | `(['tags', 'extensions'] as const).filter(key =&gt; step.tagsExtensions?.[key === 'tags' ? 'tagsEnabled' : 'extensionsEnabled'] !== false)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => setSlots(current => ({ ...current, [key]: event.target.value }))
```

</details>

<a id="v3workflowrunner-5997c9361484"></a>
## {onRequestGeometry ? '恢复绘制' : '使用预览样例几何'} · button · L226

本项用于“{onRequestGeometry ? '恢复绘制' : '使用预览样例几何'}”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L226](../../../../../src/configStudio/V3WorkflowRunner.tsx#L226) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!onCaptureGeometry\|\|drawingPaused\|\|step.drawing?.enabledFromThisPage===false；step.kind === 'geometry'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
() => { const outputId = drawingKey(step); const geometry = step.geometry![0]; if (onRequestGeometry) void Promise.resolve().then(()=>onRequestGeometry(outputId, geometry)).then(coords => { if (Array.isArray(coords)) acceptGeometry(outputId, geometry, coords); }).catch(error => rejectGeometry(outputId,error.message)); else { const coords = geometry === 'Point' ? [{ x: 0, y: -64, z: 0 }] : geometry === 'LineString' ? [{ x: 0, y: -64, z: 0 }, { x: 20, y: -64, z: 10 }] : [{ x: 0, y: -64, z: 0 }, { x: 20, y: -64, z: 0 }, { x: 20, y: -64, z: 20 }, { x: 0, y: -64, z: 0 }]; acceptGeometry(outputId, geometry, coords); } }
```

</details>

<a id="v3workflowrunner-e515c2024fff"></a>
## 预览坐标（x / y / z） · textarea · L231

本项用于“预览坐标（x / y / z）”。工作流预览按真实条件、输入类型、绘图绑定和赋值产生输出。已有样例坐标用于试运行，不代表主地图自由绘图或正式发布；false 和 0 必须保留。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L231](../../../../../src/configStudio/V3WorkflowRunner.tsx#L231) |
| 类型／读值／回退 | `textarea`；`geometryInputs[drawingKey(step)] ?? '[]'` |
| 范围／单位／锁定 | `{"rows": "3"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!onCaptureGeometry；step.kind === 'geometry'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => { const outputId = drawingKey(step); setGeometryInputs(current => ({ ...current, [outputId]: event.target.value })); try { const coords = JSON.parse(event.target.value); if (!Array.isArray(coords)) throw new Error('坐标必须是数组。'); acceptGeometry(outputId, step.geometry![0], coords); } catch (error) { rejectGeometry(outputId,error instanceof Error ? error.message : '几何无效。'); } }
```

</details>

<a id="v3workflowrunner-301e34970354"></a>
## 最终 record 预览 · summary · L246

展开／收起“最终 record 预览”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | V3WorkflowRunner；[源码 L246](../../../../../src/configStudio/V3WorkflowRunner.tsx#L246) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `!onSubmit` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### issues
```tsx
[...validateV3WorkflowInputs(workflow,final.slots,steps,config),...validateV3WorkflowRecords(config,workflow,output)]
```
