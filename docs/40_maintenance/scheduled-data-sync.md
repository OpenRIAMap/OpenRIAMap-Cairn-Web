# GitHub 数据镜像设置与配套部署

本轮对应“COS 发布与 GitHub 定时快照镜像解耦更新蓝图 v1.0”。Web 基线 main：`0272faafa55db6bb3dee5526329c399421e96253`；配套 Pipeline 基线：`7aa58d405b797b3acab06814edcfb0ac274607e8`。

设置增加无边框、默认折叠的“GitHub 数据镜像”，位于世界数据版本之后。仅已登录 reviewer / maintainer / admin、在线且当前来源组绑定审核服务时可见；contributor、会话失效、离线和未绑定来源不会发送同步请求。世界版本调拨仍保持原 maintainer/admin 权限。

面板显示当前服务全部已发布世界、每日北京时间05:00日程、最近成功/COS当前身份、执行头和FIFO等待项。等待项没有目标版本；在真正执行时才捕获最新COS，捕获后固定。GitHub可能比COS落后，这个差异不代表COS发布失败。

手动请求使用稳定requestId；响应丢失后使用原身份重试。服务端才决定scope和操作者权限。前端不提交仓库、分支、COS路径或快照内容；Broker仅接受inspect、enqueue、progress，不能调用IAM模式切换。

面板可缩小或关闭；这些操作和折叠/退出登录只停止界面轮询，不取消服务端已受理任务。重新打开可恢复查看。后台标签页降频，错误/队列内容有界滚动。

审核发布使用服务端固定的新v4策略时，进度说明COS登记/归档与GitHub独立同步。`released`表示COS生效，不能再次发布。归档恢复通过标准确认框请求继续原操作，不重建数据、不改成mirrored、不发起镜像。旧发布状态和旧恢复入口仍兼容。

## 部署

先部署配套Pipeline的四个SCF、CAM和环境，默认保持legacy模式；随后部署本Web。旧模式下界面显示尚未启用，不开放新入队。旧任务安全排空后，按Pipeline的 `docs/scheduled-data-sync-rollout.md` 通过IAM维护入口激活新模式，并设置每日与一分钟续跑Timer到实际业务别名。

**只合并Web PR不能完成解耦上线。** 配置c/r、图标资源、道路导航、当前数据完整性校验均不改变。不需要修改Control/Data仓库schema或重新导出配置包。

## CI与本地验收

新增代码测试登记到review/data职责和现有runtime-review-cache分片；真实Settings/Review测试登记到现有browser-review-cache-resources分片。未扩张历史verify:ci长链，保留全部旧验证、正常prebuild/build、Node矩阵和Firefox覆盖。

隔离浏览器fixture：`scripts/browser/fixtures/data-sync-settings.html`，运行 `scripts/config-tools/browser/data_snapshot_sync_acceptance.py`；其权限/来源/离线、幂等重试、缩小/关闭/退出轮询、COS恢复确认等场景全部使用本地端口，不发送生产请求。最终CI和源码SHA以本轮交付报告为准。
