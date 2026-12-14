# 2026-12-15 TOJ、道路与临时工具退役候选

基础 Web 9d0cbc7 / Pipeline 0f4b680，正式配置 r174/c27、数据发布 59。实现范围：现有 TOJ 工作流配置 ID 组装及三页交互、近转角合法道路事件的 live-edge 连接、两套一次性迁移生产入口与权限退役、手册导航补齐。普通再编辑、其他采集/视效、镜像 FIFO、稳定 ID 四级目录发布计划保持。

配套配置候选 r175/c27，未激活。SCF 四包来自同一审计提交，部署后再移除两个专属开关和 Worker 精确前缀权限；不重跑迁移、不改业务数据。见[手册](../docs/configuration-maintenance/README.md)及[分阶段部署](../docs/turnout-road-retirement-deployment.md)。验证结果以 PR 和同轮交付记录为准。
