// Избранное, недавние, готовые программы, ввод цифрами: node scripts/quick-app.mjs <адрес> <папка> [chrome|webkit]
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';
const [url, out, engine = 'chrome'] = process.argv.slice(2), bad = [];
fs.mkdirSync(out, { recursive: true });
const b = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage();
p.setDefaultTimeout(20000);
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await p.addInitScript(() => localStorage.setItem('fitnes.tour', '{"auto":false}'));
const must = (ok, t) => { console.log(ok ? 'ДА ' : 'НЕТ', t); ok || bad.push(t); };
const wait = (n = 450) => p.waitForTimeout(n), btn = (t) => p.locator('button:visible', { hasText: t }).first(), tab = (t) => p.locator(`nav.tabbar >> text=${t}`).tap(), title = () => p.locator('h1:visible').first().innerText();
let k = 0; const shot = (n) => p.screenshot({ path: `${out}/${engine}-${String(++k).padStart(2, '0')}-${n}.png` });
const val = (label) => p.locator(`.wheel-scroll[aria-label="${label}"]:visible`).getAttribute('aria-valuenow').then(Number), chosen = (label) => p.locator(`.wheel-scroll[aria-label="${label}"]:visible .wheel-row.on`);
/** Число, которое видно посередине барабана: оно должно догнать набранное. */
const seen = (label) => p.locator(`.wheel-scroll[aria-label="${label}"]:visible`).evaluate((e) => e.querySelectorAll('.wheel-row')[Math.round(e.scrollTop / 40)].textContent);
const field = p.locator('.wheel-type input'), back = () => p.locator('button[aria-label="Назад"]:visible').tap().then(() => wait());
await p.goto(url); await p.locator('nav.tabbar').waitFor();
await p.waitForFunction(() => localStorage.getItem('fitnes.catalog'), null, { timeout: 90000 }); await wait(1500); // каталог в WebKit на Windows пишется медленно

await tab('Упражнения'); await wait(); must(await p.locator('.quick:visible').count() === 0, 'у новичка полосы нет');
await tab('Тренировки'); await wait(); await shot('programs'); must(await p.locator('[data-tour=pr-ready] .item:visible').count() === 4, 'готовых программ 4');
const names = ['Верх / низ', 'Тяни / толкай / ноги', 'Дома без снарядов', 'Для девушек'], counts = [25, 18, 16, 18];
for (const [i, n] of names.entries()) {
  await p.locator('[data-tour=pr-ready] .item:visible', { hasText: n }).tap(); await wait(900); await shot('plan' + i);
  must(await p.locator('.pics .item:visible').count() === counts[i], `${n}: упражнений ${await p.locator('.pics .item:visible').count()}`);
  if (i === 1) {
    await btn('Добавить к себе').tap(); await wait(900); must(await title() === n && await p.locator('[data-tour=pg-days] button.item:visible').count() === 3, 'программа добавлена, открылись её дни'); await shot('added');
    await p.locator('[data-tour=pg-days] button.item:visible').first().tap(); await wait(700); must(await title() === 'Толкай' && await p.locator('[data-tour=dy-items] button.item:visible').count() === 6, 'в дне «Толкай» 6 упражнений'); await back();
  }
  await back();
}
await p.locator('[data-tour=pr-ready] .item:visible', { hasText: names[1] }).tap(); await wait(); must(await btn('Уже добавлена').count() === 1, 'второй раз не добавляется'); await back();

await tab('Упражнения'); await wait(); await p.locator('input[type=search]:visible').fill('жим штанги лежа'); await wait(900); await p.locator('button.item:visible', { hasText: 'Жим штанги лёжа' }).first().tap(); await wait();
await chosen('Вес: кг').tap(); await wait(200); must(await field.count() === 1 && await field.evaluate((e) => e === document.activeElement && e.selectionEnd === e.value.length), 'поле открылось, курсор в нём'); await shot('typing');
await p.keyboard.type('82,5', { delay: 60 }); await wait(200); must(await val('Вес: кг') === 82 && await val('Вес: г') === 0.5, `набрано 82,5: ${await val('Вес: кг')} и ${await val('Вес: г')}`);
await p.keyboard.press('Enter'); await wait(); must(await field.count() === 0 && await seen('Вес: кг') === '82' && await seen('Вес: г') === '500', `барабаны показывают ${await seen('Вес: кг')} кг ${await seen('Вес: г')} г`); await shot('typed');
await chosen('Повторения').tap(); await wait(200); await p.keyboard.type('999'); await p.keyboard.press('Enter'); await wait(); must(await val('Повторения') === 100, 'больше ста повторений не бывает');
await chosen('Повторения').tap(); await wait(200); await p.keyboard.type('5'); await p.keyboard.press('Escape'); await wait(); must(await val('Повторения') === 100, 'Escape возвращает прежнее');
await chosen('Повторения').tap(); await wait(200); await p.keyboard.type('6'); await p.locator('button[aria-label="Записать подход"]:visible').tap(); await wait(700);
must(/6 повт × 82,5 кг/.test(await p.locator('[data-tour=card-history]').innerText()) && await field.count() === 0, 'плюс сразу после набора записывает набранное: ' + (await p.locator('[data-tour=card-history]').innerText()).replace(/\n/g, ' '));
await p.locator('.wheel-scroll[aria-label="Вес: кг"]:visible').evaluate((e) => e.scrollTo({ top: 60 * 40 })); await wait(); must(await val('Вес: кг') === 60, 'прокрутка по-прежнему работает');
await p.locator('button[aria-label="В избранном"]:visible').tap(); await wait(); must(await p.locator('button[aria-label="В избранном"]:visible').getAttribute('aria-pressed') === 'true', 'звезда отмечена'); await shot('card');
await tab('Упражнения'); await wait(); await tab('Упражнения'); await wait(800);
must(await p.locator('.quick-ex:visible').count() === 1, 'в недавних жим'); await shot('recent');
await btn('Избранное').tap(); await wait(); must((await p.locator('.quick-ex:visible').innerText()).includes('Жим штанги лёжа'), 'в избранном жим');
await p.locator('.quick-ex:visible').tap(); await wait(); must(await title() === 'Жим штанги лёжа', 'открывается карточка'); await p.locator('button[aria-label="В избранном"]:visible').tap(); await back(); await wait(); must(await p.locator('.quick-none:visible').count() === 1, 'звезду сняли — избранное пусто'); await shot('fav-empty');
// Полная полоса: много упражнений, длинные названия
await p.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open('fitnes'); r.onsuccess = () => { const t = r.result.transaction(['exercises', 'sets'], 'readwrite'), a = t.objectStore('exercises').getAll(); a.onsuccess = () => a.result.filter((_, i) => i % 97 === 0).slice(0, 15).forEach((e, i) => { t.objectStore('sets').add({ exerciseId: e.id, date: '2026-12-' + String(10 + i % 9), reps: 5, weight: 10, comment: '', createdAt: i }); t.objectStore('exercises').put({ ...e, fav: i + 1 }); }); t.oncomplete = ok; t.onerror = no; }; }));
await p.reload(); await p.locator('nav.tabbar').waitFor(); await wait(800); await tab('Упражнения'); await wait(1200); must(await p.locator('.quick-ex:visible').count() === 12 && (await p.locator('.quick-ex:visible').first().innerText()).includes('Жим штанги лёжа'), 'недавних 12, первым последнее'); await shot('many');
await p.locator('.quick-row:visible').evaluate((e) => { e.scrollLeft = 400; }); must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'страница вбок не едет');
await tab('Тренировки'); await wait(); await p.locator('[data-tour=pr-list] button.item:visible', { hasText: 'Тяни' }).tap(); await wait(); await p.locator('[data-tour=pg-days] button.item:visible').first().tap(); await wait(); await btn('Добавить упражнение').tap(); await wait(700); await shot('pick');
await p.locator('.quick-ex:visible').first().tap(); await wait(700); must(await p.locator('[data-tour=dy-items] button.item:visible').count() === 7, 'из недавних добавляется в день');
await tab('Ещё'); await wait(); await btn('Замеры').tap(); await wait(); await btn('Вес тела').tap(); await wait(700); await chosen('Значение: кг').tap(); await wait(200); await p.keyboard.type('71.3'); await p.keyboard.press('Enter'); await wait(); must(await val('Значение: кг') === 71 && Math.abs(await val('Значение: г') - 0.3) < 1e-6, 'замер цифрами: 71,3'); await shot('measure');
console.log(bad.length ? `НЕ ТАК: ${bad.length}\n${bad.join('\n')}` : 'ВСЁ РАБОТАЕТ'); await b.close(); process.exit(bad.length ? 1 : 0);
