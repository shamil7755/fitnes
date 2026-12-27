// Рассчитать движение упражнения: node scripts/moves/bake.mjs bench-press [ещё имена] [--model=файл.glb]
// Результат — src/body/moves/<имя>.json: повороты суставов по кадрам, путь снаряда, скамья или тренажёр.
// Хранятся только суставы, которые двигаются; левая сторона — лишь там, где она не отражение правой.
// Рывки в один кадр сглаживаются сами, лента, которая перескакивает между кадрами, закрепляется; --raw — записать как решено.
// Упражнение — свой файл scripts/moves/<имя>.mjs или строка в файле своей группы (biceps.mjs, triceps.mjs, …).
import fs from 'node:fs';
import path from 'node:path';
import { kept, moments, steady, tell } from './lib/bandturn.mjs';
import { loadFigure, ROOT } from './lib/figure.mjs';
import { heal } from './lib/heal.mjs';
import { ease, encode, round } from './lib/keys.mjs';
import { solver } from './lib/list.mjs';
import { strange } from './lib/muscles.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const names = args.filter((a) => !a.startsWith('--'));
await turn('count');
const t0 = Date.now();
const fig = await loadFigure(opt.model);

for (const name of names) {
  if (names.length > 1) console.log(`\n— ${name}`);
  const res = (await solver(name))(fig, console.log), { frames } = res;
  const odd = strange(res.extra?.levels);
  if (odd.length) throw new Error(`${name}: в levels незнакомые мышцы: ${odd.join('; ')}`);
  const rig = fig.rig, poses = frames.map((f) => f.q.map((q) => q.clone())), shifts = frames.map((f) => f.shift);
  // Рывок в один кадр — решение руки или ноги перескочило: разница расходится на несколько кадров (lib/heal.mjs).
  if (!('raw' in opt)) {
    const { done, left } = heal(rig, poses, shifts, { fps: res.extra?.fps ?? 15, put: (q) => ease(rig, q) });
    if (done.length) console.log(`сглажены рывки: ${done.slice(0, 6).map((d) => d.text).join('; ')}${done.length > 6 ? ` и ещё ${done.length - 6}` : ''}; кисти и стопы сместились не больше чем на ${Math.max(...done.map((d) => d.off)).toFixed(1)} мм`);
    if (left.length) console.log(`РЫВКИ ОСТАЛИСЬ: ${left.slice(0, 4).join('; ')}`);
  }
  // Крайние точки тела за всё движение (в 26 направлениях): по ним приложение вписывает фигуру в кадр.
  const dirs = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z]))).filter((d) => d.some(Boolean));
  const best = dirs.map(() => ({ d: -Infinity }));
  for (let i = 0; i < frames.length; i += Math.ceil(frames.length / 8)) {
    const { P } = fig.surface(rig.world(poses[i], frames[i].shift));
    for (let v = 0; v < P.length; v += 3) dirs.forEach(([x, y, z], k) => { const d = P[v] * x + P[v + 1] * y + P[v + 2] * z; if (d > best[k].d) best[k] = { d, p: [P[v], P[v + 1], P[v + 2]] }; });
  }
  const hull = [...new Set(best.map((b) => b.p.map((v) => round(v, 1e3)).join()))].map((s) => s.split(',').map(Number));
  const { root, sided, still, joints, keys, path: way } = encode(rig, poses, shifts);
  const { bar, ...rest } = res.extra;
  // Лента переворачивается или выходит из другого конца кулака между соседними кадрами: её путь закрепляется на всё движение (lib/bandturn.mjs).
  if (!('raw' in opt) && Array.isArray(rest.gear)) rest.gear = rest.gear.map((g) => {
    if (g.kind !== 'band') return g;
    const r = steady(g, moments(rest, poses.length)), fps = rest.fps ?? 15;
    if (r.gear !== g) console.log(`лента перескакивала (${tell(r.before, fps)}) и закреплена: ${kept(r.gear)}${r.bent > 105 ? `; у кулака она загибается назад на ${(r.bent - 90).toFixed(0)}° — посмотрите её вблизи` : ''}`);
    if (r.left.length) console.log(`ЛЕНТА ПЕРЕСКАКИВАЕТ: ${tell(r.left, fps)}`);
    return r.gear;
  });
  const out = {
    id: name, fps: 15, count: poses.length, duration: res.tempo.total,
    root, hull, ...(sided ? { sided } : {}), still, joints, keys, ...(way ? { path: way } : {}),
    ...(bar ? { bar } : {}), phases: res.tempo.phases, ...rest,
  };
  const file = path.join(ROOT, opt.out ?? 'src/body/moves', `${name}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${name}: суставов в движении ${joints.length}, неподвижных ${Object.keys(still).length}, файл ${(fs.statSync(file).size / 1024).toFixed(1)} КБ, ${Date.now() - t0} мс`);
}
