import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';
const URL = 'file:///home/user/sandbox/dist/index.html';
const R = '/home/user/sandbox/.shots';
const b = await chromium.launch();
const out = [];
const assert = (c, m) => { out.push(`${c ? 'PASS' : 'FAIL'} ${m}`); };

const pers = (s) => {
  const m = String(s).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).match(/\d+/);
  return m ? Number(m[0]) : -1;
};

for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('sarvaght_theme', t); }, theme);
  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
  await page.getByRole('button', { name: 'مشتری', exact: true }).click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${R}/f-home-top-${theme}.png` });

  // Business top transparent over cover and scrolled glass
  await page.getByRole('button', { name: 'سالن زیبایی آریا' }).first().click();
  await page.waitForTimeout(650);
  await page.screenshot({ path: `${R}/f-biz-top-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.waitForTimeout(420);
  await page.screenshot({ path: `${R}/f-biz-glass-${theme}.png` });
  await page.getByRole('button', { name: 'بازگشت' }).first().click();
  await page.waitForTimeout(500);

  await page.locator('nav').getByRole('button', { name: 'جستجو', exact: true }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${R}/f-search-base-${theme}.png` });

  const openSheet = async () => {
    await page.locator('main').getByRole('button', { name: /^فیلترها/ }).first().click();
    await page.waitForTimeout(300);
    return page.getByRole('dialog');
  };
  const applyCount = async (d) => pers(await d.locator('button').filter({ hasText: /مشاهده [۰-۹]+ کسب‌وکار/ }).innerText());
  const clickApply = async (d) => {
    await d.locator('button').filter({ hasText: /مشاهده [۰-۹]+ کسب‌وکار/ }).click();
    await page.waitForTimeout(380);
  };
  const clearAllViaUI = async () => {
    const d = await openSheet();
    await d.locator('button').filter({ hasText: 'پاک کردن همه' }).click();
    await page.waitForTimeout(120);
    await clickApply(d);
  };

  // Sheet visual capture (scrolled top) and bottom half
  let d = await openSheet();
  await page.screenshot({ path: `${R}/f-sheet-top-${theme}.png` });
  await d.locator('.overflow-y-auto').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${R}/f-sheet-bottom-${theme}.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);

  // Neighborhood میدان انقلاب = آریا (1)
  d = await openSheet();
  await d.locator('select[aria-label="محله"]').selectOption('nb-enghelab');
  await page.waitForTimeout(200);
  assert((await applyCount(d)) === 1, `${theme} neighborhood میدان انقلاب filters to 1 business`);
  await clickApply(d);
  assert(await page.getByRole('button', { name: 'حذف فیلتر میدان انقلاب' }).isVisible(), `${theme} neighborhood chip removable visible`);
  await clearAllViaUI();

  // Custom price max input 550000 -> اسپرت لایف(450k) + نگین(550k) = 2
  d = await openSheet();
  await d.locator('input[aria-label="تا قیمت"]').fill('۵۵۰۰۰۰');
  await page.waitForTimeout(200);
  assert((await applyCount(d)) === 2, `${theme} custom max price 550000 gives 2 businesses`);
  await clickApply(d);
  assert(await page.getByRole('button', { name: 'حذف فیلتر' }).count() >= 1, `${theme} price input filter creates removable chip`);
  await page.screenshot({ path: `${R}/f-search-chip-${theme}.png` });
  await clearAllViaUI();

  // Availability: امروز gives >0, then Friday (جمعه ۲۱ آذر) gives 0
  d = await openSheet();
  await d.getByRole('button', { name: 'امروز', exact: true }).click();
  await page.waitForTimeout(250);
  const todayAvail = await applyCount(d);
  assert(todayAvail >= 1, `${theme} availability امروز returns businesses (${todayAvail})`);
  await d.getByRole('button', { name: 'تاریخ انتخابی', exact: true }).click();
  await page.waitForTimeout(200);
  await d.getByRole('button', { name: '۲۱ آذر', exact: true }).click();
  await page.waitForTimeout(250);
  assert((await applyCount(d)) === 0, `${theme} availability on closed Friday ۲۱ آذر returns 0`);
  await clickApply(d);
  assert(await page.getByText('کسب‌وکاری با این فیلترها پیدا نشد').isVisible(), `${theme} availability no-results shows with clear all`);
  await clearAllViaUI();

  // Sorting order check: cheapest puts اسپرت لایف (450k) first
  d = await openSheet();
  await d.getByRole('button', { name: 'ارزان‌ترین', exact: true }).click();
  await page.waitForTimeout(150);
  await clickApply(d);
  const firstCardTitle = await page.locator('main ul.grid-cols-2 > li').first().innerText();
  assert(firstCardTitle.includes('باشگاه اسپرت لایف'), `${theme} cheapest sort puts اسپرت لایف first (${firstCardTitle.slice(0, 40)})`);
  await clearAllViaUI();

  // Profile full main screenshot and working extra rows
  await page.locator('nav').getByRole('button', { name: 'پروفایل', exact: true }).click();
  await page.waitForTimeout(550);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.locator('main').screenshot({ path: `${R}/f-profile-main-${theme}.png` });
  await page.locator('main > div.rounded-lg').first().screenshot().catch(() => {});
  // Business button at bottom check visible + logout visible
  const bottomTxt = await page.locator('main').innerText();
  assert(bottomTxt.includes('پنل کسب‌وکار') || bottomTxt.includes('کسب‌وکار جدید') || bottomTxt.includes('پنل مدیریت کسب‌وکار'), `${theme} profile has business panel entry separated`);
  assert(bottomTxt.includes('خروج از حساب کاربری'), `${theme} profile has separated logout`);

  // Support & About sheets screenshots + functional checks
  await page.locator('main button').filter({ hasText: /^پشتیبانی/ }).first().click();
  await page.waitForTimeout(350);
  assert(await page.getByText('ساعات پاسخگویی').isVisible(), `${theme} support sheet opens`);
  await page.screenshot({ path: `${R}/f-support-${theme}.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.locator('main button').filter({ hasText: /^درباره سر وقت/ }).first().click();
  await page.waitForTimeout(350);
  assert(await page.getByText('نسخه ۱٫۰٫۰').isVisible(), `${theme} about sheet opens`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  await ctx.close();
}
await b.close();
console.log(out.join('\n'));
console.log('FAILS:', out.filter(x => x.startsWith('FAIL')).length);
