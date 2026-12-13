# CairnMap 配置维护与设计手册 v1.3

适用日期：2026-12-14。本轮 r174/c27／rail-v2 工作台、铁路采集与发布链修复候选，未标记为生产已生效。先确认 [配置身份](reference/identity.json) 和 [功能基线](functional-baseline.json)。

- [快速开始与版本确认](01-quick-start.md)
- [工作台与配置生效过程](02-runtime.md)
- [配置维护原则与风格](03-maintenance-style.md)
- [分类、字段与数据结构](04-fields-relations.md)
- [地图显示与交互](05-display.md)
- [信息卡、搜索与导航关联](06-cards-search-navigation.md)
- [采集与再编辑工作流](07-workflows.md)
- [按目标修改的实例教程](08-recipes.md)
- [核验、发布、排错与恢复](09-validation-release.md)
- [AI 与其他维护者接手规范](10-ai-handoff.md)
- [配置与能力参考表](11-reference.md)
- [手册维护规则与变更记录](12-upkeep.md)

第一次修改从 01、03、08 册开始；查字段用 11 册；AI 接手读 10 册。历史手册见 [原文档索引](../README.md)。本轮更新 Web、配置和 Pipeline，操作见[本轮分阶段部署说明](../studio-publication-classification-deployment.md)。目录调整采用新的独立一次性维护入口；旧版 docs/rail-v2-deployment.md 只作历史参考，不重跑旧铁路迁移。
