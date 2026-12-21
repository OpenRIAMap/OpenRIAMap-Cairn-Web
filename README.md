# CairnMap-Web

CairnMap 是面向虚拟世界的结构化地图、测绘与配置框架。配置文件工作台用于设计分类、字段、显示、信息卡、搜索和已有工作流；具体要素坐标与字段值属于另行审核的数据维护。

## 想修改配置：从这里开始

普通用户与个人 AI 请使用[《配置工作台使用与配置投稿手册》](docs/configuration-maintenance/contributor-guide/README.md)。第一梯度教实际编辑，第二梯度查完整控件与参数：

- [要素设计：显示、分类、字段及配套](docs/configuration-maintenance/contributor-guide/02-feature-design.md)
- [工作流设计：输入、组装、采集与再编辑](docs/configuration-maintenance/contributor-guide/03-workflow-design.md)
- [完整控件与参数参考](docs/configuration-maintenance/contributor-guide/reference/README.md)
- [直接交给个人 AI 的预先提示词](docs/configuration-maintenance/contributor-guide/06-ai-instructions.md)：另附可下载的[要素设计提示词](docs/configuration-maintenance/contributor-guide/prompts/feature-design.txt)和[工作流设计提示词](docs/configuration-maintenance/contributor-guide/prompts/workflow-design.txt)。

**编辑边界是当前工作台可操作、可回读的已实现能力。** 不能以源码、CSS、脚本、隐藏 JSON 属性或直接改缓存实现控件无法表达的效果；本次委托的范围还应小于等于这一上限。新增分类需补齐或验证可复用的采集／再编辑工作流，新增字段同步必要输入、输出和回填。

建议路径：取得当前基线和明确需求 → 按要素／工作流路线编辑 → 补齐配套 → 核验及实际显示／操作测试 → [导出最小原生文件](docs/configuration-maintenance/contributor-guide/05-packaging-submission.md) → 私下交运营者检查合并。涉及显示必须使用显示验证器；不能把静态核验当效果验证。

优先提交单分类／完整 Class 树，必要时另附独立工作流设计稿。Class 树导入替换目标全树，分类包不携带工作流或完整 application；无法用组件完整表达时才说明整包必要性。本地保存、预览、下载与正式生效不同，普通投稿不授予正式发布权限，也无需运营者凭据。

## 运营维护与源码开发

- [配置维护与设计手册（12 分册技术入口）](docs/configuration-maintenance/README.md)、[维护风格](docs/configuration-maintenance/03-maintenance-style.md)、[AI 接手](docs/configuration-maintenance/10-ai-handoff.md)。
- [源码更新索引](Update_Log/README.md)、[文档索引](docs/README.md)。相关源码 PR 同步受影响手册及控件参考；普通配置发布无需新增源码 PR／手册版本。
- [AGENTS.md](AGENTS.md)、[基线协议](docs/CHANGE_BASELINE_PROTOCOL.md)、[CI 生成指导](docs/40_maintenance/CI_GENERATION_GUIDE.md)。修改框架前另读[核心模块说明](src/configStudio/README.md)和[契约维护要求](docs/20_config-reference/ContractUpdates.md)。

Web 负责工作台与显示，[Pipeline](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Pipeline)负责 SCF 审核发布、归档和镜像。维护前核对当前生产配置身份及 freshly fetched main，不把文档日期、候选或本机保存视为已部署。

本轮传送目标 ID、道岔折叠与 STA 图像的[分轮部署说明](docs/teleport-id-sta-deployment.md)列出四函数包、配置与数据顺序。

## 历史背景

原 CM_INIT_1 是从 OpenRIAMap 提取框架的初始化阶段，不是当前能力清单。历史背景见[框架抽出路线](docs/FrameworkExtractionRoadmap.md)与[项目包结构](docs/ProjectPackageStructure.md)；旧分文件、preset 和 r11／r12 手册按原日期追溯，不覆盖当前原生配置。
