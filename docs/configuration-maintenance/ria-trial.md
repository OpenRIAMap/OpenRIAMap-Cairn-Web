# RIA 固定包本地试接

适用 Web 单一维护期的 S11-4。先按 [S11-3](core-fixed.md) 核实唯一控制记录及原始回执。使用批准的 Web 提交链、本仓已锁依赖、Node 24 与 npm。在 Web 根目录运行，参数为包含 receiver 和 records 的本地根目录及未使用的小写目录名。

```text
node scripts/ria/trial/run.mjs <receiver-root> ria-original
```

脚本用原始 core.tgz、固定清单、接收回执和离线安装锁进行核验。在独立临时目录执行 npm ci，禁止安装脚本。通过公开入口接入 Vite 及 RIA 校验入口。Web 仍拥有旧接口、项目参数及正式准入规则，兼容项见 adapter.mjs 中的 retained 和 privateSymbols。浏览器主图使用八个入口，导航另做执行验证。生产启动、图源、现有配置、草稿与离线材料不切换。

成功后检查 .cache/ria-original/checked.json。只将其同级 vendor 下五个文件交给 Pipeline 脚本，不含安装包、构建缓存或 Web 站点。固定包、配置身份、校验程序和任务证据分别核对。Pipeline 依据自己的 release.lock.json 检查，按其 Update_Log 说明执行。旧程序和新候选的规则名可相同，程序摘要不可互换。任何失败保留现场，另选新目录重验。不得推送或发布此本地材料。

CI 入口为 ria-fixed-trial。CI 在独立目录按批准的输入复现同摘要 npm 包，验证拒绝漂移和真实宿主调用。现场试接必须另用原件及回执。CI 不更新受控接收目录。

回退时退出临时站点，使用原工作树与原 vendor 组合，运行 node scripts/ria/assemble-validation.mjs --check。保留两份校验器和任务绑定。未写入时按原绑定继续或另行核验，已写入或结果未知时先查凭据与实际状态，不自动重放。维护权与生产绑定均保持。
