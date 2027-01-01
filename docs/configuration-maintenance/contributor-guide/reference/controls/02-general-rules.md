# 总体规则

总体规则的目录可收起，每次只编辑一节。世界改变顺序后核默认项、焦点、局部放弃与本节保存。 [内嵌工作台](../../../embedded-studio.md)

联合候选：关于和公告的[正文编辑器控件](../catalog/RichTextComponents.md)已补齐格式切换、光标输入、工具栏回显、链接、撤销重做及粘贴。旧机器盘点是历史快照；本轮补充见[更新账本](../updates/20261224-rich-text-symbol-auth.json)。

[参考总目录](../README.md) · [覆盖账本](../control-coverage-ledger.md)


“总体规则”各模块独立读取／编辑、核验、保存、放弃。模块条件由契约号和当前草稿状态控制；未保存不任意跨标签。普通要素／工作流投稿通常不改全局来源和权限。

| 模块 | 控件与参数作用 | 必须核对 |
| --- | --- | --- |
| 标题和标签页名 | 地图页与浏览器标签页分别设定 | 中英文与空值不混用 |
| 世界与地图 | 世界 ID／简称／编号／显示名、中心、投影、瓦片、绑定来源、逻辑 Zoom | 已注册投影；tileSize 等锁定项；世界与来源可能原子关联保存 |
| 图层按钮 | ID、名称、图标、颜色样式、尺寸、顺序、过滤、世界默认、互斥和联动 | 预览点击只模拟；状态存储键不是业务 ID |
| 数据仓库与来源 | 默认来源、选择方式、根 URL、媒体根、传输与 GitHub 元数据 | 正式数据身份不能跨源拼接；readerKind／schema 等只读 |
| 模块开关与接口 | 已存在模块 enabled/load、玩家接口、代理／直连 | 固定模块 ID；部分加载方式锁定；空接口／禁用不发请求 |
| 审核配置 | 公开同源端点和凭据引用名、审核显示规则 | 浏览器不保存服务端密钥；protocol/provider/serverReferences 按锁定保留 |
| 路径规划设置 | 已有算法速度、成本、距离、参与分类、铁路角色字段 | 只调现有参数，不发明新算法；配置效果和数据可达性分别测试 |
| 公告设置 | 独立编号、内容、显示条件和富文本 | 同编号/重复显示规则，链接安全格式 |
| 关于设置 | 结构化富文本与链接 | 不注入任意 HTML／CSS／JS |
| 外部层级设置 | 路径、高亮、点、顶层点、Label、头像及提示的层级 | 改动影响全图堆叠，不用它修局部颜色 |
| 其他应用设置 | 语言、搜索数／延迟、地图行为、工具栏、铁路共享角色、图片控制、审计默认、道路显示等 | 勾选态与缺省不同；高级内容随当前契约和现有值出现 |

GeneralParameterEditor 按当前对象的实际类型递归生成控件：布尔用开关；已有枚举用下拉；数字用数值输入；对象展开；数组按顺序增删。`undefined` 子项不展示，不能据此通过手写文件发明新参数。投影数组、固定模块集合不能任意增删。新增数组行可能复制首行结构后清空 ID／名称，须继续填写并核验。

[当前基线动态参数清单](../catalog/dynamic-application.md)逐路径列出实际基线、显示名、参数帮助与来源。它是核对快照而非可任意新增的全局 schema；专用编辑器优先于通用递归展示。

改任何全局项须获任务授权，完成该模块和整包核验，并在实验室真实世界检查；正常颜色投稿不应携带这类变化。


## 本区逐控件索引

- [AnnouncementsEditor](../catalog/AnnouncementsEditor.md)：8 处控件声明。
- [ApplicationWorldSelect](../catalog/ApplicationWorldSelect.md)：2 处控件声明。
- [ApplicationWorldsEditor](../catalog/ApplicationWorldsEditor.md)：12 处控件声明。
- [AuditSettingsEditor](../catalog/AuditSettingsEditor.md)：4 处控件声明。
- [GeneralParameterEditor](../catalog/GeneralParameterEditor.md)：11 处控件声明。
- [GeneralRulesEditor](../catalog/GeneralRulesEditor.md)：12 处控件声明。
- [LayerButtonsEditor](../catalog/LayerButtonsEditor.md)：22 处控件声明。
- [NavigationSettingsEditor](../catalog/NavigationSettingsEditor.md)：7 处控件声明。
- [ResourceGroupsEditor](../catalog/ResourceGroupsEditor.md)：19 处控件声明。
- [RichTextComponents](../catalog/RichTextComponents.md)：8 处控件声明。
