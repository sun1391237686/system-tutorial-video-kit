import type { Page } from 'playwright';
import type { Step } from '../types';

export async function wait(page: Page, step: Step): Promise<void> {
  const selector = step.selector as string | undefined;
  if (selector) {
    await page.locator(selector).first().waitFor({ state: 'visible', timeout: 30000 });
  } else {
    const duration = (step.duration as number) ?? 1000;
    await new Promise((resolve) => setTimeout(resolve, duration));
  }
}
