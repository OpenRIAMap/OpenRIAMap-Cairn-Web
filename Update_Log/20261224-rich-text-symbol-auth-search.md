# 关于／公告、显式符号避让、登录反馈与搜索框联合修复候选

2026-12-24；基于最新 Web main（运行源码沿用 #117） `81a21785f4ca92c86aceea0311b03df50e96e874`。本记录为源码候选，不代表已经合并、部署或 COS 发布。

- 关于／公告使用按需加载的 Tiptap／ProseMirror；保留 c27 正文、草稿、稳定公告编号和提醒条件。格式可开关、光标后续输入、选区回显、链接编辑和撤销重做；默认纯文本粘贴。
- 普通真实 Point important 标签的显式 symbol 选择优先于默认豁免；自身与外部符号共用可见边界。保留首选优先、八邻候选、自身保护、BUD 和线。STA 最小单分类包只在四个可见分支追加 symbol。
- 已登录无权限、权限查询失败及 OAuth 失败分开反馈；可信弹窗回传并关闭，不能关闭时页面可读。权限、缓存与公告登录判断不变；GitHub 外部 404 继续待核验。
- 桌面／移动地图搜索输入区与左侧外壳同底色，不改搜索与定位。

沿用 c27／COS，不需要 Pipeline／SCF／CAM 等变更，不替换图件或正式正文，保留设置与有效离线快照。[逐轮部署／回退说明](../docs/rich-text-symbol-auth-deployment.md)；[控件参考](../docs/configuration-maintenance/contributor-guide/reference/catalog/RichTextComponents.md)；[隔离练习](../docs/configuration-maintenance/contributor-guide/examples/09-rich-text-and-explicit-symbol.md)。长期回收、压缩、Worker、图库分层、增量镜像与排版扩展继续暂缓。

完整 CI 首轮发现五处新增编辑控件缺少本地帮助绑定，以及 c18 浏览器脚本仍假定旧编辑器的即时回写／“普通文本”按钮。已补齐本地帮助，并让原有断言通过原生选区与显式保存验证新编辑器；格式保留与清除、输入缓冲、公告队列等原断言保留。

同组的工作流反馈测试也改为操作新链接编辑框，等待延迟加载完成并显式保存；保留默认链接样式、局部地址替换、无嵌套链接、格式保留、非法地址拒绝与报告语言切换的原断言。
