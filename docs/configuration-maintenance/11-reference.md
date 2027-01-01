# 配置与能力参考表

[导入与协作](local-import.md) · 完整模式或空闲快捷模式打开导入，接收与启动分别确认。第二份材料可替换或按对象核对后带回首稿。

[返回总目录](README.md)

参考资料来自本轮验证的完整候选，未激活。生成器使用和运行时相同的有效字段、几何、卡片、编辑路由及快捷工作流解析器，避免只列本地直接字段而漏掉继承。表中没有入口的项目须按需求判断，不能全部标成“不适用”。

- [身份与契约能力](reference/identity.json)：包、项目、r/c、配置 JSON SHA，以及实际支持的契约集合。
- [当前分类树](reference/classification-tree.txt)：真实保存路径和启用几何，纯文本适合离线检索。
- [分类配套能力表](reference/coverage-matrix.md)：有效字段数、卡片、再编辑和各世界快捷入口计数。
- [有效字段字典](reference/effective-fields.json)：每分类有效字段、嵌套结构、引用／投影声明、卡片和入口详情。
- [工作流索引](reference/workflow-index.json)：稳定 ID、用途、模式、编辑范围、输出分类和几何。
- [实际配置片段](examples/README.md)：从候选提取的 nested、inheritanceTarget 和通用胶囊定义。

错误层次须区分：配置静态错误在全局报告中有 config 路径；记录引用错误形如 reference-missing／ambiguous／cycle；铁路业务记录错误使用 rail-v2-*，退役字段为 rail-retired-reference；两套旧维护命令目前仅返回 rail-migration-retired / layout-maintenance-retired。历史临时维护报告里的程序摘要与授权错误只用于追溯，不再重新开启工具。正常发布的缺失与歧义、基线变化和恢复状态仍须分别处理。

源码导航：

| 责任 | 入口 |
| --- | --- |
| 契约与完整类型 | [contract](../../src/configStudio/contract.ts)、[types](../../src/configStudio/types.ts) |
| 精确引用、虚拟读值 | [featureRelations](../../src/configStudio/featureRelations.ts) |
| 胶囊集合 | [capsuleCollection](../../src/configStudio/capsuleCollection.ts) |
| c27 首末名称去重 | [capsuleDeduplication](../../src/configStudio/capsuleDeduplication.ts) |
| 铁路主关系与记录核验 | [railModelValidation](../../src/configStudio/railModelValidation.ts) |
| 有向道岔端口／策略 | [railTurnouts](../../src/core/project/railTurnouts.ts) |
| ID 批量事务 | [idBatchTransaction](../../src/configStudio/idBatchTransaction.ts) |
| c27 独立采集 | [IntegratedRailCapture](../../src/components/Mapping/Workflow/IntegratedRailCapture.tsx)、[railCaptureDefinition](../../src/configStudio/railCaptureDefinition.ts) |
| c26 一体工作流兼容 | [IntegratedRailWorkflowV2](../../src/components/Mapping/Workflow/IntegratedRailWorkflowV2.tsx) |
| 迁移纯计划 | [railwayMigration](../../src/configStudio/railwayMigration.ts) |

当前 VirtualTransfer 不创建导航边；高细节矢量瓦片架构不属于本轮。文档不把规划能力写成可用设置。
