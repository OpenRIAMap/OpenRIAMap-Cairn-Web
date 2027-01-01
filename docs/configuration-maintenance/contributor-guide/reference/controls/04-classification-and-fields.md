# 分类与字段

要素设计顶部搜索回填四级分类，在合法上级或完整路径确认一次。字段默认四行，筛选仅作用于当前分组。选中后只保留这一份详情。地图实样与模拟样例分开。 [内嵌工作台](../../../embedded-studio.md)

[参考总目录](../README.md) · [覆盖账本](../control-coverage-ledger.md)


入口为要素设计分类树，逐级 Class → Kind → SKind → SKind2。分类值、显示名、nodeId 分开；已存在精确父节点也可能有有效几何，不能笼统认为只有叶分类可用。新建、读取、删除及几何／字段继承均用当前入口处理。

| 字段参数 | 合法模式／语义 | 关联维护 |
| --- | --- | --- |
| 字段名 key | 稳定业务键；名称 zh/en 只管显示 | 改 key 不自动改旧记录、工作流、卡片或路径 |
| 数据类型 | string、number、boolean、enum、json、reference、nested | reference 存关系值，不自动展开为原始对象；nested 需要结构声明 |
| 值数量 | 单值／多值 | 与 nested 内部 type=array 是不同层；STB.platforms 的结构数组不由外层“单值”字样单独判断 |
| 输入控件 | 当前字段允许的类型与格式组合 | 字段声明不会自动更改全部已有工作流控件 |
| 必填与 requiredWhen | 总是、字段等于／属于／存在等现有条件 | 条件使用有效字段；空／false／0 语义分别测 |
| 使用默认值 | 显式启用／关闭；值按字段和选项类型解析 | 无默认与默认 false／0 区分；不替代正式数据修复 |
| 空字符串 | omit 省略／preserve 保留 | 嵌套及消费者的空值处理另查 |
| 选项与选项保存值类型 | 文本／数字／布尔，表绑定／字段预填／本地值 | 标题不等于保存值；实时绑定不等于预填副本 |
| 显示格式 | plain、externalLink、boolean、json、date、当前版本 table／inheritanceTarget | 切换 inheritanceTarget 可能初始化或移除继承声明，检查读回 |
| 继承控制 | overridable、sealed、localOnly | 锁定不能文件绕过；父节点变动影响后代 |
| 场景 | 工作流输入／信息卡是否可用 | 改场景后检查现有引用，不自动重做消费者 |
| 已有数据检查 | 针对相应字段结构验证已挂载记录 | 配置核验与具体数据错误分别处理 |

### nested 子字段

结构编辑器逐层选择 object／array／标量，添加稳定键、类型、必填和数组 items。修改层类型可能重置本层结构；先检查旧记录。数组保存统一项结构，例如 `platforms:[{ID:"PLF_A"},{ID:"PLF_B"}]`，不造 ID1／ID2。新增层字段键受安全路径规则限制，不用原型链键。旧 JSON 模板和坐标格式控件仅在其实现条件下出现。

### 引用与 inheritanceTarget

原始关系仍保存字符串或结构中对应 ID。继承声明限制世界／分类范围，按匹配字段唯一精确匹配；粗搜索是帮助选择，不是凭模糊名字自动认关系。重复候选拒绝歧义；排除自身用于禁止自指，不代替其他范围核验。选择的投影字段进入虚拟继承视图，不能访问未声明投影或绕过循环检查。

`DPLID.color`、`platforms[*].ID.Name` 等路径只有在各层结构与投影声明合法时可读。原始值与继承虚拟视图不同；卡片等显式选择读值方式，其他消费者按其字段读取器规则执行。不要把展开缓存存回 ID 或把查看缓存当导出业务数据。缺失引用本地可能警告，正式审核发布前仍须修复。

新增／修改字段后联查采集输入、输出 assignment、编辑回填、卡片／Label／搜索及旧数据。按[要素路线](../../02-feature-design.md)完成测试和最小文件。


## 本区逐控件索引

- [CategoryCreationPanel](../catalog/CategoryCreationPanel.md)：14 处控件声明。
- [CategoryDeletionDialog](../catalog/CategoryDeletionDialog.md)：4 处控件声明。
- [CategoryFileControls](../catalog/CategoryFileControls.md)：5 处控件声明。
- [CategoryPathPicker](../catalog/CategoryPathPicker.md)：1 处控件声明。
- [FieldAdvancedSettings](../catalog/FieldAdvancedSettings.md)：23 处控件声明。
- [FieldPrefillDialog](../catalog/FieldPrefillDialog.md)：7 处控件声明。
- [NestedSchemaEditor](../catalog/NestedSchemaEditor.md)：19 处控件声明。
- [ValueOptionsEditor](../catalog/ValueOptionsEditor.md)：4 处控件声明。
