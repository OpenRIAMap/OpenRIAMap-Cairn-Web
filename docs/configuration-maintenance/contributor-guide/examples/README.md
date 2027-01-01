# 隔离教学示例

[两人修改与撤销练习](11-local-import.md)

[三页工作台与单条引用练习](10-embedded-studio.md) · 本地候选

- [练习 09：正文编辑与显式符号避让](09-rich-text-and-explicit-symbol.md)（联合候选；不发布试验正文）

[返回手册](../README.md) · [真实验证范围](verification/README.md)

这些原生文件来自 r175/c27 相同基线，使用当前标准分类／工作流导出器生成，均通过结构／语义核验与导入往返。**只用于本地教学副本，不是待运营者直接发布的生产更新包。** 示例的 HBG／HUI／handbook 字段与 ID 为教学对象，不表示正式数据已有这些对象。

| 案例 | 教程与文件 | 已验证 |
| --- | --- | --- |
| 01 局部线宽 | [操作](01-line-width.md)、[单分类包](native/01-line-width.cairn-category.zip) | 实际 UI 改 3→4，显示验证器截图，核验／保存／标准导出，导出语义仅该字段差异 |
| 02 新增分类与采集／再编辑 | [操作](02-new-category-and-workflow.md)、[Class 树](native/02-new-class.cairn-category.zip)、[工作流](native/02-new-class.workflow.json) | 原生新建／完整核验、两文件导入；实际浏览器候选／信息页／样例几何输出；内核路由／回填／修改保持 |
| 03 给既有工作流增加字段 | [操作](03-existing-field.md)、[TPT 完整 Class 树](native/03-existing-field.cairn-category.zip)、[工作流](native/03-existing-field.workflow.json) | 分类两输出范围供值、控件与 assignment、原生往返、实际浏览器输出及该输出的编辑回填／未改字段保持 |
| 04 共享模板下的局部覆盖 | [操作](04-local-override.md)、[单分类包](native/04-local-template-override.cairn-category.zip) | 本地 Label 文本覆盖，完整引擎保持、导入与核验 |
| 05 声明继承取色与回退 | [操作](05-inheritance-color.md)、[单分类包](native/05-inheritance-fallback.cairn-category.zip) | 原生投影读色且原始 ID 不变；实际验证器缺引用时取显式回退色 |
| 06 不能表达的需求 | [处理范例](06-capability-gap.md) | 不生成虚构配置文件 |
| 07 预览切换与固定符号 | [操作](07-rule-preview-and-fixed-symbol.md) | 真实命中与跨规则状态由新增回归覆盖；UI 人工复验和浏览器测量分别留证，不修改历史原生教学包 |
| 08 首选与八邻贴边 | [操作](08-primary-eight-neighbors.md) | 实际气泡／八方向边界、逐向阻挡、全阻挡隐藏；实际正式配置候选另交，不更改历史教学包 |

原生分类包的 ZIP 是当前导入格式，不是新的投稿协议。工作流 JSON 独立；实验室完整候选仅为本次本地测试中间产物，不作为上述最小交付的一部分。`02-local-records.json` 为输出对照记录，含说明包装，不可当标准传递包上传。

图 01／05 实际用了显示验证器；图 02 用构造点几何完成运行器预览。原生内核完成捕获结果、路由与回填检查，不把它说成所有浏览器主地图绘图／再编辑都已测试。实验室真实数据读取受本地网络／来源失败限制，见记录。
