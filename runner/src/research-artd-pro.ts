import { chromium, Page } from 'playwright';
import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = path.join(__dirname, '../research-artd-pro');

async function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function capture(page: Page, name: string) {
  const filePath = path.join(OUTPUT_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: false });
  console.log(`📸 截图已保存: ${filePath}`);
  return filePath;
}

async function main() {
  await ensureDir(OUTPUT_DIR);

  const browser = await chromium.launch({ headless: true, slowMo: 50 });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();

  try {
    console.log('🌐 打开 Art Design Pro...');
    await page.goto('https://www.artd.pro/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await capture(page, '01-login-page');

    // 检查账号密码是否已预填
    // 页面结构：第一个 input 是角色下拉，第二个是用户名，第三个是密码
    const inputs = await page.locator('input').all();
    console.log(`页面 input 数量: ${inputs.length}`);

    const usernameInput = page.locator('input[type="text"]:not([readonly])').first();
    const passwordInput = page.locator('input[type="password"]').first();

    const usernameValue = await usernameInput.inputValue().catch(() => '');
    const passwordValue = await passwordInput.inputValue().catch(() => '');
    console.log(`账号预填: ${usernameValue ? '是' : '否'} (${usernameValue}), 密码预填: ${passwordValue ? '是' : '否'}`);

    // 如果账号没填，尝试填入默认账号
    if (!usernameValue) {
      await usernameInput.fill('Super');
      await page.waitForTimeout(300);
    }

    // 处理滑块 - 更拟人的拖动方式
    console.log('🖱️ 拖动滑块...');
    const slider = page.locator('.drag_verify .dv_handler').first();
    const sliderBox = await slider.boundingBox();
    if (!sliderBox) {
      throw new Error('找不到滑块');
    }

    // 获取滑块容器宽度
    const containerBox = await page.locator('.drag_verify').first().boundingBox();
    if (!containerBox) {
      throw new Error('找不到滑块容器');
    }

    // 目标位置：拖到容器右端（略留一点余量）
    const dragDistance = containerBox.width - sliderBox.width - 2;

    await slider.hover();
    await page.mouse.down();
    await page.waitForTimeout(200);

    // 先小幅度移动触发 drag 事件
    await page.mouse.move(sliderBox.x + 5, sliderBox.y + sliderBox.height / 2, { steps: 5 });
    await page.waitForTimeout(100);

    // 模拟人拖：分多段，速度不均匀
    const segments = 8;
    for (let i = 1; i <= segments; i++) {
      const ratio = i / segments;
      const easedRatio = ratio * ratio * (3 - 2 * ratio); // smoothstep
      const x = sliderBox.x + dragDistance * easedRatio;
      const y = sliderBox.y + sliderBox.height / 2 + (Math.random() - 0.5) * 2;
      await page.mouse.move(x, y, { steps: 5 });
      await page.waitForTimeout(50 + Math.random() * 100);
    }

    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(1000);
    await capture(page, '02-after-slider');

    // 点击登录
    console.log('🔑 点击登录...');
    const loginBtn = page.locator('button:has-text("登录"), button[type="submit"]').first();
    await loginBtn.click();

    // 等待登录完成，页面跳转
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    await capture(page, '03-after-login');

    // 提取左侧菜单
    console.log('📋 提取左侧菜单...');
    const menuItems = await page.locator('.el-menu-item, .el-sub-menu__title, .art-menu-item, .menu-item, [class*="menu"] > li').allInnerTexts();
    const cleanedMenu = menuItems
      .map((t) => t.trim().replace(/\s+/g, ' '))
      .filter((t) => t.length > 0 && t.length < 100);

    console.log('\n=== 左侧菜单项 ===');
    cleanedMenu.forEach((item, idx) => console.log(`${idx + 1}. ${item}`));

    fs.writeFileSync(
      path.join(OUTPUT_DIR, 'menu-items.json'),
      JSON.stringify(cleanedMenu, null, 2),
      'utf-8'
    );

    // 尝试展开所有子菜单并截图
    console.log('\n🔍 尝试展开菜单...');
    const subMenus = await page.locator('.el-sub-menu, [class*="sub-menu"]').all();
    for (let i = 0; i < Math.min(subMenus.length, 10); i++) {
      try {
        await subMenus[i].click();
        await page.waitForTimeout(800);
      } catch (e) {
        // ignore
      }
    }
    await capture(page, '04-menu-expanded');

    console.log('\n✅ 调研完成');
    console.log(`输出目录: ${OUTPUT_DIR}`);
  } catch (err) {
    console.error('❌ 出错:', err);
    await capture(page, 'error-state').catch(() => {});
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
