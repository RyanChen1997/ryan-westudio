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

目标是让当前 Agent 能加载 `ryan-westudio/SKILL.md`。千问办公按以下身份规则定位；其他 Agent 使用后面的路径表。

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

1. `<SKILLS_DIR>/ryan-westudio/SKILL.md` 存在且可读取。
2. `<SKILLS_DIR>/ryan-westudio/dist/index.html` 已成功生成（本地所见即所得编辑器前端产物）。
3. **仅千问办公：**若千问办公连接器可用，调用 `qw_query({ key: "qwenwork.settings.skills" })`，确认 `userSkills` 中有 `folderName` 为 `ryan-westudio` 的条目且未禁用。若无法查询或当前会话未刷新，请用户新开千问会话，在技能列表中确认。前两项通过但尚未确认技能可见时，只报告「编辑器已构建，千问识别待确认」，不要报告安装成功。

---

## 6. 向用户汇报并说明调用方式

确认安装与构建成功后，请向用户简洁汇报：

1. **安装结果**：报告已安装的版本和绝对路径。如果当前会话尚未发现 `ryan-westudio`，提醒用户新开 Agent 会话后再调用。
2. **如何使用**：告诉用户现在可以通过以下任意方式调用：
   - **发文章链接或本地文稿**：「用 `ryan-westudio` 帮我把这篇文章排成公众号版式：`<链接或文件路径>`」
   - **直接排当前对话里的文章**：「用 `ryan-westudio` 把刚才在对话里写好的这篇文章排成公众号版式」
   - **用本地图片加图或换图**：「在当前文章的第二节后插入 `<本地图片路径>`」。
