# ModuleHelp：逐控件参考

[所属区域](../controls/01-workspace-and-files.md) · [覆盖账本](../control-coverage-ledger.md) · [实现](../../../../../src/configStudio/ModuleHelp.tsx)

适用：本手册记录的源码基线；以下为实际声明的控件位置与分支。重复行／动态标题沿用相同参数规则。读值表达式说明 UI 如何读取和回退，动作说明实际写入／状态变化；不是新运行默认值表。进入区域并读取草稿后，按可见条件与锁定状态操作。

通用验收：配置编辑完成后核验／保存、全局核验、原生往返；涉及显示执行显示验证器，涉及业务操作按第一梯度试运行。对话框、排序、折叠和预览也需区分仅 UI 状态与配置写入。

<a id="modulehelp-00e4b6e98b4d"></a>
## `${title}说明` · span · L49

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ModuleHelp；[源码 L49](../../../../../src/configStudio/ModuleHelp.tsx#L49) |
| 类型／读值／回退 | `span`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | 由当前区域、草稿／对话框和调用方权限控制 |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onKeyDown**
```tsx
e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();pinned.current=true;cancel();setOpen(true);}}
```

**onPointerEnter**
```tsx
e => { if (e.pointerType !== 'touch') { cancel(); setOpen(true); } }
```

**onPointerLeave**
```tsx
closeSoon
```

**onFocus**
```tsx
() => { cancel(); setOpen(true); }
```

**onBlur**
```tsx
closeSoon
```

**onPointerDown**
```tsx
e => { beforePointer.current = open; if (e.pointerType === 'touch') { pinned.current = true; cancel(); } e.stopPropagation(); }
```

**onClick**
```tsx
e => { e.preventDefault(); e.stopPropagation(); cancel(); if (e.detail === 0 || !beforePointer.current) { pinned.current = true; setOpen(true); } else close(); }
```

</details>

<a id="modulehelp-c475dd29918d"></a>
## 关闭模块说明 · button · L52

当前模块按配置定义处理记录。修改后先核验有效值与引用，保存成功才会应用；未保存草稿不会改变活动配置。

| 项目 | 当前实现 |
| --- | --- |
| 位置／上下文 | ModuleHelp；[源码 L52](../../../../../src/configStudio/ModuleHelp.tsx#L52) |
| 类型／读值／回退 | `button`；`此操作不直接读取配置值` |
| 范围／单位／锁定 | 本声明未额外给出 min/max；仍受目标类型、模块和整包核验约束，不代表无限范围 |
| 选项／格式 | 按钮执行其动作；输入遵守目标类型。动态列表由当前字段／注册项／绑定表供值，见下方分支与实现 |
| 分支／依赖 | `open` |
| 重复行／动态项来源 | 本声明为单项；公共控件的标题／范围由上级调用提供 |
| 生效阶段与范围 | 当前界面的选择、预览或折叠状态；不直接修改正式配置。是否回写草稿按下方动作区分。 |
| 配套操作 | 遵循[第一梯度实际操作](../../02-feature-design.md)及[核验记录](../../04-validation.md)；先明确任务范围再设置。本项实现来源为当前账本记录的源码版本。 |
| 作用与验证 | 按动作区分 UI 状态、排序／删除、导入导出或当前模块；并非均写配置。按所属区域及第一梯度完成核验、实际效果和保持项检查 |

<details><summary>写入与操作动作（精确追溯）</summary>

**onClick**
```tsx
close
```

</details>
