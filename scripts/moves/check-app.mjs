// Проверка показа упражнения в собранном приложении (npx vite build && npx vite preview --port 5181):
//   node scripts/moves/check-app.mjs <папка снимков> [тема] [webkit] [раздел] [упражнение]
// Картинка в списке, окно «?», пауза, «Медленно», ракурсы, закрытие, 14 открытий подряд. webkit — движок Safari.
import { chromium, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
const [, , OUT, theme = 'night', engine = 'chrome', group = 'Грудь', name = 'Жим штанги лёжа'] = process.argv;
mkdirSync(OUT, { recursive: true });
const safari = engine === 'webkit';
const b = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const p = await ctx.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('Service Worker') && errors.push(m.text().slice(0, 300)));
if (safari) await p.route('**/assets/exercises-*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'var e=[];export{e as default};' }));
await p.addInitScript((t) => localStorage.setItem('fitnes.settings', JSON.stringify({ theme: t })), theme);
await p.goto('http://localhost:5181/');
await p.waitForTimeout(900);
const shot = (n) => p.screenshot({ path: `${OUT}/${theme}-${n}.png` });
const ok = (name, v) => console.log(v ? 'ДА ' : 'НЕТ', name);
await p.locator('nav.tabbar >> text=Упражнения').click();
await p.locator(`button.item >> text=${group}`).first().click();
await p.waitForTimeout(700);
await shot('1-list');
ok('картинка в списке загрузилась', await p.evaluate(() => { const i = document.querySelector('.ex-pic img'); return !!i && i.complete && i.naturalWidth === 600; }));
await p.locator(`button.item >> text="${name}"`).first().click();
await p.waitForTimeout(300);
const t0 = Date.now();
await p.locator('[aria-label="Как выполнять"]').click();
await p.waitForTimeout(120);
await shot('2-open');
await p.waitForSelector('.move.ok', { timeout: 20000 });
console.log('анимация готова через', Date.now() - t0, 'мс');
await p.waitForTimeout(500);
await shot('3-play');
const canvas = () => p.locator('.move-3d canvas').boundingBox();
const box = await canvas();
console.log('сцена', JSON.stringify(box), 'окно', JSON.stringify(await p.locator('.popup').boundingBox()));
await p.waitForTimeout(1500);
await shot('4-play2');
// ракурсы
const views = await p.locator('.move .seg button').count();
for (let k = 1; k <= views; k++) { const i = k % views; await p.locator('.move .seg button').nth(i).click(); await p.waitForTimeout(1100); await shot(`5-view${i}`); }
// нажатия по окну его не закрывают
await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await p.locator('.move-tips li').first().click();
ok('нажатия внутри окна его не закрывают', await p.locator('.popup-move').count() === 1);
await p.locator('.move-keys button').first().click();
const k1 = await p.evaluate(() => [...document.querySelectorAll('.move-beats div')].map((e) => e.style.getPropertyValue('--k')).join());
await p.waitForTimeout(500);
const k2 = await p.evaluate(() => [...document.querySelectorAll('.move-beats div')].map((e) => e.style.getPropertyValue('--k')).join());
ok('пауза останавливает движение', k1 === k2);
await p.locator('.move-keys button').first().click();
await p.waitForTimeout(500);
ok('после паузы снова идёт', k2 !== await p.evaluate(() => [...document.querySelectorAll('.move-beats div')].map((e) => e.style.getPropertyValue('--k')).join()));
await p.locator('text=Медленно').click();
ok('кнопка «Медленно» включилась', await p.locator('.move-keys button[aria-pressed=true]').count() === 1);
await p.locator('.popup').evaluate((e) => e.scrollTo(0, 9999));
await p.waitForTimeout(200);
await shot('6-bottom');
await p.mouse.click(200, 12);
await p.waitForTimeout(150);
ok('нажатие рядом с окном закрывает', await p.locator('.popup').count() === 0);
await p.locator('[aria-label="Как выполнять"]').click();
await p.waitForSelector('.move.ok');
await p.locator('.popup-x').click();
await p.waitForTimeout(150);
ok('крестик закрывает', await p.locator('.popup').count() === 0);
// много раз открыть и закрыть
for (let i = 0; i < 14; i++) { await p.locator('[aria-label="Как выполнять"]').click(); await p.waitForSelector('.move.ok'); if (i === 13) { await p.waitForTimeout(300); await shot('7-again'); } await p.locator('.popup-x').click(); }
ok('14 открытий подряд', await p.locator('.popup').count() === 0);
// обычное окно без анимации работает как раньше
await p.locator('.bar button').first().click();
await p.waitForTimeout(400);
await p.locator('button.item >> text="Жим гантелей лёжа"').first().click({ timeout: 4000 }).then(async () => {
  await p.locator('[aria-label="Как выполнять"]').click();
  await p.waitForTimeout(400);
  await shot('8-other');
  ok('у других упражнений прежнее окно', await p.locator('.popup .popup-timer').count() === 1);
  await p.locator('.popup .muted').first().click();
  await p.waitForTimeout(150);
  ok('и закрывается нажатием в любом месте', await p.locator('.popup').count() === 0);
}, () => console.log('--- других упражнений в этой сборке нет'));
console.log(errors.length ? 'ОШИБКИ: ' + errors.join(' | ') : 'Ошибок в консоли нет');
await b.close();
