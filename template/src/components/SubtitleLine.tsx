import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from 'remotion';
import type { Caption } from '@remotion/captions';
import { loadFont } from '@remotion/google-fonts/NotoSansSC';

const { fontFamily } = loadFont();

interface SubtitleStyle {
  mode?: 'lyric' | 'word' | 'none';
  position?: 'bottom' | 'center';
  font_size?: number;
  max_width?: string;
}

export const SubtitleLine: React.FC<{
  caption: Caption;
  style?: SubtitleStyle;
}> = ({ caption, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const durationInFrames = Math.round(
    ((caption.endMs - caption.startMs) / 1000) * fps
  );

  const opacity = interpolate(
    frame,
    [0, Math.min(8, durationInFrames / 4), durationInFrames - Math.min(8, durationInFrames / 4), durationInFrames],
    [0, 1, 1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  );

  const translateY = interpolate(
    frame,
    [0, Math.min(10, durationInFrames / 3)],
    [15, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    }
  );

  const isCenter = style?.position === 'center';
  const fontSize = style?.font_size ?? 34;
  const maxWidth = style?.max_width ?? '75%';

  return (
    <AbsoluteFill
      style={{
        justifyContent: isCenter ? 'center' : 'flex-end',
        alignItems: 'center',
        paddingBottom: isCenter ? 0 : 100,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          padding: `${fontSize * 0.4}px ${fontSize * 0.8}px`,
          borderRadius: 12,
          maxWidth,
          backdropFilter: 'blur(4px)',
        }}
      >
        <div
          style={{
            fontFamily,
            fontSize,
            fontWeight: 500,
            textAlign: 'center',
            color: 'white',
            whiteSpace: 'pre-wrap',
            lineHeight: 1.5,
            textShadow: '1px 1px 3px rgba(0,0,0,0.9)',
          }}
        >
          {caption.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
