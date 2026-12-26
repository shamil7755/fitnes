// Работа с треугольной сеткой: связность, сглаживание, нормали, дробление рёбер.

/** Соседи вершин в сжатом виде (сосед повторяется столько раз, сколько общих треугольников). */
export function adjacency(nv, I) {
  const deg = new Uint32Array(nv + 1);
  for (let t = 0; t < I.length; t++) deg[I[t] + 1] += 2;
  for (let v = 0; v < nv; v++) deg[v + 1] += deg[v];
  const start = deg.slice(), fill = deg.slice(0, nv), nbr = new Uint32Array(I.length * 2);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    nbr[fill[a]++] = b; nbr[fill[a]++] = c;
    nbr[fill[b]++] = a; nbr[fill[b]++] = c;
    nbr[fill[c]++] = a; nbr[fill[c]++] = b;
  }
  return { start, nbr };
}

/** Оставить только самый большой связный кусок. */
export function largestComponent(nv, I) {
  const parent = new Uint32Array(nv);
  for (let v = 0; v < nv; v++) parent[v] = v;
  const find = (v) => { while (parent[v] !== v) { parent[v] = parent[parent[v]]; v = parent[v]; } return v; };
  for (let t = 0; t < I.length; t += 3) {
    const a = find(I[t]), b = find(I[t + 1]), c = find(I[t + 2]);
    if (a !== b) parent[b] = a;
    const a2 = find(a);
    if (a2 !== c) parent[find(c)] = a2;
  }
  const count = new Map();
  for (let t = 0; t < I.length; t += 3) { const r = find(I[t]); count.set(r, (count.get(r) ?? 0) + 1); }
  let best = -1, bestN = 0;
  for (const [r, n] of count) if (n > bestN) { best = r; bestN = n; }
  const out = new Uint32Array(bestN * 3);
  let o = 0;
  for (let t = 0; t < I.length; t += 3) if (find(I[t]) === best) { out[o++] = I[t]; out[o++] = I[t + 1]; out[o++] = I[t + 2]; }
  return { indices: out, parts: count.size, dropped: I.length / 3 - bestN };
}

/** Выбросить неиспользуемые вершины. */
export function compact(P, I, extra = []) {
  const nv = P.length / 3, map = new Int32Array(nv).fill(-1);
  let n = 0;
  for (let t = 0; t < I.length; t++) if (map[I[t]] < 0) map[I[t]] = n++;
  const P2 = new Float32Array(n * 3);
  for (let v = 0; v < nv; v++) if (map[v] >= 0) { P2[map[v] * 3] = P[v * 3]; P2[map[v] * 3 + 1] = P[v * 3 + 1]; P2[map[v] * 3 + 2] = P[v * 3 + 2]; }
  const I2 = new Uint32Array(I.length);
  for (let t = 0; t < I.length; t++) I2[t] = map[I[t]];
  return { positions: P2, indices: I2, map };
}

export function signedVolume(P, I) {
  let v = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) + P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
  }
  return v / 6;
}

export function area(P, I) {
  let s = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  return s;
}

/**
 * Сглаживание Таубина (без усадки). Вершины на плоскости симметрии x = 0 остаются на ней:
 * сосед на плоскости учтён один раз, остальные дважды — как будто есть зеркальная половина.
 */
export function taubin(P, I, iters, lambda = 0.5, mu = -0.53) {
  const nv = P.length / 3;
  const { start, nbr } = adjacency(nv, I);
  const onPlane = new Uint8Array(nv);
  for (let v = 0; v < nv; v++) if (P[v * 3] === 0) onPlane[v] = 1;
  const Q = new Float32Array(P.length);
  const pass = (k) => {
    for (let v = 0; v < nv; v++) {
      let x = 0, y = 0, z = 0;
      const s = start[v], e = start[v + 1];
      for (let q = s; q < e; q++) { const n = nbr[q] * 3; x += P[n]; y += P[n + 1]; z += P[n + 2]; }
      const c = e - s;
      if (!c) { Q[v * 3] = P[v * 3]; Q[v * 3 + 1] = P[v * 3 + 1]; Q[v * 3 + 2] = P[v * 3 + 2]; continue; }
      Q[v * 3] = onPlane[v] ? 0 : P[v * 3] + k * (x / c - P[v * 3]);
      Q[v * 3 + 1] = P[v * 3 + 1] + k * (y / c - P[v * 3 + 1]);
      Q[v * 3 + 2] = P[v * 3 + 2] + k * (z / c - P[v * 3 + 2]);
    }
    P.set(Q);
  };
  for (let it = 0; it < iters; it++) { pass(lambda); pass(mu); }
}

/** Разгладить только отмеченные места: mask 0…1 — сила в точке. Точки на плоскости симметрии с неё не сходят. */
export function relax(P, I, mask, iters) {
  const nv = P.length / 3, adj = adjacency(nv, I), plane = new Uint8Array(nv), ids = [];
  for (let v = 0; v < nv; v++) { plane[v] = P[v * 3] === 0 ? 1 : 0; if (mask[v] > 0.01) ids.push(v); }
  const next = new Float32Array(ids.length * 3);
  for (let it = 0; it < iters; it++) {
    ids.forEach((v, i) => {
      let x = 0, y = 0, z = 0, n = 0;
      for (let q = adj.start[v]; q < adj.start[v + 1]; q++) { const u = adj.nbr[q]; if (plane[v] && !plane[u]) { y += P[u * 3 + 1]; z += P[u * 3 + 2]; n++; } else { x += P[u * 3]; y += P[u * 3 + 1]; z += P[u * 3 + 2]; n++; } }
      const k = 0.6 * mask[v];
      next[i * 3] = plane[v] ? 0 : P[v * 3] + (x / n - P[v * 3]) * k;
      next[i * 3 + 1] = P[v * 3 + 1] + (y / n - P[v * 3 + 1]) * k;
      next[i * 3 + 2] = P[v * 3 + 2] + (z / n - P[v * 3 + 2]) * k;
    });
    ids.forEach((v, i) => { P[v * 3] = next[i * 3]; P[v * 3 + 1] = next[i * 3 + 1]; P[v * 3 + 2] = next[i * 3 + 2]; });
  }
}

/** Нормали вершин (взвешены площадью). Вершины с одинаковым номером в weld считаются одной точкой. */
export function vertexNormals(P, I, weld) {
  const nv = P.length / 3, N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let q = 0; q < 3; q++) { const v = (weld ? weld[I[t + q]] : I[t + q]) * 3; N[v] += nx; N[v + 1] += ny; N[v + 2] += nz; }
  }
  for (let v = 0; v < nv; v++) {
    const s = (weld ? weld[v] : v) * 3;
    let x = N[s], y = N[s + 1], z = N[s + 2];
    if (P[v * 3] === 0) x = 0; // на плоскости симметрии нормаль лежит в ней
    const l = Math.hypot(x, y, z) || 1;
    if (!weld || weld[v] === v) { N[v * 3] = x / l; N[v * 3 + 1] = y / l; N[v * 3 + 2] = z / l; }
  }
  if (weld) for (let v = 0; v < nv; v++) if (weld[v] !== v) { const s = weld[v] * 3; N[v * 3] = N[s]; N[v * 3 + 1] = N[s + 1]; N[v * 3 + 2] = N[s + 2]; }
  return N;
}

/**
 * Раздробить рёбра, для которых want(a, b, длина) истинно: в середину ребра ставится вершина,
 * соседние треугольники делятся согласованно. Повторяется, пока есть что дробить.
 * Возвращает новые массивы и для каждой новой вершины — пару родителей.
 */
export function splitEdges(P, I, want, maxPasses = 4) {
  let pos = Array.from(P), idx = Array.from(I);
  let source = Array.from({ length: idx.length / 3 }, (_, t) => t); // из какого исходного треугольника получен каждый новый
  const parents = []; // [новая вершина, a, b]
  for (let pass = 0; pass < maxPasses; pass++) {
    const mid = new Map();
    const nv0 = pos.length / 3;
    const key = (a, b) => (a < b ? a * nv0 + b : b * nv0 + a);
    const len = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = idx[t + e], b = idx[t + (e + 1) % 3], k = key(a, b);
      if (mid.has(k)) continue;
      mid.set(k, want(a, b, len(a, b), pos) ? -2 : -1);
    }
    let made = 0;
    for (const [k, v] of mid) {
      if (v !== -2) continue;
      const a = Math.floor(k / nv0), b = k % nv0, m = pos.length / 3;
      pos.push((pos[a * 3] + pos[b * 3]) / 2, (pos[a * 3 + 1] + pos[b * 3 + 1]) / 2, (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2);
      parents.push([m, a, b]);
      mid.set(k, m);
      made++;
    }
    if (!made) break;
    const out = [], src2 = [];
    for (let t = 0; t < idx.length; t += 3) {
      const before = out.length;
      const v = [idx[t], idx[t + 1], idx[t + 2]];
      const m = [mid.get(key(v[0], v[1])), mid.get(key(v[1], v[2])), mid.get(key(v[2], v[0]))];
      const n = (m[0] >= 0) + (m[1] >= 0) + (m[2] >= 0);
      if (n === 0) out.push(v[0], v[1], v[2]);
      else if (n === 3) out.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]);
      else if (n === 1) {
        const e = m[0] >= 0 ? 0 : m[1] >= 0 ? 1 : 2;
        const a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3], x = m[e];
        out.push(a, x, c, x, b, c);
      } else {
        const e = m[0] < 0 ? 0 : m[1] < 0 ? 1 : 2; // нетронутое ребро a–b, напротив вершина c
        const a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3], mbc = m[(e + 1) % 3], mca = m[(e + 2) % 3];
        out.push(c, mca, mbc);
        if (len(a, mbc) < len(b, mca)) out.push(a, b, mbc, a, mbc, mca); else out.push(a, b, mca, b, mbc, mca);
      }
      for (let q = before; q < out.length; q += 3) src2.push(source[t / 3]);
    }
    idx = out; source = src2;
  }
  return { positions: Float32Array.from(pos), indices: Uint32Array.from(idx), parents, source };
}

/** Наружные куски (объём положительный и не меньше minVolume); внутренние полости и крошки выбрасываются. */
export function outerComponents(P, I, minVolume) {
  const nv = P.length / 3, parent = new Uint32Array(nv);
  for (let v = 0; v < nv; v++) parent[v] = v;
  const find = (v) => { while (parent[v] !== v) { parent[v] = parent[parent[v]]; v = parent[v]; } return v; };
  for (let t = 0; t < I.length; t += 3) {
    const a = find(I[t]), b = find(I[t + 1]);
    if (a !== b) parent[b] = a;
    const a2 = find(a), c = find(I[t + 2]);
    if (a2 !== c) parent[c] = a2;
  }
  const info = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const r = find(I[t]), a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const rec = info.get(r) ?? info.set(r, { n: 0, vol: 0, c: [0, 0, 0] }).get(r);
    rec.n++;
    rec.vol += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
    for (let k = 0; k < 3; k++) rec.c[k] += (P[a + k] + P[b + k] + P[c + k]) / 3;
  }
  const out = [];
  for (let t = 0; t < I.length; t += 3) if (info.get(find(I[t])).vol >= minVolume) out.push(I[t], I[t + 1], I[t + 2]);
  const list = [...info.values()].map((r) => ({ tris: r.n, cm3: +(r.vol * 1e6).toFixed(1), at: r.c.map((x) => +(x / r.n).toFixed(2)) })).sort((a, b) => Math.abs(b.cm3) - Math.abs(a.cm3));
  return { indices: Uint32Array.from(out), list };
}
