import { useCurrentFrame, interpolate, Easing } from 'remotion';

interface SpotlightProps {
  x: number;
  y: number;
  radius?: number;
  zoom?: number;
}

export const Spotlight: React.FC<SpotlightProps> = ({
  x,
  y,
  radius = 180,
  zoom = 1,
}) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, 8, 22, 30],
    [0, 0.55, 0.55, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  );

  const scale = interpolate(
    frame,
    [0, 12],
    [1, zoom],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    }
  );

  if (opacity <= 0.001) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        pointerEvents: 'none',
        transform: `scale(${scale})`,
        transformOrigin: `${x}px ${y}px`,
      }}
    >
      {/* 暗角遮罩 + 圆形透明孔 */}
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          // 使用 radial-gradient 创建聚光灯效果
          maskImage: `radial-gradient(circle ${radius}px at ${x}px ${y}px, transparent 0%, transparent 60%, black 100%)`,
          WebkitMaskImage: `radial-gradient(circle ${radius}px at ${x}px ${y}px, transparent 0%, transparent 60%, black 100%)`,
        }}
      />
      {/* 高亮圈边框 */}
      <div
        style={{
          position: 'absolute',
          left: x - radius,
          top: y - radius,
          width: radius * 2,
          height: radius * 2,
          borderRadius: '50%',
          border: '2px solid rgba(0, 212, 255, 0.6)',
          boxShadow: '0 0 30px rgba(0, 212, 255, 0.3)',
        }}
      />
    </div>
  );
};
