# WorkflowExecutionSettings：逐控件参考

[所属区域](../controls/07-workflows.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/WorkflowExecutionSettings.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

## 使用说明

只选择现有原生模式或已登记外部采集／编辑方案。角色分类组、表单引用和固定绑定共同限定宿主行为；改变表单后联测受影响宿主，不能注册任意组件键。

<a id="workflowexecutionsettings-590b8073a802"></a>
## 工作流执行方式 · select · L12

本项用于“工作流执行方式”。只选择现有原生模式或已登记外部采集／编辑方案。角色分类组、表单引用和固定绑定共同限定宿主行为；改变表单后联测受影响宿主，不能注册任意组件键。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowExecutionSettings；[源码 L12](../../../../../src/configStudio/WorkflowExecutionSettings.tsx#L12) |
| 类型／读值／回退 | `select`；`workflow.mode` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "composed", "label": "原生标准配置"}, {"value": "external", "label": "外部受控整体方案"}]` |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>{if(e.target.value==='external')pick(EXTERNAL_CAPTURE_OPTIONS[0].key,'capture');else {const scope=workflow.target??workflow.external?.coveredClassifications?.[0]??{class:''},node=config.nodes.find(n=>JSON.stringify(n.path)===JSON.stringify(scope)),geometry=(Object.keys(node?.geometryProfiles??{})[0]??'Point') as GeometryKind;onChange({...workflow,mode:'composed',target:config.contractRevision>=15?undefined:scope,external:undefined,editor:undefined,quickMapping:true,steps:[],outputs:[{id:`${workflow.id}-output`,...(config.contractRevision>=15?{classificationGroup:{selectors:[{id:workflow.id+'-scope',mode:hasDescendants(config,scope)?'leafDescendants' as const:'self' as const,path:scope}]}}:{classification:scope}),geometry:{selected:geometry},assignments:[]}]});}}
```

</details>

<a id="workflowexecutionsettings-dcb6c2ab0eba"></a>
## 外部引用用途 · select · L13

采集用运行完整采集方案，编辑用运行已完成的编辑接口。编辑用外部方案不会再现场转换标准信息卡。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowExecutionSettings；[源码 L13](../../../../../src/configStudio/WorkflowExecutionSettings.tsx#L13) |
| 类型／读值／回退 | `select`；`purpose` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "capture", "label": "采集用"}, {"value": "edit", "label": "编辑用"}]` |
| 分支／依赖 | `workflow.mode==='external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>pick(e.target.value==='edit'?EXTERNAL_EDIT_OPTIONS[0].key:EXTERNAL_CAPTURE_OPTIONS[0].key,e.target.value as 'capture'|'edit')
```

</details>

<a id="workflowexecutionsettings-b93878f09556"></a>
## 外部引用方案 · select · L13

本项用于“外部引用方案”。只选择现有原生模式或已登记外部采集／编辑方案。角色分类组、表单引用和固定绑定共同限定宿主行为；改变表单后联测受影响宿主，不能注册任意组件键。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowExecutionSettings；[源码 L13](../../../../../src/configStudio/WorkflowExecutionSettings.tsx#L13) |
| 类型／读值／回退 | `select`；`workflow.external?.componentKey??''` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | `[{"value": "workflow.external?.componentKey", "label": "待核验组件"}, {"value": "d.key", "label": "{d.label}"}]` |
| 分支／依赖 | `workflow.mode==='external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 可能修改当前草稿／配置；按写入动作核对目标，保存后检查共享／继承消费者。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onChange**
```tsx
e=>pick(e.target.value,purpose)
```

</details>

<a id="workflowexecutionsettings-17d89053a6a6"></a>
## 按当前分类重设范围 · button · L13

本项用于“按当前分类重设范围”。只选择现有原生模式或已登记外部采集／编辑方案。角色分类组、表单引用和固定绑定共同限定宿主行为；改变表单后联测受影响宿主，不能注册任意组件键。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | WorkflowExecutionSettings；[源码 L13](../../../../../src/configStudio/WorkflowExecutionSettings.tsx#L13) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `purpose==='capture'；workflow.mode==='external'` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前编辑草稿／整包候选；保存到本机仍不代表正式发布。模板、字段表或父级定义的改动影响其合法绑定消费者。 |
| 配套操作 | 遵循[第一梯度实际操作](../../03-workflow-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
()=>pick(workflow.external?.componentKey??'','capture')
```

</details>
