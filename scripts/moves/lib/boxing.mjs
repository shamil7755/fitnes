// Единоборства в движении: боевая стойка, прямые, боковые и апперкоты, шаги. Противник, мешок или лапы — в стороне +z.
// Стойка левосторонняя: левая нога впереди, правая рука бьёт сзади. Поза — набор чисел; движение — ключи [время, что изменилось]:
// у каждого числа свои узлы, поэтому бёдра могут начать раньше плеч, а плечи — раньше кулака (track, fight).
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { minimize } from './solve.mjs';
import { gripFor } from './grip.mjs';
import { FIST } from './prone.mjs';
import { openHand } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { curve, onBall } from './jumps-air.mjs';
import { glovePoint } from '../../../src/body/gear/boxing.ts';

/** Кулак плотнее обычного: указательный палец свёрнут до конца. */
const CLOSED = { ...FIST, index_01: { flexion: 88, spread: -4 }, index_02: { flexion: 110 }, index_03: { flexion: 80 } };
/** Тело с кулаками; hands: 'fist' | 'open' | { r, l } */
export function fighter(fig, hands = 'fist') {
  const b = new Body(fig, { ...gripFor(fig, 0.009, 8), slant: 8 });
  for (const s of SIDES) b.fingers[s] = (hands[s] ?? hands) === 'fist' ? CLOSED : openHand(fig, LOOSE).fingers;
  return b;
}

/** Повернуть голову лицом вдоль dir; tilt — наклон темени к левому плечу, °. */
export function gaze(b, dir, tilt = 0) {
  const want = dir.clone().normalize(), up = V(Math.sin(rad(tilt)), Math.cos(rad(tilt)), 0), right = up.clone().cross(want).normalize(), i = b.id('head');
  const see = (x) => { b.neck = { flexion: x[0], rotation: x[1], side_bend: x[2] }; const m = b.world()[i]; return [Z.clone().transformDirection(m), X.clone().transformDirection(m)]; };
  const r = minimize([b.neck.flexion ?? 0, b.neck.rotation ?? 0, b.neck.side_bend ?? 0], (x) => { const [f, a] = see(x); return [...f.sub(want).multiplyScalar(57).toArray(), ...a.sub(right).multiplyScalar(20).toArray(), x[0] * 0.05, x[2] * 0.15]; }, [[-20, 16], [-24, 24], [-11, 11]], { iters: 12 });
  return deg(see(r.x)[0].angleTo(want));
}

// ---------- стойка ----------
/** Место подушечки стопы по голеностопу стойки: вокруг неё стопа поворачивается и поднимает пятку, сама подушечка не скользит. */
export const ball = (b, { x, z, yaw }) => { const { p } = onBall(b, { x: 0, z: 0, yaw }), c = onBall(b, { x: 0, z: 0, yaw, heel: 90 }); void p; void c; const t = b.fig._toe.clone().applyQuaternion(spin(Y, b.fig._sole.yaw - yaw)); return { x: x - t.x, z: z + t.z }; };
/** Стопа, у которой задана подушечка: x — от середины наружу, z — вдоль; up — на сколько поднята над полом, floor — высота коврика. */
export function sole(b, s, { x, z, yaw, heel = 0, up = 0, pole, floor = 0 }) {
  onBall(b, { x: 0, z: 0 });
  const t = b.fig._toe.clone().applyQuaternion(spin(Y, b.fig._sole.yaw - yaw)), f = onBall(b, { x: x + t.x, z: z - t.z, yaw, heel }), side = (v) => (s === 'r' ? v : flip(v)), sq = (q) => (s === 'r' ? q : flipQ(q));
  f.p.y += up + floor;
  const loose = Math.min(Math.max(0, heel) * 0.4, deg(Math.asin(Math.min(1, up / 0.075))));
  return b.legTo(s, { p: side(f.p), q: sq(f.q), pole: side(pole ? V(...pole) : f.dir), toes: sq(f.tip(heel < 0 ? heel : loose)) });
}

/** Боевая стойка: at — запястье от сустава головы, pole — куда смотрит локоть, twist: 90 — ладонь к себе, 0 — большой палец вверх, −90 — ладонь вниз. */
export function stance(b) {
  const l = { x: 0.12, z: 0.2, yaw: -18 }, r = { x: 0.15, z: -0.27, yaw: 38 };
  return {
    yaw: -32, pitch: 4, roll: 0, flex: 2, turn: 1, side: 0, hip: 0.825, cx: 0, cz: 0.02, tilt: 0, look: [0, -0.04, 1],
    feet: { l: { ...ball(b, l), yaw: -18, heel: 0, up: 0 }, r: { ...ball(b, r), yaw: 38, heel: 20, up: 0 } },
    arms: { l: { at: [0.115, -0.125, 0.25], pole: [0.45, -1, 0.05], twist: 15, dev: -6, pro: 4, up: 2 }, r: { at: [-0.1, -0.11, 0.185], pole: [-0.5, -1, -0.1], twist: 25, dev: -6, pro: 4, up: 2 } },
  };
}

const flat = (o, pre = '', out = {}) => { for (const [k, v] of Object.entries(o)) typeof v === 'object' ? flat(v, `${pre}${k}.`, out) : (out[pre + k] = v); return out; };
/**
 * Движение по ключам: base — поза целиком, keys — [[время, { …изменения }], …] по кругу за T секунд. Число, которого нет ни в одном ключе, стоит на месте;
 * возврат к base тоже нужно назвать ключом. Возвращает позу на момент t.
 */
export function track(base, keys, T) {
  const all = {};
  for (const [t, k] of keys) for (const [n, v] of Object.entries(flat(k))) (all[n] ??= []).push([((t % T) + T) % T, v]);
  const lines = Object.entries(all).map(([n, k]) => [n.split('.'), k.length > 1 ? curve(k, T) : () => k[0][1]]);
  return (t) => {
    const p = structuredClone(base);
    for (const [path, f] of lines) { let o = p; for (const n of path.slice(0, -1)) o = o[n]; o[path.at(-1)] = f(t); }
    return p;
  };
}

/** Поставить тело в позу. Возвращает { info, off }: строка для проверки и промах запястий, мм. */
export function put(b, p, { rounds = 5 } = {}) {
  Object.assign(b, { yaw: p.yaw, pitch: p.pitch, roll: p.roll, spine: { flexion: p.flex, rotation: p.turn, side_bend: p.side } });
  b.shift.y += p.hip - b.hips().y;
  let info = [], off = 0;
  const legs = () => { for (const s of SIDES) { const r = sole(b, s, p.feet[s]); info.push(`${s} колено ${r.knee.toFixed(0)}${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)}` : ''}`); } };
  const hands = () => {
    off = 0;
    for (const s of SIDES) {
      const a = p.arms[s];
      Object.assign(b.arm[s], { protraction: a.pro, elevation: a.up, hand: 0, deviation: a.dev, fixed: undefined });
      const to = b.joint('head').add(V(...a.at)), q = to.clone();
      for (let i = 0; i < 6; i++) { b.aimAt(s, q, V(...a.pole), a.twist); Object.assign(b.arm[s], { hand: a.hand ?? 0, deviation: a.dev }); q.add(to).sub(b.joint('hand_' + s)); }
      const miss = b.joint('hand_' + s).distanceTo(to) * 1000;
      off = Math.max(off, miss);
      info.push(`${s} локоть ${b.arm[s].elbow.toFixed(0)}${miss > 2 ? ` мимо ${miss.toFixed(0)}` : ''}`);
    }
  };
  for (let i = 0; i < rounds; i++) { info = []; legs(); gaze(b, V(...p.look), p.tilt); hands(); const c = b.com(); b.shift.x += p.cx - c.x; b.shift.z += p.cz - c.z; }
  info = []; legs(); const g = gaze(b, V(...p.look), p.tilt); hands();
  if (g > 3) info.push(`взгляд мимо на ${g.toFixed(0)}°`);
  return { info: info.join(', '), off };
}

// ---------- удары: поза в конце удара (добавляется к стойке) ----------
export const JAB = {
  yaw: -37, turn: -3, pitch: 6, hip: 0.81, cx: 0.0, cz: 0.05,
  arms: { l: { at: [0.02, -0.1, 0.63], pole: [0.85, -0.7, 0], twist: -80, dev: 0, pro: 16, up: 6 } }, feet: { r: { heel: 26 } },
};
export const CROSS = {
  yaw: 16, turn: 5, pitch: 6, hip: 0.8, cx: 0.02, cz: 0.07,
  arms: { r: { at: [-0.03, -0.1, 0.575], pole: [-0.85, -0.7, 0], twist: -80, dev: 0, pro: 16, up: 6 }, l: { at: [0.115, -0.12, 0.17] } }, feet: { r: { yaw: 6, heel: 36 }, l: { yaw: -10 } },
};
/** Боковой передней рукой: предплечье вдоль пола, локоть на высоте кулака, стопа повёрнута вместе с бедром. */
export const HOOK = {
  yaw: -46, turn: -4, pitch: 2, hip: 0.815, cx: 0.0, cz: 0.0,
  arms: { l: { at: [0.06, -0.12, 0.42], pole: [1, 0.12, -0.1], twist: -25, dev: 0, pro: 10, up: 8 } }, feet: { l: { yaw: -46, heel: 26 }, r: { yaw: 44, heel: 4 } },
};
/** Апперкот дальней рукой: кулак идёт вверх, ладонь к себе. */
export const UPPER = {
  yaw: 14, turn: 4, pitch: 4, hip: 0.82, cx: 0.02, cz: 0.03,
  arms: { r: { at: [-0.04, -0.14, 0.37], pole: [-0.3, -1, 0], twist: 95, dev: 0, pro: 10, up: 4 }, l: { at: [0.115, -0.12, 0.18] } }, feet: { r: { yaw: 6, heel: 36 }, l: { yaw: -10 } },
};
/** Та часть стойки, которую удар изменил: чтобы вернуться в неё. */
export const back = (base, hit) => { const walk = (a, h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'object' && !Array.isArray(v) ? walk(a[k], v) : a[k]])); return walk(base, hit); };
/** Только эти части: pick(HOOK, 'arms') … */
export const pick = (o, ...names) => Object.fromEntries(names.filter((n) => n in o).map((n) => [n, o[n]]));
export const omit = (o, ...names) => Object.fromEntries(Object.entries(o).filter(([n]) => !names.includes(n)));

/** Точки перчатки в мире: где она касается мешка или лапы. */
export function gloveSkin(b, s, nu = 16, nv = 28) {
  const g = b.grip(s, b.world()), p = V(...g), q = new THREE.Quaternion(...g.slice(3)), out = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) {
    const a = (i / nu) * Math.PI, c = (j / nv) * 2 * Math.PI, v = glovePoint(V(Math.sin(a) * Math.cos(c), Math.cos(a), Math.sin(a) * Math.sin(c))).applyQuaternion(q).add(p);
    out.push(s === 'r' ? v : flip(v));
  }
  return out;
}
export { V, X, Y, Z, rad, deg, round, cm, xyz, SIDES, flip, flipQ, spin, curve };

/**
 * Мешок качается вокруг крепления как тяжёлый маятник: hits — [[момент, толчок по x, толчок по z], …], толчок — скорость, рад/с, набирается за push секунд.
 * Возвращает наклон [x, z] на момент t; движение повторяется через T.
 */
export function swinging(hits, T, { w = 2.7, damp = 0.22, push = 0.07 } = {}) {
  const n = Math.round(T * 600), h = T / n, line = [0, 1].map((k) => {
    let a = 0, v = 0;
    const out = new Float64Array(n);
    for (let lap = 0; lap < 12; lap++) for (let i = 0; i < n; i++) {
      out[i] = a;
      let f = -w * w * a - 2 * damp * w * v;
      for (const hit of hits) { const x = ((i * h - hit[0]) % T + T) % T; if (x < push) f += (hit[k + 1] / push) * (1 - Math.cos((2 * Math.PI * x) / push)); }
      v += f * h; a += v * h;
    }
    return out;
  });
  return (t) => { const x = ((((t % T) + T) % T) / T) * n, i = Math.floor(x) % n, f = x - Math.floor(x); return line.map((o) => o[i] + (o[(i + 1) % n] - o[i]) * f); };
}
/** Насколько точки заходят в мешок, наклонённый на tilt, м (меньше нуля — не достают). */
export function intoBag(points, g, [ax, az]) {
  let m = -1;
  for (const p of points) if (p.y > g.y[0] && p.y < g.y[1]) { const d = g.hook - p.y; m = Math.max(m, g.r - Math.hypot(p.x - g.at[0] - d * Math.tan(ax), p.z - g.at[1] - d * Math.tan(az))); }
  return m;
}
/** Точки кожи участка. */
export function skin(b, name, re) { const P = b.surface(b.patch(name, re)), out = []; for (let i = 0; i < P.length; i += 3) out.push(V(P[i], P[i + 1], P[i + 2])); return out; }
