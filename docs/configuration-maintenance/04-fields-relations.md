# 分类、字段与数据结构

要素设计顶部搜索回填四级分类，在合法上级或完整路径确认一次。字段默认四行，筛选仅作用于当前分组。选中后只保留这一份详情。地图实样与模拟样例分开。 [内嵌工作台操作与恢复](embedded-studio.md)。

[返回总目录](README.md)

分类使用 Class／Kind／SKind／SKind2 的真实保存值，工作台可显示友好名称。字段类型与 cardinality 分开：一个嵌套体字段保存单一 object 或 array 容器，容器的数组项结构由 valueSchema.items 定义；不要把 array 容器又标为 multiple 从而得到双重数组。

字段必填、条件必填、允许值和工作流预填是不同约束。false 和 0 是有效值，不可用真假判断代替“未设置”。当前契约不允许随意恢复旧版字段默认值设计，输入默认由合法控件／工作流声明承担。tags 用于标准可检索标签，extensions 用于明确命名空间的扩展；保留未涉及的未知扩展，不把中文提示写入正式字段。

c26 的继承目标由 targetScope、matchField、displayField、fields 和可选 excludeSelf 明确声明。真实记录仍保存字符串，如 PLF.staID='STA_A'。目标在同世界、指定分类中唯一解析；只选择 Name、DPLID.color 等实际需要的投影。字段读取路径可用 `lines[*].ID.Name`，原始 `lines[0].ID` 始终仍是字符串。数组项共用同一套 ID 子字段定义，无须建立 ID1、ID2。

读取模式可明确选原始、继承或自动视图。缺失引用允许警告后本地保存，审核发布前仍需修复；重复 ID、歧义、错误类型和实际展开循环不能凭警告放行。双向业务引用本身不必然等于展开循环；有限标量投影与递归展开相互指向不同。不要用自由文本搜索替代引用声明。

本轮 RIL 主关系为 STB/SBP.platforms→PLF、PLF.staID→STA、PLF.lines[*].ID→RLE、PFB.staID→STA、STA.DPLID→DPL及STA.DPLALL[*].ID→DPL。DPLID只选主线取色，DPLALL保留有序的全部展示线列表；两者独立，不自动互相覆盖。已有数据只有明确有效DPLID时可提出单项DPLALL维护差异，不能凭名称、色号或空间猜全接入线。PFB 经 STA.DPLID 取色，自身颜色只有显式回退用途。DPL 不保存 direction，RLE 不再用 direction=3 表达展示。新模型退役 STA.platforms／PFBID／旧站体回指、STB/SBP 的 Stations 等兼容回指及已证明替代的 PFB.LineID；历史文件不改写。

STB.VirtualTransfer 可指向另一个 STB 或 SBP，粗搜索排除自身；本轮仅字段、卡片／继承声明和再编辑接入，不产生换乘边，也不加入一体采集表单。具体结构示例见 [examples](examples/README.md)。

单要素JSON的“查看缓存”是只读切换：从当前要素已绑定的继承快照，按声明选择的字段逐级展开，不输出目标全部未声明字段，也不重新下载全世界数据。缓存模式（含正在读取或失败）禁用复制与下载；再次关闭恢复原导出文本。原ID字符串、坐标精度、false、0和未知字段保持；快照失效或缺少目标时明确提示，不能把缓存投影作为标准包导出。


本轮字段卡片恢复向高级设置传递完整配置：在“记录校验与字段格式”中编辑嵌套结构、数组 items 的子字段及其继承目标。`STB.platforms` 的“单值”表示保存一个数组容器，容器的 valueSchema.type=array，允许多个 `{ID:...}` 项；不能为获得多站台而改成多个数组容器。`STA.DPLID` 保持 string、原始保存 ID，继承目标声明提供按配置选定的虚拟字段。

新增可选 `STA.bureau`。专有车站采集从同一个最终路局代码输入保存它并组装 ID；不回填历史业务数据。`PFB.height`、`PLF.Connect` 和 `PLF.lines[*].NextOT` 不再为新记录采集输出。历史值在普通编辑中保留，PFB 的 Y/elevation、STB/STF.height 不受影响。NextOT 的旧契约读取保持；新版配置明确退役后 rail-v2 不再使用它。


## 正式要素 OID

启用 OID 的世界为每条正式要素保存一个只读字符串，例如 `Z42`。工作台的字段选择器可以在信息卡或搜索里显式读取 `OID`。配置内的声明引用、工作流搜索回填与 ID 批量修改继续使用业务 `ID`。新建草稿先按现有工作流组装 ID，正式发布时才取得 OID。

字段定义与工作流输出的核验会阻断把 `OID` 声明为普通字段或将它写入组装、默认值、几何绑定。普通编辑和同世界迁类由应用携带原 OID。标准包里的编辑和删除会携带原对象核验信息。无 OID 的候选命中同世界同 ID 时，使用现有替换确认，正式发布复核目标后沿用原号。

## 要素 JSON 的字段顺序

普通 JSON 的查看、复制和下载使用统一的顶层字段顺序。头部为 `OID → ID → Name → World → Type → Class → Kind → SKind → SKind2`，随后按有效分类字段顺序排列自定义字段，再放 `tags`、`extensions`、创建与修改信息和几何。未声明的历史字段仍会保留。「查看缓存」按同一规则排列要素与已展开的继承引用，开启时继续锁定复制和下载。缺少 OID 的新建草稿在正式发号前继续省略它。

## TGTWarp 的 ID 引用（本轮候选）

目标保存同世界 WRP.ID。WRPointI2D 保留游戏内名称和检索用途，不能再作为目标绑定键。TPT/TPP 的 TGTWarp 字段在现有引用区声明 `classCode: TPT`、`matchField: ID`、`displayField: Name`，导航角色进一步限制为 WRP。由此接入已有检查关联和 ID 批量修改，不改变其操作框架。STA.DPLALL 列全部展示线，DPLID 仍选主线颜色；bureau 是单值路局代号。配置与存量数据的切换见[配套步骤](../teleport-id-sta-deployment.md)。
