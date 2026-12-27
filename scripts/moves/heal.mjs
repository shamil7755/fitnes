// Сгладить рывки в один кадр у готовых движений, не пересчитывая их: node scripts/moves/heal.mjs <id …|пакет|--all> [--not=id,id] [--dry] [--mm=6] [--deg=3]
// Пишет src/body/moves/<id>.json на место. Если сменился первый кадр, печатает «картинка»: её надо переснять (pictures.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { loadFigure } from './lib/figure.mjs';
import { heal, places } from './lib/heal.mjs';
import { decode, ease, encode } from './lib/keys.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), dir = 'src/body/moves', packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8'));
const ids = ('all' in opt ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : args.filter((a) => !a.startsWith('--')).flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]))).filter((id) => !(opt.not ?? '').split(',').includes(id) && fs.existsSync(path.join(dir, `${id}.json`)));
await turn('count');
const { rig } = await loadFigure(), shots = [], rest = [];
let healed = 0;
for (const id of ids) {
  const file = path.join(dir, `${id}.json`), move = JSON.parse(fs.readFileSync(file, 'utf8')), { poses, shifts } = decode(rig, move);
  const start = places(rig, poses[0], shifts[0]);
  const { done, left } = heal(rig, poses, shifts, { fps: move.fps, mm: Number(opt.mm ?? 6), angle: Number(opt.deg ?? 3), put: (q) => ease(rig, q) });
  if (left.length) rest.push(id);
  if (!done.length && !left.length) continue;
  const now = places(rig, poses[0], shifts[0]), first = Math.max(...now.p.map((p, k) => p.distanceTo(start.p[k]) * 1000));
  if (done.length) {
    healed++;
    const { root, sided, still, joints, keys, path: way } = encode(rig, poses, shifts), out = {};
    for (const [k, v] of Object.entries(move)) if (!['sided', 'path'].includes(k)) { out[k] = { root, still, joints, keys }[k] ?? v; if (k === 'hull' && sided) out.sided = sided; if (k === 'keys' && way) out.path = way; }
    if (!('dry' in opt)) fs.writeFileSync(file, JSON.stringify(out));
    if (first > 3) shots.push(id);
  }
  console.log(`${id}: ${done.length ? `сглажено ${done.length}: ${done.slice(0, 4).map((d) => d.text).join('; ')}; сами кисти и стопы сдвинуты до ${Math.max(...done.map((d) => d.off)).toFixed(1)} мм${first > 3 ? `; ПЕРВЫЙ КАДР ${first.toFixed(0)} мм` : ''}` : ''}${left.length ? `${done.length ? '; ' : ''}осталось: ${left.slice(0, 4).join('; ')}` : ''}`);
}
console.log(`сглажено движений: ${healed} из ${ids.length}${rest.length ? `; остались рывки: ${rest.join(' ')}` : ''}${shots.length ? `\nкартинки переснять: ${shots.join(' ')}` : ''}`);
