import { useCurrentFrame, interpolate, Easing } from 'remotion';
import React from 'react';

interface GlowBoxProps {
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  glowWidth?: number;
  duration?: number;
  radius?: number;
}

export const GlowBox: React.FC<GlowBoxProps> = ({
  x,
  y,
  width,
  height,
  color = '#00C853',
  glowWidth = 3,
  duration = 30,
  radius = 8,
}) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, 6, duration - 6, duration],
    [0, 1, 1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  );

  const pulse = interpolate(
    frame,
    [0, duration],
    [0.7, 1.3],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  if (opacity <= 0.001) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: x - glowWidth * pulse,
        top: y - glowWidth * pulse,
        width: width + glowWidth * 2 * pulse,
        height: height + glowWidth * 2 * pulse,
        borderRadius: radius + glowWidth,
        border: `${glowWidth}px solid ${color}`,
        boxShadow: `0 0 ${12 * pulse}px ${color}, 0 0 ${24 * pulse}px ${color}`,
        opacity,
        pointerEvents: 'none',
      }}
    />
  );
};
