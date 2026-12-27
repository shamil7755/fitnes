// Проверка показа упражнения в собранном приложении (npx vite build && npx vite preview --port 5181):
//   node scripts/moves/check-app.mjs <папка снимков> [тема] [webkit|chrome] [раздел] [упражнение] [сколько раз открыть подряд]
// Картинка в списке, окно «?», пауза, «Медленно», ракурсы, закрытие, 14 открытий подряд. webkit — движок Safari.
// Проверки разных упражнений можно запускать одновременно.
//   node scripts/moves/check-app.mjs --many <список.json>: много упражнений одной темы подряд в одном браузере — так быстрее, проверки те же.
//   В списке — [{ dir, theme, engine, group, name, times }]; протокол каждого — <dir>/log.txt. Сбой на одном остальных не останавливает.
import { chromium, webkit } from 'playwright';
import { turn } from './lib/queue.mjs';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [, , first, theme1 = 'night', engine1 = 'chrome', group1 = 'Грудь', name1 = 'Жим штанги лёжа', times1 = 14] = process.argv;
const many = first === '--many', LIST = many ? JSON.parse(readFileSync(theme1, 'utf8')) : [{ dir: first, theme: theme1, engine: engine1, group: group1, name: name1, times: times1 }];
const { theme, engine } = LIST[0], safari = engine === 'webkit';
if (LIST.some((l) => l.theme !== theme || l.engine !== engine)) throw new Error('в одном браузере — одна тема');
await turn('check');
const b = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
// fitnes.tour: обучение нового человека уже показано — само не откроется и не закроет экран
await ctx.addInitScript((t) => { localStorage.setItem('fitnes.settings', JSON.stringify({ theme: t })); localStorage.setItem('fitnes.tour', '{"auto":false}'); }, theme);

/** Все проверки одного упражнения. */
async function check({ dir: OUT, group, name, times = 14 }, say) {
const console = { log: (...a) => say(a.join(' ')) };
mkdirSync(OUT, { recursive: true });
const p = await ctx.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('Service Worker') && errors.push(m.text().slice(0, 300)));
try {
// Safari на компьютере долго раскладывает весь каталог, поэтому ему — только упражнения этого раздела с картинками и пара без них.
if (safari) {
  const texts = readdirSync('src/body/moves').filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`src/body/moves/${f}`, 'utf8')).join('\n');
  const ids = [...texts.matchAll(/^ {2}(\d+): \{/gm)].map((m) => +m[1]), all = JSON.parse(readFileSync('src/data/exercises.json', 'utf8'));
  const own = new RegExp(`id: '(\\w+)', name: '${group.replace(/[()]/g, '\\$&')}'`).exec(readFileSync('src/data/catalog.ts', 'utf8') + readFileSync('src/data/extra.ts', 'utf8'))[1];
  // проверяемое упражнение нужно всегда: двойник (same.ts) показывает чужую анимацию и своей строки в текстах не имеет
  const some = [...all.filter((r) => ids.includes(r[0]) || r[1] === name), ...all.filter((r) => r[2][0] === own && !ids.includes(r[0]) && r[1] !== name).slice(0, 2)];
  await p.route('**/assets/exercises-*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `var e=${JSON.stringify(some)};export{e as default};` }));
}
await p.goto(process.env.FITNES_URL ?? 'http://localhost:5181/');
await p.waitForTimeout(900);
const shot = (n) => p.screenshot({ path: `${OUT}/${theme}-${n}.png` });
console.log(`— ${name}, тема ${theme}, ${engine}`);
const ok = (name, v) => console.log(v ? 'ДА ' : 'НЕТ', name);
await p.locator('nav.tabbar >> text=Упражнения').click();
await p.locator(`button.item >> text=${group}`).first().click();
// в строке списка под названием ещё снаряд, поэтому сравниваем только само название
const PIC = '.ex-pic img:not(.group-pic)'; // у остальных — фигура с группой мышц
const row = p.locator(`xpath=//button[contains(@class,"item")][span[contains(@class,"grow")]/text()="${name}"]`).first();
await p.locator('button.item .ex-pic').first().waitFor({ timeout: 20000 }).catch(() => {}); // каталог может раскладываться несколько секунд
// Сразу видны только первые 60 упражнений раздела, остальные — через поиск. При первом запуске каталог ещё раскладывается:
// строка может сначала попасть в первые 60, а потом уйти ниже, — поэтому она должна продержаться на месте две секунды.
const search = p.locator('input[type=search]').first(), seen = async () => await row.locator(PIC).count() === 1;
for (let i = 0, still = 0; i < 60 && still < 4; i++) {
  still = await seen() ? still + 1 : 0;
  if (!still && i > 5 && await search.inputValue() !== name) await search.fill(name);
  await p.waitForTimeout(500);
}
const find = async () => { if (!await seen() && await search.inputValue() !== name) { await search.fill(name); await row.locator(PIC).waitFor({ timeout: 20000 }).catch(() => {}); } };
await find();
await p.waitForTimeout(900);
await find(); // на занятом компьютере каталог раскладывается дольше, и строка уходит из первых шестидесяти уже после двух секунд
await shot('1-list');
ok('картинки в списке загрузились', await p.evaluate(() => { const all = [...document.querySelectorAll('.ex-pic img')]; return all.length > 0 && all.every((i) => i.complete && i.naturalWidth === (i.className ? 288 : i.src.includes('/stills/') ? 800 : 600)); }));
ok('у этого упражнения есть картинка', await row.locator(PIC).count() === 1);
await row.click();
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
await p.locator('.move-keys button.wide').click();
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
for (let i = 0; i < times; i++) { await p.locator('[aria-label="Как выполнять"]').click(); await p.waitForSelector('.move.ok'); if (i === times - 1) { await p.waitForTimeout(300); await shot('7-again'); } await p.locator('.popup-x').click(); }
ok(`${times} открытий подряд`, await p.locator('.popup').count() === 0);
// обычное окно без анимации работает как раньше
await p.locator('.bar button').first().click();
await p.waitForTimeout(400);
await p.locator('button.item:has(.ex-pic .group-pic)').first().click({ timeout: 4000 }).then(async () => {
  await p.locator('[aria-label="Как выполнять"]').click();
  await p.waitForTimeout(400);
  await shot('8-other');
  ok('у других упражнений прежнее окно', await p.locator('.popup .popup-timer').count() === 1);
  await p.locator('.popup .muted').first().click();
  await p.waitForTimeout(150);
  ok('и закрывается нажатием в любом месте', await p.locator('.popup').count() === 0);
}, () => console.log('--- других упражнений в этой сборке нет'));
console.log(errors.length ? 'ОШИБКИ: ' + errors.join(' | ') : 'Ошибок в консоли нет');
} finally { await p.close().catch(() => {}); }
}

for (const l of LIST) {
  const lines = [], say = (t) => { lines.push(t); if (!many) console.log(t); };
  try { await check(l, say); } catch (e) { say(`СБОЙ ${e.message.slice(0, 300)}`); if (!many) throw e; }
  if (many) { mkdirSync(l.dir, { recursive: true }); writeFileSync(`${l.dir}/log.txt`, lines.join('\n')); console.log(l.dir); }
}
await b.close();
