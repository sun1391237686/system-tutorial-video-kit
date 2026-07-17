# tutorial.yaml Schema 说明

## 顶层结构

```yaml
metadata:    # 视频元信息
tts:         # 语音合成配置
style:       # 视觉样式配置
assets:      # 片头/片尾等素材
steps:       # 操作步骤数组（核心）
```

---

## metadata

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `title` | string | 是 | - | 视频标题 |
| `description` | string | 否 | - | 视频描述 |
| `resolution` | string | 否 | `1920x1080` | 输出分辨率，如 `2560x1440`、`3840x2160` |
| `fps` | number | 否 | `30` | 帧率 |
| `bitrate` | string | 否 | `20M` | 输出码率 |
| `output_filename` | string | 否 | `video.mp4` | 输出文件名 |

---

## tts

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `provider` | string | 否 | `edge-tts` | TTS 引擎 |
| `voice` | string | 否 | `zh-CN-XiaoxiaoNeural` | 声音 |
| `rate` | string | 否 | `+0%` | 语速 |
| `volume` | string | 否 | `+0%` | 音量 |
| `pitch` | string | 否 | `+0Hz` | 音调 |

---

## assets

片头、片尾配置。

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `intro.enabled` | boolean | 否 | `false` | 是否启用片头 |
| `intro.title` | string | 否 | - | 片头主标题 |
| `intro.subtitle` | string | 否 | - | 片头副标题 |
| `intro.duration_seconds` | number | 否 | `3` | 片头显示时长（秒） |
| `outro.enabled` | boolean | 否 | `false` | 是否启用片尾 |
| `outro.text` | string | 否 | - | 片尾文字 |
| `outro.duration_seconds` | number | 否 | `3` | 片尾显示时长（秒） |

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

---

## style

### subtitle

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `mode` | string | `lyric` | `lyric`（一句） / `word`（逐词） / `none`（无） |
| `position` | string | `bottom` | `bottom` / `center` |
| `font_size` | number | `34` | 字号 |
| `max_width` | string | `75%` | 最大宽度 |

### cursor

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `show` | boolean | `true` | 是否显示鼠标 |
| `style` | string | `arrow-glow` | `arrow` / `arrow-glow` / `dot` |
| `color` | string | `#00D4FF` | 光标颜色 |

### highlight

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | boolean | `true` | 是否启用点击高亮 |
| `type` | string | `spotlight` | `spotlight` / `circle` / `zoom` |
| `duration_ms` | number | `1200` | 高亮持续时间 |
| `radius` | number | `180` | 聚光灯半径 |

### screen

用于把录屏内容渲染成「3D 倾斜屏幕」效果，类似短视频中把手机/电脑屏幕放在桌面上展示的风格。

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | boolean | `false` | 是否启用倾斜屏幕效果（启用后会替换旧的 `camera_mode: 2.5d`） |
| `rotate_x` | number | `8` | 绕 X 轴旋转角度（俯视倾斜） |
| `rotate_y` | number | `24` | 绕 Y 轴旋转角度（左右倾斜） |
| `rotate_z` | number | `0` | 绕 Z 轴旋转角度（平面旋转） |
| `scale` | number | `0.82` | 屏幕缩放比例，避免倾斜后超出画布 |
| `radius` | number | `28` | 屏幕圆角半径 |
| `border_width` | number | `4` | 屏幕边框宽度 |
| `border_color` | string | `rgba(255,255,255,0.18)` | 边框颜色 |
| `shadow_color` | string | `rgba(0,0,0,0.55)` | 投影颜色 |
| `shadow_blur` | number | `80` | 投影模糊半径 |
| `shadow_offset_x` | number | `0` | 投影水平偏移 |
| `shadow_offset_y` | number | `40` | 投影垂直偏移 |
| `reflection_enabled` | boolean | `true` | 是否显示底部倒影 |
| `reflection_alpha` | number | `0.18` | 倒影透明度 |
| `reflection_height` | number | `120` | 倒影高度（像素） |
| `background_type` | string | `gradient` | 背景类型：`solid` / `gradient` / `image` / `particle-wave` |
| `background_color` | string | `#0f0f12` | `solid` 模式下的背景色 |
| `background_gradient` | string | `radial-gradient(...)` | `gradient` 模式下的渐变 CSS |
| `background_image` | string | - | `image` 模式下背景图片路径（相对 `template/public/`） |
| `background_size` | string | `cover` | `image` 模式下图片填充方式：`cover` / `contain` |
| `particle.color` | string | `rgba(255,255,255,0.55)` | 粒子颜色 |
| `particle.count` | number | `40` | 粒子横向密度（总粒子数会按画面比例自动计算） |
| `particle.size` | number | `2` | 粒子基础大小 |
| `particle.wave_speed` | number | `0.8` | 波浪流动速度 |
| `particle.wave_amplitude` | number | `60` | 波浪摆动幅度 |
| `particle.wave_frequency` | number | `0.02` | 波浪密度 |
| `animation` | string | `tilt-in` | 入场动画：`none` / `tilt-in`（从更倾斜角度翻转入场） |
| `animation_duration_frames` | number | `45` | 入场动画持续帧数（约 1.5s @ 30fps） |

```yaml
style:
  screen:
    enabled: true
    rotate_x: 10
    rotate_y: 28
    scale: 0.78
    radius: 32
    border_width: 3
    border_color: "rgba(255, 255, 255, 0.22)"
    shadow_color: "rgba(0, 0, 0, 0.6)"
    shadow_blur: 100
    shadow_offset_y: 50
    reflection_enabled: true
    reflection_alpha: 0.15
    reflection_height: 140
    background_type: "gradient"
    background_gradient: "radial-gradient(ellipse at 50% 30%, #2a2d35 0%, #0f0f12 60%, #000000 100%)"
    animation: "tilt-in"
    animation_duration_frames: 45
```

> 提示：`rotate_y` 越大，屏幕看起来越像侧放；`rotate_x` 越大，越像俯视。建议先设置为 `rotate_x: 8`、`rotate_y: 24` 观察效果，再微调。

---

## steps

每个 step 是一个对象，必须包含 `id` 和 `type`。

### 通用字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | string | 是 | 唯一标识 |
| `type` | string | 是 | 步骤类型 |
| `narration` | string | 否 | 该步骤的配音文案 |
| `wait_after` | number | 否 | 操作后等待毫秒数 |
| `highlight` | boolean | 否 | 是否高亮（仅 click/input 有效） |
| `zoom` | number | 否 | 区域放大倍数 |
| `section` | string | 否 | 章节标题；当 `section` 变化时，会插入章节标题卡片 |

### navigate

```yaml
- id: open_login
  type: navigate
  url: https://www.artd.pro/
```

### input

```yaml
- id: input_username
  type: input
  selector: 'input[name="username"]'
  value: fxqc
```

### click

```yaml
- id: click_login
  type: click
  selector: 'button:has-text("登录")'
  highlight: true
  zoom: 1.2
  section: "登录系统"
```

### scroll

```yaml
- id: scroll_page
  type: scroll
  direction: down
  step: 400
  delay: 1200
  max_steps: 20
```

### wait

```yaml
- id: wait_load
  type: wait
  duration: 2000
```

### obs

用于插入预录制的系统级视频素材。支持两种模式：

1. **manual 手动素材**：用户按 `obs/README.md` 规范提前录制好视频。
2. **mcp 自动录制**：通过 OBS WebSocket 自动开始/停止录制。

字段说明：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `mode` | string | 否 | `manual`（默认）/ `mcp` |
| `video` | string | manual 必填 | 视频文件路径，相对 `template/` 或绝对路径 |
| `scene` | string | 否 | MCP 模式下录制前切换到的 OBS 场景名 |
| `source` | string | 否 | MCP 模式下要启用的来源名 |
| `duration` | number | 否 | MCP 模式下录制时长（毫秒），默认 `5000` |

手动模式示例：

```yaml
- id: system_setup
  type: obs
  mode: manual
  video: assets/system-setup.mp4
  narration: "打开系统设置，点击更新。"
```

MCP 模式示例：

```yaml
- id: system_update
  type: obs
  mode: mcp
  scene: "系统设置录屏"
  duration: 8000
  narration: "打开系统设置，点击检查更新。"
```

### drag

用于拖拽页面元素，例如滑块验证、拖拽排序等。

字段说明：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `selector` | string | 是 | 要拖拽的元素选择器（拖拽把手） |
| `target_selector` | string | 否 | 拖放目标元素选择器，拖拽到该元素中心 |
| `direction` | string | 否 | 拖拽方向：`left` / `right` / `up` / `down` |
| `distance` | number | 否 | 拖拽距离（像素），与 `direction` 配合使用 |
| `offset_x` | number | 否 | 相对当前位置的水平偏移（像素） |
| `offset_y` | number | 否 | 相对当前位置的垂直偏移（像素） |

三种用法任选其一：

1. **拖到目标元素**
   ```yaml
   - id: drag_slider
     type: drag
     selector: ".drag_verify .dv_handler"
     target_selector: ".drag_verify"
     narration: "按住滑块拖到最右侧完成验证。"
   ```

2. **按方向拖动指定距离**
   ```yaml
   - id: drag_slider
     type: drag
     selector: ".drag_verify .dv_handler"
     direction: "right"
     distance: 219
     narration: "按住滑块拖到最右侧完成验证。"
   ```

3. **按相对偏移拖动**
   ```yaml
   - id: drag_card
     type: drag
     selector: ".card-item"
     offset_x: 200
     offset_y: 0
   ```
