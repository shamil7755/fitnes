// Не проходит ли тело сквозь само себя — рука сквозь бедро, локоть сквозь рёбра, голень сквозь другую ногу:
//   node scripts/moves/self.mjs <id …|пакет|--all> [--deep=20] [--frames=3] [--part=1/4] [--look]
// clash.mjs смотрит только снаряды. Здесь — части тела, которые не соседствуют (складки у суставов не считаются): бегло, по костям, — весь повтор, подробно,
// по всем точкам кожи, — frames самых тесных моментов.
// Печатает, что во что вошло глубже deep мм и когда. Живот к бедру или икра к бедру в глубокой складке на 20–30 мм — мягкие ткани, это не ошибка;
// ошибка — когда одна часть видна сквозь другую. С --look в конце — готовая команда close.mjs: самое глубокое место каждого движения крупно с двух сторон.
// Подробно по кадрам — lib/flow-check.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { loadFigure, ROOT } from './lib/figure.mjs';
import { inside, owners, player } from './lib/flow-check.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), dir = path.join(ROOT, 'src/body/moves');
const packs = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/moves/packs.json'), 'utf8')), names = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/exercises.json'), 'utf8')).map((r) => [`n${r[0]}`, r[1]]));
const all = 'all' in opt ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort() : args.filter((a) => !a.startsWith('--')).flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a])).filter((id) => fs.existsSync(path.join(dir, `${id}.json`)));
const [k, of] = (opt.part ?? '1/1').split('/').map(Number), ids = all.filter((_, i) => i % of === k - 1), deep = Number(opt.deep ?? 20) / 1000, frames = Number(opt.frames ?? 3);
await turn('count');
const fig = await loadFigure(), own = owners(fig), rest = new Set(inside(fig, own, fig.surface(fig.pose({}).world)).map((x) => x.v)), skip = Uint8Array.from({ length: fig.count }, (_, v) => (rest.has(v) ? 1 : 0));

// ---------- бегло: по костям. Каждая часть — отрезок с толщиной; если отрезки ближе, чем позволяют толщины, момент смотрим подробно ----------
const S = ['r', 'l'], LIMB = [['плечо', 'upper_arm', 'forearm', 0.4], ['предплечье', 'forearm', 'hand', 0], ['кисть', 'hand', 'middle_01', 0], ['бедро', 'thigh', 'shin', 0.45], ['голень', 'shin', 'foot', 0], ['стопа', 'foot', 'toes', 0]];
const bones = [...LIMB.flatMap(([n, a, b, from]) => S.map((s) => ({ n, s, way: [`${a}_${s}`, `${b}_${s}`], from, r: { плечо: 0.045, предплечье: 0.035, кисть: 0.02, бедро: 0.07, голень: 0.045, стопа: 0.03 }[n] }))),
  { n: 'корпус', way: ['pelvis', 'spine_02', 'spine_04', 'neck_01'], from: 0, r: 0.105 }, { n: 'голова', way: ['neck_01', 'head'], from: 0.5, r: 0.08, on: 0.1 }];
const CHAIN = { плечо: 1, предплечье: 2, кисть: 3, бедро: 1, голень: 2, стопа: 3 }, arm = (n) => ['плечо', 'предплечье', 'кисть'].includes(n);
/** Соседи по конечности складываются сами; кисть в кисти — это хват. */
const touch = (a, b) => (a.s === b.s && a.s && arm(a.n) === arm(b.n) && Math.abs(CHAIN[a.n] - CHAIN[b.n]) < 2) || (a.n === 'кисть' && b.n === 'кисть') || ['корпус голова', 'голова плечо', 'плечо голова'].includes(`${a.n} ${b.n}`);
const pairs = bones.flatMap((a, i) => bones.slice(i + 1).filter((b) => !touch(a, b)).map((b) => [a, b]));
const dots = (world, b) => { // точки вдоль кости
  const J = b.way.map((n) => fig.joint(world, n)), out = [];
  if (b.on) J.push(J.at(-1).clone().add(J.at(-1).clone().sub(J[0]).normalize().multiplyScalar(b.on)));
  for (let i = 0; i + 1 < J.length; i++) for (let u = 0; u <= 4; u++) { const f = u / 4; if (J.length > 2 || f >= b.from) out.push(J[i].clone().lerp(J[i + 1], f)); }
  return out;
};
const shots = (id, move, at, w) => {
  const c = fig.joint(at(w.t), 'spine_02'), [x, y, z] = w.spot, az = Math.round((Math.atan2(c.x - x, z - c.z) * 180) / Math.PI), to = [x, y, z].map((v) => v.toFixed(2)).join(':');
  return `${id}@${w.t.toFixed(2)}=${[az, az + 55].map((a) => `${((a + 540) % 360) - 180}:12:${to}:1.5`).join(',')}`;
};
let found = 0, near = 0;
const look = []; // ракурсы для close.mjs: снаружи тела на место перекрытия и сбоку от него
for (const id of ids) {
  const move = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')), at = player(fig, move), tight = new Map(), worst = new Map(), N = Math.min(40, move.count);
  for (let i = 0; i < N; i++) {
    const t = (i / N) * move.duration, world = at(t), D = new Map(bones.map((b) => [b, dots(world, b)]));
    for (const [a, b] of pairs) {
      let d = Infinity;
      for (const p of D.get(a)) for (const q of D.get(b)) d = Math.min(d, p.distanceToSquared(q));
      const x = Math.sqrt(d) / (a.r + b.r), key = `${a.n}${a.s ?? ''} ${b.n}${b.s ?? ''}`;
      if (x < 0.9 && x < (tight.get(key)?.x ?? Infinity)) tight.set(key, { x, t });
    }
  }
  if (!tight.size) continue;
  near++;
  const times = [...new Set([...tight.values()].sort((a, b) => a.x - b.x).map((w) => w.t))].slice(0, frames);
  for (const t of times) {
    const skin = fig.surface(at(t));
    for (const x of inside(fig, own, skin, skip, 3)) {
      const key = [own.names[own.part[x.v]], x.by].sort().join(' × '), was = worst.get(key) ?? { deep: 0, n: 0, times: new Set() };
      was.n++; was.times.add(t.toFixed(1)); if (x.deep > was.deep) Object.assign(was, { deep: x.deep, t, spot: [...skin.P.slice(x.v * 3, x.v * 3 + 3)], out: [...skin.N.slice(x.v * 3, x.v * 3 + 3)] }); worst.set(key, was);
    }
  }
  const bad = [...worst].filter(([, w]) => w.deep > deep).sort((a, b) => b[1].deep - a[1].deep);
  if (bad.length) { found++; console.log(`${id} ${names.get(id) ?? ''}: ${bad.slice(0, 5).map(([key, w]) => `${key} ${(w.deep * 1000).toFixed(0)} мм (${w.t.toFixed(2)} с, точек ${w.n}, моментов ${w.times.size})`).join('; ')}`); look.push(shots(id, move, at, bad[0][1])); }
}
if ('look' in opt && look.length) console.log(`node scripts/moves/close.mjs .shots/self.png ${look.join(' ')} --size=300 --cols=6`);
console.error(`тесно по костям: ${near} из ${ids.length}`);
console.log(found ? `ПОСМОТРЕТЬ: ${found} из ${ids.length}` : `ТЕЛО НЕ ПРОХОДИТ СКВОЗЬ СЕБЯ: ${ids.length}`);
