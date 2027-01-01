# 工作流

组装式编辑五个区域，外部式只显示标识、角色与引用、可用世界。布局和控件定义可双向定位。单页试填用默认值，完整试填另开。世界列表、快捷入口和页面顺序分别保存。 [内嵌工作台](../../../embedded-studio.md)

[参考总目录](../README.md) · [覆盖账本](../control-coverage-ledger.md)


入口为“工作流设计”。设计器的页面／控件配置与实际运行器分开：每个输入槽位、条件、绘制与输出均有明确来源；不能因控件出现就假定有输出。参考[实际操作路线](../../03-workflow-design.md)。

| 区域 | 参数／模式 | 约束和配套 |
| --- | --- | --- |
| 工作流列表和新建 | 选择／读取／新建／导入／导出、标题、稳定 ID | 草稿未保存阻止切换；原生 V3 文件，不改外部宿主框架 |
| 执行设置 | 原生方案／已登记外部引用，capture／edit、角色分类组和表单绑定 | 仅注册组件键；受控方案的输出与独立表单联测 |
| 输出分类组 | selectors 的 self／leafDescendants、include／exclude、统一 geometry.selected | 整组字段、必填及几何共同核验，不能只看首候选 |
| 信息页／布局 | 页面标题、顺序、分栏标题／初始展开、控件排序／归属 | 系统分类／标签扩展等有顶层与固定规则，删除分栏保留控件 |
| 控件通用 | ID、槽位、标题、英文、提示、必填、默认、格式、保存值处理、启用条件 | 使用实际类型；默认存在开关与值分离 |
| 字段导入／预填 | 分类字段引用、名称／格式／选项和可选同步组装 | 预填与实时绑定不同；输出 assignment 单独核对 |
| 绘制设置 | 输出绑定、坐标槽位、几何、启动条件、辅助点／独立辅助绘制页 | 不新增部件／内洞入口，不从临时活动路径伪造完整几何 |
| 输出组装 | 目标路径、受控表达式、条件、顺序、复制／删除 | 检查未知 token、重复目标、缺值与类型，不执行任意 JS |
| 编辑设置 | 启用编辑、显式加减 range、受控 backfill／回填 | 几何页与可逆要求由现有核验器决定；纯 ID 输入单独处理 |
| 可用性／快捷顺序 | 按世界选择当前合格快速采集工作流并排序 | 不替代再编辑路由；不随分类包自动携带 |
| 试运行 | 样例、输入、绘制／输出及报告 | 只证明实际已测路径；正式数据不变 |

### 控件类型与专有参数

| 类型 | 输入和保存 | 额外检查 |
| --- | --- | --- |
| text／textarea | 文本；textarea 有 rows | trim／abbr 等合法保存值处理，空值和换行 |
| number | 数值输入 | 0 不是缺值，数值范围／格式按声明 |
| select | 下拉／既有选项 UI，按选项保存值类型 | 本地／表／字段来源、默认必须是有效保存值 |
| toggle | 布尔 | 未设置与 false 分开，沿用既有是／否风格 |
| json | JSON 内容和已声明复杂结构 | 无效编辑文本不能当正确 JSON 保存 |
| table | 既有表结构／列 | 各列类型、必填、空行和条件 |
| group | 重复项列表与子字段 | items、字段槽位、子项默认及类型；数组关系不展平成字符串 |
| featureSearch／coarseSearch | 已有目标分类／世界、显示／匹配／返回字段 | 搜索文本不是最终 ID；歧义与不存在目标 |
| classificationPicker | 当前输出组的合法分类候选 | 系统布局／顶层约束，不能选择任意外组分类 |
| tagsExtensions／dataset | 标准标签扩展和数据集目录输入 | 使用当前已登记来源，别自造字段替代 |
| notice／runtimeValue／component | 当前已登记说明、运行值或组件 | 属受控类型，不开放任意代码或未注册组件 |

各类型实际可选性由当前编辑器与契约控制，类型定义中的值不保证在所有控件上下文可添加。完整控件索引包含 group 子字段、映射、条件、表、搜索和表达式计算器。

### 表达式和条件

通过现有计算器选择 token、函数和结构，按预览核对；`World`／`WorldPrefix`／分类系统 token 与自定义槽位不同，多输出 token 带相应输出身份。函数、运算符和字符串转义以当前计算器列表为准，不能把 JavaScript 函数名当成可用函数。可使用的固定函数与帮助见[表达式控件](../catalog/WorkflowExpressionEditor.md)及[全部函数与 token 参考](../workflow-expression-language.md)。

启用条件读取已获得的槽位，支持存在／空／等于／属于及组合；前页不能读取尚未获得的未来槽位。assignment 的 when 不等于控件隐藏条件。条件切换后测试值是否保留和输出分支。

### 编辑和外部绑定

快速菜单仅控制采集入口；编辑路由按现有资格与显式分类范围选择。c18 起使用 editor.range，不能新增旧 scope 或自造 priority 参数。独立表单被外部一体宿主引用后，控件、选项、组装改变可能影响宿主，固定项／页面／绘制／最终输出还受宿主控制。此文档不解耦现有表单。改动前查引用并保持未指定绑定，改后在受影响宿主真实试运行。

验收至少含采集→绘制→输出、已有记录路由→原值回填→修改保存、未改字段保持、条件／默认／false／0／空值、文件往返。需要时类包与工作流分开交付。


## 本区逐控件索引

- [ComponentReferenceBindingsEditor](../catalog/ComponentReferenceBindingsEditor.md)：3 处控件声明。
- [ExternalBindingsEditor](../catalog/ExternalBindingsEditor.md)：27 处控件声明。
- [FeatureSearchInput](../catalog/FeatureSearchInput.md)：2 处控件声明。
- [NestedValueInput](../catalog/NestedValueInput.md)：6 处控件声明。
- [NewWorkflowDialog](../catalog/NewWorkflowDialog.md)：6 处控件声明。
- [OrdinaryTableInput](../catalog/OrdinaryTableInput.md)：3 处控件声明。
- [V3WorkflowEditor](../catalog/V3WorkflowEditor.md)：65 处控件声明。
- [V3WorkflowRunner](../catalog/V3WorkflowRunner.md)：19 处控件声明。
- [WorkflowAnnotationsInput](../catalog/WorkflowAnnotationsInput.md)：13 处控件声明。
- [WorkflowAvailabilityEditor](../catalog/WorkflowAvailabilityEditor.md)：3 处控件声明。
- [WorkflowCategoryInput](../catalog/WorkflowCategoryInput.md)：1 处控件声明。
- [WorkflowClassificationGroupEditor](../catalog/WorkflowClassificationGroupEditor.md)：8 处控件声明。
- [WorkflowControlSettings](../catalog/WorkflowControlSettings.md)：10 处控件声明。
- [WorkflowDesignNotesView](../catalog/WorkflowDesignNotesView.md)：3 处控件声明。
- [WorkflowDrawingSettings](../catalog/WorkflowDrawingSettings.md)：19 处控件声明。
- [WorkflowEditingSettings](../catalog/WorkflowEditingSettings.md)：10 处控件声明。
- [WorkflowEditorScope](../catalog/WorkflowEditorScope.md)：2 处控件声明。
- [WorkflowExecutionSettings](../catalog/WorkflowExecutionSettings.md)：4 处控件声明。
- [WorkflowExpressionEditor](../catalog/WorkflowExpressionEditor.md)：13 处控件声明。
- [WorkflowFieldImport](../catalog/WorkflowFieldImport.md)：12 处控件声明。
- [WorkflowFold](../catalog/WorkflowFold.md)：1 处控件声明。
- [WorkflowFormLayout](../catalog/WorkflowFormLayout.md)：1 处控件声明。
- [WorkflowLayoutEditor](../catalog/WorkflowLayoutEditor.md)：3 处控件声明。
- [WorkflowOutputEditor](../catalog/WorkflowOutputEditor.md)：6 处控件声明。
- [WorkflowPrefill](../catalog/WorkflowPrefill.md)：4 处控件声明。
- [WorkflowToggleInput](../catalog/WorkflowToggleInput.md)：1 处控件声明。
- [WorkflowValueConditionEditor](../catalog/WorkflowValueConditionEditor.md)：12 处控件声明。
- [WorkflowWorkbench](../catalog/WorkflowWorkbench.md)：14 处控件声明。
