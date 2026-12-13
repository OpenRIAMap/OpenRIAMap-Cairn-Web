# 工作台、铁路采集与分类发布链修复：分轮部署

日期：2026-12-14。对应综合蓝图 v1.4；当前为已生成候选，尚未部署或执行生产数据修复。

## 第 1 轮：备份与服务端兼容包

先保存当前 SCF 已发布版本/业务别名、环境变量和 CAM 策略，以及 `current/configuration.json`、全世界 `_release-set.json` 和它们指向的不可变对象清单。不要把本次源码里的默认开关当作线上状态覆盖。

合并兼容 Pipeline PR，使用交付目录 `scf-compatible` 中对应函数 ZIP 上传到原函数，保持原 handler、事件函数类型、地域、内存、超时及业务别名。各 ZIP 旁都有已展开目录可检查。Dispatcher 和 Worker 是本轮必须部署的业务更新；Mirror/Archive 没有新增业务流程，提供四个同源码包用于版本一致性更新。不要提前使用最终退役包。

CAM：仅 Worker 在原 GetObject/PutObject 范围新增 Control 桶 `review/classification-layout-maintenance/*`；完整四策略见交付 `cam-compatible`，其余策略保持对应既有权限。CORS、COS 事件、每日 05:00 和每分钟续作触发器不变。

Worker 保持 `CAIRN_RAILWAY_MODEL_MIGRATION_ENABLED=false`；新增 `CAIRN_CLASSIFICATION_LAYOUT_MAINTENANCE_ENABLED=false`，目录维护窗口才临时设 true。既有 `CAIRN_GITHUB_DATA_REPOSITORY=OpenRIAMap-Cairn-Data`、配置启用/激活时间、桶与密钥等变量保留。不要删除现有登录与团队授权变量。无需创建新的定时器。

## 第 2 轮：Web 和定向配置

合并 Web PR 并等待正常 Web 部署。访问首页及 `/runtime-capabilities.json` 核验实际部署，接口应直接返回 JSON。先核对登录权限与读取配置，再检查工作台 STB.platforms 的数组项结构和 STA.DPLID 的继承目标编辑区。

在配置工作台导入交付 `configuration/c27-studio-publication-followup.config.zip`（也提供可直接导入的同内容 JSON 和展开文件），查看差异、全局核验后按现有 maintainer 配置发布流程发布。候选基于已保存的 r173/c27，目标 r174/c27；若正式配置已变，先用最新完整配置重新应用同一补丁，不能覆盖后续更新。`expanded` 是供检查的标准包结构，不要逐个把配置内部文件覆盖到公开 COS 指针。

确认新配置成功及 Web/SCF 身份一致。验收：特殊线路表单起终点标题；上行方向预览；车站选择 DPL 后预填参数且手改优先；STA.bureau 保存；PFB.height/PLF.Connect/NextOT 新输入/输出退役；“全部输出”先核验后原子提交。普通工作流、再编辑框架、卡片外壳、默认绘图颜色/粗细、多部件内洞保持既有效果。图层定位仅平移，JSON 缓存查看期间复制/下载禁用。

## 第 3 轮：恢复失败包并验证连续发布

刷新实际任务、当前修订/显示修订、状态版本、审核决定、发布 Gate、当前配置和世界集合。修订更新后重新保存审核决定、重新预检。pending 新修订无需调用 failed recovery；已在 COS 生效只等待镜像或归档的任务继续原后处理。仅真正 failed 且原失败发布/修订可核验时使用已有恢复预检与确认。不要直接重发旧测试事件或手动清锁。

在新版预检中查看原路径→目标路径计划；旧 Gate 没有新版计划时必须重新预检。v48 精确基线会报告仅候选剔除五条旧来源描述，保留 882 条业务记录，旧发布对象不变；任何哈希/数量差异阻断。完成恢复发布后，再正常发布一次，确认不再重复应用历史修复、来源和索引闭合。删除标记不会因面板往返丢失 Class；缺失身份只允许从未筛掉的原始正式数据唯一补齐。

同世界相同 ID 的 Class/Kind/SKind/SKind2 改变时，由 Pipeline 自动生成新路径、淘汰旧来源、重建 Merge 和索引。用户无需额外填旧 Class 或创建删除标记。真正删除与 ID 变化仍采用原有流程。

## 第 4 轮：一次性完整目录调整

只有失败恢复和上述连续两次发布通过后，才临时启用 Worker 新维护开关。按照 Pipeline 的 `deployment/CLASSIFICATION_LAYOUT_MAINTENANCE.md` 执行新的独立 inspect→Control 授权→prepare/resume→commit→status。交付提供事件生成辅助脚本；先生成真正的 inspect 请求并保存实际返回结果，不能采用本地回放报告中的计划哈希或历史铁路授权。

inspect 只读，绑定最新世界集合、当前配置及实际程序哈希。核验完整映射后，将返回的授权模板补批准状态、批准人/角色/时间，上传 Control 的 `classification-layout-authorizations/<operationId>.json`，合并到 main，再填完整 40 位提交 SHA。后续事件的计划哈希和时间不能修改。

prepare/resume 按检查点分批生成不可变候选、核验全部目标 JSON；prepared 后 commit 再完整核验并 CAS 切换全世界集合。维护期间仅阻断冲突发布，不影响普通读取和本地绘图。错误先 status 后同操作 resume。已尝试 CAS 或已可见时不要 cancel/回滚覆盖，必须核实并续作；切换前安全 cancel 会释放自己的围栏且不会覆盖新配置。

完成后检查完整四级叶目录、每世界 Split/Merge/索引闭包及业务/媒体摘要；再通过独立快照镜像核验 GitHub 新目录。旧已捕获快照仍按原快照完成。完成全部验收后执行 disable，再将新环境变量恢复 false。

## 第 5 轮：旧铁路迁移最终退役

最后才合并单独最终退役 PR、部署 `scf-retired` 包。此阶段删除旧铁路迁移 runtime/COS 适配器、入口注册、配置发布对旧 active.json 的依赖，旧事件明确拒绝；删除旧环境变量和 Worker 对旧精确前缀的额外允许项。不要删除历史 COS/Git/Control 审计或授权，不改变 rail-v2、TOJ、继承、历史 v3 读取和独立镜像模式。目录调整写入口保持关闭。

生产部署、配置发布、失败包恢复、目录 commit 和最终退役是五个不同阶段。本地测试通过不代表它们已经执行。完整提交 SHA、每个 ZIP 的 SHA-256 和最终 CI 结果由交付清单记录。
