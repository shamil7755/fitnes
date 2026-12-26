// Манжета на голеностопе для блока: где она сидит на голени, форма ноги под ней и куда приходит трос (сама манжета — в src/body/gear/cable.ts).
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { wheelOf } from './cable.mjs';

/** Те же размеры, что в cable.ts: лента манжеты, петля с кольцом, карабин. */
const FINE = 64; // лучей по кругу при измерении кожи
const PAD = 0.009, LOOP = 0.007, RING = 0.034, HOOK = 0.056;

/** Лента не заходит в ложбинки между сухожилиями: вместо кожи — натянутая вокруг неё нить. radii — радиусы по кругу, cols — сколько углов вернуть. */
function taut(radii, cols) {
  const n = radii.length, p = radii.map((r, i) => { const f = i / n * 2 * Math.PI; return [r * Math.sin(f), r * Math.cos(f)]; }), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const line = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
  const hull = [...half(line), ...half(line.reverse())];
  return Array.from({ length: cols }, (_, c) => {
    const f = c / cols * 2 * Math.PI, dx = Math.sin(f), dy = Math.cos(f);
    return Math.min(...hull.map((a, i) => { // луч из середины до стороны многоугольника
      const b = hull[(i + 1) % hull.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex, t = (a[0] * ey - a[1] * ex) / den;
      return den > 1e-9 && t > 0 ? t : Infinity;
    }));
  });
}

/**
 * Манжета: side — нога, up — середина ленты над голеностопным суставом, high — её ширина, ring — где кольцо: 0 — спереди, 90 — снаружи, 180 — сзади, −90 — изнутри, °.
 * worlds — несколько поз: стопа чуть меняет форму голени, и лента облегает её во всех.
 * Возвращает { gear, track(world), end(from, t) }: манжета для снаряда, её место в кадре и конец троса.
 */
export function cuffOn(fig, worlds, { side = 'r', ring = 0, up = 0.062, high = 0.066, rows = 3, cols = 16 } = {}) {
  const w0 = fig.pose({}).world, a = fig.joint(w0, 'foot_' + side), k = fig.joint(w0, 'shin_' + side), shin = fig.rig.index.get('shin_' + side), out = side === 'r' ? -1 : 1;
  const y = k.clone().sub(a).normalize(), x = y.clone().cross(V(0, 0, 1)).normalize(), z = x.clone().cross(y);
  // середина сечения ноги: сначала ось голени, потом сдвиг к середине кожи
  const own = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().addScaledVector(y, up));
  const part = new Set(fig.select(/^(shin|foot)/, (p) => p[0] * out > 0).ids), tri = [];
  for (let i = 0; i < fig.index.length; i += 3) if ([0, 1, 2].every((e) => part.has(fig.index[i + e]))) tri.push([fig.index[i], fig.index[i + 1], fig.index[i + 2]]);
  const inv = w0[shin].clone().invert(), ray = new THREE.Ray(), hit = V(0, 0, 0), T = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  const measure = (world) => {
    const { P } = fig.surface(world), m = world[shin].clone().multiply(inv).multiply(own).invert();
    const near = tri.map((t) => t.map((v) => V(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]).applyMatrix4(m))).filter((t) => Math.min(...t.map((p) => p.y)) < high && Math.max(...t.map((p) => p.y)) > -high && t.every((p) => Math.hypot(p.x, p.z) < 0.12));
    return Array.from({ length: rows }, (_, r) => Array.from({ length: FINE }, (_, c) => {
      const f = c / FINE * 2 * Math.PI;
      ray.set(V(0, (r / (rows - 1) - 0.5) * high, 0), V(out * Math.sin(f), 0, Math.cos(f)));
      let far = 0;
      for (const t of near) { t.forEach((p, i) => T[i].copy(p)); if (ray.intersectTriangle(T[0], T[1], T[2], false, hit)) far = Math.max(far, hit.distanceTo(ray.origin)); }
      return far;
    }));
  };
  const at = (r, c) => { const f = c / FINE * 2 * Math.PI; return V(out * r * Math.sin(f), 0, r * Math.cos(f)); };
  for (let i = 0; i < 4; i++) { const s = measure(w0), c = V(0, 0, 0); for (const row of s) row.forEach((r, n) => c.add(at(r, n))); own.multiply(new THREE.Matrix4().makeTranslation(...c.divideScalar(rows * FINE).toArray())); }
  const all = worlds.map(measure), full = all[0].map((row, r) => row.map((_, c) => Math.max(...all.map((s) => s[r][c])))), skin = full.map((row) => taut(row, cols).map((v) => round(v, 1e4)));
  const f = ((ring % 360) + 360) % 360 / 360 * cols, mid = skin.map((row) => { const i = Math.floor(f); return row[i % cols] + (row[(i + 1) % cols] - row[i % cols]) * (f - i); }), rho = (mid[Math.floor((rows - 1) / 2)] + mid[Math.ceil((rows - 1) / 2)]) / 2 + PAD + LOOP;
  const nu = V(out * Math.sin(rad(ring)), 0, Math.cos(rad(ring)));
  return {
    gear: { side, ring, high, skin },
    /** Насколько меняется форма ноги под лентой в этих позах, м. */
    spread: Math.max(...all.map((s) => Math.max(...s.flatMap((row, r) => row.map((v, c) => full[r][c] - v))))),
    /** Середина ленты и её поворот в этой позе. */
    track(world) {
      const m = world[shin].clone().multiply(inv).multiply(own), p = V(0, 0, 0), q = new THREE.Quaternion();
      m.decompose(p, q, V(1, 1, 1));
      return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
    },
    /** Конец троса: кольцо откидывается к ролику, за ним карабин. from — блочная стойка или точка, откуда идёт трос; t — кадр из track. */
    end(from, t) {
      const p = V(...t), q = new THREE.Quaternion(...t.slice(3)), h = nu.clone().multiplyScalar(rho).applyQuaternion(q).add(p), wheel = from.isVector3 ? from : wheelOf(from);
      const d = wheel.clone().sub(h).applyQuaternion(q.clone().invert()), b = Math.atan2(d.y, Math.max(1e-6, d.dot(nu))), e = nu.clone().multiplyScalar(Math.cos(b)).add(V(0, Math.sin(b), 0)).multiplyScalar(RING).applyQuaternion(q).add(h);
      return e.addScaledVector(wheel.clone().sub(e).normalize(), HOOK);
    },
  };
}
