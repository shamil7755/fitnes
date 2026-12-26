// Ботинок по коже правой стопы и голени (для роликов, коньков и лыж) и где он в каждом кадре.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { SIDES, Y, spin } from './body.mjs';

const s3 = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** Подошва под голеностопом: в покое носок смотрит наружу на yaw °, голеностоп на lift выше неё. */
export function soleOf(fig) {
  if (fig._under) return fig._under;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), part = fig.select(/^(foot|toes)_r/);
  let low = Infinity;
  for (const v of part.ids) low = Math.min(low, fig.rest.P[v * 3 + 1]);
  return (fig._under = { yaw: deg(Math.atan2(a.x - t.x, t.z - a.z)), lift: a.y - low, low });
}

/** Сечения ботинка высотой top от подошвы; n — точек в сечении, gap — зазор до кожи, wall — толщина стенки. Возвращает числа для снаряда boots.
 * Каждая точка едет с голенью в той же доле, что и ближайшая к ней кожа, поэтому при сгибе голеностопа нога не выходит из ботинка. */
export function boot(fig, { top = 0.2, n = 22, gap = 0.003, wall = 0.005, thick = 0.012 } = {}) {
  const { yaw, low } = soleOf(fig), a = fig.joint(fig.pose({}).world, 'foot_r'), part = fig.select(/^(foot|toes|shin)_r/, undefined, 0.3), own = new Set(part.ids), Q = spin(Y, yaw), pts = new Map();
  for (const v of part.ids) { const p = V(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(a).applyQuaternion(Q); p.y += a.y - low; pts.set(v, p); }
  const tris = [];
  for (let i = 0; i < fig.index.length; i += 3) { const t = [fig.index[i], fig.index[i + 1], fig.index[i + 2]]; if (t.every((v) => own.has(v))) tris.push(t.map((v) => pts.get(v))); }
  /** Сечение плоскостью через o вдоль x и d: точки [вбок, вдоль d], только со стороны d. */
  const cut = (o, d) => {
    const nor = V(0, -d.z, d.y), list = [], h = (p) => (p.y - o.y) * nor.y + (p.z - o.z) * nor.z;
    for (const t of tris) for (let e = 0; e < 3; e++) { const p = t[e], q = t[(e + 1) % 3], u = h(p), v = h(q); if (u * v > 0 || u === v) continue; const r = p.clone().lerp(q, u / (u - v)), w = (r.y - o.y) * d.y + (r.z - o.z) * d.z; if (w > 0.002) list.push([r.x, w]); }
    return list;
  };
  const tip = Math.max(...[...pts.values()].map((p) => p.z)), yc = 0.135, zc = 0.078, down = V(0, -1, 0), cuts = [];
  for (const f of [0.006, 0.014, 0.028, 0.048, 0.072]) cuts.push({ o: V(0, yc, tip - f), d: down, k: 0 });
  cuts.push({ o: V(0, yc, (tip - 0.072 + zc) / 2), d: down, k: 0 });
  for (let i = 0; i <= 9; i++) { const f = rad(10 * i); cuts.push({ o: V(0, yc, zc), d: V(0, -Math.cos(f), -Math.sin(f)), k: 0.35 * s3((i - 5) / 4) }); }
  const up = Math.max(2, Math.round((top - yc) / 0.018));
  for (let i = 1; i <= up; i++) { const y = yc + ((top - yc) * i) / up; cuts.push({ o: V(0, y, zc), d: V(0, 0, -1), k: 0.35 + 0.65 * s3((y - yc) / 0.05) }); }
  // опорные прямые вокруг каждого сечения, отодвинутые на зазор; вдоль ботинка они сглажены, но нигде не ближе к коже
  const dirs = Array.from({ length: n }, (_, j) => { const f = (j / n) * Math.PI * 2; return [Math.cos(f), Math.sin(f)]; });
  const raw = cuts.map(({ o, d }, i) => { const c = cut(o, d); return dirs.map(([x, y]) => Math.max(...c.map(([u, w]) => u * x + w * y)) + gap + (i < 5 ? 0.0035 : 0)); }); // у носка сечения редкие: запас побольше
  // отступ вдоль d отсчитан от разных начал: для сглаживания он пересчитан к середине сечения
  const mid = cuts.map(({ o, d }) => { const c = cut(o, d), w = c.map((p) => p[1]), u = c.map((p) => p[0]); return [(Math.min(...u) + Math.max(...u)) / 2, (Math.min(...w) + Math.max(...w)) / 2]; });
  const own2 = raw.map((r, i) => r.map((v, j) => v - mid[i][0] * dirs[j][0] - mid[i][1] * dirs[j][1]));
  const soft = own2.map((r, i) => r.map((v, j) => { const p = own2[Math.max(0, i - 1)][j], q = own2[Math.min(own2.length - 1, i + 1)][j]; return i > 2 ? Math.max(v, (p + 2 * v + q) / 4) : v; }));
  const rings = cuts.map(({ o, d, k }, i) => ({
    o: [round(o.y), round(o.z)], d: [round(d.y, 1e5), round(d.z, 1e5)], k: round(k, 1e3),
    p: dirs.map(([a1, b1], j) => { const [a2, b2] = dirs[(j + 1) % n], c1 = soft[i][j], c2 = soft[i][(j + 1) % n], D = a1 * b2 - a2 * b1; return [round((c1 * b2 - c2 * b1) / D + mid[i][0]), round((a1 * c2 - a2 * c1) / D + mid[i][1])]; }),
  }));
  for (const r of rings.slice(0, 2)) r.o[1] = round(r.o[1] + 0.004);
  const leg = fig.rig.index.get('shin_r'), share = (v) => { let s = 0; for (let e = 0; e < 4; e++) if (fig.J[v * 4 + e] === leg) s += fig.W[v * 4 + e]; return s; }, P = V(0, 0, 0);
  for (const r of rings) r.k = r.p.map(([x, w]) => {
    P.set(x, r.o[0] + r.d[0] * w, r.o[1] + r.d[1] * w);
    const near = [...pts].map(([v, p]) => [p.distanceToSquared(P), v]).sort((a1, b1) => a1[0] - b1[0]).slice(0, 4).map(([q, v]) => [1 / (q + 1e-6), share(v)]);
    return round(near.reduce((s, [q, e]) => s + q * e, 0) / near.reduce((s, [q]) => s + q, 0), 1e2);
  });
  // контур подошвы — чуть шире стопы у пола
  const near = [...pts.values()].filter((p) => p.y < 0.035), m = 30, line = Array.from({ length: m }, (_, j) => { const f = (j / m) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); return [c, s, Math.max(...near.map((p) => p.x * c + p.z * s)) + gap + wall]; });
  const sole = line.map(([a1, b1, c1], j) => { const [a2, b2, c2] = line[(j + 1) % m], D = a1 * b2 - a2 * b1; return [round((c1 * b2 - c2 * b1) / D), round((a1 * c2 - a2 * c1) / D)]; });
  return { rings, wall, sole, thick };
}

/** Где подошва и голень (в осях подошвы) у обеих ног: пути для снаряда boots. */
export function bootTracks(fig, world) {
  const { yaw, low } = soleOf(fig), rest = (fig._restWorld ??= fig.pose({}).world), out = {}, one = V(1, 1, 1);
  for (const s of SIDES) {
    const a = fig.joint(rest, 'foot_' + s), S0 = new THREE.Matrix4().compose(V(a.x, low, a.z), spin(Y, s === 'r' ? -yaw : yaw), one);
    for (const bone of ['foot', 'shin']) {
      const i = fig.rig.index.get(`${bone}_${s}`), p = V(0, 0, 0), q = new THREE.Quaternion();
      world[i].clone().multiply(rest[i].clone().invert()).multiply(S0).decompose(p, q, V(0, 0, 0));
      out[bone + (s === 'r' ? 'R' : 'L')] = [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
    }
  }
  return out;
}
