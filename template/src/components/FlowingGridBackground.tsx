import { useCurrentFrame, useVideoConfig } from 'remotion';
import React, { useMemo } from 'react';

interface FlowingGridBackgroundProps {
  line_color?: string;
  spacing?: number;
  speed?: number;
  angle?: number;
  line_width?: number;
}

export const FlowingGridBackground: React.FC<FlowingGridBackgroundProps> = ({
  line_color = 'rgba(255, 255, 255, 0.08)',
  spacing = 60,
  speed = 0.5,
  angle = 60,
  line_width = 1,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const time = frame / fps;
  // 沿线条法线方向移动
  const offset = (time * speed * spacing) % spacing;

  const diagonal = Math.ceil(Math.sqrt(width * width + height * height));
  const count = Math.ceil(diagonal / spacing) * 3;

  const mainLines = useMemo(() => {
    const rad = (angle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return Array.from({ length: count }, (_, i) => {
      const pos = (i - count / 2) * spacing + offset;
      return (
        <line
          key={`m-${i}`}
          x1={pos}
          y1={-diagonal}
          x2={pos - diagonal * cos}
          y2={diagonal}
          stroke={line_color}
          strokeWidth={line_width}
        />
      );
    });
  }, [angle, count, diagonal, line_color, line_width, offset, spacing]);

  const crossLines = useMemo(() => {
    const rad = (-angle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return Array.from({ length: count }, (_, i) => {
      const pos = (i - count / 2) * spacing - offset;
      return (
        <line
          key={`c-${i}`}
          x1={pos}
          y1={-diagonal}
          x2={pos - diagonal * cos}
          y2={diagonal}
          stroke={line_color}
          strokeWidth={line_width * 0.6}
        />
      );
    });
  }, [angle, count, diagonal, line_color, line_width, offset, spacing]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse at 50% 40%, rgba(30, 38, 52, 0.95) 0%, rgba(10, 12, 18, 1) 55%, rgba(0, 0, 0, 1) 100%)',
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
          opacity: 0.9,
        }}
      >
        {mainLines}
        {crossLines}
      </svg>

      {/* 暗角遮罩 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 45%, transparent 35%, rgba(0, 0, 0, 0.6) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
