import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import { EdgeTTS } from 'node-edge-tts';
import { parseMedia } from '@remotion/media-parser';
import { nodeReader } from '@remotion/media-parser/node';
import { parseSrt } from '@remotion/captions';
import type { Caption } from '@remotion/captions';
import type { TutorialConfig, Step, StepAudioTiming } from '../src/types';

function resolveConfig(): TutorialConfig {
  const configPath = path.join(process.cwd(), 'tutorial.yaml');
  if (!fs.existsSync(configPath)) {
    throw new Error(`找不到配置文件: ${configPath}`);
  }
  const content = fs.readFileSync(configPath, 'utf-8');
  return YAML.parse(content) as TutorialConfig;
}

async function getAudioDuration(audioPath: string): Promise<number> {
  const result = await parseMedia({
    src: audioPath,
    fields: { durationInSeconds: true },
    reader: nodeReader,
    acknowledgeRemotionLicense: true,
  });
  return result.durationInSeconds ?? 0;
}

interface NodeEdgeTtsCue {
  part: string;
  start: number;
  end: number;
}

function msToSrtTime(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

function normalizeTextForMatching(text: string): string {
  return text
    .replace(/\s+/g, '')
    .replace(/[，。！？、；：""''（）]/g, ',')
    .toLowerCase();
}

/**
 * node-edge-tts 默认返回字词级字幕。这里按原始 narration 句子聚合，
 * 使视频里每一句 narration 作为一条完整字幕显示，并保留原句标点。
 */
function groupCuesByNarration(
  cues: NodeEdgeTtsCue[],
  narrations: string[]
): NodeEdgeTtsCue[] {
  const groups: NodeEdgeTtsCue[] = [];
  let cueIndex = 0;

  for (const narration of narrations) {
    const targetText = narration.trim();
    const targetLen = normalizeTextForMatching(targetText).length;
    if (targetLen === 0) continue;

    let accumulatedLen = 0;
    const startCues: NodeEdgeTtsCue[] = [];

    while (cueIndex < cues.length && accumulatedLen < targetLen) {
      const cue = cues[cueIndex];
      startCues.push(cue);
      accumulatedLen += normalizeTextForMatching(cue.part).length;
      cueIndex++;
    }

    if (startCues.length === 0) continue;

    const startMs = startCues[0].start;
    const endMs = startCues[startCues.length - 1].end;

    groups.push({
      part: targetText,
      start: startMs,
      end: endMs,
    });
  }

  return groups;
}

function createSrtFromNodeEdgeTtsCues(cues: NodeEdgeTtsCue[]): string {
  return cues
    .map((cue, index) => {
      return `${index + 1}\n${msToSrtTime(cue.start)} --> ${msToSrtTime(cue.end)}\n${cue.part}\n`;
    })
    .join('\n');
}

interface AudioInfo {
  durationMs: number;
  steps: Record<string, number>;
  stepTimings: StepAudioTiming[];
}

function normalizeText(text: string): string {
  return text
    .replace(/\s+/g, '')
    .replace(/[，。！？、；：""''（）]/g, ',')
    .toLowerCase();
}

function computeStepTimingsFromSrt(
  steps: Step[],
  captions: Caption[],
  totalDurationMs: number
): StepAudioTiming[] {
  const narratedSteps = steps
    .map((step, index) => ({ step, index, text: (step.narration ?? '').trim() }))
    .filter((item) => item.text.length > 0);

  if (narratedSteps.length === 0) {
    return steps.map((step) => ({
      stepId: step.id,
      startMs: 0,
      endMs: 0,
      durationMs: 0,
    }));
  }

  // 构建完整 narration 文本并记录每个 step 的字符区间
  const fullText = narratedSteps.map((item) => item.text).join('，');
  const normalizedFullText = normalizeText(fullText);

  let currentPos = 0;
  const stepRanges: { stepId: string; start: number; end: number; index: number }[] = [];
  for (const item of narratedSteps) {
    const start = currentPos;
    const end = currentPos + item.text.length;
    stepRanges.push({ stepId: item.step.id, start, end, index: item.index });
    currentPos = end + 1; // +1 为分隔符 '，'
  }

  // 将每个 caption 映射到 fullText 中的字符区间
  const captionRanges: {
    start: number;
    end: number;
    startMs: number;
    endMs: number;
  }[] = [];
  let searchFrom = 0;
  let normalizedSearchFrom = 0;

  for (const caption of captions) {
    const text = caption.text.trim();
    if (text.length === 0) continue;

    let idx = fullText.indexOf(text, searchFrom);
    if (idx === -1) {
      const normalizedText = normalizeText(text);
      const normIdx = normalizedFullText.indexOf(normalizedText, normalizedSearchFrom);
      if (normIdx !== -1) {
        // 将规范化后的位置反映射回原始文本位置（近似）
        idx = normIdx;
        normalizedSearchFrom = normIdx + normalizedText.length;
      }
    } else {
      searchFrom = idx + text.length;
      normalizedSearchFrom = normalizeText(fullText.slice(0, idx + text.length)).length;
    }

    if (idx !== -1) {
      // 使用原始 caption 文本长度，避免规范化后长度偏差过大
      const endIdx = Math.min(idx + text.length, fullText.length);
      captionRanges.push({
        start: idx,
        end: endIdx,
        startMs: caption.startMs,
        endMs: caption.endMs,
      });
    }
  }

  // 为每个有 narration 的 step 聚合覆盖它的 caption 时间
  const narratedTimings = new Map<string, StepAudioTiming>();
  for (const range of stepRanges) {
    let startMs = Infinity;
    let endMs = -Infinity;
    for (const cap of captionRanges) {
      if (cap.start < range.end && cap.end > range.start) {
        startMs = Math.min(startMs, cap.startMs);
        endMs = Math.max(endMs, cap.endMs);
      }
    }

    if (!isFinite(startMs)) {
      // 没有匹配到 caption，使用基于文案长度的估算
      const ratio = (range.end - range.start) / Math.max(1, fullText.length);
      const estimatedStart = Math.round(totalDurationMs * (range.start / Math.max(1, fullText.length)));
      const estimatedEnd = Math.round(totalDurationMs * ((range.start + ratio) / Math.max(1, fullText.length)));
      startMs = estimatedStart;
      endMs = estimatedEnd;
    }

    narratedTimings.set(range.stepId, {
      stepId: range.stepId,
      startMs,
      endMs,
      durationMs: endMs - startMs,
    });
  }

  // 所有 step 都返回 timing，无 narration 的 step 继承上一个有 narration step 的结束时间
  const result: StepAudioTiming[] = [];
  let lastEndMs = 0;
  for (const step of steps) {
    const timing = narratedTimings.get(step.id);
    if (timing) {
      result.push(timing);
      lastEndMs = timing.endMs;
    } else {
      result.push({
        stepId: step.id,
        startMs: lastEndMs,
        endMs: lastEndMs,
        durationMs: 0,
      });
    }
  }

  return result;
}

function computeLegacyStepDurations(
  steps: Step[],
  totalDurationMs: number
): Record<string, number> {
  const narrations = steps
    .map((step) => step.narration)
    .filter((n): n is string => typeof n === 'string' && n.trim().length > 0);

  const totalLength = narrations.reduce((sum, n) => sum + n.length, 0);

  const result: Record<string, number> = {};
  for (const step of steps) {
    const narration = step.narration;
    if (!narration || totalLength === 0) {
      result[step.id] = 0;
    } else {
      result[step.id] = Math.round(totalDurationMs * (narration.length / totalLength));
    }
  }
  return result;
}

async function writeAudioInfo(
  config: TutorialConfig,
  audioPath: string,
  srtPath: string,
  outputPath: string
) {
  const durationMs = (await getAudioDuration(audioPath)) * 1000;

  const srtContent = fs.readFileSync(srtPath, 'utf-8');
  const { captions } = parseSrt({ input: srtContent });

  const stepTimings = computeStepTimingsFromSrt(config.steps, captions, durationMs);
  const steps = computeLegacyStepDurations(config.steps, durationMs);

  const info: AudioInfo = { durationMs, steps, stepTimings };
  fs.writeFileSync(outputPath, JSON.stringify(info, null, 2), 'utf-8');
  console.log(`✅ 音频信息已生成: ${outputPath}`);
  console.log(`   总时长: ${(durationMs / 1000).toFixed(2)}s`);
}

async function main() {
  const config = resolveConfig();
  const tts = config.tts ?? {};

  // 收集所有 narration
  const narrations = config.steps
    .map((step) => step.narration)
    .filter((n): n is string => typeof n === 'string' && n.trim().length > 0);

  if (narrations.length === 0) {
    throw new Error('没有配置任何 narration，无法生成配音');
  }

  // 用空格连接所有 narration，edge-tts 会按自然停顿生成字幕
  const fullText = narrations.join('，');

  const outputDir = path.join(process.cwd(), 'public');
  const audioDir = path.join(outputDir, 'audio');
  const subtitleDir = path.join(outputDir, 'subtitles');

  fs.mkdirSync(audioDir, { recursive: true });
  fs.mkdirSync(subtitleDir, { recursive: true });

  const audioPath = path.join(audioDir, 'voice.mp3');
  const srtPath = path.join(subtitleDir, 'voice.srt');

  const voice = tts.voice ?? 'zh-CN-XiaoxiaoNeural';
  const rate = tts.rate ?? '+0%';
  const volume = tts.volume ?? '+0%';
  const pitch = tts.pitch ?? '+0Hz';

  console.log('🎙️  正在生成 TTS...');
  console.log(`   音色: ${voice}, 语速: ${rate}, 音量: ${volume}, 音调: ${pitch}`);

  try {
    const edgeTts = new EdgeTTS({
      voice,
      rate,
      volume,
      pitch,
      saveSubtitles: true,
      timeout: 60000,
    });
    await edgeTts.ttsPromise(fullText, audioPath);

    const subtitleJsonPath = `${audioPath}.json`;
    if (!fs.existsSync(subtitleJsonPath)) {
      throw new Error(`未生成字幕文件: ${subtitleJsonPath}`);
    }
    const cues = JSON.parse(fs.readFileSync(subtitleJsonPath, 'utf-8')) as NodeEdgeTtsCue[];
    const sentenceCues = groupCuesByNarration(cues, narrations);
    fs.writeFileSync(srtPath, createSrtFromNodeEdgeTtsCues(sentenceCues), 'utf-8');

    // 清理 node-edge-tts 生成的中间 json 字幕
    fs.unlinkSync(subtitleJsonPath);
  } catch (err) {
    console.error('❌ edge-tts 生成失败');
    throw err;
  }

  await writeAudioInfo(config, audioPath, srtPath, path.join(audioDir, 'audio-info.json'));

  console.log('✅ 配音和字幕已生成');
  console.log(`   音频: ${audioPath}`);
  console.log(`   字幕: ${srtPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
