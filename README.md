# System Tutorial Video Kit

一个面向 AI 的通用系统操作教学视频生成模板。

基于 **Remotion + Playwright + edge-tts**，你只需要编写一个 `tutorial.yaml` 脚本，即可自动生成带配音、字幕、鼠标指针、点击高亮的 2K/4K 教学视频。

> 💡 刚接触这个项目？你可以直接问 Claude：
> **“我刚拿到这个项目，它是做什么的？我该怎么开始用？”**

---

## 核心特性

- 📹 **OBS 混合录屏**：支持浏览器自动录屏 + OBS 系统级素材（手动/MCP 自动）
- 🎬 **高清输出**：支持 1080p / 1440p / 4K，可配置码率
- 🖱️ **点击高亮**：自动记录点击位置，合成聚光灯/放大/波纹效果
- 🖱️ **鼠标指针**：录屏不显示鼠标时，可后期合成自定义光标
- 🗣️ **免费 TTS**：基于微软 edge-tts，中文/英文自然发音
- 📝 **歌词字幕**：一句一句显示，淡入淡出
- 📋 **配置驱动**：YAML 脚本定义所有步骤，AI 可自动生成
- 🤖 **AI 优先**：内置 Claude Code Skill，支持自然语言生成视频

---

## 示例展示

### Art Design Pro 后台管理系统教程

以下截图来自 [`examples/artd-pro-tutorial.yaml`](./examples/artd-pro-tutorial.yaml) 示例的运行效果，完整流程为：**登录 → 滑块验证 → 工作台 → 用户管理 → 文章列表 → 退出登录**。

| 登录页 | 滑块验证 | 工作台 |
| :---: | :---: | :---: |
| ![登录页](./docs/images/example-login-page.png) | ![滑块验证](./docs/images/example-slider-verify.png) | ![工作台](./docs/images/example-dashboard.png) |

| 用户管理 | 文章列表 |
| :---: | :---: |
| ![用户管理](./docs/images/example-user-management.png) | ![文章列表](./docs/images/example-article-list.png) |

> 实际渲染时还会叠加：**鼠标指针**、**点击高亮**、**歌词字幕**、**片头片尾** 等元素。

### MateClaw 文档站浏览教程

以下截图来自 [`examples/mateclaw-docs-tutorial.yaml`](./examples/mateclaw-docs-tutorial.yaml) 示例的运行效果，完整流程为：**官网首页 → 项目介绍 → 快速开始 → Agent 引擎 → LLM Wiki → 记忆系统 → 内容工作室**。

| 官网首页 | 项目介绍 | 快速开始 |
| :---: | :---: | :---: |
| ![MateClaw 官网首页](./docs/images/mateclaw-home.png) | ![MateClaw 项目介绍](./docs/images/mateclaw-intro.png) | ![MateClaw 快速开始](./docs/images/mateclaw-quickstart.png) |

| Agent 引擎 | 内容工作室 |
| :---: | :---: |
| ![MateClaw Agent 引擎](./docs/images/mateclaw-agents.png) | ![MateClaw 内容工作室](./docs/images/mateclaw-content-studio.png) |

### 生成视频

运行 `npm run all` 后，最终产物示例：

```
template/out/video.mp4
```

- Art Design Pro 示例生成的视频约 30 MB，完整演示了后台管理系统的登录与操作流程。
- MateClaw 文档站示例生成的视频约 64 MB，完整演示了文档站点的浏览与核心能力介绍。

---

## 两种录屏方式

### 1. 浏览器操作（Playwright 自动）

适合网页后台、SaaS 平台、管理系统等。

### 2. 系统级操作（OBS 手动 / MCP 自动）

适合安装向导、系统设置、命令行、桌面软件等。

详见 [obs/README.md](./obs/README.md)。

---

## 快速开始

### 1. 安装依赖

```bash
npm run setup
```

这会同时安装根目录、`template/` 和 `runner/` 的依赖。

接着安装 Playwright 浏览器（录制需要）：

```bash
cd runner
npx playwright install chromium
```

然后准备 Remotion 渲染所需的 Chrome Headless Shell。`template/remotion.config.ts` 中配置的路径为项目根目录的 `chrome-headless-shell-win64/`（该目录已被 `.gitignore` 忽略，不会提交）。

如果项目根目录还没有 `chrome-headless-shell-win64/`，先临时注释 `template/remotion.config.ts` 中的 `Config.setBrowserExecutable(...)` 一行，然后执行：

```bash
cd template
npx remotion browser ensure
```

如果 Remotion 把浏览器下载到了 `template/node_modules/.remotion/...`，请将其复制到项目根目录：

```bash
# Windows PowerShell
Copy-Item -Recurse -Force "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64" "../chrome-headless-shell-win64"

# Git Bash / Linux / macOS
cp -r "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64" "../chrome-headless-shell-win64"
```

复制后恢复 `remotion.config.ts` 中的 `Config.setBrowserExecutable(...)`，并验证：

```bash
npx remotion browser ensure
```

应输出 `Has browser at ../chrome-headless-shell-win64/chrome-headless-shell.exe`。

最后准备 Runner 录制所需的 FFmpeg（使用项目根目录相对路径）：

```bash
cd runner
npm run download-ffmpeg
```

或手动复制系统 FFmpeg 到项目根目录：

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

### 2. 复制示例配置

```bash
cp examples/artd-pro-tutorial.yaml template/tutorial.yaml
```

### 3. 生成视频

```bash
npm run all
```

或者分步执行：

```bash
npm run generate   # edge-tts 生成音频+字幕
npm run record     # Playwright 录制屏幕
npm run build      # 生成 Remotion 元数据
npm run render     # 渲染最终 MP4
```

最终视频位于：

```
template/out/video.mp4
```

---

## tutorial.yaml 配置说明

详见 [docs/schema.md](./docs/schema.md)。

最小示例：

```yaml
metadata:
  title: "示例平台操作教程"
  resolution: "2560x1440"
  bitrate: "20M"

tts:
  voice: "zh-CN-XiaoxiaoNeural"

steps:
  - id: "open_login"
    type: "navigate"
    url: "https://example.com/login"
    narration: "大家好，今天演示示例平台的门店榜单功能。"

  - id: "click_login"
    type: "click"
    selector: 'button:has-text("登录")'
    highlight: true
    narration: "首先输入账号密码登录系统。"
```

### TTS 音色

本项目使用微软 **edge-tts**（免费），仅支持 Edge 浏览器朗读服务开放的音色。

你可以在 [Microsoft Speech Studio](https://speech.microsoft.com/portal/voicegallery) 浏览音色，
但**只有 edge-tts 支持的 Neural 音色才能直接使用**。页面上标有 Studio、Custom、HD、Flash 等字样的音色属于 Azure 付费服务，edge-tts 不支持。

常用中文音色：

| 音色名称 | 性别 | 风格 |
|---|---|---|
| `zh-CN-XiaoxiaoNeural` | 女声 | 温暖自然（默认） |
| `zh-CN-XiaoyiNeural` | 女声 | 活泼 |
| `zh-CN-YunjianNeural` | 男声 | 热情 |
| `zh-CN-YunxiNeural` | 男声 | 活泼阳光 |
| `zh-CN-YunyangNeural` | 男声 | 新闻播报 |
| `zh-CN-liaoning-XiaobeiNeural` | 女声 | 东北话 |
| `zh-CN-shaanxi-XiaoniNeural` | 女声 | 陕西话 |
| `zh-TW-HsiaoChenNeural` | 女声 | 台湾国语 |
| `zh-HK-HiuMaanNeural` | 女声 | 粤语 |

查看全部可用音色：

- 访问微软语音库文档：[Microsoft Azure TTS 语言支持](https://learn.microsoft.com/zh-cn/azure/ai-services/speech-service/language-support?tabs=tts)
- 或搜索 **Neural 音色**（如 `zh-CN-XiaoxiaoNeural`），筛选支持 Edge 浏览器朗读的免费音色

### 更多示例

| 示例 | 说明 | 适用场景 |
|------|------|----------|
| [`examples/artd-pro-tutorial.yaml`](./examples/artd-pro-tutorial.yaml) | 完整的后台管理系统教程：登录 → 工作台 → 用户管理 → 文章列表 → 退出 | 浏览器自动化操作 |
| [`examples/mateclaw-docs-tutorial.yaml`](./examples/mateclaw-docs-tutorial.yaml) | 文档站浏览教程：官网首页 → 项目介绍 → 快速开始 → Agent 引擎 → Wiki → 记忆系统 → 内容工作室 | 纯文档/内容站点录屏 |
| [`examples/mixed-tutorial.yaml`](./examples/mixed-tutorial.yaml) | 浏览器操作 + OBS 系统级素材混合演示 | 需要插入系统画面的场景 |

运行示例前，把它们复制为 `template/tutorial.yaml`：

```bash
cp examples/artd-pro-tutorial.yaml template/tutorial.yaml
# 或
cp examples/mateclaw-docs-tutorial.yaml template/tutorial.yaml
# 或
cp examples/mixed-tutorial.yaml template/tutorial.yaml
```

---

## 项目结构

```
system-tutorial-video-kit/
├── .claude/skills/system-tutorial/   # Claude Code Skill
│   ├── SKILL.md
│   └── CLAUDE.md
├── template/                         # Remotion 模板项目
│   ├── src/
│   │   ├── Root.tsx
│   │   ├── TutorialComposition.tsx
│   │   └── components/
│   ├── scripts/
│   └── public/
├── runner/                           # Playwright 录制脚本
│   └── src/
├── examples/                         # 示例 YAML
└── docs/                             # 文档
```

---

## 作为 Claude Code Skill 使用

1. 把整个 `.claude/skills/system-tutorial` 目录复制到你的 Claude Code skills 目录：

```bash
cp -r .claude/skills/system-tutorial ~/.claude/skills/
```

2. 在 Claude Code 中输入：

```
/system-tutorial
```

3. 或直接描述：

```
帮我做一个示例平台门店榜单的操作教程视频，分辨率为 2560x1440。
```

---

## 依赖要求

### 必须安装

| 依赖 | 用途 | 安装/检查命令 |
|---|---|---|
| Node.js 18+ | 运行所有脚本 | `node -v` |
| FFmpeg | runner 切分录制视频 | 见下方「Runner 专用 FFmpeg」 |
| Chrome Headless Shell | Remotion 无头渲染 | 见下方安装说明 |
| 可访问微软服务 | edge-tts 在线配音 | `curl -I https://speech.platform.bing.com` |

> 注：Remotion 4.x 已内置 FFmpeg，渲染阶段无需额外安装。

### 项目依赖安装

本项目由三个子项目组成，必须分别安装依赖：

```bash
npm run setup
```

或手动执行：

```bash
npm install
cd template && npm install
cd ../runner && npm install
```

### Playwright 浏览器（录制需要）

`runner/` 使用 Playwright 录制屏幕，`npm install` 不会自动下载浏览器：

```bash
cd runner
npx playwright install chromium
```

### Runner 专用 FFmpeg（录制切分需要）

`runner/src/record.ts` 在录制完成后会用 FFmpeg 把完整视频按 segment 切分成多个片段。它使用项目根目录的相对路径：

```
<项目根目录>/ffmpeg/ffmpeg.exe
```

#### 方式一：自动下载（Windows）

```bash
cd runner
npm run download-ffmpeg
```

#### 方式二：手动复制

如果你系统已经安装了 FFmpeg，直接复制到项目根目录即可：

```bash
# Windows PowerShell（把路径换成你本机的 ffmpeg bin 目录）
Copy-Item -Recurse -Force "C:\path\to\ffmpeg\bin\*.exe" "../ffmpeg/"

# Git Bash / Linux / macOS
cp /path/to/ffmpeg/bin/* ../ffmpeg/
```

验证：

```bash
../ffmpeg/ffmpeg.exe -version
```

### Chrome Headless Shell 安装说明

`template/remotion.config.ts` 中通过 `Config.setBrowserExecutable("../chrome-headless-shell-win64/chrome-headless-shell.exe")` 指定了渲染浏览器路径。首次使用前，需要让 Remotion 下载对应版本的 Chrome Headless Shell 并放到项目根目录。

#### 方式一：自动下载（推荐）

```bash
cd template
npx remotion browser ensure
```

如果 Remotion 把浏览器下载到 `template/node_modules/.remotion/...`，请复制到项目根目录：

```bash
# Windows PowerShell
Copy-Item -Recurse -Force "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64" "../chrome-headless-shell-win64"

# Git Bash / Linux / macOS
cp -r "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64" "../chrome-headless-shell-win64"
```

验证配置是否正确：

```bash
npx remotion browser ensure
```

应输出 `Has browser at ../chrome-headless-shell-win64/chrome-headless-shell.exe`。

#### 方式二：手动下载

如果自动下载卡住或失败，请按以下步骤手动下载：

1. 访问下载地址：

   ```
   https://storage.googleapis.com/chrome-for-testing-public/149.0.7790.0/win64/chrome-headless-shell-win64.zip
   ```

   > 注意：版本号 `149.0.7790.0` 需要与你安装的 Remotion 版本匹配。如果上述链接失效，请访问 [Chrome for Testing 版本列表](https://googlechromelabs.github.io/chrome-for-testing/) 查找对应版本。

2. 下载并解压到任意目录，例如：

   ```
   D:\tools\chrome-headless-shell-win64\
   ```

3. 渲染时通过 `--browser-executable` 指定路径：

   ```bash
   npx remotion render src/index.ts Tutorial out/video.mp4 \
     --browser-executable="D:\tools\chrome-headless-shell-win64\chrome-headless-shell.exe"
   ```

#### 方式三：使用本地 Chrome

如果你已经安装了 Google Chrome，也可以直接指定本地 Chrome：

```bash
npx remotion render src/index.ts Tutorial out/video.mp4 \
  --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

---

## License

MIT
