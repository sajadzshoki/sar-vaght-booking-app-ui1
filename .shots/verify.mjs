import path from 'node:path';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';

const URL = 'file://' + path.resolve('/home/user/sandbox/dist/index.html');
const R = '/home/user/sandbox/.shots';
const b = await chromium.launch();
const log = [];
const pass = (m) => { log.push('PASS ' + m); console.log('PASS ' + m); };
const fail = (m) => { log.push('FAIL ' + m); console.log('FAIL ' + m); };
const assert = (cond, m) => { if (cond) pass(m); else fail(m); };

const switchUser = async (page, userId) => {
  await page.evaluate((u) => {
    const raw = localStorage.getItem('sarvaght_db_v1');
    let db = raw ? JSON.parse(raw) : null;
    if (!db) {
      db = { currentUserId: u };
    }
    db.currentUserId = u;
    localStorage.setItem('sarvaght_db_v1', JSON.stringify(db));
    localStorage.removeItem('sarvaght_db_v1_init');
  }, userId);
};

for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // Fresh initial state seeded by the app itself via role switch in DevPanel
  await page.goto(URL);
  await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('sarvaght_theme', t); }, theme);
  await page.goto(URL);
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
  await page.getByRole('button', { name: 'مشتری', exact: true }).click();
  await page.waitForTimeout(500);

  // 1. Neutral tokens
  const expectedBg = theme === 'light' ? 'rgb(244, 244, 246)' : 'rgb(14, 14, 18)';
  const expectedSurface = theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(23, 23, 29)';
  const expectedSurface2 = theme === 'light' ? 'rgb(236, 236, 240)' : 'rgb(33, 33, 41)';
  const expectedMuted = theme === 'light' ? 'rgb(98, 98, 110)' : 'rgb(165, 165, 178)';
  const tokensInfo = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement('div');
    probe.className = 'bg-bg bg-surface bg-surface-2 text-text-muted shadow-card bg-gradient-page';
    document.body.appendChild(probe);
    probe.className = 'bg-bg bg-gradient-page shadow-card';
    const wrap = document.querySelector('.max-w-app');
    const probe2 = document.createElement('div');
    probe2.className = 'bg-surface-2';
    wrap.appendChild(probe2);
    const out = {
      bgVar: root.getPropertyValue('--color-bg').trim().toLowerCase(),
      surfVar: root.getPropertyValue('--color-surface').trim().toLowerCase(),
      wrapBg: getComputedStyle(wrap).backgroundColor,
      wrapBgImage: getComputedStyle(wrap).backgroundImage,
      cardShadow: root.getPropertyValue('--elevation-card').toLowerCase(),
      floatShadow: root.getPropertyValue('--elevation-float').toLowerCase(),
      surface2Bg: getComputedStyle(probe2).backgroundColor,
    };
    probe.remove(); probe2.remove();
    return out;
  });
  assert(tokensInfo.wrapBg === expectedBg, `${theme} page bg neutral exact (${tokensInfo.wrapBg})`);
  assert(tokensInfo.wrapBgImage === 'none', `${theme} no purple page gradient (${tokensInfo.wrapBgImage})`);
  assert(tokensInfo.surface2Bg === expectedSurface2, `${theme} surface-2 exact (${tokensInfo.surface2Bg})`);
  assert(!tokensInfo.cardShadow.includes('91, 52, 230') && !tokensInfo.cardShadow.includes('124, 77, 255'), `${theme} card shadow neutral (${tokensInfo.cardShadow})`);
  assert(!tokensInfo.floatShadow.includes('91, 52, 230'), `${theme} float shadow neutral`);
  const mutedActual = await page.evaluate(() => {
    const el = document.querySelector('.text-text-muted');
    return el ? getComputedStyle(el).color : '';
  });
  assert(mutedActual === expectedMuted, `${theme} muted text exact (${mutedActual})`);

  // 2. Category images on Home
  const homeCatImgs = await page.evaluate(() => {
    const lists = [...document.querySelectorAll('main ul')];
    const catList = lists.find(ul => ul.querySelectorAll('button img').length >= 4);
    return catList ? [...catList.querySelectorAll('img')].map(i => ({ src: i.src.slice(0, 22), w: i.naturalWidth })) : [];
  });
  assert(homeCatImgs.length === 5 && homeCatImgs.every(i => i.src.startsWith('data:image/png') && i.w >= 100), `${theme} home has 5 PNG category images (${JSON.stringify(homeCatImgs.map(i => i.w))})`);

  // Header transparent at top, glass on scroll (Home)
  const topState = await page.evaluate(() => {
    const h = document.querySelector('main > header');
    return { top: h.getBoundingClientRect().top, pos: getComputedStyle(h).position, glassOp: getComputedStyle(h.querySelector('.backdrop-blur-glass')).opacity };
  });
  assert(topState.pos === 'sticky' && topState.top === 0 && Number(topState.glassOp) === 0, `${theme} Home header transparent & sticky at top (${JSON.stringify(topState)})`);
  await page.screenshot({ path: `${R}/v-home-top-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 260));
  await page.waitForTimeout(450);
  const scrollState = await page.evaluate(() => {
    const h = document.querySelector('main > header');
    const g = h.querySelector('.backdrop-blur-glass');
    return { top: h.getBoundingClientRect().top, glassOp: getComputedStyle(g).opacity, blur: getComputedStyle(g).backdropFilter, bg: getComputedStyle(g).backgroundColor };
  });
  assert(scrollState.top === 0 && Number(scrollState.glassOp) === 1 && scrollState.blur.includes('20px'), `${theme} Home header glass blur(20px) on scroll (${JSON.stringify(scrollState)})`);
  await page.screenshot({ path: `${R}/v-home-scroll-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);

  // Business detail sticky glass
  await page.getByRole('button', { name: 'سالن زیبایی آریا' }).first().click();
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 350));
  await page.waitForTimeout(400);
  const bizSc = await page.evaluate(() => {
    const h = document.querySelector('header.vt-header');
    const g = h.querySelector('.backdrop-blur-glass');
    return { top: h.getBoundingClientRect().top, glassOp: getComputedStyle(g).opacity, blur: getComputedStyle(g).backdropFilter, bg: getComputedStyle(g).backgroundColor };
  });
  assert(bizSc.top === 0 && Number(bizSc.glassOp) === 1 && bizSc.blur.includes('20px'), `${theme} BusinessDetail header glass blur on scroll`);
  await page.screenshot({ path: `${R}/v-biz-scroll-${theme}.png` });
  await page.getByRole('button', { name: 'بازگشت' }).first().click();
  await page.waitForTimeout(500);

  // Search + filter bottom sheet
  await page.locator('nav').getByRole('button', { name: 'جستجو', exact: true }).click();
  await page.waitForTimeout(600);
  const searchHeaderCheck = async (label) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      const main = document.querySelector('main');
      window.scrollTo(0, Math.max(80, Math.min(250, main.scrollHeight)));
    });
    await page.waitForTimeout(350);
    const st = await page.evaluate(() => {
      const h = document.querySelector('main > header');
      return { top: h.getBoundingClientRect().top, pos: getComputedStyle(h).position, op: Number(getComputedStyle(h.querySelector('.backdrop-blur-glass')).opacity) };
    });
    assert(st.top === 0 && st.pos === 'sticky' && st.op === 1, `${theme} ${label} sticky glass on scroll`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
  };
  await searchHeaderCheck('Search');

  const initialCountText = await page.locator('main p.text-small').filter({ hasText: 'کسب‌وکار در' }).innerText();
  pass(`${theme} initial results line: ${initialCountText}`);

  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.waitForTimeout(400);
  const dialog = page.getByRole('dialog');
  assert(await dialog.isVisible(), `${theme} filter bottom sheet opens`);
  // Check controls exist inside sheet
  const sheetText = await dialog.innerText();
  const requiredPhrases = ['مرتب‌سازی', 'دسته‌بندی', 'شهر', 'محله', 'فاصله', 'حداقل امتیاز', 'محدوده قیمت', 'فقط کسب‌وکارهای باز', 'دسترسی نوبت', 'رزرو آنلاین', 'پرداخت بیعانه', 'امکانات'];
  assert(requiredPhrases.every(p => sheetText.includes(p)), `${theme} sheet contains all required filter sections`);
  await page.screenshot({ path: `${R}/v-sheet-top-${theme}.png` });

  // Apply single filter: parking amenity -> count should be 3 of 5 in Tehran
  await dialog.getByRole('button', { name: 'پارکینگ', exact: true }).click();
  await page.waitForTimeout(200);
  const applyText = await dialog.locator('button', { hasText: 'مشاهده' }).last().innerText();
  const applyWith = async (label) => {
    // scroll inside sheet to find label section button
    await dialog.getByRole('button', { name: label, exact: true }).first().click();
    await page.waitForTimeout(200);
  };
  const applyBtnText = async () => (await dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ }).innerText()).trim();
  const countInBtn = async () => {
    const txt = await dialog.locator('button').filter({ hasText: /کسب‌وکار/ }).allInnerTexts();
    const m = txt.map(t => t.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).find(t => t.startsWith('مشاهده '));
    return m ? Number(m.match(/\d+/)[0]) : -1;
  };
  assert((await countInBtn()) === 3, `${theme} parking filter live count on apply = 3 (${applyText})`);
  await page.screenshot({ path: `${R}/v-sheet-parking-${theme}.png` });
  await dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ }).click();
  await page.waitForTimeout(500);
  const afterParkingCount = await page.evaluate(() => document.querySelectorAll('main > section:last-of-type ul li, main ul.grid-cols-2 > li').length);
  const resultsText = await page.locator('main p.text-small').filter({ hasText: 'کسب‌وکار در' }).innerText();
  const chipP = await page.getByRole('button', { name: 'حذف فیلتر پارکینگ' }).isVisible();
  assert(chipP, `${theme} active filter shown as removable chip`);
  pass(`${theme} after parking results: ${resultsText}`);
  // Remove chip by clicking it
  await page.getByRole('button', { name: 'حذف فیلتر پارکینگ' }).click();
  await page.waitForTimeout(300);
  assert(!(await page.getByRole('button', { name: 'حذف فیلتر پارکینگ' }).count()), `${theme} removing chip clears filter`);

  // Multiple filters with sheet + clear all + no-results state
  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.waitForTimeout(300);
  await applyWith('خودرو'); // category in sheet (button named خودرو inside categories section? Home categories not in dialog)
  // Set distance to 2 km (پارس is 4.1km, so خودرو + up to 2km = 0!)
  await dialog.getByRole('button', { name: 'تا ۲ کیلومتر', exact: true }).click();
  await page.waitForTimeout(200);
  const zeroCount = await countInBtn();
  assert(zeroCount === 0, `${theme} car category within 2km gives 0 count on apply button`);
  await dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ }).click();
  await page.waitForTimeout(450);
  const emptyVisible = await page.getByText('کسب‌وکاری با این فیلترها پیدا نشد').isVisible();
  assert(emptyVisible, `${theme} no-results state appears for zero-result filters`);
  await page.screenshot({ path: `${R}/v-search-empty-${theme}.png` });
  await page.locator('main').getByRole('button', { name: 'پاک کردن همه' }).last().click();
  await page.waitForTimeout(400);
  const restoredLine = await page.locator('main p.text-small').filter({ hasText: 'کسب‌وکار در' }).innerText();
  assert(restoredLine.includes('۵ کسب‌وکار') || !restoredLine.includes('۰'), `${theme} clear all from empty state restores results (${restoredLine})`);

  // Test onlineOnly (4 of 5) and openNow (4 of 5) and deposit (2) and sorting
  const runQuickFilter = async (picker, expected, tag) => {
    await page.getByRole('button', { name: /فیلترها/ }).click();
    await page.waitForTimeout(280);
    await picker(dialog);
    await page.waitForTimeout(220);
    const c = await countInBtn();
    const btn = dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ });
    if ((await btn.count()) === 0) {
      // zero label fallback if text differs
    }
    await page.getByRole('button', { name: /^مشاهده [۰-۹]+ کسب‌وکار/ }).last().click().catch(async () => {
      await btn.first().click();
    });
    await page.waitForTimeout(350);
    const line = await page.locator('main p.text-small').filter({ hasText: 'کسب‌وکار در' }).innerText();
    const pers = (s) => Number(String(s).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).match(/\d+/)[0]);
    assert(c === expected && pers(line) === expected, `${theme} ${tag}: expected ${expected}, got count=${c} & "${line}"`);
    await page.locator('main').getByRole('button', { name: 'پاک کردن همه' }).last().click().catch(async () => {});
    await page.waitForTimeout(250);
  };

  await runQuickFilter(async (d) => {
    await d.getByRole('switch', { name: 'فقط رزرو آنلاین' }).click();
  }, 4, 'online booking only');
  await runQuickFilter(async (d) => {
    await d.getByRole('switch', { name: 'فقط کسب‌وکارهای باز' }).click();
  }, 4, 'open now only');
  await runQuickFilter(async (d) => {
    await d.getByRole('button', { name: 'نیاز به بیعانه', exact: true }).click();
  }, 2, 'deposit required');
  await runQuickFilter(async (d) => {
    await d.getByRole('button', { name: '۴٫۸ به بالا', exact: true }).click();
  }, 3, 'min rating 4.8');
  await runQuickFilter(async (d) => {
    await d.getByRole('button', { name: 'تا ۲ کیلومتر', exact: true }).click();
  }, 2, 'distance <= 2km');

  // Sorting cheapest + availability today + city & neighborhood + price input
  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.waitForTimeout(300);
  await dialog.getByRole('button', { name: 'ارزان‌ترین', exact: true }).click();
  await page.waitForTimeout(150);
  await dialog.getByRole('button', { name: 'امروز', exact: true }).click();
  await page.waitForTimeout(250);
  const todayC = await countInBtn();
  await dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ }).click();
  await page.waitForTimeout(400);
  const cardNames = await page.locator('main ul.grid-cols-2 h3, main ul.grid-cols-2').first().innerText();
  pass(`${theme} cheapest + available today count=${todayC}`);
  // Reset all cleanly via sheet footer clear all + apply
  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.waitForTimeout(250);
  await dialog.getByRole('button', { name: 'پاک کردن همه' }).click();
  await page.waitForTimeout(150);
  await dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ }).click();
  await page.waitForTimeout(350);

  // Price preset test (600k to 1M: آریا(650k,900k), اسپرت لایف(750k), پارس(950k) => 3)
  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.waitForTimeout(300);
  await dialog.getByRole('button', { name: '۶۰۰ هزار تا ۱ میلیون', exact: true }).click();
  await page.waitForTimeout(200);
  const priceC = await countInBtn();
  assert(priceC === 3, `${theme} price preset 600k-1M count = 3 (got ${priceC})`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // City & neighborhood filter works on data: change city to شیراز -> 3 businesses
  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.waitForTimeout(300);
  await dialog.locator('select[aria-label="شهر"]').selectOption('city-shiraz');
  await page.waitForTimeout(150);
  const shirazCount = await countInBtn();
  assert(shirazCount === 3, `${theme} city filter شیراز shows 3 businesses (got ${shirazCount})`);
  const nbOpts = await dialog.locator('select[aria-label="محله"] option').allTextContents();
  assert(nbOpts.length >= 2, `${theme} neighborhood select updates options for شیراز (${nbOpts.join('/')})`);
  await dialog.locator('button').filter({ hasText: /^مشاهده [۰-۹]+ کسب‌وکار$/ }).click();
  await page.waitForTimeout(350);
  assert(await page.getByRole('button', { name: 'حذف فیلتر شیراز' }).isVisible(), `${theme} city filter appears as removable chip`);
  await page.screenshot({ path: `${R}/v-search-filters-${theme}.png` });

  // Other tab screens sticky headers
  await page.locator('nav').getByRole('button', { name: 'نوبت‌های من', exact: true }).click();
  await page.waitForTimeout(500);
  await searchHeaderCheck('MyAppointments');
  await page.locator('nav').getByRole('button', { name: 'علاقه‌مندی‌ها', exact: true }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => { const h = document.querySelector('main > header'); }); const fPos = await page.evaluate(() => { const h = document.querySelector('main > header'); return [getComputedStyle(h).position, h.getBoundingClientRect().top]; }); assert(fPos[0] === 'sticky', `${theme} Favorites uses shared sticky header`);

  // 4. Sectioned Profile
  await page.locator('nav').getByRole('button', { name: 'پروفایل', exact: true }).click();
  await page.waitForTimeout(600);
  await searchHeaderCheck('Profile');
  const profText = await page.locator('main').innerText();
  const rowLabels = ['نوبت‌های من', 'نشان‌شده‌ها', 'نظرات من', 'آدرس و موقعیت', 'رمز عبور', 'اعلان‌ها', 'تم', 'پشتیبانی', 'درباره سر وقت'];
  assert(rowLabels.every(l => profText.includes(l)), `${theme} all 9 profile rows present`);
  assert(profText.includes('فعالیت') && profText.includes('حساب') && profText.includes('برنامه'), `${theme} profile section titles present`);
  const cardCount = await page.locator('main > div.rounded-lg, main section.rounded-lg').count();
  await page.screenshot({ path: `${R}/v-profile-top-${theme}.png` });
  // full page screenshot for profile sections
  await page.screenshot({ path: `${R}/v-profile-full-${theme}.png`, fullPage: true });

  // Row 1: نوبت‌های من -> opens appointments screen
  await page.locator('main button').filter({ hasText: /^نوبت‌های من/ }).first().click();
  await page.waitForTimeout(500);
  assert((await page.locator('main h1').innerText()).includes('نوبت‌های من'), `${theme} profile row opens نوبت‌های من screen`);
  await page.locator('nav').getByRole('button', { name: 'پروفایل', exact: true }).click();
  await page.waitForTimeout(450);

  // Row 2: نشان‌شده‌ها -> favorites tab
  await page.locator('main button').filter({ hasText: /^نشان‌شده‌ها/ }).first().click();
  await page.waitForTimeout(500);
  assert(await page.locator('main h1').isVisible(), `${theme} profile row opens نشان‌شده‌ها screen`);
  await page.locator('nav').getByRole('button', { name: 'پروفایل', exact: true }).click();
  await page.waitForTimeout(450);

  // Row 3: نظرات من -> sheet with reviews, open business
  await page.locator('main button').filter({ hasText: /^نظرات من/ }).first().click();
  await page.waitForTimeout(350);
  assert(await page.getByRole('dialog').isVisible(), `${theme} نظرات من sheet opens`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);

  // Row 4: آدرس و موقعیت -> sheet saves location
  await page.locator('main button').filter({ hasText: /^آدرس و موقعیت/ }).first().click();
  await page.waitForTimeout(350);
  const addrSheet = page.getByRole('dialog');
  await addrSheet.locator('input').first().fill('تهران، خیابان کریمخان، پلاک ۱۲');
  await addrSheet.locator('button[type=submit]').click();
  await page.waitForTimeout(600);
  assert((await page.getByRole('dialog').count()) === 0, `${theme} address sheet saves and closes`);

  // Row 5: رمز عبور -> sheet sets password
  await page.locator('main button').filter({ hasText: /^رمز عبور/ }).first().click();
  await page.waitForTimeout(350);
  const pwDialog = page.getByRole('dialog');
  await pwDialog.locator('input[type="password"]').fill('123456');
  await pwDialog.getByRole('button', { name: 'ثبت رمز عبور' }).click();
  await page.waitForTimeout(400);
  const pwRowText = await page.locator('main button').filter({ hasText: /^رمز عبور/ }).first().innerText();
  assert(pwRowText.includes('فعال'), `${theme} password saved and reflected on row`);

  // Row 6: اعلان‌ها -> sheet toggles notifications + opens list
  await page.locator('main button').filter({ hasText: /^اعلان‌ها/ }).first().click();
  await page.waitForTimeout(350);
  const ntDialog = page.getByRole('dialog');
  await ntDialog.getByRole('switch').click();
  await page.waitForTimeout(200);
  await ntDialog.getByRole('button', { name: 'مشاهده همه اعلان‌ها' }).click();
  await page.waitForTimeout(500);
  assert(await page.getByRole('button', { name: 'بازگشت' }).isVisible(), `${theme} notifications row opens notifications screen`);
  await page.getByRole('button', { name: 'بازگشت' }).first().click();
  await page.waitForTimeout(450);

  // Row 7: تم -> opens theme picker and switches theme, then switches back for current loop theme
  await page.locator('main button').filter({ hasText: /^تم/ }).first().click();
  await page.waitForTimeout(350);
  const thDialog = page.getByRole('dialog');
  await thDialog.getByRole('button', { name: theme === 'light' ? /تیره/ : /روشن/ }).click();
  await page.waitForTimeout(500);
  const newTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  assert(newTheme === (theme === 'light' ? 'dark' : 'light'), `${theme} theme row works and changes theme to ${newTheme}`);
  await page.screenshot({ path: `${R}/v-profile-opposite-${newTheme}.png` });
  // switch back via header/theme control using localStorage for next screenshot
  await page.evaluate((t) => localStorage.setItem('sarvaght_theme', t), theme);
  await page.goto(URL);
  await page.waitForTimeout(400);
  // ensure still customer on profile
  await page.evaluate((t) => localStorage.setItem('sarvaght_theme', t), theme);

  // Manage panel sticky header
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('sarvaght_db_v1'));
    db.currentUserId = 'user-negar';
    localStorage.setItem('sarvaght_db_v1', JSON.stringify(db));
  });
  await page.goto(URL);
  await page.reload();
  await page.waitForTimeout(700);
  assert((await page.locator('main > header').count()) === 1, `${theme} manage uses shared PageHeader`);
  await page.evaluate(() => window.scrollTo(0, 280));
  await page.waitForTimeout(400);
  const mng = await page.evaluate(() => {
    const h = document.querySelector('main > header');
    return { top: h.getBoundingClientRect().top, pos: getComputedStyle(h).position, op: Number(getComputedStyle(h.querySelector('.backdrop-blur-glass')).opacity), blur: getComputedStyle(h.querySelector('.backdrop-blur-glass')).backdropFilter };
  });
  assert(mng.top === 0 && mng.pos === 'sticky' && mng.op === 1 && mng.blur.includes('20px'), `${theme} manage sticky glass on scroll`);
  await page.screenshot({ path: `${R}/v-manage-scroll-${theme}.png` });

  assert(errors.length === 0, `${theme} no page/console errors (${errors.join(' | ')})`);
  await ctx.close();
}
await b.close();
console.log('SUMMARY FAILS:', log.filter(x => x.startsWith('FAIL')).length);
