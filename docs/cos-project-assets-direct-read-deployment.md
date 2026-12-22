# COS 配置和图库直连部署说明

本次交付对应《COS 配置与图库直连读取修复蓝图 v1.2》。Web 源码从 `a56728202ae2e5a3bc5afae2f865df24aa4b190c` 开始，配置契约沿用 c27，配置和图库继续发布到 COS。部署前记录实际配置 r、图库摘要及 Vercel 当前生产提交。实现验证时，COS 为 r179，Web 静态副本为 r178，图库摘要均以 `b70f477c8605` 开头。

## 1. 核对生产构建变量

在 Vercel 项目的 **Settings → Environment Variables** 核对 Production 环境。Preview 验收时，为对应 Preview 环境设置同样的公开绑定。

| 名称 | 值与用途 |
| --- | --- |
| `VITE_CAIRN_PROJECT_ASSETS_ENABLED` | `true`。现有项目资源读源开关 |
| `VITE_CAIRN_PROJECT_ASSETS_READ_BASE_URL` | `https://openriamap-cairn-data-1433163128.cos.ap-shanghai.myqcloud.com/project-assets`。公开、只读的 COS 地址，构建时注入。仓库已有同一地址作为本项目默认值 |

核对 COS Data 桶已允许正式站点 Origin `https://cmap.ria9.top` 执行 GET／HEAD。自行使用 Preview 域名做真实 COS 跨域读取时，需要该 Preview Origin 也被允许。Production 的现有应用绑定、Broker 凭据和三个 SCF 的 COS 模式沿用当前配置。此 PR 交付 Web，发布模式、COS 对象权限、CAM、SCF 和配置包无需变更。

## 2. 合并 Web PR 并核验生产部署

1. 等 Web PR 的必需检查通过后合并到 main，等待对应 Production 部署 Ready。
2. 核对[正式生产部署身份](https://cmap.ria9.top/api/deployment-identity)与本次合并提交。若定时镜像又提交了配置或图库，确认生产提交包含本次修复及对应镜像提交。
3. 打开[正式配置与图库身份](https://cmap.ria9.top/api/configuration?purpose=map)，核对 `projectAssets.mode=cos` 和当前 r／c、配置摘要、图库摘要。用[Web 静态配置指针](https://cmap.ria9.top/configuration/current.json)与[Web 配套摘要](https://cmap.ria9.top/project-assets-web.json)记录副本实际版本。
4. 使用全新的浏览器配置文件，分别在代理和无代理网络启动地图。Network 中应先看见站内身份接口，再看到 COS 正文 `/project-assets/configuration/<摘要>.json`、图库清单及图片的直连 GET。检查状态、CORS、摘要和首帧显示，保留浏览器、路由和耗时。现有浏览器的已核验缓存可复用，冷启动以独立配置文件验收。

## 3. 验收本机来源与工作台

1. 打开「设置 → 正式配置身份 → 配置和图库读取来源」。改为「Web 部署副本」但先不应用，检查当前来源不变。点击「应用」，若 Web 版本较旧或云端无法确认，核对提示写出的实际版本后确认。
2. 看见 Web 静态配置、图库清单与 `/image-library/` 图片从本域加载。刷新页面确认来源偏好保留，再切回 COS。运行 Data 的来源选项、数据发布模式及其他设备应保持各自的设置。
3. 在隔离浏览器中仅阻断 COS 的配置／图库路径，确认启动面板能重试或改用 Web。再阻断两个来源，确认页面保留已有本地恢复入口与错误信息。
4. 若 COS 正式版本先于 Web 同步，在 COS 来源进入配置工作台与实验室，核对基线为当前 COS 版本。切到 Web 后，两处显示实际副本版本。保留现有草稿再切换、打开并继续编辑，核对草稿、配置基线、审计、用户设置及原有离线快照。
5. Web 旧基线仍可本地核验和下载。要提交发布，先使用当前正式基线合入差异，再进行全局核验和服务端预检。配置发布后的「检查最终 Web 部署」沿用现有入口，COS 模式下按任务指定身份回读 COS。Web 生产镜像及 Data 放行仍按服务器原有两次核验判断。
6. 用已核验的配置与图库准备离线缓存。分别在 COS 和 Web 来源生成并核验，然后以离线模式打开相应快照。检查旧快照仍使用其固定组合，并保留测绘草稿和预填设置。

## 4. 验收设置和镜像弹窗

1. 展开设置一级栏与嵌套详情，核对三角、图标和文字对齐。检查世界数据版本、地图符号、PWA 两个分组，以及 GitHub 镜像和图库维护的图标标题和容器。
2. 镜像弹窗应显示同风格的「数据状态」「配置状态」，按钮在底部依次为「数据同步」「配置同步」。有权限的账户才显示配置同步动作，暂停或繁忙时按原有规则禁用。
3. 展开「最近任务」，在不同主题、缩放、窄屏及矮屏下滚动到底，检查说明下方和底部圆角处没有后方内容露出。检查关闭、缩小、恢复及键盘焦点。用已有任务核对展示即可，只有在确需发起新同步时点击按钮。

## 5. 恢复

读取异常时，用户可以先在本机选用已部署的 Web 副本或已核验缓存。若候选源码部署异常，在 Vercel 将上一个已核验的 Web 部署恢复为 Production，并使公开读源变量与回退版本匹配。复查配置与数据的正式状态，用户原有设置、草稿与离线缓存由当前浏览器保留。
