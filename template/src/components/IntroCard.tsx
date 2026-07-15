import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansSC';

const { fontFamily } = loadFont();

interface IntroCardProps {
  title: string;
  subtitle?: string;
}

export const IntroCard: React.FC<IntroCardProps> = ({ title, subtitle }) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [0, 30, 60, 90], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  const opacity = progress;
  const titleY = interpolate(progress, [0, 1], [80, 0]);
  const subtitleOpacity = interpolate(frame, [15, 35], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
      {/* 装饰光晕 */}
      <div
        style={{
          position: 'absolute',
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,122,255,0.2) 0%, transparent 70%)',
          transform: `scale(${1 + progress * 0.2})`,
        }}
      />

      <div style={{ textAlign: 'center', zIndex: 1 }}>
        <div
          style={{
            fontFamily,
            fontSize: 72,
            fontWeight: 800,
            color: 'white',
            transform: `translateY(${titleY}px)`,
            textShadow: '0 4px 20px rgba(0,0,0,0.5)',
            letterSpacing: 2,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              fontFamily,
              fontSize: 32,
              color: 'rgba(255, 255, 255, 0.75)',
              marginTop: 24,
              opacity: subtitleOpacity,
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
