# 第二梯度：完整控件与参数参考

[返回手册](../README.md)。先按第一梯度完成[要素设计](../02-feature-design.md)或[工作流设计](../03-workflow-design.md)，再在这里查参数。目标、范围、控件和测试必须对应。

本参考覆盖当前工作台实际实现的控件和模式分支，包括区域操作、锁定项、动态表格和高级设置；不把 schema 存在但 UI 不可写的项提升为新能力。版本／生产身份见[基线](../examples/verification/baseline.json)，具体浏览器范围见[演练记录](../examples/verification/README.md)。

- [工作区与文件](controls/01-workspace-and-files.md)
- [总体规则](controls/02-general-rules.md)
- [要素全局](controls/03-feature-global.md)
- [分类与字段](controls/04-classification-and-fields.md)
- [几何、显示、Label 与交互](controls/05-geometry-display-labels-interactions.md)
- [信息卡、搜索与结构](controls/06-cards-search-structures.md)
- [工作流](controls/07-workflows.md)
- [核验、验证器与实验室](controls/08-validation-and-lab.md)

## 查询方式与条目约定

每册先解释用途、入口、模式、参数语义与配套；末尾链接按实际组件整理的逐控件明细。控件明细保留真实读值、合法值、限制、禁用条件、分支、写入动作及帮助说明，支持核对不同模式。源码表达式仅用于精确追溯，普通编辑不修改这些文件。

“UI 读值／回退”不是新默认值规范：`??` 仅在 null／undefined 回退，`||` 还可能排除空串／0／false，`!== false` 的未设置行为与 `=== true` 不同。对空输入的写回规则看“动作”；`undefined` 通常表示省略，仍需按实际消费者确认。切换模式的动作可能重建配置并清除旧分支，不承诺所有输入保留。

控件条目列出：实际位置和源码、用途、类型／单位／约束、选项、读值与缺省、可见／锁定条件、写入动作及影响／验证。动态标签与表格的每行使用同一参数规则；真实选项来自当前候选、字段表、注册组件和世界，不以本次数据清单构造永久白名单。

[覆盖账本](control-coverage-ledger.md)按组件核对所有控件声明并链接细目；[能力矩阵](ui-capability-matrix.md)按任务索引。源码分支核对与浏览器用例覆盖分开记录，未实际点击每个组合不写成“全部浏览器通过”。历史契约条件分支仍注明边界。
