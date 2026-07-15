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
- 用户未安装 Node.js、Python、FFmpeg、Chrome 等前置依赖，且无法即时安装

## 前置依赖

执行本 Skill 前，请确保环境已满足以下条件：

- Node.js 18+
- Python 3.8+（用于 edge-tts）
- FFmpeg（Remotion 渲染需要）
- Chrome / Chrome Headless Shell（用于 Remotion 渲染）
- 已运行 `npm run setup` 安装根目录、`template/` 和 `runner/` 的依赖

### 环境检查

执行前建议先验证依赖是否就绪：

```bash
node -v          # 需要 ≥ 18
python --version # 需要 ≥ 3.8；Windows 也可能是 python 或 py
ffmpeg -version  # 需要已安装并加入 PATH
```

然后安装项目依赖：

```bash
npm run setup
```

如果以上任何一条检查失败，提示用户按 README.md 中的「依赖要求」安装对应软件，或协助其完成安装后再继续。

如果渲染时缺少 Chrome Headless Shell，可参阅 README.md 中的手动下载说明，或使用 `--browser-executable` 指定本地 Chrome 路径。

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

根据用户描述的操作流程，按 Segment 切分规则把步骤分组，生成一份**分镜计划**告诉用户：

```markdown
## 分镜计划

- **Segment 1：登录平台**
  - navigate → 登录页
  - input 用户名
  - input 密码
  - click 登录按钮
  - narration："大家好，今天演示...输入账号密码登录。"

- **Segment 2：进入门店榜单**
  - navigate → 平台首页（恢复状态）
  - click 评级管理
  - click 门店榜单
  - scroll 浏览数据
  - narration："点击评级管理菜单...浏览榜单数据。"
```

每份计划必须说明：
- 分成几个 segment
- 每个 segment 里有哪些操作步骤
- 每个 segment 的 narration 大意
- 哪里需要 OBS 素材（如果有）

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
