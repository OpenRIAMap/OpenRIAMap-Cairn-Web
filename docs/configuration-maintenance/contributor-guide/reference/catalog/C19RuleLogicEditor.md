# C19RuleLogicEditor：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/C19RuleLogicEditor.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。

<a id="c19rulelogiceditor-39b7beefefbe"></a>
## 交互描边取色 · ColorBindingEditor · L44

设置当前几何或标签的颜色来源。固定色直接使用所选颜色，字段或分层设色按记录值解析，缺失时使用明确的回退颜色。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L44](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L44) |
| 类型／读值／回退 | `ColorBindingEditor`；`visual.strokeColorBinding??{mode:'fixed',color:visual.strokeColor}` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='interaction'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
strokeColorBinding=>change({strokeColorBinding})
```

</details>

<a id="c19rulelogiceditor-06fd744bf96b"></a>
## 候选名称 · input · L60

为这个备用屏幕偏移取一个可辨认名称，便于调整顺序和诊断。实际位置由同一行 X/Y 像素偏移决定。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L60](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L60) |
| 类型／读值／回退 | `text`；`offset.name` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='candidates'` |
| 重复行／动态项来源 | `offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update('candidates',{...modules.candidates,anchor:{...anchor,candidateOffsetsPx:offsets.map((row,i)=>i===index?{...row,name:e.target.value}:row)}})
```

</details>

<a id="c19rulelogiceditor-3598140b4173"></a>
## {axis.toUpperCase()} px · input · L61

本项用于“{axis.toUpperCase()} px”。规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L61](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L61) |
| 类型／读值／回退 | `number`；`offset[axis]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='candidates'` |
| 重复行／动态项来源 | `(['x','y'] as const)；offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update('candidates',{...modules.candidates,anchor:{...anchor,candidateOffsetsPx:offsets.map((row,i)=>i===index?{...row,[axis]:Number(e.target.value)}:row)}})
```

</details>

<a id="c19rulelogiceditor-3dfd8cbd10fe"></a>
## 移除 · button · L62

本项用于“移除”。规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L62](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L62) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='candidates'` |
| 重复行／动态项来源 | `offsets` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>update('candidates',{...modules.candidates,anchor:{...anchor,candidateOffsetsPx:offsets.filter((_,i)=>i!==index)}})
```

</details>

<a id="c19rulelogiceditor-b6c4306a4640"></a>
## 添加偏移 · button · L63

添加偏移；按现有模板或空值产生新行／对象，仍须填写必填设置并检查顺序、类型及依赖。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L63](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L63) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='candidates'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>update('candidates',{...modules.candidates,anchor:{...anchor,candidateOffsetsPx:[...offsets,{name:'candidate-'+(offsets.length+1),x:0,y:0}]}})
```

</details>

<a id="c19rulelogiceditor-6d0456ec7298"></a>
## 复用上次锚点 · input · L65

控制旧标签位置何时可复用以及哪些变化必须重算。文字、几何、世界和缩放变化不会沿用失效缓存，避免旧尺寸影响碰撞。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L65](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L65) |
| 类型／读值／回退 | `checkbox`；`modules.stability.stability?.keepPreviousAnchor??true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='stability'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>update('stability',{stability:{...modules.stability.stability,keepPreviousAnchor:e.target.checked}})
```

</details>

<a id="c19rulelogiceditor-aab051f25a51"></a>
## {key} · input · L68

规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。 本公共控件实际约束由调用参数传入，不能把 min/max 形参本身当默认数值。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L68](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L68) |
| 类型／读值／回退 | `checkbox`；`modules.stability.stability?.invalidateWhen?.includes(key)??false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='stability'` |
| 重复行／动态项来源 | `(['zoomBucketChanged','featureGeometryChanged','featureTextChanged','modeChanged','worldChanged','labelOutOfViewport','collisionFailedRepeatedly'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{ const current=modules.stability.stability?.invalidateWhen??[]; update('stability',{stability:{...modules.stability.stability,invalidateWhen:e.target.checked?[...current,key]:current.filter(item=>item!==key)}}); }
```

</details>

<a id="c19rulelogiceditor-e49f31743583"></a>
## (collision.collision?.[key] as string[]\|undefined)?.includes(target)??false · input · L76

本项用于“(collision.collision?.[key] as string[]|undefined)?.includes(target)??false”。规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L76](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L76) |
| 类型／读值／回退 | `checkbox`；`(collision.collision?.[key] as string[]\|undefined)?.includes(target)??false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='collision'` |
| 重复行／动态项来源 | `[...(key==='blocks'?[]:['symbol','geometry']),...roleTargets,...groups.map(item=&gt;'group:'+item.id)]；(['collideWith','blocks'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>setTargets(key,target,e.target.checked)
```

</details>

<a id="c19rulelogiceditor-034313dd0912"></a>
## 所属密度组 · select · L80

分组用于格内预算及碰撞对象引用。选择无分组可保留碰撞策略，格内预算需要指定组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L80](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L80) |
| 类型／读值／回退 | `select`；`collision.groupId??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "无分组"}, {"value": "item.id", "label": "{item.name.zh\|\|item.name.en} · {item.id}"}]` |
| 分支／依赖 | `part==='collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({groupId:e.target.value||undefined})
```

</details>

<a id="c19rulelogiceditor-7877ccb678ee"></a>
## 启用格内密度预算 · input · L82

按所属组的当前 Zoom 规格限制格内候选。关闭后仍可按组匹配碰撞对象。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L82](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L82) |
| 类型／读值／回退 | `checkbox`；`collision.density?.enabled??false` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({density:{...collision.density,enabled:e.target.checked}})
```

</details>

<a id="c19rulelogiceditor-e51d8c70572d"></a>
## {key==='preserveSelected'?'保护选中':'保护必显'} · input · L83

设置当前交互状态是否显示标签以及外观覆盖。未覆写时采用全局默认；点击范围继续与实际几何和标签位置一致。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L83](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L83) |
| 类型／读值／回退 | `checkbox`；`collision.density?.[key]??true` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='collision'` |
| 重复行／动态项来源 | `(['preserveSelected','preserveRequired'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({density:{...collision.density,[key]:e.target.checked}})
```

</details>

<a id="c19rulelogiceditor-65ad7e1af366"></a>
## 重要性字段 · select · L84

选择本模块实际读取或写入的字段路径。可用字段来自当前有效分类定义；预填副本可编辑，实时绑定由来源决定，缺失或类型冲突会阻断核验。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L84](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L84) |
| 类型／读值／回退 | `select`；`collision.density?.importanceField??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "无"}, {"value": "{key}", "label": "{key}"}]` |
| 分支／依赖 | `part==='collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({density:{...collision.density,importanceField:e.target.value||undefined}})
```

</details>

<a id="c19rulelogiceditor-56ca1e568eaf"></a>
## 启用全屏配额 · input · L86

对同一共享 ID 的 Label 限制整屏数量。格内预算单独设置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L86](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L86) |
| 类型／读值／回退 | `checkbox`；`Boolean(collision.screenBudget)` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `part==='collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({screenBudget:e.target.checked?{id:'',limit:1}:undefined})
```

</details>

<a id="c19rulelogiceditor-f6b1e1f46c7a"></a>
## 共享配额 ID · input · L87

使用相同 ID 的候选共享一个全屏额度。该 ID 独立于格内密度组。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L87](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L87) |
| 类型／读值／回退 | `text`；`collision.screenBudget.id` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `collision.screenBudget；part==='collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({screenBudget:{...collision.screenBudget!,id:e.target.value}})
```

</details>

<a id="c19rulelogiceditor-599764bf77f1"></a>
## 上限 · input · L87

本项用于“上限”。规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L87](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L87) |
| 类型／读值／回退 | `number`；`collision.screenBudget.limit` |
| 范围／单位／锁定 | `{"min": "1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `collision.screenBudget；part==='collision'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>patchCollision({screenBudget:{...collision.screenBudget!,limit:Number(e.target.value)}})
```

</details>

<a id="c19rulelogiceditor-878c923c26d3"></a>
## 扩展规则 · summary · L103

展开／收起“扩展规则”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L103](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L103) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<a id="c19rulelogiceditor-52b15d232fe7"></a>
## 碰撞与交互逻辑模板 · select · L104

同源几何的规则复用此模板；本规则已开启的完整模块覆写优先生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L104](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L104) |
| 类型／读值／回退 | `select`；`selected` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "选择模板"}, {"value": "item.id", "label": "{item.name.zh\|\|item.name.en}"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>changeTemplate(e.target.value)
```

</details>

<a id="c19rulelogiceditor-dd9816883902"></a>
## LOGIC_MODULE_NAMES[key]+'覆写 · input · L110

本项用于“LOGIC_MODULE_NAMES[key]+'覆写”。规则逻辑模块可绑定共享模板并局部覆盖。开启一个模块覆盖才使用本地该组参数，关闭回到模板／引擎来源；文字、候选、密度、碰撞和稳定性分别生效。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L110](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L110) |
| 类型／读值／回退 | `checkbox`；`Boolean(local)` |
| 范围／单位／锁定 | `{"disabled": "!selected"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `LOGIC_MODULES.filter(key=&gt;moduleApplies(key,context.geometry))` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{ const overrides={...rule.logic?.overrides}; if(e.target.checked)Object.assign(overrides,{[key]:key==='interaction' ? {interaction:interactionSnapshot(context.config,context.geometry,modules.interaction.interaction)} : structuredClone(modules[key]??emptyLogicModules()[key])}); else delete overrides[key]; commit(overrides); }
```

</details>

<a id="c19rulelogiceditor-68fd4f73a526"></a>
## {local?'本规则覆写':selected?'模板有效值':'待选择模板'} · summary · L118

展开／收起“{local?'本规则覆写':selected?'模板有效值':'待选择模板'}”设置区，只影响编辑界面折叠；修改配置仍需在区内控件操作并完成核验保存。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | C19RuleLogicEditor；[源码 L118](../../../../../src/configStudio/C19RuleLogicEditor.tsx#L118) |
| 类型／读值／回退 | `summary`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `LOGIC_MODULES.filter(key=&gt;moduleApplies(key,context.geometry))` |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### roleTargets
```tsx
['required','important','optional','soft','ignore'].map(role=>'role:'+role);
const roles: Record<string,string> = {required:'必显',important:'重要',optional:'普通',soft:'弱',ignore:'忽略',symbol:'符号',geometry:'几何'};
export const moduleApplies = (key:ModuleKey, geometry:GeometryKind)=>key!=='line'||geometry==='LineString';

export function C19LogicModule({ config, geometry, path, fields, modules, part, onChange, rule }: Context & {
  modules:RenderLogicModules; part:ModuleKey; onChange:(modules:RenderLogicModules)=>void; rule:ZoomPriorityRule;
}) {
  const update=<K extends ModuleKey,>(key:K,value:RenderLogicModules[K])=>onChange({...modules,[key]:value});
  const group=config.engine?.densityGroups?.find(item=>item.id===modules.collision.groupId);
  const grid=group&&densityGridAt(group,rule.when?.zoom.min??rule.minZoom??0);
  const extensions=logicExtensions(modules,grid);
  const view={...rule,extensions,priority:{base:rule.priority?.base,...(modules.priority.priority??{mode:'add' as const})}};
  const patch=(next:ZoomPriorityRule)=>{
    const ext=next.extensions??{};
    if(part==='admission')update(part,{pane:ext.pane,screenGate:ext.screenGate,hitTolerancePx:ext.hitTolerancePx});
    if(part==='text')update(part,{labelText:ext.labelText,fallback:ext.fallback});
    if(part==='visibility')update(part,{visibility:ext.visibility});
    if(part==='candidates')update(part,{anchor:ext.anchor,polygonCandidates:ext.polygonCandidates});
    if(part==='stability')update(part,{stability:ext.stability});
    if(part==='collision')update(part,{...modules.collision,collision:ext.collision});
    if(part==='line'&&ext.lineLabel){
      const {profile:_profile,...lineLabel}=ext.lineLabel;
      update(part,{lineLabel});
    }
    if(part==='priority'&&next.priority){
      const {base:_base,...priority}=next.priority;
      update(part,{priority});
    }
    if(part==='interaction')update(part,{interaction:ext.interaction});
  };
  if(part==='priority')return <DisplayPrioritySettings rule={view} onChange={patch} fields={fields} geometry={geometry}/>;
  if(part==='interaction')return <RuleInteractionSettings rule={view} onChange={patch} baseline={config.engine!.interactionBaselines[geometry]} complete colorEditor={(visual,change)=>
    <ColorBindingEditor config={config} sourcePath={path} fields={fields} label="交互描边取色" value={visual.strokeColorBinding??{mode:'fixed',color:visual.strokeColor}} onChange={strokeColorBinding=>change({strokeColorBinding})}/>}/>;

  const collision=modules.collision;
  const patchCollision=(change:Partial<RenderLogicModules['collision']>)=>update('collision',{...collision,...change});
  const setTargets=(key:'collideWith'|'blocks', target:string, checked:boolean)=>{
    const values=new Set<string>(collision.collision?.[key]??[]);
    if(checked)values.add(target); else values.delete(target);
    patchCollision({collision:{...collision.collision,[key]:[...values]} as RenderCollisionExtension});
  };
  const groups=config.engine?.densityGroups??[]
```
