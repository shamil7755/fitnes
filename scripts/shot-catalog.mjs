// Проверка каталога упражнений: node scripts/shot-catalog.mjs [адрес]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const URL = process.argv[2] ?? 'http://localhost:5181/';
mkdirSync('.shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const t0 = Date.now();
await page.addInitScript(() => localStorage.setItem('fitnes.tour', '{"auto":false}')); // обучение нового человека само не откроется
await page.goto(URL);
await page.locator('nav.tabbar >> text=Упражнения').click();
await page.waitForFunction(() => /\d{4}/.test(document.querySelector('.item .faint')?.textContent ?? ''), null, { timeout: 15000 });
console.log('каталог загружен за', Date.now() - t0, 'мс; всего:', await page.locator('.item .faint').first().textContent());
await page.waitForTimeout(300);
await page.screenshot({ path: '.shots/c1-groups.png' });
await page.locator('button.item >> text=Бицепс').first().click();
await page.waitForTimeout(400);
await page.screenshot({ path: '.shots/c2-biceps.png' });
await page.fill('[aria-label="Поиск упражнения"]', 'молот');
await page.waitForTimeout(300);
console.log('поиск «молот»:', await page.locator('.list .item').count());
await page.screenshot({ path: '.shots/c3-search.png' });
await page.locator('.list .item').first().click();
await page.locator('[aria-label="Как выполнять"]').click();
await page.waitForTimeout(300);
await page.screenshot({ path: '.shots/c4-howto.png' });
const t1 = Date.now();
await page.locator('nav.tabbar >> text=Упражнения').click();
await page.locator('nav.tabbar >> text=Упражнения').click();
await page.locator('button.item >> text=Все упражнения').click();
await page.waitForSelector('.list .item');
console.log('«Все упражнения» открылись за', Date.now() - t1, 'мс');
console.log(errors.length ? 'Ошибки:\n' + errors.join('\n') : 'Ошибок нет');
await browser.close();
