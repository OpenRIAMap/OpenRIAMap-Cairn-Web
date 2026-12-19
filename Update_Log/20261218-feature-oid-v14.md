# 2026-12-18 要素 OID 与世界缓存 v1.4 候选

Web 基线为 `6d0ce9bb5455461714f4f3a122d9bef8c45e4427`。本轮沿用 c27，校验器版本为 `cairnmap-c27-production-3`。

- 业务 ID 的组装、引用、编辑和批量改名继续使用现有流程。正式数据使用 OID 识别同一要素。临时挂载和标准包校验可以按业务 ID 提示替换，正式发号与目标复核由 Pipeline 执行。详见[字段与关系](../docs/configuration-maintenance/04-fields-relations.md)及[核验与发布](../docs/configuration-maintenance/09-validation-release.md)。
- 世界缓存迁移到 IndexedDB，保留可用的旧缓存直到新副本提交，按来源核验并回收旧版本，离线快照共用世界载荷。隔离 Firefox 验收覆盖连续换版、写入中断、离线重开以及草稿与用户设置保留。
- [投稿手册](../docs/configuration-maintenance/contributor-guide/README.md)同步 OID 字段读取、工作流组装和旧待办重新生成的说明。配置和工作流入口沿用当前发布版本。
