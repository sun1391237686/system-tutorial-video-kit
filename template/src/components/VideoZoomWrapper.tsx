import { useCurrentFrame, useVideoConfig, interpolate, Easing } from 'remotion';
import type { ClickAction } from '../types';

interface VideoZoomWrapperProps {
  children: React.ReactNode;
  clickActions: ClickAction[];
  highlightDurationMs?: number;
}

export const VideoZoomWrapper: React.FC<VideoZoomWrapperProps> = ({
  children,
  clickActions,
  highlightDurationMs = 1200,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 收集所有带 zoom > 1 的点击动作
  const zoomActions = clickActions.filter((a) => (a.zoom ?? 1) > 1);

  let activeZoom = 1;
  let originX: number | undefined;
  let originY: number | undefined;

  const durationInFrames = Math.round((highlightDurationMs / 1000) * fps);

  for (const action of zoomActions) {
    const startFrame = Math.round((action.timeMs / 1000) * fps);
    const endFrame = startFrame + durationInFrames;

    if (frame < startFrame || frame > endFrame) continue;

    const zoom = action.zoom ?? 1;
    const progress = interpolate(
      frame,
      [startFrame, startFrame + 8, endFrame - 8, endFrame],
      [1, zoom, zoom, 1],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.quad),
      }
    );

    activeZoom = progress;
    originX = action.x;
    originY = action.y;
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `scale(${activeZoom})`,
        transformOrigin:
          originX !== undefined && originY !== undefined
            ? `${originX}px ${originY}px`
            : 'center center',
        transition: 'none',
      }}
    >
      {children}
    </div>
  );
};
