// Окно «?» целиком над нижним меню: node scripts/popup-app.mjs <адрес> <папка> [chrome|webkit] [высота экрана] [long — дождаться закрытия через 40 секунд]
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';
const [url, out, engine = 'chrome', size = '874', long] = process.argv.slice(2), bad = [];
fs.mkdirSync(out, { recursive: true });
const b = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const must = (ok, t) => { console.log(ok ? 'ДА ' : 'НЕТ', t); ok || bad.push(t); };
for (const height of [+size]) {
  const c = await b.newContext({ viewport: { width: 402, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => bad.push(e.message));
  await p.addInitScript(() => localStorage.setItem('fitnes.tour', '{"auto":false}'));
  await p.goto(url); await p.locator('nav.tabbar >> text=Упражнения').click(); await p.locator('[data-tour=ex-all] .faint', { hasText: /\d{4}/ }).waitFor({ timeout: 60000 });
  for (const [kind, name] of long ? [['текст', 'Жим лёжа с цепями']] : [['анимация', 'Жим штанги лёжа'], ['картинка', 'Растяжка груди в углу стены'], ['текст', 'Жим лёжа с цепями']]) {
    await p.locator('input[type=search]:visible').first().fill(name); await p.waitForTimeout(700);
    await p.locator('button.item:visible').filter({ hasText: name }).first().tap(); await p.locator('button[aria-label="Как выполнять"]:visible').tap();
    const box = p.locator('.popup[role=dialog]'); await box.waitFor(); await p.waitForTimeout(kind === 'анимация' ? 2500 : 700);
    const m = await box.evaluate((e) => {
      e.scrollTop = e.scrollHeight;
      const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 4), x = document.querySelector('.popup-x').getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, bar: document.querySelector('.tabbar').getBoundingClientRect().top, seen: e.contains(hit), text: /40 секунд/.test(e.textContent), x: Math.abs(x.top - r.top - 9) < 2 && Math.abs(r.right - x.right - 9) < 2 };
    });
    must(m.bottom <= m.bar && m.top >= 0 && m.seen, `${height}, ${kind}: окно ${m.top.toFixed(0)}–${m.bottom.toFixed(0)}, меню с ${m.bar.toFixed(0)}`);
    must(m.x, `${height}, ${kind}: крестик в углу и после прокрутки`);
    if (kind === 'текст') must(m.text, 'написано про 40 секунд');
    await p.screenshot({ path: `${out}/${engine}-${height}-${kind}.png` });
    if (long) { await p.waitForTimeout(36000); must(await box.count() === 1, 'через 36 секунд окно открыто'); await p.waitForTimeout(6000); must(await box.count() === 0, 'через 42 секунды закрылось само'); }
    else await p.locator('.popup-x').tap();
    await p.waitForTimeout(500); if (await p.locator('button[aria-label="Назад"]:visible').count()) await p.locator('button[aria-label="Назад"]:visible').first().tap(); await p.waitForTimeout(400);
  }
  await c.close();
}
console.log(bad.length ? `НЕ ТАК: ${bad.length}` : 'ВСЁ РАБОТАЕТ'); await Promise.race([b.close(), new Promise((ok) => setTimeout(ok, 3000))]); process.exit(bad.length ? 1 : 0);
