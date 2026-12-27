// Не проходит ли тело сквозь снаряды: node scripts/moves/clash.mjs <id> [ещё id] [--all]
// Берёт готовый src/body/moves/<id>.json и детали из src/body/gear, проверяет несколько кадров.
// Печатает детали, внутрь которых попали точки тела, и насколько глубоко (мм). Подушки и рукояти чуть вдавлены нарочно.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { reader } from './lib/vite.mjs';
import { loadFigure, ROOT } from './lib/figure.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), all = args.includes('--all'), names = args.filter((a) => !a.startsWith('--')), from = args.find((a) => a.startsWith('--dir='))?.slice(6) ?? 'src/body/moves'; // --dir=.stills — позы неподвижных картинок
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
  const gear = buildGear(move.gear, null), found = new Map(), ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), p = new THREE.Vector3(), tri = new THREE.Triangle(), near = new THREE.Vector3();
  const spots = [...new Set([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((k) => Math.round(k * (move.count - 1))))];
  for (const i of spots) {
    const held = (g) => g && { p: new THREE.Vector3(...g[i]), q: new THREE.Quaternion(...g[i].slice(3)) };
    gear.pose({ bar: move.bar?.[i], lever: move.lever?.[i], grip: held(move.grip), gripL: held(move.gripL), at: Object.fromEntries(Object.entries(move.tracks ?? {}).map(([k, v]) => [k, v[i]])) });
    gear.group.updateMatrixWorld(true);
    const { P } = fig.surface(world(i));
    // Точки тела — кучками по 64: если кучка целиком в стороне от детали, её точки можно не перебирать.
    const heaps = Array.from({ length: Math.ceil(fig.count / 64) }, (_, h) => { const b = new THREE.Box3(); for (let v = h * 64; v < Math.min(fig.count, h * 64 + 64); v++) b.expandByPoint(p.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); return b; });
    let k = 0;
    gear.group.traverse((o) => {
      if (!o.isMesh) return;
      const id = k++, g = o.geometry, pos = g.attributes.position;
      g.computeBoundingBox();
      inv.copy(o.matrixWorld).invert();
      const bb = g.boundingBox, far = bb.clone().applyMatrix4(o.matrixWorld), side = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      for (let v = 0; v < fig.count; v++) {
        if (v % 64 === 0 && !heaps[v / 64].intersectsBox(far)) { v += 63; continue; }
        p.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
        if (!far.containsPoint(p) || (isHand[v] && !all) || !bb.containsPoint(p.applyMatrix4(inv))) continue;
        ray.set(p, new THREE.Vector3(0.3713, 0.8131, 0.4481).normalize());
        const hits = ray.intersectObject(side, false).map((h) => h.distance).filter((d, i, a) => !i || d - a[i - 1] > 1e-7);
        if (hits.length % 2 === 0) continue;
        let m = Infinity;
        const cnt = g.index ? g.index.count : pos.count;
        for (let t = 0; t < cnt; t += 3) {
          const [a, b, c] = [0, 1, 2].map((e) => (g.index ? g.index.getX(t + e) : t + e));
          tri.a.fromBufferAttribute(pos, a); tri.b.fromBufferAttribute(pos, b); tri.c.fromBufferAttribute(pos, c);
          tri.closestPointToPoint(p, near);
          m = Math.min(m, near.distanceTo(p));
        }
        const c = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), key = `${id}|${owner[v]}`, was = found.get(key);
        if (!was || m > was.deep) found.set(key, { deep: m, frame: i, part: owner[v], what: `${g.type} у ${c.toArray().map((x) => x.toFixed(2)).join(' ')}`, at: [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]].map((x) => x.toFixed(3)).join(' '), n: (was?.n ?? 0) + 1 });
        else was.n++;
      }
    });
  }
  const list = [...found.values()].filter((f) => f.deep > 0.003).sort((a, b) => b.deep - a.deep);
  console.log(`${name}: ${list.length ? '' : 'тело нигде не заходит в снаряды глубже 3 мм'}`);
  for (const f of list.slice(0, 24)) console.log(`   ${(f.deep * 1000).toFixed(0).padStart(3)} мм  ${f.part.padEnd(10)} в ${f.what}, кадр ${f.frame}, точка ${f.at}, точек ${f.n}`);
  gear.dispose();
}
await server.close();
