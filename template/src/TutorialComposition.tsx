import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useVideoConfig,
  Video,
} from 'remotion';
import type { Caption } from '@remotion/captions';
import type { Clip, StepTimeline, TutorialConfig } from './types';
import { SubtitleLine } from './components/SubtitleLine';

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
      {clips.map((clip) => {
        if (clip.type === 'browser') {
          const from = msToFrame(clip.startTimeMs);
          const durationInFrames = msToFrame(clip.audioDurationMs);
          return (
            <Sequence key={clip.id} from={from} durationInFrames={durationInFrames}>
              <Video
                src={staticFile(clip.src)}
                playbackRate={clip.playbackRate}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </Sequence>
          );
        }

        const step = stepTimeline.steps.find((s) => s.id === clip.id);
        if (!step) return null;

        const from = msToFrame(step.startTimeMs);
        const durationInFrames = Math.ceil((clip.duration ?? 5) * fps);

        return (
          <Sequence key={clip.id} from={from} durationInFrames={durationInFrames}>
            <Video
              src={staticFile(clip.src)}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </Sequence>
        );
      })}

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
