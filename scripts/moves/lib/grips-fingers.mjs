// Пальцы, которые двигаются вместе со снарядом: рукоять скатывается из кулака к кончикам пальцев и обратно.
// Считается один раз таблицей (доля сжатия v: 1 — кулак, 0 — рукоять висит на согнутых кончиках), в движении берётся промежуток между её строками.
import * as THREE from 'three';
import { GRIP, V, lerp, rad } from './kit.mjs';
import { minimize } from './solve.mjs';

export const FINGERS = ['index', 'middle', 'ring', 'little'];
const NAMES = FINGERS.flatMap((f) => [1, 2, 3].map((k) => `${f}_0${k}`));

/** Кожа правой кисти по фалангам, каждая step-я точка. */
export function skin(fig, step = 1) {
  const own = (fig._skins ??= {});
  if (own[step]) return own[step];
  // точка относится к той фаланге, чей вес больше
  const names = new Map(fig.rig.joints.map((j) => [j.i, /^(index|middle|ring|little|thumb)_0\d_r$/.test(j.name) ? j.name.slice(0, -2) : j.name === 'hand_r' ? 'hand' : null])), lots = {};
  for (let v = 0; v < fig.count; v++) {
    let best = 0, name = null;
    for (let k = 0; k < 4; k++) if (fig.W[v * 4 + k] > best) { best = fig.W[v * 4 + k]; name = names.get(fig.J[v * 4 + k]); }
    if (name) (lots[name] ??= []).push(v);
  }
  const take = (at, a, k, C) => { const o = new C(at.length * k); at.forEach((v, j) => { for (let e = 0; e < k; e++) o[j * k + e] = a[v * k + e]; }); return o; };
  const out = Object.fromEntries(Object.entries(lots).map(([n, all]) => { const at = all.filter((_, i) => i % step === 0); return [n, { ids: at, P: take(at, fig.P, 3, Float32Array), N: take(at, fig.N, 3, Float32Array), J: take(at, fig.J, 4, Uint8Array), W: take(at, fig.W, 4, Float32Array) }]; }));
  return (own[step] = out);
}
/** Точки участка в осях кисти при таких углах пальцев. */
export function inHand(fig, part, angles) {
  const { world } = fig.pose(angles), inv = world[fig.rig.index.get('hand_r')].clone().invert(), { P } = fig.surface(world, part), v = V(0, 0, 0), out = [];
  for (let i = 0; i < P.length; i += 3) out.push(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).clone());
  return out;
}
/** Оси кисти: out — из ладони, along — от большого пальца к мизинцу (наискось на slant °), tip — к кончикам пальцев. */
export function axes(fig, slant = 0) {
  const palm = fig.meta.anchors.palm_r, back = V(...palm.back).normalize(), along = V(...palm.along).applyAxisAngle(back, rad(slant)).normalize(), out = back.clone().negate();
  out.addScaledVector(along, -out.dot(along)).normalize();
  return { out, along, tip: along.clone().cross(out).normalize(), offset: V(...palm.offset) };
}
const pack = (g) => NAMES.map((n) => g[n].flexion ?? 0);
const unpack = (x, like = GRIP) => Object.fromEntries(NAMES.map((n, i) => [n, { ...like[n], flexion: x[i] }]));

/**
 * Таблица хвата от раскрытых пальцев (v = 0) до кулака (v = 1). closed — { grip, offset } кулака (lib/grip.mjs), slant — [раскрыт, кулак], open — углы пальцев, к которым стремится раскрытая кисть
 * [основание, середина, кончик] на каждый палец, thumb — большой палец раскрытой кисти. r — радиус рукояти.
 * Возвращает (v) → { grip, offset, slant } для Body.grasp.
 */
export function rolling(fig, { r, closed = { grip: GRIP }, slant = [14, 14], open, thumb, n = 10, sink = [2.5, 2.5, 2.2], thumbs = [0.35, 1] }, log) {
  const parts = skin(fig, 2), home = V(...(closed.offset ?? fig.meta.anchors.palm_r.offset)), shut = pack(closed.grip), wide = open.flat(), rows = [];
  let x = [...shut, 0, 0];
  for (let i = n; i >= 0; i--) {
    const v = i / n, A = axes(fig, lerp(...slant, v)), aim = shut.map((s, k) => lerp(wide[k], s, v)), like = Object.fromEntries(NAMES.map((k) => [k, { ...closed.grip[k], spread: (closed.grip[k].spread ?? 0) * lerp(0.55, 1, v) }]));
    const spot = (y) => home.clone().addScaledVector(A.out, y[12] / 1000).addScaledVector(A.tip, y[13] / 1000);
    const gaps = (y) => {
      const angles = unpack(y, like), c = spot(y), w = {};
      const { world } = fig.pose(angles), inv = world[fig.rig.index.get('hand_r')].clone().invert(), p = V(0, 0, 0);
      for (const k of [...NAMES, 'hand']) {
        const { P } = fig.surface(world, parts[k]); let m = Infinity;
        for (let j = 0; j < P.length; j += 3) { p.set(P[j], P[j + 1], P[j + 2]).applyMatrix4(inv).sub(c); m = Math.min(m, p.addScaledVector(A.along, -p.dot(A.along)).length()); }
        w[k] = (m - r) * 1000;
      }
      return w;
    };
    if (i < n) {
      const s = minimize(x, (y) => {
        const g = gaps(y), e = [];
        for (const f of FINGERS) for (let k = 1; k <= 3; k++) {
          const d = g[`${f}_0${k}`] + sink[k - 1], hold = [Math.max(0, v - 0.35) * 0.5, 0.75, 1][k - 1];
          e.push(d < 0 ? d * 1.6 : d * hold);
        }
        const d = g.hand + 2; e.push(d < 0 ? d * 1.6 : 0);
        return [...e, ...y.slice(0, 12).map((a, k) => (a - aim[k]) * lerp(0.07, 0.3, v ** 3)), ...y.slice(12).map((a) => a * v ** 3 * 0.8)];
      }, [...FINGERS.flatMap(() => [[-5, 92], [5, 105], [0, 72]]), [-30, 60], [-10, 90]], { h: 0.15, iters: 40 });
      x = s.x;
    }
    const g = gaps(x);
    log?.(`v ${v.toFixed(1)}: рукоять от кулака наружу ${x[12].toFixed(1)}, к кончикам ${x[13].toFixed(1)} мм; ${FINGERS.map((f, k) => `${x.slice(k * 3, k * 3 + 3).map((a) => a.toFixed(0)).join('/')} (${[1, 2, 3].map((j) => g[`${f}_0${j}`].toFixed(1)).join(' ')})`).join(', ')}, ладонь ${g.hand.toFixed(1)}`);
    rows[i] = { x: [...x], spread: like, offset: spot(x) };
  }
  const keys = ['thumb_01', 'thumb_02', 'thumb_03'];
  return (v) => {
    const t = Math.min(n - 1e-6, Math.max(0, v * n)), i = Math.floor(t), k = t - i, at = (j) => rows[Math.min(n, Math.max(0, j))];
    // через строки таблицы идёт гладкая кривая
    const mix = (g) => { const [a, b, c, d] = [g(at(i - 1)), g(at(i)), g(at(i + 1)), g(at(i + 2))]; return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); };
    const grip = Object.fromEntries(NAMES.map((name, j) => [name, { flexion: mix((o) => o.x[j]), spread: mix((o) => o.spread[name].spread ?? 0) }]));
    const h = Math.min(1, Math.max(0, (v - thumbs[0]) / (thumbs[1] - thumbs[0]))), q = h * h * (3 - 2 * h);
    for (const name of keys) grip[name] = Object.fromEntries(['flexion', 'abduction', 'rotation'].map((a) => [a, lerp(thumb[name]?.[a] ?? 0, closed.grip[name][a] ?? 0, q)]));
    return { grip, offset: [0, 1, 2].map((j) => mix((o) => o.offset.getComponent(j))), slant: lerp(...slant, v) };
  };
}

// ---------- общее для щипка и эспандера ----------
const THUMB = ['thumb_01', 'thumb_02', 'thumb_03'];
const thumbOf = (t) => ({ thumb_01: { flexion: t[0], abduction: t[1], rotation: t[2] }, thumb_02: { flexion: t[3] }, thumb_03: { flexion: t[4] } });
const THUMB_LIM = [[-20, 45], [-8, 58], [-18, 42], [-8, 60], [-8, 60]];
/** Все фаланги в осях кисти (начало — сустав кисти) при таких углах. */
const phalanges = (fig, parts, angles) => {
  const { world } = fig.pose(angles), inv = world[fig.rig.index.get('hand_r')].clone().invert(), out = {};
  for (const [k, p] of Object.entries(parts)) { const { P } = fig.surface(world, p), v = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; } out[k] = P; }
  return out;
};
const each = (P, f) => { for (let i = 0; i < P.length; i += 3) f(P[i], P[i + 1], P[i + 2]); };
/** Сколько от кожи P до цилиндра радиуса r с осью через c вдоль d, мм. */
const toRod = (P, c, d, r) => { let m = Infinity; each(P, (x, y, z) => { const a = x - c.x, b = y - c.y, e = z - c.z, k = a * d.x + b * d.y + e * d.z; m = Math.min(m, a * a + b * b + e * e - k * k); }); return (Math.sqrt(m) - r) * 1000; };

/**
 * Кистевой эспандер: одна рукоять неподвижно лежит в ладони, вторую сгибают пальцы. Рукояти идут от пружины (она у указательного пальца) к мизинцу.
 * S: r — радиус рукояти, top — от точки хвата до оси пружины вдоль рукояти, gap — между осями рукоятей, когда они сжаты, side — куда отходит вторая рукоять: угол от «прочь из ладони» к кончикам пальцев, °;
 * low — насколько рукоять в ладони ближе к запястью, чем гриф, м; open и shut — углы между рукоятями, °.
 * Возвращает { hold: { offset, slant }, fingers(v), angle(v) }: v — доля сжатия.
 */
export function gripping(fig, S, log) {
  const parts = skin(fig, 2), A = axes(fig, S.slant), n = 8, rows = [], home = A.offset.clone().addScaledVector(A.tip, -S.low);
  // рукоять ложится на ладонь: чуть вдавлена в неё
  const flat = phalanges(fig, { hand: parts.hand }, {});
  for (let i = 0; i < 30; i++) home.addScaledVector(A.out, -(toRod(flat.hand, home, A.along, S.r) + 3) / 1000);
  const away = A.out.clone().multiplyScalar(Math.cos(rad(S.side))).addScaledVector(A.tip, Math.sin(rad(S.side))), axle = home.clone().addScaledVector(A.along, -S.top), pin = away.clone().cross(A.along).normalize();
  const second = (a) => { const q = new THREE.Quaternion().setFromAxisAngle(pin, rad(-a)), d = A.along.clone().applyQuaternion(q); if (d.dot(away) < -1e-6) throw new Error('рукоять эспандера открывается не в ту сторону'); return { d, c: axle.clone().add(away.clone().multiplyScalar(S.gap).applyQuaternion(q)) }; };
  const angle = (v) => lerp(S.open, S.shut, v), wide = S.fingers[0].flat(), shut = S.fingers[1].flat(), fan = [2, -4, -9, -14];
  const like = Object.fromEntries(NAMES.map((k, i) => [k, i % 3 ? {} : { spread: fan[i / 3] }]));
  let x = [...shut, ...S.thumb], thumb = null;
  const apart = (p, q) => { let m = Infinity; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < q.length; j += 9) m = Math.min(m, (p[i] - q[j]) ** 2 + (p[i + 1] - q[j + 1]) ** 2 + (p[i + 2] - q[j + 2]) ** 2); return Math.sqrt(m) * 1000; };
  // сначала сжатый кулак: там находит своё место большой палец, дальше он неподвижен; потом от раскрытой кисти к сжатой, держась прошлой строки
  for (const i of [n, ...Array.from({ length: n + 1 }, (_, k) => k)]) {
    const was = thumb && i ? rows[i - 1] : null;
    if (thumb && !i) x = [...wide, ...thumb];
    const v = i / n, H = second(angle(v)), aim = [...wide.map((a, k) => lerp(a, shut[k], v)), ...S.thumb], full = (y) => (thumb ? [...y, ...thumb] : y);
    const look = (y) => { const P = phalanges(fig, parts, { ...unpack(y, like), ...thumbOf(y.slice(12)) }); return { P, far: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, toRod(p, H.c, H.d, S.r)])), near: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, toRod(p, home, A.along, S.r)])) }; };
    const s = minimize(thumb ? x.slice(0, 12) : x, (short) => {
      const y = full(short), { P, far, near } = look(y), e = [];
      for (const f of FINGERS) {
        for (const [k, w, t] of [[1, 0, -1], [2, 0.7, -2], [3, 1, -2.2]]) { const g = far[`${f}_0${k}`] - t; e.push(g < 0 ? g * 1.6 : g * w); }
        for (const k of [1, 2, 3]) e.push(Math.min(0, near[`${f}_0${k}`] + 1) * 1.2);
      }
      if (was) for (let k = 0; k < 12; k++) e.push((y[k] - was[k]) * 0.16);
      if (!thumb) {
        for (const k of THUMB.slice(1)) e.push(Math.min(0, far[k] + 1) * 1.2, Math.min(0, near[k] + 2) * 1.2);
        // большой лежит поверх указательного, не проходя сквозь него
        const g = [apart(P.thumb_03, P.index_02), apart(P.thumb_03, P.index_03), apart(P.thumb_02, P.index_02), apart(P.thumb_02, P.index_03)];
        e.push(...g.map((d) => Math.min(0, d - 4) * 1.5), (Math.min(...g) - 4) * 0.5);
      }
      for (let j = 1; j < 4; j++) for (const [k, w] of [[0, 0.16], [1, 0.1], [2, 0.06]]) e.push((y[j * 3 + k] - y[j * 3 - 3 + k] - (aim[j * 3 + k] - aim[j * 3 - 3 + k])) * w); // соседние пальцы сгибаются похоже
      return [...e, ...short.map((a, k) => (a - aim[k]) * (k < 12 ? 0.13 : 0.06))];
    }, [...FINGERS.flatMap(() => [[-10, 92], [2, 105], [0, 72]]), ...(thumb ? [] : THUMB_LIM)], { h: 0.15, iters: 40 });
    x = full(s.x);
    thumb ??= x.slice(12);
    const { far, near } = look(x);
    log?.(`сжатие ${v.toFixed(2)}, угол ${angle(v).toFixed(0)}°: ${FINGERS.map((f, k) => `${x.slice(k * 3, k * 3 + 3).map((a) => a.toFixed(0)).join('/')} (${[1, 2, 3].map((j) => far[`${f}_0${j}`].toFixed(1)).join(' ')})`).join(', ')}; большой ${x.slice(12).map((a) => a.toFixed(0)).join('/')} (${THUMB.map((k) => near[k].toFixed(1)).join(' ')} и ${THUMB.map((k) => far[k].toFixed(1)).join(' ')})`);
    rows[i] = [...x];
  }
  const fingers = (v) => { const t = Math.min(n - 1e-6, Math.max(0, v * n)), i = Math.floor(t), k = t - i, at = (j) => rows[Math.min(n, Math.max(0, j))]; return { ...unpack(Array.from({ length: 12 }, (_, j) => { const [a, b, c, d] = [at(i - 1)[j], at(i)[j], at(i + 1)[j], at(i + 2)[j]]; return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); }), like), ...thumbOf(thumb) }; };
  return { hold: { offset: home.toArray(), slant: S.slant }, fingers, angle };
}

/**
 * Щипок: два блина вместе толщиной wide висят под ладонью — четыре пальца лежат на наружной стороне, большой прижат к внутренней. r — радиус блинов.
 * Возвращает { grip, offset, slant, tilt, rim }: offset — середина верхнего края блинов в осях кисти, tilt — на сколько ° плоскость блинов отвёрнута от плоскости ладони.
 */
export function pinching(fig, { wide, r, slant = 0, fingers, thumb, tilt = 15 }, log) {
  const parts = skin(fig, 2), A = axes(fig, slant), fan = [3, -3, -8, -13], like = Object.fromEntries(NAMES.map((k, i) => [k, i % 3 ? {} : { spread: fan[i / 3] }]));
  /** Оси блинов: n — поперёк них (от пальцев к большому), down — отвесно вниз. */
  const basis = (g) => { const q = new THREE.Quaternion().setFromAxisAngle(A.along, rad(g)); return { n: A.out.clone().applyQuaternion(q), down: A.tip.clone().applyQuaternion(q) }; };
  // [сгибы пальцев, большой палец, наклон, наружная сторона блинов от начала осей, мм]. Верх блинов упирается в то, что между их плоскостями: перепонку большого пальца и ладонь
  const look = (x) => {
    const P = phalanges(fig, parts, { ...unpack(x, like), ...thumbOf(x.slice(12, 17)) }), { n, down } = basis(x[17]), a = x[18] / 1000, out = {};
    let top = -Infinity;
    for (const k of ['hand', 'thumb_01', ...FINGERS.map((f) => f + '_01')]) each(P[k], (X, Y, Z) => { const q = X * n.x + Y * n.y + Z * n.z - a; if (q > 0.002 && q < wide - 0.002) top = Math.max(top, X * down.x + Y * down.y + Z * down.z); });
    if (top < -1) top = 0.05;
    for (const [k, p] of Object.entries(P)) {
      let hi = -Infinity, lo = Infinity, where = V(0, 0, 0), deep = -Infinity;
      each(p, (X, Y, Z) => { const t = X * down.x + Y * down.y + Z * down.z; deep = Math.max(deep, t - top); if (t < top + 0.004) return; const s = X * n.x + Y * n.y + Z * n.z - a; hi = Math.max(hi, s); if (s < lo) { lo = s; where.set(X, Y, Z); } });
      out[k] = { hi: hi > -1 ? hi * 1000 : 0, lo: lo < 1 ? (lo - wide) * 1000 : 0, where, deep: deep * 1000 };
    }
    return { out, P, n, down, a, top };
  };
  const x0 = [...fingers.flat(), ...thumb, tilt, 0];
  { const { P, n } = look(x0); let hi = -Infinity; each(P.middle_03, (X, Y, Z) => { hi = Math.max(hi, X * n.x + Y * n.y + Z * n.z); }); x0[18] = hi * 1000; }
  const s = minimize(x0, (x) => {
    const { out } = look(x), e = [];
    for (const f of FINGERS) e.push(out[`${f}_03`].hi - 2.5, (out[`${f}_02`].hi - 1) * 0.6, Math.max(0, out[`${f}_01`].hi - 1) * 0.6);
    const t = out.thumb_03;
    e.push(t.lo + 2.5, Math.min(0, out.thumb_02.lo + 1), Math.min(0, t.deep - 26) * 0.5, Math.min(0, out.middle_03.deep - 48) * 0.3);
    // подушечка большого — напротив указательного и среднего
    const opp = out.index_03.where.clone().add(out.middle_03.where).multiplyScalar(0.5);
    e.push(t.where.clone().sub(opp).dot(A.along) * 1000 * 0.1);
    return [...e, ...x.map((v, i) => (v - x0[i]) * (i < 12 ? 0.08 : i < 17 ? 0.04 : i === 17 ? 0.12 : 0.005))];
  }, [...FINGERS.flatMap(() => [[-20, 80], [0, 70], [0, 40]]), ...THUMB_LIM, [-75, 60], [-120, 90]], { h: 0.15, iters: 80 });
  const { out, P, n, down, a } = look(s.x);
  // верх блинов: всё, что между их плоскостями, остаётся выше круглого края
  const mid = V(0, 0, 0);
  let k = 0;
  for (const f of ['index_02', 'middle_02', 'ring_02', 'little_02']) each(P[f], (X, Y, Z) => { mid.x += X; mid.y += Y; mid.z += Z; k++; });
  mid.multiplyScalar(1 / k);
  let top = -Infinity;
  for (const p of ['hand', 'thumb_01', ...FINGERS.map((f) => f + '_01')].map((k) => P[k])) each(p, (X, Y, Z) => { const q = X * n.x + Y * n.y + Z * n.z - a; if (q < 0.003 || q > wide - 0.003) return; const c = (X - mid.x) * A.along.x + (Y - mid.y) * A.along.y + (Z - mid.z) * A.along.z; if (Math.abs(c) < r) top = Math.max(top, X * down.x + Y * down.y + Z * down.z + Math.sqrt(r * r - c * c) - r); });
  const c = A.along.clone().multiplyScalar(mid.dot(A.along)).addScaledVector(n, a + wide / 2).addScaledVector(down, top + 0.002);
  log?.(`щипок: ошибка ${Math.sqrt(s.cost).toFixed(1)}, наклон ${s.x[17].toFixed(0)}°; ${FINGERS.map((f, i) => `${s.x.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(0)).join('/')} (${[1, 2, 3].map((j) => out[`${f}_0${j}`].hi.toFixed(1)).join(' ')})`).join(', ')}; большой ${s.x.slice(12, 17).map((v) => v.toFixed(0)).join('/')} (${THUMB.map((t) => out[t].lo.toFixed(1)).join(' ')}); пальцы ниже края на ${FINGERS.map((f) => { let m = -Infinity; each(P[`${f}_03`], (X, Y, Z) => { m = Math.max(m, X * down.x + Y * down.y + Z * down.z); }); return ((m - top) * 1000).toFixed(0); }).join(' ')} мм, большой на ${((out.thumb_03.where.dot(down) - top) * 1000).toFixed(0)}`);
  return { grip: { ...unpack(s.x, like), ...thumbOf(s.x.slice(12, 17)) }, offset: c.toArray(), slant, tilt: s.x[17], n, down, along: A.along };
}
