# RIA 固定包本地试接

[本地固定包、九个子入口与独立组装](package-rehearsal.md) · 历史试接与现行演练分开存证。

## S13 版本衔接（本地）

本分支用 web-0003 和 rc.2。先按本仓 AGENTS.md 核对单一写方、治理提交和 102 项清单，校验新接收端的回执。原 S11-4 材料仅用于旧版本回退核验。不同版本不得共用接收目录。

1. 用 Node 24 执行 `node scripts/ria/assemble-validation.mjs --check`。从 c27 已采纳制品固定的原组装器、五个历史输入快照及其余同一输入重新组装，再核对当前 c28 全图。生产目录仍指向 c27。任一图有漂移即停止。冻结文件仅供还原原始字节，不在其上维护 Core。
2. 执行 `node scripts/ria/c28-validation.mjs --out <新目录>` 检查 c28 内嵌候选。先核对上一采用身份、四份项目输入、规则、审计与锁。该候选只作参照。
3. 执行 `node scripts/ria/trial/run.mjs <新接收根目录> <未使用的小写名称>`。从封存归档离线安装，通过 Vite 检查九个公开入口。组合联程的底层构图仍由 RIA 按精确源码绑定，辅助函数清单见 adapter.mjs。固定包校验内核有四个实际入口，包含工作台的套件检查。结果在 .cache 下新建，独立于上一步。
4. Pipeline 分别执行 scripts/ria-trial/verify-c28.mjs 和 verify.mjs，参数依次使用第二步和第三步的五文件目录。互换、混装和错版回执必须失败。已受理任务继续绑定原始制品。无自动升级、反向同步或替换生产版本。

回退时保留原始接收端和本地数据，选择同一代的 Web 源、控制链、试接摘要和 Pipeline 验收锁。禁止改写已固定的版本或只回退其中一份锁。

## S11-4 历史操作

适用 Web 单一维护期的 S11-4。先按 [S11-3](core-fixed.md) 核实唯一控制记录及原始回执。使用批准的 Web 提交链、本仓已锁依赖、Node 24 与 npm。在 Web 根目录运行，参数为包含 receiver 和 records 的本地根目录及未使用的小写目录名。

```text
node scripts/ria/trial/run.mjs <receiver-root> ria-original
```

脚本用原始 core.tgz、固定清单、接收回执和离线安装锁进行核验。在独立临时目录执行 npm ci，禁止安装脚本。通过公开入口接入 Vite 及 RIA 校验入口。Web 仍拥有旧接口、项目参数及正式准入规则，兼容项见 adapter.mjs 中的 retained 和 privateSymbols。浏览器主图使用八个入口，导航另做执行验证。生产启动、图源、现有配置、草稿与离线材料不切换。

成功后检查 .cache/ria-original/checked.json。只将其同级 vendor 下五个文件交给 Pipeline 脚本，不含安装包、构建缓存或 Web 站点。固定包、配置身份、校验程序和任务证据分别核对。Pipeline 依据自己的 release.lock.json 检查，按其 Update_Log 说明执行。旧程序和新候选的规则名可相同，程序摘要不可互换。任何失败保留现场，另选新目录重验。不得推送或发布此本地材料。

CI 入口为 ria-fixed-trial。CI 在独立目录按批准的输入复现同摘要 npm 包，验证拒绝漂移和真实宿主调用。现场试接必须另用原件及回执。CI 不更新受控接收目录。

回退时退出临时站点，使用原工作树与原 vendor 组合，运行 node scripts/ria/assemble-validation.mjs --check。保留两份校验器和任务绑定。未写入时按原绑定继续或另行核验，已写入或结果未知时先查凭据与实际状态，不自动重放。维护权与生产绑定均保持。
