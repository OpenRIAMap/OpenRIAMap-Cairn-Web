# 要素全局

[参考总目录](../README.md) · [覆盖账本](../control-coverage-ledger.md)


在“要素设计 → 要素全局设置”读取相应模块草稿。引擎设置／逻辑模板、密度组、查表、资源组等共享定义会影响多个分类，先搜索引用再改，不为局部目标修改全局。

| 区域 | 参数与含义 | 边界／测试 |
| --- | --- | --- |
| 逻辑模板注册 | 稳定 ID、名称、模块及默认逻辑，供规则绑定和覆盖 | 删除／改 ID 前查全部使用者；同 ID 内容冲突不能靠分类包自动覆盖 |
| 屏幕门槛／碰撞默认 | 屏幕尺寸、候选、角色、稳定性、密度预算、方向和间距 | Zoom、像素与世界单位不同；密集视野实测，不能只看单样例 |
| 密度组 | 组 ID、名称、格网及预算、共享碰撞身份／顺序 | Label 与符号预算各自作用；0、空值和默认上限以各控件回写为准 |
| 引擎交互／Halo 默认 | 继承默认符号／颜色／宽度、各交互状态 | 局部规则覆盖优先；不要改变未指定状态 |
| 对照／字典表 | 表 ID、用途、名称和值类型、行显示名／保存值、元数据 | 系统表用途与身份锁定；绑定者同步，预填者独立 |
| 世界资源组 | 图标／图片／资源按世界和组选择 | 资源 URL／内部图片库来源显式区分；不能从地址前缀猜来源 |

表格行顺序可能影响匹配、去重首／末胜出和默认选择；移动、复制、删除后重新核验所有引用。命名字段不是实际保存值；布尔 false、数字 0 不应当作无值过滤。

分类文件会声明其需要的渲染／字段依赖，但全局模板和密度组不保证在接收端创建／覆盖。若需共享定义变化，先评估合法本地覆盖，再列运营者补录步骤或说明完整包必要性。核验／保存后重新回读共享消费者并执行显示验证器和实验室。


## 本区逐控件索引

- [C19RegistryEditors](../catalog/C19RegistryEditors.md)：24 处控件声明。
- [EngineSettingsWorkspace](../catalog/EngineSettingsWorkspace.md)：4 处控件声明。
- [LookupTablesEditor](../catalog/LookupTablesEditor.md)：19 处控件声明。
- [LookupTablesWorkspace](../catalog/LookupTablesWorkspace.md)：3 处控件声明。
- [OrderedDensityEditor](../catalog/OrderedDensityEditor.md)：2 处控件声明。
- [TableDefinitionEditor](../catalog/TableDefinitionEditor.md)：6 处控件声明。
- [TableOptionsEditor](../catalog/TableOptionsEditor.md)：7 处控件声明。
