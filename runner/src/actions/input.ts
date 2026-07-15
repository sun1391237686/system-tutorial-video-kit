import type { Page } from 'playwright';
import type { Step } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export async function input(page: Page, step: Step): Promise<void> {
  const selector = step.selector as string;
  const value = step.value as string;

  if (!selector) {
    throw new Error(`步骤 ${step.id} 缺少 selector 字段`);
  }

  const locator = page.locator(selector).first();
  try {
    await locator.waitFor({ state: 'visible', timeout: 10000 });
  } catch (err) {
    const debugDir = path.join(__dirname, '..', '..', '..', 'template', 'public', 'video', 'debug');
    fs.mkdirSync(debugDir, { recursive: true });
    const screenshotPath = path.join(debugDir, `input-fail-${step.id}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => {});
    console.error(`❌ 步骤 ${step.id} 找不到元素，已截图: ${screenshotPath}`);
    throw err;
  }
  await locator.fill(String(value ?? ''));
}
