// Объёмная часть: из набора пересекающихся «скорлупок» мышц — одна сплошная наружная поверхность.
//   1) D — расстояние от каждого узла сетки до ближайшего треугольника (точно, только в полосе у поверхности);
//   2) E — «снаружи»: узлы дальше R от всех треугольников, достижимые от края сетки;
//   3) поверхность = всё, что ближе R к E, убрано («закрытие» шаром радиуса R): щели и карманы уже 2R запечатаны,
//      открытые места совпадают с исходной поверхностью;
//   4) шагающие кубики по полученному полю.
// Сетка — половина тела (x ≤ 0), плоскость x = 0 лежит на узлах: вторая половина — зеркало.
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

export function makeGrid(min, max, h) {
  const nx = Math.ceil((0 - min[0]) / h) + 1; // последний узел по x — ровно на плоскости x = 0
  const ny = Math.ceil((max[1] - min[1]) / h) + 1;
  const nz = Math.ceil((max[2] - min[2]) / h) + 1;
  return { nx, ny, nz, n: nx * ny * nz, h, ox: -(nx - 1) * h, oy: min[1], oz: min[2] };
}

/** Квадрат расстояния до ближайшего треугольника (в полосе band) и метка этого треугольника. */
export function splatTriangles(grid, D, F, tris, flags, band) {
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const inv = 1 / h;
  for (let t = 0, n = tris.length / 9; t < n; t++) {
    const o = t * 9;
    const ax = tris[o], ay = tris[o + 1], az = tris[o + 2], bx = tris[o + 3], by = tris[o + 4], bz = tris[o + 5], cx = tris[o + 6], cy = tris[o + 7], cz = tris[o + 8];
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - band - ox) * inv)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) + band - ox) * inv));
    if (i0 > i1) continue;
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - band - oy) * inv)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) + band - oy) * inv));
    if (j0 > j1) continue;
    const k0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - band - oz) * inv)), k1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) + band - oz) * inv));
    if (k0 > k1) continue;
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
    let nxn = aby * acz - abz * acy, nyn = abz * acx - abx * acz, nzn = abx * acy - aby * acx;
    const nl = Math.hypot(nxn, nyn, nzn);
    if (nl < 1e-14) continue;
    nxn /= nl; nyn /= nl; nzn /= nl;
    const f = flags[t];
    for (let k = k0; k <= k1; k++) {
      const pz = oz + k * h;
      for (let j = j0; j <= j1; j++) {
        const py = oy + j * h;
        let idx = i0 + nx * (j + ny * k);
        for (let i = i0; i <= i1; i++, idx++) {
          const px = ox + i * h;
          const apx = px - ax, apy = py - ay, apz = pz - az;
          const dp = apx * nxn + apy * nyn + apz * nzn;
          const cur = D[idx];
          if (dp * dp >= cur) continue;
          // ближайшая точка треугольника (Эриксон)
          const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
          let qx, qy, qz;
          if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; } else {
            const bpx = px - bx, bpy = py - by, bpz = pz - bz;
            const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
            if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; } else {
              const vc = d1 * d4 - d3 * d2;
              if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + v * abx; qy = ay + v * aby; qz = az + v * abz; } else {
                const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
                const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
                if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; } else {
                  const vb = d5 * d2 - d1 * d6;
                  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + w * acx; qy = ay + w * acy; qz = az + w * acz; } else {
                    const va = d3 * d6 - d5 * d4;
                    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
                      const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
                      qx = bx + w * (cx - bx); qy = by + w * (cy - by); qz = bz + w * (cz - bz);
                    } else {
                      const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
                      qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w;
                    }
                  }
                }
              }
            }
          }
          const dx = px - qx, dy = py - qy, dz = pz - qz;
          const d2q = dx * dx + dy * dy + dz * dz;
          if (d2q < cur) { D[idx] = d2q; F[idx] = f; }
        }
      }
    }
  }
}

/** Узлы «снаружи»: дальше R(метка) от поверхности и достижимы от граней сетки (кроме плоскости симметрии). */
export function floodExterior(grid, D, F, R) {
  const { nx, ny, nz, n } = grid;
  const R2 = R.map((r) => r * r);
  const E = new Uint8Array(n);
  let cap = 1 << 24, queue = new Int32Array(cap), head = 0, tail = 0, count = 0;
  const push = (idx) => {
    if (E[idx] || D[idx] <= R2[F[idx]]) return;
    E[idx] = 1;
    if (count === cap) { // вырастить кольцевую очередь
      const q2 = new Int32Array(cap * 2);
      for (let i = 0; i < count; i++) q2[i] = queue[(head + i) % cap];
      queue = q2; head = 0; tail = count; cap *= 2;
    }
    queue[tail] = idx; tail = (tail + 1) % cap; count++;
  };
  const sx = 1, sy = nx, sz = nx * ny;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) push(nx * (j + ny * k)); // x-минимум
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { push(i + nx * ny * k); push(i + nx * (ny - 1 + ny * k)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { push(i + nx * j); push(i + nx * (j + ny * (nz - 1))); }
  while (count) {
    const idx = queue[head]; head = (head + 1) % cap; count--;
    const i = idx % nx, j = ((idx / nx) | 0) % ny, k = (idx / sz) | 0;
    if (i > 0) push(idx - sx);
    if (i < nx - 1) push(idx + sx);
    if (j > 0) push(idx - sy);
    if (j < ny - 1) push(idx + sy);
    if (k > 0) push(idx - sz);
    if (k < nz - 1) push(idx + sz);
  }
  return E;
}

/**
 * Поле G: > 0 внутри тела, < 0 снаружи; ноль — поверхность «закрытия».
 * Точки на границе E (где расстояние до треугольников ровно R) раздуваются шарами радиуса R обратно внутрь.
 */
export function closingField(grid, D, F, E, R, extra) {
  const { nx, ny, nz, n, ox, oy, oz, h } = grid;
  const sz = nx * ny;
  const BIG = 1e3;
  // 1. точки границы E
  let cap = 1 << 22, S = new Float32Array(cap * 4), ns = 0;
  const add = (x, y, z, r) => {
    if (ns === cap) { const s2 = new Float32Array(cap * 8); s2.set(S); S = s2; cap *= 2; }
    S[ns * 4] = x; S[ns * 4 + 1] = y; S[ns * 4 + 2] = z; S[ns * 4 + 3] = r; ns++;
  };
  const steps = [[1, 0, 0, 1], [-1, 0, 0, -1], [0, 1, 0, nx], [0, -1, 0, -nx], [0, 0, 1, sz], [0, 0, -1, -sz]];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = i + nx * (j + ny * k);
    if (!E[p]) continue;
    for (const [di, dj, dk, dq] of steps) {
      const i2 = i + di, j2 = j + dj, k2 = k + dk;
      if (i2 < 0 || j2 < 0 || k2 < 0 || i2 >= nx || j2 >= ny || k2 >= nz) continue;
      const q = p + dq;
      if (E[q]) continue;
      const rq = R[F[q]];
      const gp = Math.sqrt(D[p]) - rq, gq = Math.sqrt(D[q]) - rq;
      const t = gp <= 0 ? 0 : gq >= 0 ? 1 : gp / (gp - gq);
      add(ox + (i + di * t) * h, oy + (j + dj * t) * h, oz + (k + dk * t) * h, rq);
    }
  }
  // точки у плоскости симметрии — и их отражения
  const own = ns;
  for (let s = 0; s < own; s++) if (S[s * 4] > -(S[s * 4 + 3] + extra)) add(-S[s * 4], S[s * 4 + 1], S[s * 4 + 2], S[s * 4 + 3]);
  // 2. G = min(|x − s| − R_s)
  const G = new Float32Array(n).fill(BIG);
  const inv = 1 / h;
  for (let s = 0; s < ns; s++) {
    const x = S[s * 4], y = S[s * 4 + 1], z = S[s * 4 + 2], r = S[s * 4 + 3];
    const reach = r + extra;
    const i0 = Math.max(0, Math.ceil((x - reach - ox) * inv)), i1 = Math.min(nx - 1, Math.floor((x + reach - ox) * inv));
    const j0 = Math.max(0, Math.ceil((y - reach - oy) * inv)), j1 = Math.min(ny - 1, Math.floor((y + reach - oy) * inv));
    const k0 = Math.max(0, Math.ceil((z - reach - oz) * inv)), k1 = Math.min(nz - 1, Math.floor((z + reach - oz) * inv));
    for (let k = k0; k <= k1; k++) {
      const dz = oz + k * h - z, dz2 = dz * dz;
      for (let j = j0; j <= j1; j++) {
        const dy = oy + j * h - y, dyz = dy * dy + dz2;
        let idx = i0 + nx * (j + ny * k);
        for (let i = i0; i <= i1; i++, idx++) {
          const dx = ox + i * h - x;
          const d2 = dx * dx + dyz;
          const lim = G[idx] + r;
          if (d2 < lim * lim) G[idx] = Math.sqrt(d2) - r;
        }
      }
    }
  }
  // 3. знак: в E — отрицательное расстояние до поверхности, глубоко внутри — «далеко внутри»
  for (let p = 0; p < n; p++) if (E[p]) G[p] = G[p] >= BIG ? -BIG : -(G[p] + 2 * R[F[p]]);
  return { G, samples: own };
}

/**
 * Затянуть впадину: рядом с отрезком a–b поверхность берётся как после закрытия большим шаром R.
 * Переход плавный: до r0 от отрезка — полностью, к r1 сходит на нет. Поле G меняется на месте.
 */
export function sealHollow(grid, G, E, tris, { a, b = a, r0, r1, R, extra }) {
  const { nx, ny, nz, ox, oy, oz, h } = grid, far = r1 + R + extra + 2 * h;
  const cut = (lo, hi, o, n) => [Math.max(0, Math.floor((lo - far - o) / h)), Math.min(n - 1, Math.ceil((hi + far - o) / h))];
  const [i0, i1] = cut(Math.min(a[0], b[0]), Math.max(a[0], b[0]), ox, nx), [j0, j1] = cut(Math.min(a[1], b[1]), Math.max(a[1], b[1]), oy, ny), [k0, k1] = cut(Math.min(a[2], b[2]), Math.max(a[2], b[2]), oz, nz);
  const sub = { nx: i1 - i0 + 1, ny: j1 - j0 + 1, nz: k1 - k0 + 1, h, ox: ox + i0 * h, oy: oy + j0 * h, oz: oz + k0 * h };
  sub.n = sub.nx * sub.ny * sub.nz;
  const band = R + extra, D = new Float32Array(sub.n).fill(band * band), F = new Uint8Array(sub.n), near = [];
  const lo = [sub.ox, sub.oy, sub.oz], hi = [ox + i1 * h, oy + j1 * h, oz + k1 * h];
  for (let t = 0; t < tris.length; t += 9) {
    let ok = true;
    for (let e = 0; e < 3 && ok; e++) ok = Math.min(tris[t + e], tris[t + 3 + e], tris[t + 6 + e]) < hi[e] + band && Math.max(tris[t + e], tris[t + 3 + e], tris[t + 6 + e]) > lo[e] - band;
    if (ok) for (let e = 0; e < 9; e++) near.push(tris[t + e]);
  }
  splatTriangles(sub, D, F, near, new Uint8Array(near.length / 9), band);
  const E2 = new Uint8Array(sub.n), to = (i, j, k) => i + i0 + nx * (j + j0 + ny * (k + k0));
  for (let k = 0, p = 0; k < sub.nz; k++) for (let j = 0; j < sub.ny; j++) for (let i = 0; i < sub.nx; i++, p++) E2[p] = E[to(i, j, k)] && D[p] > R * R ? 1 : 0;
  const big = closingField(sub, D, F, E2, [R], extra).G, clip = (v) => Math.max(-extra, Math.min(extra, v));
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  for (let k = 0, p = 0; k < sub.nz; k++) for (let j = 0; j < sub.ny; j++) for (let i = 0; i < sub.nx; i++, p++) {
    const x = sub.ox + i * h - a[0], y = sub.oy + j * h - a[1], z = sub.oz + k * h - a[2];
    const t = dd ? Math.min(1, Math.max(0, (x * d[0] + y * d[1] + z * d[2]) / dd)) : 0;
    const m = Math.min(1, Math.max(0, (r1 - Math.hypot(x - t * d[0], y - t * d[1], z - t * d[2])) / (r1 - r0)));
    if (!m) continue;
    const q = to(i, j, k), w = m * m * (3 - 2 * m);
    G[q] = clip(G[q]) * (1 - w) + clip(big[p]) * w;
  }
  return near.length / 9;
}

/** Шагающие кубики по полю G (поверхность — G = 0, внутри G > 0). Вершины общие у соседних кубиков. */
export function marchingCubes(grid, G) {
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const sy = nx, sz = nx * ny;
  let vcap = 1 << 20, P = new Float32Array(vcap * 3), nv = 0;
  let icap = 1 << 22, I = new Uint32Array(icap), ni = 0;
  const cache = new Map();
  const vert = (a, axis, step) => { // вершина на ребре сетки от узла a вдоль оси
    const key = a * 3 + axis;
    let v = cache.get(key);
    if (v !== undefined) return v;
    const ga = G[a], gb = G[a + step];
    const t = ga / (ga - gb);
    const i = a % nx, j = ((a / nx) | 0) % ny, k = (a / sz) | 0;
    if (nv === vcap) { const p2 = new Float32Array(vcap * 6); p2.set(P); P = p2; vcap *= 2; }
    P[nv * 3] = ox + (i + (axis === 0 ? t : 0)) * h;
    P[nv * 3 + 1] = oy + (j + (axis === 1 ? t : 0)) * h;
    P[nv * 3 + 2] = oz + (k + (axis === 2 ? t : 0)) * h;
    cache.set(key, nv);
    return nv++;
  };
  const ev = new Int32Array(12);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) {
    let q = nx * (j + ny * k);
    for (let i = 0; i < nx - 1; i++, q++) {
      const q1 = q + 1, qy = q + sy, q1y = q1 + sy, qz = q + sz, q1z = q1 + sz, qyz = qy + sz, q1yz = q1y + sz;
      let ci = 0;
      if (G[q] < 0) ci |= 1;
      if (G[q1] < 0) ci |= 2;
      if (G[q1y] < 0) ci |= 4;
      if (G[qy] < 0) ci |= 8;
      if (G[qz] < 0) ci |= 16;
      if (G[q1z] < 0) ci |= 32;
      if (G[q1yz] < 0) ci |= 64;
      if (G[qyz] < 0) ci |= 128;
      const bits = edgeTable[ci];
      if (!bits) continue;
      if (bits & 1) ev[0] = vert(q, 0, 1);
      if (bits & 2) ev[1] = vert(q1, 1, sy);
      if (bits & 4) ev[2] = vert(qy, 0, 1);
      if (bits & 8) ev[3] = vert(q, 1, sy);
      if (bits & 16) ev[4] = vert(qz, 0, 1);
      if (bits & 32) ev[5] = vert(q1z, 1, sy);
      if (bits & 64) ev[6] = vert(qyz, 0, 1);
      if (bits & 128) ev[7] = vert(qz, 1, sy);
      if (bits & 256) ev[8] = vert(q, 2, sz);
      if (bits & 512) ev[9] = vert(q1, 2, sz);
      if (bits & 1024) ev[10] = vert(q1y, 2, sz);
      if (bits & 2048) ev[11] = vert(qy, 2, sz);
      for (let o = ci << 4; triTable[o] !== -1; o += 3) {
        const a = ev[triTable[o]], b = ev[triTable[o + 1]], c = ev[triTable[o + 2]];
        if (a === b || b === c || a === c) continue;
        if (ni + 3 > icap) { const i2 = new Uint32Array(icap * 2); i2.set(I); I = i2; icap *= 2; }
        I[ni++] = a; I[ni++] = b; I[ni++] = c;
      }
    }
  }
  return { positions: P.slice(0, nv * 3), indices: I.slice(0, ni) };
}
