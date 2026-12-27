// Точка внутри детали или снаружи и как глубоко: треугольники детали разложены деревом, поэтому перебирать их все не нужно.
// Точки и ответы — в местных координатах детали.
const D = [0.3713, 0.8131, 0.4481], L = Math.hypot(...D), [DX, DY, DZ] = D.map((v) => v / L); // куда считать пересечения: направление ни с чем не совпадает

export class Solid {
  constructor(geometry) {
    const pos = geometry.attributes.position, idx = geometry.index, n = Math.floor((idx ? idx.count : pos.count) / 3), T = this.T = new Float64Array(n * 9), C = new Float64Array(n * 3);
    for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) {
      const v = idx ? idx.getX(t * 3 + e) : t * 3 + e, p = [pos.getX(v), pos.getY(v), pos.getZ(v)];
      for (let a = 0; a < 3; a++) { T[t * 9 + e * 3 + a] = p[a]; C[t * 3 + a] += p[a] / 3; }
    }
    this.order = Uint32Array.from({ length: n }, (_, i) => i);
    this.root = n ? this.#build(0, n, C) : null;
  }

  #build(from, to, C) {
    const { T, order } = this, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], c0 = [...lo], c1 = [...hi];
    for (let i = from; i < to; i++) {
      const t = order[i];
      for (let a = 0; a < 3; a++) {
        for (let e = 0; e < 3; e++) { const v = T[t * 9 + e * 3 + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
        const c = C[t * 3 + a]; if (c < c0[a]) c0[a] = c; if (c > c1[a]) c1[a] = c;
      }
    }
    const node = { lo, hi, from, to, a: null, b: null };
    if (to - from > 6) {
      const axis = [0, 1, 2].sort((p, q) => (c1[q] - c0[q]) - (c1[p] - c0[p]))[0], mid = (from + to) >> 1;
      order.subarray(from, to).sort((p, q) => C[p * 3 + axis] - C[q * 3 + axis]);
      node.a = this.#build(from, mid, C); node.b = this.#build(mid, to, C);
    }
    return node;
  }

  /** Внутри ли точка: луч из неё пересекает поверхность нечётное число раз. */
  inside(x, y, z) {
    const { T, order } = this, hits = [], stack = this.root ? [this.root] : [];
    while (stack.length) {
      const n = stack.pop();
      const ax = (n.lo[0] - x) / DX, bx = (n.hi[0] - x) / DX, ay = (n.lo[1] - y) / DY, by = (n.hi[1] - y) / DY, az = (n.lo[2] - z) / DZ, bz = (n.hi[2] - z) / DZ;
      if (Math.min(bx, by, bz) < Math.max(ax, ay, az, 0)) continue;
      if (n.a) { stack.push(n.a, n.b); continue; }
      for (let i = n.from; i < n.to; i++) {
        const o = order[i] * 9, ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2];
        const px = DY * vz - DZ * vy, py = DZ * vx - DX * vz, pz = DX * vy - DY * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-18) continue;
        const sx = x - T[o], sy = y - T[o + 1], sz = z - T[o + 2], u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (DX * qx + DY * qy + DZ * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (vx * qx + vy * qy + vz * qz) / det;
        if (t >= 0) hits.push(t);
      }
    }
    hits.sort((p, q) => p - q); // общее ребро двух треугольников считается один раз
    return hits.filter((d, i) => !i || d - hits[i - 1] > 1e-7).length % 2 === 1;
  }

  /** Расстояние от точки до ближайшего места поверхности. */
  depth(x, y, z) {
    const { T, order } = this, stack = this.root ? [this.root] : [];
    const away = (n) => { const dx = Math.max(n.lo[0] - x, 0, x - n.hi[0]), dy = Math.max(n.lo[1] - y, 0, y - n.hi[1]), dz = Math.max(n.lo[2] - z, 0, z - n.hi[2]); return dx * dx + dy * dy + dz * dz; };
    let best = Infinity;
    while (stack.length) {
      const n = stack.pop();
      if (away(n) >= best) continue;
      if (n.a) { const p = away(n.a), q = away(n.b); if (p < q) stack.push(n.b, n.a); else stack.push(n.a, n.b); continue; }
      for (let i = n.from; i < n.to; i++) best = Math.min(best, toTriangle(T, order[i] * 9, x, y, z));
    }
    return Math.sqrt(best);
  }
}

/** Квадрат расстояния от точки до треугольника. */
function toTriangle(T, o, x, y, z) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az;
  const far = (s, t) => { const dx = ax + ux * s + vx * t - x, dy = ay + uy * s + vy * t - y, dz = az + uz * s + vz * t - z; return dx * dx + dy * dy + dz * dz; };
  const px = x - ax, py = y - ay, pz = z - az, d1 = ux * px + uy * py + uz * pz, d2 = vx * px + vy * py + vz * pz;
  if (d1 <= 0 && d2 <= 0) return far(0, 0);
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv;
  if (d3 >= 0 && d4 <= d3) return far(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return far(d1 / (d1 - d3 || 1), 0);
  if (d6 >= 0 && d5 <= d6) return far(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return far(0, d2 / (d2 - d6 || 1));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1); return far(1 - w, w); }
  const k = 1 / (va + vb + vc || 1);
  return far(vb * k, vc * k);
}

const trees = new WeakMap();
/** Дерево детали: строится один раз, а если форма изменилась (трос, лента) — заново. */
export function solid(geometry) {
  const pos = geometry.attributes.position, was = trees.get(geometry);
  if (was && was.pos === pos && was.version === pos.version) return was.tree;
  const tree = new Solid(geometry);
  trees.set(geometry, { pos, version: pos.version, tree });
  return tree;
}
