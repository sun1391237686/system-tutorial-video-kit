import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansSC';

const { fontFamily } = loadFont();

interface OutroCardProps {
  text: string;
}

export const OutroCard: React.FC<OutroCardProps> = ({ text }) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [0, 30, 60, 90], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  const opacity = progress;
  const scale = interpolate(progress, [0, 1], [0.9, 1]);
  const translateY = interpolate(progress, [0, 1], [40, 0]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
        opacity,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          transform: `translateY(${translateY}px) scale(${scale})`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily,
            fontSize: 64,
            fontWeight: 700,
            color: 'white',
            textShadow: '0 4px 20px rgba(0,0,0,0.5)',
          }}
        >
          {text}
        </div>
        <div
          style={{
            fontFamily,
            fontSize: 24,
            color: 'rgba(255, 255, 255, 0.6)',
            marginTop: 20,
          }}
        >
          感谢观看
        </div>
      </div>
    </AbsoluteFill>
  );
};
