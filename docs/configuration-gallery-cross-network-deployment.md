# 配置与图库迁移及跨网导航逐轮部署说明

本文件适用于 `codex/cos-gallery-cross-network-v1` 候选。部署由维护者逐轮确认。配置继续采用 c27。实际 r 身份沿用已发布配置，图库有独立摘要。

## 第一轮 · 更新 Pipeline 和四个 SCF

1. 合并本轮 Pipeline 候选后，从同一次构建取得四个 ZIP。将包上传到同名函数，发布新版本，再把各自的 `staging` 别名指向新版本。保留旧版本号码，供本轮回退时使用。

| 函数 | 上传文件 | 入口 |
| --- | --- | --- |
| cairn-pipeline-dispatcher | cairn-pipeline-dispatcher.zip | scf-dispatcher.handler |
| cairn-pipeline-worker | cairn-pipeline-worker.zip | scf-worker.handler |
| cairn-github-mirror-worker | cairn-github-mirror-worker.zip | scf-mirror.handler |
| cairn-review-archive-worker | cairn-review-archive-worker.zip | scf-archive.handler |

函数地域均为 `ap-shanghai`，运行时和既有触发器沿用部署清单。实际上传包位于 Pipeline `dist/scf/`，摘要见同目录 `manifest.json`。函数控制台选择上传 ZIP，确认根目录入口后发布版本并更新别名。Archive 本轮随包更新，专用权限和环境参数沿用现值。

2. Dispatcher、Worker、Mirror 分别使用 `deployment/cam-policies/CairnReviewDispatcherRole.json`、`CairnReviewWorkerRole.json`、`CairnReviewMirrorRole.json` 的完整策略更新同名 CAM 策略。Archive 策略沿用。新增权限对应图库暂存、正式摘要资源和已存在的统一同步任务空间。Mirror 对 COS 正式数据继续只读。
3. 第一轮先设置 `CAIRN_PROJECT_ASSETS_ENABLED=false`、`CAIRN_CONFIGURATION_COS_PUBLICATION_ENABLED=false`。既有配置运行时、发布开关及其他环境参数保留实际生产值。OID 恢复等维护开关保持现值。
4. 登录并确认审核队列可打开。在 Mirror 的 `staging` 测试下列事件。

```json
{"kind":"data-sync-policy","action":"inspect"}
```

应返回现有 `scopeId`、队列模式、`stateVersion`，当前正式数据与既有任务继续可读。确认 `mode` 为 `scheduled-snapshot-v1`，后续的配置及 Data 同步使用该队列。

## 第二轮 · 准备 COS、Vercel 绑定及 Web

1. 先暂停提交新配置发布，等已有配置发布及镜像任务收尾。第三轮通过后即可恢复配置发布。重新执行 Mirror `staging` 的 `inspect`，再用返回的 `stateVersion` 和 `scopeId` 暂停同步新请求。

```json
{"kind":"data-sync-policy","action":"pause-admission","scopeId":"<inspect 返回的 scopeId>","expectedStateVersion":0}
```

`expectedStateVersion` 将示例的 0 改为刚返回的数字。队首已有任务仍会续跑，因此确认队列已空后继续。暂停的是镜像准入，COS 的日常服务继续运行。

2. 在 Data 桶增加对 `project-assets/*` 的匿名 GetObject 只读策略，使用同目录 `deployment/cos-project-assets-read-policy.json` 的 Statement 条目合并进现有桶策略。保留现有策略中其他条目。正式配置索引和旧 `config-releases/*` 的访问控制沿用现值。新路径用于已经核验批准、适合地图公开读取的配置及图库内容。
3. 在 Control 桶 CORS 中按控制台项目逐项合并 `deployment/project-gallery-cors.json` 的规则。它允许正式站点使用短效签名 PUT 上传图库暂存对象。Control 桶继续私有。
4. 在 Vercel 项目设置中取得 Project ID。创建仅用于读取该项目部署和域名绑定的服务端 Token，写入 SCF 密钥环境参数 `CAIRN_VERCEL_API_TOKEN`。Dispatcher、Worker、Mirror 还填写 `CAIRN_VERCEL_PROJECT_ID`，团队项目填写 `CAIRN_VERCEL_TEAM_ID`。Token 只进入 SCF 服务端密钥环境。
5. 三个函数设置 `CAIRN_PROJECT_ASSETS_PUBLIC_ORIGIN=https://openriamap-cairn-data-1433163128.cos.ap-shanghai.myqcloud.com/`、`CAIRN_PROJECT_ASSETS_ENABLED=true`、`CAIRN_CONFIGURATION_COS_PUBLICATION_ENABLED=false`。分别发布新版本并更新 `staging`。
6. 合并本轮 Web 候选，在 Vercel Production 环境增加 `VITE_CAIRN_PROJECT_ASSETS_ENABLED=true`，既有 `CAIRN_CONFIGURATION_RUNTIME_ENABLED=true` 及审核中继密钥沿用。部署整个正常 Web 构建，等待 Production Ready，再硬刷新。当前为 1.1 模式，初始图库尚未迁入时地图仍读取现有正式静态配置和静态图片。
7. 验证登录、正式数据显示、审核面板及设置分组。设置顺序为登录状态、数据和符号资源、PWA 和离线模式、界面外观、配置文件工作台、正式配置身份、管理员设置。维护者在管理员设置打开图库。退出或缺少认证服务时仍能使用用户预填。

## 第三轮 · 建立图库基线并启用 COS 配置发布

1. 用本轮交付的 `initial-project-gallery.zip` 解压出初始 27 张图片。上传前与 Web 当前图库逐项核对 `initial-gallery-manifest.json`。如果在候选生成后另有图片更新，将最新文件一并纳入初始上传。保持文件名原样。
2. 维护者打开「设置 → 管理员设置 → 图库维护 → 打开图库」，一次选择图片，点「预检」。确认新增与替换清单、格式、摘要和引用检查通过，再点「发布到 COS」并确认。应依次显示预检通过、发布中、已生效。批次上限为 30 张和 32 MiB，单张上限 4 MiB，整库最多 256 张、64 MiB。初始 27 张在此范围内。
3. 在 Worker `staging` 执行当前正式配置的公开摘要副本初始化。此操作读取已经批准的当前配置，沿用原 r/c 和身份。

```json
{"kind":"project-assets-seed-configuration"}
```

预期 `state` 为 `seeded`，返回的 `configurationSha256` 与 `/api/configuration?purpose=business` 的身份一致。若公开前缀策略未生效，会返回 `project-assets-public-read-failed`，先修复只读策略后重试本事件。
4. 图库已生效、配置副本已返回 `seeded` 后，在 Mirror `staging` 重新执行 `inspect`，取最新 `scopeId` 和 `stateVersion` 恢复队列准入。暂停期间无法提交手动配置同步。

```json
{"kind":"data-sync-policy","action":"resume-admission","scopeId":"<最新 inspect 返回的 scopeId>","expectedStateVersion":0}
```

将 0 替换成实际版本。确认返回 `admissionPaused:false`。若已过当天 05:00 且当日任务尚未入队，恢复后会补入同一队列，可跟踪该任务的 Web 核验。若无定时任务，由维护者在 GitHub 数据镜像面板点「配置同步」。等待配置及图库在 Web 的单次镜像提交完成，记录 Vercel Ready、生产域名绑定以及实际配置、图库摘要的通过状态。图片不一致或生产域名未服务目标部署时，任务保持等待。
5. 将三个函数的 `CAIRN_CONFIGURATION_COS_PUBLICATION_ENABLED` 改为 `true`，发布新版本并更新 `staging`。当前配置内容已就绪，刷新地图后应从 COS 摘要路径取得配置和图库。
6. 请求 `/api/configuration?purpose=map`，确认 `projectAssets.mode=cos`，图库摘要与维护面板一致，`identity` 与业务配置接口一致。测试工作台旧草稿、图库选择、图片回退和现有用户设置。更新图库后，工作台打开图库会重新获取目录，地图使用该次启动固定的图库版本。

## 第四轮 · 分别验收图库发布、同步和跨网导航

配置与图库验收采用一次小型候选操作。图库上传一个未使用图片并发布，COS 应立即生效，期间无需触发 Web 构建。由维护者点「同步当前 COS 数据」，让同一任务执行 Web 阶段和 Data 阶段。Web 镜像把配置和图库变化合并为一次提交。

在该生产构建尚未就绪时查看任务。任务应处于 `waiting-web-production`，GitHub Data 分支保持原值。Vercel 生产服务目标静态镜像后，同一任务继续同步固定的世界数据、配置和图库。COS 后续发布继续独立推进，原任务不会混入后来发布的世界。同样内容的后续配置同步应显示一致，无须再次提交 Web 更新。

跨网导航以铁路（新）和道路分别测试。先用原本连通的路线确认原结果，再选两个不连通区域。铁路先尝试现有可步行道路，结果应标注「沿道路步行接驳」并沿道路几何高亮。缺少实路时显示「预计步行接驳」。道路跨网采用现有平面估算。开关鞘翅后，距离、时长、接驳方式和高亮对应更新。检查三网中转、单向、禁止出入、同坐标异层、取消请求和版本切换。传送按已有测试入口回归。

源码验收报告列出本地自动测试、浏览器 UI 检查和性能记录。线上实路、权限及云服务部署验收由维护者按本轮逐项确认。

## 第五轮 · 核对每日及手动镜像

1. 再执行 Mirror `inspect`，确认 `admissionPaused:false`，检查第三、四轮任务已收尾。既有北京时间 05:00 定时器和每分钟续跑定时器继续使用。每天先核验配置和图库在 Vercel 生产生效，再进行 Data 阶段。

2. 维护者可分别点「配置同步」或「同步当前 COS 数据」。仅有原 Data 权限的用户请求遇到缺少 Web 配套版本时会等待维护者授权补齐，维护者的配置同步动作补到同一队首任务。每日自动时段也可为这个前置阶段继续执行。
3. 核验 GitHub Data 的 `Project_Configuration/`、`Project_Gallery/` 与世界数据属于该任务固定的快照。保留任务 ID、Web 提交、生产部署 ID 和 Data 提交作为部署记录。

## 失败续跑和切回 1.1

GitHub 限流、短暂网络错误、生产部署等待及 SCF 续跑均保持原任务 ID。已完成提交会先核对内容，避免重复提交。Vercel 构建失败时，在 Vercel 对该镜像提交执行 Redeploy，等待其 Ready 及生产域名生效。若任务已超时失败，在同步面板的最近任务中点「重试本次同步」，沿用冻结快照和计划，保留此前失败回执。若报告目标配套版本已被后续发布取代，先核对当前 COS 身份，再新建同步请求以捕获最新快照。

切回 1.1 前，暂停新增配置发布并等待运行中任务收尾。先执行配置同步，使同一正式配置和图库在 Vercel 生产核验通过。然后把三个函数的 `CAIRN_CONFIGURATION_COS_PUBLICATION_ENABLED` 改为 `false`，发布版本并更新 `staging`。保持 `CAIRN_PROJECT_ASSETS_ENABLED=true` 和图库 COS 管理。地图改为按服务端模式读取已确认的静态配置路径。后续每次配置发布会提交完整配置与配套图库，以一次正常 Web 构建核验后激活。恢复 COS 路径时，先用 seed 事件核验当前公开配置副本，再把配置发布开关改回 `true`。

若恢复整版旧代码，先按上述流程使 Web 静态镜像与 SCF 权威身份一致，再按记录的旧版本回退函数及 Web。运行中任务固定的发布模式和快照需要先收尾，避免跨版本接管未完成任务。

生产部署状态依据 Vercel 的部署详情与域名绑定回读，并验证生产站点实际提供的静态字节。[Vercel 部署 API](https://vercel.com/docs/rest-api/deployments/get-a-deployment-by-id-or-url) · [生产域名绑定 API](https://vercel.com/docs/rest-api/aliases/get-an-alias)

CORS 模板采用当前 Node.js COS SDK 的 `AllowedOrigin`、`AllowedMethod` 等字段。控制台按来源、方法及允许头逐项填写。[腾讯云 COS 跨域访问](https://cloud.tencent.com/document/product/436/43609)

COS 公开只读策略沿用官方 Bucket Policy 的 `Principal`、`cos:GetObject` 和前缀资源格式。[腾讯云 COS 访问控制](https://www.tencentcloud.com/document/product/436/30581)

1.1 配置正在等待其生产构建时，保留该任务的 Web 写入身份。定时或手动镜像在更新 Web ref 前复核保留状态并等待，配置激活后释放，避免并发镜像覆盖尚未激活的候选。保留记录有到期时间，正常续跑会刷新同一身份。
