# dsh-skill-manager

DeepSeek Harness 的 **技能管理插件**：在「插件」页面管理 `~/.dsh/skills` 中的 `SKILL.md` 技能，并在会话输入框左下角的 **+ → 技能 skill** 里搜索、置顶和引用技能。

插件当前版本：`1.3.6`，支持 DSH `^0.3.0-rc.2`，已在 Windows 桌面版 DSH `0.3.0-rc.3` 上实测。

> **界面示意图说明**：以下五张界面效果图使用 GemDesign 按插件实装后的交互重绘，图中的工作区、会话、模型计数和技能名称均为虚构占位，不是本机真实截图，也不包含本机实际项目或技能名称。左上角使用用户提供的完整 `deepseek HARNESS` 标识。

## 界面预览

### ① 首页 · 点击输入框左下角加号

加上号后展开「添加 / 指令」菜单；「添加」组第二项是带打开书本图标的 **技能 skill**。图中高亮的是即将点击的技能入口。

![首页点击加号后的菜单](docs/screenshots/home-plus-menu.png)

### ② 首页 · 点击菜单中的「技能 skill」

宽幅技能列表浮层居中显示在首页窗口中央，后面的整个 DSH 界面统一应用高斯模糊。浮层顶部可搜索，每行右侧有图钉；同时完整显示至少 5 个技能，更多内容可滚动查看。

![首页技能列表浮层](docs/screenshots/home-skill-picker.png)

### ③ 首页 · 选中技能后的输入框

点击某个技能后，输入框内出现浅蓝底、蓝色书本图标 + 技能名的引用标签；可以继续输入任务描述后发送。提交时标签会序列化为 `/技能名`，加载对应技能。

![选中技能后的输入框](docs/screenshots/home-skill-selected.png)

### ④ 插件管理 · 技能页签

「插件」页面的第四个页签是「技能」。这里可以查看 `~/.dsh/skills` 中所有有效技能，使用右上角「添加技能」导入，并在每行右侧管理启用开关和删除。

![插件管理技能页签](docs/screenshots/plugin-skills-tab.png)

### ⑤ 插件管理 · 添加技能上传弹窗

点击技能页右上角的「添加技能」打开上传弹窗。可以把 `.zip` 或 `.skill` 文件拖入上传区或点击上传，也可以选择包含根级 `SKILL.md` 的文件夹；选好后点击「确认」导入到 `~/.dsh/skills`。

![添加技能上传弹窗](docs/screenshots/upload-skill-dialog.png)

## 主要能力

- **管理用户技能**：「插件 → 技能」页签会列出 `~/.dsh/skills` 中所有有效技能，包括该目录原本就有的目录技能和顶层 `.md` 单文件技能。
- **导入新技能**：支持 `.zip`、`.skill` 压缩包，也支持在弹窗中选择或拖入包含 `SKILL.md` 的文件夹；技能同目录的 `scripts/`、`references/`、`assets/` 会完整保留。
- **启用 / 禁用 / 卸载**：启用开关通过移动目录实现；禁用后技能不再进入 DSH 技能目录，重新启用即恢复。卸载前有确认弹窗，只删除对应技能文件。
- **查看技能详情**：点击技能行可打开详情弹窗，查看 frontmatter 描述和渲染后的 `SKILL.md` 正文；不提供「运行技能」按钮。
- **输入框技能选择器**：`+ → 技能 skill` 打开宽幅浮层，按名称即时搜索，默认 A–Z（中文按拼音）排序，可图钉置顶，置顶顺序保存在浏览器 localStorage。
- **真实技能引用**：点击技能行会在输入框生成蓝色书本图标 + 技能名的 composer reference chip。提交时序列化为 `/技能名`，走 DSH 自带的 skill gesture，加载并执行对应技能，而不是纯视觉标签。
- **统一技能图标**：使用 Ardot 设计的打开书本轮廓，左右页面各有三行短横线表示页面有内容。输入框加号菜单中的「技能 skill」为灰色版本；技能列表、引用标签、插件管理的已装技能列表与详情使用同一几何的蓝色版本。
- **全窗口高斯模糊**：打开技能列表时，整个 DSH 程序窗口的背景应用 `backdrop-filter: blur(14px)`；列表在活动会话中居中于对话内容区域，在 DSH 首页居中于整个窗口。

## 安装

### 方式一：在 DSH 中填入 GitHub 仓库地址

1. 打开 DSH 的 **插件** 页面，点击 **添加插件**。
2. 在 **包名或地址** 中填入：

   ```text
   https://github.com/zoey-fortune/dsh-skill-manager
   ```

3. 点击 **安装**，按界面提示启用 `dsh-skill-manager`。
4. 安装后可在 **插件 → 技能** 看到技能页签，或在任意会话输入框左下角的 **+ → 技能 skill** 打开技能列表。

> 该方式需要本机能访问 GitHub，并由 DSH 的插件安装机制完成拉取。升级其他第三方插件时，请按 DSH 提示先卸载旧版再安装新版。

### 方式二：使用 Release 压缩包

1. 打开 [Releases](https://github.com/zoey-fortune/dsh-skill-manager/releases/latest)，下载 `dsh-skill-manager-1.3.6.zip`。
2. 解压压缩包。
3. 在 DSH 打开 **插件 → 添加插件**，在 **包名或地址** 中填入解压后 **包含 `package.json` 的目录的绝对路径**（例如 `C:\Users\you\Downloads\dsh-skill-manager`）。
4. 点击 **安装** 后启用插件。

压缩包也可以用于离线安装。插件没有构建步骤和第三方运行依赖；Host 端只使用 Node 内置模块，浏览器端只使用 DSH 提供的共享 React。

## 使用指南

### 1. 在「插件 → 技能」中管理技能

- 列表显示已安装技能的图标、名称与描述。右上角 **添加技能** 打开上传弹窗。
- **导入**：选择或拖入 ZIP / `.skill` 文件，或选择技能文件夹，确认后写入 `~/.dsh/skills` 顶层。同名技能不会被覆盖；需要覆盖时请先删除旧技能。
- **启用 / 禁用**：开关会把技能目录移入或移出 `~/.dsh/skills/.dsh-skill-manager-disabled/`。禁用的技能不会出现在 DSH 的技能目录里；重新启用后恢复。
- **删除**：红色垃圾桶会先弹出确认框；确认后才会从本机删除。
- **详情**：点击技能行查看渲染后的 `SKILL.md` 正文，并在右下角进行启用、禁用或卸载。

### 2. 在输入框中搜索和选择技能

1. 在任意会话（或 DSH 首页）输入框左下角点击 **+**。
2. 在「添加」分组中点击第二项 **技能 skill**。
3. 技能列表浮层会显示最近可用的技能，并在顶部提供搜索框：
   - 输入名称中的任意文字即可过滤，不区分大小写；
   - 每行右侧图钉可置顶 / 取消置顶；
   - 点击技能行（图钉以外区域）会把该技能作为蓝色引用标签放入输入框。
4. 提交消息时，引用标签会序列化为 `/技能名 ` 并触发 DSH 的技能加载机制；模型的后续步骤会拿到对应 `SKILL.md` 作为技能指令。

按 `Esc` 或点击浮层外可关闭列表。活动会话中列表会居中于顶部标签栏以下、输入框以上的对话内容区域；首页则居中于整个窗口。

## 技能格式与导入限制

`SKILL.md` 需要使用 YAML frontmatter：

```markdown
---
name: my-skill
description: 说明这个技能在什么任务下使用，以及它能做什么。
---

这里是模型加载技能后看到的完整指令。
```

- `name` 必填，必须是小写字母、数字和连字符组成的 kebab-case；`description` 必填。
- 支持 DSH 的 `whenToUse`、`disable-model-invocation`、`user-invocable` 等技能字段。设置 `disable-model-invocation: true` 的技能会显示为不会自动调用。
- 文件夹需要包含 `SKILL.md`；ZIP / `.skill` 支持普通 ZIP（Deflate / Store），压缩包可以带一层外层目录，也可以包含多个各有 `SKILL.md` 的技能文件夹。
- 一次导入最多 1000 个文件、解压后总计 32 MB。出于安全考虑，不支持带密码的 ZIP、ZIP64、分卷 ZIP、符号链接或包含 `..` 的越界路径。

## 存储与自动加载

- 所有技能都直接存放在 DSH 标准用户技能目录：`$DSH_HOME/skills/`，未设置 `DSH_HOME` 时为 `~/.dsh/skills/`。
- 目录技能位于 `<技能目录>/SKILL.md`；也支持顶层 `<name>.md` 单文件技能。插件不把技能复制到私有目录，添加后立即写入技能根目录。
- DSH 的 `skill-filesystem` 会扫描这个目录；插件同时在 Host 全局层注册技能提供器（`user-dsh`，优先级 400），让没有挂载 `skill-filesystem` 的预设也能读取同一批已启用技能。在已有提供器的预设中，预设层读取优先，但两边读取的是同一批文件。
- 技能启用、禁用、添加、删除会移动或修改 `~/.dsh/skills` 并立即失效相关技能目录缓存；新会话和已有会话的下一步都能看到变化。
- 模型是否自动选择某个技能，仍取决于会话预设是否启用了技能目录 / 技能工具，以及模型对任务与 `description` 的匹配判断。插件不发送额外网络请求，也不运行独立的模型分类器，也不会自动执行技能里的脚本。
- 通过本插件添加的技能和目录中已有的其他技能一样，属于受信任的本地指令；请只导入你信任的技能。

### 旧版本迁移

如果旧版本曾把技能放在 `$DSH_HOME/data/dsh-skill-manager/skills/`，新版首次加载时会自动迁移到 `$DSH_HOME/skills/`，旧 `state.json` 中记录的禁用状态会保留并移动到隐藏目录。迁移完成后旧的 `state.json` 和空目录会被清理。

## 兼容性

- 运行环境：DSH `^0.3.0-rc.2`；在 Windows 桌面版 DSH `0.3.0-rc.3` 验证。
- Host 端只使用 Node 内置模块；浏览器端为动态 Client 模块，只使用共享 React，不导入 Harness 私有 Client 包。
- 主要限制：技能的自动选择依赖 DSH 的技能目录 / `skill` 工具机制；不支持旧版 `.doc` 等与技能无关的格式。ZIP 解包只支持普通 ZIP。

## 项目结构

```text
dsh-skill-manager/
├─ client.js          # 浏览器端：插件页签、管理界面、输入框技能浮层与引用
├─ index.js           # Host 入口：页面数据、技能提供器与 API
├─ lib/
│  ├─ frontmatter.js  # SKILL.md frontmatter 解析
│  ├─ skill-manager.js# 用户技能目录读写、迁移与导入
│  └─ zip.js          # 安全 ZIP 解析
├─ locale/            # 中英文界面文案
├─ icon.svg           # 插件图标
├─ cordis.patch.yml   # DSH bundle 入口
├─ tests/             # Node 后端测试
├─ test-fixtures/     # 导入流程示例
├─ docs/screenshots/  # GemDesign 重绘的界面示意图
└─ package.json
```

## 开发与测试

需要 Node.js（支持 `node --test` 的版本即可）。

```bash
git clone https://github.com/zoey-fortune/dsh-skill-manager.git
cd dsh-skill-manager
npm test
npm run check
```

当前测试覆盖 frontmatter 解析、ZIP 路径穿越拒绝、导入写入用户技能根、启停移动、ZIP 多技能、错误导入不落盘、重启后状态、既有目录 / 单文件技能管理，以及旧数据迁移；共 9 项通过。界面关键路径在 DSH `0.3.0-rc.3` 上做过实机验证，包括首页与会话浮层定位、全窗口高斯模糊、技能列表搜索、图钉置顶、技能引用标签、上传与详情弹窗。

版本变化见 [Releases](https://github.com/zoey-fortune/dsh-skill-manager/releases)。
