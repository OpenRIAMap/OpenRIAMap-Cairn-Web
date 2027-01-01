# CairnMap 配置维护与设计手册 v1.6

[本地固定包、九个子入口与独立组装](package-rehearsal.md) · 历史试接与现行演练分开存证。

[取消、同步与异步调用及 36 项最小装配](operation-results.md) · 本地候选

[导入与协作](local-import.md) · 完整模式或空闲快捷模式打开导入，接收与启动分别确认。第二份材料可替换或按对象核对后带回首稿。

[内嵌工作台操作与恢复](embedded-studio.md) · 本地候选，保留旧版入口

[找回原检查、发布进度和镜像读取记录](review-observation.md) · 联验候选

2026-12-31 [S6.4 从正式原生数据切回浏览成品](s13-iii.md#核对切回浏览成品) · Web 修复候选，待上线验收

[工作段Ⅱ上传锁、镜像回执和成品核验](s43-simplified.md) · 本地候选，未部署

[一体版正式校验与回读](integrated.md) · S11-5B 阶段Ⅰ候选，未切换线上配置

2026-12-29 [S13-Ⅳ 成品性能和回退](s13-iv.md) · 仅本地候选

2026-12-29 [S13-Ⅲ 浏览成品、编辑保护与发布进度](s13-iii.md) · 仅本地候选

2026-12-29 [S13-Ⅱ 工作台、视效套件、综合联程与审计](s13-ii.md) · c28 仅本地候选

2026-12-27 [S11-4 RIA 本地试接、核验与回退](ria-trial.md) · 仅限离线候选

2026-12-27 [S11-3 固定版本、受控接收与回退](core-fixed.md) · 本地内部候选

2026-12-27 [Web 内的独立 Core 候选与检查](core-isolation.md) · S11-2 本地候选

2026-12-27 [内部候选的升级、独立填表与旧材料恢复](core-internal.md) · 本地候选

2026-12-25 [上传锁、网络诊断与性能、Data 增量镜像及语言维护](pre-core-v11.md) · 本地候选

2026-12-24 预览展示候选：标签诊断移到画布下方并默认折叠，支持鼠标／键盘展开；定位、候选、避让和 c27／COS 保持。[部署与验收](../preview-diagnostic-layout-deployment.md)。本项基于已合并 #118，不要求上传尚未发布的 STA 配置包；前轮配置发布继续按原说明执行。

2026-12-24 联合源码候选：关于／公告编辑器、显式符号避让与 STA 最小包、登录反馈和地图搜索框底色见[逐轮部署说明](../rich-text-symbol-auth-deployment.md)。沿用 c27／COS，权限和公告登录判断保持；这是候选说明，不改写下方历史生产收尾快照。

截至 2026-12-23，本轮已核验生产收尾：Web [#116](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Web/pull/116) 已部署，正式配置为 **COS r183／c27**。**BUD 保留原锚点、原偏移和原显隐，不执行旧候选中的 BUD 锚点修改或 SBP＋BUD 合包方案。** 当前状态、STA 配置发布和验收范围见[本轮生产收尾记录](../../Update_Log/20261223-point-label-primary-priority.md#生产收尾补记)。这是本轮核验快照，历史参考身份仍按原日期保留。

通用 C／偏移和布局缓存修复的[历史候选部署说明](../label-placement-geometry-deployment.md)完整保留，其中 BUD 改锚点及合包设想已被后续决定替代，不作为当前执行指引；旧文中的“STA 配置不改”也仅代表当时范围，当前 STA 状态以本轮收尾记录为准。

此前基于 COS r181/c27 的 SBP／STA 布局、工作台预览／发布反馈、PWA 与代码缓存及玩家定位候选见[历史逐轮部署说明](../station-layout-offline-v14-deployment.md)。配置采用最小 SBP 单分类包，STA 的现有路局与换乘尺寸保留。候选验证与生产激活分别记录；下方历史参考基线不改写为已部署状态。

适用说明：技术手册继续以已核对的 r175/c27 为正式基线；本轮 r176/c27 候选及 cairnmap-c27-production-5 源码的切换见[部署说明](../teleport-id-sta-deployment.md)。候选验证不代表生产激活。历史[普通作者基线](contributor-guide/examples/verification/baseline.json)、[配置参考身份](reference/identity.json)和[功能生成记录](functional-baseline.json)保留原检验范围。

普通作者／个人 AI 优先从[配置工作台使用与配置投稿手册](contributor-guide/README.md)进入：[要素设计](contributor-guide/02-feature-design.md)、[工作流设计](contributor-guide/03-workflow-design.md)、[完整控件参考](contributor-guide/reference/README.md)、[预先提示词](contributor-guide/06-ai-instructions.md)。以下 12 分册继续作为技术定义和运营维护的权威入口。

交易点贡献者与采集 AI 可直接查阅 [TRP 数据格式与采集说明](data-collection/trp.md)，其中列出字段、交易／展示条目、物品简介与图片、实际显示、配置及源码位置、采集提示词和标准包验证步骤。说明随相关 TRP 数据格式与显示逻辑同步维护，适用身份在正文中记录。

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

第一次修改从 01、03、08 册开始；查字段用 11 册；AI 接手读 10 册。历史手册见 [原文档索引](../README.md)。上一轮 TOJ／道路／退役更新追溯见[历史部署说明](../turnout-road-retirement-deployment.md)和[更新索引](../../Update_Log/README.md)。铁路迁移与目录调拨均已完成；本轮删除两套一次性工具，历史维护说明仅供追溯，不重跑。

本轮 COS 配置、图库及跨网导航候选的开关、四个 SCF、权限、初始化和逐项验收见[逐轮部署说明](../configuration-gallery-cross-network-deployment.md)。候选测试结果与正式部署状态分别记录。

COS 配置与图库直连、Web 部署副本切换及设置整理见[本轮部署和验收说明](../cos-project-assets-direct-read-deployment.md)。
