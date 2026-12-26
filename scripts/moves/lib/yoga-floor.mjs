// Позы на коврике: ладони, колени и голени стоят на месте, а корпус двигается между ними.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, Z, cm, flip, flipQ, spin } from './body.mjs';
import { kneeling } from './base.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { minimize, root } from './solve.mjs';

export const THIGH = 0.4223, SHIN = 0.3995;
/** Коврик для йоги. */
export const MAT = { width: 0.64, length: 1.73, thick: 0.01 };
/** Верх коврика. */
export const F = MAT.thick;
/** Углы цепочки суставов (spine — 5, neck — 3, снизу вверх) между двумя положениями. */
export const blend = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** Все числа и списки описания позы между двумя положениями. */
export const between = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? blend(a[n], b[n], k) : lerp(a[n], b[n], k)]));

/** Ритм неподвижной позы: удержание, выход, пауза, вход. */
export const HOLD = [{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }];
/** Один спокойный вдох и выдох за удержание: 0 в начале и в конце, 1 посередине. */
export const breath = (t, dur = HOLD[0].dur) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);

/** Расстояние от плеча до запястья, если локоть согнут на e °. В покое (0°) рука фигуры чуть согнута сама. */
export function armSpan(fig, e) {
  const J = (n) => fig.rig.joints[fig.rig.index.get(n)], f = J('forearm_r');
  return J('radius_r').offset.clone().add(J('hand_r').offset).applyAxisAngle(f.dof[0][1], rad(e)).add(f.offset).length();
}

/** То же для ноги: от тазобедренного сустава до голеностопа, если колено согнуто на e °. */
export function legSpan(fig, e) {
  const J = (n) => fig.rig.joints[fig.rig.index.get(n)], k = J('shin_r');
  return J('foot_r').offset.clone().applyAxisAngle(k.dof[0][1], rad(e)).add(k.offset).length();
}
/** Направление между a и b: доля k пути по дуге. */
export const arc = (a, b, k) => { const u = a.clone().normalize(), v = b.clone().normalize(), w = u.angleTo(v); return w < 1e-4 ? u : u.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(v, Math.sin(k * w)).normalize(); };

/** Спина, шея и лопатки. */
export function shape(b, { spine, neck, protraction = 0, elevation = 0 }) {
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction, elevation });
}

/**
 * Правая голень лежит на коврике, стопа — подъёмом вниз. x, z — колено, inward — на сколько голеностоп ближе к середине, чем колено.
 * Возвращает колено K, голеностоп A, повороты стопы и пальцев.
 */
export function shinDown(fig, { x, z, inward = 0, drop = 30, toes = 17, knee = 0.0425, ankle = 0.031 }) {
  const K = V(-x, F + knee, z), dy = ankle - knee, A = K.clone().add(V(inward, dy, -Math.sqrt(SHIN ** 2 - dy ** 2 - inward ** 2)));
  const yaw = spin(Y, -deg(Math.asin(inward / SHIN))); // стопа продолжает голень
  return { K, A, q: yaw.clone().multiply(kneeling(fig, drop)), toes: yaw.clone().multiply(kneeling(fig, toes)) };
}
/** Поставить ногу: колено и голеностоп — где задано. Возвращает, на сколько мм колено не попало. */
export function kneel(b, s, spot) {
  const on = s === 'r' ? spot : { K: flip(spot.K), A: flip(spot.A), q: flipQ(spot.q), toes: flipQ(spot.toes) }, H = b.joint('thigh_' + s);
  const r = b.legTo(s, { p: on.A, q: on.q, toes: on.toes, pole: on.K.clone().sub(H) });
  return { ...r, off: b.joint('shin_' + s).distanceTo(on.K) * 1000 };
}

/**
 * Прямая нога лежит на коврике коленом и подъёмом стопы, носок назад. x — голеностоп от середины, drop и toes — как в shinDown.
 * Сгиб колена и высота голеностопа подбираются по коже (last — с чего начать: прошлый кадр). Возвращает { knee, y } для следующего кадра.
 */
export function flatLeg(b, s, { x = 0.092, drop = 30, toes = 17, sink = 0.004, last = { knee: 3, y: F + 0.031 }, times = 5 } = {}) {
  const front = b.patch('колено спереди ' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}`), (p, n) => n[2] > 0.2 && p[1] < 0.45 && p[1] > 0.3), top = b.patch('подъём ' + s, new RegExp(`^(foot|toes)_${s}`));
  const h = b.joint('thigh_' + s), side = s === 'r' ? -1 : 1, [q, t] = [drop, toes].map((a) => (s === 'r' ? kneeling(b.fig, a) : flipQ(kneeling(b.fig, a))));
  let { knee, y } = last;
  for (let i = 0; i < times; i++) {
    const A = V(side * x, y, h.z - Math.sqrt(legSpan(b.fig, knee) ** 2 - (h.y - y) ** 2 - (h.x - side * x) ** 2));
    b.legTo(s, { p: A, q, toes: t, pole: V(0, -1, 0) });
    if (i === times - 1) break;
    const w = b.world();
    knee = Math.max(0.5, knee + (b.gap(front, Y, F, w) + sink) * 220); y -= b.gap(top, Y, F, w) + sink * 0.6;
  }
  return { knee, y };
}
/** Поворот правой стопы в мире: носок смотрит вдоль toe, а от подошвы к голени — вдоль up. */
export function footTurn(fig, toe, up) {
  const w = fig.pose({}).world, frame = (t, u) => { const z = t.clone().normalize(), y = u.clone().addScaledVector(z, -u.dot(z)).normalize(); return new THREE.Matrix4().makeBasis(z, y, z.clone().cross(y)); };
  return new THREE.Quaternion().setFromRotationMatrix(frame(toe, up).multiply(frame(fig.joint(w, 'toes_r').sub(fig.joint(w, 'foot_r')).setY(0), Y).invert()));
}
/** Сколько до касания ягодицы и пятки (минус — уже вдавлены), м: сравнивается высота обеих поверхностей над одним местом коврика. */
export function heelGap(b, cell = 0.012) {
  const seat = b.surface(b.patch('ягодица', /^(pelvis|thigh)(_ease\d)?(_r)?$/, (p, n) => p[1] > 0.6 && p[0] < 0 && n[2] < 0.3)), heel = b.surface(b.patch('пятка', /^foot_r/, (p) => p[2] < 0.13)), low = new Map(), key = (x, z) => `${Math.round(x / cell)},${Math.round(z / cell)}`;
  for (let i = 0; i < seat.length; i += 3) { const k = key(seat[i], seat[i + 2]); low.set(k, Math.min(low.get(k) ?? 9, seat[i + 1])); }
  let gap = Infinity;
  for (let i = 0; i < heel.length; i += 3) { const y = low.get(key(heel[i], heel[i + 2])); if (y !== undefined) gap = Math.min(gap, y - heel[i + 1]); }
  return gap;
}

/** Ладонь на коврике: x, z — сустав кисти, yaw — пальцы наружу. */
export function palmDown(hand, { x, z, yaw = 0 }) {
  return { p: V(-x, F + hand.lift, z), q: hand.turn(Y, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)))) };
}
/** Ладонь лежит на своём бедре: k — середина ладони от таза (0) до колена (1). Возвращает сустав кисти и её поворот. */
export function onLap(b, hand, k, { up = Y, out = 0.1, sink = 0.004 } = {}) {
  const a = b.joint('thigh_r'), d = b.joint('shin_r').sub(a), p = a.clone().addScaledVector(d, k);
  d.normalize();
  const n = up.clone().addScaledVector(d, -up.dot(d)).normalize(), side = d.clone().cross(n), P = b.surface(b.patch('бедро', /^(thigh|shin)(_ease\d)?_r/)), v = V(0, 0, 0);
  let r = 0;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(p); if (Math.abs(v.dot(d)) < 0.06 && Math.abs(v.dot(side)) < 0.03) r = Math.max(r, v.dot(n)); }
  const dir = d.clone().addScaledVector(X, -out).normalize();
  return { p: p.clone().addScaledVector(n, r - sink + hand.lift).addScaledVector(dir, -0.075), q: hand.turn(n, dir) };
}
/** Обе руки упёрлись ладонями; прямая рука может разогнуться полностью. */
export function props(b, palm, pole, { lim, iters, ...more } = {}) {
  const r = planted(b, 'r', { ...palm, pole, ...more, lim: { elbow: [-6, 150], ...lim } }, { iters });
  b.mirror('r', ['arm']);
  return r;
}
/**
 * Прямая рука может крутиться вокруг своей оси: локоть уже никуда не смотрит. note(k) запоминает её поворот в опорной позе k (0…1, по возрастанию),
 * keep(k) — ошибка для rest: держать поворот, плавно меняющийся между опорными.
 */
export function armTwist(b, force = 60) {
  const seen = [], side = (world) => X.clone().transformDirection(world[b.id('upper_arm_r')]);
  return {
    note: (k) => seen.push({ k, d: side(b.world()) }),
    keep: (k) => {
      const j = Math.max(1, seen.findIndex((e) => e.k >= k)), a = seen[j - 1], c = seen[j], d = a.d.clone().lerp(c.d, (k - a.k) / (c.k - a.k)).normalize();
      return (h) => side(h.world).sub(d).multiplyScalar(force).toArray();
    },
  };
}
/** Куда смотрит локоть у руки, которая стоит под углом arm ° к полу (90 — отвесно): к ногам, out — насколько он развёрнут наружу, °. */
export const elbowBack = (arm, out = 10) => V(-Math.sin(rad(out)), -Math.cos(rad(arm)) * Math.cos(rad(out)), -Math.sin(rad(arm)) * Math.cos(rad(out)));

/**
 * Упор на ладонях и коленях: наклон корпуса и его место подбираются так, чтобы локоть был согнут на bend, а бедро доставало до колена.
 * sway — на сколько таз и плечи вместе сдвинуты вперёд от «колени под тазом, ладони под плечами», м.
 */
export function allFours(b, { palm, spot, bend = 2, sway = 0, pole = elbowBack(90), times = 3, arm }) {
  const far = armSpan(b.fig, bend);
  let r;
  for (let i = 0; i < times; i++) {
    const s = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], ([p, y, z]) => {
      b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100;
      const w = b.world(), S = b.joint('upper_arm_r', w), H = b.joint('thigh_r', w);
      return [(S.distanceTo(palm.p) - far) * 1000, (H.distanceTo(spot.K) - THIGH) * 1000, (H.z - spot.K.z + S.z - palm.p.z - sway) * 1000];
    }, [], { iters: 25, h: 1e-3 });
    b.pitch = s.x[0]; b.shift.y = s.x[1] / 100; b.shift.z = s.x[2] / 100;
    r = props(b, palm, pole, arm);
  }
  const legs = kneel(b, 'r', spot);
  b.mirror('r', ['leg']);
  return { ...r, legs };
}

/** Насколько каждый участок тела выше коврика, мм (минус — вдавлен): для проверки касаний. */
const PARTS = {
  ладонь: [/^(hand|index|middle|ring|little|thumb)/], колено: [/^(shin|thigh)/, (p) => p[1] < 0.47 && p[1] > 0.3], голень: [/^shin/, (p) => p[1] < 0.3], стопа: [/^(foot|toes)/],
  таз: [/^(pelvis|thigh)/, (p) => p[1] > 0.62], грудь: [/^(spine|scapula|clavicle)/], голова: [/^(head|neck)/], локоть: [/^(forearm|upper_arm|radius)/],
};
export const gapOf = (b, name, w) => b.gap(b.patch('на полу ' + name, ...PARTS[name]), Y, F, w);
export function touches(b, log, what = '') {
  const w = b.world();
  log(`${what}: над ковриком, мм — ${Object.keys(PARTS).map((n) => `${n} ${(gapOf(b, n, w) * 1000).toFixed(0)}`).join(', ')}`);
}
export const spot3 = (v) => v.toArray().map(cm).join(' ');
export { SIDES, X, Y, Z, cm, dress, flip, flipQ, openHand, root, spin };
