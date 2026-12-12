# 实际配置片段与交接模板

前三份来自同轮 r172/c27 候选，用于解释完整结构，不是可独立上传的整包。STB 胶囊通过所辖 PLF 的 lines 读取 RLE，采用首去重、固定尾部结构“-上行/-下行”。

- [PLF 经行线嵌套字段](nested-lines-field.json)
- [PLF.staID 继承声明](inheritance-target.json)
- [STB 通用胶囊集合](capsule-collection.json)
- [维护任务输入模板](task-input.json)

运行时原始值示例为 `lines:[{ID:"RLE_A",Avaliable:true}]`，继承不会把 ID 改成对象。将 RLE_A 等示意 ID 换成当前世界中真实且唯一的合法目标后再执行记录验证。
