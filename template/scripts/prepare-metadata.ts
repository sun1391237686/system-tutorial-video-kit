import { parseMedia } from '@remotion/media-parser';
import { nodeReader } from '@remotion/media-parser/node';
import { parseSrt } from '@remotion/captions';
import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import type {
  Metadata,
  TutorialConfig,
  ClickAction,
  StepTimeline,
  Clip,
  IntroCard,
  OutroCard,
  SectionTitle,
  AudioInfo,
  BrowserSegment,
  ObsClip,
} from '../src/types';

function resolveConfig(): TutorialConfig {
  const configPath = path.join(process.cwd(), 'tutorial.yaml');
  if (!fs.existsSync(configPath)) {
    throw new Error(`找不到配置文件: ${configPath}`);
  }
  const content = fs.readFileSync(configPath, 'utf-8');
  return YAML.parse(content) as TutorialConfig;
}

function loadJson<T>(filePath: string, defaultValue: T): T {
  if (!fs.existsSync(filePath)) {
    return defaultValue;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}

async function getDuration(filePath: string): Promise<number> {
  const result = await parseMedia({
    src: filePath,
    fields: { durationInSeconds: true },
    reader: nodeReader,
    acknowledgeRemotionLicense: true,
  });
  return result.durationInSeconds ?? 0;
}

function getStepAudioRangeMap(
  audioInfo: AudioInfo
): Map<string, { startMs: number; endMs: number }> {
  return new Map(
    (audioInfo.stepTimings ?? []).map((t) => [t.stepId, { startMs: t.startMs, endMs: t.endMs }])
  );
}

function getSegmentAudioRange(
  stepIds: string[],
  rangeMap: Map<string, { startMs: number; endMs: number }>
): { startMs: number; endMs: number } | null {
  let startMs = Infinity;
  let endMs = -Infinity;
  for (const id of stepIds) {
    const t = rangeMap.get(id);
    if (!t) continue;
    startMs = Math.min(startMs, t.startMs);
    endMs = Math.max(endMs, t.endMs);
  }
  if (!isFinite(startMs) || !isFinite(endMs)) {
    return null;
  }
  return { startMs, endMs };
}

async function loadClips(
  rawClips: Array<Record<string, unknown>>,
  rangeMap: Map<string, { startMs: number; endMs: number }>
): Promise<Clip[]> {
  const result: Clip[] = [];
  for (const item of rawClips) {
    const type = item.type as string;
    if (type === 'obs') {
      const clipPath = path.join(process.cwd(), 'public', item.src as string);
      const duration =
        (item.duration as number | undefined) ??
        (fs.existsSync(clipPath) ? await getDuration(clipPath) : 0);
      const obsClip: ObsClip = {
        id: item.id as string,
        type: 'obs',
        src: item.src as string,
        mode: item.mode as 'manual' | 'mcp' | undefined,
        duration,
      };
      result.push(obsClip);
    } else if (type === 'browser') {
      const stepIds = (item.stepIds as string[]) ?? [];
      const audioRange = getSegmentAudioRange(stepIds, rangeMap);
      if (!audioRange) {
        throw new Error(
          `Browser segment ${item.id} 没有 narration，无法计算播放倍率。请在该 segment 中至少为一个步骤添加 narration。`
        );
      }

      const videoPath = path.join(process.cwd(), 'public', item.src as string);
      const videoDurationMs = (await getDuration(videoPath)) * 1000;
      const audioDurationMs = audioRange.endMs - audioRange.startMs;
      const playbackRate = audioDurationMs > 0 ? videoDurationMs / audioDurationMs : 1;

      const segment: BrowserSegment = {
        id: item.id as string,
        type: 'browser',
        src: item.src as string,
        segmentIndex: (item.segmentIndex as number) ?? 0,
        startTimeMs: audioRange.startMs,
        endTimeMs: audioRange.endMs,
        audioDurationMs,
        videoDurationMs,
        playbackRate,
        stepIds,
      };
      result.push(segment);
    }
  }
  return result;
}

function timeToFrame(ms: number, fps: number) {
  return Math.round((ms / 1000) * fps);
}

function buildIntro(config: TutorialConfig, fps: number, durationInFrames: number): IntroCard | null {
  const intro = config.assets?.intro;
  if (!intro?.enabled || !intro.title) return null;
  const durationInFramesIntro = Math.min(
    Math.ceil((intro.duration_seconds ?? 3) * fps),
    durationInFrames
  );
  return {
    title: intro.title,
    subtitle: intro.subtitle,
    startFrame: 0,
    durationInFrames: durationInFramesIntro,
  };
}

function buildOutro(config: TutorialConfig, fps: number, durationInFrames: number): OutroCard | null {
  const outro = config.assets?.outro;
  if (!outro?.enabled || !outro.text) return null;
  const durationInFramesOutro = Math.min(
    Math.ceil((outro.duration_seconds ?? 3) * fps),
    durationInFrames
  );
  return {
    text: outro.text,
    startFrame: Math.max(0, durationInFrames - durationInFramesOutro),
    durationInFrames: durationInFramesOutro,
  };
}

function buildSections(
  config: TutorialConfig,
  stepTimeline: StepTimeline,
  fps: number,
  durationInFrames: number
): SectionTitle[] {
  const sections: SectionTitle[] = [];
  let currentSection = '';
  let stepNumber = 0;

  for (const step of stepTimeline.steps) {
    const stepConfig = config.steps.find((s) => s.id === step.id);
    const sectionName = stepConfig?.section;
    if (!sectionName) continue;
    if (sectionName === currentSection) continue;

    currentSection = sectionName;
    stepNumber += 1;
    const startFrame = timeToFrame(step.startTimeMs, fps);
    const durationInFramesSection = Math.min(60, durationInFrames - startFrame);
    if (durationInFramesSection <= 0) continue;

    sections.push({
      id: `section-${stepNumber}`,
      title: sectionName,
      stepNumber,
      startFrame,
      durationInFrames: durationInFramesSection,
    });
  }

  return sections;
}

async function main() {
  const config = resolveConfig();
  const fps = config.metadata.fps ?? 30;

  const audioPath = path.join(process.cwd(), 'public', 'audio', 'voice.mp3');
  const srtPath = path.join(process.cwd(), 'public', 'subtitles', 'voice.srt');
  const outputPath = path.join(process.cwd(), 'public', 'metadata.json');

  if (!fs.existsSync(audioPath)) {
    throw new Error(`找不到音频文件: ${audioPath}，请先运行 npm run generate`);
  }
  if (!fs.existsSync(srtPath)) {
    throw new Error(`找不到字幕文件: ${srtPath}，请先运行 npm run generate`);
  }

  const srtContent = fs.readFileSync(srtPath, 'utf-8');
  const { captions } = parseSrt({ input: srtContent });

  const audioDuration = await getDuration(audioPath);
  const durationInFrames = Math.ceil(audioDuration * fps);

  const audioInfo = loadJson<AudioInfo>(
    path.join(process.cwd(), 'public', 'audio', 'audio-info.json'),
    { durationMs: 0, steps: {}, stepTimings: [] }
  );

  const clickActions = loadJson<ClickAction[]>(
    path.join(process.cwd(), 'public', 'click-actions.json'),
    []
  );
  const stepTimeline = loadJson<StepTimeline>(
    path.join(process.cwd(), 'public', 'step-timeline.json'),
    { steps: [] }
  );
  const clipManifest = loadJson<{ clips: Array<Record<string, unknown>> }>(
    path.join(process.cwd(), 'public', 'clip-manifest.json'),
    { clips: [] }
  );

  const rangeMap = getStepAudioRangeMap(audioInfo);
  const clips = await loadClips(clipManifest.clips, rangeMap);
  const segments = clips.filter((c): c is BrowserSegment => c.type === 'browser');

  const totalVideoDuration = segments.reduce(
    (sum, s) => sum + s.videoDurationMs / 1000,
    0
  );
  const playbackRate = segments.length === 1 ? segments[0].playbackRate : 1;

  for (const segment of segments) {
    const direction = segment.playbackRate > 1 ? '加速' : '慢放';
    console.log(
      `   ${segment.id}: 视频 ${(segment.videoDurationMs / 1000).toFixed(2)}s / 音频 ${(
        segment.audioDurationMs / 1000
      ).toFixed(2)}s，${direction} ${segment.playbackRate.toFixed(3)}x`
    );
  }

  const intro = buildIntro(config, fps, durationInFrames);
  const outro = buildOutro(config, fps, durationInFrames);
  const sections = buildSections(config, stepTimeline, fps, durationInFrames);

  const metadata: Metadata = {
    fps,
    durationInFrames,
    videoDuration: totalVideoDuration,
    audioDuration,
    playbackRate,
    segments,
    captions,
    clickActions,
    stepTimeline,
    clips,
    config,
    intro,
    outro,
    sections,
  };

  fs.writeFileSync(outputPath, JSON.stringify(metadata, null, 2), 'utf-8');

  console.log('✅ 元数据已生成:', outputPath);
  console.log(`   浏览器视频总时长: ${totalVideoDuration.toFixed(3)}s`);
  console.log(`   音频时长: ${audioDuration.toFixed(3)}s`);
  console.log(`   总帧数: ${durationInFrames}`);
  console.log(`   Browser segments: ${segments.length}`);
  console.log(`   点击动作: ${clickActions.length}`);
  console.log(`   OBS 片段: ${clips.filter((c) => c.type === 'obs').length}`);
  if (intro) console.log(`   片头: ${intro.title}`);
  if (outro) console.log(`   片尾: ${outro.text}`);
  if (sections.length) console.log(`   章节标题: ${sections.length} 个`);
}

main().catch((err) => {
  console.error('❌ 生成元数据失败:', err);
  process.exit(1);
});
