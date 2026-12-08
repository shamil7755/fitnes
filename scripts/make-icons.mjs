// Иконки приложения: npm run icons (рисует установленный Chrome)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = '#0E1828';
const mark = `<g fill="none" stroke-linecap="round">
<rect x="5" y="19" width="5" height="5" rx="1.5" fill="#2A3D5E"/><rect x="11" y="13" width="5" height="11" rx="1.5" fill="#2A3D5E"/>
<rect x="17" y="9" width="5" height="15" rx="1.5" fill="#2A3D5E"/><rect x="23" y="4" width="5" height="20" rx="1.5" fill="#4FD8F5"/>
<path d="M5 28h23" stroke="#4FD8F5" stroke-width="2"/></g>`;
const svg = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${bg ? `<rect width="32" height="32" rx="7" fill="${BG}"/>` : ''}${mark}</svg>`;

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/favicon.svg', svg(true));

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
async function render(file, size, scale) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size * scale;
  await page.setContent(
    `<body style="margin:0;background:${BG};display:grid;place-items:center;width:${size}px;height:${size}px">` +
      svg(false).replace('<svg ', `<svg width="${inner}" height="${inner}" `) +
      '</body>',
  );
  await page.screenshot({ path: `public/icons/${file}` });
}
await render('icon-192.png', 192, 0.78);
await render('icon-512.png', 512, 0.78);
await render('maskable-512.png', 512, 0.6);
await render('apple-180.png', 180, 0.74);
await browser.close();
console.log('Иконки готовы');
