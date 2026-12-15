# WorkflowDrawingSettings：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowDrawingSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

<a id="workflowdrawingsettings-288967256621"></a>
## 绘制返回与字段绑定 · summary · L15

展开／收起“绘制返回与字段绑定”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L15](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L15) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowdrawingsettings-3b3f34b924d2"></a>
## 绘制返回槽位 · input · L15

本项用于“绘制返回槽位”。当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L15](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L15) |
| 类型／读值／回退 | `text`；`drawing.captureSlot??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch({captureSlot:e.target.value.toUpperCase()})
```

</details>

<a id="workflowdrawingsettings-141051691aa5"></a>
## 返回坐标格式 · select · L15

标准 CoordP/CoordL/CoordG 使用对应数组；点也可选单点 {x,y,z} 兼容 TPP。格式决定返回槽位的值结构。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L15](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L15) |
| 类型／读值／回退 | `select`；`drawing.returnFormat??'coordP'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "coordP", "label": "标准 CoordP 数组"}, {"value": "pointObject", "label": "单点坐标对象 &#123;x,y,z&#125;"}]` |
| 分支／依赖 | `auxiliary&&type==='Point'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch({returnFormat:e.target.value as 'coordP'|'pointObject',multiple:e.target.value==='pointObject'?false:drawing.multiple})
```

</details>

<a id="workflowdrawingsettings-6f8c848dda6e"></a>
## 高度输入槽位（可选） · select · L15

选择先前收集的高度值供绘制返回使用。留空采用绘制高度或既有缺省规则，不修改地图投影。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L15](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L15) |
| 类型／读值／回退 | `select`；`drawing.heightSlot??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "仅采集高度"}, {"value": "control.slot", "label": "{control.slot} · {control.label.zh}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch({heightSlot:e.target.value||undefined})
```

</details>

<a id="workflowdrawingsettings-43fc6a5882e9"></a>
## 允许多部件 / 多点 · input · L15

允许本绘制返回多个部件或多个点；坐标格式和目标字段必须支持对应数组结构。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L15](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L15) |
| 类型／读值／回退 | `checkbox`；`drawing.multiple??false` |
| 范围／单位／锁定 | `{"disabled": "drawing.returnFormat==='pointObject'"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch({multiple:e.target.checked})
```

</details>

<a id="workflowdrawingsettings-d39515afa2c7"></a>
## 进入此页时启用绘制 · input · L15

进入该页会切到对应绘制对象。多个绘制页只保留最后离开的绘制页为活动状态，回退到信息页继续编辑它。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L15](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L15) |
| 类型／读值／回退 | `checkbox`；`drawing.enabledFromThisPage!==false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patch({enabledFromThisPage:e.target.checked})
```

</details>

<a id="workflowdrawingsettings-0be2cb53e7d0"></a>
## HelpControl · HelpControl · L16

本项用于“HelpControl”。当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowdrawingsettings-d4509f22cea5"></a>
## 绘制绑定输出 · select · L16

选择本次额外绘制坐标或高度写入哪个要素输出。绑定目标必须属于该输出的合法字段。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `select`；`binding.outputId` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "output.id", "label": "{workflowOutputLabel(output,i)}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>set({outputId:e.target.value,target:''})
```

</details>

<a id="workflowdrawingsettings-0be2cb53e7d0-1"></a>
## HelpControl · HelpControl · L16

本项用于“HelpControl”。当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowdrawingsettings-b17b2ab0c27d"></a>
## 绘制绑定内容 · select · L16

选择写入完整返回坐标还是有效高度。坐标结构由当前绘制返回格式决定，高度按已选择的输入槽位或缺省规则计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `select`；`binding.value` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "geometry", "label": "返回坐标"}, {"value": "height", "label": "有效高度（无有效高度则不写入）"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>set({value:e.target.value as 'geometry'|'height',target:''})
```

</details>

<a id="workflowdrawingsettings-0be2cb53e7d0-2"></a>
## HelpControl · HelpControl · L16

本项用于“HelpControl”。当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `HelpControl`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowdrawingsettings-3f6ce4ec195e"></a>
## 绘制绑定目标 · input · L16

填写坐标或高度的最终字段路径，例如 TGtcoordinate、TGtelevation。核验会检查路径与值结构是否兼容。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `text`；`binding.target` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>set({target:e.target.value})
```

</details>

<a id="workflowdrawingsettings-bf9afcdb55ce"></a>
## 删除绑定 · button · L16

删除绑定；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `bindingRows` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>patch({bindings:bindingRows.filter((_,i)=>i!==index)})
```

</details>

<a id="workflowdrawingsettings-65c38e5f2a6f"></a>
## 添加字段绑定 · button · L16

添加字段绑定；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L16](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L16) |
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
()=>(()=>{const row={outputId:workflow.outputs[0]?.id??'',target:'',value:'geometry' as const};patch({bindings:[...bindingRows,row]});openAddedSetting('workflow:'+workflow.id+':drawing-binding:'+workflowItemKey(row));})()
```

</details>

<a id="workflowdrawingsettings-32a4c300cde5"></a>
## 绘制输入槽位 · input · L17

本项用于“绘制输入槽位”。当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L17](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L17) |
| 类型／读值／回退 | `text`；`control.slot??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `[...(step.controls??[])].sort((a,b)=&gt;Number(b.slot===drawing.heightSlot)-Number(a.slot===drawing.heightSlot))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{change({...control,slot:e.target.value.toUpperCase()});}
```

</details>

<a id="workflowdrawingsettings-19600c529a08"></a>
## 绘制输入名称 · input · L17

本项用于“绘制输入名称”。当前绘制页选择输出绑定、捕获槽位、返回格式、高度来源和辅助点。部件／内洞沿用原绘图入口，不在设计稿中新造几何工具；完整快照与活动路径分开。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L17](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L17) |
| 类型／读值／回退 | `text`；`control.label.zh` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `[...(step.controls??[])].sort((a,b)=&gt;Number(b.slot===drawing.heightSlot)-Number(a.slot===drawing.heightSlot))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>change({...control,label:{...control.label,zh:e.target.value}})
```

</details>

<a id="workflowdrawingsettings-4b3459253c79"></a>
## 高级输入设置 · summary · L17

展开／收起“高级输入设置”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L17](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L17) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `[...(step.controls??[])].sort((a,b)=&gt;Number(b.slot===drawing.heightSlot)-Number(a.slot===drawing.heightSlot))` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="workflowdrawingsettings-97a7348d7f94"></a>
## 删除输入 · button · L17

删除输入；先核对该行／对象的引用和影响。删除操作以当前区域草稿／暂存为准，正式数据不会因此直接删除。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L17](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L17) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `[...(step.controls??[])].sort((a,b)=&gt;Number(b.slot===drawing.heightSlot)-Number(a.slot===drawing.heightSlot))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>onChange({...step,controls:step.controls?.filter(item=>item.id!==raw.id)})
```

</details>

<a id="workflowdrawingsettings-31965620cc1e"></a>
## 添加高度输入 · button · L17

添加高度输入；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowDrawingSettings；[源码 L17](../../../../../src/configStudio/WorkflowDrawingSettings.tsx#L17) |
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
()=>onChange({...step,controls:[...(step.controls??[]),{id:`height-${Date.now()}`,kind:'number',slot:`HEIGHT_${Date.now()}`,columns:1,label:{zh:'高度（可选）',en:''}}]})
```

</details>
