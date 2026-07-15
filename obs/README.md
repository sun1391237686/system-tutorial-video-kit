# OBS 录屏使用指南

System Tutorial Video Kit 支持两种 OBS 素材使用方式：

1. **manual 手动素材**：你自己按规范录制，放入指定目录
2. **mcp 自动录制**：通过 OBS WebSocket 由程序自动开始/停止录制

---

## 前置条件

无论哪种方式，都需要先安装并配置 OBS Studio：

1. 下载安装 OBS Studio ≥ 28：
   
   https://obsproject.com/download

2. 启用 WebSocket 服务器：
   - 打开 OBS
   - 菜单：工具 → WebSocket 服务器设置
   - 勾选「启用 WebSocket 服务器」
   - 设置端口（默认 `4455`）
   - 设置连接密码（建议设置）
   - 点击「确定」

3. 配置录制场景：
   - 创建一个场景，例如「系统设置录屏」
   - 添加来源：显示器捕获 或 窗口捕获
   - 调整好画面位置和大小

---

## 一、手动素材模式（推荐）

### 1. 在 YAML 中声明 obs 步骤

```yaml
steps:
  - id: "install_agent"
    type: "obs"
    mode: "manual"
    video: "assets/obs-install-agent.mp4"
    narration: "下载安装程序后，双击运行安装向导。"
```

### 2. 按规范录制

建议参数：

| 参数 | 推荐值 |
|------|--------|
| 分辨率 | 与 `tutorial.yaml` 中 `metadata.resolution` 一致 |
| 帧率 | 30 fps |
| 码率 | ≥ 5000 Kbps |
| 格式 | MP4 或 MKV |

### 3. 放置文件

将录制好的视频放到 YAML 中 `video` 字段指定的位置。支持两种写法：

```yaml
# 相对 template/ 目录
video: "assets/obs-install-agent.mp4"

# 绝对路径
video: "D:\\recordings\\obs-install-agent.mp4"
```

运行录制前可以用清单命令检查缺哪些素材：

```bash
cd runner
npm run obs-checklist
```

---

## 二、MCP 自动录制模式

### 1. 在 YAML 中声明

```yaml
steps:
  - id: "system_update"
    type: "obs"
    mode: "mcp"
    scene: "系统设置录屏"
    duration: 8000
    narration: "打开系统设置，点击检查更新。"
```

字段说明：

| 字段 | 必填 | 说明 |
|------|------|------|
| `mode` | 是 | 固定为 `mcp` |
| `scene` | 否 | 录制前切换到的 OBS 场景名 |
| `source` | 否 | 要启用的来源名（可选） |
| `duration` | 否 | 录制时长（毫秒），默认 5000ms |

### 2. 配置环境变量

```bash
set OBS_WS_URL=ws://localhost:4455
set OBS_WS_PASSWORD=你的密码
```

或在 PowerShell：

```powershell
$env:OBS_WS_URL="ws://localhost:4455"
$env:OBS_WS_PASSWORD="你的密码"
```

### 3. 运行录制

```bash
cd runner
npm run record
```

程序会自动：
- 连接 OBS WebSocket
- 切换到指定场景
- 开始录制
- 等待指定时长
- 停止录制
- 将文件复制到 `template/public/clips/`

---

## 三、Claude Code MCP Server 配置（可选）

如果你使用 Claude Code / Claude Desktop，可以通过 MCP Server 让 AI 直接控制 OBS。

### 1. 安装 obs-mcp-server

```bash
npx -y obs-mcp-server
```

### 2. 配置 Claude Desktop

编辑 `claude_desktop_config.json`：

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

### 3. 自然语言控制

配置完成后，你可以对 Claude 说：

- "启动 OBS，切换到系统设置场景，开始录制"
- "录制 10 秒后停止，把文件放到 assets 目录"

---

## 常见问题

### Q1: 手动录制的视频时长和 narration 对不上怎么办？

A: 模板会自动将 OBS 片段按录制时长显示。如果 narration 更长，会显示 OBS 片段的最后一帧直到 narration 结束。建议录制时长 ≥ narration 时长。

### Q2: 没有 OBS，只有系统自带录屏工具可以吗？

A: 可以，只要最终输出 MP4/MKV，分辨率一致，放入正确路径即可。

### Q3: MCP 录制失败怎么办？

A: 检查：
- OBS 是否已启动
- WebSocket 服务器是否已启用
- 端口和密码是否正确
- 防火墙是否放行 4455 端口
