import { Composition } from 'remotion';
import { TutorialComposition } from './TutorialComposition';
import type { TutorialConfig, Metadata } from './types';

// 运行时生成的元数据
import metadata from '../public/metadata.json';

export const RemotionRoot: React.FC = () => {
  const meta = metadata as unknown as Metadata;
  const config = meta.config as TutorialConfig;

  const [width, height] = (config.metadata.resolution ?? '1920x1080')
    .split('x')
    .map(Number);

  return (
    <Composition
      id="Tutorial"
      component={TutorialComposition}
      durationInFrames={meta.durationInFrames}
      fps={config.metadata.fps ?? 30}
      width={width}
      height={height}
      defaultProps={{
        config,
        captions: meta.captions,
        stepTimeline: meta.stepTimeline ?? { steps: [] },
        clips: meta.clips ?? [],
        clickActions: meta.clickActions ?? [],
      }}
    />
  );
};
