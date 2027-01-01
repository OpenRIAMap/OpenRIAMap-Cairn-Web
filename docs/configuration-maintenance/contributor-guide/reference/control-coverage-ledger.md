# 控件、参数与条件分支覆盖账本

[导入、续填、分派和撤销对照](updates/20270101-import.json)

三页导航、检索与选样、字段、分节、排布、单页试填和世界入口见[工作台账本](updates/20270101-studio.json)与[操作说明](../../embedded-studio.md)。

2026-12-24 联合候选补充：[当前正文控件](catalog/RichTextComponents.md)覆盖格式、光标、链接、历史、粘贴与草稿归属；登录结果和搜索底色属运行控件。A／B／C／D 分别验收，旧 1294 项机器清单保留为原盘点快照；本轮源文件摘要与覆盖入口见[增量文档账本](updates/20261224-rich-text-symbol-auth.json)，不冒充逐组合或生产验收。


首选优先候选补充：真实Point固定符号的非中心aroundAnchor自动路径，先检查标签位置及其X/Y，失败后才按数组顺序检查去重备选。列表缺少首选不会取消首选，空列表只检查首选；最多八个总位置，失败隐藏。历史缓存不能抢占首选，拖动冻结保留。工作台显示实际执行顺序与首选失败诊断，不写新c27字段、不重排正式配置；其他模式保持原语义。详见[权威显示说明](../../05-display.md)。

v1.4 候选补充覆盖：`RuntimePreviewContext` 的跨规则条件／映射联动，以及 `GlobalPackageControls` 按服务端模式反馈的发布回读按钮，已同步各自逐控件页和第一梯度练习 07；没有新增配置字段、契约或导入协议。PWA 正常／离线安装资格与缓存状态属于设置运行控件，见权威手册 02 及本轮部署说明。旧机器索引保留原采集快照，不冒充本轮逐组合浏览器验收。

[完整参考](README.md) · [机器可读文档索引](control-coverage.json)

本次沿 ConfigStudio／ConfigLab 的真实依赖图盘点，并补核工作流可用性和动态总体参数。静态声明共 1294 处、94 个组件文件；重复控件、按钮和折叠项不等于同数量业务字段。每项链接精确读写、合法值、条件、帮助及出处，八个区域解释操作语义；动态通用编辑器另列 728 个当前对象路径。

覆盖状态是“界面／实现分支已对照”，不是“所有参数组合都已浏览器测试”。[实际演练](../examples/verification/README.md)单列浏览器与原生往返范围；新增源码控件必须同步本账本，动态选项按其来源继续解析，不能把当次列表当永久全集。历史契约分支按细目条件说明，不让读者据此降级当前契约。

| 组件／区域 | 控件声明数 | 分支与参数出处 | 实际验证 |
| --- | --- | --- | --- |
| [AnnouncementsEditor](catalog/AnnouncementsEditor.md)／总体规则 | 8 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ApplicationWorldSelect](catalog/ApplicationWorldSelect.md)／总体规则 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ApplicationWorldsEditor](catalog/ApplicationWorldsEditor.md)／总体规则 | 12 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [AuditSettingsEditor](catalog/AuditSettingsEditor.md)／总体规则 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ButtonIconGallery](catalog/ButtonIconGallery.md)／几何、显示、Label 与交互 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [C19AppearanceEditor](catalog/C19AppearanceEditor.md)／几何、显示、Label 与交互 | 18 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [C19RegistryEditors](catalog/C19RegistryEditors.md)／要素全局 | 24 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [C19RuleLogicEditor](catalog/C19RuleLogicEditor.md)／几何、显示、Label 与交互 | 19 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [CapsuleCollectionEditor](catalog/CapsuleCollectionEditor.md)／信息卡、搜索与结构 | 16 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [CategoryCreationPanel](catalog/CategoryCreationPanel.md)／分类与字段 | 14 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [CategoryDeletionDialog](catalog/CategoryDeletionDialog.md)／分类与字段 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [CategoryFileControls](catalog/CategoryFileControls.md)／分类与字段 | 5 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [CategoryPathPicker](catalog/CategoryPathPicker.md)／分类与字段 | 1 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ClassificationScopeEditor](catalog/ClassificationScopeEditor.md)／几何、显示、Label 与交互 | 7 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [CollisionMetricEditor](catalog/CollisionMetricEditor.md)／几何、显示、Label 与交互 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ColorBindingEditor](catalog/ColorBindingEditor.md)／几何、显示、Label 与交互 | 11 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ComponentReferenceBindingsEditor](catalog/ComponentReferenceBindingsEditor.md)／工作流 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ConfigDialog](catalog/ConfigDialog.md)／工作区与文件 | 1 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ConfigLab](catalog/ConfigLab.md)／核验、验证器与实验室 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ConfigRuntimePreview](catalog/ConfigRuntimePreview.md)／核验、验证器与实验室 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ConfigStudio](catalog/ConfigStudio.md)／工作区与文件 | 248 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ConfigurationDifferences](catalog/ConfigurationDifferences.md)／核验、验证器与实验室 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [DiagnosticGroups](catalog/DiagnosticGroups.md)／核验、验证器与实验室 | 9 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [DisplayPrioritySettings](catalog/DisplayPrioritySettings.md)／几何、显示、Label 与交互 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [EngineSettingsWorkspace](catalog/EngineSettingsWorkspace.md)／要素全局 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ExternalBindingsEditor](catalog/ExternalBindingsEditor.md)／工作流 | 27 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ExtraRuleSettings](catalog/ExtraRuleSettings.md)／几何、显示、Label 与交互 | 14 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [FeatureSearchInput](catalog/FeatureSearchInput.md)／工作流 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [FieldAdvancedSettings](catalog/FieldAdvancedSettings.md)／分类与字段 | 23 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [FieldPrefillDialog](catalog/FieldPrefillDialog.md)／分类与字段 | 7 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [FoldOrderControls](catalog/FoldOrderControls.md)／工作区与文件 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [GeneralParameterEditor](catalog/GeneralParameterEditor.md)／总体规则 | 11 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [GeneralRulesEditor](catalog/GeneralRulesEditor.md)／总体规则 | 12 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [GlobalPackageControls](catalog/GlobalPackageControls.md)／工作区与文件 | 12 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [GripOrderControls](catalog/GripOrderControls.md)／工作区与文件 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [HaloEditor](catalog/HaloEditor.md)／几何、显示、Label 与交互 | 5 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [IconItemEditor](catalog/IconItemEditor.md)／几何、显示、Label 与交互 | 22 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ImageLibraryPicker](catalog/ImageLibraryPicker.md)／几何、显示、Label 与交互 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ImageReferenceEditor](catalog/ImageReferenceEditor.md)／几何、显示、Label 与交互 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [InteractionShapeSettings](catalog/InteractionShapeSettings.md)／几何、显示、Label 与交互 | 15 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [LabelAppearanceEditor](catalog/LabelAppearanceEditor.md)／几何、显示、Label 与交互 | 8 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [LabelPlacementSettings](catalog/LabelPlacementSettings.md)／几何、显示、Label 与交互 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [LabelSourceEditor](catalog/LabelSourceEditor.md)／几何、显示、Label 与交互 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [LayerButtonsEditor](catalog/LayerButtonsEditor.md)／总体规则 | 22 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [LookupTablesEditor](catalog/LookupTablesEditor.md)／要素全局 | 19 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [LookupTablesWorkspace](catalog/LookupTablesWorkspace.md)／要素全局 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [MigrationNotices](catalog/MigrationNotices.md)／工作区与文件 | 7 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ModuleHelp](catalog/ModuleHelp.md)／工作区与文件 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NativeSymbolSettings](catalog/NativeSymbolSettings.md)／几何、显示、Label 与交互 | 7 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NavigationSettingsEditor](catalog/NavigationSettingsEditor.md)／总体规则 | 7 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NestedSchemaEditor](catalog/NestedSchemaEditor.md)／分类与字段 | 19 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NestedValueInput](catalog/NestedValueInput.md)／工作流 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NewRenderRulePanel](catalog/NewRenderRulePanel.md)／几何、显示、Label 与交互 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NewWorkflowDialog](catalog/NewWorkflowDialog.md)／工作流 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [NodeFieldSettingsEditor](catalog/NodeFieldSettingsEditor.md)／信息卡、搜索与结构 | 23 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [OrderedDensityEditor](catalog/OrderedDensityEditor.md)／要素全局 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [OrdinaryTableInput](catalog/OrdinaryTableInput.md)／工作流 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [PointSymbolEditor](catalog/PointSymbolEditor.md)／几何、显示、Label 与交互 | 21 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [RenderFieldConditionsEditor](catalog/RenderFieldConditionsEditor.md)／几何、显示、Label 与交互 | 16 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [RenderFormulaEditor](catalog/RenderFormulaEditor.md)／几何、显示、Label 与交互 | 26 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [RenderRuleExtensionsEditor](catalog/RenderRuleExtensionsEditor.md)／几何、显示、Label 与交互 | 127 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ResourceGroupsEditor](catalog/ResourceGroupsEditor.md)／总体规则 | 19 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [RichTextComponents](catalog/RichTextComponents.md)／总体规则 | 8 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [RuleInteractionEditor](catalog/RuleInteractionEditor.md)／几何、显示、Label 与交互 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [RuntimePreviewContext](catalog/RuntimePreviewContext.md)／核验、验证器与实验室 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [SymbolFormControls](catalog/SymbolFormControls.md)／几何、显示、Label 与交互 | 20 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [TableDefinitionEditor](catalog/TableDefinitionEditor.md)／要素全局 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [TableOptionsEditor](catalog/TableOptionsEditor.md)／要素全局 | 7 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [UnifiedRuleExtensions](catalog/UnifiedRuleExtensions.md)／几何、显示、Label 与交互 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [V3CardEditor](catalog/V3CardEditor.md)／信息卡、搜索与结构 | 43 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [V3WorkflowEditor](catalog/V3WorkflowEditor.md)／工作流 | 65 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [V3WorkflowRunner](catalog/V3WorkflowRunner.md)／工作流 | 19 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ValueMapColorEditor](catalog/ValueMapColorEditor.md)／几何、显示、Label 与交互 | 12 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [ValueOptionsEditor](catalog/ValueOptionsEditor.md)／分类与字段 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowAnnotationsInput](catalog/WorkflowAnnotationsInput.md)／工作流 | 13 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowAvailabilityEditor](catalog/WorkflowAvailabilityEditor.md)／工作流 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowCategoryInput](catalog/WorkflowCategoryInput.md)／工作流 | 1 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowClassificationGroupEditor](catalog/WorkflowClassificationGroupEditor.md)／工作流 | 8 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowControlSettings](catalog/WorkflowControlSettings.md)／工作流 | 10 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowDesignNotesView](catalog/WorkflowDesignNotesView.md)／工作流 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowDrawingSettings](catalog/WorkflowDrawingSettings.md)／工作流 | 19 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowEditingSettings](catalog/WorkflowEditingSettings.md)／工作流 | 10 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowEditorScope](catalog/WorkflowEditorScope.md)／工作流 | 2 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowExecutionSettings](catalog/WorkflowExecutionSettings.md)／工作流 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowExpressionEditor](catalog/WorkflowExpressionEditor.md)／工作流 | 13 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowFieldImport](catalog/WorkflowFieldImport.md)／工作流 | 12 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowFold](catalog/WorkflowFold.md)／工作流 | 1 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowFormLayout](catalog/WorkflowFormLayout.md)／工作流 | 1 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowLayoutEditor](catalog/WorkflowLayoutEditor.md)／工作流 | 3 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowOutputEditor](catalog/WorkflowOutputEditor.md)／工作流 | 6 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowPrefill](catalog/WorkflowPrefill.md)／工作流 | 4 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowToggleInput](catalog/WorkflowToggleInput.md)／工作流 | 1 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowValueConditionEditor](catalog/WorkflowValueConditionEditor.md)／工作流 | 12 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |
| [WorkflowWorkbench](catalog/WorkflowWorkbench.md)／工作流 | 14 | 读值、写入、限制、选项及条件已列；source hash 见 JSON | 见演练范围，不宣称逐组合通过 |

## 动态与边界补充

- C／偏移与几何锚点修复复用现有 [C19AppearanceEditor](catalog/C19AppearanceEditor.md) 和候选／稳定性模块，无新增控件或可写属性。补充实际定位断言和屏幕无关缓存覆盖；此说明不重写历史控件数量或旧验证范围。
- GeneralParameterEditor 按当前对象类型递归；[动态路径](catalog/dynamic-application.md)仅是本次基线，专用编辑器／锁定优先。
- 分类／字段／表／世界／图标／组件选项来自当前来源和注册器，按明细的提供器、模式过滤和消费者检查。
- 本索引记录使用中的 UI 实现，不能据 schema 的多余属性新增配置按钮。运行器预览内的字段控件单列原组件，不扩大设计器能力。
- 缺省采用实际读值与回写分支，不维护第二份运行默认值；所有候选仍由原核验器验证。
- 条目不等于正式发布权限，源码中的操作回调不是建议用户注入执行。


## 本轮校对与继续维护

2026-12-24 预览诊断展示候选：新增“标签定位诊断”的原生折叠入口，状态仅属于当前预览内存；更新 [ConfigRuntimePreview 参考](catalog/ConfigRuntimePreview.md)。没有新增可写配置字段，诊断记录、计算与适用范围保持。复用既有 station-layout 浏览器执行身份补充位置、折叠、清理和地图不变断言；历史机器控件盘点保留，不将旧计数冒充新增全量盘点。

已对照真实工作台的分包加载／本机草稿恢复、分类读取／保存、规则命中与预览、标准组件导入导出、独立工作流、初始化及样例输出；新增分类与既有工作流的回填由同源内核复核。未把来源失败的实验室真实数据联测、全部浏览器或每个参数组合记成通过。

具体控件锚点按组件、标签与绑定／动作内容建立摘要，行号另作来源定位；相邻插入行不会仅因行号变化让全部锚点改名。后续修改实际语义／绑定时应更新对应条目并修复引用。计数包括公共控件调用、按钮与重复模板，不能当业务字段总数。此账本不授予额外可编辑属性，也不承担运行校验。

## 点标签八邻修复候选补充

新增方向排序按钮对应 RenderRuleExtensionsEditor 的现有候选数组；LabelPlacementSettings 补充首选／自由坐标说明；ConfigRuntimePreview 增加只读边界间距诊断。三份逐控件页及练习08同步更新。机器索引保留其历史声明采集快照，不将旧1294总数冒充本轮新统计，也不声称所有组合均已验证。本轮浏览器与最终CI范围见PR及交付验收记录。
