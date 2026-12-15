# NativeSymbolSettings：逐控件参考

[所属区域](../controls/05-geometry-display-labels-interactions.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/NativeSymbolSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="nativesymbolsettings-04a5a01c6423"></a>
## 符号 {axis.toUpperCase()} 偏移 px · input · L7

设置相对锚点的屏幕偏移，单位为像素。X 正右负左，Y 正下负上；几何、标签、碰撞和点击使用同一结果，中心锚点不会自动改为 near。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L7](../../../../../src/configStudio/NativeSymbolSettings.tsx#L7) |
| 类型／读值／回退 | `number`；`offset[axis]` |
| 范围／单位／锁定 | `{"step": "0.1"}` |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `allowOffsets` |
| 重复行／动态项来源 | `(['x', 'y'] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, style: { ...style, symbolOffsetPx: { ...offset, [axis]: Number(event.target.value) } } })
```

</details>

<a id="nativesymbolsettings-fea13193ba98"></a>
## 符号锚点 · select · L8

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L8](../../../../../src/configStudio/NativeSymbolSettings.tsx#L8) |
| 类型／读值／回退 | `select`；`style.symbolAnchor ?? 'geometry'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "geometry", "label": "几何锚点"}, {"value": "label", "label": "跟随 Label 候选"}]` |
| 分支／依赖 | `allowOffsets` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, style: { ...style, symbolAnchor: event.target.value as typeof style.symbolAnchor } })
```

</details>

<a id="nativesymbolsettings-1fcfe6566eac"></a>
## 符号可见性 · select · L9

选择点符号独立显示，或随 Label 可见性一起显示。真实几何点不会通过标签装饰圆点替代。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L9](../../../../../src/configStudio/NativeSymbolSettings.tsx#L9) |
| 类型／读值／回退 | `select`；`style.symbolVisibility ?? 'independent'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "independent", "label": "独立显示"}, {"value": "withLabel", "label": "与 Label 同显隐"}]` |
| 分支／依赖 | `allowOffsets` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, style: { ...style, symbolVisibility: event.target.value as typeof style.symbolVisibility } })
```

</details>

<a id="nativesymbolsettings-1848d871ee07"></a>
## 线端 · select · L10

选择线段端点呈现为平头、圆头或方头。只影响描边外观，原始折线坐标保持不变。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L10](../../../../../src/configStudio/NativeSymbolSettings.tsx#L10) |
| 类型／读值／回退 | `select`；`style.lineCap ?? 'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `!style.pointSymbol` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, style: { ...style, lineCap: event.target.value as typeof style.lineCap } })
```

</details>

<a id="nativesymbolsettings-14faaadacde9"></a>
## 转角 · select · L10

选择线段转弯处采用尖角、圆角或斜角连接，避免较粗线条在锐角处产生不合适外观。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L10](../../../../../src/configStudio/NativeSymbolSettings.tsx#L10) |
| 类型／读值／回退 | `select`；`style.lineJoin ?? 'round'` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "{value}", "label": "{value}"}]` |
| 分支／依赖 | `!style.pointSymbol` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, style: { ...style, lineJoin: event.target.value as typeof style.lineJoin } })
```

</details>

<a id="nativesymbolsettings-78627a7f25d3"></a>
## 图标锚点 {axis ? 'Y' : 'X'} · input · L11

选择标签或符号相对几何的定位方式。九方向和 X/Y 偏移共同确定实际屏幕位置，部件模式下每个部件分别计算。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L11](../../../../../src/configStudio/NativeSymbolSettings.tsx#L11) |
| 类型／读值／回退 | `number`；`style.icon!.anchor[axis]` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `style.icon` |
| 重复行／动态项来源 | `([0,1] as const)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => { const anchor: [number,number] = [...style.icon!.anchor]; anchor[axis] = Number(event.target.value); onChange({ ...rule, style: { ...style, icon: { ...style.icon!, anchor } } }); }
```

</details>

<a id="nativesymbolsettings-44bd09ce2459"></a>
## 图标缺失时 · select · L11

选择图标加载失败时隐藏还是退回普通点符号，不读取其他记录的图标替代。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | NativeSymbolSettings；[源码 L11](../../../../../src/configStudio/NativeSymbolSettings.tsx#L11) |
| 类型／读值／回退 | `select`；`style.icon.fallback` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "circle", "label": "使用几何符号"}, {"value": "hide", "label": "隐藏"}]` |
| 分支／依赖 | `style.icon` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event => onChange({ ...rule, style: { ...style, icon: { ...style.icon!, fallback: event.target.value as 'circle' | 'hide' } } })
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### anchor
```tsx
[...style.icon!.anchor]
```
