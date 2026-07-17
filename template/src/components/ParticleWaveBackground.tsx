import { useCurrentFrame, useVideoConfig } from 'remotion';
import React, { useMemo } from 'react';

interface ParticleWaveBackgroundProps {
  color?: string;
  count?: number;
  size?: number;
  wave_speed?: number;
  wave_amplitude?: number;
  wave_frequency?: number;
}

export const ParticleWaveBackground: React.FC<ParticleWaveBackgroundProps> = ({
  color = 'rgba(255, 255, 255, 0.55)',
  count = 48,
  size = 2,
  wave_speed = 0.8,
  wave_amplitude = 60,
  wave_frequency = 0.02,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const time = frame / fps;

  // 扩展画布区域，让粒子铺满包括边缘外的区域
  const margin = Math.max(width, height) * 0.3;
  const canvasWidth = width + margin * 2;
  const canvasHeight = height + margin * 2;

  const points = useMemo(() => {
    const cols = count;
    const rows = Math.round((count * canvasHeight) / canvasWidth);
    const grid: Array<{ x: number; y: number }> = [];

    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        grid.push({
          x: (i / cols) * canvasWidth - margin,
          y: (j / rows) * canvasHeight - margin,
        });
      }
    }
    return grid;
  }, [count, canvasWidth, canvasHeight, margin]);

  const radius = size;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        // 均匀的深色背景，不是强径向渐变
        background:
          'radial-gradient(ellipse at 50% 50%, rgba(20, 26, 36, 1) 0%, rgba(5, 6, 10, 1) 100%)',
        overflow: 'hidden',
      }}
    >
      <svg
        width={width}
        height={height}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
        }}
      >
        {points.map((p, index) => {
          // 计算波浪起伏：x 和 y 方向都加入正弦，产生曲面感
          const waveX =
            p.x +
            Math.sin(p.y * wave_frequency + time * wave_speed) * wave_amplitude;
          const waveY =
            p.y +
            Math.cos(p.x * wave_frequency + time * wave_speed * 0.7) *
              (wave_amplitude * 0.5);

          // 轻微的亮度闪烁，让整体更有流动感
          const alphaBase = 0.4 + 0.6 * Math.sin(time * 0.5 + p.x * 0.005);
          const alpha = Math.max(0.15, alphaBase);
          const currentRadius = radius * (0.7 + 0.3 * alpha);

          const colorWithAlpha = color.replace(
            /[\d.]+\)$/,
            `${alpha.toFixed(2)})`
          );

          return (
            <circle
              key={index}
              cx={waveX}
              cy={waveY}
              r={currentRadius}
              fill={colorWithAlpha}
            />
          );
        })}
      </svg>

      {/* 轻微暗角，只让四周稍微暗一点，不要盖住中间 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 50%, transparent 50%, rgba(0, 0, 0, 0.35) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
