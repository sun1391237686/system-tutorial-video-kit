# System Tutorial Video Kit — 项目上下文

## 项目目标

把 "录制系统操作教学视频" 这件事模板化、AI 化。用户只需描述或写一个 YAML，就能产出可直接发布的教学视频。

## Segment Model

Browser 操作会被自动分组为独立 segment，每个 segment 单独录屏、单独调速：

- Segment boundary：每个 `navigate` 步骤、以及每个 `obs` 步骤之后的第一个 browser 步骤。
- 每个 segment 生成一个独立的 `segment-*.mp4` 视频文件（H.264，避免 webm VP9 在 Remotion 中解码/seek 出现黑帧）。
- 每个 segment 拥有独立的 `playbackRate`，只对齐该 segment 对应的音频片段。
- AI 编写 YAML 时必须保证：每个 browser segment 以 `navigate` 开始、且至少包含一个 `narration`。

## AI 与人的协作流程

本 kit 不是一次性生成工具。AI 在写 YAML 前必须和用户做两轮对齐：

1. **分镜计划**：先把操作拆成 segment，列出每段包含的步骤和 narration 大意，等用户确认。
2. **预演计时**：提醒用户手动预演一遍，估算每个 segment 实际耗时，再据此调整 narration 长度。

预演参考语速：
- 中文：每秒 4～5 个字
- 英文：每秒 2～3 个词

narration 时长应略长于实际操作时间，避免视频被过度加速。

## 技术栈

- **视频合成**：Remotion 4.x
- **浏览器自动化**：Playwright
- **语音合成**：edge-tts（微软，免费）
- **脚本格式**：YAML（对外）→ JSON（运行时）
- **语言**：TypeScript / Node.js

## 目录约定

```
system-tutorial-video-kit/
├── template/           # Remotion 项目，负责最终渲染
├── runner/             # Playwright 录制脚本
├── examples/           # 示例 YAML
├── docs/               # 文档
└── .claude/skills/     # Claude Code Skill
```

## 关键文件

| 文件 | 作用 |
|------|------|
| `template/tutorial.yaml` | 用户输入，定义所有步骤和样式 |
| `template/public/metadata.json` | 运行时生成，包含字幕、时长、播放速度 |
| `runner/click-actions.json` | 运行时生成，记录每次点击的坐标和时间 |
| `template/src/TutorialComposition.tsx` | 核心 Remotion 组件 |

## 编码规范

1. 所有 Remotion 动画用 `useCurrentFrame()` + `interpolate()`
2. 中文字体使用 `@remotion/google-fonts/NotoSansSC`
3. 组件 props 必须写 TypeScript interface
4. 颜色、尺寸在组件内保持统一，优先使用常量或主题变量，避免硬编码魔法值
5. 禁止在组件里直接 `import fs` 等 Node 模块

## 数据流

```
tutorial.yaml
    ↓
resolve-config.ts  （YAML → JSON）
    ↓
generate-tts.ts    （生成 voice.mp3 + voice.srt，audio-info.json 含 per-step 精确时间）
    ↓
record.ts          （按 navigate/obs 切分 browser segment，生成多个 segment-*.webm + clip-manifest.json）
    ↓
prepare-metadata.ts（读取每段视频真实时长，结合 SRT 计算 per-segment playbackRate）
    ↓
Remotion render    （TutorialComposition 用 Sequence 串起 segments，输出 video.mp4）
```

## 调试建议

- 先用 `npm run render` 输出低分辨率小样验证
- 用 Remotion Studio 预览：`cd template && npm run dev`
- 录屏失败时先看 `runner/recordings/` 里的 webm
