# 传送目标 ID、道岔折叠与 STA 更新部署

本轮沿用 c27。配置候选为 r176，共享核验器身份为 `cairnmap-c27-production-5`。源码 PR、配置候选和数据包需在一次维护窗口内配套部署，不能将本文视为生产已更新的证明。

## 第一轮：暂停发布，部署 Pipeline 和四个 SCF

1. 检查本轮 Web／Pipeline PR 的必需检查，先合并 Pipeline，随后使用同一已审计提交生成的四份 ZIP。
2. 暂停新增数据发布、配置发布和世界版本调拨，确认审核队列中没有发布中、待重试或待归档任务。普通采集草稿可以保留，维护窗口内不提交发布。
3. 重新保存当前正式配置指针、COS `current/worlds/_release-set.json` 和四世界清单。本轮生成基线为 r175/c27，正式第 66 批 `review-c33efc57a18c46c0bd0a`，世界版本 eden 10、houtu 5、naraku 5、zth 62。配置 SHA 为 `73103beb6d7caa7fe57adf5fcbd7a2f164964bd2042a9cff2974c5e706ad0bda`。若基线已推进，重新核对配置差异及包内 OID 原记录摘要后再部署。
4. 在现有 SCF 控制台选择上海地域 `ap-shanghai` 和原命名空间，按下表更新代码，保留各函数原入口、角色、触发器和资源设置。每个函数上传后发布一个新版本，再将原有 `staging` 别名切到该版本。只上传 `$LATEST` 不代表 `staging` 已更新。

| 现有函数 | 对应 ZIP | 入口 | 原角色 |
| --- | --- | --- | --- |
| `cairn-pipeline-dispatcher` | `dist/scf/cairn-pipeline-dispatcher.zip` | `scf-dispatcher.handler` | `CairnReviewDispatcherRole` |
| `cairn-pipeline-worker` | `dist/scf/cairn-pipeline-worker.zip` | `scf-worker.handler` | `CairnReviewWorkerRole` |
| `cairn-review-archive-worker` | `dist/scf/cairn-review-archive-worker.zip` | `scf-archive.handler` | `CairnReviewArchiveRole` |
| `cairn-github-mirror-worker` | `dist/scf/cairn-github-mirror-worker.zip` | `scf-mirror.handler` | `CairnReviewMirrorRole` |

四包共同携带本轮 `src`、`vendor`，包名和 SHA-256 以交付的 `manifest.json` 为准。打包入口是 Pipeline `scripts/build-scf-zips.ps1`。

本轮没有环境变量、CAM、CORS、COS 触发器或定时器变更，不需要替换策略。四份完整原策略仍位于 Pipeline `deployment/cam-policies/`。保持历史恢复开关的原关闭状态，不打开任何一次性维护工具；本轮使用正常标准包和配置发布入口，不需要新的 Control 授权。

5. 验收现有登录、审核队列读取及配置读取。Mirror staging 可用以下只读事件核对原镜像队列和策略。

```json
{"kind":"data-sync-policy","action":"inspect"}
```

预期 `statusCode: 200`，正文是原有镜像策略／队列诊断；这不会新建镜像或数据发布。Worker 的有效验证使用第三轮标准包预检，不向它提交空对象或未获审核的发布任务。

## 第二轮：部署 Web

1. 合并本轮 Web PR，等待 Vercel Production 的实际部署提交与合并提交一致且状态为 Ready。使用仓库既有 Node 24、`npm run build` 和原项目设置。
2. 构建会自动包含 `/image-library/溯铁_大.png`、`溯铁_小.png`、图库索引与离线符号批次。自行托管时发布整个 `dist/`，不要只替换主 JS。
3. 刷新页面，验收登录、数据展示和审核面板。此时正式配置仍可能是 r175，现役 TGTWarp 尚为旧 I2D，传送导航可提示目标 ID 无法解析，继续保持维护状态。直到第四轮结束再开放发布。

## 第三轮：先发布四个传送包，再发布 STA 包

在正常贡献／审核入口选择以下 ZIP。四个传送包先分别导入、核验、提交，再在审核端**作为同一批**完成审核和发布前检查。

| 包 | 世界 | WRP | TPP | 合计 |
| --- | --- | ---: | ---: | ---: |
| `teleport-eden.zip` | eden | 23 | 23 | 46 |
| `teleport-houtu.zip` | houtu | 28 | 40 | 68 |
| `teleport-naraku.zip` | naraku | 13 | 32 | 45 |
| `teleport-zth.zip` | zth | 285 | 6 | 291 |

1. 包内 349 个 WRP 的业务值和审计值保持；101 个 TPP 将 TGTWarp 转为现役 WRP.ID，并记录实际维护人／日期。所有 OID、ID、几何和创建信息保持。
2. 在当前 r175 配置下使用新核验器预检完整四包集合。预期 450 个已存在 OID 的更新，新增 0、删除 0、无需发号。逐包后台审核检查该包所涉世界的完整传送引用，四包发布前仍核验全部最终集合；不能只发布其中一个已转换世界。配置核验回执应使用新规则身份；过期回执重新预检。
3. 核对目标映射及 OID 原记录摘要后确认发布。等待服务端 `state: completed`，记录实际 releaseId、formalVersion 和四世界清单。若报告原记录已变化，重新生成受影响候选并重新审核，不绕过锁定摘要。
4. 再单独导入 `STA-zth.zip`，核验并审核发布。预期 68 个既有 STA 更新，新增／删除 0。DPLID 主展示线保持，DPLALL 主线在前，6 个站场恢复多展示线；57 个 T 局、11 个 H 局。27 个原缺失 CreateBy 按用户确认补为 `639`，其余创建信息保持。本次编辑审计使用 `Ozstk639` 和实际维护日期。
5. 等待 STA 发布 `completed`。本轮已演练上述分两次发布的顺序，使用此顺序，不需要合并五包或执行维护脚本。

这些包不携带删除标记，OID 原记录摘要在原生 INDEX 内。发布预检应检查完整最终集合，不能分别拿旧 I2D 基线核验转换后的某个片段。

## 第四轮：发布配置候选

1. 数据转换完成后，进入配置工作台，使用「导入本地配置」选择 `CairnMap-teleport-ID-STA-r176-c27.zip`。
2. 等待导入结束，确认标题为候选 r176、契约 c27。检查六个 TPP 采集／再编辑方案的目标搜索返回为 ID，仍可用名称、ID 和 WRPointI2D 搜索。检查七处 TGTWarp 关系卡按 ID 匹配，WRP 全局搜索保留游戏名查询。
3. 检查 STA 可见 Zoom 4–7 和 8 的 bureau=T 图片映射、大图、12×12px、黑色 0.5px Halo，以及原有 DPLID.color 圆点回退；Zoom 0–3 继续隐藏。用现有显示验证器检查。
4. 完成整包核验、保存到本机，再通过原有配置上传／审核流程发布。配置文件和业务配置读取端最终应指向同一份新配置及摘要。
5. 本轮仅修改既有控件可表达的配置和必要的目标解析代码，没有新的 c 版本、控件或再编辑框架。正常发布前重新核验当前正式数据，确认没有残留的旧 TGTWarp。

## 第五轮：正式验收、镜像与开放

- 四世界记录总数与生成基线一致，ID／OID 对应不变。所有非空 TGTWarp 只能唯一指向同世界、参与角色内的 WRP.ID；失效目标不能被备用坐标掩盖。游戏 I2D 改名不改变导航目标。
- 实际采集／再编辑可搜索游戏名但写入 ID，信息卡关系能打开正确 WRP；既有 ID 批量修改可发现并更新 TGTWarp 引用。
- 68 个 STA 的 DPLALL、bureau、几何和审计差异与审计清单一致。海原、北城外、沁洄川及溯东检查多展示线；低缩放、T 局标志、H 局圆点、缺图回退均正常。
- 机场换线行程的「操作道岔＋名称」默认收起，展开显示原多行说明，再次搜索恢复收起。自动道岔不新增人工操作卡，费用和换乘规则保持。
- 按现有「设置 → GitHub 数据镜像 → 查看与请求同步 → 同步当前 COS 数据」请求同步，等待真正捕获本轮最终发布集的任务完成，再核对 Data 镜像提交和清单。镜像依旧使用原定时／队列策略。
- 更新世界缓存，刷新或新开页面复验。配置指针、COS 数据和镜像均确认后恢复数据发布、配置发布和世界版本调拨。

## 配套回退

保存维护前源码提交、匹配配置和世界快照。新运行端全面只读 ID，不直接恢复旧 I2D 快照。需要历史恢复时，先将目标快照转换成 ID，再走既有授权恢复流程；或者协调恢复维护前的运行端、配置和数据。OID 身份、历史授权及审计不改。本轮不新增兼容猜测或一次性退役命令。
