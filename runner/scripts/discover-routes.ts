import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.goto('https://www.artd.pro/');
  // wait for slider
  await page.waitForSelector('.drag_verify .dv_handler', { timeout: 10000 });
  const handler = await page.locator('.drag_verify .dv_handler');
  const box = await handler.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 405, box.y + box.height / 2, { steps: 20 });
    await page.mouse.up();
  }
  await page.click('button:has-text("登录")');
  await page.waitForSelector('text=总访问次数', { timeout: 20000 });
  console.log('after login url:', page.url());

  // user management
  await page.click('.el-sub-menu__title:has-text("系统管理")');
  await page.waitForTimeout(500);
  await page.click('.el-menu-item:has-text("用户管理")');
  await page.waitForSelector('.el-table__row', { timeout: 10000 });
  await page.waitForTimeout(800);
  console.log('user management url:', page.url());

  // article list
  await page.click('.el-sub-menu__title:has-text("文章管理")');
  await page.waitForTimeout(500);
  await page.click('.el-menu-item:has-text("文章列表")');
  await page.waitForSelector('input[placeholder="输入文章标题查询"]', { timeout: 10000 });
  await page.waitForTimeout(800);
  console.log('article list url:', page.url());

  await context.close();
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
