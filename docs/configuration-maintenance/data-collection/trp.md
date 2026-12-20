# TRP 交易点数据格式与采集说明

适用于按游戏内交易界面、截图、视频或已核对的游戏数据录入交易点的贡献者和个人 AI。说明版本 v1.0，核对日期为 2026-12-20。

[返回维护手册](../README.md) · [采集与再编辑](../07-workflows.md) · [同步维护要求](../12-upkeep.md)

本文依据正式配置 **r175 / c27** 及 Web Production 提交 `d6b0df8`，已核对站点配置、业务配置接口和配置文件 SHA-256 一致。自动化开始前先读取正式配置指针。版本变化时，重新核对本文第 6 节的配置路径和 Web 源码。本文的仓库相对链接跟随当前分支，首次核对时的源码身份为 `d6b0df8f5c29d836adf0e1e5ea7f3072bb4fa403`。 [正式配置指针](https://cmap.ria9.top/configuration/current.json) · [r175 / c27 配置原文](https://cmap.ria9.top/configuration/releases/73103beb6d7caa7fe57adf5fcbd7a2f164964bd2042a9cff2974c5e706ad0bda/config.json) · [Web #107](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Web/pull/107)

## 1. 一条记录表示一个交易点

同一交易点的菜单条目依游戏界面的顺序写入一个 `Trade` 数组。每个菜单条目对应一个交易组，每组有玩家提供和玩家获得两侧，同侧的多个物品各占一个数组成员。对白、说明、祝福或展示型条目同样记录实际看到的物品和数量，并在这一组标记 `EntryType: "display"`。

| 字段 | 新增采集填写规则 | 显示或存储用途 |
| --- | --- | --- |
| `World` | 当前世界的配置 ID，例如零洲填 `"zth"`。从 `application.worlds` 取值，并确认该世界可采集 | 决定世界、标准包路径和 ID 前缀 |
| `Type` | `"Points"` | TRP 一体工作流采集一个点 |
| `Class`、`Kind`、`SKind` | `Class` 填 `"TRP"`。当前末级分类为 `TRP/NOM/NOM`（默认交易点）和 `TRP/SPE/SPE`（特殊） | 决定分类、渲染和路径。当前两种都省略 `SKind2` |
| `ID` | 由世界前缀、`TRP`、`Kind`、`SKind`、`_`、字符简称依次拼接。同世界内检查 ID 是否已被占用 | 业务识别、搜索和引用。字符简称是工作流输入，组装后随 ID 存储 |
| `Name` | 非空文本，填写交易点的实际名称，可用中文 | 地图标签、信息卡标题、搜索 |
| `Trade` | 直接存储 JSON 数组，新采集至少录一组。子结构见下一节 | 信息卡的交易列表 |
| `CoordP` | `[[X, Y, Z]]`，三个有限数值，顺序固定。已知实际高度时填写；通过工作流仅选平面点且没有高度时，底层使用 `-64` 占位 | 地图定位。占位值不代表实测高度 |
| `CreateBy`、`CreateTime` | 新采集填写实际采集者和有效日期字符串 `YYYYMMDD`，原生工作流按填写者和保存日期生成 | 创建审计 |
| `OID` | 新要素省略，由 Pipeline 正式发布时分配。编辑已发布要素时从正式记录保留 | 正式身份。`ID` 变更也沿用同一 `OID` |
| `ModifityBy`、`ModifityTime` | 编辑既有记录时按现有流程成对写入，日期格式 `YYYYMMDD`，保留原创建信息。字段拼写为 `Modifity` | 编辑审计 |

简称用 ASCII 字母、数字、下划线、连字符。工作流会去掉空白和其他字符，保留原字母大小写，所以自动采集时先核对过滤后的简称是否非空、是否与其他点相撞。零洲特殊交易点使用 `ZTRPSPESPE_简称`，普通交易点使用 `ZTRPNOMNOM_简称`。世界前缀从同一配置的 `application.worlds[].prefix` 读取。`EntryType` 是组的用途，不能用于推导要素分类，一个普通交易点可以同时含交易和展示两种组。

上述两种末级分类适合按现有成品采集。当前 c27 的外部角色范围还接纳 `TRP`、`TRP/NOM`、`TRP/SPE` 这些上级节点，界面也可能列出它们。选择这些节点时，只保存实际存在的分类层级，ID 公式中缺失的 Kind 或 SKind 取空串。自动化工具应先按本次采集约定选定分类，后续核验路径和 ID 均使用同一分类。已有数据保留自己的实际分类。

### 可选的交易点属性

| 字段 | 填写方式 | 信息卡效果 |
| --- | --- | --- |
| `Interaction` | 文本，例如 `右键点击村民` | 「交互模式」 |
| `Situation` | 原文状态文本，例如 `Enable` | 「启用状况」按文字显示 |
| `elevation` | 已知的数值高度，可随采集写入。点自带 Y 时工作流优先采用该值 | 可在「其他信息」查看 |
| `tags.Land` | 所属地理单元的要素 ID，按 `landUnit` 绑定选取 | 有匹配目标时以名称显示并可跳转，找不到时以原值回退 |
| `tags.UAdm`、`tags.UAdmG` | 分别填写所属聚落地标点、聚落区划的要素 ID，按各自绑定从同世界选取 | 可在「其他信息」查看 |
| `tags.dataset` | 从适用于当前世界和分类的数据集选项选择 | 标明采集所属数据集 |
| `extensions.link.wiki` | 完整的 Wiki 地址 | 「wiki链接」 |
| `extensions.character.brief` | 整个交易点的简介，可以换行 | 「简介」 |

点号表示嵌套路径，例如 `tags.Land` 存成 `{"tags":{"Land":"实际要素ID"}}`。没有来源的可选项留空，有链接或归属证据再填写。归属搜索匹配 `Name` 和 `ID`，按当前世界和绑定范围查询，保存的值为 `ID`。

## 2. 交易组与物品

| 相对路径 | 新采集填写规则 | 实际显示 |
| --- | --- | --- |
| `Trade[*].TradeNum` | 数字，按菜单顺序编号通常为 `1, 2, 3…` | 信息卡按数组顺序排列，调整编号本身不会重排 |
| `Trade[*].EntryType` | `"trade"` 或 `"display"` | 分别显示「交易」或「展示」。两类共用表格、数量和校验，颜色一致 |
| `Trade[*].OfferItems` | 玩家投入的物品数组，至少一件 | 表格左侧「提供的物品」及数量 |
| `Trade[*].ReceiveItems` | 玩家获得的物品数组，至少一件 | 表格右侧「获得的物品」及数量 |
| `Trade[*].Note` | 可选字符串，写采集者对整组的补充，可换行 | 该组物品行下方 |
| 两侧物品的 `Name` | 非空文本，逐件抄录显示名，包括自定义名 | 紧邻图标，同时为浮层标题 |
| 两侧物品的 `Count` | 数字，按游戏里的实际数量填写正整数，例如 `16`。读不到就标记待核实 | 对应物品的数量列 |
| 两侧物品的 `ItemID` | 可选字符串，例如 `minecraft:player_head`，有证据时填 | 浮层底部的物品 ID。图片由 `Img` 决定 |
| 两侧物品的 `Brief` | 可选字符串，记录当前物品自己的游戏内简介、物品说明或对白。保留顺序和换行，JSON 中写成 `\n` | 只在当前物品的浮层中显示 |
| 两侧物品的 `Img` | 可选的可访问 `https://` 或 `http://` 图片地址 | 有可用地址时显示物品图。省略时显示站点占位图 |

把第二件投入物品再追加到同组 `OfferItems`。例如两件投入换一件产物，界面会在第二行右侧显示 `—`，无需填虚构的物品。`Trade[*].Note`、物品 `Brief` 和交易点 `extensions.character.brief` 对应三个不同区域。优先将游戏里的物品原文写进 `Brief`，将采集者添加的整组说明写进 `Note`。

旧记录没有 `EntryType` 时显示「交易」。只改其他内容时保留旧组的缺省值。读取端也兼容 `trade`、旧数量字符串和旧数字备注。新记录统一写 `Trade`、数值 `Count`／`TradeNum` 和文本 `Note`。当前配置仍保留 `TradeJSON` 这个旧文本定义，专用信息卡和采集工作流使用实际的 `Trade` 数组。每件物品的图来自其 `Img`。整个交易点的信息卡相册使用标准包的独立图片绑定，物品图 URL 和相册附件分别填写。像「粽子大师」这样暂不提交图片时，物品条目省略 `Img`，标准包也可以没有图片附件。

采集器输出 `EntryType` 时使用上表的两个字面值。现有读取函数只把严格等于 `"display"` 的值显示成「展示」，其他值均回退成「交易」。当前 c27 的通用业务校验检查两侧数组、物品的 `Name`／`Count` 及已填写的文本子字段，兼容数字或字符串数量，缺少 `EntryType` 也能通过。正整数数量、连续编号和准确标签需要采集器按实际画面核对，发布校验通过后仍须检查内容。

物品简介使用 JSON 字符串。若采集输入为 NBT 或 Minecraft 文本组件，采集器将物品名称和 Lore 中有依据的可读文本提取到 `Name`、`Brief`，多行 Lore 按原顺序用换行连接。当前 Web 按纯文本显示这些字段，直接写入 NBT 对象或文本组件数组会产生类型问题。`ItemID` 保存物品的注册名，`OID` 属于交易点要素，两者分别取各自来源。`Img` 读取端仅使用 HTTP(S) URL，编辑框虽可保存相对路径文字，这类文字目前回退到占位图。缺少图片时保留省略即可。

## 3. 在 Web 上看到的效果

- **地图与搜索**。当前默认和特殊 TRP 共用 `class-trp` 的点规则。交易点图层启用时，逻辑 Zoom 0–3 隐藏，4–5 显示购物车图标，6–8 按规则另外显示来自 `Name` 的标签，标签仍参与防重叠。`Name`、`ID`、`Class` 是搜索字段。点击可见图标或标签打开信息卡。
- **信息卡**。标题用交易点 `Name`。交易点信息区显示分类、交互和状态，按填写情况展示地理单元、Wiki、整点简介。交易列表按组展示标签、左右物品及数量、整组备注。其他字段按卡片规则进入「其他信息」。
- **物品浮层**。鼠标放在图标或名称上、键盘聚焦物品、触屏点按，都能读取该物品的名称、多行简介和已填的 `ItemID`。桌面浮层位于所属信息卡的内容上方，按视口尝试放在侧边或上下。可以按 Escape 关闭。显示的简介是纯文本，游戏内字体和 NBT 样式不参与渲染。

## 4. 「粽子大师」原中继包片段

这段取自已交付的标准包，仅截取第三组交易。实际包有三组 `display` 条目、无图片、无删除标记。示例用于对照结构，开展新采集时使用自己的 ID、位置、采集者和日期。示例里的 `-64` 来自未填写高度时的几何占位。

```json
[
  {
    "ID": "ZTRPSPESPE_ZONGZIDASHI",
    "Name": "粽子大师",
    "World": "zth",
    "Type": "Points",
    "Class": "TRP",
    "Kind": "SPE",
    "SKind": "SPE",
    "Interaction": "右键点击村民",
    "Trade": [
      {
        "TradeNum": 3,
        "EntryType": "display",
        "OfferItems": [
          {
            "Name": "粽子大师",
            "Count": 1,
            "ItemID": "minecraft:zombie_head",
            "Brief": "<粽子大师>：祝你端午节快乐！"
          }
        ],
        "ReceiveItems": [
          {
            "Name": "白米粽子",
            "Count": 16,
            "ItemID": "minecraft:player_head",
            "Brief": "用奇怪的食材做出了美味的食物！\n朴素的材料，经典的美味，与白糖绝配。\n经典美味，限时复刻。\n人生的赏味期限是无限的...\n当然粽子也可以是...\n<2026-端午>"
          }
        ]
      }
    ],
    "extensions": {
      "character": {
        "brief": "2026 端午活动。右键点击粽子大师，可查看三组对白、祝福和白米粽子。按菜单提示，点击村民旁的头颅领取礼物。"
      }
    },
    "CreateBy": "Ozstk639",
    "CreateTime": "20261220",
    "CoordP": [[-769, -64, -1575]]
  }
]
```

## 5. 自动化采集和交付

1. 先确认要采的是新点还是编辑既有点，记录世界、坐标、交易点名称、分类、简称和采集者。以游戏画面或用户提供的游戏数据为准，逐组录入玩家投入和所得。看不清的必填项收进待核实清单，等确认再生成可提交记录。可选的物品注册 ID、图片、归属或文字没有依据时可以省略。
2. 用正式配置核对末级分类、世界前缀和已用 ID。新点无 `OID`，若碰到正式已有 ID，先确认是在编辑该点还是两个不同点。无 `OID` 的同 ID 记录会进入替换确认。编辑应从当前正式要素进入再编辑，保留原 `OID` 和创建审计，由原生导出带上原记录依据。
3. 自动整理时输出 UTF-8 JSON 数组，每个元素是一条记录。用 Web「开始测绘 → 导入数据」打开。也可以在「交易点一体工作流」按「填写者 → 基础信息 → Trade 信息 → 地图选点」直接采集。在图层中临时挂载，逐项检查地图位置、两侧物品、数量、浮层文本、整组备注和图片状态。必要时从信息卡打开 JSON 核对字段。
4. 用 Web「导出标准包」生成 ZIP，再用同一版本重新导入检查。现用协议为 `cairnmap.review-package.v1`，`INDEX.json` 标明 `identityProtocol: "cairnmap.oid.v1"`。外部整理的 JSON 数组通过应用导出后，每个要素在包里是一个 JSON 对象。路径为 `Data_Spilt/<world>/<Class>[/<Kind>][/<SKind>][/<SKind2>]/<ID>.json`，有该层分类才生成对应目录。`Review.json`、`Delete.json` 和 `Picture/INDEX.json` 由 Web 导出生成。只采新点且没有附件时，确认删除和图片计数为 0。将标准包交给有权限的成员走现有审核流程。

JSON 字段名区分大小写。顶层展示／输出顺序由现有排序函数处理，依次为 `OID → ID → Name → World → Type → Class → Kind → SKind → SKind2`、业务字段、`tags`、`extensions`、创建与编辑审计字段、几何字段。新增记录省略尚未获得的 `OID`。数组顺序承载交易组、左右物品和坐标点的实际次序，采集器保留这些次序。

### 可直接发给采集 AI 的提示词

> 请把我提供的游戏截图、视频或原始交易数据转成 OpenRIAMap 的 TRP 采集 JSON。先读取正式配置，确认世界、末级分类和 ID 组装，再按菜单的原顺序录入玩家提供及获得的物品。按采集说明填写 `TradeNum`、`EntryType` 和数值 `Count`。逐件记录物品原简介到 `Brief`，整组备注写到 `Note`，整个交易点的简介写进 `extensions.character.brief`。遇到看不清的必填信息，列出组号、左右侧、字段、画面位置或视频时间，由我确认；没有证据的可选信息省略。新点省略 `OID`，编辑用我提供的正式记录与原生再编辑流程。输出可导入的 UTF-8 JSON 数组和待核实清单。我会在 Web 临时挂载、查看信息卡并导出标准包送审。

## 6. 配置文件与 Web 源码定位

配置里的对象用 `nodeId`、`id` 或 `componentKey` 查找。数组位置随配置修订变动。

当前配置将 `Trade` 声明为单值 `json` 字段，其值本身就是交易组数组。物品的 `Brief`、`EntryType` 等子项由下面列出的专用控件和显示组件读取，完整子结构也可从业务校验源码确认。采集器按这些实际读取的键名生成数据。

| 查找对象 | 当前配置位置 | 对应 Web 源码 |
| --- | --- | --- |
| 世界、分类、字段 | `application.worlds`。 `nodes` 查 `class-trp`、`class-trp-nom-nom`、`class-trp-spe-spe`，检查 `path`、`fields` 与 `inheritDown` | [src/configStudio/nativeRecordSubmission.ts](../../../src/configStudio/nativeRecordSubmission.ts) 组装并检验新记录。[src/configStudio/workflowRecord.ts](../../../src/configStudio/workflowRecord.ts) 写入系统字段。[src/core/geometry/multipartGeometry.ts](../../../src/core/geometry/multipartGeometry.ts) 定义坐标格式 |
| 正常采集 | `workflows` 的 `external-trp-integrated`，`external.componentKey = tradePointWorkflow`，角色为 `tradePoint`。取 `external.roleBindings` 和 `external.referenceBindings` | [src/components/Mapping/Workflow/TradePointWorkflow.tsx](../../../src/components/Mapping/Workflow/TradePointWorkflow.tsx) 定义 ID、表单和交易组输出。[src/components/Mapping/Workflow/specialized/trade/registration.ts](../../../src/components/Mapping/Workflow/specialized/trade/registration.ts) 提供专用表单字段映射 |
| 再编辑 | `workflows` 的 `v3-editor-trp-external`，`external.componentKey = tradePointEditor`。编辑范围为 `editor.range` 与角色匹配范围，三类搜索绑定引用采集工作流 | [src/configStudio/trpExternalEditing.ts](../../../src/configStudio/trpExternalEditing.ts) 与 [src/components/Mapping/SpecialInput/TRPTradeEditor.tsx](../../../src/components/Mapping/SpecialInput/TRPTradeEditor.tsx) |
| 地图和搜索 | `nodes[class-trp].geometryProfiles.Point.zoomPriority.rules`，末级的 `searchSettings`。图层开关是 `application.buttons.items` 中的 `trade_point` | [src/configStudio/runtime.ts](../../../src/configStudio/runtime.ts) 解析配置。[src/components/Rules/core/RuleDrivenLayer.tsx](../../../src/components/Rules/core/RuleDrivenLayer.tsx) 应用显示规则 |
| 信息卡、交易列表、物品浮层 | `nodes[class-trp].card` 的 `mode = component`、`componentKey = TRP`。注册项位于 `registries.cardComponents`，卡片的 `options.referenceBindings` 引用采集工作流 | [src/components/Rules/cardrules/featureCardRegistry.ts](../../../src/components/Rules/cardrules/featureCardRegistry.ts) → [src/components/Rules/cardrules/TRPFeatureInteractionCard.tsx](../../../src/components/Rules/cardrules/TRPFeatureInteractionCard.tsx) → [src/components/Rules/cardrules/TRPTradeSection.tsx](../../../src/components/Rules/cardrules/TRPTradeSection.tsx) → [src/components/Rules/cardrules/TRPItemTooltip.tsx](../../../src/components/Rules/cardrules/TRPItemTooltip.tsx)。标签值见 [src/components/Mapping/SpecialInput/TradeEntryTypeSelect.tsx](../../../src/components/Mapping/SpecialInput/TradeEntryTypeSelect.tsx) |
| 核验与中继包 | `nodes[class-trp].fields` 中的 `Trade` 声明为 JSON。子字段取实际采集、再编辑、信息卡及业务校验源码 | [src/configStudio/businessJsonValidation.ts](../../../src/configStudio/businessJsonValidation.ts) 核对两侧数组和物品字段。[src/components/Mapping/core/relayPackageSerializer.ts](../../../src/components/Mapping/core/relayPackageSerializer.ts) 与 [src/components/Mapping/core/relayPackageParser.ts](../../../src/components/Mapping/core/relayPackageParser.ts) 负责包的导出、导入 |

当前三类要素引用的范围可直接在 `external-trp-integrated.external.referenceBindings` 核对。`landUnit` 包含 `NGF/LAD`、`NGF/WTR/LWB`、`NGF/LIS/LAG/PEN`、`NGF/LIS/LAG/IST` 范围中的匹配分类。`settlementPoint` 为 `ADM/DBP/SHR` 范围，`settlementArea` 为 `ADM/DBZ` 范围，具体候选按当前分类范围解析结果取值。`dataset` 通过配置数据集目录选取。

日常参考入口。[采集与再编辑](../07-workflows.md) · [信息卡和搜索](../06-cards-search-navigation.md) · [核验与发布](../09-validation-release.md)

本文示例和原「粽子大师」包已通过现有业务核验和 c27 入站核验，原包也通过标准包结构核验。核对了分类绑定、地图显示规则及本文引用的仓库文件路径。提交审核时，再以当时正式数据核对身份、ID 占用及引用目标。
