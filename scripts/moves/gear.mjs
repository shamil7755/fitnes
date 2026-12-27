// Снаряд о снаряд: node scripts/moves/gear.mjs n<номер>… — насколько подвижные части заходят друг в друга и какой между ними зазор (мм).
// clash.mjs сравнивает со снарядами только тело; здесь — гантель о гантель, гриф о стойку, рычаг о раму. Ленты, тросы и цепи меняют форму: их строки не в счёт.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { reader } from './lib/vite.mjs';
import { ROOT } from './lib/figure.mjs';
import { turn } from './lib/queue.mjs';

await turn('count');
const server = await reader();
const { buildGear } = await server.ssrLoadModule('/src/body/gear/index.ts');
for (const name of process.argv.slice(2)) {
  const move = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/body/moves', `${name}.json`), 'utf8'));
  const gear = buildGear(move.gear, null), meshes = [], n = move.count;
  const pose = (i) => { const held = (g) => g && { p: new THREE.Vector3(...g[i]), q: new THREE.Quaternion(...g[i].slice(3)) };
    gear.pose({ bar: move.bar?.[i], lever: move.lever?.[i], grip: held(move.grip), gripL: held(move.gripL), at: Object.fromEntries(Object.entries(move.tracks ?? {}).map(([k, v]) => [k, v[i]])) }); gear.group.updateMatrixWorld(true); };
  gear.group.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
  const frames = [...new Set(Array.from({ length: 13 }, (_, k) => Math.round(k / 12 * (n - 1))))], M = frames.map((i) => { pose(i); return meshes.map((m) => m.matrixWorld.clone()); });
  const same = (a, b) => { const r = M.map((m) => m[a].clone().invert().multiply(m[b]).elements); return r.every((e) => e.every((x, k) => Math.abs(x - r[0][k]) < 2e-4)); };
  const body = meshes.map(() => -1); let bodies = 0;
  meshes.forEach((_, a) => { if (body[a] >= 0) return; body[a] = bodies; for (let b = a + 1; b < meshes.length; b++) if (body[b] < 0 && same(a, b)) body[b] = bodies; bodies++; });
  const tris = meshes.map((m) => { const g = m.geometry, p = g.attributes.position, c = g.index ? g.index.count : p.count, out = []; for (let t = 0; t < c; t += 3) out.push([0, 1, 2].map((e) => new THREE.Vector3().fromBufferAttribute(p, g.index ? g.index.getX(t + e) : t + e))); g.computeBoundingBox(); return out; });
  const samples = tris.map((list) => { const seen = new Map(); for (const [a, b, c] of list) { const k = Math.min(6, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / 0.02))); for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const q = a.clone().multiplyScalar(i / k).addScaledVector(b, j / k).addScaledVector(c, (k - i - j) / k); seen.set(q.toArray().map((x) => x.toFixed(3)).join(), q); } } return [...seen.values()]; });
  const ray = new THREE.Raycaster(), tri = new THREE.Triangle(), near = new THREE.Vector3(), dir = new THREE.Vector3(0.3713, 0.8131, 0.4481).normalize(), best = new Map();
  frames.forEach((i, f) => meshes.forEach((a, ai) => meshes.forEach((b, bi) => {
    if (body[ai] === body[bi]) return;
    const boxA = a.geometry.boundingBox.clone().applyMatrix4(M[f][ai]), boxB = b.geometry.boundingBox.clone().applyMatrix4(M[f][bi]).expandByScalar(0.05);
    if (!boxA.intersectsBox(boxB)) return;
    const to = M[f][bi].clone().invert().multiply(M[f][ai]), local = b.geometry.boundingBox.clone().expandByScalar(0.05), side = new THREE.Mesh(b.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    let gap = Infinity, deep = 0;
    for (const s of samples[ai]) {
      const q = s.clone().applyMatrix4(to);
      if (!local.containsPoint(q)) continue;
      let m = Infinity;
      for (const [x, y, z] of tris[bi]) { tri.set(x, y, z); tri.closestPointToPoint(q, near); m = Math.min(m, near.distanceTo(q)); }
      if (b.geometry.boundingBox.containsPoint(q)) { ray.set(q, dir); const hits = ray.intersectObject(side, false).map((h) => h.distance).filter((d, k, l) => !k || d - l[k - 1] > 1e-7); if (hits.length % 2) { deep = Math.max(deep, m); continue; } }
      gap = Math.min(gap, m);
    }
    const key = [Math.min(ai, bi), Math.max(ai, bi)].join('|'), was = best.get(key) ?? { gap: Infinity, deep: 0 };
    if (deep > was.deep) { was.deep = deep; was.df = i; } if (gap < was.gap) { was.gap = gap; was.gf = i; }
    best.set(key, was);
  })));
  const say = (k) => { const m = meshes[k], c = m.geometry.boundingBox.getSize(new THREE.Vector3()); return `${m.geometry.type.replace('Geometry', '')} ${c.toArray().map((x) => x.toFixed(2)).join('×')} (тело ${body[k]})`; };
  const rows = [...best].map(([k, v]) => ({ k: k.split('|').map(Number), ...v })).filter((r) => r.deep > 0.0005 || r.gap < 0.03).sort((a, b) => b.deep - a.deep || a.gap - b.gap);
  console.log(`${name}: тел ${bodies}, ${rows.length ? '' : 'ближе 30 мм ничего нет'}`);
  for (const r of rows.slice(0, 14)) console.log(`   ${r.deep > 0.0005 ? `ВНУТРИ ${(r.deep * 1000).toFixed(1)} мм, кадр ${r.df}` : `зазор ${(r.gap * 1000).toFixed(1)} мм, кадр ${r.gf}`}: ${say(r.k[0])} — ${say(r.k[1])}`);
  gear.dispose();
}
await server.close();
