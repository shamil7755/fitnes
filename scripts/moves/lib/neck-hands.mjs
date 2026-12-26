// Кисть, лежащая на неровной опоре (голова, край блина): где она стоит и как согнуты пальцы, чтобы ладонь и подушечки касались кожи.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { minimize } from './solve.mjs';
import { openHand } from './hands.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];
const TIP = 0.62; // кончик пальца сгибается вслед за средним суставом

/** Участки правой кисти, которыми она касается опоры. */
export function pads(fig) {
  if (fig._pads) return fig._pads;
  const root = 'hand_r', hr = fig.joint(fig.pose({}).world, root), pick = (re, keep, k = 0.45) => fig.select(re, keep, k);
  const parts = {
    heel: pick(/^hand_r$/, (p) => p[1] > hr.y - 0.035),
    palm: pick(/^hand_r$/, (p, n) => p[1] < hr.y - 0.035 && p[1] > hr.y - 0.075 && n[2] > 0.3),
    indexBase: pick(/^(hand|index_01)_r$/, (p) => p[1] < hr.y - 0.065 && p[0] < hr.x - 0.012),
    littleBase: pick(/^(hand|little_01)_r$/, (p) => p[1] < hr.y - 0.06 && p[0] > hr.x + 0.004),
  };
  for (const f of FINGERS) for (const k of [1, 2, 3]) parts[f + k] = pick(new RegExp(`^${f}_0${k}_r$`), undefined, 0.34);
  parts.thumb1 = pick(/^thumb_01_r$/); parts.thumb2 = pick(/^thumb_02_r$/); parts.thumb3 = pick(/^thumb_03_r$/);
  parts.all = pick(/^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)_r$/, undefined, 0.6);
  return (fig._pads = parts);
}

/** Углы пальцев: по три числа на палец — основание, середина, разведение; потом большой палец. */
export const fingersOf = (x) => {
  const out = {};
  FINGERS.forEach((f, i) => { out[f + '_01'] = { flexion: x[i * 3], spread: x[i * 3 + 2] }; out[f + '_02'] = { flexion: x[i * 3 + 1] }; out[f + '_03'] = { flexion: x[i * 3 + 1] * TIP }; });
  out.thumb_01 = { flexion: x[12], abduction: x[13], rotation: x[14] }; out.thumb_02 = { flexion: x[15] }; out.thumb_03 = { flexion: x[16] };
  return out;
};
/** Обратно: из углов — числа. */
export const packFingers = (g) => [...FINGERS.flatMap((f) => [g[f + '_01'].flexion ?? 0, g[f + '_02'].flexion ?? 0, g[f + '_01'].spread ?? 0]), g.thumb_01.flexion ?? 0, g.thumb_01.abduction ?? 0, g.thumb_01.rotation ?? 0, g.thumb_02?.flexion ?? 0, g.thumb_03?.flexion ?? 0];

/** Точки участков кисти в её собственных осях при таких пальцах. */
export function handSkin(fig, fingers, names) {
  const parts = pads(fig), { world } = fig.pose(Object.fromEntries(Object.entries(fingers).map(([k, v]) => [k + '_r', v]))), inv = world[fig.rig.index.get('hand_r')].clone().invert(), v = V(0, 0, 0);
  return Object.fromEntries(names.map((n) => { const { P } = fig.surface(world, parts[n]); for (let i = 0; i < P.length; i += 3) v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).toArray(P, i); return [n, P]; }));
}
/** Самое близкое к опоре место участка, мм (минус — внутри). */
export function nearest(P, p, q, sd) {
  const v = V(0, 0, 0);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyQuaternion(q).add(p); const d = sd(v.x, v.y, v.z); if (d < m) m = d; }
  return m * 1000;
}

/**
 * Положить правую кисть на голову: at — место на коже { p, n }, dir — куда смотрят пальцы.
 * press — насколько мягкая ладонь вдавлена, мм. Возвращает сустав кисти p, её поворот q (в осях головы) и пальцы.
 */
export function layPalm(fig, sd, { at, dir, press = 1.5, spread = [-3, -1, 2, 5], relax = [6, 12], thumb = [4, 26, 0, 6, 10], reach = 0.07, hold = 1, over = 0, calm = 1, name = 'на голове', keep = null }, log) {
  const flat = openHand(fig, { spread: 3 }), n = at.n.clone(), t = dir.clone().addScaledVector(n, -dir.dot(n)).normalize();
  const q0 = flat.turn(n, t), p0 = at.p.clone().addScaledVector(t, -reach).addScaledVector(n, flat.lift + 0.004), one = new THREE.Quaternion();
  const own = keep ? packFingers(keep) : [...FINGERS.flatMap((_, i) => [relax[0], relax[1], spread[i]]), ...thumb], x0 = [0, 0, 0, 0, 0, 0, ...own];
  const put = (x) => { const w = V(x[3], x[4], x[5]), a = w.length(); return { p: p0.clone().add(V(x[0], x[1], x[2]).multiplyScalar(0.001)), q: (a > 1e-9 ? new THREE.Quaternion().setFromAxisAngle(w.divideScalar(a), rad(a)) : one.clone()).multiply(q0), fingers: fingersOf(x.slice(6)) }; };
  const names = Object.keys(pads(fig)).filter((k) => k !== 'all');
  const gaps = (x) => { const s = put(x), skin = handSkin(fig, s.fingers, names); return { ...s, gap: Object.fromEntries(names.map((k) => [k, nearest(skin[k], s.p, s.q, sd) - over])) }; };
  const mark = V(...fig.meta.anchors.palm_r.offset); // середина ладони
  // keep — пальцы уже согнуты и такими остаются: подбирается только место кисти
  const lim = [...Array(3).fill([-60, 60]), ...Array(3).fill([-70, 70]), ...(keep ? own.map((v) => [v, v]) : [...FINGERS.flatMap(() => [[-10, 60], [0, 70], [-14, 16]]), [-20, 45], [-5, 55], [-20, 40], [-5, 50], [-5, 60]])];
  const r = minimize(x0, (x) => {
    const { p, q, gap: g } = gaps(x), e = [], c = mark.clone().applyQuaternion(q).add(p).sub(at.p), side = t.clone().cross(n);
    e.push((g.heel + press) * 1.2, (g.indexBase + press) * 0.8, (g.littleBase + press) * 0.8, Math.min(0, g.palm + press) * 1.5);
    for (const f of FINGERS) e.push(Math.min(0, g[f + 1] + 0.5) * 1, Math.max(0, g[f + 1] - 3) * 0.2, (g[f + 2] - 0.3) * 0.7, (g[f + 3] + 0.6) * 1);
    e.push(Math.min(0, g.thumb1 + 1), Math.min(0, g.thumb2 + 0.5), (g.thumb2 - 1) * 0.3, (g.thumb3 + 0.6) * 0.8);
    // середина ладони — над выбранным местом, пальцы смотрят, куда просили
    const aim = V(0, -1, 0).applyQuaternion(q); // вдоль кисти к пальцам
    e.push(c.dot(t) * 120 * hold, c.dot(side) * 120 * hold, aim.dot(side) * 25 * hold);
    for (let i = 0; i < 17; i++) { const j = 6 + i; e.push((x[j] - x0[j]) * calm * (i % 3 === 2 && i < 12 ? 0.15 : 0.05)); }
    // соседние пальцы согнуты похоже
    for (const k of [0, 1]) for (let f = 0; f < 3; f++) e.push((x[6 + f * 3 + k] - x[9 + f * 3 + k]) * 0.06 * calm);
    return e;
  }, lim, { h: 0.05, iters: 80 });
  const out = gaps(r.x);
  log?.(`кисть ${name}: ошибка ${Math.sqrt(r.cost).toFixed(1)}, мм до кожи: ${Object.entries(out.gap).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
  log?.(`   пальцы: ${FINGERS.map((f, i) => `${f} ${r.x.slice(6 + i * 3, 9 + i * 3).map((v) => v.toFixed(0)).join('/')}`).join(', ')}, большой ${r.x.slice(18).map((v) => v.toFixed(0)).join('/')}`);
  return { p: out.p, q: out.q, fingers: out.fingers, x: r.x.slice(6) };
}

/** Направление по коже головы у места с азимутом az: 0 — вверх, + — назад, − — к лицу, °. */
export const tangent = (az, turn) => V(-Math.cos(rad(az)) * Math.sin(rad(turn)), Math.cos(rad(turn)), -Math.sin(rad(az)) * Math.sin(rad(turn)));

/**
 * Путь ладони вокруг головы от места a к месту b (у обоих az, y, turn и подобранные p, q, fingers): посередине она отходит от кожи на gap, м.
 * Возвращает (k: 0…1) → { p, q, fingers } в осях головы. curl — на сколько ° пальцы сгибаются в пути.
 */
export function around(fig, S, a, b, { gap = 0.05, high = 0, curl = 8 } = {}) {
  const flat = openHand(fig, { spread: 3 }), xa = packFingers(a.fingers), xb = packFingers(b.fingers);
  const plain = (k, off) => {
    const az = lerp(a.az, b.az, k), y = lerp(a.y, b.y, k) + high * Math.sin(Math.PI * k), { p, n } = S.at(az, y), t = tangent(az, lerp(a.turn, b.turn, k));
    t.addScaledVector(n, -t.dot(n)).normalize();
    return { q: flat.turn(n, t), p: p.addScaledVector(t, -0.07).addScaledVector(n, flat.lift + off) };
  };
  // чем подобранное положение отличается от простого: поправка плавно переходит от одного конца к другому
  const fix = (h, k) => { const s = plain(k, 0), q = s.q.clone().invert(); return { p: h.p.clone().sub(s.p).applyQuaternion(q), q: q.multiply(h.q) }; }, fa = fix(a, 0), fb = fix(b, 1);
  return (k) => {
    const s = plain(k, gap * Math.sin(Math.PI * k) ** 1.0), dp = fa.p.clone().lerp(fb.p, k), dq = fa.q.clone().slerp(fb.q, k), c = curl * Math.sin(Math.PI * k);
    return { p: s.p.add(dp.applyQuaternion(s.q)), q: s.q.multiply(dq), fingers: fingersOf(xa.map((v, i) => lerp(v, xb[i], k) + (i < 12 && i % 3 < 2 ? c : 0))) };
  };
}

/**
 * Путь кисти по воздуху от опоры a до опоры b (у обеих p, q, fingers в мире): выходит из a вдоль вектора A, приходит в b со стороны B.
 * Возвращает (k: 0…1) → { p, q, fingers }; curl — на сколько ° пальцы сгибаются посередине.
 */
export function between(a, b, { a: A, b: B, curl = 12 }) {
  const p = [a.p, a.p.clone().add(A), b.p.clone().add(B), b.p], xa = packFingers(a.fingers), xb = packFingers(b.fingers);
  return (k) => {
    const m = 1 - k, c = curl * Math.sin(Math.PI * k) ** 2, w = [m * m * m, 3 * m * m * k, 3 * m * k * k, k * k * k];
    return { p: p.reduce((s, v, i) => s.addScaledVector(v, w[i]), V(0, 0, 0)), q: a.q.clone().slerp(b.q, k * k * (3 - 2 * k)), fingers: fingersOf(xa.map((v, i) => lerp(v, xb[i], k) + (i < 12 && i % 3 < 2 ? c : 0))) };
  };
}

/** Запястье: сгиб (минус — к тылу кисти), отклонение, скрутка, °. */
export function wristOf(b, s) {
  const i = b.id('hand_' + s), a = b.arm[s], q = a.fixed ?? b.rig.compose(i, { flexion: a.hand, deviation: a.deviation });
  const f = b.rig.joints[i].dof[0][1], w = V(q.x, q.y, q.z).multiplyScalar(q.w < 0 ? -1 : 1), l = w.length();
  if (l > 1e-9) w.setLength(deg(2 * Math.asin(Math.min(1, l))));
  const z = b.rig.joints[i].dof[1][1];
  return [w.dot(f), w.dot(z), w.dot(f.clone().cross(z).normalize())];
}

/** Не входит ли кисть в голову и не задевают ли кисти друг друга: самое плохое по всем кадрам и где это. */
export function touch(fig, S, frames, log, sides = ['r']) {
  const v = V(0, 0, 0), deep = { d: Infinity }, mid = { d: Infinity };
  for (const s of sides) {
    const part = s === 'r' ? pads(fig).all : (fig._padsL ??= fig.select(/^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)_l$/, undefined, 0.6));
    for (const { world, t } of frames) {
      const { P } = fig.surface(world, part), inv = world[S.joint].clone().invert();
      let near = Infinity, x = Infinity, id = 0, ix = 0;
      for (let i = 0; i < P.length; i += 3) {
        v.set(P[i], P[i + 1], P[i + 2]);
        const c = s === 'r' ? -v.x : v.x;
        if (c < x) { x = c; ix = i / 3; }
        v.applyMatrix4(inv);
        const d = S.sd(v.x, v.y, v.z);
        if (d < near) { near = d; id = i / 3; }
      }
      const name = (k) => { const g = part.ids[k]; let b = 0; for (let j = 1; j < 4; j++) if (fig.W[g * 4 + j] > fig.W[g * 4 + b]) b = j; return fig.rig.joints[fig.J[g * 4 + b]].name; };
      if (near < deep.d) Object.assign(deep, { d: near, t, name: name(id) });
      if (x < mid.d) Object.assign(mid, { d: x, t, name: name(ix) });
    }
  }
  log(`кисти: ближе всего к коже головы ${(deep.d * 1000).toFixed(1)} мм (${deep.name}, ${deep.t.toFixed(2)} с), до середины тела ${(mid.d * 1000).toFixed(1)} мм (${mid.name}, ${mid.t.toFixed(2)} с)`);
}

/** То же для неподвижной опоры в мире (бедро, блин): самое глубокое место правой кисти по всем кадрам. */
export function rests(fig, sd, frames, log, name) {
  const part = pads(fig).all, one = new THREE.Quaternion(), o = V(0, 0, 0), deep = { d: Infinity };
  for (const { world, t } of frames) { const d = nearest(fig.surface(world, part).P, o, one, sd); if (d < deep.d) Object.assign(deep, { d, t }); }
  log(`кисть ${name}: ближе всего ${deep.d.toFixed(1)} мм (${deep.t.toFixed(2)} с)`);
}
