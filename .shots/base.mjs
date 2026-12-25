import path from 'node:path';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';

const URL = 'file://' + path.resolve('dist/index.html');
const b = await chromium.launch();
const results = [];
for (const theme of ['light', 'dark']) {
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(URL);
  await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
  await page.getByRole('button', { name: 'مشتری', exact: true }).click();
  await page.waitForTimeout(300);

  const userShots = [
    ['home', 'user-sara', null],
    ['biz', 'user-sara', 'aria'],
    ['search', 'user-sara', 'search'],
    ['profile', 'user-sara', 'profile'],
    ['favorites', 'user-sara', 'favorites'],
    ['manage', 'user-negar', null],
  ];
  for (const [name, uid, nav] of userShots) {
    await page.evaluate(([u, t]) => {
      const db = JSON.parse(localStorage.getItem('sarvaght_db_v1'));
      db.currentUserId = u;
      localStorage.setItem('sarvaght_db_v1', JSON.stringify(db));
      localStorage.setItem('sarvaght_theme', t);
    }, [uid, theme]);
    await page.goto(URL);
    await page.reload();
    await page.waitForTimeout(700);
    if (nav === 'aria') { await page.getByRole('button', { name: 'سالن زیبایی آریا' }).first().click(); await page.waitForTimeout(600); }
    if (nav === 'search') { await page.getByRole('button', { name: 'جستجو', exact: true }).last().click(); await page.waitForTimeout(600); }
    if (nav === 'profile') { await page.getByRole('button', { name: 'پروفایل', exact: true }).last().click(); await page.waitForTimeout(600); }
    if (nav === 'favorites') { await page.getByRole('button', { name: 'علاقه‌مندی‌ها', exact: true }).last().click(); await page.waitForTimeout(600); }
    await page.screenshot({ path: `.shots/base-${name}-${theme}.png` });
    results.push(`${name}-${theme} ok`);
  }
  await page.close();
}
await b.close();
console.log(results.join('\n'));
