// Проверка поз стоя и балансов по готовым src/body/moves/<id>.json:
//   node scripts/moves/lib/yogstand-check.mjs <id …|пакет> [--fast] [--each=кадров] [--from=с --to=с]
// Равновесие: где центр тяжести относительно всех точек, которыми тело касается коврика, пола и блоков (выпуклая граница опоры), и насколько он внутри неё;
// отдельно — пока человек стоит на одной стопе: внутри ли она. Колено: насколько оно впереди голеностопа и в стороне от линии носка, пока стопа стоит целиком.
// Без --fast — ещё скольжение стоп и ладоней, пол и тело сквозь тело (flow-check.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { loadFigure, ROOT } from './figure.mjs';
import { turn } from './queue.mjs';
import { Body } from './body.mjs';
import { check, player } from './flow-check.mjs';

/** Выпуклая граница точек [x, z]. */
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return p.length < 3 ? p : [...half(p), ...half(p.reverse())];
}
/** Насколько точка внутри границы, м (минус — снаружи). */
function within(h, [x, z]) {
  let m = Infinity;
  for (let i = 0; i < h.length; i++) { const [a, b] = h[i], [c, d] = h[(i + 1) % h.length], l = Math.hypot(c - a, d - b) || 1; m = Math.min(m, ((c - a) * (z - b) - (d - b) * (x - a)) / l); }
  return m;
}

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), packs = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/moves/packs.json'), 'utf8'));
const ids = args.filter((a) => !a.startsWith('--')).flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a])).filter((id) => fs.existsSync(path.join(ROOT, 'src/body/moves', `${id}.json`)));
await turn('count');
const fig = await loadFigure(), body = new Body(fig), feet = Object.fromEntries(['r', 'l'].map((s) => [s, fig.select(new RegExp(`^(foot|toes)_${s}$`))]));
const cm = (v) => (v * 100).toFixed(1);
for (const id of ids) {
  const move = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/body/moves', `${id}.json`), 'utf8')), at = player(fig, move), mat = move.gear.find((g) => g.kind === 'mat'), top = mat?.thick ?? 0, blocks = move.gear.filter((g) => g.kind === 'yogablock');
  console.log(`\n— ${id}, ${move.duration} с`);
  let worst = { m: Infinity }, one = { m: Infinity }, single = 0;
  const knees = [];
  for (let i = 0; i < move.count; i++) {
    const t = i / move.fps, world = at(t), { P } = fig.surface(world), c = body.com([], world), pts = [];
    for (let v = 0; v < P.length; v += 3) { const [x, y, z] = [P[v], P[v + 1], P[v + 2]]; if (y < top + 0.004 || blocks.some(({ at: [a, b, d], size: [w, h, l] }) => Math.abs(x - a) < w / 2 && Math.abs(z - d) < l / 2 && y < b + h + 0.004)) pts.push([x, z]); }
    const m = within(hull(pts), [c.x, c.z]);
    if (m < worst.m) worst = { m, t, c };
    const down = ['r', 'l'].filter((s) => { const Q = fig.surface(world, feet[s]).P; for (let v = 1; v < Q.length; v += 3) if (Q[v] < top + 0.004) return true; return false; });
    if (down.length === 1) {
      single++;
      const Q = fig.surface(world, feet[down[0]]).P, own = [];
      for (let v = 0; v < Q.length; v += 3) if (Q[v + 1] < top + 0.004) own.push([Q[v], Q[v + 2]]);
      const k = within(hull(own), [c.x, c.z]);
      if (k < one.m) one = { m: k, t, c, s: down[0] };
    }
    if (i === 0 || i === Math.round(move.count / 2)) for (const s of ['r', 'l']) { // колено над стопой и по линии носка
      const K = fig.joint(world, 'shin_' + s), A = fig.joint(world, 'foot_' + s), T = fig.joint(world, 'toes_' + s), H = fig.joint(world, 'thigh_' + s), d = T.clone().sub(A).setY(0).normalize(), v = K.clone().sub(A), f = v.x * d.x + v.z * d.z, side = (v.x * d.z - v.z * d.x) * (s === 'r' ? -1 : 1);
      const bend = 180 - (H.sub(K).angleTo(A.clone().sub(K)) * 180) / Math.PI;
      if (A.y < top + 0.1) knees.push(`${t.toFixed(1)} с ${s}: сгиб ${bend.toFixed(0)}°, впереди голеностопа ${cm(f)} см, наружу от носка ${cm(side)} см`);
    }
  }
  console.log(`равновесие: до края всей опоры не меньше ${cm(worst.m)} см (${worst.t.toFixed(2)} с)${single ? `; на одной стопе (${(single / move.fps).toFixed(1)} с) до её края ${cm(one.m)} см (${one.t.toFixed(2)} с, стопа ${one.s})${one.m < 0 ? ' — ВНЕ СТОПЫ' : ''}` : ''}`);
  for (const k of knees) console.log(`   колено ${k}`);
  if (!('fast' in opt)) check(fig, move, { floor: top, from: Number(opt.from ?? 0), to: Number(opt.to ?? move.duration), each: Number(opt.each ?? 0) });
}
