// Исходники приложения для разовых программ. Собираются в один файл прямо в памяти (rolldown — сборщик самого Vite):
// сервер Vite раздавал их по одному, и на полторы сотни файлов уходило больше процессора, чем на саму работу.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const need = createRequire(createRequire(import.meta.url).resolve('vite'));
let tools = null;
const load = () => (tools ??= Promise.all(['rolldown', 'rolldown/experimental'].map((f) => import(pathToFileURL(need.resolve(f)).href))).then(([{ rolldown }, { viteImportGlobPlugin }]) => ({ rolldown, glob: viteImportGlobPlugin })));

/** /src/… — от папки проекта, как в Vite. */
const root = { name: 'root', resolveId: (id) => (/^\/(src|scripts)\//.test(id) ? path.resolve(id.slice(1)) : null) };
/** Библиотеки программы берут сами: у three должна быть одна копия на всех. */
const outside = { name: 'outside', resolveId: (id, from) => (from && /^[@a-z]/i.test(id) && !path.isAbsolute(id) ? { id: import.meta.resolve(id), external: true } : null) };
/** Рассчитанные движения приложение берёт по одному, когда они нужны: в программу они не входят. */
const motions = { name: 'motions', resolveId: (id, from) => (from && /[\\/]moves[\\/][\w-]+\.json$/.test(id) ? { id: pathToFileURL(path.resolve(path.dirname(from), id)).href, external: true } : null) };

async function build(input, browser) {
  const { rolldown, glob } = await load();
  const virtual = { name: 'input', resolveId: (id) => (id === 'input' ? '\0input' : null), load: (id) => (id === '\0input' ? { code: input, moduleType: 'js' } : null) };
  const b = await rolldown({
    input: 'input', platform: browser ? 'browser' : 'node', logLevel: 'silent', plugins: [virtual, root, motions, ...(browser ? [] : [outside]), glob({ root: process.cwd() })],
    transform: { define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'true', 'import.meta.env.PROD': 'false', 'import.meta.env.SSR': String(!browser), __APP_VERSION__: '"0"', __BUILD_TIME__: '""' } },
  });
  try { return (await b.generate({ format: 'esm', codeSplitting: false })).output[0].code; } finally { await b.close(); }
}

// Собранный код программы берут прямо из памяти, под именем fitnes:1, fitnes:2, …
const codes = [];
registerHooks({
  resolve: (id, from, next) => (id.startsWith('fitnes:') ? { url: id, format: 'module', shortCircuit: true } : next(id, from)),
  load: (url, from, next) => (url.startsWith('fitnes:') ? { source: codes[+url.slice(7) - 1], format: 'module', shortCircuit: true } : next(url, from)),
});

/** Файл для страницы: всё нужное одним куском. */
export const pageCode = (file) => build(`import ${JSON.stringify(path.resolve(file))};`, true);

/** Только читать исходники приложения: (await reader()).ssrLoadModule('/src/…'). Что загружается одним Promise.all, собирается вместе и видит общие модули. */
export const reader = async () => {
  let queue = [];
  const flush = async () => {
    const jobs = queue;
    queue = [];
    try {
      const all = await import(`fitnes:${codes.push(await build(jobs.map(({ file }, i) => `export * as m${i} from ${JSON.stringify(file)};`).join('\n'), false))}`);
      jobs.forEach(({ ok }, i) => ok(all[`m${i}`]));
    } catch (e) { jobs.forEach(({ fail }) => fail(e)); }
  };
  return {
    ssrLoadModule: (url) => new Promise((ok, fail) => {
      const file = path.resolve(url.replace(/^\//, ''));
      if (file.endsWith('.json')) { ok({ default: JSON.parse(fs.readFileSync(file, 'utf8')) }); return; }
      if (!queue.length) setImmediate(flush);
      queue.push({ file, ok, fail });
    }),
    close: async () => {},
  };
};

/** Настоящий сервер Vite — страницам, которые не собраны в один файл. Обычный следит за всеми файлами папки, этот — нет:
 *  в основной папке это ещё и копии проекта в .claude/worktrees. Настройку watch: null Vite пропускает как пустую, поэтому её ставит дополнение. */
export const viteServer = async (more) => (await import('vite')).createServer({ configFile: path.resolve('vite.config.ts'), plugins: [{ name: 'quiet', configResolved(c) { c.server.watch = null; } }], logLevel: 'error', ...more });
