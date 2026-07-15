import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansSC';

const { fontFamily } = loadFont();

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  stepNumber?: number;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({
  title,
  subtitle,
  stepNumber,
}) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [0, 25, 45, 60], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  const opacity = progress;
  const translateY = interpolate(progress, [0, 1], [60, 0]);
  const scale = interpolate(progress, [0, 1], [0.9, 1]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: `rgba(0, 0, 0, ${0.75 * progress})`,
        opacity,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          transform: `translateY(${translateY}px) scale(${scale})`,
          textAlign: 'center',
          padding: '40px 80px',
          borderRadius: 20,
          backgroundColor: 'rgba(28, 28, 30, 0.9)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          minWidth: 500,
        }}
      >
        {stepNumber && (
          <div
            style={{
              fontFamily,
              fontSize: 20,
              color: '#007AFF',
              fontWeight: 600,
              marginBottom: 12,
              letterSpacing: 2,
            }}
          >
            STEP {String(stepNumber).padStart(2, '0')}
          </div>
        )}
        <div
          style={{
            fontFamily,
            fontSize: 56,
            fontWeight: 700,
            color: 'white',
            marginBottom: subtitle ? 16 : 0,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              fontFamily,
              fontSize: 28,
              color: 'rgba(255, 255, 255, 0.75)',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
