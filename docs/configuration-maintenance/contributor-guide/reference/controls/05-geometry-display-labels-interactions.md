# 几何、显示、Label 与交互

联合候选：重要标签若要避开其他符号，在本规则碰撞对象中显式选择 `symbol`。普通真实 Point 路径不再被 important 默认豁免盖过；未选择则保留原行为。自身保护和外部符号使用一致可见边界，原 BUD／线与首选／八邻语义保持。[练习 09](../../examples/09-rich-text-and-explicit-symbol.md)。


首选优先候选补充：真实Point固定符号的非中心aroundAnchor自动路径，先检查标签位置及其X/Y，失败后才按数组顺序检查去重备选。列表缺少首选不会取消首选，空列表只检查首选；最多八个总位置，失败隐藏。历史缓存不能抢占首选，拖动冻结保留。工作台显示实际执行顺序与首选失败诊断，不写新c27字段、不重排正式配置；其他模式保持原语义。详见[权威显示说明](../../../05-display.md)。

[参考总目录](../README.md) · [覆盖账本](../control-coverage-ledger.md)


选择目标分类与几何后进入显示规则。先确认继承／模板来源，再选具体规则，不能只看一张样例推断所有 Zoom 和条件。

| 规则／参数 | 语义与模式 | 检查 |
| --- | --- | --- |
| Zoom 下界／上界 | 逻辑 Zoom 的闭区间；界面 0～8 及分支约束见细目 | 前／等于／后、重叠区、默认回退 |
| 显示种类 representation | 当前列表中的几何、图标、图片、隐藏等，按几何与版本筛选 | 隐藏与透明不同；Label 和交互可能独立 |
| 几何样式 | 点形／半径、线宽／虚线、填色／透明度等 | 像素与世界坐标不同；点大小零的原消费语义保持 |
| 图标 | 已登记图标／pinhead、前景／背景、尺寸、锚点、偏移、Halo | 图片与图标不混用；资源失败回退和碰撞边界 |
| 图片 | 固定／字段／映射，来源 url／library 显式保存 | 内部库路径不是任意网络请求，来源不从 URL 猜 |
| 多部件锚点／几何能力 | 每部件或整体等当前模式；allowMultipleParts 与内洞政策分开 | 使用原绘图工具，多部件及孔环样例 |
| 字段条件 | AND／OR／NOT、比较、存在／空和编号公式 | 分类筛选与普通字段条件不混用；删除编号修公式 |
| 条件分支 | 同 Zoom 内显示／样式／Label 覆盖 | 原规则分支顺序及后命中覆盖；不是新 Zoom 区间 |
| 显示优先与碰撞指标 | 固定／字段／几何指标及边界，Label 保留优先独立 | 不把优先权当强制显示开关 |

### 五种颜色模式

`fixed` 直接选色；`field` 从合法字段／投影路径取色并可选回退字段；`valueMap` 按字段实际值匹配行；`relatedLine` 使用已有铁路关联索引策略；`external` 按源目标 ID 字段和目标分类范围读取目标颜色字段。模式切换会用该模式初始化值，不能假设保留旧分支。

缺失／非法颜色使用显式回退；有效裸色号和带 # 格式按当前颜色解析器，不在文档里另造规则。每个颜色消费者（图形、文字、Halo、胶囊）分别设置，不假定统一联动。继承字段须合法声明，见[字段参考](04-classification-and-fields.md)。

### Label

来源可单字段／回退或组合模板；空英文不自动借中文。外观包含 family、字号、颜色、背景／描边、粗斜／下划线、缩放与透明；布局含九方向、旋转、X/Y 像素偏移、多行／自适应换行／对齐／截断。线 Label 另有旋转／沿线模式、端点留白、转角、最短长度等；面与多部件锚点另查。碰撞角色、密度预算、候选方向和屏幕门槛会影响最终是否显示，不能擅自禁用全局碰撞。

### 交互和 Halo

触发方式与 hover／selection 等状态覆盖分别控制；交互形状、宽度、大小及颜色复用已有设置。面 Halo 的 showInner 仅适用面几何；图标、点和图片不凭同名添加该属性。默认红色、原粗细和多部件／内洞绘图效果属于既有绘图行为，局部显示配置不能擅自改绘图框架。

验证覆盖真实规则／条件、取色缺值、多部件／内洞、Label 和交互。单样例验证器不能证明密集场景，必要时实验室复核。[控件明细](../control-coverage-ledger.md)保存各模式全部参数、单位／范围和切换动作。


## 本区逐控件索引

- [ButtonIconGallery](../catalog/ButtonIconGallery.md)：4 处控件声明。
- [C19AppearanceEditor](../catalog/C19AppearanceEditor.md)：18 处控件声明。
- [C19RuleLogicEditor](../catalog/C19RuleLogicEditor.md)：19 处控件声明。
- [ClassificationScopeEditor](../catalog/ClassificationScopeEditor.md)：7 处控件声明。
- [CollisionMetricEditor](../catalog/CollisionMetricEditor.md)：6 处控件声明。
- [ColorBindingEditor](../catalog/ColorBindingEditor.md)：11 处控件声明。
- [DisplayPrioritySettings](../catalog/DisplayPrioritySettings.md)：6 处控件声明。
- [ExtraRuleSettings](../catalog/ExtraRuleSettings.md)：14 处控件声明。
- [HaloEditor](../catalog/HaloEditor.md)：5 处控件声明。
- [IconItemEditor](../catalog/IconItemEditor.md)：22 处控件声明。
- [ImageLibraryPicker](../catalog/ImageLibraryPicker.md)：6 处控件声明。
- [ImageReferenceEditor](../catalog/ImageReferenceEditor.md)：4 处控件声明。
- [InteractionShapeSettings](../catalog/InteractionShapeSettings.md)：15 处控件声明。
- [LabelAppearanceEditor](../catalog/LabelAppearanceEditor.md)：8 处控件声明。
- [LabelPlacementSettings](../catalog/LabelPlacementSettings.md)：4 处控件声明。
- [LabelSourceEditor](../catalog/LabelSourceEditor.md)：6 处控件声明。
- [NativeSymbolSettings](../catalog/NativeSymbolSettings.md)：7 处控件声明。
- [NewRenderRulePanel](../catalog/NewRenderRulePanel.md)：6 处控件声明。
- [PointSymbolEditor](../catalog/PointSymbolEditor.md)：21 处控件声明。
- [RenderFieldConditionsEditor](../catalog/RenderFieldConditionsEditor.md)：16 处控件声明。
- [RenderFormulaEditor](../catalog/RenderFormulaEditor.md)：26 处控件声明。
- [RenderRuleExtensionsEditor](../catalog/RenderRuleExtensionsEditor.md)：127 处控件声明。
- [RuleInteractionEditor](../catalog/RuleInteractionEditor.md)：2 处控件声明。
- [SymbolFormControls](../catalog/SymbolFormControls.md)：20 处控件声明。
- [UnifiedRuleExtensions](../catalog/UnifiedRuleExtensions.md)：2 处控件声明。
- [ValueMapColorEditor](../catalog/ValueMapColorEditor.md)：12 处控件声明。

## 首选与八邻候选补充

本轮源码候选增加已选方向的显式前移／后移和预览只读间距诊断。已有首选 X/Y、候选数组、模块覆写、稳定与隐藏字段继续使用 c27。首选法向偏移推导共同边界间距，切向只校正首选；0–8 CSS px／至多八槽位的目标点路径与显式自由坐标分开。见[完整练习](../../examples/08-primary-eight-neighbors.md)。
