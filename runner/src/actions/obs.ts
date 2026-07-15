import fs from 'fs';
import path from 'path';
import type { Step } from '../types';
import {
  createObsClient,
  startRecording,
  stopRecording,
  switchScene,
} from '../utils/obs-client';

const TEMPLATE_DIR = path.join(__dirname, '..', '..', '..', 'template');

export interface ObsResult {
  id: string;
  clipPath: string;
  mode: 'manual' | 'mcp';
  duration: number;
}

export async function handleObsStep(
  step: Step,
  elapsed: () => number
): Promise<ObsResult> {
  const mode = (step.mode as string) ?? 'manual';
  const id = step.id;

  if (mode === 'manual') {
    return handleManualObs(step);
  }

  if (mode === 'mcp') {
    return handleMcpObs(step);
  }

  throw new Error(`步骤 ${id} 的 obs mode 不支持: ${mode}`);
}

function handleManualObs(step: Step): ObsResult {
  const video = step.video as string;
  if (!video) {
    throw new Error(`步骤 ${step.id} (manual) 缺少 video 字段`);
  }

  const clipDir = path.join(TEMPLATE_DIR, 'public', 'clips');
  const clipPath = path.join(clipDir, path.basename(video));

  // 如果视频路径是绝对路径或外部路径，复制到 clips 目录
  const sourcePath = path.isAbsolute(video) ? video : path.join(TEMPLATE_DIR, video);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(
      `步骤 ${step.id} 找不到手动录制的 OBS 素材: ${sourcePath}\n` +
      `请先按 obs/README.md 的规范录制并放置到正确位置。`
    );
  }

  fs.mkdirSync(clipDir, { recursive: true });
  if (sourcePath !== clipPath) {
    fs.copyFileSync(sourcePath, clipPath);
  }

  // 手动素材按 YAML 中 duration 停留，让浏览器录屏与配音对齐
  const durationMs = (step.duration as number) ?? 5000;
  console.log(`   手动 OBS 素材停留 ${durationMs}ms`);
  sleepSync(durationMs);

  console.log(`   使用手动 OBS 素材: ${clipPath}`);

  return {
    id: step.id,
    clipPath: `clips/${path.basename(video)}`,
    mode: 'manual',
    duration: durationMs / 1000,
  };
}

async function handleMcpObs(step: Step): Promise<ObsResult> {
  const duration = (step.duration as number) ?? 5000;
  const scene = step.scene as string | undefined;
  const source = step.source as string | undefined;

  let obs;
  try {
    obs = await createObsClient();
  } catch (err) {
    throw new Error(
      `无法连接 OBS WebSocket。请确认:\n` +
      `1. OBS Studio 已启动\n` +
      `2. 工具 → WebSocket 服务器设置 → 已启用\n` +
      `3. 端口和密码正确（默认 4455）\n` +
      `4. 环境变量 OBS_WS_URL / OBS_WS_PASSWORD 已设置\n` +
      `原始错误: ${err}`
    );
  }

  try {
    if (scene) {
      await switchScene(obs, scene);
      await sleep(500);
    }

    if (source) {
      // 这里可以扩展为切换源可见性
      console.log(`   准备录制源: ${source}`);
    }

    console.log(`   开始 OBS 录制 ${duration}ms...`);
    await startRecording(obs);
    await sleep(duration);
    const { outputPath } = await stopRecording(obs);

    // 复制到模板 clips 目录
    const clipDir = path.join(TEMPLATE_DIR, 'public', 'clips');
    fs.mkdirSync(clipDir, { recursive: true });
    const clipName = `obs-${step.id}.mp4`;
    const clipPath = path.join(clipDir, clipName);
    fs.copyFileSync(outputPath, clipPath);

    console.log(`   OBS 录制完成: ${clipPath}`);

    return {
      id: step.id,
      clipPath: `clips/${clipName}`,
      mode: 'mcp',
      duration: duration / 1000,
    };
  } finally {
    await obs.disconnect();
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sleepSync(ms: number): void {
  const start = Date.now();
  while (Date.now() - start < ms) {
    // 忙等待，保持浏览器录屏时间轴连续
  }
}
