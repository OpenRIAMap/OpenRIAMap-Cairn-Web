# 点标签首选定位与八邻候选修复候选

基线：fresh origin/main `811000c6a5cc05402f737628467be20d7d3fe29a`（#114）。#112 仅作右侧紧贴的显示对照，不整站回退。

- 首选使用原 placement 与 X/Y 一次；其他方向从实际符号边界及首选净间距推导。仅真实点固定符号的非中心 aroundAnchor 自动路径使用本模型。
- 允许集合、顺序由配置控制，最多八项，边界距离 0–8 CSS px。失败隐藏，无中心／第二圈／强制回退。显式坐标、BUD 和线的定位语义保留。
- 点周边文字复用同一 HTML 度量，补齐气泡字号／内边距／换行，缓存按字体状态失效；已核验图片按摘要复用 alpha 外框。符号位置和尺寸保持；Leaflet 舍入的亚像素余数在文字层补回。
- 自身检查覆盖首次、候选复用、冻结和强制路径，去除混入的额外自身 6px 留白。外部碰撞策略保留。布局缓存不含绝对屏幕坐标，不清任何草稿、设置或有效离线快照。
- 工作台提供候选排序和只读间距诊断；不升级 c27，不新增隐藏字段、多方向覆写或预设。
- STA 原生候选另交，仅四条规则的本地候选／稳定性／碰撞模块差异；不随源码改变默认正式配置，不修改 BUD、SBP、图库、数据、Pipeline 或 SCF。

验证入口为现有 `test-label-placement-a1c30e09` 与 `station-layout-acceptance-v14`，扩充原有职责，清单统一登记，最终 full 结果见 PR。另用冻结的 r182／c27／四世界数据做实际原生包和真实站点验收。

[能力与练习](../docs/configuration-maintenance/contributor-guide/examples/08-primary-eight-neighbors.md) · [逐轮部署](../docs/point-label-eight-neighbor-deployment.md)。本文件描述候选，不宣称生产已部署或 COS 已发布。
