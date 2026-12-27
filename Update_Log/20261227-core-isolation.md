# S11-2 通用源码隔离

Web 本地候选，基线 #123。维护源仍为 Web。首次独立入口支持 foundation、configuration、data、dataSourceSelection、workflow、display、navigation、StudioCore 及独立格式化。旧入口继续提供兼容。RIA 绑定留在宿主，未修改正式配置、制品或服务。此候选没有外部发行身份。

新增 CI 维护权和隔离消费核验，沿用原分片与完整构建流程。[维护说明](../docs/configuration-maintenance/core-isolation.md)列出检查、回退和后续交接边界。用户侧控件、填表配置和计价规则没有变化。未合并、未部署。
