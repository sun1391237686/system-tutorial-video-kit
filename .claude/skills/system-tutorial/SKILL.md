---
name: system-tutorial
description: 基于 Remotion + Playwright + edge-tts，用 YAML 脚本自动生成系统操作教学视频。
metadata:
  tags:
    - remotion
    - playwright
    - tutorial
    - video-generation
    - tts
    - screen-recording
---

## 触发方式

用户可以在 Claude Code 中输入：

```
/system-tutorial
```

或直接描述需求，例如：

> 帮我做一个 MateClaw 自部署 AI 操作系统的介绍视频，分辨率为 1920x1080。

## 何时使用

当用户需要生成以下类型视频时使用本 Skill：

- 网页后台操作教程
- 系统设置/软件安装演示
- SaaS 产品功能介绍
- 命令行或混合界面教程

## 何时不使用

以下场景不适合使用本 Skill：

- 只需要普通视频剪辑，而非屏幕操作录屏
- 目标流程无法通过 Playwright 自动化（如需物理设备、复杂身份验证且无测试账号）
- 用户未安装 Node.js、FFmpeg、Chrome 等前置依赖，且无法即时安装

## 前置依赖

执行本 Skill 前，请确保环境已满足以下条件：

- Node.js 18+
- FFmpeg（runner 录制切分视频需要，需放到项目根目录 `ffmpeg/`）
- Playwright Chromium 浏览器（屏幕录制需要）
- Chrome Headless Shell（Remotion 渲染需要，需放到项目根目录 `chrome-headless-shell-win64/`）
- 可访问微软 Edge 在线 TTS 服务的网络环境
- 已运行 `npm run setup` 安装根目录、`template/` 和 `runner/` 的依赖

### 环境检查

执行前建议先验证依赖是否就绪：

```bash
node -v          # 需要 ≥ 18
../ffmpeg/ffmpeg.exe -version  # runner 使用项目根目录的 ffmpeg
```

### 安装项目依赖

```bash
npm run setup
```

或手动分别安装：

```bash
npm install
cd template && npm install
cd ../runner && npm install
```

### 安装 Playwright 浏览器

```bash
cd runner
npx playwright install chromium
```

### 准备 Runner 专用 FFmpeg

`runner/src/record.ts` 使用项目根目录相对路径 `ffmpeg/ffmpeg.exe`。Windows 可自动下载：

```bash
cd runner
npm run download-ffmpeg
```

或手动复制系统 FFmpeg：

```bash
# Windows PowerShell
Copy-Item -Recurse -Force "C:\path\to\ffmpeg\bin\*.exe" "../ffmpeg/"

# Git Bash / Linux / macOS
cp /path/to/ffmpeg/bin/* ../ffmpeg/
```

验证：

```bash
../ffmpeg/ffmpeg.exe -version
```

### 准备 Chrome Headless Shell

`template/remotion.config.ts` 指定了浏览器路径为项目根目录的 `chrome-headless-shell-win64/chrome-headless-shell.exe`。

自动准备：

```bash
cd template
npx remotion browser ensure
```

如果 Remotion 把浏览器下载到 `template/node_modules/.remotion/...`，需要复制到项目根目录：

```bash
# Windows PowerShell
Copy-Item -Recurse -Force "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64" "../chrome-headless-shell-win64"

# Git Bash / Linux / macOS
cp -r "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64" "../chrome-headless-shell-win64"
```

验证：

```bash
npx remotion browser ensure
```

应输出 `Has browser at ../chrome-headless-shell-win64/chrome-headless-shell.exe`。

如果以上任何一条检查失败，提示用户按 README.md 中的「依赖要求」安装对应软件，或协助其完成安装后再继续。

## System Prompt 核心约束（AI 生成脚本时必须遵守）

将以下内容植入 AI 的 System Prompt。它是不可逾越的红线，用于杜绝“点击即响应”导致的音画不同步。

### 强制约束：真实环境交互模拟

你正在为一个存在网络延迟的真实浏览器环境生成脚本，而非理想的本地 Demo。你必须遵守以下规则：

1. **耗时预演机制（Mandatory）**：
   在生成最终脚本前，必须在内部逻辑中模拟一遍操作流程。任何涉及数据请求（点击按钮、页面跳转、搜索查询）的操作，必须自动预留 1–5 秒的“加载耗时”。严禁出现操作瞬间完成的描述。

2. **字幕覆盖原则**：
   字幕（即 `narration`）的出现时机必须早于点击操作，且持续时间必须覆盖整个加载过程。
   - 错误示例：点击按钮 -> 显示结果（字幕短促）。
   - 正确示例：点击按钮 -> （字幕持续：正在加载数据...）-> 显示结果。

3. **防变形指令**：
   无论用户输入多么简略，你都必须补全加载等待时间。如果检测到连续操作（如点击 A 后立即点击 B），且中间没有加载描述，你必须自动插入“系统响应”、“加载中”或“渲染页面”的缓冲时段，并在 YAML 中用 `wait` / `wait_for_selector` / `wait_after` 表达。

4. **输出格式**：
   在生成最终 YAML 前，必须先按以下四列输出分镜计划，以便人工复核节奏：

   | 时间戳 | 操作 | 画面/加载状态 | 旁白/字幕 | 预估耗时 |

   其中“画面/加载状态”必须明确写出 loading、骨架屏、spinner、toast 等真实状态。

> 这些约束会与本 Skill 后续“分段创作规则”共同生效。

## 领域专用约束

不同目标网站的交互模式差异很大。本 Skill 在生成脚本时，会根据用户描述的目标类型自动拼接对应的领域约束。

| 目标类型 | 约束文件 |
|---|---|
| 后台管理系统（SaaS / ERP / CMS） | `domains/admin.md` |
| 移动端 H5 / 小程序 Web-View | `domains/mobile-h5.md` |
| 文档站 / 官网 / 内容站点 | `domains/docs-site.md` |
| 系统级桌面操作 / OBS 素材 | `domains/obs-system.md` |

如果用户未明确类型，先通过 1–2 个问题确认，再选择对应约束。

## 标准输入

用户可以提供以下任一形式：

1. **已写好的 `tutorial.yaml`**：直接放入 `template/tutorial.yaml`
2. **自然语言描述**：由 AI 转换为 `tutorial.yaml`
3. **示例名称**：如 "参考 examples/artd-pro-tutorial.yaml 做一个类似的"

## 写 YAML 前必读

生成或修改 `tutorial.yaml` 前，必须先读取以下参考文件：

- `docs/schema.md`：了解所有字段、类型和默认值
- `examples/artd-pro-tutorial.yaml` 或 `examples/mixed-tutorial.yaml`：参考完整结构和 narration 写法
- `obs/README.md`（如果涉及系统级 OBS 素材）

不要凭记忆编造字段，所有配置必须以 `docs/schema.md` 为准。

## 前置：分镜拆分与预演（关键）

当用户用自然语言描述需求、或要求你代写 `tutorial.yaml` 时，**不要直接生成最终 YAML**。必须先完成以下步骤：

### 1. 拆分 Segment 并列出分镜计划

根据用户描述的操作流程，按 Segment 切分规则把步骤分组，生成一份**分镜计划**告诉用户。分镜计划必须采用以下四列格式，以便复核节奏：

```markdown
## 分镜计划

- **Segment 1：登录平台**

  | 时间戳 | 操作 | 画面/加载状态 | 旁白/字幕 | 预估耗时 |
  |---|---|---|---|---|
  | 00:00 | navigate 到登录页 | 页面白屏 → 表单渲染完成 | 大家好，今天演示后台登录流程。 | 3.0s |
  | 00:03 | input 用户名/密码 | 输入框已可交互 | 输入账号密码。 | 2.0s |
  | 00:05 | click 登录按钮 | 按钮置灰，出现 Spinner | 点击登录后，系统需要验证身份。 | 3.0s |
  | 00:08 | wait_for_selector 工作台 | 加载完成，进入首页 | 登录成功，进入工作台。 | 2.0s |

- **Segment 2：进入门店榜单**

  | 时间戳 | 操作 | 画面/加载状态 | 旁白/字幕 | 预估耗时 |
  |---|---|---|---|---|
  | 00:10 | navigate → 平台首页（恢复状态） | 页面加载中 | 回到平台首页。 | 2.0s |
  | 00:12 | click 评级管理 | 菜单展开动画 | 点击左侧评级管理菜单。 | 1.5s |
  | 00:13 | click 门店榜单 | 表格区域 skeleton → 数据返回 | 等待榜单数据加载。 | 4.0s |
  | 00:17 | scroll 浏览数据 | 表格行逐行渲染 | 数据加载完成，浏览榜单。 | 3.0s |
```

每份计划必须说明：
- 分成几个 segment
- 每个 segment 里有哪些操作步骤
- 每个 segment 的 `narration` 大意，且必须覆盖对应“画面/加载状态”的耗时
- 哪里需要 OBS 素材（如果有）
- 预估总时长是否和 narration 语速匹配

**等用户确认分镜计划后，再生成 `tutorial.yaml`。**

### 2. 提醒用户预演并计时

确认分镜后、生成 YAML 前，必须提醒用户：

> 建议你先手动预演一遍这些操作，估算每个 segment 实际耗时。narration 的语速大约是：
> - 中文：每秒 4～5 个字
> - 英文：每秒 2～3 个词
>
> 如果某个 segment 操作很快（如 3 秒），narration 也尽量控制在 3～5 秒；如果操作本身很长（如系统安装），narration 可以适当加长或拆分成多个 segment。

### 3. 按预演时间调整 narration

根据用户反馈的预演耗时，调整每个 step 的 `narration` 长度，确保：

- narration 时长 ≥ segment 实际操作所需时间（否则视频会被加速过快）
- narration 时长不要远超操作时间（否则视频会慢放过明显）
- 单个 narration 中文不超过 40 字，英文不超过 80 字符

如果用户无法预演，按默认值生成，并在执行后根据 `prepare-metadata.ts` 输出的 playbackRate 提示用户是否需要调整 narration。

## 标准执行流程

必须按顺序执行以下步骤：

```bash
# 1. 生成音频和字幕
cd template && npm run generate

# 2. 录制屏幕
cd ../runner && npm run record

# 3. 生成 Remotion 元数据
cd ../template && npm run build

# 4. 渲染最终视频
cd ../template && npm run render
```

或在根目录一键执行：

```bash
npm run all
```

## 关键规则

### 1. tutorial.yaml 是单一真相源

所有操作、配音、样式配置必须在 `tutorial.yaml` 中声明。禁止在代码里硬录操作步骤。

### 2. 步骤必须唯一 ID

每个 step 必须有唯一的 `id`，用于生成点击动作日志和调试。

```yaml
steps:
  - id: "click_login"
    type: "click"
```

### 3. selector 选择器策略

优先使用稳定的选择器，按优先级：

1. `data-testid="xxx"`（最稳定）
2. `[aria-label="xxx"]` / `[role="button"]`
3. `input[name="xxx"]` / `button[type="submit"]`
4. `:has-text("文本")`（兜底）

如果用户没指定 selector，优先尝试属性选择器，最后再用文本。

### 4. 视频时长由音频决定

TTS 生成的音频时长决定 Composition 总时长。浏览器视频被自动切成多个 segment，每个 segment 使用独立的 `playbackRate` 与对应音频片段对齐。OBS 片段按自身时长直接叠加。

- 视频比音频短 → 放慢该 segment 的视频
- 视频比音频长 → 加速该 segment 的视频
- 每个 segment 的误差不会扩散到其他 segment

### 5. 录屏分辨率必须一致

`tutorial.yaml` 中的 `metadata.resolution`、Playwright 的 viewport、Remotion Composition 的 width/height 三者必须一致。

### 6. 禁止在 Remotion 组件中使用 CSS 动画

Remotion 是按帧渲染的，CSS animation / Tailwind animate 类不会正确输出。所有动画必须使用 `useCurrentFrame()` + `interpolate()` / `spring()`。

## 分段创作规则

录制流程会把浏览器操作按 `navigate` 和 `obs` 切分成独立 segment，每个 segment 单独调速以对齐音频。为了保持音画同步，请遵守以下规则：

1. **每个浏览器 segment 必须以 `navigate` 开始**
   - 每个 `navigate` 步骤都会开启一个新 segment。
   - 每个 `obs` 步骤之后的第一个浏览器步骤也必须以 `navigate` 开始（除非 `obs` 是最后一步）。

2. **每个浏览器 segment 必须至少包含一句 `narration`**
   - segment 的播放速度是根据该段 narration 生成的音频时长计算的。
   - 没有 narration 的 segment 无法同步。

3. **保持 narration 简短**
   - 每个动作尽量只配一句话。
   - 中文 narration：建议控制在 40 字以内。
   - 英文 narration：建议控制在 80 个字符以内。
   - 短的 narration 会产生短的 segment，从而减少时间漂移。

4. **不要添加不必要的等待**
   - 避免用很长的 `wait_after` 或 `wait` 来凑时间。
   - 视频速度会根据音频自动调整；额外等待只会让 segment 变长，更容易漂移。

5. **把相关动作放在同一个 segment 内**
   - 不要在同一个连贯操作中间插入 `navigate` 或 `obs`（例如填表单并提交的过程中）。
   - 只在视觉上下文自然变化时开启新 segment（如新页面、系统演示）。

6. **`obs` 步骤是硬切点**
   - 把 `obs` 步骤当作一次镜头切换。切换回浏览器后必须通过 `navigate` 恢复页面状态。
   - `obs` 步骤应放在真实讲解员会切换到系统屏幕或回到浏览器的位置。

7. **避免一个 segment 内长时间滚动**
   - 长滚动是时间漂移的主要来源。拆成多个短滚动步骤，或分成多个 segment。

8. **避免 segment 拼接处出现黑屏/过渡画面（Mandatory）**
   - segment 的切分点必须落在「页面已稳定加载完成」的画面，禁止切在路由转场、白屏、加载动画、弹窗展开的过程中。
   - 每个 segment 的 `navigate` 应尽量直接打开最终路由，避免通过 SPA 菜单点击触发内部路由过渡，否则录制的 segment 开头会包含黑屏/白屏。
   - segment 之间的衔接已通过 Remotion 添加淡入淡出和最后一帧冻结进行平滑过渡；脚本侧仍需保证切换前后两端的画面都是稳定内容，而不是过渡帧。
   - 如果必须展示菜单点击，请把点击动作放在 segment 中间，并用 `wait` 等待目标页面完全渲染后再结束该 segment。

### 正确示例

```yaml
steps:
  - id: "navigate_login"
    type: "navigate"
    url: "https://www.artd.pro/"
    narration: "大家好，今天演示登录流程。"

  - id: "drag_slider"
    type: "drag"
    selector: ".drag_verify .dv_handler"
    direction: "right"
    distance: 399

  - id: "click_login"
    type: "click"
    selector: 'button:has-text("登录")'
    narration: "输入账号密码登录。"

  - id: "open_system_settings"
    type: "obs"
    mode: "manual"
    video: "assets/system-settings.webm"
    duration: 1500

  # obs 之后必须重新 navigate
  - id: "navigate_back"
    type: "navigate"
    url: "https://www.artd.pro/#/dashboard/console"
    wait_for_selector: 'text=总访问次数'
    narration: "系统设置完成后，我们回到控制台。"

  - id: "click_menu"
    type: "click"
    selector: "text=用户管理"
    narration: "点击用户管理菜单。"
```

### 错误示例

```yaml
# ❌ obs 之后没有 navigate，下一段浏览器录制会丢失登录态
- id: "open_system_settings"
  type: "obs"
  mode: "manual"
  video: "assets/system-settings.webm"
  duration: 1500

- id: "click_menu"
  type: "click"
  selector: "text=评级管理"
  narration: "点击评级管理菜单。"
```

## 支持的步骤类型

| 类型 | 用途 | 关键字段 |
|------|------|---------|
| `navigate` | 打开 URL | `url` |
| `input` | 输入文本 | `selector`, `value` |
| `click` | 点击元素 | `selector`, `highlight`, `zoom` |
| `scroll` | 滚动页面 | `direction`, `step`, `delay`, `max_steps` |
| `wait` | 等待 | `duration` |
| `obs` | 插入系统级素材（手动/MCP 自动） | `mode`, `video`, `scene`, `duration` |
| `drag` | 拖拽元素 | `selector`, `target_selector` / `direction`+`distance` / `offset_x`+`offset_y` |

### 章节标题

在任意 step 上添加 `section` 字段，当 `section` 值变化时，会自动在该步骤开始时插入章节标题卡片。

```yaml
- id: "click_rating_menu"
  type: "click"
  selector: "text=评级管理"
  section: "进入评级管理"
  narration: "登录成功后进入平台主页。在左侧菜单找到评级管理，点击进入。"
```

### 片头/片尾

在 `assets` 中开启：

```yaml
assets:
  intro:
    enabled: true
    title: "Art Design Pro 操作指南"
    subtitle: "第 1 期：后台基础操作"
  outro:
    enabled: true
    text: "感谢观看"
```

### obs 步骤说明

obs 步骤支持两种模式，详细配置见下方「OBS 素材使用方式」：

1. **manual 手动素材**
   ```yaml
   - id: "install_agent"
     type: "obs"
     mode: "manual"
     video: "assets/obs-install-agent.mp4"
   ```

2. **mcp 自动录制**
   ```yaml
   - id: "system_update"
     type: "obs"
     mode: "mcp"
     scene: "系统设置录屏"
     duration: 8000
   ```

## OBS 素材使用方式

如果教学流程需要系统级画面（如安装向导、系统设置、桌面软件），使用 `obs` 步骤插入素材。

### 手动素材模式

用户提前录制好视频，在 YAML 中引用：

```yaml
- id: "install_agent"
  type: "obs"
  mode: "manual"
  video: "assets/obs-install-agent.mp4"
```

要求：
- 分辨率与 `tutorial.yaml` 的 `metadata.resolution` 一致
- 帧率 30 fps，格式 MP4/MKV
- 视频放到 `template/` 下的相对路径，或提供绝对路径

运行前可用清单命令检查素材是否齐全：

```bash
cd runner
npm run obs-checklist
```

### MCP 自动录制模式

通过 OBS WebSocket 自动开始/停止录制。YAML 示例：

```yaml
- id: "system_update"
  type: "obs"
  mode: "mcp"
  scene: "系统设置录屏"
  duration: 8000
```

配置步骤：

1. **安装并启动 OBS Studio ≥ 28**
2. **启用 WebSocket 服务器**：工具 → WebSocket 服务器设置 → 启用，端口默认 `4455`，设置密码
3. **创建录制场景**，添加「显示器捕获」或「窗口捕获」来源
4. **设置环境变量**：

   ```bash
   set OBS_WS_URL=ws://localhost:4455
   set OBS_WS_PASSWORD=你的密码
   ```

5. **运行录制**：

   ```bash
   cd runner
   npm run record
   ```

   程序会自动连接 OBS、切换场景、录制指定时长、停止并复制文件到 `template/public/clips/`。

### Claude Code MCP Server 配置（可选）

如果想让 AI 直接控制 OBS，可配置 MCP Server。复制 `.claude/mcp-config-example.json` 中的内容到 Claude Code 的 MCP 配置，并填入实际密码：

```json
{
  "mcpServers": {
    "obs-studio": {
      "command": "npx",
      "args": ["-y", "obs-mcp-server"],
      "env": {
        "OBS_WS_URL": "ws://localhost:4455",
        "OBS_WS_PASSWORD": "你的密码"
      }
    }
  }
}
```

配置完成后，用户可以用自然语言让 AI 控制 OBS，例如：

> 启动 OBS，切换到系统设置场景，录制 10 秒后停止。

## 错误处理

| 场景 | 处理方式 |
|------|---------|
| selector 找不到 | 尝试备用 selector，仍失败则报告用户 |
| TTS 失败 | 检查网络，尝试更换 voice |
| 视频比音频长很多 | 建议用户拆分步骤或加快滚动速度 |
| 渲染缺少浏览器 | 提示用户下载 Chrome Headless Shell 或使用 `--browser-executable` |

## 输出产物

执行完成后应告知用户：

```
最终视频：template/out/video.mp4
配置文件：template/tutorial.yaml
音频文件：template/public/audio/voice.mp3
字幕文件：template/public/subtitles/voice.srt
```
