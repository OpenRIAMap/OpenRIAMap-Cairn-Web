# 操作结果与最小宿主

Web 一体版内的本地候选。上下文 API 1.0.0，模块清单 `module/1`，回执 `operation.result/1`。不更改已交付包和已发布契约。

## 调用者如何判断结果

- 直接调用使用原来的同步或异步签名。取消在开始前或提交前生效。取消回执保留请求编号与作用域、`CANCELLED` 诊断和空的允许操作。原有效绑定留在调用者手中。提交完成后才到达的取消不能撤销已提交事实。
- `invoke` 仍适用于同步普通值。未声明的扩展按同步普通值处理，含 `status` 的业务对象保持原样。同步扩展如确实交付标准回执，在本地注册项的 `returns` 中把操作名标成 `result`。例如 `returns: {read: 'asyncResult'}` 表示该处理器返回 Promise 包含一份标准回执。异步普通值用 `asyncValue`，同步普通值用 `value`。不把这些元数据写入历史清单。
- 异步操作用 `await runtime.invokeAsync(name, input)`。同步入口遇到已声明异步的处理器会直接返回 `ASYNC_REQUIRED`，不调用处理器。不要把读取 `result.value.status` 或 `await result.value` 当成成功判断。旧代码应改为检验外层 `status`。若旧扩展已自行构造业务回执，先声明类型。不要因类型错误自动重试可能写入的操作。
- 只有 `ok` 表示完整成功。`limited` 按诊断与允许的操作使用部分结果。`missing` 要补齐所缺内容，`pending` 只能按引用核对，`cancelled` 或 `unavailable` 不继续应用。未知操作、过期代次、无效声明、拒绝、缺值、畸形回执和已释放的上下文均有诊断。业务诊断保留原请求编号与作用域。
- 上下文、视图句柄、回调、原始绑定、授权与校验关联保存在进程内。初次配置先用直接方法建立运行时。创建和释放实例用直接方法。分派激活只回传上下文引用与代次，不再将绑定当作可交换令牌。局部替换钩子只接受本机同步值。不要用一份 JSON 重新获得本地能力。

## 样例

从 Web 根目录运行 `node node_modules/tsx/dist/cli.mjs --tsconfig tsconfig.app.json scripts/config-tools/test-core-assembly.ts`。对照 `scripts/samples/moon/assemble.mjs`。月面标记流程复用早期独立宿主例子，输入世界 moon、项目 sample、c27，宿主校验限定这个样例的原文。样例不是完整的正式配置验证器。三类入口可分别调用，组合例把采点提交为要素，交给显示引擎定位，再按该位置寻路。授权读者在下一次事件循环提供快照。缺授权、缺采集、缺外部实现、缺验证器均有独立断言。

下表的单选列只带本机配置与校验功能。右侧正例使用对应实例的直接方法。可读取原文不代表已激活全部能力。释放会取消资源回调。表内证据覆盖样例宿主与局部生命周期，真实游戏、网络、账号和云端由各宿主另验。

操作 | 入口 | 正例工厂 | 调用 | 宿主与依赖 | 单选准备 / 检查 / 激活 | 限制 | 实际装配 | 范围 | 清理
--- | --- | --- | --- | --- | --- | --- | --- | --- | ---
context.createContext | foundation | foundation.createContext | 同步 | 时钟、明确的世界与操作授权 | ok / ok / ok | — | ok | 实例与释放仅供本地调用 | context.dispose()
context.resolveWorld | foundation | foundation.createContext | 同步 | 时钟、明确的世界与操作授权 | ok / ok / ok | — | ok | 实例与释放仅供本地调用 | context.dispose()
context.describeCapabilities | foundation | foundation.createContext | 同步 | 时钟、明确的世界与操作授权 | ok / ok / ok | — | ok | 实例与释放仅供本地调用 | context.dispose()
context.dispose | foundation | foundation.createContext | 同步 | 时钟、明确的世界与操作授权 | ok / ok / ok | — | 句柄已释放 | 实例与释放仅供本地调用 | context.dispose()
settings.resolveSettings | configuration | configuration.createConfigurationRuntime | 同步 | 应用定义、已激活绑定与偏好 | ok / ok / ok | — | ok | 绑定不得复制或跨实例传递 | runtime.dispose()
settings.diff | configuration | configuration.createConfigurationRuntime | 同步 | 应用定义、已激活绑定与偏好 | ok / ok / ok | — | ok | 绑定不得复制或跨实例传递 | runtime.dispose()
configuration.prepare | configuration | configuration.createConfigurationRuntime | 异步 | 时钟、原文、异步摘要、本机校验器 | ok / ok / ok | — | ok | 激活需同一实例持有的原候选和报告 | runtime.dispose()
configuration.activate | configuration | configuration.createConfigurationRuntime | 同步 | 时钟、原文、异步摘要、本机校验器 | ok / ok / ok | — | ok | 激活需同一实例持有的原候选和报告 | runtime.dispose()
validation.inspect | configuration | configuration.createConfigurationRuntime | 同步 | 检查范围、能力、资源凭据、样例精确原文校验 | ok / ok / ok | — | ok | 反序列化的报告不能激活 | runtime.dispose()
validation.explain | configuration | configuration.createConfigurationRuntime | 同步 | 检查范围、能力、资源凭据、样例精确原文校验 | ok / ok / ok | — | ok | 反序列化的报告不能激活 | runtime.dispose()
data.view.openView | data | data.createViews → view | 同步 | 记录身份、当前世界、已确认快照 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 句柄及游标限原视图 | view.close() 再释放 context
data.view.lookup | data | data.createViews → view | 同步 | 记录身份、当前世界、已确认快照 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 句柄及游标限原视图 | view.close() 再释放 context
data.view.query | data | data.createViews → view | 同步 | 记录身份、当前世界、已确认快照 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 句柄及游标限原视图 | view.close() 再释放 context
data.view.close | data | data.createViews → view | 同步 | 记录身份、当前世界、已确认快照 | limited / limited / unavailable | DEPENDENCY_MISSING | 句柄已释放 | 句柄及游标限原视图 | view.close() 再释放 context
data.reader.read | data | data.createReader | 异步 | 原授权对象、许可、异步响应与超时撤销函数 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 来源由宿主授权 | reader.dispose() 再释放 context
workflow.describe | workflow | workflow.createAssembler + createWorkflow | 同步 | 分类、字段、时间、组装与宿主采点 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 缺点位返回待补，不能生成要素 | context.dispose()
workflow.evaluate | workflow | workflow.createAssembler + createWorkflow | 同步 | 分类、字段、时间、组装与宿主采点 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 缺点位返回待补，不能生成要素 | context.dispose()
workflow.complete | workflow | workflow.createAssembler + createWorkflow | 同步，先等待宿主采点 | 分类、字段、时间、组装与宿主采点 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 缺点位返回待补，不能生成要素 | context.dispose()
workflow.session.save | workflow | workflow.createSessions | 同步 | 宿主身份、原子提交回调、原件摘要、分派依据及保管 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 原主持者与回执保存点不可由文件自行声明 | context.dispose()
workflow.session.resume | workflow | workflow.createSessions | 同步 | 宿主身份、原子提交回调、原件摘要、分派依据及保管 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 原主持者与回执保存点不可由文件自行声明 | context.dispose()
workflow.session.acceptPart | workflow | workflow.createSessions | 同步 | 宿主身份、原子提交回调、原件摘要、分派依据及保管 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 原主持者与回执保存点不可由文件自行声明 | context.dispose()
workflow.external.describeSupport | workflow | workflow.createExternal | 同步 | 宿主声明方向、层级与实现版本，提供收到任务后的处理与恢复 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 仅示范样例宿主 survey-tool 的保存点，不扩大真实插件能力 | context.dispose() 触发插件清理
workflow.external.invoke | workflow | workflow.createExternal | 同步 | 宿主声明方向、层级与实现版本，提供收到任务后的处理与恢复 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 仅示范样例宿主 survey-tool 的保存点，不扩大真实插件能力 | context.dispose() 触发插件清理
workflow.external.resume | workflow | workflow.createExternal | 同步 | 宿主声明方向、层级与实现版本，提供收到任务后的处理与恢复 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 仅示范样例宿主 survey-tool 的保存点，不扩大真实插件能力 | context.dispose() 触发插件清理
display.rules.describeFeature | display | display.createDisplay → rules | 同步 | 图层、世界、可见性、符号、文字及视图身份 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 符号与资源由宿主提供 | context.dispose()
display.rules.describeLayer | display | display.createDisplay → rules | 同步 | 图层、世界、可见性、符号、文字及视图身份 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 符号与资源由宿主提供 | context.dispose()
display.layout.layout | display | display.createDisplay → layout | 同步 | 锚点、字号测量、视窗、投影标识及同一布局帧 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 帧限同一个布局实例 | context.dispose()
display.layout.hit | display | display.createDisplay → layout | 同步 | 锚点、字号测量、视窗、投影标识及同一布局帧 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 帧限同一个布局实例 | context.dispose()
navigation.plan | navigation | navigation.createNavigation | 异步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.explain | navigation | navigation.createNavigation | 同步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.rail.buildRail | navigation | navigation.createNavigation → rail | 同步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.rail.routeRail | navigation | navigation.createNavigation → rail | 异步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.road.buildRoad | navigation | navigation.createNavigation → road | 同步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.road.routeRoad | navigation | navigation.createNavigation → road | 异步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.teleport.buildTeleport | navigation | navigation.createNavigation → teleport | 同步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
navigation.teleport.routeTeleport | navigation | navigation.createNavigation → teleport | 异步 | 已授权世界、表与选择器、当前视图和查询 | limited / limited / unavailable | DEPENDENCY_MISSING | ok | 快照失效后需重新建网 | nav.dispose()、view.close() 和 context.dispose()
