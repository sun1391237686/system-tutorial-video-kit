import type { Page } from 'playwright';
import type { Step, ClickAction } from '../types';

async function tryLocate(page: Page, selector: string) {
  const locator = page.locator(selector).first();
  try {
    await locator.waitFor({ state: 'visible', timeout: 2000 });
    return locator;
  } catch {
    return null;
  }
}

export async function click(
  page: Page,
  step: Step,
  elapsed: () => number
): Promise<ClickAction | null> {
  let selector = step.selector as string | string[];

  if (!selector) {
    throw new Error(`步骤 ${step.id} 缺少 selector 字段`);
  }

  const selectors = Array.isArray(selector) ? selector : [selector];

  // 如果用户没提供兜底，自动加一些常见登录按钮选择器
  if (step.id.toLowerCase().includes('login') && !Array.isArray(selector)) {
    selectors.push(
      "button:has-text('登 录')",
      "button:has-text('登录')",
      "button[type='submit']",
      "input[type='submit']",
      ".login-btn",
      "a:has-text('登录')",
      "button"
    );
  }

  let locator = null;
  for (const sel of selectors) {
    locator = await tryLocate(page, sel);
    if (locator) {
      if (sel !== selectors[0]) {
        console.log(`   使用备用 selector: ${sel}`);
      }
      break;
    }
  }

  if (!locator) {
    throw new Error(`步骤 ${step.id} 找不到可见元素，尝试过的 selector: ${selectors.join(', ')}`);
  }

  // 获取元素中心坐标
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error(`步骤 ${step.id} 无法获取元素位置`);
  }

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  // 移动鼠标到目标位置
  await page.mouse.move(x, y);
  await page.waitForTimeout(300);

  // 点击
  await locator.click();

  return {
    id: step.id,
    timeMs: elapsed(),
    x,
    y,
    width: box.width,
    height: box.height,
    highlight: step.highlight,
    glow: step.glow,
    spotlight: step.spotlight,
    zoom: step.zoom,
    cursor: step.cursor,
    cursorMoveDurationMs: step.cursorMoveDurationMs,
  };
}
