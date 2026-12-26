// Рассчитать движение упражнения: node scripts/moves/bake.mjs bench-press [--model=файл.glb]
// Результат — src/body/moves/<имя>.json: повороты суставов по кадрам, путь снаряда, лавка и штанга.
// Хранится только правая сторона (левая — отражение) и только суставы, которые двигаются.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { loadFigure, ROOT } from './lib/figure.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const names = args.filter((a) => !a.startsWith('--'));
const t0 = Date.now();
const fig = await loadFigure(opt.model);
const round = (v, k = 1e5) => Math.round(v * k) / k;

for (const name of names) {
  const def = await import(`./${name}.mjs`);
  const res = def.solveMove(fig);
  const rig = fig.rig, poses = res.frames.map((f) => fig.pose(res.body(f.arm), res.shift).q);
  const keep = rig.joints.filter((j) => !j.ease && !j.name.endsWith('_l'));
  const moving = [], still = {};
  for (const j of keep) {
    let far = 0;
    for (const q of poses) far = Math.max(far, q[j.i].angleTo(poses[0][j.i]));
    if (far > 4e-4) moving.push(j);
    else if (poses[0][j.i].angleTo(new THREE.Quaternion()) > 1e-5) still[j.name] = poses[0][j.i].toArray().map((v) => round(v));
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
  for (let i = 0; i < res.frames.length; i += Math.ceil(res.frames.length / 8)) {
    const { P } = fig.surface(fig.rig.world(poses[i], res.shift));
    for (let v = 0; v < P.length; v += 3) dirs.forEach(([x, y, z], k) => { const d = P[v] * x + P[v + 1] * y + P[v + 2] * z; if (d > best[k].d) best[k] = { d, p: [P[v], P[v + 1], P[v + 2]] }; });
  }
  const hull = [...new Set(best.map((b) => b.p.map((v) => round(v, 1e3)).join()))].map((s) => s.split(',').map(Number));
  const out = {
    id: name, fps: res.fps, count: poses.length, duration: res.total,
    root: res.shift.toArray().map((v) => round(v)), hull, still, joints: moving.map((j) => j.name),
    keys: Buffer.from(keys.buffer).toString('base64'),
    ...res.extra,
  };
  const file = path.join(ROOT, 'src/body/moves', `${name}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${name}: суставов в движении ${moving.length}, неподвижных ${Object.keys(still).length}, файл ${(fs.statSync(file).size / 1024).toFixed(1)} КБ, ${Date.now() - t0} мс`);
}
