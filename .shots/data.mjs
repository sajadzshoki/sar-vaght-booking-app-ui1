import path from 'node:path';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';
const b = await chromium.launch();
const p = await b.newPage();
await p.goto('file://' + path.resolve('dist/index.html'));
await p.getByRole('button', { name: 'باز کردن پنل توسعه' }).click();
await p.getByRole('button', { name: 'مشتری', exact: true }).click();
await p.waitForTimeout(200);
const db = await p.evaluate(() => JSON.parse(localStorage.getItem('sarvaght_db_v1')));
const byCity = {};
for (const b of db.businesses) {
  const prices = db.services.filter(s => s.businessId === b.id && s.active).map(s => s.price);
  (byCity[b.cityId] ||= []).push({ id: b.id, name: b.name, cat: b.categoryId, km: b.distanceKm, r: b.baseRating, n: b.baseReviewCount, pay: b.paymentPolicy, dep: b.depositPercent, st: b.status, min: Math.min(...prices), max: Math.max(...prices), am: b.amenities });
}
console.log(JSON.stringify(byCity, null, 1));
await b.close();
