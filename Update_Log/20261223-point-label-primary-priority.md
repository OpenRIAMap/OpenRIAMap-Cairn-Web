# 通用点标签首选优先与候选回退修复候选

来源main：`e5424589710ad9df46245d9994daff38f9e4a15b`（#115）。仅修复真实Point固定符号、非center、aroundAnchor自动方向路径的执行顺序；不改变正式配置或业务数据。

- 标签位置及其X/Y为独立首选，先接受完整约束检查；失败后才按配置顺序检查去重备选。首选不必在数组中，总预算最多八个不重复位置；无合法位置隐藏。
- 旧候选／滞回不得抢占首选或更早备选；拖动冻结保留，移动／缩放结束重算。相关内存选位缓存用新契约身份隔离，不清持久化数据。
- 保留#115实际文字／符号度量、边界间距、自身图标避让和亚像素修正。BUD原锚点／偏移／显隐及线显示保持；符合模型的BUD真实Point使用同一通用顺序。
- 工作台说明首选与备选分工，只读展示实际执行顺序和首选失败原因，不写隐藏字段或静默重排模板。

定位单测和既有组合浏览器入口扩展原配置N在前、缓存恢复E、八方向、显式空集、去重、预算、视口与自身阻挡断言；不新增历史长链。当前阶段为候选，最终本地／CI及生产验收范围分别记录在交付报告。

[部署步骤](../docs/point-label-primary-priority-deployment.md) · [显示说明](../docs/configuration-maintenance/05-display.md)。c27／COS保持，无配置包或SCF变更。

## 生产收尾补记

记录日期：2026-12-23。本文补充已经核验的生产事实，并纠正手册总入口残留的旧候选摘要；本次仅改文档，不改程序、正式配置、发布模式或站内公告。

### 已核验的生产状态

| 对象 | 本轮收尾结果 |
| --- | --- |
| Web | [#116](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Web/pull/116) 已合并并部署 |
| 实际合并提交／正式域名提交 | `1f2b7edfe76798a30b6c079a064cd0e5ee5b1b50`，完全一致 |
| Production 部署 | `dpl_H66tArtYEaazzBH7TnNfAPC6LVuN`；环境为 production，随机 nonce 回显通过 |
| 正式配置 | **COS r183／c27**，`config-508462d2-e351-4dfc-a28e-533fcbde85f8` |
| 配置正文 SHA-256 | `4cbd383a31d55d1f040aab3b7d8d9dae5a9630ba2465ea5caa783a923b105b07` |
| 配置 manifest SHA-256 | `c67ec5168c3f20440b025bbd022f71e4f6178aafdcbc766962f27d3a23b44dfb` |
| 图库身份 | `b70f477c860543f6a43d16848b48e4d7ad4a9f8868eed8ca935d037fa2dbe7d3`，保持 |

正式域名部署身份、首页入口脚本及 COS 配置正文摘要已分别核对。用户已完成配置发布与界面验收；HTTP 身份／脚本检查不冒充新增浏览器视觉测试。本记录是本轮收尾快照，不是对未来部署和配置身份的永久断言。

### 当前行为与配置范围

- #116 恢复真实点固定符号自动贴邻路径的独立首选优先：先检查标签位置及其原 X/Y；失败后才按配置顺序尝试其余允许备选，去重后最多八个位置，全部失败隐藏。原样 N 在前的配置也能先尝试有效的 E 首选。
- r183 配置与此前交付候选逐值一致，仅服务端 revision 从 182 升为 183。STA 四条规则保持 E／X10／Y0，候选为 `E → NE → SE → N → S → NW → SW → W`，`keepPreviousCandidate=false`，失败策略为 `hide`；普通／换乘图源及尺寸保持。空旷区域在 #116 后本就优先 E，因此发布该包不一定产生明显视觉变化。
- **BUD 原锚点、原偏移和原显隐均保留，没有执行旧候选的 BUD 改锚点方案。** SBP 已有调整、点自身图标避让和线显示保持；r183 未额外修改 BUD、SBP、共享模板、工作流或其他配置。
- 草稿、用户设置、有效离线快照及原有权限／队列规则保持。此轮未核验或触发 Web 静态副本与 GitHub Data 镜像，不据此宣称它们均已同步 r183；原生产核验门禁继续生效。

### 文档说明与历史记录

本次修正[维护手册总入口](../docs/configuration-maintenance/README.md)，明确当前 BUD 保持项并增加本记录入口。相关内置控件帮助、[显示章节](../docs/configuration-maintenance/05-display.md)、教程及[首选／备选练习](../docs/configuration-maintenance/contributor-guide/examples/08-primary-eight-neighbors.md)已随 #116 更新；源码日志不会自动成为站内公告，本次不修改公告配置。

以下历史文件保留原文、日期和候选范围，不回写为生产已部署，也不批量改写旧 r/c 身份：

- [通用标签定位与 BUD 几何锚点历史候选记录](20261223-label-placement-geometry.md)及其[历史部署说明](../docs/label-placement-geometry-deployment.md)。BUD 改锚点／合包设想已经被后续决定替代。
- [点标签首选定位与八邻候选记录](20261223-point-label-eight-neighbors.md)。
- [通用点标签首选优先源码候选记录](20261223-point-label-primary-priority.md)及其[部署说明](../docs/point-label-primary-priority-deployment.md)。生成时的候选状态与本文后续生产结果分别记录。

Data 增量镜像、多方向独立覆写／可复用预设、长期回收、压缩、Worker 与图库分层继续暂缓；传送及本地导航包沿原蓝图暂缓，本地导航包留 Core 更新；COS 流量监测与防刷仍为原公测前待办。本次不新增实现或调整排期。
