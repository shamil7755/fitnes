// Не проходит ли тело сквозь снаряды: node scripts/moves/clash.mjs <id> [ещё id] [--all]
// Берёт готовый src/body/moves/<id>.json и детали из src/body/gear. Сначала бегло — каждый второй кадр (--step=1 — каждый, --step=0 — пропустить) и каждая шестая точка тела,
// потом подробно, все точки, — семь кадров через равные доли и те, где беглый просмотр нашёл самое глубокое место.
// Печатает детали, внутрь которых попали точки тела, и насколько глубоко (мм). Подушки и рукояти чуть вдавлены нарочно.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { reader } from './lib/vite.mjs';
import { loadFigure, ROOT } from './lib/figure.mjs';
import { turn } from './lib/queue.mjs';
import { solid } from './lib/solid.mjs';

const args = process.argv.slice(2), all = args.includes('--all'), names = args.filter((a) => !a.startsWith('--')), from = args.find((a) => a.startsWith('--dir='))?.slice(6) ?? 'src/body/moves', step = Number(args.find((a) => a.startsWith('--step='))?.slice(7) ?? 2); // --dir=.stills — позы неподвижных картинок
await turn('count');
const server = await reader();
const { buildGear } = await server.ssrLoadModule('/src/body/gear/index.ts');
if (names.some((n) => /^s\d+$/.test(n))) await server.ssrLoadModule('/src/body/gear/stills.ts'); // только для картинок: у анимаций бывают снаряды с тем же именем
const fig = await loadFigure(), rig = fig.rig;
const owner = Array.from({ length: fig.count }, (_, v) => { let b = 0; for (let k = 1; k < 4; k++) if (fig.W[v * 4 + k] > fig.W[v * 4 + b]) b = k; return rig.joints[fig.J[v * 4 + b]].name.replace(/_(r|l)$/, '').replace(/_ease\d/, ''); });
const isHand = owner.map((n) => /^(hand|index|middle|ring|little|thumb)/.test(n));

for (const name of names) {
  const move = JSON.parse(fs.readFileSync(path.join(ROOT, from, `${name}.json`), 'utf8'));
  const keys = new Int16Array(Uint8Array.from(Buffer.from(move.keys, 'base64')).buffer), n = move.joints.length;
  const world = (i) => {
    const q = rig.joints.map(() => new THREE.Quaternion());
    const put = (j, v) => { q[rig.index.get(j)].copy(v); if (j.endsWith('_r')) q[rig.index.get(j.slice(0, -1) + 'l')].set(v.x, -v.y, -v.z, v.w); };
    for (const [j, a] of Object.entries(move.still)) put(j, new THREE.Quaternion(...a).normalize());
    move.joints.forEach((j, k) => { const o = (i * n + k) * 4; put(j, new THREE.Quaternion(keys[o], keys[o + 1], keys[o + 2], keys[o + 3]).normalize()); });
    for (const j of rig.joints) if (j.ease) q[j.i].slerpQuaternions(new THREE.Quaternion(), q[j.ease.of], j.ease.share);
    return rig.world(q, new THREE.Vector3(...(move.path?.[i] ?? move.root)));
  };
  const gear = buildGear(move.gear, null), found = new Map(), inv = new THREE.Matrix4(), p = new THREE.Vector3();
  const look = (i, each) => {
    const held = (g) => g && { p: new THREE.Vector3(...g[i]), q: new THREE.Quaternion(...g[i].slice(3)) };
    gear.pose({ bar: move.bar?.[i], lever: move.lever?.[i], grip: held(move.grip), gripL: held(move.gripL), at: Object.fromEntries(Object.entries(move.tracks ?? {}).map(([k, v]) => [k, v[i]])) });
    gear.group.updateMatrixWorld(true);
    const { P } = fig.surface(world(i));
    // Точки тела — кучками по 64: если кучка целиком в стороне от детали, её точки можно не перебирать.
    const heaps = Array.from({ length: Math.ceil(fig.count / 64) }, (_, h) => {
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let v = h * 192, end = Math.min(fig.count, h * 64 + 64) * 3; v < end; v += 3) {
        const x = P[v], y = P[v + 1], z = P[v + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      return new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    });
    let k = 0;
    gear.group.traverse((o) => {
      if (!o.isMesh) return;
      const id = k++, g = o.geometry;
      g.computeBoundingBox();
      inv.copy(o.matrixWorld).invert();
      const bb = g.boundingBox, far = bb.clone().applyMatrix4(o.matrixWorld), body = solid(g);
      for (let v = 0; v < fig.count; v++) {
        if (v % 64 === 0 && !heaps[v / 64].intersectsBox(far)) { v += 63; continue; }
        if (v % each) continue;
        p.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
        if (!far.containsPoint(p) || (isHand[v] && !all) || !bb.containsPoint(p.applyMatrix4(inv))) continue;
        if (!body.inside(p.x, p.y, p.z)) continue;
        const m = body.depth(p.x, p.y, p.z);
        const c = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), key = `${id}|${owner[v]}`, was = found.get(key);
        if (!was || m > was.deep) found.set(key, { deep: m, frame: i, part: owner[v], what: `${g.type} у ${c.toArray().map((x) => x.toFixed(2)).join(' ')}`, at: [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]].map((x) => x.toFixed(3)).join(' '), n: (was?.n ?? 0) + 1 });
        else was.n++;
      }
    });
  };
  for (let i = 0; step && i < move.count; i += step) look(i, 6);
  const spots = new Set([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((k) => Math.round(k * (move.count - 1))));
  for (const f of [...found.values()].sort((a, b) => b.deep - a.deep).slice(0, 12)) if (f.deep > 0.002) spots.add(f.frame);
  found.clear();
  for (const i of spots) look(i, 1);
  const list = [...found.values()].filter((f) => f.deep > 0.003).sort((a, b) => b.deep - a.deep);
  console.log(`${name}: ${list.length ? '' : 'тело нигде не заходит в снаряды глубже 3 мм'}`);
  for (const f of list.slice(0, 24)) console.log(`   ${(f.deep * 1000).toFixed(0).padStart(3)} мм  ${f.part.padEnd(10)} в ${f.what}, кадр ${f.frame}, точка ${f.at}, точек ${f.n}`);
  gear.dispose();
}
await server.close();
