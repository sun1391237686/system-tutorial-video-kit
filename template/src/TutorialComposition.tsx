import {
  AbsoluteFill,
  Audio,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Caption } from '@remotion/captions';
import type { BrowserSegment, Clip, StepTimeline, TutorialConfig } from './types';
import { SubtitleLine } from './components/SubtitleLine';

const TRANSITION_FRAMES = 15; // ~0.5s @ 30fps

const BrowserSegmentVideo: React.FC<{
  clip: BrowserSegment;
  isFirst: boolean;
  isLast: boolean;
  msToFrame: (ms: number) => number;
}> = ({ clip, isFirst, isLast, msToFrame }) => {
  const frame = useCurrentFrame();

  const originalFrom = msToFrame(clip.startTimeMs);
  const audioDurationFrames = msToFrame(clip.audioDurationMs);

  // 后面的 segment 提前淡入；前面的 segment 延长冻结最后一帧，覆盖间隙
  const from = isFirst
    ? originalFrom
    : Math.max(0, originalFrom - TRANSITION_FRAMES);
  const durationInFrames = isFirst
    ? audioDurationFrames + (isLast ? 0 : TRANSITION_FRAMES)
    : audioDurationFrames + TRANSITION_FRAMES + (isLast ? 0 : TRANSITION_FRAMES);

  const opacity = isFirst
    ? 1
    : interpolate(
        frame - from,
        [0, TRANSITION_FRAMES],
        [0, 1],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      );

  return (
    <Sequence from={from} durationInFrames={durationInFrames}>
      <OffthreadVideo
        src={staticFile(clip.src)}
        playbackRate={clip.playbackRate}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity,
        }}
      />
    </Sequence>
  );
};

export const TutorialComposition: React.FC<{
  config: TutorialConfig;
  captions: Caption[];
  stepTimeline: StepTimeline;
  clips: Clip[];
}> = ({ config, captions, stepTimeline, clips }) => {
  const { fps } = useVideoConfig();
  const style = config.style ?? {};

  const msToFrame = (ms: number) => Math.round((ms / 1000) * fps);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {(() => {
        let isFirstBrowser = true;
        const browserClips = clips.filter((c) => c.type === 'browser');
        return clips.map((clip) => {
          if (clip.type === 'browser') {
            const isFirst = isFirstBrowser;
            isFirstBrowser = false;
            const isLast =
              browserClips[browserClips.length - 1]?.id === clip.id;
            return (
              <BrowserSegmentVideo
                key={clip.id}
                clip={clip as BrowserSegment}
                isFirst={isFirst}
                isLast={isLast}
                msToFrame={msToFrame}
              />
            );
          }

          const step = stepTimeline.steps.find((s) => s.id === clip.id);
          if (!step) return null;

          const from = msToFrame(step.startTimeMs);
          const durationInFrames = Math.ceil((clip.duration ?? 5) * fps);

          return (
            <Sequence key={clip.id} from={from} durationInFrames={durationInFrames}>
              <OffthreadVideo
                src={staticFile(clip.src)}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </Sequence>
          );
        });
      })()}

      {/* 配音 */}
      <Audio src={staticFile('audio/voice.mp3')} />

      {/* 字幕层 */}
      {style.subtitle?.mode !== 'none' &&
        captions.map((caption, index) => {
          const nextCaption = captions[index + 1] ?? null;
          const startFrame = msToFrame(caption.startMs);
          const endFrame = nextCaption
            ? msToFrame(nextCaption.startMs)
            : Infinity;
          const durationInFrames = endFrame - startFrame;

          if (durationInFrames <= 0) return null;

          return (
            <Sequence
              key={index}
              from={startFrame}
              durationInFrames={durationInFrames}
            >
              <SubtitleLine caption={caption} style={style.subtitle} />
            </Sequence>
          );
        })}
    </AbsoluteFill>
  );
};
