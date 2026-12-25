import path from 'node:path';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';
const URL = 'file://' + path.resolve('/home/user/sandbox/dist/index.html');
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 390, height: 844 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
await page.goto(URL);
await page.waitForTimeout(800);
console.log('url', page.url());
console.log(await page.evaluate(() => {
  const root = getComputedStyle(document.documentElement);
  const bodyBg = getComputedStyle(document.body).backgroundColor;
  const imgs = [...document.querySelectorAll('main ul:first-of-type img, main ul img')].slice(0, 6).map(i => i.src.slice(0, 60));
  const mains = [...document.querySelectorAll('main')].map(m => getComputedStyle(m).backgroundColor + ' / ' + getComputedStyle(m).backgroundImage.slice(0, 50));
  const htmlBg = root.getPropertyValue('--color-bg');
  return { htmlBg, bodyBg, mains, imgs, headerCount: document.querySelectorAll('header').length, headerPos: document.querySelector('header')?.className };
}));
await page.screenshot({ path: '/home/user/sandbox/.shots/probe.png' });
await b.close();
