// Подпись упражнения для check-all.mjs --seen: из чего сложена его карточка. Одинаковая подпись в двух сборках значит,
// что ни приложение, ни сама карточка не изменились, и повторная проверка в браузере ничего нового не покажет.
// В подписи: код и оформление приложения (без чужих упражнений), движение, картинки, тексты пакета, снаряды со всем, на чём они построены,
// строка каталога и то, чью анимацию показывает двойник.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const cache = new Map();
/** Отпечаток файла; переводы строк в тексте не важны. */
const print = (f) => {
  if (!cache.has(f)) { const b = fs.readFileSync(f); cache.set(f, crypto.createHash('sha1').update(/\.(webp|png|glb|bin|woff2|jpg|mp3|m4a)$/.test(f) ? b : b.toString('utf8').replace(/\r/g, '')).digest('hex')); }
  return cache.get(f);
};
const sum = (...parts) => crypto.createHash('sha1').update(parts.flat().join('\n')).digest('hex').slice(0, 20);

// это не код приложения, а данные отдельных упражнений и правила подбора тренировки: карточку они не меняют
const DATA = /^(src\/body\/(moves\/(?!index\.ts|types\.ts)|stills\/|gear\/|levels\.json|list\.json)|src\/data\/(exercises\.json|builder\.ts|twins\.ts)|public\/(moves|stills)\/)/;

/** @returns {(key: string, id: string) => string} подпись по ключу показа (номер в каталоге) и имени движения */
export function stamps({ row, same }) {
  const pack = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const core = sum([...walk('src'), ...walk('public'), 'index.html', 'vite.config.ts'].filter((f) => fs.existsSync(f) && !DATA.test(f)).sort().map((f) => `${f} ${print(f)}`), JSON.stringify([pack.dependencies, pack.devDependencies]));
  const texts = new Map();
  for (const f of walk('src/body/moves').filter((f) => f.endsWith('.ts'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/^ {2}(\d+|'[^']+'): \{/gm)) texts.set(m[1].replace(/'/g, ''), f);
  const gear = walk('src/body/gear').filter((f) => f.endsWith('.ts')).map((f) => [f, fs.readFileSync(f, 'utf8')]), body = new Map(gear);
  const based = (f, all = new Set()) => { // файл снаряда и всё, что он подключает рядом
    if (all.has(f) || !body.has(f)) return all;
    all.add(f);
    for (const m of body.get(f).matchAll(/from '(\.[^']+)'/g)) based(path.posix.join(path.posix.dirname(f), `${m[1]}.ts`), all);
    return all;
  };
  const pics = new Map();
  for (const f of fs.readdirSync('public/moves')) { const id = f.replace(/-[a-z]+\.webp$/, ''); if (!pics.has(id)) pics.set(id, []); pics.get(id).push(`public/moves/${f}`); }
  const of = new Map(), parts = (kind) => { // файлы снаряда; index.ts и подобные перечисляют все снаряды сразу, поэтому в подпись не идут
    if (!of.has(kind)) { const word = new RegExp(`\\b${kind}\\b`); of.set(kind, gear.filter(([f, text]) => !f.endsWith('/index.ts') && word.test(text)).flatMap(([f]) => [...based(f)]).filter((f) => !f.endsWith('/index.ts'))); }
    return of.get(kind);
  };
  return (key, id) => {
    const own = same[key] ?? key, move = `src/body/moves/${id}.json`, kinds = [...new Set([...JSON.stringify(JSON.parse(fs.readFileSync(move, 'utf8')).gear ?? []).matchAll(/"kind":"([^"]+)"/g)].map((m) => m[1]))];
    const files = new Set(kinds.flatMap(parts));
    return sum(core, key, String(own), JSON.stringify(row(key)), [move, texts.get(String(own)), ...(pics.get(id) ?? []).sort(), ...[...files].sort()].filter(Boolean).map((f) => `${f} ${print(f)}`));
  };
}
