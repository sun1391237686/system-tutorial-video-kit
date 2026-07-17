import { chromium, type Browser, type Page, type BrowserContextOptions } from 'playwright';
import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import { execSync } from 'child_process';
import type { TutorialConfig, Step, ClickAction, BrowserSegmentPlan } from './types';
import { navigate } from './actions/navigate';
import { input } from './actions/input';
import { click } from './actions/click';
import { scroll } from './actions/scroll';
import { wait } from './actions/wait';
import { drag } from './actions/drag';
import { handleObsStep, type ObsResult } from './actions/obs';

const PROJECT_ROOT = path.join(__dirname, '..', '..');
const TEMPLATE_DIR = path.join(PROJECT_ROOT, 'template');

export interface BrowserSegmentManifestItem {
  id: string;
  type: 'browser';
  src: string;
  segmentIndex: number;
  stepIds: string[];
  startTimeMs: number;
  endTimeMs: number;
}

export interface ObsManifestItem {
  id: string;
  type: 'obs';
  src: string;
  mode?: 'manual' | 'mcp';
  duration?: number;
}

export type ClipManifestItem = BrowserSegmentManifestItem | ObsManifestItem;

export interface ClipManifest {
  clips: ClipManifestItem[];
}

export interface StepTimeline {
  steps: Array<{
    id: string;
    type: string;
    startTimeMs: number;
  }>;
}

function loadConfig(): TutorialConfig {
  const configPath = path.join(TEMPLATE_DIR, 'tutorial.yaml');
  if (!fs.existsSync(configPath)) {
    throw new Error(`找不到配置文件: ${configPath}`);
  }
  const content = fs.readFileSync(configPath, 'utf-8');
  return YAML.parse(content) as TutorialConfig;
}

function parseResolution(resolution = '1920x1080'): { width: number; height: number } {
  const [width, height] = resolution.split('x').map(Number);
  return { width, height };
}

function saveClickActions(actions: ClickAction[]): void {
  const outputPath = path.join(TEMPLATE_DIR, 'public', 'click-actions.json');
  fs.writeFileSync(outputPath, JSON.stringify(actions, null, 2), 'utf-8');
  console.log(`✅ 点击动作已保存: ${outputPath}`);
}

function saveClipManifest(manifest: ClipManifest): void {
  const outputPath = path.join(TEMPLATE_DIR, 'public', 'clip-manifest.json');
  fs.writeFileSync(outputPath, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(`✅ 视频片段清单已保存: ${outputPath}`);
}

function saveStepTimeline(timeline: StepTimeline): void {
  const outputPath = path.join(TEMPLATE_DIR, 'public', 'step-timeline.json');
  fs.writeFileSync(outputPath, JSON.stringify(timeline, null, 2), 'utf-8');
  console.log(`✅ 步骤时间轴已保存: ${outputPath}`);
}

async function executeBrowserStep(
  page: Page,
  step: Step,
  actions: ClickAction[],
  elapsed: () => number
): Promise<void> {
  const stepStart = elapsed();
  console.log(`➡️  [${step.type}] ${step.id}`);

  switch (step.type) {
    case 'navigate':
      await navigate(page, step);
      break;
    case 'input':
      await input(page, step);
      break;
    case 'click': {
      const action = await click(page, step, elapsed);
      if (action) actions.push(action);
      break;
    }
    case 'scroll':
      await scroll(page, step);
      break;
    case 'wait':
      await wait(page, step);
      break;
    case 'drag':
      await drag(page, step, elapsed);
      break;
    default:
      console.warn(`⚠️  浏览器步骤中未知类型: ${(step as Step).type}`);
  }

  if (step.wait_after) {
    await page.waitForTimeout(step.wait_after);
  }

  const stepDuration = elapsed() - stepStart;
  const thresholdMs = 5000;
  const icon = stepDuration > thresholdMs ? '🔴' : '⏱️';
  console.log(`   ${icon} ${step.id} 耗时 ${stepDuration}ms`);
}

function computeBrowserSegments(steps: Step[]): BrowserSegmentPlan[] {
  const segments: BrowserSegmentPlan[] = [];
  let current: Step[] = [];
  let lastWasObs = false;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step.type === 'obs') {
      flushCurrentSegment();
      lastWasObs = true;
      continue;
    }

    if (step.type === 'navigate' || lastWasObs) {
      flushCurrentSegment();
      current = [step];
    } else {
      current.push(step);
    }
    lastWasObs = false;
  }
  flushCurrentSegment();
  return segments;

  function flushCurrentSegment() {
    if (current.length === 0) return;
    segments.push({
      id: `browser-${segments.length}`,
      steps: current,
      startStepIndex: steps.indexOf(current[0]),
    });
    current = [];
  }
}

function findRecordedVideo(videoDir: string): string {
  const files = fs
    .readdirSync(videoDir)
    .filter((f) => f.endsWith('.webm'))
    .map((f) => ({ name: f, time: fs.statSync(path.join(videoDir, f)).mtime.getTime() }))
    .sort((a, b) => b.time - a.time);

  if (files.length === 0) {
    throw new Error(`在 ${videoDir} 中未找到录制视频`);
  }
  return path.join(videoDir, files[0].name);
}

function splitVideoWithFFmpeg(
  sourcePath: string,
  outputPath: string,
  startMs: number,
  durationMs: number
): void {
  const ffmpegPath = path.join(PROJECT_ROOT, 'ffmpeg', 'ffmpeg.exe');
  if (!fs.existsSync(ffmpegPath)) {
    throw new Error(
      `找不到 ffmpeg: ${ffmpegPath}\n` +
        '请把 ffmpeg.exe 放到项目根目录的 ffmpeg/ 文件夹，' +
        '或运行 npm run download-ffmpeg 自动下载（Windows）。'
    );
  }

  const startSec = (startMs / 1000).toFixed(3);
  const durationSec = (durationMs / 1000).toFixed(3);
  // 重新编码为 H.264 MP4，避免 VP9 webm 在 Remotion 中解码/seek 出现黑帧
  const cmd = `"${ffmpegPath}" -y -ss ${startSec} -i "${sourcePath}" -t ${durationSec} -c:v libx264 -pix_fmt yuv420p -preset fast -crf 23 -an "${outputPath}"`;
  console.log(`   切分视频: ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

async function main() {
  const config = loadConfig();
  const { width, height } = parseResolution(config.metadata.resolution);

  const videoDir = path.join(TEMPLATE_DIR, 'public', 'video');
  const clipsDir = path.join(TEMPLATE_DIR, 'public', 'clips');
  fs.mkdirSync(videoDir, { recursive: true });
  fs.mkdirSync(clipsDir, { recursive: true });

  // 清理旧视频和 clips（保留子目录）
  for (const file of fs.readdirSync(videoDir)) {
    const fullPath = path.join(videoDir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isFile()) {
      fs.unlinkSync(fullPath);
    }
  }
  for (const file of fs.readdirSync(clipsDir)) {
    fs.unlinkSync(path.join(clipsDir, file));
  }

  const browserSegments = computeBrowserSegments(config.steps);

  const headless = config.record?.headless ?? false;
  const stealth = config.record?.stealth ?? true;
  const noSandbox = config.record?.noSandbox ?? false;

  const launchArgs: string[] = [];
  if (stealth) {
    launchArgs.push(
      '--disable-blink-features=AutomationControlled',
      '--disable-features=IsolateOrigins,site-per-process'
    );
  }
  if (noSandbox) {
    launchArgs.push('--no-sandbox', '--disable-setuid-sandbox');
  }

  const browser = await chromium.launch({
    headless,
    args: launchArgs.length > 0 ? launchArgs : undefined,
  });

  const contextOptions: BrowserContextOptions = {
    viewport: { width, height },
    deviceScaleFactor: 1,
    recordVideo: { dir: videoDir, size: { width, height } },
  };

  if (stealth) {
    contextOptions.userAgent =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
    contextOptions.locale = 'zh-CN';
    contextOptions.timezoneId = 'Asia/Shanghai';
  }

  const context = await browser.newContext(contextOptions);

  if (stealth) {
    await context.addInitScript(`
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
      Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
      Object.defineProperty(navigator, 'languages', { get: () => ['zh-CN', 'zh', 'en'] });
      window.chrome = window.chrome || { runtime: {} };
    `);
  }

  const page = await context.newPage();

  const clickActions: ClickAction[] = [];
  const clipManifest: ClipManifest = { clips: [] };
  const stepTimeline: StepTimeline = { steps: [] };
  const startTime = Date.now();
  const elapsed = () => Date.now() - startTime;

  const segmentTimings: Array<{ segmentIndex: number; startTimeMs: number; endTimeMs: number }> = [];
  let currentSegmentIndex = 0;
  let currentSegmentStartMs = 0;

  try {
    console.log('🎬 开始录制...');
    console.log(`   分辨率: ${width}x${height}`);
    console.log(`   Browser segments: ${browserSegments.length}`);

    for (let stepIndex = 0; stepIndex < config.steps.length; ) {
      const step = config.steps[stepIndex];

      // segment 切分点：navigate 或 obs 之后的第一步
      if (
        step.type === 'navigate' ||
        (stepIndex > 0 && config.steps[stepIndex - 1].type === 'obs')
      ) {
        if (currentSegmentIndex > 0 || step.type === 'navigate') {
          // 结束上一个 browser segment 的计时
          if (segmentTimings.length > 0) {
            segmentTimings[segmentTimings.length - 1].endTimeMs = elapsed();
          }
        }
      }

      if (step.type === 'obs') {
        stepTimeline.steps.push({
          id: step.id,
          type: step.type,
          startTimeMs: elapsed(),
        });
        const result = await handleObsStep(step, elapsed);
        clipManifest.clips.push({
          id: step.id,
          type: 'obs',
          src: result.clipPath,
          mode: result.mode,
          duration: result.duration,
        });
        stepIndex++;
        continue;
      }

      // 新 browser segment 开始计时
      const isNewBrowserSegment =
        step.type === 'navigate' ||
        (stepIndex > 0 && config.steps[stepIndex - 1].type === 'obs');
      if (isNewBrowserSegment) {
        segmentTimings.push({
          segmentIndex: currentSegmentIndex++,
          startTimeMs: elapsed(),
          endTimeMs: elapsed(),
        });
      }

      stepTimeline.steps.push({
        id: step.id,
        type: step.type,
        startTimeMs: elapsed(),
      });
      await executeBrowserStep(page, step, clickActions, elapsed);

      // 结束当前 browser segment 的计时（如果这个 step 是 segment 的最后一步）
      const currentSegment = browserSegments[segmentTimings[segmentTimings.length - 1]?.segmentIndex];
      if (currentSegment && currentSegment.steps[currentSegment.steps.length - 1].id === step.id) {
        segmentTimings[segmentTimings.length - 1].endTimeMs = elapsed();
      }

      stepIndex++;
    }

    // 确保最后一个 segment 有结束时间
    if (segmentTimings.length > 0) {
      segmentTimings[segmentTimings.length - 1].endTimeMs = elapsed();
    }

    console.log('➡️  录制结束，关闭浏览器并切分视频');
  } catch (error) {
    console.error('❌ 录制过程出错:', error);
    throw error;
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
  }

  // 获取完整录制视频
  const fullVideoPath = findRecordedVideo(videoDir);
  console.log(`   完整视频: ${fullVideoPath}`);

  // 用 FFmpeg 切分 segment（输出 H.264 MP4，避免 webm VP9 黑帧）
  for (const timing of segmentTimings) {
    const segmentFile = path.join(videoDir, `segment-${timing.segmentIndex}.mp4`);
    const durationMs = timing.endTimeMs - timing.startTimeMs;
    if (durationMs <= 0) {
      console.warn(`⚠️ Segment ${timing.segmentIndex} 时长为 ${durationMs}ms，跳过切分`);
      continue;
    }
    splitVideoWithFFmpeg(fullVideoPath, segmentFile, timing.startTimeMs, durationMs);
  }

  // 删除完整视频（可选：保留用于调试）
  // fs.unlinkSync(fullVideoPath);

  // 构建 manifest
  for (const timing of segmentTimings) {
    const segment = browserSegments[timing.segmentIndex];
    clipManifest.clips.push({
      id: segment.id,
      type: 'browser',
      src: `video/segment-${timing.segmentIndex}.mp4`,
      segmentIndex: timing.segmentIndex,
      stepIds: segment.steps.map((s) => s.id),
      startTimeMs: timing.startTimeMs,
      endTimeMs: timing.endTimeMs,
    });
  }

  saveClickActions(clickActions);
  saveClipManifest(clipManifest);
  saveStepTimeline(stepTimeline);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
