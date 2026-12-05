# CairnMap CI 组成与新增模块生成指导 v1.0

日期：2026-12-05；适用仓库：OpenRIAMap-Cairn-Web、OpenRIAMap-Cairn-Pipeline。

本文件固化后续 CI 设计和模块接入规则。配套入口已登记在本工作区 `AGENTS.md`。本轮已在 Web PR #93、Pipeline PR #78 的候选分支实现清单与执行器，并通过阶段 A 的完整隔离验证；启用 auto 后，CI/清单自身改动仍触发 full。PR 尚待用户合并，不能把候选分支状态当作 main 或生产已部署状态。

完整实施要求见工作区蓝图 ci-composition-governance-20261205。审计证据见工作区审计 ci-audit-20261205。

## 1. 长期组成原则

1. CI 依据业务职责和影响范围组织；历史 c/r 编号只是测试来源标签，不作为持续扩张的执行入口。
2. 一个逻辑测试必须有稳定 ID、明确 owner、命令与参数、输入依赖、环境、耗时和产物记录。先注册，再接入执行。
3. 同一逻辑测试在相同源码、fixture、环境和参数条件下，一轮只执行一次。不同浏览器、Node 版本或互补断言属于有意覆盖，不以同文件名为由删除。
4. 先完成全量覆盖等价分组并行，再启用按影响范围选择；无法确定影响范围时走全量。
5. 持续保留安全基线、生产构建与自包含 prebuild、真实浏览器检查、完整兼容性验证的可执行入口。
6. 每项新增模块都要声明其覆盖了哪个行为；不要为可逆的轻微变更增加仅复述实现的测试。

## 2. 执行结构

Web 采用以下组成：

| 层 | 任务 |
| --- | --- |
| plan | 校验清单；确定 PR base/head/实际 checkout SHA、模式、变更文件、命中模块和跳过理由 |
| baseline | 代码改动必跑的契约/鉴权/数据完整性基线与核心冒烟 |
| build | 完整正常生产构建、自包含 prebuild、离线外壳和产物完整性 |
| code shards | 按耗时均衡的约 4 组纯代码测试，独立执行 |
| browser shards | 按耗时均衡的约 5 组 Chromium 脚本，独立服务、profile、存储和产物 |
| firefox | 真实图片绑定与恢复；全量、符号/离线/相关共享代码改动时运行 |
| verify | 按 plan 核对所有应跑项实际结果，输出统一结论 |

分组数是初始设计，不是允许每轮无限增加 job。新增职责优先接入现有模块和分片，确有隔离/耗时需要时才拆组并记录理由。

Pipeline 保留 Node 20.19.0 与 Node 24 并行矩阵、完整服务端测试、部署声明/CAM/入口/SCF 校验；仅增加轻量选择、取消过期纯校验和报告。

## 3. 模块清单必须包含什么

当前候选仓库以 `.ci/modules.json` 为唯一权威清单，`.ci/modules.schema.json` 定义格式，`scripts/ci/ci.mjs validate` 校验登记、执行身份、模块、顺序及原有覆盖。不要另建一份执行列表。

每个模块必须登记：

- `id`、`owner`、`purpose`、`covers`：稳定身份、职责和验证行为。
- `impactPaths`、`sharedDependencies`：源码、模板、fixtures、产物生成器和跨模块依赖。
- `selection`：代码基线、按影响选择或全量专用；文档-only 例外须明列。
- `tests`：稳定测试 ID、结构化命令/参数、工作目录、环境、fixture、先后依赖。
- `isolation`：是否允许同组并发、profile/端口/下载目录/临时文件范围、清理方式。
- `expectedSeconds`、`timeoutSeconds`、`timingEvidence`：预算及依据；未测量时明确标注估计。
- `artifacts`：失败截图、日志、结果 JSON、生成记录；唯一输出路径。
- `shard`、`fullRequired`：运行分组与全量覆盖要求。

分组 manifest schema 校验、所有已登记测试可达、未登记/重复测试拒绝、选择器行为、汇总器状态判断均应有有意义的自动校验。新测试文件若只是手动工具，必须显式标注并说明不入 CI 的原因，避免静默遗漏。

## 4. 新增模块时的固定流程

1. 重新读取目标仓库 main、现有清单和相邻测试，遵守该仓库 Change Baseline Protocol。
2. 判断现有测试是否已经覆盖新行为；优先增加必要断言，不按每次改动建立一套历史编号流水。
3. 登记模块/测试 ID 和实际输入依赖；涉及共享 runtime、默认配置、类型、构建、锁文件或契约的影响必须上卷。
4. 明确测试的唯一执行入口。若必须保留旧 npm 命令，旧命令作为调用清单的兼容别名，不再维护第二套列表。
5. 使用最小有效 fixture 验证局部行为；真实整包、完整迁移、完整 UI 的覆盖集中保留，不以小 fixture 替代它们。
6. 按职责分组，再按实测耗时分配分片；不得直接向原有 `verify:ci` 长链或单个浏览器 bash 末尾追加。
7. 核对浏览器状态、下载、IndexedDB、临时源文件和生成目录，确定隔离及必要顺序。存在共享状态的脚本不得直接 `&` 并发。
8. 本地运行相关检查；正式 CI 验证最终提交。记录实际耗时、覆盖数量、产物与选择原因。
9. 更新覆盖账本和生成交付说明；若总等待或 runner 用量明显增加，说明原因和处理。

## 5. 影响范围与保守兜底

- render / label / navigation → 渲染导航组；图片与共同显示链路还触发 symbols / Firefox。
- measuring / workflow / geometry → 采集编辑、工作流、包输出及相关契约。
- review / Broker / API / auth → 审核与授权、安全基线、发布/恢复；跨仓库协议改动同时核对 Pipeline。
- studio / template / contract / migration → 工作台及相关历史迁移、整包边界。
- cache / data loading / offline / PWA → 数据、离线、符号、启动及构建产物。
- lockfile、CI 清单/选择器/汇总器、tsconfig、共享类型、默认正式配置、验证内核、广泛共享依赖 → 全量。
- 新文件、动态依赖、重命名/删除、diff 不完整、路径无法映射 → 全量或明确失败，不能默默跳过。

选择器使用完整 PR diff 和可靠 merge-base，不只看最后一次提交或少量 API 返回的文件。记录 PR head SHA、base SHA 与实际测试的 merge/checkout SHA；相同 head 不自动等于相同测试上下文。

## 6. 统一结果与并发控制

- 保留稳定的最终 `verify` 检查名。它始终运行并验证 plan，不因整个 workflow 被 paths-filter 跳过而缺席。
- 计划选中的任务必须成功；失败、超时、取消、无结果和意外跳过均不能变绿。
- 只有 plan 明确未选择的模块才允许跳过，且要报告原因。
- `always()` 仅保证汇总运行，不代表任何上游状态都算成功。
- 自动 PR 与手动 auto 共用明确 PR/分支上下文；同目标同模式取消过期纯校验。手动 full 有独立模式，不能误取消必需的 PR 结论。
- full 与 auto 测试范围不同，不能直接相互替代。重用结果必须核对 checkout/base/head、清单和输入身份；不要跨提交复用“通过”。
- 此取消策略只适用于无生产副作用的验证。Native RelayPackage Accept、SCF 发布/镜像/归档等业务任务不能套用自动取消旧轮。

## 7. 耗时与产物要求

新增单个测试预计超过 60 秒，应先拆分独立场景或解释保留完整过程的原因；这不是强制 60 秒超时。完整 UI 过程和安全组合测试可保留，但要单独计时并纳入均衡。

初始目标：浏览器分片约 4—6 分钟、代码分片约 3—5 分钟，全量 Web 等待约 8—15 分钟，小范围代码 PR 约 3—8 分钟。所有数字是规划目标，受 runner/并发额度影响。不得只缩 timeout、删断言、降低压力数据或放宽失败条件来达成。

至少记录三次可比成功运行的中位数、范围、冷启动/缓存状态与实际并发；样本不足不宣称已验证 p95。总 runner 分钟与墙钟等待分别统计，避免并行后用量上涨被隐藏。

每项输出开始/结束/耗时/结果；失败产物使用 run/attempt/job/module 唯一命名。只保存诊断所需内容，屏蔽 token、cookie、预签名地址、用户包内容等。清理只针对本 job 的临时目录和进程。

## 8. 全量与发布验证

- 手动保留 `full` 模式；定期主分支全量和发布前最终候选的全量结果可追溯。
- PR diff 选择只减少与本次无关的重复工作，不能取代全量验证入口。
- 仅更改文档可走清单/文档完整性轻量流程；影响构建的文档生成器或 fixtures 不属于普通文档-only。
- 生产构建继续执行完整 prebuild；独立 Vercel 部署仍应自校验。
- GitHub dev-server 浏览器通过不能冒充生产 dist、离线 shell 或部署路由验证通过。

## 9. 每次交付必须说明

```text
源码身份：仓库、base/head/checkout SHA、清单版本/摘要。
变更职责：模块 ID、行为、关联共享依赖。
执行计划：auto/full、选中/跳过模块及理由。
覆盖变化：新增/复用/迁移/有意重复、历史覆盖保留。
隔离：profile、端口、下载/临时资源、必须顺序。
验证：本地及最终 CI run、失败/重跑、实测耗时。
成本：最长路径、runner 总分钟、是否超过预算。
交付：产物位置、报告、部署影响（CI-only 通常无需 SCF 或配置更新）。
```

## 10. 版本与仓库传播

本工作区以本文件为后续生成入口，不写入个人记忆系统。正式实施时应将对应规范及简短 AGENTS/贡献入口纳入各仓库 PR，使脱离本工作区的后续生成也能找到规则。镜像副本须注明版本和权威来源，不能各自发展成冲突的测试清单。

规范修改需要显式说明覆盖/预算/触发行为变化；不得在新增业务功能时顺手绕过本规范。用户当前明确指令优先。

## 11. 已实现的接入与验收入口

- `moduleDefinitions` 登记模块职责、路径触发和共享依赖；`tests[].modules` 可多归属，但同一执行身份只落在一个 shard。
- `executionDefaults` 给出根工作目录、继承环境、隔离及产物约定；每项测试写明 `workingDirectory`、`fullRequired`、fixture、预算和产物。超过 60 秒的预计场景必须有 `longScenarioReason`。
- 历史综合测试按其实际源码引用补齐多个模块。增加或改变依赖时，同时更新影响映射，不能继续依赖文件名推断。
- 先执行 `node scripts/ci/ci.mjs validate` 和 `node --test scripts/ci/ci.test.mjs`。Web 的 CI 自检只在 baseline 执行一次，Pipeline 则随服务端测试在各 Node 环境执行一次，plan 不再重复跑同一套测试。
- 本地兼容入口：`node scripts/ci/ci.mjs alias <已登记的 npm 名称>`；npm 原命令也指向同一清单。`npm run build` 保持生产 prebuild 自包含。
- GitHub 手动运行选择 `mode=full`；对 PR 认证时填 `pr_number`，以实际 merge ref 为输入。manual auto 也填同一 PR 编号，与 PR 自动 auto 共用取消上下文。
- 产物名称含 attempt；失败后需要重新取得完整结论时选择 **Re-run all jobs**，或新建 full 运行。同一轮只汇总当前 attempt 的计划与回执。
- 新模块闭环示例为 Web `browser-navigation-readiness`：登记 Python 测试、CI 触发、独立浏览器组、计时与产物，验证页面 body 就绪等待且真实应用 TypeError 仍失败。

阶段 A 证据：[Web 完整通过](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Web/actions/runs/47547737285)、[Pipeline 双 Node 完整通过](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Pipeline/actions/runs/47545501032)。最终提交及三轮耗时以本轮交付报告为准。
