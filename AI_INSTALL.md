# Ryan-WeStudio 开源版 — AI Agent 安装指引

> 🤖 **本文档供 AI Agent 阅读与执行。**
> 当用户要求你从 GitHub 仓库安装或更新 `ryan-westudio` 开源版时，请按以下步骤直接安装依赖并构建。

---

## 1. 检查运行环境

在终端中检查当前机器的 Node.js 与 npm 版本：

```bash
node -v
npm -v
```

- **要求**：Node.js **22.12.0** 及以上版本。
- 若当前环境未安装 Node.js 或版本低于 `22.12.0`，请暂停安装，明确告知用户需要先安装或升级到 Node.js 22.12+。

---

## 2. 确定当前宿主环境的 Skills 安装目录

先确认当前宿主：**千问桌面端（Qianwen）**和**千问办公（QwenWork）**是两个不同产品，分别按对应小节操作；其他 Agent 使用后面的路径表。

### 千问桌面端（Qianwen）：构建后导入，不是复制到技能目录

千问按当前用户的本地技能清单加载技能。即使磁盘上已有 `ryan-westudio/SKILL.md`，也不代表它已登记。不要使用千问办公的目录或连接器，不要手工修改技能清单。

1. **先查千问自己的技能列表。** 如已有启用的开源版，从登记条目确认实际加载的副本和版本；版本无需更新时直接去第 5 节验证，不要重复导入。如果只是目录存在、没有对应条目，应按首次导入处理。
2. **在千问技能目录之外准备导入源。** 按第 3 节 A 获取正式 Release，但把克隆位置换成新建临时工作目录下的 `ryan-westudio`。在这份源目录按第 4 节安装依赖并构建，确认根目录含 `SKILL.md`、运行依赖和 `dist/index.html`。不要先把源码克隆进千问的 `skills` 目录。
3. **通过千问客户端提供的本地技能导入入口，导入整个已构建目录。** 当前会话能调用该入口时由 Agent 完成；只有客户端要求用户选择文件或确认时，才请用户操作。不要只导入 `SKILL.md`。更新前须经用户同意，先保存稿件、退出编辑器并备份用户文件，再通过宿主支持的更新或重新导入流程处理；遇到同名冲突先确认，不要直接对受管副本运行第 3 节 B 的目录替换脚本。
4. **以登记结果为准。** macOS 上观察到千问在 `~/Library/Application Support/Qianwen/qwen-agent/<用户标识>/skills/` 下生成带后缀的受管副本。该路径仅用于排查，不是安装目标；不要猜标识或后缀。Windows 等其他系统同样通过客户端导入并查询实际登记位置，不套用 macOS 路径。继续第 5 节验证，不要再执行通用安装步骤。

### 千问办公（QwenWork）

先查看当前千问身份的技能列表（查询方式见第 5 节）。如果已有 `ryan-westudio`，确认该条目对应的本地位置，走第 3 节的更新流程，不要另装一份。

首次安装时，优先使用千问当前会话明确提供的**用户技能目录**。若宿主未给出位置，按下表核实；表中路径是父目录，`<当前身份ID>` 是占位符，不要原样创建。

| 千问办公运行环境 | 如何定位 |
| --- | --- |
| macOS | 千问办公 2.5.1 实测位置为 `~/.qwenworkcn/v2/1/identities/<当前身份ID>/skills/`。其他版本以宿主实际配置为准。 |
| Windows | 在本机 PowerShell 的 `$HOME` 下检查 `$HOME\.qwenworkcn\v2\1\identities\<当前身份ID>\skills\`。这是待真机验证的候选布局，不是默认路径；不存在时不要按模板创建。 |
| Linux 或其他环境 | 只使用宿主明确提供的位置。若终端在 WSL、容器或远程机器，而千问运行在桌面宿主上，不要装进终端的 `~`；请切回宿主环境。 |

只有确认目录属于当前身份、且客户端允许直接安装，才继续。仅凭目录存在不能确定身份；有多个候选或无法判断时，先请用户确认，不要选第一个或装到所有身份。不要回退到 `~/.agents/skills/`、`~/.qwenwork/skills/`，也不要仅凭 `~/.qwenworkcn/skills/` 存在就选它。若客户端要求通过界面导入或审批，按其提示操作，不绕过限制。

### 其他 Agent

| AI Agent 宿主环境 | 默认安装目标路径（macOS / Linux） | Windows 对应路径 |
| --- | --- | --- |
| **Claude Code** | `~/.claude/skills/ryan-westudio` | `%USERPROFILE%\.claude\skills\ryan-westudio` |
| **Codex / OpenCode / 通用 Agent** | `~/.agents/skills/ryan-westudio` 或 `~/.codex/skills/ryan-westudio` | `%USERPROFILE%\.agents\skills\ryan-westudio` |
| **Cursor** | `~/.cursor/skills/ryan-westudio` | `%USERPROFILE%\.cursor\skills\ryan-westudio` |
| **其他 Agent（Antigravity / Kimi Code / Qoder / Workbuddy / 豆包电脑版等）** | 使用你当前环境实际配置并能识别的 `skills/ryan-westudio` 目录 | 同左 |

优先使用当前宿主实际配置的目录；无法确定时，先请用户确认，不要猜测或安装到所有 Agent。确认后再创建缺少的父级目录。

---

## 3. 拉取开源版仓库并保护已有安装

请先检查目标路径 `<SKILLS_DIR>/ryan-westudio` 是否已经存在：

### 情况 A：首次全新安装（目标目录不存在）

从 [GitHub 最新正式 Release](https://api.github.com/repos/RyanChen1997/ryan-westudio/releases/latest) 读取 `tag_name`，确认不是草稿或预发布，且标签格式为 `v主.次.补丁` 或 `主.次.补丁`（各段为数字）。若请求失败、没有正式 Release 或标签无效，停止并说明原因，不要改装 `main`。

将下方 `<正式tag>` 替换为返回的实际标签（保留原有的 `v` 前缀，如有），只克隆该版本：

```bash
git clone --depth 1 --branch "<正式tag>" https://github.com/RyanChen1997/ryan-westudio.git "<SKILLS_DIR>/ryan-westudio"
```

### 情况 B：更新已有安装（目标目录已存在）

先确认它是开源版。运行 `node scripts/check-update.mjs` 获取 GitHub 正式 Release。在用户同意后，从 Skill 目录之外运行 `node "<Skill绝对路径>/scripts/install-update.mjs" <确认的tag>`。新版构建通过才替换，并输出完整旧目录的备份路径。若旧版没有这个脚本，下载同一个正式 tag 到临时目录，构建通过后再备份并替换。不要拉 `main`、覆盖 Pro 或删除用户稿件。

---

## 4. 安装依赖并构建本地编辑器

首次安装时进入安装目录，安装完整依赖（含前端构建所需的 devDependencies）并执行构建：

```bash
cd "<SKILLS_DIR>/ryan-westudio"
npm ci --include=dev
npm run build
```

---

已有安装若已通过更新脚本完成构建和替换，直接验证，不要在目标目录重复构建。

## 5. 验证安装结果

构建完成后，请检查以下内容是否就绪：

1. 实际安装目录中的 `SKILL.md` 存在且可读取。对千问桌面端，检查清单指向的受管副本，不是导入源目录。
2. 同一目录中的 `dist/index.html` 已成功生成（本地编辑器前端产物）。
3. **仅千问桌面端：**确认 `ryan-westudio` 已登记为本地导入且已启用；新开千问会话后，确认能按名称调用，并从受管副本启动编辑器。无法验证新会话时，只报告「已登记并启用，新会话加载待确认」。若保留了导入源，向用户区分源目录和实际加载目录；未经用户确认，不删除任一份。
4. **仅千问办公：**若千问办公连接器可用，调用 `qw_query({ key: "qwenwork.settings.skills" })`，确认 `userSkills` 中有 `folderName` 为 `ryan-westudio` 的条目且未禁用。若无法查询或当前会话未刷新，请用户新开千问会话，在技能列表中确认。前两项通过但尚未确认技能可见时，只报告「编辑器已构建，千问识别待确认」，不要报告安装成功。

---

## 6. 向用户汇报并说明调用方式

确认安装与构建成功后，请向用户简洁汇报：

1. **安装结果**：报告已安装的版本和绝对路径。如果当前会话尚未发现 `ryan-westudio`，提醒用户新开 Agent 会话后再调用。
2. **如何使用**：告诉用户现在可以通过以下任意方式调用：
   - **发文章链接或本地文稿**：「用 `ryan-westudio` 帮我把这篇文章排成公众号版式：`<链接或文件路径>`」
   - **直接排当前对话里的文章**：「用 `ryan-westudio` 把刚才在对话里写好的这篇文章排成公众号版式」
   - **用本地图片加图或换图**：「在当前文章的第二节后插入 `<本地图片路径>`」。

## 转到 Pro

只有用户明确要求从当前免费版转到 Pro 时，才读取[官网公开安装指引](https://westudio.airyanchen.cc/install/pro)。日常排版、安装和更新免费版不依赖客户端或 Pro 账号。

1. 说明本次只切换当前免费版。Pro 校验、构建通过后，原目录会完整备份到 Skill 扫描范围之外，不直接删除。先取得用户确认，保存文章并退出编辑器。
2. 按官网指引在 Skill 外运行客户端，使用 `upgrade --from "<当前免费版绝对路径>"`。不支持的项目目录、开发仓库、受管导入或共享链接请先停止并核对，不改其他安装。
3. 将短码和官网链接展示给用户。用户本人确认设备并按需开通，已有权益不用重复购买。不要索取或复制推送 Key。命令返回等待状态时，在用户完成后重跑原命令。取消或构建失败时继续使用原版。
4. 成功后报告实际版本、目录及旧版备份位置，提示在新会话确认加载 `ryan-westudio-pro`。存在恢复记录时，先核对备份和原位置，不清除锁或再次覆盖。
