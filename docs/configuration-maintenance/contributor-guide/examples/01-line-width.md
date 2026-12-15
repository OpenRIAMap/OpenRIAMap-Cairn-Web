# 01：只改一条实际生效规则的线宽

[示例目录](README.md) · [要素设计路线](../02-feature-design.md)

输入为相同基线，目标 ROD/NOM 的线预制第三条完整规则（Zoom 7～8）。保持颜色、透明度、Label、条件、交互、几何及其他规则。

1. 要素设计选 Class=ROD、Kind=NOM，点“读取分类”。这一级未指定唯一几何，所以实际入口是“线预制（下级可继承）”。
2. 展开“渲染规则 3 · 7 ≤ Zoom ≤ 8”，在“显示效果 → 描边粗细”把 3 改为 4。
3. 验证器用单线样例、规则 Zoom 7；改前后比较线宽。样例无 Level 时不会命中 Level≥0／<0 的专用分支，不要误改专用分支后以为没有效果。
4. “核验 → 保存”，确认仅保存到本机；“全局核验”。本次挂载记录 0、完整核验通过并有 100 项既有提示，不宣称正式数据全部通过。
5. 分类导出范围选“当前具体分类”，导出；同基线副本导入并重新核验。

实际浏览器导出的节点与来源语义差异仅 `/geometryProfiles/LineString/zoomPriority/rules/2/style/weight:3→4`，见[差异](verification/visual-diff.json)。可练习用[标准单分类文件](native/01-line-width.cairn-category.zip)。

![修改前](verification/01-line-width-before.png)
![修改后](verification/02-line-width-after.png)

只证明上述规则和样例，未覆盖所有道路世界、真实 Level 分支及所有密集视野。要把这一修改用于其他目标，重新定位实际规则并补测。
