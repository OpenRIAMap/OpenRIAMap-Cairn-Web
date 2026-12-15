# WorkflowCategoryInput：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowCategoryInput.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="workflowcategoryinput-770ec0378e73"></a>
## `工作流分类 ${names[index]}` · select · L15

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowCategoryInput；[源码 L15](../../../../../src/configStudio/WorkflowCategoryInput.tsx#L15) |
| 类型／读值／回退 | `select`；`selected[level]??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "", "label": "请选择分类"}, {"value": "node.path[level]", "label": "{node.path[level]} （ {node.classificationLabels?.[level]?.zh??node.path[level]} ）"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | `levels.slice(depth)` |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
event=>{const next:ClassificationPath={class:scope.class};for(const key of levels.slice(0,index))if(selected[key])next[key]=selected[key];if(event.target.value)next[level]=event.target.value;onChange(JSON.stringify(next));}
```

</details>

## 动态选项／本地声明来源

下面保留本组件本地静态列表；实际列表还可能按几何、契约和调用参数过滤。不是允许手工扩充注册项的入口。

### levels
```tsx
['class','kind','skind','skind2'] as const
```

### names
```tsx
['Class','Kind','SKind','SKind2']
```
