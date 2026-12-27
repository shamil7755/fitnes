// «Собрать программу» в браузере: node scripts/build-app.mjs <адрес> <папка> [chrome|webkit]
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';
const [url, out, engine = 'chrome'] = process.argv.slice(2), bad = [];
fs.mkdirSync(out, { recursive: true });
const b = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage();
p.setDefaultTimeout(15000);
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await p.addInitScript(() => localStorage.setItem('fitnes.tour', '{"auto":false}'));
const must = (ok, t) => { console.log(ok ? 'ДА ' : 'НЕТ', t); ok || bad.push(t); };
const wait = (n = 350) => p.waitForTimeout(n), btn = (t) => p.locator('button:visible', { hasText: t }).first(), chip = (t) => p.locator('.chip:visible', { hasText: t }).first().tap();
const q = () => p.locator('.build-q:visible').innerText(), foot = p.locator('.build-foot:visible button'), next = async () => { await foot.tap(); await wait(); }, back = async () => { await p.locator('button[aria-label="Назад"]:visible').tap(); await wait(); };
let k = 0; const shot = (n, fullPage = false) => p.screenshot({ path: `${out}/${engine}-${String(++k).padStart(2, '0')}-${n}.png`, fullPage });
const row = (i) => p.locator('.pick-main:visible').nth(i), rows = () => p.locator('.pick-main:visible').count(), names = () => p.locator('.pick-main:visible .grow').allInnerTexts();
const open = async () => { await p.locator('nav.tabbar >> text=Тренировки').tap(); await wait(); };
await p.goto(url); await p.locator('nav.tabbar').waitFor(); await p.waitForFunction(() => localStorage.getItem('fitnes.catalog'), null, { timeout: 90000 }); await wait(1500);

// Дома, фулбоди: просили одно упражнение, отметили три
await open(); await shot('programs'); await btn('Собрать программу').tap(); await wait(); must(await q() === 'Где вы тренируетесь?' && await foot.isDisabled(), 'первый вопрос — где; без ответа дальше нельзя'); await shot('where');
await btn('Дома').tap(); await next(); must(await q() === 'Что есть дома?', 'второй — что есть дома'); must(await p.locator('.chip:visible[aria-pressed=true]').count() === 0, 'дома ничего не отмечено заранее');
for (const t of ['Бутылки с водой', 'Рюкзак', 'Стул', 'Диван', 'Эспандер с ручками', 'Коврик']) await chip(t); await shot('home-kit'); await next();
await btn('Набрать мышцы').tap(); await shot('goal'); await next(); await btn('Начинающий').tap(); await shot('level'); await next();
await btn('Всё тело').tap(); await wait(); must(await p.locator('.build-muscles button[aria-pressed=true]:visible').count() === 9, 'всё тело — 9 мышц'); await shot('muscles');
for (const t of ['Икры', 'Плечи', 'Трицепс', 'Грудь', 'Спина', 'Пресс']) await p.locator('.build-muscles button:visible', { hasText: t }).tap();
must(/мышц: 3/.test(await foot.innerText()), 'свой набор: квадрицепс, бицепс бедра и бицепс'); await next(); await shot('split'); must(await p.locator('[role=radio]:visible').count() === 3, 'мышц три — сплит не больше трёх дней'); await btn('Все мышцы за одну').tap(); await next();
must(await p.locator('[aria-label="Подходов"]:visible .chip[aria-pressed=true]').innerText() === '2', 'начинающему — 2 подхода'); await shot('volume');
await p.locator('input[aria-label="Повторений: своё число"]:visible').fill('13'); await p.locator('input[aria-label="Подходов: своё число"]:visible').fill('7'); await p.keyboard.press('Enter'); await wait(); await shot('volume-own');
await next(); must(await q() === 'Упражнения на квадрицепс' && await rows() === 10, `квадрицепс: топ-${await rows()}`); await shot('pick');
let list = await names(); must(!list.some((n) => /штанг|тренаж|гир/i.test(n)), 'дома нет штанги и тренажёров'); must(list.some((n) => /вместо гантелей/.test(n)), 'видно, чем заменить гантели');
for (const i of [0, 1, 4]) await row(i).tap(); await wait(); must(/разных тренировок: 3/.test(await foot.innerText()), 'три вместо одного — три тренировки'); await shot('picked');
for (const n of [20, 30, 40]) { const more = btn(/Показать ещё \d+ популярных/); if (await more.count()) { await more.tap(); await wait(); must(await rows() <= n && await rows() > n - 10, `показано ${await rows()}`); } }
must(await btn('Показать все упражнения на эту мышцу').count() === 1 && await btn(/популярных/).count() === 0, 'после трёх нажатий — «Показать все упражнения на эту мышцу»');
await btn('Показать все упражнения на эту мышцу').tap(); await wait(700); must(await p.locator('input[type=search]:visible').count() === 1 && await rows() === 60, 'полный список с поиском'); await p.locator('input[type=search]:visible').fill('жим ногами'); await wait(700); must((await names()).some((n) => /Нужно: жим ногами/i.test(n)), 'для недоступных написано, что нужно: ' + (await names())[0].replace(/\n/g, ' | ')); await shot('whole');
await p.locator('button[aria-label^="Техника"]:visible').first().tap(); await wait(600); must(await p.locator('.wheel:visible').count() > 0, '«?» открывает карточку'); await back(); must(await p.locator('input[type=search]:visible').inputValue() === 'жим ногами', '«Назад» возвращает к выбору');
await next(); must(await q() === 'Упражнения на бицепс бедра', 'дальше — бицепс бедра'); await btn('Выбрать за меня').tap(); await wait(); must(await p.locator('[role=checkbox][aria-checked=true]:visible').count() === 1, '«Выбрать за меня» отметило одно'); await next();
await row(0).tap(); await row(1).tap(); await next(); must(await p.locator('.build-day:visible').count() === 3, 'в итоге три тренировки'); await shot('result', true);
const first = await p.locator('.build-day:visible .item:nth-child(1) .grow').allInnerTexts(); must(new Set(first).size === 3, 'квадрицепс каждый раз свой: ' + first.map((x) => x.split('\n')[0]).join(', ')); must(first.every((x) => /7 подходов по (13|30|20)/.test(x)), 'своё число подходов и повторений: ' + first[0].split('\n')[1]);
await p.reload(); await p.locator('nav.tabbar').waitFor(); await wait(800); await open(); await btn('Собрать программу').tap(); await wait(); must(await p.locator('[role=radio][aria-checked=true]:visible').innerText().then((t) => /Дома/.test(t)), 'после перезапуска ответы на месте');
for (let i = 0; i < 10; i++) { if (!(await p.locator('.build-q:visible').count())) break; await next(); } must(await p.locator('.build-day:visible').count() === 3, 'и отмеченные упражнения тоже');
await p.locator('.field:visible input').fill('Моя домашняя'); await btn('Сохранить программу').tap(); await wait(1200); must(await p.locator('h1:visible').first().innerText() === 'Моя домашняя' && await p.locator('.day-open:visible').count() === 3, 'сохранена, открылись её дни'); await shot('saved');
await p.locator('.day-open:visible').nth(1).tap(); await wait(700); must(await p.locator('[data-tour=dy-items] button.item:visible').count() === 3, 'в дне три упражнения'); await btn('Начать тренировку').tap(); await wait(600); must(/0 из 7/.test(await p.locator('.work-strip:visible').innerText()), 'в тренировке 7 подходов'); await back(); await btn('Завершить').tap(); await wait(); await back(); await back(); must(await btn('Собрать программу').count() === 1, '«Назад» ведёт в список, а не в опрос');

// Зал: тренажёры отмечены заранее, снятый не предлагается; сплит и время
await btn('Собрать программу').tap(); await wait(); await btn('В спортзале').tap(); await next(); must(await q() === 'Что есть в вашем зале?', 'в зале спрашиваем про тренажёры'); await shot('gym-kit', true);
for (const t of ['Машина Смита', 'Жим ногами', 'Гакк']) await chip(t); await next(); await btn('Стать сильнее').tap(); await next(); await btn('Средний').tap(); await btn('Женщина').tap(); await next(); await btn('Всё тело').tap(); await wait(); must(await p.locator('.build-muscles button[aria-pressed=true]:visible').count() === 10, 'женщине — ещё и ягодицы'); await shot('accent', true); await next();
await btn('Все мышцы за одну').tap(); await next(); await chip('30 минут'); await wait(); must(await btn(/Разделить на \d/).count() === 1 || /не уложиться/.test(await p.locator('.build-sum:visible').innerText()), 'не хватает времени — подсказка: ' + (await p.locator('.build-sum:visible').innerText()).replace(/\n/g, ' ')); await shot('time');
await chip('60 минут'); await wait(); if (await btn(/Разделить на \d/).count()) { await btn(/Разделить на \d/).tap(); await wait(); } must(!/не уложиться/.test(await p.locator('.build-sum:visible').innerText()), 'после разделения укладываемся: ' + (await p.locator('.build-sum:visible').innerText()).replace(/\n/g, ' ')); await shot('time-fit');
await next(); list = await names(); must(!list.some((n) => /Смит|Жим ногами|Гакк/.test(n)) && list.some((n) => /Приседания со штангой/.test(n)), 'снятых тренажёров нет: ' + list.slice(0, 4).map((x) => x.split('\n')[0]).join(', ')); await shot('gym-pick');
await back(); await btn('Подобрать все').tap(); await wait(900); must(await p.locator('.build-day:visible').count() >= 2 && await p.locator('.build-day:visible .item').count() >= 10, `подобрано само: дней ${await p.locator('.build-day:visible').count()}, упражнений ${await p.locator('.build-day:visible .item').count()}`); await shot('auto', true);
must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'вбок не едет'); for (let i = 0; i < 12 && await p.locator('button[aria-label="Назад"]:visible').count(); i++) await back();
// Йога: без мышц и сплита
await btn('Собрать программу').tap(); await wait(); await btn('Дома').tap(); await next(); await next(); await btn('Йога').tap(); await next(); await next(); must(await q() === 'Сколько хотите делать?', 'йога — сразу к количеству'); await next(); must(await q() === 'Йога' && await rows() === 10, 'топ-10 поз'); await btn('Выбрать за меня').tap(); await wait(); await next(); must(await p.locator('.build-day:visible .item').count() === 8, 'занятие из 8 поз'); await shot('yoga'); await btn('Сохранить').tap(); await wait(900); must(await p.locator('h1:visible').first().innerText() === 'Йога дома', 'йога сохранена');
console.log(bad.length ? `НЕ ТАК: ${bad.length}\n${bad.join('\n')}` : 'ВСЁ РАБОТАЕТ'); await Promise.race([b.close(), new Promise((ok) => setTimeout(ok, 3000))]); process.exit(bad.length ? 1 : 0);
