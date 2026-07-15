import type { Page } from 'playwright';
import type { Step } from '../types';
import { path } from 'ghost-cursor';

export interface DragAction {
  id: string;
  timeMs: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

async function waitForVisible(page: Page, selector: string, timeout = 10000) {
  const locator = page.locator(selector).first();
  await locator.waitFor({ state: 'visible', timeout });
  return locator;
}

async function performDrag(
  page: Page,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  spreadOverride = 15
): Promise<void> {
  // 使用 ghost-cursor 生成类人鼠标轨迹
  const trajectory = path(
    { x: startX, y: startY },
    { x: targetX, y: targetY },
    { spreadOverride }
  ) as Array<{ x: number; y: number }>;

  // 移动到起始位置并按下
  await page.mouse.move(startX, startY);
  await page.waitForTimeout(60 + Math.random() * 60);
  await page.mouse.down();
  await page.waitForTimeout(80 + Math.random() * 80);

  // 沿轨迹移动，总时长控制在 0.8 ~ 1.1 秒
  const totalDuration = 800 + Math.random() * 300;
  const stepDelay = totalDuration / trajectory.length;

  for (let i = 1; i < trajectory.length; i++) {
    const point = trajectory[i];
    const y = point.y + (Math.random() - 0.5) * 1.5;
    await page.mouse.move(point.x, y, { steps: 1 });
    await page.waitForTimeout(stepDelay * (0.8 + Math.random() * 0.4));
  }

  await page.waitForTimeout(100 + Math.random() * 100);
  await page.mouse.up();

  console.log(`   拖动: (${Math.round(startX)}, ${Math.round(startY)}) → (${Math.round(targetX)}, ${Math.round(targetY)})`);
}

async function isSliderVerified(page: Page): Promise<boolean> {
  try {
    const text = await page.locator('.dv_text').first().textContent({ timeout: 2000 });
    return typeof text === 'string' && text.includes('验证成功');
  } catch {
    return false;
  }
}

export async function drag(page: Page, step: Step, elapsed: () => number): Promise<DragAction> {
  const selector = step.selector as string;
  if (!selector) {
    throw new Error(`步骤 ${step.id} 缺少 selector 字段`);
  }

  const handleLocator = await waitForVisible(page, selector);
  const handleBox = await handleLocator.boundingBox();
  if (!handleBox) {
    throw new Error(`步骤 ${step.id} 无法获取拖拽元素位置`);
  }

  // 起始位置：元素中心
  const startX = handleBox.x + handleBox.width / 2;
  const startY = handleBox.y + handleBox.height / 2;

  let targetX = startX;
  let targetY = startY;

  const targetSelector = step.target_selector as string | undefined;
  const direction = step.direction as 'left' | 'right' | 'up' | 'down' | undefined;
  const distance = step.distance as number | undefined;
  const offsetX = (step.offset_x as number | undefined) ?? 0;
  const offsetY = (step.offset_y as number | undefined) ?? 0;

  if (targetSelector) {
    // 方式一：拖到目标元素中心
    const targetLocator = await waitForVisible(page, targetSelector);
    const targetBox = await targetLocator.boundingBox();
    if (!targetBox) {
      throw new Error(`步骤 ${step.id} 无法获取目标元素位置`);
    }
    targetX = targetBox.x + targetBox.width / 2 + offsetX;
    targetY = targetBox.y + targetBox.height / 2 + offsetY;
  } else if (direction && typeof distance === 'number') {
    // 方式二：按方向拖动指定距离
    switch (direction) {
      case 'left':
        targetX = startX - distance;
        targetY = startY + offsetY;
        break;
      case 'right':
        targetX = startX + distance;
        targetY = startY + offsetY;
        break;
      case 'up':
        targetX = startX + offsetX;
        targetY = startY - distance;
        break;
      case 'down':
        targetX = startX + offsetX;
        targetY = startY + distance;
        break;
      default:
        throw new Error(`步骤 ${step.id} 不支持的方向: ${direction}`);
    }
  } else if (offsetX !== 0 || offsetY !== 0) {
    // 方式三：相对当前位置偏移
    targetX = startX + offsetX;
    targetY = startY + offsetY;
  } else {
    throw new Error(
      `步骤 ${step.id} 需要指定 target_selector、或 direction+distance、或 offset_x/offset_y`
    );
  }

  const isSlider = selector.includes('dv_handler') || selector.includes('drag_verify');

  // 尝试拖动，失败则重试（主要针对滑块验证）
  const maxRetries = (step.max_retries as number | undefined) ?? 3;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    // 重试时略微变化终点距离和轨迹弯曲度，降低被识别为机器的概率
    const distanceVariation = isSlider ? (attempt - 1) * 5 + (Math.random() - 0.5) * 4 : 0;
    const retryTargetX = targetX + distanceVariation;
    const retryTargetY = targetY + (Math.random() - 0.5) * 2;
    const spreadOverride = 10 + Math.random() * 15;

    await performDrag(page, startX, startY, retryTargetX, retryTargetY, spreadOverride);

    if (isSlider) {
      await page.waitForTimeout(500);
      if (await isSliderVerified(page)) {
        console.log(`   ✅ 滑块验证成功（第 ${attempt} 次尝试）`);
        break;
      }
      if (attempt < maxRetries) {
        console.log(`   ⚠️ 滑块验证未通过，第 ${attempt + 1} 次重试...`);
        // 等待滑块自动复位
        await page.waitForTimeout(1000 + Math.random() * 500);
      } else {
        console.warn(`   ⚠️ 滑块验证最终未通过，已达到最大重试次数`);
      }
    } else {
      break;
    }
  }

  return {
    id: step.id,
    timeMs: elapsed(),
    x: startX,
    y: startY,
    targetX,
    targetY,
  };
}
