// Части сборки: sw.js с полным списком файлов программы, media.json с отпечатками картинок и запрет чужих скриптов на странице.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const sum = (...parts) => { const h = createHash('sha256'); parts.forEach((p) => h.update(p)); return h.digest('hex').slice(0, 16); };
const PICTURES = ['moves', 'stills', 'groups', 'pair'];

export function offline(built) {
  const lazy = new Set(); // куски с анимациями: их больше пятисот, скачиваются при показе
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const f of Object.values(bundle)) if (f.type === 'chunk' && /\/body\/moves\/[^/]+\.json/.test(f.facadeModuleId ?? '')) lazy.add(f.fileName);
    },
    writeBundle: {
      order: 'post',
      sequential: true,
      handler({ dir }) {
        const read = (path) => readFileSync(`${dir}/${path}`), pics = {}, files = { 'models/body-rig.glb': sum(read('models/body-rig.glb')) };
        for (const f of lazy) files[f] = 'x'; // отпечаток уже в имени
        for (const folder of PICTURES) {
          const by = new Map();
          for (const f of readdirSync(`${dir}/${folder}`).sort()) {
            const name = `${folder}/${f.replace(/-(night|ember|violet|rose|day)\.webp$/, '')}`;
            by.set(name, [...(by.get(name) ?? []), read(`${folder}/${f}`)]);
          }
          for (const [name, all] of by) pics[name] = sum(...all).slice(0, 8);
        }
        const media = { pics, files };
        writeFileSync(`${dir}/media.json`, JSON.stringify({ id: sum(JSON.stringify(media)), ...media }));
        const own = ['index.html', 'manifest.webmanifest', 'favicon.svg', 'icons/icon-192.png', 'models/body.glb', 'media.json',
          ...readdirSync(`${dir}/assets`).map((f) => `assets/${f}`).filter((f) => !lazy.has(f) && !f.endsWith('.woff'))];
        const list = Object.fromEntries(own.map((f) => [f, sum(read(f))]));
        const sw = readFileSync(fileURLToPath(new URL('./sw.js', import.meta.url)), 'utf8');
        writeFileSync(`${dir}/sw.js`, sw.replace('__BUILD__', built).replace('__FILES__', () => JSON.stringify(list)));
        if (!lazy.size || own.length > 60) throw new Error(`Список файлов программы собран неверно: своих ${own.length}, анимаций ${lazy.size}`);
      },
    },
  };
}

/** Страница выполняет только свои файлы и встроенный скрипт из index.html — он узнаётся по отпечатку. */
export function onlyOwn() {
  return {
    name: 'only-own',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n')).digest('base64')}'`);
        const rules = [
          "default-src 'self'", `script-src 'self' ${inline.join(' ')} 'wasm-unsafe-eval'`, "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data:",
          "media-src 'self' blob: data:", "font-src 'self' data:", "connect-src 'self' blob: data:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
        ];
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${rules.join('; ')}" />`);
      },
    },
  };
}
