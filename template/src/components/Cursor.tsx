import { useCurrentFrame, interpolate, Easing } from 'remotion';

interface CursorProps {
  x: number;
  y: number;
  style?: 'arrow' | 'arrow-glow' | 'dot';
  color?: string;
}

export const Cursor: React.FC<CursorProps> = ({
  x,
  y,
  style = 'arrow-glow',
  color = '#00D4FF',
}) => {
  const frame = useCurrentFrame();

  const scale = interpolate(
    frame,
    [0, 8],
    [0.8, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.back(1.7)),
    }
  );

  if (style === 'dot') {
    return (
      <div
        style={{
          position: 'absolute',
          left: x - 8,
          top: y - 8,
          width: 16,
          height: 16,
          borderRadius: '50%',
          backgroundColor: color,
          boxShadow: `0 0 20px ${color}, 0 0 40px ${color}`,
          transform: `scale(${scale})`,
          pointerEvents: 'none',
        }}
      />
    );
  }

  // 默认箭头光标
  return (
    <svg
      width={32}
      height={32}
      viewBox="0 0 24 24"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `scale(${scale})`,
        filter: style === 'arrow-glow' ? `drop-shadow(0 0 8px ${color})` : undefined,
        pointerEvents: 'none',
      }}
    >
      <path
        d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"
        fill={color}
        stroke="white"
        strokeWidth={1.5}
      />
    </svg>
  );
};
