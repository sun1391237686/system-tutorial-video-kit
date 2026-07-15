import type { Page } from 'playwright';
import type { Step } from '../types';

export async function scroll(page: Page, step: Step): Promise<void> {
  const direction = (step.direction as string) ?? 'down';
  const stepPx = (step.step as number) ?? 400;
  const delay = (step.delay as number) ?? 1200;
  const maxSteps = (step.max_steps as number) ?? 20;

  const sign = direction === 'up' ? -1 : 1;

  for (let i = 0; i < maxSteps; i++) {
    const previousScrollY = await page.evaluate(() => (globalThis as any).scrollY);
    await page.evaluate(
      (opts) => (globalThis as any).scrollBy({ top: opts.stepPx * opts.sign, behavior: 'smooth' }),
      { stepPx, sign }
    );
    await page.waitForTimeout(delay);

    const currentScrollY = await page.evaluate(() => (globalThis as any).scrollY);
    if (currentScrollY === previousScrollY) {
      console.log('   ✅ 已滚动到底部');
      await page.waitForTimeout(800);
      break;
    }
  }
}
