import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import type { TutorialConfig } from '../src/types';

export function resolveConfig(configPath?: string): TutorialConfig {
  const target = configPath ?? path.join(process.cwd(), 'tutorial.yaml');
  if (!fs.existsSync(target)) {
    throw new Error(`找不到配置文件: ${target}`);
  }
  const content = fs.readFileSync(target, 'utf-8');
  return YAML.parse(content) as TutorialConfig;
}

export function saveResolvedConfig(config: TutorialConfig, outputPath: string): void {
  fs.writeFileSync(outputPath, JSON.stringify(config, null, 2), 'utf-8');
}

// CLI 入口
if (require.main === module) {
  const config = resolveConfig();
  const outputPath = path.join(process.cwd(), 'public', 'tutorial-resolved.json');
  saveResolvedConfig(config, outputPath);
  console.log('✅ 配置已解析:', outputPath);
}
