// Рассчитать движение упражнения: node scripts/moves/bake.mjs bench-press [ещё имена] [--model=файл.glb]
// Результат — src/body/moves/<имя>.json: повороты суставов по кадрам, путь снаряда, скамья или тренажёр.
// Хранятся только суставы, которые двигаются; левая сторона — лишь там, где она не отражение правой.
// Упражнение — свой файл scripts/moves/<имя>.mjs или строка в файле своей группы (biceps.mjs, triceps.mjs, …).
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { loadFigure, ROOT } from './lib/figure.mjs';
import { solver } from './lib/list.mjs';
import { strange } from './lib/muscles.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const names = args.filter((a) => !a.startsWith('--'));
await turn('count');
const t0 = Date.now();
const fig = await loadFigure(opt.model);
const round = (v, k = 1e5) => Math.round(v * k) / k;

for (const name of names) {
  if (names.length > 1) console.log(`\n— ${name}`);
  const res = (await solver(name))(fig, console.log), { frames } = res;
  const odd = strange(res.extra?.levels);
  if (odd.length) throw new Error(`${name}: в levels незнакомые мышцы: ${odd.join('; ')}`);
  const rig = fig.rig, poses = frames.map((f) => f.q);
  const one = new THREE.Quaternion(), mirror = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
  const moving = [], still = {};
  for (const j of rig.joints) {
    if (j.ease || j.name.endsWith('_l')) continue;
    let far = 0;
    for (const q of poses) far = Math.max(far, q[j.i].angleTo(poses[0][j.i]));
    if (far > 4e-4) moving.push(j);
    else if (poses[0][j.i].angleTo(one) > 1e-5) still[j.name] = poses[0][j.i].toArray().map((v) => round(v));
  }
  // Левая сторона — отражение правой; отдельно пишутся только суставы, которые живут по-своему.
  let sided = false;
  for (const j of rig.joints) {
    if (j.ease || !j.name.endsWith('_l')) continue;
    const r = rig.index.get(j.name.replace(/_l$/, '_r'));
    if (Math.max(...poses.map((q) => q[j.i].angleTo(mirror(q[r])))) < 4e-4) continue;
    sided = true;
    // если правый сустав двигается, левый придётся ставить в каждом кадре, даже когда он стоит на месте
    if (moving.some((m) => m.i === r) || Math.max(...poses.map((q) => q[j.i].angleTo(poses[0][j.i]))) > 4e-4) moving.push(j);
    else still[j.name] = poses[0][j.i].toArray().map((v) => round(v));
  }
  const keys = new Int16Array(poses.length * moving.length * 4);
  moving.forEach((j, k) => {
    let prev = null;
    poses.forEach((q, i) => {
      const c = q[j.i].clone();
      if (prev && prev.dot(c) < 0) c.set(-c.x, -c.y, -c.z, -c.w);
      prev = c;
      c.toArray().forEach((v, e) => { keys[(i * moving.length + k) * 4 + e] = Math.round(v * 32767); });
    });
  });
  // Крайние точки тела за всё движение (в 26 направлениях): по ним приложение вписывает фигуру в кадр.
  const dirs = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z]))).filter((d) => d.some(Boolean));
  const best = dirs.map(() => ({ d: -Infinity }));
  for (let i = 0; i < frames.length; i += Math.ceil(frames.length / 8)) {
    const { P } = fig.surface(rig.world(poses[i], frames[i].shift));
    for (let v = 0; v < P.length; v += 3) dirs.forEach(([x, y, z], k) => { const d = P[v] * x + P[v + 1] * y + P[v + 2] * z; if (d > best[k].d) best[k] = { d, p: [P[v], P[v + 1], P[v + 2]] }; });
  }
  const hull = [...new Set(best.map((b) => b.p.map((v) => round(v, 1e3)).join()))].map((s) => s.split(',').map(Number));
  const shift = frames[0].shift, travels = frames.some((f) => f.shift.distanceTo(shift) > 1e-5);
  const { bar, ...rest } = res.extra;
  const out = {
    id: name, fps: 15, count: poses.length, duration: res.tempo.total,
    root: shift.toArray().map((v) => round(v)), hull, ...(sided ? { sided } : {}), still, joints: moving.map((j) => j.name),
    keys: Buffer.from(keys.buffer).toString('base64'),
    ...(travels ? { path: frames.map((f) => f.shift.toArray().map((v) => round(v, 1e4))) } : {}),
    ...(bar ? { bar } : {}), phases: res.tempo.phases, ...rest,
  };
  const file = path.join(ROOT, opt.out ?? 'src/body/moves', `${name}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${name}: суставов в движении ${moving.length}, неподвижных ${Object.keys(still).length}, файл ${(fs.statSync(file).size / 1024).toFixed(1)} КБ, ${Date.now() - t0} мс`);
}
