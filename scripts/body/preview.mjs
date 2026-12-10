// Снимки отладочной сетки с разных сторон:
//   node scripts/body/preview.mjs <файл.glb> <папка для снимков> [mode=plain] [views=front,back,...] [префикс]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const [, , file, outDir, mode = 'plain', views = 'front,back,q', prefix = ''] = process.argv;
const root = process.cwd();
const abs = path.resolve(file);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const f = url === '/__model.glb' ? abs : path.join(root, url);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 1100 } });
page.on('pageerror', (e) => console.log('PERR', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text()));
const extra = process.env.PREVIEW_QUERY ? '&' + process.env.PREVIEW_QUERY : '';
await page.goto(`http://localhost:${port}/scripts/body/preview.html?file=/__model.glb&mode=${mode}${extra}`);
await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 120000 });
const failed = await page.evaluate(() => window.failed);
if (failed) { console.log('не загрузилась:', failed); process.exitCode = 1; }
else {
  console.log('треугольников', await page.evaluate(() => window.info.tris));
  fs.mkdirSync(outDir, { recursive: true });
  for (const v of views.split(',')) {
    await page.evaluate((v) => window.shoot(v), v);
    await page.screenshot({ path: path.join(outDir, `${prefix}${mode}-${v}.png`) });
  }
}
await browser.close();
server.close();
