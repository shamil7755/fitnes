// Знаки вопроса на всех экранах: обучение открывается, каждый шаг находит свой элемент. node scripts/tour-app.mjs <адрес> <папка> [chrome|webkit]
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';
const [url, out, engine = 'chrome'] = process.argv.slice(2), bad = [];
fs.mkdirSync(out, { recursive: true });
const b = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage();
p.setDefaultTimeout(30000);
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await p.addInitScript(() => localStorage.setItem('fitnes.tour', '{"auto":false}'));
const must = (ok, t) => { console.log(ok ? 'ДА ' : 'НЕТ', t); ok || bad.push(t); };
const wait = (n = 500) => p.waitForTimeout(n), item = (t) => p.locator('button.item:visible', { hasText: t }).first().tap(), tab = (t) => p.locator(`nav.tabbar >> text=${t}`).tap();
let k = 0; const shot = (n) => p.screenshot({ path: `${out}/${engine}-${String(++k).padStart(2, '0')}-${n}.png` });
const tour = async (name, least) => {
  await wait(); await shot(name);
  await p.locator('.tour-q:visible').first().tap(); await p.locator('.tour-card').waitFor(); let n = 0, holes = 0;
  while (await p.locator('.tour-card').count() && n < 20) { await wait(480); if (await p.locator('.tour path').last().evaluate((e) => (e.getAttribute('d') ?? '').length > 10)) holes++; n++; await p.locator('.tour-card .btn').last().tap(); await wait(320); }
  must(n >= least && holes === n, `${name}: шагов ${n}, с вырезом ${holes}`);
};
await p.goto(url); await p.locator('nav.tabbar').waitFor(); await wait(3000);
await tour('Главная новичка', 2);
must(!(await p.getByText('Поднято за 8 недель').count()), 'пустого графика у новичка нет');
await p.getByText('Начать первую тренировку').tap(); await p.locator('[data-tour=dy-items]').waitFor({ timeout: 40000 }); await wait(); must(await p.getByText('Приседания со штангой на плечах').count() > 0, 'кнопка открывает первый день');
must(await p.locator('[data-tour=dy-items] .ex-pic img:visible').count() === 3, 'в дне картинки упражнений'); await p.locator('[data-tour=dy-warm]').waitFor({ timeout: 90000 }); await tour('День', 5);
// Без записей нет ни итогов, ни графиков, ни рекордов: записываем один подход.
await p.locator('[data-tour=dy-items] button.item:visible').first().tap(); await p.locator('[data-tour=card-add]:visible').tap(); await wait(1500);
await tab('Тренировки'); await tour('Тренировки', 5); await item('Всё тело'); await tour('Программа', 4);
await tab('Упражнения'); await p.locator('[data-tour=ex-all] .faint', { hasText: /\d{4}/ }).waitFor({ timeout: 60000 }); await tour('Упражнения', 4);
await item('Внутренняя и внешняя'); await tour('Группа', 4);
await tab('Результаты'); await tour('Результаты', 6); must(!/Г\./.test(await p.locator('[data-tour=res-month]').innerText()), await p.locator('[data-tour=res-month]').innerText());
await p.locator('[data-tour=res-list] button.item:visible').first().tap(); await tour('Итоги дня', 4);
await tab('Ещё'); await tour('Ещё', 8);
await item('Графики результатов'); await tour('Графики', 6); await p.locator('button[aria-label="Назад"]:visible').tap(); await wait();
await item('Мои рекорды'); await tour('Рекорды', 3);
console.log(bad.length ? `НЕ ТАК: ${bad.length}\n${bad.join('\n')}` : 'ВСЁ РАБОТАЕТ'); await Promise.race([b.close(), new Promise((ok) => setTimeout(ok, 3000))]); process.exit(bad.length ? 1 : 0);
