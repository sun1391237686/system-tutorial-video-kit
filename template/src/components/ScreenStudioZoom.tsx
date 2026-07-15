import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import type { ClickAction } from '../types';

interface ScreenStudioZoomProps {
  children: React.ReactNode;
  clickActions: ClickAction[];
  durationMs?: number;
  transitionMs?: number;
}

export const ScreenStudioZoom: React.FC<ScreenStudioZoomProps> = ({
  children,
  clickActions,
  durationMs = 1400,
  transitionMs = 400,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const zoomActions = clickActions.filter((a) => (a.zoom ?? 1) > 1);

  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let dimOpacity = 0;
  let focusX = width / 2;
  let focusY = height / 2;

  const durationFrames = Math.round((durationMs / 1000) * fps);
  const transitionFrames = Math.round((transitionMs / 1000) * fps);

  for (const action of zoomActions) {
    const startFrame = Math.round((action.timeMs / 1000) * fps);
    const endFrame = startFrame + durationFrames;

    if (frame < startFrame || frame > endFrame) continue;

    const zoom = action.zoom ?? 1.5;
    focusX = action.x;
    focusY = action.y;

    // 弹簧动画：放大进入 → 保持 → 缩小退出
    let progress: number;
    if (frame < startFrame + transitionFrames) {
      progress = spring({
        frame: frame - startFrame,
        fps,
        config: { damping: 22, stiffness: 120, mass: 0.8 },
        durationInFrames: transitionFrames,
      });
    } else if (frame > endFrame - transitionFrames) {
      progress = spring({
        frame: endFrame - frame,
        fps,
        config: { damping: 22, stiffness: 120, mass: 0.8 },
        durationInFrames: transitionFrames,
      });
    } else {
      progress = 1;
    }

    const currentScale = interpolate(progress, [0, 1], [1, zoom], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    // 让聚焦点尽量居中
    const targetX = width / 2 - action.x * currentScale;
    const targetY = height / 2 - action.y * currentScale;

    scale = currentScale;
    translateX = interpolate(progress, [0, 1], [0, targetX], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    translateY = interpolate(progress, [0, 1], [0, targetY], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    dimOpacity = interpolate(progress, [0, 1], [0, 0.35], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
      }}
    >
      {/* 缩放层 */}
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>

      {/* 边缘暗化 vignette */}
      {dimOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(circle at ${focusX}px ${focusY}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 180px, rgba(0,0,0,${dimOpacity}) 420px)`,
          }}
        />
      )}
    </div>
  );
};
