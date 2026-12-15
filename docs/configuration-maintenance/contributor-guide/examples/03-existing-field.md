# 03：既有采集／再编辑增加可选字段

[示例目录](README.md)

在当前“标准地标”工作流的两个具体输出分类 TPT/WRP/ZTH/LAKz、LAKh 同时增加可选 string 字段 handbookNote。保留已有字段、ID、几何、表和宿主绑定。只给其中一个分类加字段会破坏整组兼容。

1. 在要素设计分别读取两个目标分类，添加字段，保存并核验。
2. 工作流设计读取标准地标，在信息页加 text 控件，槽位 HB_NOTE；设置显示名“教学说明”，不改其他控件。
3. 输出组装增加一行 `handbookNote ← HB_NOTE`，不能只添加输入。
4. 检查编辑设置范围未变化；直接赋值能回填，仍须真实代表记录验证未改字段。
5. 两个节点同属 TPT，因此演示文件交[完整 TPT 树](native/03-existing-field.cairn-category.zip)及[工作流](native/03-existing-field.workflow.json)。树包含原其他分支，不可剪成只有两个节点冒充完整树。

本轮以标准导出／导入器验证当前格式、所有候选字段供值和完整语义；另在真实浏览器中选零洲地标，填写名称／简称／服内 Warp 名和教学说明，以已有样例点几何生成输出。最终记录包含新字段，Level=0 与 Situation=true 保持。见[浏览器输出记录](verification/existing-field-browser.json)。

用这一实际浏览器记录再执行原生编辑路由与回填：命中 `v3-landmark-standard`，HB_NOTE 正确回填；只修改说明后断言其余全部字段完全相同。见[回填记录](verification/existing-field-backfill.json)。不是对所有旧记录、UI 分支或浏览器的全覆盖；真实投稿仍需按自己的目标补测。

![既有工作流的新字段输出](verification/10-existing-workflow-field.png)
