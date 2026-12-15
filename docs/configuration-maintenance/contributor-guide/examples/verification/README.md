# 本轮验证记录与适用范围

[示例目录](../README.md) · 2026-12-16，Asia/Shanghai。

| 层次 | 本次结果 | 证据 |
| --- | --- | --- |
| 正式基线只读核对 | Web／业务指针 r175/c27 一致，配置摘要匹配；未修改生产 | [baseline.json](baseline.json) |
| 原生结构／语义与组件往返 | 13 个检查记录通过；分类、Class 树和工作流分别往返，继承投影与原始 ID 保持 | [native-examples.json](native-examples.json) |
| 视效浏览器演练 | 实际输入3→4、预览线宽变化、核验保存／导出；业务差异仅一个 weight | [visual-case.json](visual-case.json)、[visual-diff.json](visual-diff.json) |
| 工作流浏览器演练 | 真实信息页与分类选择、样例点输出、false／0、核验保存并重新读取导出 | [范围清单](browser-scope.json)、[输出截图](06-workflow-output.png) |
| 既有工作流新增字段 | 实际信息页与样例几何输出，新字段供值；其原生编辑路由和回填只改说明、保持其余字段 | [浏览器记录](existing-field-browser.json)、[回填核对](existing-field-backfill.json) |
| 新建分类 UI | HUI 空白点分类由真实代码／名称／初始化入口创建草稿 | [category-creation-browser.json](category-creation-browser.json) |
| 继承回退浏览器演练 | STA 声明取色样例缺目标时实际 SVG 填充 #22c55e | [inheritance-browser.json](inheritance-browser.json) |
| 实验室 | 完整候选能加入实验室独立版本池；本机 zth 正式 release-set 读取 Failed to fetch | 未将真实数据、主地图自由绘制／再编辑场景写成通过 |

浏览器为独立本地 Edge 159 会话，使用当前 main 源码和正式配置副本。文件读写仅在本地；标准确认框用于批准本地保存，无正式上传、SCF 或真实数据更改。测试自动化的选择器／确认框处理问题已在本地修正重跑，不涉及产品代码修改。

完整核验基线有 100 项提示，案例保留该基线警告，没有删诊断来制造“零问题”。挂载记录 0 的全局核验不能证明全部正式数据通过。编辑路由／回填／修改保持由当前原生内核实际执行；浏览器运行器使用其已有样例几何，不冒充主地图自由绘图。

控件参考采用 UI 实现／动态渲染器／消费者对照，详见[覆盖账本](../../reference/control-coverage-ledger.md)；不宣称每个参数组合、所有世界与全部浏览器都已实测。后续实际投稿仍须对自己的目标、数据和修改范围按[测试册](../../04-validation.md)补测。
