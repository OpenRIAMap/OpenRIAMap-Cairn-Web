# 传送目标 ID、道岔折叠与 STA 候选

基于 freshly fetched main edd7ebc80e52c88010d0e29ee52ed965a2ccac2c（Web #108），配套 Pipeline 基线 f775fb93931eb76cefaa14aee23d47bdae1cc1b4。

TGTWarp 严格按 WRP.ID 解析与核验，保留 I2D 查询；人工道岔模块默认收起，按行程重置；加入两份原 PNG 并由既有图库索引枚举。共享核验器更新为 cairnmap-c27-production-5，契约保持 c27。

配置候选及四世界传送／STA 标准包由原生导出器生成，使用正式 OID 原记录摘要。已验证原生往返、真实 Pipeline 分阶段计划和 Edge／Firefox 的再编辑、机场道岔行程及显示验证器。数据与配置需由运营者依序审核发布；本 PR 不代表生产已激活。

[分轮部署](../docs/teleport-id-sta-deployment.md)。两梯度教程和 12 分册相关章节同步；未增加控件或参数，因此现有参考控件账本保持。

逐包后台审核按实际 OID 写入／删除所涉世界限定传送检查，避免其他世界尚存旧键误挡审核；最终发布继续核验全世界。范围由实际计划推导，核心核验器拒绝遗漏受影响世界的范围。
