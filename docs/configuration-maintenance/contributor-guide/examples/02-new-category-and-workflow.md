# 02：新增可采集、可回填的教学分类

[示例目录](README.md) · [要素路线](../02-feature-design.md) · [工作流路线](../03-workflow-design.md)

教学 Class 为 HBG、点几何。字段 Name 必填；handbookNote 可选 string、handbookEnabled 可选 boolean、handbookScore 可选 number；elevation 用于所复制模板的既有高度绑定。不要照抄 HBG 作为生产分类。

## 在工作台内制作

1. 分类树不选择父级，新增分类：代码 HBG、名称“手册教学点（非生产）”，初始化选纯空白、几何点。输入原件只作基线。独立新建控件入口的浏览器演练用 HUI 以免覆盖 HBG，见[截图](verification/09-new-category-create.png)。
2. 为上述字段设置类型、单值、输入、必填和名称；保留默认点显示／Label。分类本身保存不代表可采集。
3. 工作流以“标准地标”三页方案作独立模板，改唯一 ID／名称及输出分类组为 HBG。仅保留适用的系统分类、Name、ID 简称、数据集／标签扩展；添加说明、布尔和数字输入。删除旧业务赋值时同步检查，保留高度绑定所需字段。
4. 输出按当前受控表达式：Name←B；ID←`join("_",WorldPrefix+Class,H)`；handbookNote←N；handbookEnabled←E；handbookScore←S。E 默认 false，S 默认 0；这不是通用生产 ID 政策。
5. 启用编辑，显式编辑范围为 HBG。三个页面为填写人、信息、几何，一输出且几何页绑定明确；直接 slot assignment 自动建立可逆回填。
6. 将方案加入目标世界的现有快捷清单并核对顺序。快捷入口不在分类包内，要向运营者单列。
7. 完整核验后分别导出[Class 树](native/02-new-class.cairn-category.zip)与[独立工作流](native/02-new-class.workflow.json)。先导分类树，再导工作流；按世界补入快捷入口。不要交一个新增空 Class 就宣称可用。

## 本轮实际验证

浏览器导入完整隔离测试候选、核验保存、读取 HBG 及其工作流；真实填写人和信息页选择分类、名称、简称、说明，使用运行器提供的“预览样例几何”，生成 `ZHBG_DEMO` 并正确保留 false／0。独立工作流经原界面核验／保存，重新读取后导出。

原生内核检查：创建输出 → findEditingWorkflow 命中本工作流 → hydrateWorkflowEdit 回填 → 修改说明后重新组装；ID、false、0 均保留。输出对照见[教学记录](native/02-local-records.json)，完整范围见[核验报告](verification/native-examples.json)。

![实际运行器输出](verification/06-workflow-output.png)

这些测试不等于全部主地图自由绘图、所有浏览器或密集世界都通过；实验室正式数据在本机来源读取失败，未将该部分写成通过。
