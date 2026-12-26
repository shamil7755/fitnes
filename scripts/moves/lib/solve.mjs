// Подбор углов: метод Левенберга — Марквардта с численными производными.
/** x0 — начальные значения, residual(x) → массив ошибок, limits — [[от, до], …] (жёсткие границы). */
export function minimize(x0, residual, limits = [], { iters = 80, h = 1e-3, tol = 1e-9 } = {}) {
  const clip = (x) => x.map((v, i) => (limits[i] ? Math.min(limits[i][1], Math.max(limits[i][0], v)) : v));
  let x = clip(x0), r = residual(x), cost = r.reduce((s, v) => s + v * v, 0), mu = 1e-2;
  const n = x.length;
  for (let it = 0; it < iters; it++) {
    const J = x.map((_, i) => { const y = [...x]; y[i] += h; const d = residual(y); return d.map((v, k) => (v - r[k]) / h); });
    const A = J.map((a) => J.map((b) => a.reduce((s, v, k) => s + v * b[k], 0))), g = J.map((a) => -a.reduce((s, v, k) => s + v * r[k], 0));
    let done = false, better = false;
    for (let t = 0; t < 12; t++) {
      const M = A.map((row, i) => row.map((v, k) => (i === k ? v * (1 + mu) + 1e-9 : v)));
      const y = clip(linear(M, g).map((d, i) => x[i] + d)), ry = residual(y), c = ry.reduce((s, v) => s + v * v, 0);
      if (c < cost) { done = cost - c < tol * (1 + cost); x = y; r = ry; cost = c; mu = Math.max(1e-7, mu / 4); better = true; break; }
      mu *= 4;
    }
    if (!better || done) break;
  }
  return { x, r, cost };
}

function linear(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / d; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / (M[r][r] || 1e-12); }
  return x;
}

/** Корень функции одной переменной: метод секущих. */
export function root(f, a, b, tol = 1e-5, iters = 30) {
  let fa = f(a), fb = f(b);
  for (let i = 0; i < iters && Math.abs(fb) > tol && fa !== fb; i++) { const c = b - fb * (b - a) / (fb - fa); a = b; fa = fb; b = c; fb = f(b); }
  return b;
}
