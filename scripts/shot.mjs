// Скриншоты основных экранов в размере iPhone: node scripts/shot.mjs [адрес]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const URL = process.argv[2] ?? 'http://localhost:5181/';
mkdirSync('.shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = (n) => page.screenshot({ path: `.shots/${n}.png` });
const wheel = async (label, i) => {
  await page.locator(`[role=spinbutton][aria-label^="${label}"]`).first().evaluate((el, i) => { el.scrollTop = i * 40; el.dispatchEvent(new Event('scroll')); }, i);
  await page.waitForTimeout(120);
};
const tap = (sel) => page.locator(sel).first().click({ timeout: 10000 });

await page.addInitScript(() => localStorage.setItem('fitnes.tour', '{"auto":false}')); // обучение нового человека само не откроется
await page.goto(URL);
await page.waitForTimeout(800);
await shot('01-home-empty');

await tap('nav.tabbar >> text=Упражнения');
await shot('02-groups');
await tap('button.item >> text=Грудь');
await shot('03-group');
await tap('button.item >> text=Жим штанги лёжа');
for (const [r, w, c] of [['12', '40', 'разминка'], ['10', '60', ''], ['8', '70', 'тяжело']]) {
  await wheel('Повторения', Number(r) - 1);
  await wheel('Вес: кг', Number(w));
  await page.fill('[aria-label="Комментарий"]', c);
  await tap('[aria-label="Записать подход"]');
}
await page.waitForTimeout(300);
await shot('04-exercise-log');

await tap('nav.tabbar >> text=Главная');
await page.waitForTimeout(300);
await shot('05-home');

await tap('nav.tabbar >> text=Тренировки');
await shot('06-programs');
await tap('button.item >> text=Всё тело');
await tap('button.item >> text=День А');
await shot('07-day');

await tap('nav.tabbar >> text=Результаты');
await shot('08-calendar');
await tap('.cal button:has(.dot:not(.none))');
await page.waitForTimeout(300);
await shot('09-day-result');
await page.evaluate(() => document.querySelector('.screen')?.scrollTo(0, 2000));
await shot('10-day-result-bottom');

await tap('nav.tabbar >> text=Ещё');
await shot('11-more');
await tap('button.item >> text=Замеры тела');
await tap('button.item >> text=Вес тела');
for (const [d, v] of [['2026-11-01', '82'], ['2026-11-15', '80.5'], ['2026-12-01', '79']]) {
  await page.fill('[aria-label="Дата"]', d);
  await wheel('Значение: кг', Math.floor(Number(v)) - 25);
  await wheel('Значение: г', Math.round((Number(v) % 1) * 10));
  await page.waitForTimeout(150);
  await tap('[aria-label="Записать замер"]');
}
await page.waitForTimeout(300);
await shot('12-measure');
await tap('nav.tabbar >> text=Ещё');
await tap('nav.tabbar >> text=Ещё');
await tap('button.item >> text=Таймер');
await shot('13-timer');
await tap('nav.tabbar >> text=Ещё');
await tap('nav.tabbar >> text=Ещё');
await tap('button.item >> text=Настройки');
await shot('14-settings');

console.log(errors.length ? 'Ошибки:\n' + errors.join('\n') : 'Ошибок в консоли нет');
await browser.close();
