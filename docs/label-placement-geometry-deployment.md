# 通用标签定位与 BUD 几何锚点修复：逐轮部署

本轮沿用 c27／COS。源码修复与配置合包分别验收，本文不表示已经合并、部署或正式发布。用户执行合并和 COS 发布。

## 范围与保持

Web 基线：`f6624a1b16aa0aeb883d1d059b9353625d1c0366`（包含 #113 与随后 r181 静态镜像）。恢复 C 不追加候选位移、作者偏移应用一次；保留点自身避让与原方向／稳定配置；缓存排除绝对屏幕坐标，保留真实尺寸／字体／几何变化的失效。固定候选仍可因自身碰撞而隐藏，不能自动添加其他方向。

配置生成基线：COS r181／c27，SHA-256 `6212548b0c16f5c39db6fa8b51dc240bfc9ca00aa239b201fda7ec637de09eac`。该身份须在导入前重新核对，正式 r 由服务端分配。

| 节点 | 配置变化 |
| --- | --- |
| RIL/SBP 默认图标分支 | icon 与 fallback 改 geometry、符号偏移 0/0，withLabel 保留 |
| BUD/NOM/CRG、PUB、CUL 的低 zoom 点表示分支 | icon 与 fallback 仅 anchor 改 geometry，原 `(0,3.7)` 偏移及 withLabel 保留 |
| BUD/SUB/BUM/COM 的 geometryWithPoint 分支 | icon 仅 anchor 改 geometry；原偏移、withLabel 及已有回退均保留 |

共 5 个节点、9 处 anchor 与 SBP 的 2 处 Y 值变化。STA 配置、共享模板、工作流、数据、权限与队列保持。PWA／离线、玩家定位、跨规则预览和 COS 发布回读保持；无 Pipeline、SCF、CAM、CORS 或 EO 操作。

## 第一轮：部署 Web

1. 核对修复 PR 的最终检查与代码差异，合并后等待对应合并提交的 Vercel Production Ready。
2. 正式域名打开开发者工具，执行只读部署身份核验：

   ```js
   const nonce = crypto.randomUUID().replaceAll('-', '');
   const identity = await fetch('/api/deployment-identity?nonce=' + nonce, {cache: 'no-store'}).then(r => r.json());
   console.log({nonceMatches: identity.nonce === nonce, ...identity});
   ```

   environment 应为 production，commitSha 对应合并提交，nonceMatches 为 true。配置接口仍应为 mode=cos／c27。
3. 用当前正式配置核对 C／偏移、面图标跟随、STA、点叠在线上、道路线名称和小幅平移。当前 STA 模板 N 排首位，placement=E 不表示“只允许右侧”；候选策略没有在本轮被改写。
4. 显示验证器临时将候选限制为 E/W，分别验证方向；保持同一候选，将 X 从 10 改 25，检查实际位移增加 15 CSS px。练习草稿不发布，不覆盖原草稿。

## 第二轮：导入配置并发布 COS

1. 先保存／备份现有草稿与当前正式配置。若正式基线已经更新，比较并从最新基线重建包，不用旧完整包覆盖后来修改。
2. 使用工作台的**完整配置包导入**入口，选择交付的 `.cairn-config-v3.zip`。本包跨 RIL 与 BUD，不是单分类文件，不放进分类或数据中继包入口。
3. 查看差异：仅上述 5 个节点的预期字段变化，BUD 只变 anchor，STA 完全不变。确认候选保存、全局核验和显示验证通过。
4. 用渔屋／抹岚仓库／抹兰神社／参道公园、B03 等楼层成员核对图标不随名称宽度和候选切换移动。BUD 保留 3.7px 局部偏移，其目标不是同时改成零偏移正中心。SBP 默认图标则为 0/0，仍按 withLabel 显隐。
5. 由维护者沿原流程发布到 COS，确认“COS 正式配置回读”成功；新 r 由服务端分配，c27 保持。原 SBP 单分类包已包含在本包中，无需重复导入。

## 第三轮：联合验收与留档

重新进入地图，核对新的配置身份、正文摘要及图库配套。分别检查图标／基础回退、长短名称与换行、平移／缩放、STA 各分支、线要素叠线、预览、玩家详情和正常／离线入口。

保留草稿、用户设置与有效离线快照，不以清空浏览器数据或强制重装 PWA 验收。Web 副本／Data 沿现有手动或定时流程同步，原有生产核验和 Data 放行门禁保持。

回退时分别操作：Web 选择已知生产部署并说明其布局缺陷；配置从备份恢复本轮目标字段后重新核验发布，保留期间其他修改。保持 COS 模式。
