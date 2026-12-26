// Голова как опора для ладони, полотенца и ремней: далеко ли точка от кожи и куда кожа смотрит.
// Всё в осях сустава головы: x < 0 — справа, y — к макушке, z — к лицу; метры.
import { V, deg, rad } from './kit.mjs';

const N = 90, M = 180, STEP = Math.PI / N; // сетка направлений: 2° от макушки вниз и 2° вокруг
const LOW = 0.3; // шея тоже опора: до этой доли веса вершины считаются головой

/** Поверхность головы: для каждого направления от середины черепа — самое дальнее место кожи. */
export function skull(fig) {
  if (fig._skull) return fig._skull;
  const { rig, index, rest } = fig, h = rig.index.get('head'), o = fig.joint(fig.pose({}).world, 'head'), mid = V(0, 0.062, 0.012);
  const own = new Uint8Array(fig.count);
  for (let v = 0; v < fig.count; v++) { let s = 0; for (let k = 0; k < 4; k++) if (fig.J[v * 4 + k] === h) s += fig.W[v * 4 + k]; own[v] = s > LOW ? 1 : 0; }
  const R = new Float32Array((N + 1) * M), at = (v) => V(rest.P[v * 3], rest.P[v * 3 + 1], rest.P[v * 3 + 2]).sub(o).sub(mid);
  const dirs = Array.from({ length: (N + 1) * M }, (_, i) => { const a = Math.floor(i / M) * STEP, b = (i % M) * STEP; return [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)]; });
  for (let t = 0; t < index.length; t += 3) {
    const [i, j, k] = [index[t], index[t + 1], index[t + 2]];
    if (!own[i] || !own[j] || !own[k]) continue;
    const a = at(i), e = at(j).sub(a), f = at(k).sub(a), c = a.clone().addScaledVector(e, 1 / 3).addScaledVector(f, 1 / 3), l = c.length();
    const far = Math.atan2(Math.max(a.distanceTo(c), e.clone().add(a).distanceTo(c), f.clone().add(a).distanceTo(c)), l * 0.98), near = Math.cos(Math.min(far + 0.002, 1.5));
    c.divideScalar(l);
    // только направления рядом с треугольником
    const t0 = Math.acos(Math.min(1, Math.max(-1, c.y))), lo = Math.max(0, Math.floor((t0 - far) / STEP)), hi = Math.min(N, Math.ceil((t0 + far) / STEP));
    for (let r = lo; r <= hi; r++) for (let m = 0; m < M; m++) {
      const d = dirs[r * M + m];
      if (d[0] * c.x + d[1] * c.y + d[2] * c.z < near) continue;
      // луч из середины черепа через треугольник
      const px = d[1] * f.z - d[2] * f.y, py = d[2] * f.x - d[0] * f.z, pz = d[0] * f.y - d[1] * f.x, det = e.x * px + e.y * py + e.z * pz;
      if (Math.abs(det) < 1e-14) continue;
      const u = -(a.x * px + a.y * py + a.z * pz) / det;
      if (u < -1e-3 || u > 1.001) continue;
      const qx = -(a.y * e.z - a.z * e.y), qy = -(a.z * e.x - a.x * e.z), qz = -(a.x * e.y - a.y * e.x), w = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (w < -1e-3 || u + w > 1.002) continue;
      const s = (f.x * qx + f.y * qy + f.z * qz) / det;
      if (s > R[r * M + m]) R[r * M + m] = s;
    }
  }
  // куда луч не попал (снизу, где шея), берётся среднее по соседям
  for (let pass = 0; pass < 60; pass++) {
    let holes = 0;
    for (let i = 0; i < R.length; i++) {
      if (R[i]) continue;
      const r = Math.floor(i / M), m = i % M, list = [[r - 1, m], [r + 1, m], [r, m - 1], [r, m + 1]].map(([a, b]) => (a < 0 || a > N ? 0 : R[a * M + ((b + M) % M)])).filter(Boolean);
      if (list.length) R[i] = list.reduce((s, v) => s + v, 0) / list.length; else holes++;
    }
    if (!holes) break;
  }
  const radius = (x, y, z) => { // двойная линейная интерполяция
    const l = Math.hypot(x, y, z) || 1e-9, a = Math.acos(Math.min(1, Math.max(-1, y / l))) / STEP, b = ((Math.atan2(x, z) + 2 * Math.PI) % (2 * Math.PI)) / STEP;
    const r = Math.min(N - 1, Math.floor(a)), m = Math.floor(b) % M, u = a - r, w = b - Math.floor(b), n = (m + 1) % M;
    return (R[r * M + m] * (1 - w) + R[r * M + n] * w) * (1 - u) + (R[(r + 1) * M + m] * (1 - w) + R[(r + 1) * M + n] * w) * u;
  };
  const lift = (x, y, z) => Math.hypot(x, y, z) - radius(x, y, z); // над кожей вдоль луча
  const E = 0.004;
  /** Нормаль к коже в этом направлении (наружу). */
  const normal = (p) => {
    const v = p.clone().sub(mid);
    v.setLength(radius(v.x, v.y, v.z));
    const g = V(lift(v.x + E, v.y, v.z) - lift(v.x - E, v.y, v.z), lift(v.x, v.y + E, v.z) - lift(v.x, v.y - E, v.z), lift(v.x, v.y, v.z + E) - lift(v.x, v.y, v.z - E));
    return g.normalize();
  };
  /** Сколько от точки до кожи (минус — внутри). */
  const sd = (x, y, z) => {
    x -= mid.x; y -= mid.y; z -= mid.z;
    const l = lift(x, y, z), gx = (lift(x + E, y, z) - lift(x - E, y, z)) / (2 * E), gy = (lift(x, y + E, z) - lift(x, y - E, z)) / (2 * E), gz = (lift(x, y, z + E) - lift(x, y, z - E)) / (2 * E);
    return l / Math.hypot(gx, gy, gz);
  };
  /** Место на коже: az — вокруг от лица (0) к правому уху (90) и затылку (180), y — высота над суставом головы. */
  const at2 = (az, y) => {
    const s = -Math.sin(rad(az)), c = Math.cos(rad(az));
    let lo = 0, hi = 0.2; // ищем вдоль горизонтали от оси головы
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lift(s * m, y - mid.y, c * m) < 0) lo = m; else hi = m; }
    const p = V(s * lo, y, mid.z + c * lo);
    return { p, n: normal(p) };
  };
  /** Место на коже по направлению от середины черепа. */
  const along = (d) => { const l = d.length(), p = d.clone().multiplyScalar(radius(d.x, d.y, d.z) / l).add(mid); return { p, n: normal(p) }; };
  return (fig._skull = { mid, sd, normal, at: at2, along, joint: h, azimuth: (p) => deg(Math.atan2(-(p.x - mid.x), p.z - mid.z)) });
}

/**
 * Бедро (или другая длинная часть тела) как опора: поверхность вокруг оси a → b в нынешней позе, в мире.
 * at(t, up) — место на коже: t — доля пути от a к b, up — в какую сторону от оси смотреть.
 */
export function limb(fig, world, re, a, b, { from = -0.15, to = 1.25 } = {}) {
  const d = b.clone().sub(a), L = d.length();
  d.normalize();
  const u = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), w = d.clone().cross(u), T = 70, F = 120, R = new Float32Array((T + 1) * F), own = new Set(), part = fig.select(re), { P } = fig.surface(world, part), pos = new Map();
  part.ids.forEach((v, i) => { own.add(v); const p = V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(a); pos.set(v, [p.dot(d) / L, p.dot(u), p.dot(w)]); });
  const { index } = fig, tOf = (i) => from + (to - from) * i / T;
  for (let k = 0; k < index.length; k += 3) {
    const [i, j, m] = [index[k], index[k + 1], index[k + 2]];
    if (!own.has(i) || !own.has(j) || !own.has(m)) continue;
    const A = pos.get(i), B = pos.get(j), C = pos.get(m), lo = Math.min(A[0], B[0], C[0]), hi = Math.max(A[0], B[0], C[0]);
    for (let r = Math.max(0, Math.ceil((lo - from) / (to - from) * T)); r <= T && tOf(r) <= hi; r++) {
      // сечение треугольника плоскостью поперёк оси — отрезок
      const t = tOf(r), cut = [];
      for (const [p, q] of [[A, B], [B, C], [C, A]]) if ((p[0] - t) * (q[0] - t) <= 0 && p[0] !== q[0]) { const s = (t - p[0]) / (q[0] - p[0]); cut.push([p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s]); }
      if (cut.length < 2) continue;
      const n = 6;
      for (let s = 0; s <= n; s++) { const y = cut[0][0] + (cut[1][0] - cut[0][0]) * s / n, z = cut[0][1] + (cut[1][1] - cut[0][1]) * s / n, f = ((Math.round(Math.atan2(z, y) / (2 * Math.PI) * F) % F) + F) % F, l = Math.hypot(y, z); if (l > R[r * F + f]) R[r * F + f] = l; }
    }
  }
  for (let pass = 0; pass < 80; pass++) { // дыры — по соседям
    let holes = 0;
    for (let i = 0; i < R.length; i++) {
      if (R[i]) continue;
      const r = Math.floor(i / F), f = i % F, list = [[r - 1, f], [r + 1, f], [r, f - 1], [r, f + 1]].map(([p, q]) => (p < 0 || p > T ? 0 : R[p * F + ((q + F) % F)])).filter(Boolean);
      if (list.length) R[i] = list.reduce((s, v) => s + v, 0) / list.length; else holes++;
    }
    if (!holes) break;
  }
  const radius = (t, f) => {
    const x = Math.min(T - 1e-6, Math.max(0, (t - from) / (to - from) * T)), y = ((f / (2 * Math.PI) * F) % F + F) % F, r = Math.floor(x), m = Math.floor(y), p = x - r, q = y - m, n = (m + 1) % F;
    return (R[r * F + m] * (1 - q) + R[r * F + n] * q) * (1 - p) + (R[(r + 1) * F + m] * (1 - q) + R[(r + 1) * F + n] * q) * p;
  };
  const lift = (x, y, z) => { const p = x - a.x, q = y - a.y, s = z - a.z, t = (p * d.x + q * d.y + s * d.z) / L, h = p * u.x + q * u.y + s * u.z, k = p * w.x + q * w.y + s * w.z; return Math.hypot(h, k) - radius(t, Math.atan2(k, h)); };
  const E = 0.005, grad = (x, y, z) => V(lift(x + E, y, z) - lift(x - E, y, z), lift(x, y + E, z) - lift(x, y - E, z), lift(x, y, z + E) - lift(x, y, z - E)).multiplyScalar(1 / (2 * E));
  return {
    d, sd: (x, y, z) => lift(x, y, z) / Math.max(0.6, grad(x, y, z).length()),
    at(t, up) { const n = up.clone().addScaledVector(d, -up.dot(d)).normalize(), f = Math.atan2(n.dot(w), n.dot(u)), p = a.clone().addScaledVector(d, t * L).addScaledVector(n, radius(t, f)); return { p, n: grad(p.x, p.y, p.z).normalize() }; },
  };
}
