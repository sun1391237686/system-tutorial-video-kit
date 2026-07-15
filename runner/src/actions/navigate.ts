import type { Page } from 'playwright';
import type { Step } from '../types';

export async function navigate(page: Page, step: Step): Promise<void> {
  const url = step.url as string;
  if (!url) {
    throw new Error(`步骤 ${step.id} 缺少 url 字段`);
  }

  // 使用 'load' 而非 'networkidle'，避免后台长轮询/统计请求导致超时
  await page.goto(url, { waitUntil: 'load' });

  // 如果指定了 wait_for_selector，等待该元素出现后再继续
  const waitForSelector = step.wait_for_selector as string | undefined;
  if (waitForSelector) {
    try {
      await page.locator(waitForSelector).first().waitFor({ state: 'visible', timeout: 30000 });
    } catch (error) {
      // 超时后截图，便于排查页面实际状态
      const screenshotPath = `debug-${step.id}-${Date.now()}.png`;
      await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => {});
      console.error(`   ❌ ${step.id} 等待选择器失败: ${waitForSelector}，已截图: ${screenshotPath}`);
      throw error;
    }
  }
}
