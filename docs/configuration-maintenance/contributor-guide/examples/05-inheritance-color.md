# 05：继承路径取色与显式回退

[示例目录](README.md) · [字段参考](../reference/controls/04-classification-and-fields.md)

当前 STA.DPLID 是字符串，格式为 inheritanceTarget，范围 RIL/DPL、匹配 ID，投影 ID／Name／color。STA 点规则的填色从合法路径 `DPLID.color` 读取，原始 DPLID 保持字符串。

本例仅修改规则 Zoom 4～7 的点形填色回退为 `#22c55e`，用于清楚观察无目标情况下的消费；正常有效目标仍读取目标 color。使用[单分类包](native/05-inheritance-fallback.cairn-category.zip)，不是数据迁移。

浏览器实际导入该文件，在显示验证器缺少真实 DPL 的构造样例上读到绿色填充，保存与核验通过。[记录](verification/inheritance-browser.json)中的实际 SVG g 填色为 #22c55e。

原生关系快照另用明确的教学 STA→DPL ID 关系检查：raw DPLID 仍为 HANDBOOK_DPL，inherited `DPLID.color` 为 #ef4444，源记录 JSON 未改变。正式数据未创建这些 ID。

![验证器缺引用回退](verification/08-inheritance-fallback.png)

验证器回退正常不代表正式引用缺失可以发布；真实数据中的缺失引用仍需修复。不要把继承展开缓存写回关系 ID。
