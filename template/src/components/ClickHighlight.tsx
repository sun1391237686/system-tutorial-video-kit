import { useCurrentFrame, interpolate, Easing } from 'remotion';

interface ClickHighlightProps {
  x: number;
  y: number;
  color?: string;
}

export const ClickHighlight: React.FC<ClickHighlightProps> = ({
  x,
  y,
  color = '#00D4FF',
}) => {
  const frame = useCurrentFrame();

  const ringScale = interpolate(
    frame,
    [0, 15, 30],
    [0.5, 1.8, 2.2],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    }
  );

  const ringOpacity = interpolate(
    frame,
    [0, 10, 30],
    [0.8, 0.6, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  const coreScale = interpolate(
    frame,
    [0, 8, 20],
    [0, 1, 0.6],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.back(2)),
    }
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 0,
        height: 0,
        pointerEvents: 'none',
      }}
    >
      {/* 扩散波纹 */}
      <div
        style={{
          position: 'absolute',
          left: -40,
          top: -40,
          width: 80,
          height: 80,
          borderRadius: '50%',
          border: `3px solid ${color}`,
          transform: `scale(${ringScale})`,
          opacity: ringOpacity,
        }}
      />
      {/* 中心核心 */}
      <div
        style={{
          position: 'absolute',
          left: -8,
          top: -8,
          width: 16,
          height: 16,
          borderRadius: '50%',
          backgroundColor: color,
          transform: `scale(${coreScale})`,
          boxShadow: `0 0 20px ${color}`,
        }}
      />
    </div>
  );
};
