// Снимки фигуры в запущенном приложении (npx vite preview --port 5181): node scripts/body/shot-figure.mjs <папка> [режимы] [тема]
import { chromium } from 'playwright';
import path from 'node:path';
const out = process.argv[2], modes = (process.argv[3] ?? 'Плоская,3D,Неон').split(','), theme = process.argv[4];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('PERR', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text()));
await page.goto('http://localhost:5181/');
await page.waitForTimeout(1200);
if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
const clickBtn = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === t); if (!b) throw new Error('нет кнопки ' + t); b.click(); }, t);
const box = async () => page.evaluate(() => { const r = document.querySelector('.body3d').getBoundingClientRect(); return { x: r.x, y: r.y - 40, width: r.width, height: r.height + 40 }; });
const names = { 'Плоская': 'flat', '3D': 'solid', 'Неон': 'neon' };
for (const m of modes) {
  await clickBtn(m);
  await page.waitForFunction(() => !document.body.textContent.includes('Загружаю фигуру'), null, { timeout: 60000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector('.body3d').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(200);
  const bb = await box();
  const n = names[m] + (theme ? '-' + theme : '');
  await page.screenshot({ path: path.join(out, `${n}.png`), clip: bb });
  if (m !== 'Плоская') {
    const cx = bb.x + bb.width / 2, cy = bb.y + 40 + (bb.height - 40) / 2;
    // приблизить колесом и снять грудь/пресс
    await page.mouse.move(cx, cy - 60);
    for (let i = 0; i < 9; i++) { await page.mouse.wheel(0, -240); await page.waitForTimeout(40); }
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${n}-zoom.png`), clip: bb });
    // повернуть на три четверти
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 70, cy + 10, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${n}-zoom-turn.png`), clip: bb });
    for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(40); }
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 150, cy - 30, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${n}-far-back.png`), clip: bb });
    await clickBtn('Спереди');
    await page.waitForTimeout(700);
  } else {
    // касание пресса на плоской
    await page.mouse.click(bb.x + bb.width * 0.27, bb.y + 40 + (bb.height - 40) * 0.42);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${n}-pick.png`), clip: bb });
  }
}
await browser.close();
