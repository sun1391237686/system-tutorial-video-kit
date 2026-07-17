import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { TutorialConfig } from '../types';
import { ParticleWaveBackground } from './ParticleWaveBackground';
import { FlowingGridBackground } from './FlowingGridBackground';

interface TiltedScreenProps {
  config: TutorialConfig['style']['screen'];
  children: React.ReactNode;
}

export const TiltedScreen: React.FC<TiltedScreenProps> = ({ config, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const {
    rotate_x = 2,
    rotate_y = 6,
    rotate_z = 0,
    scale = 0.92,
    radius = 20,
    border_width = 1,
    border_color = 'rgba(255, 255, 255, 0.12)',
    shadow_color = 'rgba(0, 0, 0, 0.3)',
    shadow_blur = 30,
    shadow_offset_x = 0,
    shadow_offset_y = 15,
    reflection_enabled = false,
    reflection_alpha = 0.08,
    reflection_height = 80,
    background_type = 'particle-wave',
    background_color = '#0f0f12',
    background_gradient = 'radial-gradient(ellipse at 50% 30%, #2a2d35 0%, #0f0f12 60%, #000000 100%)',
    background_image,
    background_size = 'cover',
    particle,
    grid,
    animation = 'tilt-in',
    animation_duration_frames = 45,
  } = config ?? {};

  const progress =
    animation === 'tilt-in'
      ? interpolate(
          frame,
          [0, animation_duration_frames],
          [0, 1],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          }
        )
      : 1;

  const currentRotateX = interpolate(progress, [0, 1], [rotate_x + 3, rotate_x]);
  const currentRotateY = interpolate(progress, [0, 1], [rotate_y + 8, rotate_y]);
  const currentRotateZ = interpolate(progress, [0, 1], [rotate_z - 1, rotate_z]);
  const currentScale = interpolate(progress, [0, 1], [0.88, scale]);

  const isParticleWave = background_type === 'particle-wave';
  const isFlowingGrid = background_type === 'flowing-grid';

  const backgroundStyle = isParticleWave || isFlowingGrid
    ? {}
    : background_type === 'image' && background_image
      ? {
          backgroundImage: `url(${background_image})`,
          backgroundSize: background_size,
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }
      : background_type === 'gradient'
        ? { backgroundImage: background_gradient }
        : { backgroundColor: background_color };

  return (
    <AbsoluteFill
      style={{
        ...backgroundStyle,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        perspective: 1400,
        overflow: 'hidden',
      }}
    >
      {isParticleWave && <ParticleWaveBackground {...particle} />}
      {isFlowingGrid && <FlowingGridBackground {...grid} />}

      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {/* 屏幕主体 + 边框 + 阴影 */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: radius,
            border: `${border_width}px solid ${border_color}`,
            boxShadow: `${shadow_offset_x}px ${shadow_offset_y}px ${shadow_blur}px ${shadow_color}`,
            overflow: 'hidden',
            transformStyle: 'preserve-3d',
            transform: `scale(${currentScale}) rotateX(${currentRotateX}deg) rotateY(${currentRotateY}deg) rotateZ(${currentRotateZ}deg)`,
            transformOrigin: 'center center',
          }}
        >
          {children}
        </div>

        {/* 底部倒影 */}
        {reflection_enabled && (
          <div
            style={{
              position: 'absolute',
              bottom: '12%',
              left: '50%',
              width: '90%',
              height: reflection_height,
              transform: `translateX(-50%) scale(${currentScale}) rotateX(${currentRotateX}deg) rotateY(${currentRotateY}deg) rotateZ(${currentRotateZ}deg)`,
              transformOrigin: 'center top',
              pointerEvents: 'none',
              opacity: reflection_alpha * progress,
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, transparent 80%)',
              WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, transparent 80%)',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                transform: 'scaleY(-1)',
                filter: 'blur(4px)',
              }}
            >
              {children}
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
