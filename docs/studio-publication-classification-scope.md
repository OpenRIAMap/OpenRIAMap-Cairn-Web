# 综合蓝图 v1.4：实现边界与候选验证

基线 Web a875c0a11312f3540ecc920d2bf999d061ed71c3，Pipeline 086c63d30f4ae2320095d272127e3ca5290e46f9；均已重新 fetch main 核对。实施分支 codex/studio-publication-classification-20261214。

保留：普通再编辑框架、既有面板/按钮风格、绘图颜色/多部件内洞、卡片外壳、其他分类字段、rail-v2/TOJ、COS 正式源和独立快照镜像。覆盖：F01 高级设置 config 传参；F02–F04 来源闭包/精确 v48/修订与恢复；F05–F15 指定采集与定位修复；F16 完整分类树及同世界 ID 分类更新；F17 独立维护；F18 阶段性旧迁移退役。没有实施表单解耦、额外采集工作流、任意旧数据清理或线上写入。

候选 r174/c27 基于已保存的正式 r173/c27；前后端配置校验、配置 ZIP 往返和四世界 1064 记录校验通过，所有世界无 mounted error。维护手册同步候选，未改变当前公开正式配置。新配置的指定退役字段，历史原值继续保留。PFB.height/PLF.Connect 对应自身字段卡行作为悬空依赖一并移除，其余信息卡逻辑保持。

新增测试登记到既有模块与分片：studio-publication-followup 为纯代码断言；studio-publication-followup-browser-cdp/bidi 为同一实际 UI 场景的不同浏览器。coverage 增加两条来源，未知/共享规则变化继续 full；没有新增 shell 测试链或跳过既有回归。代码组、正常 prebuild/build、五组隔离 Chromium 和 Firefox 都沿原清单与最终汇总执行。实际最终结果见交付审计清单和 PR CI，未完成项不得记为通过。

本地已证实：真实 FieldCard 进入 array→items→ID 与继承编辑；铁路表单/方向/预填/退役字段；默认绘图/多部件内洞样式和图层定位/只读缓存；生产快照仅本地重放两次更新，v48 精确修复只命中第一轮。F17 本地计划涉及 1064 条业务记录、735 个位置变化，业务与媒体摘要保持。该回放的计划哈希不可作为生产授权使用。

部署与失败包恢复按 [分轮说明](studio-publication-classification-deployment.md)。旧铁路迁移最终退役有独立后续分支/源码包，只能在全量位置调整和镜像验收后应用。完整四函数包和源码由审计提交生成，展开目录、SHA-256 清单及部署步骤一起交付。
