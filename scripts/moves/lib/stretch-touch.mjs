// Кисть на своём теле: ладонь и пальцы ложатся на кожу (бок таза, бедро, другая рука), не проходя сквозь неё,
// и дальше двигаются вместе с этим местом.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { deform } from '../../body/lib/rig.mjs';
import { at, elbowTo, facing, flip, flipQ } from './body.mjs';
import { flatHand } from './palm.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'], ONE = V(1, 1, 1);

/** Кожа участка в нынешней позе: расстояние от точки до неё со знаком (минус — внутри тела), м. */
export class Skin {
  constructor({ P, N }, cell = 0.012) {
    const n = P.length / 3, at = new Int32Array(n * 3), from = [0, 0, 0], size = [0, 0, 0];
    for (let d = 0; d < 3 && n; d++) {
      let a = Infinity, b = -Infinity;
      for (let i = d; i < n * 3; i += 3) { const k = at[i] = Math.floor(P[i] / cell); if (k < a) a = k; if (k > b) b = k; }
      from[d] = a; size[d] = b - a + 1;
    }
    const [, ny, nz] = size, start = new Int32Array(size[0] * ny * nz + 1), order = new Int32Array(n), box = new Int32Array(n);
    // вершины подряд по ячейкам, внутри ячейки — по порядку номеров: start[ячейка] … start[ячейка + 1]
    for (let i = 0; i < n; i++) { box[i] = ((at[i * 3] - from[0]) * ny + at[i * 3 + 1] - from[1]) * nz + at[i * 3 + 2] - from[2]; start[box[i] + 1]++; }
    for (let k = 1; k < start.length; k++) start[k] += start[k - 1];
    const next = start.slice(0, -1);
    for (let i = 0; i < n; i++) order[next[box[i]]++] = i;
    const spots = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const i = order[k] * 3; spots[k * 3] = P[i]; spots[k * 3 + 1] = P[i + 1]; spots[k * 3 + 2] = P[i + 2]; }
    Object.assign(this, { P, N, cell, n, from, size, start, order, spots, rare: [], id: -1 });
    for (let i = 0; i < n; i += Math.max(1, Math.round(n / 400))) this.rare.push(i);
  }
  /** Расстояние до ближайшей вершины, её номер — в this.id: рядом — точно, издалека — по редким точкам. */
  seek(x, y, z) {
    const { cell, start, spots, size: [nx, ny, nz] } = this, cx = Math.floor(x / cell) - this.from[0], cy = Math.floor(y / cell) - this.from[1], cz = Math.floor(z / cell) - this.from[2];
    let best = Infinity, k = -1;
    for (let r = 0; r <= 2 && best > ((r - 1) * cell) ** 2; r++) for (let a = -r; a <= r; a++) {
      const ix = cx + a;
      if (ix < 0 || ix >= nx) continue;
      for (let b = -r; b <= r; b++) {
        const iy = cy + b;
        if (iy < 0 || iy >= ny) continue;
        const each = a === -r || a === r || b === -r || b === r ? 1 : 2 * r; // только оболочка куба
        for (let c = -r; c <= r; c += each) {
          const iz = cz + c;
          if (iz < 0 || iz >= nz) continue;
          const box = (ix * ny + iy) * nz + iz;
          for (let i = start[box], end = start[box + 1]; i < end; i++) {
            const dx = spots[i * 3] - x, dy = spots[i * 3 + 1] - y, dz = spots[i * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
            if (d < best) { best = d; k = i; }
          }
        }
      }
    }
    if (k >= 0) this.id = this.order[k];
    else {
      const { P, rare } = this;
      this.id = -1;
      for (let j = 0; j < rare.length; j++) { const i = rare[j], dx = P[i * 3] - x, dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; this.id = i; } }
    }
    return Math.sqrt(best);
  }
  /** Ближайшая вершина: номер и расстояние. */
  near(x, y, z) { const d = this.seek(x, y, z); return { id: this.id, d }; }
  gap(x, y, z) {
    const d = this.seek(x, y, z), { P, N, id } = this;
    const s = (x - P[id * 3]) * N[id * 3] + (y - P[id * 3 + 1]) * N[id * 3 + 1] + (z - P[id * 3 + 2]) * N[id * 3 + 2];
    return d > 0.02 ? Math.sign(s) * d : s; // вдали нормаль ближайшей вершины врёт, а расстояние — нет
  }
  /** Самое близкое из точек P к коже, мм; soft — сглаженный минимум: подбору нужна плавная функция. */
  low(P, soft = 0) {
    const n = P.length / 3, g = new Float64Array(n);
    let m = Infinity, sum = 0;
    for (let i = 0; i < n; i++) { g[i] = this.gap(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) * 1000; m = Math.min(m, g[i]); }
    if (!soft) return m;
    for (let i = 0; i < n; i++) sum += Math.exp((m - g[i]) / soft);
    return m - soft * Math.log(sum / 3);
  }
}

/** Вершины кисти по участкам и её сустав: считается отдельно от тела, поэтому быстро. */
function handOf(fig, s) {
  const store = (fig._own ??= {});
  if (store[s]) return store[s];
  const { rig } = fig, own = rig.joints.filter((j) => new RegExp(`^(hand|thumb_0\\d|index_0\\d|middle_0\\d|ring_0\\d|little_0\\d)_${s}$`).test(j.name)), root = own.find((j) => j.name.startsWith('hand')), k = s === 'r' ? 1 : -1;
  const hr = root.position, re = (t) => new RegExp(`^${t}_${s}$`);
  const pick = (t, keep, share = 0.45) => { let n = 0; const all = fig.select(re(t), keep, share).ids.length, each = Math.max(1, Math.round(all / 55)); return fig.select(re(t), (p, m) => (!keep || keep(p, m)) && n++ % each === 0, share); };
  const parts = {
    heel: pick('hand', (p) => p[1] > hr.y - 0.035),
    palm: pick('hand', (p) => p[1] <= hr.y - 0.035),
    indexBase: pick('(hand|index_01)', (p) => p[1] < hr.y - 0.065 && (p[0] - hr.x) * k < -0.012),
    littleBase: pick('(hand|little_01)', (p) => p[1] < hr.y - 0.06 && (p[0] - hr.x) * k > 0.004),
  };
  for (const f of FINGERS) for (const i of [1, 2, 3]) parts[f + i] = pick(`${f}_0${i}`, undefined, 0.34);
  for (const i of [1, 2, 3]) parts['thumb' + i] = pick(`thumb_0${i}`);
  /** Точки участков, если сустав кисти — в p с поворотом q, а пальцы согнуты как fingers. */
  const place = (p, q, fingers) => {
    const w = new Map([[root.i, new THREE.Matrix4().compose(p, q, ONE)]]);
    for (const j of own) if (j !== root) w.set(j.i, w.get(j.parent).clone().multiply(new THREE.Matrix4().compose(j.offset, rig.compose(j.i, fingers[j.name.slice(0, -2)]), ONE)));
    const all = w.get(root.i).clone().multiply(fig.ibm[root.i]), mats = rig.joints.map(() => all); // запястье чуть тянется за предплечьем: здесь оно — часть кисти
    for (const j of own) mats[j.i] = w.get(j.i).clone().multiply(fig.ibm[j.i]);
    return (part) => deform(part.P, part.J, part.W, mats);
  };
  return (store[s] = { parts, place });
}

const PALM = ['heel', 'palm', 'indexBase', 'littleBase'];
/** Тянуть участок к коже (издалека — слабее) и сильно выталкивать изнутри; d — мм до нужного места. */
const pull = (d, w) => (d > 0 ? (w * d) / (1 + d / 25) : d * 3);
/** Угол между направлениями по осям: примерно градусы. */
const off = (a, b, k) => a.clone().cross(b).multiplyScalar(57 * k).toArray();

/**
 * Положить кисть s на тело всей рукой: плечо, локоть и запястье подбираются вместе с касанием, поэтому кисть не выворачивается.
 * host — какие суставы образуют кожу, на которую она ложится (keep — какие её точки); to — точка кожи под серединой ладони (примерно), n — наружу от тела, dir — куда смотрят пальцы;
 * near — насколько важны место, нормаль и направление. pole — куда смотрит локоть, wrist — привычный наклон кисти, twist — начальный разворот предплечья.
 * flex — привычный сгиб пальцев [основание, середина], spread — насколько они разведены, thumb — большой палец [сгиб, отведение, кончик], soft — на сколько мягкие ткани продавлены, мм.
 * hold — на каком суставе кисть держится: он и поведёт её дальше.
 * Возвращает { fingers, follow(world) → { p, q } }: углы пальцев и место кисти вслед за суставом.
 */
export function lay(b, s, { host, keep, to, n, dir, hold, pole, wrist = 0, stiff = 1, twist = -60, near = [0.1, 0.12, 0.12], flex = [14, 22], spread = 2, thumb = [0, 18, 8], soft = 1, firm = 1, weights = {}, lim, tries = [0, -14, 14] }, log) {
  const { fig } = b, H = openHand(fig, { spread }), own = handOf(fig, s), world = b.world(), y = n.clone().normalize();
  const skin = new Skin(fig.surface(world, fig.select(host, keep))), turned = (m, d) => (s === 'r' ? H.turn(m, d) : flipQ(H.turn(flip(m), flip(d))));
  const palm = fig.meta.anchors['palm_' + s], back = V(...palm.back).normalize(), c = V(...palm.offset).addScaledVector(back, 0.014); // кожа посередине ладони, в осях кисти
  const inv = turned(y, dir).invert(), nIn = y.clone().applyQuaternion(inv), dIn = dir.clone().addScaledVector(y, -dir.dot(y)).normalize(), dLoc = dIn.clone().applyQuaternion(inv); // нормаль и пальцы в осях кисти
  const flat = flatHand(fig, spread).hand;
  const fingersOf = (v) => {
    const out = {};
    for (const k in flat) out[k] = { ...flat[k] };
    FINGERS.forEach((f, i) => { out[f + '_01'].flexion = v[i * 2]; out[f + '_02'] = { flexion: v[i * 2 + 1] }; out[f + '_03'] = { flexion: v[i * 2 + 1] * 0.62 }; });
    out.thumb_01 = { flexion: v[8], abduction: v[9], rotation: 0 }; out.thumb_02 = { flexion: v[10] }; out.thumb_03 = { flexion: v[10] * 0.8 };
    return out;
  };
  const all = Object.keys(own.parts), open = FINGERS.flatMap(() => [flex[0] - 20, flex[1] * 0.4]), P = V(0, 0, 0), Q = new THREE.Quaternion(), S = V(0, 0, 0);
  const measure = (m, fingers, names, smooth = 0.8) => { m.decompose(P, Q, S); const pts = own.place(P, Q, fingers); return Object.fromEntries(names.map((k) => [k, skin.low(pts(own.parts[k]), smooth)])); };
  // 1) ладонь вместе с большим пальцем ложится на кожу; остальные пальцы пока раскрыты
  const w1 = { heel: 0.6, palm: 1, indexBase: 0.6, littleBase: 0.6, ...weights }, LIM = [[-20, 45], [-10, 65], [-5, 50]];
  const errors = (h, th) => {
    const g = measure(h.m, fingersOf([...open, ...th]), all), q = new THREE.Quaternion().setFromRotationMatrix(h.m), at0 = c.clone().applyMatrix4(h.m).sub(to);
    at0.addScaledVector(y, -at0.dot(y)); // вдоль нормали место задаёт сама кожа
    return [...all.map((k) => (PALM.includes(k) ? pull(g[k] + soft, w1[k]) : Math.min(0, g[k] + soft) * (k.startsWith('thumb') ? 1.5 : 0.6))),
      ...at0.multiplyScalar(1000 * near[0]).toArray(), ...off(nIn.clone().applyQuaternion(q), y, near[1]), ...off(dLoc.clone().applyQuaternion(q), dIn, near[2]), ...elbowTo(h, pole, 60), ...thumb.map((t, i) => (th[i] - t) * 0.1)];
  };
  const wide = { hand: [-75, 65], deviation: [-25, 30], ...lim }, was = { ...b.arm[s] };
  let best = null;
  for (const roll of tries) {
    const axis = dIn.clone(), m = y.clone().applyAxisAngle(axis, rad(roll)), q = turned(m, dir), p = to.clone().addScaledVector(m, 0.012).sub(c.clone().applyQuaternion(q));
    b.arm[s] = { ...was };
    b.aimAt(s, p, pole, twist);
    b.reach(s, (h) => [at(h.wrist, p, 300), facing(h.m, q, 8), elbowTo(h, pole, 100)], { wrist, stiff, lim: wide, iters: 60 });
    const r = b.reach(s, errors, { extra: thumb.map((t, i) => [t, ...LIM[i]]), wrist, stiff, lim: wide, iters: 50, calm: 0.003 });
    if (!best || r.error < best.r.error) best = { r, arm: b.arm[s] };
  }
  b.arm[s] = best.arm;
  const m = b.world()[b.id('hand_' + s)].clone(), th = best.r.extra;
  // 2) пальцы закрываются, пока не лягут на кожу; соседние согнуты похоже
  const tips = all.filter((k) => !PALM.includes(k)), w2 = { 1: 0.12, 2: 0.5, 3: 0.9, thumb1: 0.03, thumb2: 0.25, thumb3: 0.6, ...weights }, x0 = [...FINGERS.flatMap(() => flex), ...thumb];
  const cost2 = (v) => {
    const g = measure(m, fingersOf(v), tips), e = tips.map((k) => pull(g[k] + soft, w2[k] ?? w2[k.at(-1)]));
    for (let i = 0; i < 8; i++) e.push((v[i] - x0[i]) * 0.05 * firm);
    for (let i = 8; i < 11; i++) e.push((v[i] - x0[i]) * 0.1 * firm);
    for (let i = 0; i < 6; i++) e.push((v[i] - v[i + 2]) * 0.12 * firm);
    return e;
  };
  const f = minimize([...open, ...th], cost2, [...FINGERS.flatMap(() => [[-25, 85], [0, 95]]), ...LIM], { h: 0.1, iters: 60 }), fingers = fingersOf(f.x), gaps = measure(m, fingers, all, 0);
  b.fingers[s] = fingers;
  log?.(`кисть ${s} на теле: ошибка ${best.r.error.toFixed(1)} и ${Math.sqrt(f.cost).toFixed(1)}, ${b.text(s)}, пальцы ${f.x.slice(0, 8).map((v) => v.toFixed(0)).join(' ')}, большой ${f.x.slice(8).map((v) => v.toFixed(0)).join(' ')}`);
  log?.(`   до кожи, мм: ${Object.entries(gaps).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
  const i = b.id(hold), rel = world[i].clone().invert().multiply(m);
  return { s, fingers, gaps, n: y, follow(w = b.world()) { const k = w[i].clone().multiply(rel), p = V(0, 0, 0), q = new THREE.Quaternion(); k.decompose(p, q, V(0, 0, 0)); return { p, q }; } };
}

/**
 * Кисть скользит по коже от места a к месту b (оба посчитал lay): k — 0…1. Поворот и пальцы меняются плавно,
 * а вдоль нормали кисть подвигается так, чтобы касаться кожи host в каждом кадре. Возвращает то же, что lay, — для touch.
 */
export function slide(body, [a, b], k, { host, keep, soft = 1 }) {
  const { fig } = body, w = body.world(), A = a.follow(w), B = b.follow(w), p = A.p.lerp(B.p, k), q = A.q.slerp(B.q, k), n = a.n.clone().lerp(b.n, k).normalize();
  const fingers = Object.fromEntries(Object.entries(a.fingers).map(([j, v]) => [j, Object.fromEntries(Object.keys(v).map((e) => [e, v[e] + ((b.fingers[j][e] ?? 0) - v[e]) * k]))]));
  const own = handOf(fig, a.s), skin = new Skin(fig.surface(w, fig.select(host, keep)));
  for (let i = 0; i < 3; i++) { const pts = own.place(p, q, fingers); p.addScaledVector(n, (-soft - Math.min(...Object.values(own.parts).map((e) => skin.low(pts(e))))) / 1000); }
  body.fingers[a.s] = fingers;
  return { s: a.s, fingers, n, follow: () => ({ p: p.clone(), q: q.clone() }) };
}

/** Привести кисть s на её место на теле: рука тянется к точке, локоть — в сторону pole. */
export function touch(b, s, held, { pole, turnTo = 10, k = 200, iters = 40, wrist = 0, lim, rest } = {}) {
  const { p, q } = held.follow(), r = b.reach(s, (h, x) => [at(h.wrist, p), facing(h.m, q, turnTo), pole ? elbowTo(h, pole, k) : 0, rest?.(h, x) ?? 0], { iters, wrist, stiff: 0.2, lim: { hand: [-80, 70], deviation: [-28, 34], ...lim } });
  return { ...r, tilt: b.plant(s, q) };
}
