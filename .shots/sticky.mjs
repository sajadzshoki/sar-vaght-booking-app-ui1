import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';
const URL = 'file:///home/user/sandbox/dist/index.html';
const b = await chromium.launch();
const out = [];
for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 } });
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('sarvaght_theme', t); }, theme);
  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
  await page.getByRole('button', { name: 'مشتری', exact: true }).click();
  await page.waitForTimeout(450);

  const check = async (label, expectVisibleAtScroll = true) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(280);
    const topInfo = await page.evaluate(() => {
      const h = document.querySelector('main > header');
      return h ? { pos: getComputedStyle(h).position, op: Number(getComputedStyle(h.querySelector('.backdrop-blur-glass')).opacity) } : null;
    });
    const scrollable = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight > 60);
    await page.evaluate(() => window.scrollTo(0, 200));
    await page.waitForTimeout(360);
    const sInfo = await page.evaluate(() => {
      const h = document.querySelector('main > header');
      if (!h) return null;
      const g = h.querySelector('.backdrop-blur-glass');
      return { top: Math.round(h.getBoundingClientRect().top), op: Number(getComputedStyle(g).opacity), blur: getComputedStyle(g).backdropFilter, bg: getComputedStyle(g).backgroundColor, y: window.scrollY };
    });
    const ok = topInfo && topInfo.pos === 'sticky' && topInfo.op === 0 && (!scrollable || (sInfo.top === 0 && sInfo.op === 1 && sInfo.blur.includes('20px')));
    out.push(`${ok ? 'PASS' : 'FAIL'} ${theme} ${label} scrollable=${scrollable} ${JSON.stringify(sInfo)}`);
  };

  await check('Customer Home');
  // Search
  await page.locator('nav').getByRole('button', { name: 'جستجو', exact: true }).click();
  await page.waitForTimeout(450);
  await check('Customer Search');
  // My Appointments -> switch to past tab for content
  await page.locator('nav').getByRole('button', { name: 'نوبت‌های من', exact: true }).click();
  await page.waitForTimeout(450);
  const pastTab = page.getByRole('tab', { name: /گشته|گذشته/ });
  if (await pastTab.count()) { await pastTab.first().click(); await page.waitForTimeout(300); }
  await check('Customer MyAppointments');
  // Offers via Home promo
  await page.locator('nav').getByRole('button', { name: 'خانه', exact: true }).click();
  await page.waitForTimeout(400);
  await page.locator('main button').filter({ hasText: 'مشاهده پیشنهادها' }).click();
  await page.waitForTimeout(450);
  await check('Customer Offers');
  // Notifications via Home bell
  await page.getByRole('button', { name: 'بازگشت' }).first().click();
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'اعلان‌ها', exact: true }).first().click();
  await page.waitForTimeout(450);
  await check('Customer Notifications');
  await page.getByRole('button', { name: 'بازگشت' }).first().click();
  await page.waitForTimeout(450);

  // Business detail
  await page.getByRole('button', { name: 'سالن زیبایی آریا' }).first().click();
  await page.waitForTimeout(600);
  const b0 = await page.evaluate(() => {
    const h = document.querySelector('header.vt-header');
    return h.getBoundingClientRect().top === 0 && Number(getComputedStyle(h.querySelector('.backdrop-blur-glass')).opacity) === 0;
  });
  await page.evaluate(() => window.scrollTo(0, 350));
  await page.waitForTimeout(400);
  const b1 = await page.evaluate(() => {
    const h = document.querySelector('header.vt-header');
    const g = h.querySelector('.backdrop-blur-glass');
    return h.getBoundingClientRect().top === 0 && Number(getComputedStyle(g).opacity) === 1 && getComputedStyle(g).backdropFilter.includes('20px');
  });
  out.push(`${b0 && b1 ? 'PASS' : 'FAIL'} ${theme} BusinessDetail cover->glass (${b0}, ${b1})`);
  await page.getByRole('button', { name: 'بازگشت' }).first().click();
  await page.waitForTimeout(450);

  // Business owner side: switch user to owner (find a business owner userId from db)
  const ownerUid = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('sarvaght_db_v1'));
    const b = db.businesses.find(x => x.id === 'aria-beauty');
    return db.users.find(u => u.role === 'business' && (u.businessId === b.id || u.id === b.ownerId))?.id;
  });
  await page.evaluate((u) => { const db = JSON.parse(localStorage.getItem('sarvaght_db_v1')); db.currentUserId = u; localStorage.setItem('sarvaght_db_v1', JSON.stringify(db)); }, ownerUid);
  await page.goto(URL);
  await page.reload();
  await page.waitForTimeout(800);
  await check('Business Manage');
  // Services page via quick tile
  const servicesTile = page.locator('main').getByRole('button', { name: /^خدمات/ }).last();
  if (await servicesTile.count()) { await servicesTile.click(); await page.waitForTimeout(500); await check('Business Services sub-page'); }
  await ctx.close();
}
await b.close();
console.log(out.join('\n'));
console.log('FAILS:', out.filter(x => x.startsWith('FAIL')).length);
