# CategoryPathPicker：逐控件参考

[所属区域](../controls/04-classification-and-fields.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/CategoryPathPicker.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

逐级选择完整分类路径；改变父级需要重新核对后续层级。选择范围与选择最终输出候选的规则不同，不凭一个父级名假定所有后代适用。

<a id="categorypathpicker-806ca4b513eb"></a>
## `${label} ${titles[index]}` · select · L10

本项用于“`${label} ${titles[index]}`”。逐级选择完整分类路径；改变父级需要重新核对后续层级。选择范围与选择最终输出候选的规则不同，不凭一个父级名假定所有后代适用。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | CategoryPathPicker；[源码 L10](../../../../../src/configStudio/CategoryPathPicker.tsx#L10) |
| 类型／读值／回退 | `select`；`value[key]??''` |
| 范围／单位／锁定 | `{"disabled": "!enabled\|\|Boolean(lockedClass&&index===0)"}` |
| 选项／格式 | `[{"value": "", "label": "{enabled && !options.length?'无下级分类':scopeMode&&index&gt;0?'全部下级 / 不限定':&#96;请选择 ${titles[index]}&#96;}"}, {"value": "node.path[key]", "label": "{node.path[key]} （ {node.classificationLabels?.[key]?.zh\|\|node.path[key]} ）"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `levels` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{ const next:ClassificationPath={class:''};for(const parent of levels.slice(0,index))if(value[parent])next[parent]=value[parent]; if(event.target.value)next[key]=event.target.value;onChange(next); }
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### levels
```tsx
['class','kind','skind','skind2'] as const
```

### titles
```tsx
['Class','Kind','SKind','SKind2']
```
