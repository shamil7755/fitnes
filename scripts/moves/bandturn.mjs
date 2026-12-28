// Не перескакивает ли лента: node scripts/moves/bandturn.mjs <id …|пакет|--all> [--fix] [--deg=25] [--mm=12] [--times=2.5]
// Между двумя кадрами лента может повернуться ребром, выйти из другого конца кулака или обойти ногу с другой стороны: на листах и киноленте этого не видно, а на
// экране она дёргается. bake.mjs закрепляет её путь сам (lib/bandturn.mjs), поэтому у новых движений строк быть не должно. Строка осталась — причина в самом
// движении (кулак проворачивается вокруг ленты, опора перепрыгивает, лента тянет вдоль ноги): исправлять в решателе.
// --fix закрепляет ленту в готовом движении: в src/body/moves/<id>.json меняется только снаряд, тело остаётся как было. Если изменился первый кадр, нужны новые
// картинки для списка (pictures.mjs) — программа об этом скажет.
import fs from 'node:fs';
import path from 'node:path';
import { lay } from '../../src/body/gear/bands.ts';
import { jumps, kept, moments, steady, tell } from './lib/bandturn.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), dir = 'src/body/moves', packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8'));
const limits = { turn: Number(opt.deg ?? 25), mm: Number(opt.mm ?? 12), times: Number(opt.times ?? 2.5) };
const ids = ('all' in opt ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : args.filter((a) => !a.startsWith('--')).flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]))).filter((id) => fs.existsSync(path.join(dir, `${id}.json`)));
await turn('count');
let bad = 0, bands = 0;
for (const id of ids) {
  const file = path.join(dir, `${id}.json`), move = JSON.parse(fs.readFileSync(file, 'utf8')), { fps, count } = move;
  let left = false, changed = false;
  if (Array.isArray(move.gear)) move.gear.forEach((g, k) => {
    if (g.kind !== 'band') return;
    bands++;
    const S = moments(move, count);
    if (!('fix' in opt)) {
      const list = jumps(g, S, limits);
      if (list.length) { left = true; console.log(`${id}: ${tell(list, fps)}`); }
      return;
    }
    const r = steady(g, S, limits);
    if (!r.before.length) return;
    console.log(`${id}: было ${tell(r.before, fps)}`);
    if (r.left.length) { left = true; console.log(`  осталось ${tell(r.left, fps)}`); }
    if (r.gear === g) return;
    const [a, b] = [g, r.gear].map((v) => lay(v, S[0]).ribs), far = Math.max(...a.flatMap((rib, i) => [0, 4].map((l) => rib[l].distanceTo(b[i][l])))) * 1000;
    console.log(`  закреплено: ${kept(r.gear)}${r.bent > 105 ? `; у кулака лента загибается назад на ${(r.bent - 90).toFixed(0)}° — посмотрите её вблизи` : ''}; первый кадр ${far > 1 ? `изменился на ${far.toFixed(0)} мм — нужны новые картинки` : 'прежний'}`);
    move.gear[k] = r.gear; changed = true;
  });
  if (left) bad++;
  if (changed) fs.writeFileSync(file, JSON.stringify(move));
}
console.log(bad ? `ЛЕНТА ПЕРЕСКАКИВАЕТ: ${bad} из ${ids.length}` : `ЛЕНТА НЕ ПЕРЕСКАКИВАЕТ: ${ids.length}, лент в них ${bands}`);
process.exit(bad ? 1 : 0);
