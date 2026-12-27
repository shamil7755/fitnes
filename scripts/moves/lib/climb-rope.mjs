// Человек и канат: кисти перехватываются по прямой нитке, канат обёрнут вокруг правой голени и прижат стопами, свободный конец висит или ложится на тело.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flip, spin, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { mixed, part } from './climb-board.mjs';
import { gripFor } from './grip.mjs';

/** Канат и балка, на которой он висит: bar — ось балки, barR — её радиус, r — радиус каната, eye — от оси балки до начала каната, м. */
export const LINE = { bar: 3.12, barR: 0.024, r: 0.018, eye: 0.075 };

/**
 * Хват за канат: четыре пальца вокруг, большой палец сверху. Чем ниже кисть у тела, тем ровнее канат лежит поперёк ладони: slants — его наклон над головой и у груди.
 * Возвращает (low, open) → { grip, offset, slant }: low — 0 над головой, 1 у груди; open — насколько кисть раскрыта, чтобы сняться с каната.
 */
export function ropeHand(fig, log, slants = [-25, 4]) {
  const [a, b] = slants.map((slant) => ({ ...gripFor(fig, LINE.r, slant, log), slant }));
  const loose = (g) => Object.fromEntries(Object.entries(g).map(([n, v]) => [n, n.startsWith('thumb') ? { ...v, flexion: (v.flexion ?? 0) * 0.35, ...(n === 'thumb_01' ? { abduction: (v.abduction ?? 0) + 12 } : {}) } : { ...v, flexion: (v.flexion ?? 0) * 0.32 }]));
  return (low = 0, open = 0) => { const grip = mixed(a.grip, b.grip, low); return { grip: open > 0 ? mixed(grip, loose(grip), open) : grip, offset: a.offset.map((v, i) => lerp(v, b.offset[i], low)), slant: lerp(a.slant, b.slant, low) }; };
}

/** Кисть s на канате: p — середина хвата, d — куда по кисти идёт канат от большого пальца к мизинцу, pole — локоть; free — кисть в воздухе (0…1): поворот уже не так важен. */
export function hold(b, s, { p, d, pole, wrist = 0, free = 0, lim = {} }, iters = 30) {
  return b.reach(s, (h) => [at(h.hold, p), along(h.dir, d, 57 - 40 * free), elbowTo(h, pole, 90 - 30 * free)], { iters, wrist, stiff: 0.6 + free, calm: 0.01 + 0.02 * free, lim: { hand: [-42, 48], deviation: [-26, 32], ...lim } });
}

/** Перехват за время [a, b]: где кисть (0 → 1), насколько она отведена от каната и насколько раскрыта. */
export function shift(t, [a, b]) {
  const w = b - a;
  return { go: part(t, a + 0.12 * w, b - 0.14 * w), out: part(t, a + 0.05 * w, a + 0.42 * w) * (1 - part(t, b - 0.42 * w, b - 0.03 * w)), open: part(t, a, a + 0.4 * w) * (1 - part(t, b - 0.4 * w, b)) };
}

/**
 * Руки в два прохода, чтобы локоть и предплечье не дёргались на перехватах: place(t) ставит тело и подбирает руки кадр за кадром, потом повороты суставов сглаживаются
 * по соседним кадрам (width — на сколько), а ладонь доводится точно до каната. from — время, в котором руки стоят сейчас: с него подбор и начинается. Возвращает (t, points) → руки в готовом теле; points — { r, l }, где середины ладоней.
 */
export function calmArms(b, total, place, { fps = 15, width = 1.3, from = 0 } = {}) {
  const n = Math.round(total * fps), raw = { r: [], l: [] }, K = Math.ceil(width * 3), w = Array.from({ length: 2 * K + 1 }, (_, j) => Math.exp(-((j - K) ** 2) / (2 * width * width))), sum = w.reduce((a, v) => a + v, 0);
  for (let k = 0, i = Math.round(from * fps); k < n; k++, i++) { place((i % n) / fps); for (const s of SIDES) { const a = b.rebase(s); raw[s][i % n] = { quat: a.quat.clone(), elbow: a.elbow, supination: a.supination, hand: a.hand, deviation: a.deviation }; } }
  const even = (list) => list.map((own, i) => {
    const q = new THREE.Vector4(), out = { flexion: 0, abduction: 0, rotation: 0, elbow: 0, supination: 0, hand: 0, deviation: 0 };
    w.forEach((k, j) => {
      const a = list[(i + j - K + 8 * n) % n], m = own.quat.dot(a.quat) < 0 ? -k : k;
      q.x += a.quat.x * m; q.y += a.quat.y * m; q.z += a.quat.z * m; q.w += a.quat.w * m;
      for (const d of ['elbow', 'supination', 'hand', 'deviation']) out[d] += (a[d] * k) / sum;
    });
    q.normalize();
    return { ...out, quat: new THREE.Quaternion(q.x, q.y, q.z, q.w) };
  });
  const calm = { r: even(raw.r), l: even(raw.l) };
  return (t, points) => { for (const s of SIDES) { const a = calm[s][Math.round(t * fps) % n]; Object.assign(b.arm[s], a, { quat: a.quat.clone(), fixed: undefined }); b.reach(s, (h) => [at(h.hold, points[s])], { iters: 20, stiff: 0, calm: 0.4 }); } };
}

/** Натянуть канат по коже: крайние точки стоят, остальные тянут соседи и выталкивает кожа { P, N } на радиус r. */
export function wound(points, { P, N }, r, { iters = 30, pull = 0.5, fixed = 1 } = {}) {
  const p = points.map((v) => v.clone()), n = P.length, m = V(0, 0, 0);
  for (let k = 0; k < iters; k++) {
    for (let i = fixed; i < p.length - fixed; i++) p[i].lerp(m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5), pull);
    for (let i = fixed; i < p.length - fixed; i++) {
      let best = Infinity, j = 0;
      const { x, y, z } = p[i];
      for (let e = 0; e < n; e += 3) { const d = (P[e] - x) ** 2 + (P[e + 1] - y) ** 2 + (P[e + 2] - z) ** 2; if (d < best) { best = d; j = e; } }
      const out = (x - P[j]) * N[j] + (y - P[j + 1]) * N[j + 1] + (z - P[j + 2]) * N[j + 2];
      if (out < r) p[i].add(m.set(N[j], N[j + 1], N[j + 2]).multiplyScalar(r - out));
    }
  }
  return p;
}

/**
 * Канат вокруг правой ноги: сзади обходит голень, снаружи выходит на подъём стопы и спускается с её внутренней стороны. Обхват голени и верх стопы измерены в позе покоя,
 * поэтому канат едет вместе с ногой. Возвращает (b, world, { from: [доля голени, азимут], … }) → точки сверху вниз; азимут: 0 — спереди, 90 — снаружи, 180 — сзади, 270 — изнутри.
 */
export function legWrap(fig, r = LINE.r) {
  const rest = fig.pose({}).world, id = (n) => fig.rig.index.get(n), K = fig.joint(rest, 'shin_r'), A = fig.joint(rest, 'foot_r'), T = fig.joint(rest, 'toes_r'), ax = A.clone().sub(K), len = ax.length();
  ax.normalize();
  const fwd = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), out = ax.clone().cross(fwd).normalize(), toe = V(T.x - A.x, 0, T.z - A.z).normalize(), med = V(toe.z, 0, -toe.x);
  const leg = fig.select(/^(shin|foot|toes|thigh).*_r/), P = fig.surface(rest, leg).P, N = P.length, FS = 0.05, AS = 15, table = [];
  for (let i = 0; i <= 22; i++) {
    const row = new Array(360 / AS).fill(0.02);
    for (let e = 0; e < N; e += 3) {
      const v = V(P[e], P[e + 1], P[e + 2]).sub(K), t = v.dot(ax);
      if (Math.abs(t - i * FS * len) > 0.012) continue;
      const x = v.dot(fwd), y = v.dot(out), a = (Math.atan2(y, x) * 180) / Math.PI, q = Math.hypot(x, y);
      if (q > 0.11 || (i > 17 && x > 0.05)) continue;
      row.forEach((m, j) => { if (Math.abs(((a - j * AS + 540) % 360) - 180) < 12) row[j] = Math.max(m, q); });
    }
    table.push(row);
  }
  const girth = (f, az) => { const i = Math.min(21, Math.max(0, f / FS)), j = (((az % 360) + 360) % 360) / AS, a = Math.floor(i), c = Math.floor(j), m = 360 / AS, x = i - a, y = j - c; return lerp(lerp(table[a][c % m], table[a][(c + 1) % m], y), lerp(table[a + 1][c % m], table[a + 1][(c + 1) % m], y), x); };
  const shin = (f, az) => { const R = girth(f, az) + r; return K.clone().addScaledVector(ax, f * len).addScaledVector(fwd, R * Math.cos(rad(az))).addScaledVector(out, R * Math.sin(rad(az))); };
  const top = (x, z) => { let h = -0.06; for (let e = 0; e < N; e += 3) { const v = V(P[e], P[e + 1], P[e + 2]).sub(A); if (v.y > 0.03) continue; if (Math.hypot(v.dot(med) - x, v.dot(toe) - z) < 0.008) h = Math.max(h, v.y); } return h; };
  // подъём стопы: x — к середине тела, z — к носку от голеностопа
  const over = [[-0.034, 0.03], [-0.018, 0.041], [0, 0.052], [0.017, 0.063], [0.031, 0.072]].map(([x, z]) => A.clone().addScaledVector(med, x).addScaledVector(toe, z).setY(A.y + top(x, z) + r));
  over.push(A.clone().addScaledVector(med, 0.047).addScaledVector(toe, 0.078).setY(A.y - 0.02), A.clone().addScaledVector(med, 0.052).addScaledVector(toe, 0.08).setY(A.y - 0.055));
  const back = (n) => rest[id(n)].clone().invert(), Bs = back('shin_r'), Bf = back('foot_r');
  return (b, world, { from: [f0, a0], to: [f1, a1] = [0.94, 62], turns = 9 }) => {
    const Ms = world[id('shin_r')].clone().multiply(Bs), Mf = world[id('foot_r')].clone().multiply(Bf);
    const list = Array.from({ length: turns }, (_, i) => shin(lerp(f0, f1, i / (turns - 1)), lerp(a0, a1, i / (turns - 1))).applyMatrix4(Ms));
    return [...list, ...over.map((p) => p.clone().applyMatrix4(Mf))];
  };
}

/**
 * Тяжёлый канат длиной length, который держат в руках: выше места хвата он натянут по прямой, ниже падает, гнётся не круче, чем умеет толстый канат, и ложится на опору.
 * step(taut, hold, push, dt): taut(s) — точка натянутой прямой в s метрах от крепления, hold — где нижняя кисть, push(p) — вытолкнуть точку из опоры. read(список s) → точки каната.
 */
export function slack({ length, gap = 0.055, bend = 0.94, drag = 7, soft = 0.12, fast = 2.5 }) {
  const n = Math.round(length / gap), seg = length / n, p = [], v = [], w = V(0, 0, 0);
  const pull = (i, j, want, a, b) => { w.copy(p[j]).sub(p[i]); const l = w.length() || 1e-6; w.multiplyScalar((l - want) / l / (a + b || 1)); p[i].addScaledVector(w, a); p[j].addScaledVector(w, -b); };
  return {
    step(taut, hold, push, dt, sub = 14) {
      if (!p.length) for (let i = 0; i <= n; i++) { const s = i * seg; p.push(taut(Math.min(s, hold)).add(V(0, -Math.max(0, s - hold), 0))); v.push(V(0, 0, 0)); }
      const h = dt / sub, keep = Math.exp(-drag * h), pin = p.map((_, i) => 1 - part(i * seg, hold - soft, hold + 0.01)), line = p.map((_, i) => (pin[i] > 0 ? taut(i * seg) : null)), free = pin.map((k) => (k > 0.98 ? 0 : 1));
      for (let u = 0; u < sub; u++) {
        const was = p.map((q) => q.clone());
        for (let i = 0; i <= n; i++) { if (free[i]) p[i].addScaledVector(v[i], keep * h).y -= 9.8 * h * h; if (line[i]) { p[i].lerp(line[i], free[i] ? pin[i] * 0.4 : 1); was[i].lerp(line[i], free[i] ? pin[i] * 0.4 : 1); } }
        for (let it = 0; it < 18; it++) {
          for (let i = 1; i <= n; i++) if (free[i]) pull(i - 1, i, seg, free[i - 1], 1);
          for (let i = 1; i < n; i++) if (free[i + 1] && p[i - 1].distanceTo(p[i + 1]) < 2 * seg * bend) pull(i - 1, i + 1, 2 * seg * bend, free[i - 1], 1);
          for (let i = 1; i <= n; i++) if (free[i]) { w.copy(p[i]); push(p[i]); was[i].add(p[i]).sub(w); } // толчок опоры не разгоняет канат
        }
        for (let i = 0; i <= n; i++) v[i].copy(p[i]).sub(was[i]).divideScalar(h).clampLength(0, fast);
      }
    },
    read: (list) => list.map((s) => { const x = Math.min(n - 1e-6, Math.max(0, s / seg)), i = Math.floor(x); return p[i].clone().lerp(p[i + 1], x - i); }),
  };
}

/** Длина ломаной, м. */
export const long = (p) => p.reduce((t, v, i) => t + (i ? v.distanceTo(p[i - 1]) : 0), 0);
/** Точки каната → числа для снаряда: по две точки в дорожке (дорожки из семи чисел приложение понимает как поворот). */
export const flat = (p) => Object.fromEntries(Array.from({ length: Math.ceil(p.length / 2) }, (_, i) => [`rope${i}`, p.slice(i * 2, i * 2 + 2).flatMap((v) => v.toArray().map((x) => round(x)))]));
/** Ближе всего от оси каната (ломаная points) до кожи, мм, минус радиус каната: по частям тела. */
export function near(b, points, parts, world = b.world()) {
  const line = [], out = {}, v = V(0, 0, 0);
  for (let i = 0; i < points.length - 1; i++) { const n = Math.max(1, Math.ceil(points[i].distanceTo(points[i + 1]) / 0.008)); for (let k = 0; k < n; k++) line.push(points[i].clone().lerp(points[i + 1], k / n)); }
  for (const [name, re] of parts) {
    const { P, N } = b.fig.surface(world, b.patch('near ' + name, re));
    let best = Infinity, where = null;
    for (const p of line) {
      let d = Infinity, j = 0;
      for (let e = 0; e < P.length; e += 3) { const q = (p.x - P[e]) ** 2 + (p.y - P[e + 1]) ** 2 + (p.z - P[e + 2]) ** 2; if (q < d) { d = q; j = e; } }
      const w = Math.sqrt(d) * (d < 0.002 && v.set(p.x - P[j], p.y - P[j + 1], p.z - P[j + 2]).dot(V(N[j], N[j + 1], N[j + 2])) < 0 ? -1 : 1);
      if (w < best) { best = w; where = p; }
    }
    out[name] = [(best - LINE.r) * 1000, where];
  }
  return out;
}
/** Насколько одна часть тела не доходит до другой, мм (минус — заходит), и где. */
export function between(b, reA, reB, world = b.world()) {
  const A = b.surface(b.patch('a ' + reA, reA), world), { P, N } = b.fig.surface(world, b.patch('b ' + reB, reB));
  let best = Infinity, where = null;
  for (let i = 0; i < A.length; i += 3) {
    let d = Infinity, j = 0;
    for (let e = 0; e < P.length; e += 3) { const q = (A[i] - P[e]) ** 2 + (A[i + 1] - P[e + 1]) ** 2 + (A[i + 2] - P[e + 2]) ** 2; if (q < d) { d = q; j = e; } }
    const o = (A[i] - P[j]) * N[j] + (A[i + 1] - P[j + 1]) * N[j + 1] + (A[i + 2] - P[j + 2]) * N[j + 2], w = Math.sqrt(d) * (d < 0.002 && o < 0 ? -1 : 1);
    if (w < best) { best = w; where = V(A[i], A[i + 1], A[i + 2]); }
  }
  return [best * 1000, where];
}
export const nearText = (o) => Object.entries(o).map(([k, [v, p]]) => `${k} ${v.toFixed(0)}${v < 0 && p ? ` (${cm(p.x)} ${cm(p.y)} ${cm(p.z)})` : ''}`).join(', ');
export { Body, SIDES, THREE, V, Y, along, at, cm, elbowTo, flip, footTurn, lerp, mixed, part, rad, round, s5, spin, xyz };
