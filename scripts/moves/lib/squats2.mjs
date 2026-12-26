// Приседания без штанги: общее — свободная кисть, руки, которые поднимаются вперёд для равновесия, и руки, скрещенные на груди.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { X, Y, Z, along, at, cm, elbowTo, spin } from './body.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';
import { bowl } from './squat-goblet.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Присед: пауза внизу (это кадр для картинки), подъём, пауза стоя, медленно вниз. */
export const SQUAT = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }];
export const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 };
export const LEVELS = { ...QUADS, gluteus_maximus: 0.8, adductor_magnus: 0.4, erector_spinae: 0.35, hamstring: 0.3 };
/** Нагрузка на мышцы: у квадрицепса своя доля. */
export const quads = (k) => Object.fromEntries(Object.keys(QUADS).map((n) => [n, k]));
/** Лёгкий прогиб верха спины — как у остальных приседаний. */
export const BACK = { flexion: [0, 0, -1, -1, -1] };

/** Руки, скрещённые на груди (для crossArms из posterior-arms.mjs): ладони у противоположных плеч. */
export const ARMS = {
  girdle: { protraction: 16, elevation: 0 },
  hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
};

/** Свободная кисть: пальцы чуть согнуты, к мизинцу — сильнее. */
export const LOOSE = {
  index_01: { flexion: 4, spread: -1 }, index_02: { flexion: 8 }, index_03: { flexion: 5 },
  middle_01: { flexion: 7, spread: -1 }, middle_02: { flexion: 11 }, middle_03: { flexion: 7 },
  ring_01: { flexion: 10, spread: -1 }, ring_02: { flexion: 13 }, ring_03: { flexion: 8 },
  little_01: { flexion: 12, spread: -1 }, little_02: { flexion: 14 }, little_03: { flexion: 8 },
  thumb_01: { flexion: 3, abduction: 6 }, thumb_02: { flexion: 7 }, thumb_03: { flexion: 5 },
};

/**
 * Свободные руки: up — на сколько ° они подняты вперёд от опущенных, side — насколько разведены, bend — сгиб локтя, twist — см. handle() в base.mjs.
 * Считаются от мира, а не от наклонённого корпуса; pitch к этому моменту уже должен стоять.
 */
export function armsAhead(b, { up, side = 6, bend = 12, twist = -20, hand = 0, protraction = 0, elevation = -2 }) {
  const u = V(-Math.sin(rad(side)), -Math.cos(rad(side)), 0).applyQuaternion(spin(X, -up)), m = Z.clone().applyQuaternion(spin(X, -up));
  Object.assign(b.arm.r, { protraction, elevation });
  b.aim('r', { u, m, bend, twist });
  Object.assign(b.arm.r, { hand, deviation: 0, fixed: undefined });
  b.mirror('r', ['arm']);
}
export const mix = ([low, high], u) => lerp(low, high, u);
export { V, X, Y, Z, spin };

/** Предмет, который едет вместе с грудным отделом: p — точка, q — поворот. Возвращает функцию кадра → семь чисел для tracks. */
export function carried(b, p, q) {
  const i = b.id('spine_05'), own = b.world()[i].clone().invert().multiply(new THREE.Matrix4().compose(p, q, V(1, 1, 1)));
  return (w = b.world()) => { const P = V(0, 0, 0), Q = new THREE.Quaternion(); w[i].clone().multiply(own).decompose(P, Q, V(0, 0, 0)); return [...P.toArray().map((v) => round(v)), ...Q.toArray().map((v) => round(v, 1e5))]; };
}

/** Размеры гири 16 кг — как в src/body/gear/squats2.ts. */
export const BELL = { ball: 0.096, drop: 0.166, r: 0.0165, half: 0.063 };

/**
 * Гиря у груди: ладони сжимают дужку с боков, шар внизу. at — середина рукояти от середины плеч [выше, впереди], tilt — насколько дужка наклонена к груди, °,
 * low — середина ладони ниже рукояти, м. Считается стоя, дальше руки и гиря едут вместе с корпусом. Возвращает путь гири.
 */
export function byHorns(b, { at: [up, fore], tilt, low = 0.045, pole = V(-0.35, -1, 0.1) }, log) {
  const S = b.joint('upper_arm_r').setX(0), q = spin(X, -tilt), top = S.clone().add(V(0, up, fore)), foot = BELL.half * 0.86, tall = BELL.drop - Math.sqrt(BELL.ball ** 2 - foot ** 2);
  const horn = (k) => V(-BELL.half + (BELL.half - foot) * (k / tall), -k, 0), p = horn(low).applyQuaternion(q).add(top), dir = horn(1).sub(horn(0)).normalize().applyQuaternion(q);
  b.aimAt('r', p.clone().add(V(-0.05, -0.04, -0.05)), pole, 0);
  let r;
  for (let i = 0; i < 4; i++) { r = b.reach('r', (h) => [at(h.hold, p, 3000), along(h.dir, dir), elbowTo(h, pole, 90)], { iters: 120, lim: { hand: [-40, 40] } }); b.mirror('r', ['arm']); }
  const h = b.hand('r');
  log?.(`гиря у груди: рукоять ${top.toArray().map(cm).join(' ')}, промах ${(h.hold.distanceTo(p) * 1000).toFixed(2)} мм, ошибка ${r.error.toFixed(1)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, ${b.text()}`);
  return { track: carried(b, top, q), hold: carried(b, p, q), mass: carried(b, V(0, -BELL.drop, 0).applyQuaternion(q).add(top), q) };
}

/** Насколько точки P заходят в голову гантели (цилиндр радиуса r вокруг отрезка a–b), м: минус — внутри. */
export function intoHead(P, a, c, r) {
  const d = c.clone().sub(a), len = d.length(), v = V(0, 0, 0);
  d.normalize();
  let m = Infinity, where = null;
  for (let i = 0; i < P.length; i += 3) {
    v.set(P[i], P[i + 1], P[i + 2]).sub(a);
    const t = v.dot(d), side = Math.sqrt(Math.max(0, v.lengthSq() - t * t)) - r, end = Math.max(-t, t - len), g = Math.min(Math.max(side, end), 0) + Math.hypot(Math.max(side, 0), Math.max(end, 0));
    if (g < m) { m = g; where = V(P[i], P[i + 1], P[i + 2]); }
  }
  return { gap: m, where };
}

/**
 * Гантели на плечах: задняя голова лежит на передней дельте, рукоять смотрит вперёд, ладони — друг к другу, локти подняты вперёд.
 * x — рукоять от середины, fore — впереди плечевого сустава, rise — насколько передний конец выше, °. Высота находится сама: по касанию кожи.
 */
export function onShoulders(b, { x, fore, rise, head: [r, len], pole, sinks = 0.0025 }, log) {
  const S = b.joint('upper_arm_r').setX(0), dir = V(0, Math.sin(rad(rise)), Math.cos(rad(rise))), part = b.patch('rack', /^(spine|scapula|clavicle|neck|upper_arm)/, (p) => p[1] > 1.15);
  let p = V(-x, S.y + 0.13, S.z + fore), res, g;
  b.aimAt('r', p.clone().add(V(0, -0.08, -0.02)), pole, 0);
  for (let i = 0; i < 6; i++) { // дельта меняет форму вслед за рукой, поэтому в несколько проходов
    res = b.reach('r', (h) => [at(h.hold, p, 3000), along(h.dir, dir), elbowTo(h, pole, 90)], { iters: 100, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    const P = b.surface(part), near = (y) => (g = intoHead(P, V(p.x, y, p.z).addScaledVector(dir, -0.064 - len), V(p.x, y, p.z).addScaledVector(dir, -0.064), r)).gap;
    let lo = S.y - 0.02, hi = S.y + 0.24;
    for (let k = 0; k < 24; k++) { const y = (lo + hi) / 2; if (near(y) > -sinks) hi = y; else lo = y; }
    p = p.clone().setY(hi); near(hi);
  }
  res = b.reach('r', (h) => [at(h.hold, p, 3000), along(h.dir, dir), elbowTo(h, pole, 90)], { iters: 100, lim: { hand: [-40, 40] } });
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log?.(`гантель на плече: рукоять ${p.toArray().map(cm).join(' ')} (плечо ${S.toArray().map(cm).join(' ')}), касается у ${g.where.toArray().map(cm).join(' ')}, промах ${(h.hold.distanceTo(p) * 1000).toFixed(2)} мм, ошибка ${res.error.toFixed(1)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ${b.text()}`);
}

/**
 * Гантель висит под опущенными руками: ладони прижаты к бокам верхней головы, пальцы подхватывают её снизу. drop — сустав кисти выше нижнего ребра головы, м, ahead — впереди её оси, slope — насколько пальцы смотрят вперёд от отвеса, °.
 * place(c) → сустав правой кисти, q — её поворот, track(c) — гантель для приложения.
 */
export function hook(fig, { kg = 16, drop = 0.122, ahead = -0.028, slope = 18, start = [28, 72, 38], thumb = [10, 20, 0, 12, 14] } = {}, log) {
  const B = bowl(fig, { kg, turn: 90 }), H = openHand(fig, { spread: -4 }), fingers = structuredClone(H.fingers), R = { 16: 0.065, 20: 0.071 }[kg], id = fig.rig.index.get('hand_r'), O = V(0, 0, 0);
  const q = H.turn(V(-1, 0, 0), V(0, -Math.cos(rad(slope)), Math.sin(rad(slope)))), from = V(-R - H.lift, 0.064 + drop, ahead), v = V(0, 0, 0), parts = {};
  for (const f of [...FINGERS, 'thumb']) for (const k of [1, 2, 3]) parts[f + k] = fig.select(new RegExp(`^${f}_0${k}_r$`), undefined, 0.45);
  parts.palm = fig.select(/^hand_r$/, undefined, 0.5);
  /** Участок кисти: [мм до гантели, мм до середины — там другая кисть]. */
  const near = (names) => {
    const { world } = fig.pose(Object.fromEntries(Object.entries(fingers))), inv = world[id].clone().invert();
    return names.map((n) => { const { P } = fig.surface(world, parts[n]); let x = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(q).add(from); v.toArray(P, i); x = Math.min(x, -v.x); } return [B.gap(P, O, Y).gap * 1000, x * 1000]; });
  };
  for (let i = 0; i < 4; i++) from.x += (near(['palm'])[0][0] + 1.5) / 1000;
  let like = start;
  for (const f of ['middle', 'ring', 'index', 'little']) {
    const names = [1, 2, 3].map((k) => f + k), keys = [1, 2, 3].map((k) => `${f}_0${k}`), fan = fingers[keys[0]].spread ?? 0, x0 = f === 'middle' ? start : like;
    const set = (x) => keys.forEach((n, i) => { fingers[n] = { flexion: x[i], ...(i ? {} : { spread: fan }) }; });
    const s = minimize(x0, (x) => { set(x); return [...near(names).flatMap(([g, m], i) => [Math.min(0, g + 1) * 2.5, (g + 0.5) * [0.1, 0.25, 0.8][i], Math.min(0, m - 1)]), ...x.map((a, i) => (a - x0[i]) * 0.08)]; }, [[-10, 80], [5, 105], [3, 75]], { h: 0.2 });
    set(s.x);
    if (f === 'middle') like = s.x;
  }
  const set = (x) => { fingers.thumb_01 = { flexion: x[0], abduction: x[1], rotation: x[2] }; fingers.thumb_02 = { flexion: x[3] }; fingers.thumb_03 = { flexion: x[4] }; };
  const t = minimize(thumb, (x) => { set(x); return [...near(['thumb1', 'thumb2', 'thumb3']).flatMap(([g, m], i) => [Math.min(0, g + 1) * 2.5, (g + 0.5) * [0, 0.2, 0.6][i], Math.min(0, m - 3)]), ...x.map((a, i) => (a - thumb[i]) * 0.08)]; }, [[-20, 45], [-10, 60], [-25, 40], [-5, 60], [-5, 60]], { h: 0.2 });
  set(t.x);
  if (log) { const names = Object.keys(parts), g = near(names); log(`кисть на голове гантели, мм до железа / до середины: ${names.map((n, i) => `${n} ${g[i].map((a) => a.toFixed(1)).join('/')}`).join(', ')}`); log(`   пальцы: ${Object.entries(fingers).map(([k, a]) => `${k} ${Object.values(a).map((a) => a.toFixed(0)).join('/')}`).join(', ')}`); }
  return { fingers, q, place: (c) => c.clone().add(from), track: (c) => B.track(c, Y) };
}
