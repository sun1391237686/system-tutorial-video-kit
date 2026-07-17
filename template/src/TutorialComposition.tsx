import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Caption } from '@remotion/captions';
import type {
  BrowserSegment,
  ClickAction,
  Clip,
  StepTimeline,
  TutorialConfig,
} from './types';
import { SubtitleLine } from './components/SubtitleLine';
import { TiltedScreen } from './components/TiltedScreen';
import { Cursor } from './components/Cursor';
import { ClickHighlight } from './components/ClickHighlight';
import { GlowBox } from './components/GlowBox';
import { Spotlight } from './components/Spotlight';
import { VideoZoomWrapper } from './components/VideoZoomWrapper';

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

interface CursorOverlayProps {
  clickActions: ClickAction[];
  cursorConfig?: TutorialConfig['style']['cursor'];
  durationInFrames: number;
  msToFrame: (ms: number) => number;
}

const CursorOverlay: React.FC<CursorOverlayProps> = ({
  clickActions,
  cursorConfig,
  durationInFrames,
  msToFrame,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  if (!cursorConfig?.show) return null;

  const cursorActions = clickActions.filter((a) => a.cursor !== false);
  if (cursorActions.length === 0) return null;

  // 默认起点：从屏幕右下角外开始，营造"进入画面"的感觉
  const defaultStart = { x: width * 0.85, y: height * 0.75 };

  let currentX = defaultStart.x;
  let currentY = defaultStart.y;

  for (let i = 0; i < cursorActions.length; i++) {
    const action = cursorActions[i];
    const startFrame = msToFrame(action.timeMs);
    const prev = cursorActions[i - 1];
    const prevPosition = prev ? { x: prev.x, y: prev.y } : defaultStart;
    const moveDurationMs = action.cursorMoveDurationMs ?? 600;
    const moveDurationFrames = Math.round((moveDurationMs / 1000) * fps);
    const moveStartFrame = Math.max(0, startFrame - moveDurationFrames);

    if (frame < moveStartFrame) {
      // 还没到移动时间，保持在上一个位置（或默认起点）
      if (i === 0) {
        currentX = prevPosition.x;
        currentY = prevPosition.y;
      }
      continue;
    }

    if (frame >= moveStartFrame && frame < startFrame) {
      const progress = interpolate(
        frame,
        [moveStartFrame, startFrame],
        [0, 1],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        }
      );
      currentX = interpolate(progress, [0, 1], [prevPosition.x, action.x]);
      currentY = interpolate(progress, [0, 1], [prevPosition.y, action.y]);
      break;
    }

    if (frame >= startFrame) {
      currentX = action.x;
      currentY = action.y;
    }
  }

  return (
    <Cursor
      x={currentX}
      y={currentY}
      style={cursorConfig.style}
      color={cursorConfig.color}
    />
  );
};

interface ClickEffectsOverlayProps {
  clickActions: ClickAction[];
  style: TutorialConfig['style'];
  msToFrame: (ms: number) => number;
  durationInFrames: number;
}

const ClickEffectsOverlay: React.FC<ClickEffectsOverlayProps> = ({
  clickActions,
  style,
  msToFrame,
  durationInFrames,
}) => {
  const { fps } = useVideoConfig();
  const highlightConfig = style.highlight;
  const durationMs = highlightConfig?.duration_ms ?? 1200;
  const effectFrames = Math.round((durationMs / 1000) * fps);

  return (
    <>
      {clickActions.map((action, index) => {
        const startFrame = msToFrame(action.timeMs);
        if (startFrame >= durationInFrames) return null;

        const effectDuration = Math.min(
          effectFrames,
          durationInFrames - startFrame
        );

        const shouldSpotlight = action.spotlight ?? false;
        const radius = highlightConfig?.radius ?? 180;

        return (
          <Sequence key={index} from={startFrame} durationInFrames={effectDuration}>
            {shouldSpotlight && <Spotlight x={action.x} y={action.y} radius={radius} />}
          </Sequence>
        );
      })}
    </>
  );
};

export const TutorialComposition: React.FC<{
  config: TutorialConfig;
  captions: Caption[];
  stepTimeline: StepTimeline;
  clips: Clip[];
  clickActions: ClickAction[];
}> = ({ config, captions, stepTimeline, clips, clickActions }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const style = config.style ?? {};
  const camera2_5d = (style.camera_mode as string | undefined) === '2.5d';
  const tiltedScreen = style.screen?.enabled ?? false;

  const msToFrame = (ms: number) => Math.round((ms / 1000) * fps);

  const browserClips = clips.filter((c) => c.type === 'browser');
  let isFirstBrowser = true;

  const renderedClips = clips.map((clip) => {
    if (clip.type === 'browser') {
      const isFirst = isFirstBrowser;
      isFirstBrowser = false;
      const isLast = browserClips[browserClips.length - 1]?.id === clip.id;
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
    const clipDuration = Math.ceil((clip.duration ?? 5) * fps);

    return (
      <Sequence key={clip.id} from={from} durationInFrames={clipDuration}>
        <OffthreadVideo
          src={staticFile(clip.src)}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </Sequence>
    );
  });

  const videoContent = (
    <VideoZoomWrapper
      clickActions={clickActions}
      highlightDurationMs={style.highlight?.duration_ms ?? 1200}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
        }}
      >
        {renderedClips}
        <CursorOverlay
          clickActions={clickActions}
          cursorConfig={style.cursor}
          durationInFrames={durationInFrames}
          msToFrame={msToFrame}
        />
        <ClickEffectsOverlay
          clickActions={clickActions}
          style={style}
          msToFrame={msToFrame}
          durationInFrames={durationInFrames}
        />
      </div>
    </VideoZoomWrapper>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor:
          tiltedScreen && style.screen?.background_type === 'solid'
            ? style.screen.background_color
            : '#000',
      }}
    >
      {tiltedScreen ? (
        <TiltedScreen config={style.screen}>{videoContent}</TiltedScreen>
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            perspective: camera2_5d ? 1200 : undefined,
            transformStyle: camera2_5d ? 'preserve-3d' : undefined,
            transform: camera2_5d
              ? 'rotateY(55deg) rotateX(8deg) scale(0.78)'
              : undefined,
            transformOrigin: 'center center',
          }}
        >
          {videoContent}
        </div>
      )}

      {/* 配音 */}
      <Audio src={staticFile('audio/voice.mp3')} />

      {/* 字幕层 */}
      {style.subtitle?.mode !== 'none' &&
        captions.map((caption, index) => {
          const nextCaption = captions[index + 1] ?? null;
          const startFrame = msToFrame(caption.startMs);
          const endFrame = nextCaption ? msToFrame(nextCaption.startMs) : Infinity;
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
