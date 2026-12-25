import path from 'node:path';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';
const URL = 'file:///home/user/sandbox/dist/index.html';
const b = await chromium.launch();
const R = '/home/user/sandbox/.shots';
for (const theme of ['light', 'dark']) {
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(URL + '?fresh=' + Math.random());
  await page.evaluate((t) => { localStorage.setItem('sarvaght_theme', t); }, theme);
  await page.goto(URL + '?theme=' + theme);
  await page.waitForTimeout(700);
  // Make sure initial admin session switches to customer via localStorage + full reload
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('sarvaght_db_v1') || 'null');
    if (db) { db.currentUserId = 'user-sara'; localStorage.setItem('sarvaght_db_v1', JSON.stringify(db)); }
  });
  // Force seed user via DevPanel button (present when admin)
  if (await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).count()) {
    await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
    await page.getByRole('button', { name: 'مشتری', exact: true }).click();
    await page.waitForTimeout(600);
  }
  const info = await page.evaluate(() => {
    const wrap = document.querySelector('.max-w-app');
    const header = document.querySelector('main > header');
    const catImgs = [...document.querySelectorAll('main ul img')].filter(i => i.getAttribute('alt') === '').slice(0, 2).map(i => i.src.slice(0, 55));
    return {
      url: location.href,
      wrapClass: wrap?.className.slice(0, 120),
      wrapBg: wrap ? getComputedStyle(wrap).backgroundColor + ' | ' + getComputedStyle(wrap).backgroundImage.slice(0, 30) : 'no wrap',
      headerClass: header?.className,
      headerTop: header?.getBoundingClientRect().top,
      catImgs,
      cardBg: document.querySelector('button.bg-gradient-card, .bg-gradient-card') ? getComputedStyle(document.querySelector('.bg-gradient-card')).backgroundImage : 'none',
    };
  });
  console.log(theme, 'TOP', JSON.stringify(info));
  await page.screenshot({ path: `${R}/hc-top-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 250));
  await page.waitForTimeout(450);
  const sc = await page.evaluate(() => {
    const header = document.querySelector('main > header');
    const glass = header?.querySelector('.backdrop-blur-glass');
    return { scrollY: window.scrollY, top: header?.getBoundingClientRect().top, pos: header ? getComputedStyle(header).position : null, glassOpacity: glass ? getComputedStyle(glass).opacity : null, glassBg: glass ? getComputedStyle(glass).backgroundColor : null };
  });
  console.log(theme, 'SCROLL', JSON.stringify(sc));
  await page.screenshot({ path: `${R}/hc-scroll-${theme}.png` });
  await page.close();
}
await b.close();
