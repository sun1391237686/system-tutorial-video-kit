import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import type { TutorialConfig } from './types';

const TEMPLATE_DIR = path.join(__dirname, '..', '..', 'template');

function loadConfig(): TutorialConfig {
  const configPath = path.join(TEMPLATE_DIR, 'tutorial.yaml');
  if (!fs.existsSync(configPath)) {
    throw new Error(`找不到配置文件: ${configPath}`);
  }
  const content = fs.readFileSync(configPath, 'utf-8');
  return YAML.parse(content) as TutorialConfig;
}

function main() {
  const config = loadConfig();
  const obsSteps = config.steps.filter((s) => s.type === 'obs');

  if (obsSteps.length === 0) {
    console.log('✅ 当前 tutorial.yaml 没有 obs 步骤，无需录制 OBS 素材。');
    return;
  }

  const resolution = config.metadata.resolution ?? '2560x1440';
  const [width, height] = resolution.split('x');

  console.log('\n🎥 需要你手动录制以下 OBS 素材\n');
  console.log(`录制规范：`);
  console.log(`  - 分辨率: ${resolution}`);
  console.log(`  - 帧率: ${config.metadata.fps ?? 30} fps`);
  console.log(`  - 输出格式: MP4 或 MKV`);
  console.log(`  - 码率: 建议 ≥ 5000 Kbps`);
  console.log(`  - 只录制目标窗口/屏幕，不要录摄像头`);
  console.log('');

  for (const step of obsSteps) {
    const mode = (step.mode as string) ?? 'manual';
    if (mode !== 'manual') continue;

    const video = step.video as string;
    const narration = step.narration as string | undefined;

    console.log(`📹 [${step.id}]`);
    console.log(`   目标文件: ${video}`);
    if (narration) {
      console.log(`   配音文案: ${narration}`);
    }
    console.log(`   建议时长: 以配音文案朗读时间为准`);
    console.log('');
  }

  console.log('录制完成后，将文件放到 template/public/clips/ 或 YAML 中指定的路径。\n');
}

main();
