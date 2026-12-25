import path from 'node:path';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';
const URL = 'file://' + path.resolve('dist/index.html');
const b = await chromium.launch();
const shots = [];
for (const theme of ['light', 'dark']) {
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(URL);
  await page.evaluate((t) => localStorage.setItem('sarvaght_theme', t), theme);
  await page.reload();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
  await page.getByRole('button', { name: 'مشتری', exact: true }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `.shots/c1-home-top-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 320));
  await page.waitForTimeout(450);
  await page.screenshot({ path: `.shots/c1-home-scroll-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'سالن زیبایی آریا' }).first().click();
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 350));
  await page.waitForTimeout(450);
  await page.screenshot({ path: `.shots/c1-biz-scroll-${theme}.png` });
  // Manage
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('sarvaght_db_v1'));
    db.currentUserId = 'user-negar';
    localStorage.setItem('sarvaght_db_v1', JSON.stringify(db));
  });
  await page.goto(URL);
  await page.reload();
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, 240));
  await page.waitForTimeout(450);
  await page.screenshot({ path: `.shots/c1-manage-scroll-${theme}.png` });
  // Admin desktop
  await page.setViewportSize({ width: 1366, height: 860 });
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('sarvaght_db_v1'));
    db.currentUserId = 'user-admin';
    localStorage.setItem('sarvaght_db_v1', JSON.stringify(db));
  });
  await page.goto(URL);
  await page.reload();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `.shots/c1-admin-${theme}.png` });
  shots.push(theme);
  await page.close();
}
await b.close();
for (const n of ['home-top', 'home-scroll', 'biz-scroll', 'manage-scroll', 'admin']) {
  const bg = n === 'admin' ? '#cccccc' : '#888888';
  console.log('run montage for', n, bg);
}
