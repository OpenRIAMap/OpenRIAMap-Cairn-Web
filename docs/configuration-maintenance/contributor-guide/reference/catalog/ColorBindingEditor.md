# ColorBindingEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/ColorBindingEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="colorbindingeditor-10862c2a722a"></a>
## 颜色模式 · select · L18

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L18](../../../../../src/configStudio/ColorBindingEditor.tsx#L18) |
| 类型／读值／回退 | `select`；`mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "fixed", "label": "直接选择"}, {"value": "field", "label": "绑定字段"}, {"value": "valueMap", "label": "按字段值设色"}, {"value": "relatedLine", "label": "关联线路颜色"}, {"value": "external", "label": "绑定外部要素字段"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => { const next = event.target.value as RenderColorBinding['mode']; if (next === 'fixed') onChange({ mode: 'fixed', color: '#334155' }); else if(next==='valueMap')onChange({mode:'valueMap',field:fields[0]??'',entries:[],fallbackColor:'#334155'}); else if (next === 'field') onChange({ mode: 'field', field: fields[0] ?? 'Name', fallbackColor: '#334155' }); else if (next === 'relatedLine') onChange({ mode: 'relatedLine', strategy: 'featureRelation', fallbackColor: '#2563eb' }); else onChange({ mode: 'external', target: { class: '' }, targetIdField: 'ID', targetColorField: '', fallbackColor: '#334155' }); }
```

</details>

<a id="colorbindingeditor-5116e7f2be88"></a>
## 颜色 · input · L26

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L26](../../../../../src/configStudio/ColorBindingEditor.tsx#L26) |
| 类型／读值／回退 | `color`；`value.color` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `mode === 'fixed'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...value, color: event.target.value })
```

</details>

<a id="colorbindingeditor-168c479d99f0"></a>
## 绑定颜色指示字段 · select · L27

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L27](../../../../../src/configStudio/ColorBindingEditor.tsx#L27) |
| 类型／读值／回退 | `select`；`value.field` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择字段"}, {"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `mode === 'field'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...value, field: event.target.value })
```

</details>

<a id="colorbindingeditor-d11c64c4d10b"></a>
## 关联线路解析 · select · L30

选择从当前记录关系、站台首条线路或站场首个站台读取线路颜色。关系不存在时使用明确的回退色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L30](../../../../../src/configStudio/ColorBindingEditor.tsx#L30) |
| 类型／读值／回退 | `select`；`value.strategy` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "featureRelation", "label": "要素关联线路（PFB）"}, {"value": "platformFirstLine", "label": "站台首条线路（PLF）"}, {"value": "stationFirstPlatform", "label": "车站首站台线路（STA）"}]` |
| 分支／依赖 | `mode === 'relatedLine'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...value, strategy: event.target.value as typeof value.strategy })
```

</details>

<a id="colorbindingeditor-68bc8962c6c5"></a>
## 未找到线路时的回退色 · input · L30

关联线路不存在或没有可用颜色时采用此颜色，避免信息卡或标签读取其他无关线路。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L30](../../../../../src/configStudio/ColorBindingEditor.tsx#L30) |
| 类型／读值／回退 | `color`；`value.fallbackColor ?? '#2563eb'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `mode === 'relatedLine'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...value, fallbackColor: event.target.value })
```

</details>

<a id="colorbindingeditor-c8306ea5c7a8"></a>
## 关系目标分类 · ClassificationScopeEditor · L31

通过 AND、OR、NOT 和括号组合条件，优先级为 NOT→AND→OR。编号引用须存在；无比较值的存在／为空运算不需填写右值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L31](../../../../../src/configStudio/ColorBindingEditor.tsx#L31) |
| 类型／读值／回退 | `ClassificationScopeEditor`；`value.targetScope??(value.target.class?[value.target]:[])` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `config.contractRevision&gt;=18；mode === 'external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
next=>onChange({...value,target:{class:''},targetScope:Array.isArray(next)?{rows:next.map((path,index)=>({id:String(index),condition:'include',path}))}:next,targetColorField:''})
```

</details>

<a id="colorbindingeditor-9a9ffa475f57"></a>
## 关系目标分类 · select · L31

通过 AND、OR、NOT 和括号组合条件，优先级为 NOT→AND→OR。编号引用须存在；无比较值的存在／为空运算不需填写右值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L31](../../../../../src/configStudio/ColorBindingEditor.tsx#L31) |
| 类型／读值／回退 | `select`；`targetNode?.nodeId ?? ''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择分类"}, {"value": "node.nodeId", "label": "{nodeLabel(node)}"}]` |
| 分支／依赖 | `!(config.contractRevision&gt;=18)；mode === 'external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => { const next = config.nodes.find((node) => node.nodeId === event.target.value); onChange({ ...value, target: next?.path ?? { class: '' }, targetColorField: '' }); }
```

</details>

<a id="colorbindingeditor-9b64eac67e66"></a>
## 颜色目标要素 ID · select · L35

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L35](../../../../../src/configStudio/ColorBindingEditor.tsx#L35) |
| 类型／读值／回退 | `select`；`value.targetIdField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `mode === 'external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...value, targetIdField: event.target.value })
```

</details>

<a id="colorbindingeditor-a4d76d3c718e"></a>
## 目标要素颜色字段 · select · L36

读取关联目标此字段作为颜色。填写颜色字段路径，并配置目标不存在或值无效时的回退色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L36](../../../../../src/configStudio/ColorBindingEditor.tsx#L36) |
| 类型／读值／回退 | `select`；`value.targetColorField` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择字段"}, {"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `mode === 'external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
(event) => onChange({ ...value, targetColorField: event.target.value })
```

</details>

<a id="colorbindingeditor-5baf0469e679"></a>
## 颜色回退字段 · select · L38

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L38](../../../../../src/configStudio/ColorBindingEditor.tsx#L38) |
| 类型／读值／回退 | `select`；`value.fallbackField??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "不使用字段回退"}, {"value": "{field}", "label": "{field}"}]` |
| 分支／依赖 | `mode==='field'&&config.contractRevision&gt;=26` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>onChange({...value,fallbackField:e.target.value||undefined})
```

</details>

<a id="colorbindingeditor-443fe2e94a77"></a>
## 空值／无效颜色回退 · input · L39

设置来源为空、几何无效或标签无法放置时的处理方式。只执行明确选择的回退，不从其他世界或无关字段读取替代值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ColorBindingEditor；[源码 L39](../../../../../src/configStudio/ColorBindingEditor.tsx#L39) |
| 类型／读值／回退 | `color`；`value.fallbackColor ?? '#334155'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `mode === 'field' \|\| mode === 'external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...value, fallbackColor: event.target.value })
```

</details>
