# TOJ、道路与临时工具退役：分阶段部署

本轮基于 Web main 9d0cbc7（#100）、Pipeline main 0f4b680（#85）。正式配置 r174/c27、全局发布59；配套 TOJ 候选 r175/c27 尚未激活。普通再编辑、其他工作流、显示规则与表单绑定保持。本轮不迁移业务数据，不产生新的数据版本。

## 第一轮：Pipeline 与四个 SCF

待本轮 Pipeline PR 的必需检查通过后合并；不要合并先前只退役铁路的旧草稿 #84。上传同一审计提交生成的四个独立包，各有 ZIP 和已展开目录：

| SCF 函数 | 上传包名 | handler | 内存 / 超时 |
| --- | --- | --- | --- |
| cairn-pipeline-worker | cairn-pipeline-worker.zip | scf-worker.handler | 1024MB / 600s |
| cairn-pipeline-dispatcher | cairn-pipeline-dispatcher.zip | scf-dispatcher.handler | 256MB / 30s |
| cairn-github-mirror-worker | cairn-github-mirror-worker.zip | scf-mirror.handler | 512MB / 300s |
| cairn-review-archive-worker | cairn-review-archive-worker.zip | scf-archive.handler | 1024MB / 600s |

在各函数上传代码，发布新版本，并把现有 staging 别名指向对应新版本。ZIP 内根目录直接有对应 scf-*.js、package.json、src、vendor、deployment、node_modules；若自行压缩已展开目录，选择这些内容压缩，不能再套父文件夹。保留 Nodejs20.19、原触发器、别名、CORS、密钥与未指定设置。

四个函数新版本都生效后，再删除 CAIRN_RAILWAY_MODEL_MIGRATION_ENABLED 和 CAIRN_CLASSIFICATION_LAYOUT_MAINTENANCE_ENABLED（仅在存在处删除），没有新增环境变量或密钥。先更新代码再撤权限。Worker CAM 仅减少 Control 中 review/railway-model-migration/* 与 review/classification-layout-maintenance/* 的 GetObject/PutObject 授权；完整四策略随交付附上，其他三份不变。不要手工删除 COS 历史对象，不新增列表/删除权限。

环境变量调整后若控制台要求重新发布版本，再次发布并更新 staging。只读确认登录/权限、当前配置和快照队列状态正常。Worker 可分别测试 {"kind":"railway-model-migration-v2","action":"status"} 与 {"kind":"classification-layout-maintenance-v1","action":"status"}；明确失败 rail-migration-retired / layout-maintenance-retired 是预期终态，不是应重试的发布失败。

## 第二轮：Web

待本轮 Web PR 必需检查通过后合并，等待正式 Web 部署。首次用正常入口打开，不把 runtime-capabilities.json 当页面地址；检查权限、既有工作流和绘图工具。道路修复重新成图即可生效，不需要修改道路坐标或上传数据。

新 Web 支持旧配置直到下一轮：TOJ 旧公式仍显示完整 ID 输入；其他工作流不变。确认正式部署为本轮提交后再继续。

## 第三轮：TOJ 配置

先在配置工作台刷新正式配置，确认仍为交付 candidate-integrity.json 所列 sourceRevision/摘要（本轮捕获 r174）。若已有新正式配置，不直接覆盖；从新包运行 prepare-turnout-followup.ts 重建并核验。

导入交付的 toj-c27-candidate.config.zip；同目录 JSON 是审阅副本，不作为业务数据包上传。工作台检查差异：TOJ Name 标题，两份现有 TOJ 定义、组内中文接入方式、采集 ID 辅助输入/公式、TOJ 移到交易点之前；无新增工作流和无关分类变更。执行完整预检，检查既有警告与新增错误；无错误后按既有配置提交—审核—确认发布流程发布。当前版本号由服务端分配，不人为锁死 r175。

刷新线上配置身份，使用 TOJ 测试：字符简称、可选分类代号和预览；运行线粗搜索及 0/1/2 中文映射；单点3格验证；默认出口的名称和ID；返回恢复位置。测试输出留在本地草稿即可，不必生成维护数据包。原有编辑方案、信息卡和普通采集视效不应改变。

## 完成检查

核验四函数 staging、登录权限、正式 Web 提交、配置发布身份和现有数据发布59（若无其他正常维护）。检查内环—南延合法路口导航；晨夜那处无真实交点的中段不新增直接路口。镜像两个定时器和FIFO保持现有已投产配置，不能照抄历史模板中的 enable=false。

本轮只收紧两套已完成工具；Control 历史授权和候选、旧世界清单、镜像与归档仍保留。失败优先回到该阶段报告处理，不重新运行一次性迁移。
