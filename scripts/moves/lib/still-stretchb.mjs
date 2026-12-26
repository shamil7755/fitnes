// Неподвижные позы растяжки на полу: ноги и руки ложатся на коврик, тело — на ролик или мяч.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, spin, xyz } from './body.mjs';
import { openHand, dress } from './hands.mjs';
import { footTurn, legSpan } from './yoga-floor.mjs';
import { lowest } from './stretch-pose.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { drape, into, keep, legShell } from './stretch2-skin.mjs';
import { minimize, root } from './solve.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { palm as palmOn } from './still-bars.mjs';

export const F = 0.012, THIGH = 0.4223, SHIN = 0.3995, DOWN = V(0, -1, 0);
export const mat = (z = 0, length = 1.8, width = 0.7) => ({ kind: 'mat', width, length, thick: F, z: round(z, 1e3) });
/** Направление на полу: a — ° от «вперёд» к левой руке человека. */
export const way = (a, y = 0) => V(Math.sin(rad(a)), y, Math.cos(rad(a)));
export const side = (s, v) => (s === 'r' ? v : flip(v));
export const bisect = (f, a, c, n = 24) => { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + c) / 2, fm = f(m); if (fa * fm <= 0) c = m; else { a = m; fa = fm; } } return (a + c) / 2; };
/** Поворот стопы: toe — куда смотрит носок, up — от подошвы к голени. */
export const footQ = (fig, s, toe, up) => (s === 'r' ? footTurn(fig, toe, up) : flipQ(footTurn(fig, flip(toe), flip(up))));
/** Голеностоп над полом у стопы с поворотом q. */
export const ankleY = (fig, s, q, floor = F, sink = 0.003) => floor - sink - lowest(fig, s === 'r' ? q : flipQ(q));

/** Стопа на полу в месте x, z (голеностоп); колено — в сторону pole. */
export function foot(b, s, { x, z, toe = Z, up = Y, pole = V(0, 1, 0), floor = F, sink = 0.003 }) {
  const q = footQ(b.fig, s, toe, up);
  return b.legTo(s, { p: V(x, ankleY(b.fig, s, q, floor, sink), z), q, pole });
}
/** Прямая (или почти) нога вдоль dir от таза: пятка на полу на расстоянии ноги, носок toe. */
export function straight(b, s, { out = 6, bend = 4, point = 12, roll = 8, floor = F, sink = 0.003, z }) {
  const k = s === 'r' ? -1 : 1, d = way(k * out), h = b.joint('thigh_' + s), up = V(-k * -Math.sin(rad(roll)), Math.cos(rad(roll)), 0);
  const toe = up.clone().multiplyScalar(Math.cos(rad(point))).addScaledVector(d, Math.sin(rad(point))), u = d.clone().negate().multiplyScalar(Math.cos(rad(point))).addScaledVector(up, Math.sin(rad(point)));
  const q = footQ(b.fig, s, toe, u), y = ankleY(b.fig, s, q, floor, sink), L = Math.sqrt(legSpan(b.fig, bend) ** 2 - (h.y - y) ** 2), p = V(h.x, y, h.z).addScaledVector(d, z ?? L);
  return b.legTo(s, { p, q, pole: up });
}
const kneeOf = (b, s) => b.patch('колено ' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}$`), (p) => p[1] < 0.47 && p[1] > 0.32), footOf = (b, s) => b.patch('стопа ' + s, new RegExp(`^(foot|toes)_${s}$`));
/** Согнутая нога лежит на полу: бедро и голень — по направлениям thigh и shin (° на полу), toe — куда носок; high — [колено, стопа] на сколько приподняты, м. */
export function floorLeg(b, s, { thigh, shin, toe, high = [0, 0], times = 7, floor = F, sink = 0.004, point = 0 }) {
  let ky = 0.06, ay = 0.05, l;
  for (let i = 0; i < times; i++) {
    const H = b.joint('thigh_' + s), K = H.clone().setY(ky).addScaledVector(way(thigh), Math.sqrt(THIGH ** 2 - (H.y - ky) ** 2)), A = K.clone().setY(ay).addScaledVector(way(shin), Math.sqrt(SHIN ** 2 - (ay - ky) ** 2));
    const u = K.clone().sub(A).normalize(), t = way(toe), q = footQ(b.fig, s, t.clone().multiplyScalar(Math.cos(rad(point))).addScaledVector(u, -Math.sin(rad(point))), u.clone().multiplyScalar(Math.cos(rad(point))).addScaledVector(t, Math.sin(rad(point))));
    l = b.legTo(s, { p: A, q, pole: K.clone().sub(H.clone().add(A).multiplyScalar(0.5)) });
    if (i < times - 1) { const w = b.world(); ky -= b.gap(kneeOf(b, s), Y, floor, w) + sink - high[0]; ay -= b.gap(footOf(b, s), Y, floor, w) + sink - high[1]; }
  }
  return l;
}
/** Сесть на пол: таз опускается, пока ягодицы не лягут; ноги ставит legs(). */
export function seat(b, legs, { floor = F, sink = 0.008, times = 6 } = {}) {
  const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
  let l;
  for (let i = 0; i < times; i++) { l = legs(); b.shift.y -= b.gap(butt, Y, floor) + sink; }
  l = legs();
  return l;
}
/** Мягкая живая кисть. */
export const soft = (fig, curl = [11, 15, 11]) => openHand(fig, { spread: 1, curl });
/** Ладонь s на полу: x, z — сустав кисти, dir — куда пальцы. */
export function palm(b, s, { x, z, dir = Z, pole, y = F, wrist = -70, spread = 4, curl, lim, twists }, log) {
  const H = openHand(b.fig, { spread, curl: curl ?? [0, 0, 0] });
  dress(b, H, [s]);
  const q = s === 'r' ? H.turn(Y, dir) : flipQ(H.turn(Y, flip(dir)));
  return palmOn(b, s, { p: V(x, y + H.lift - 0.002, z), q, pole, wrist, lim: { elbow: [-6, 150], ...lim }, ...(twists ? { twists } : {}) }, log);
}
/** Кисть лежит на своём теле: как lay, и сразу точно на месте. */
export function onBody(b, s, o, log) {
  const h = lay(b, s, o, log), r = touch(b, s, h, { pole: o.pole, iters: 80, wrist: o.wrist ?? 0, lim: o.lim });
  log?.(`   кисть ${s}: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return h;
}
/** Обе руки держат бедро (bone 'thigh') или голень сзади; hands — [{ s, k, turn, tilt, pole }] от кожи наружу. */
export function clasp(b, leg, hands, log, bone = 'thigh') {
  const w = b.world(), [n0, n1] = bone === 'thigh' ? ['thigh', 'shin'] : ['shin', 'foot'], hip = b.joint(`${n0}_${leg}`, w), knee = b.joint(`${n1}_${leg}`, w), th = knee.clone().sub(hip), L = th.length();
  th.normalize();
  const m = w[b.id(`${n0}_${leg}`)], back = V(0, 0, -1).transformDirection(m), rear = back.addScaledVector(th, -back.dot(th)).normalize(), left = th.clone().cross(rear).normalize();
  if (left.x < 0) left.negate();
  let shell = legShell(b, leg, { bone, face: rear, world: w });
  for (const { s, k, turn, tilt, pole, ...more } of hands) {
    const sd = left.clone().multiplyScalar(s === 'l' ? 1 : -1), a = rad(turn), out = rear.clone().multiplyScalar(Math.cos(a)).addScaledVector(sd, Math.sin(a)), dir = rear.clone().multiplyScalar(Math.sin(a)).addScaledVector(sd, -Math.cos(a)).addScaledVector(th, tilt);
    const H = drape(b, s, shell, { at: { s: k * L, out }, dir, name: `кисть ${s}`, ...more }, log);
    b.fingers[s] = H.fingers;
    b.aimAt(s, H.p, pole, -20);
    const r = b.reach(s, (h) => [at(h.wrist, H.p), facing(h.m, H.q, 14), elbowTo(h, pole, 60)], { iters: 100, lim: { hand: [-60, 50] } }), txt = b.text(s);
    log?.(`   рука ${s}: мимо ${(b.joint('hand_' + s).distanceTo(H.p) * 1000).toFixed(1)} мм, ошибка ${r.error.toFixed(1)}, довёрнута на ${b.plant(s, H.q).toFixed(0)}°, ${txt}`);
    shell = shell.copy().add(b.fig, b.patch(`whole hand ${s}`, new RegExp(`^(hand|index|middle|ring|little|thumb)(_0\\d)?_${s}$`)), b.world()).done(0);
  }
}

const PART = {
  кисть: (s) => new RegExp(`^(hand|index|middle|ring|little|thumb)(_0\\d)?_${s}$`), предпл: (s) => new RegExp(`^(forearm|radius)(_ease\\d)?_${s}$`), плечо: (s) => new RegExp(`^upper_arm(_ease\\d)?_${s}$`),
  бедро: (s) => new RegExp(`^thigh(_ease\\d)?_${s}$`), голень: (s) => new RegExp(`^shin(_ease\\d)?_${s}$`), стопа: (s) => new RegExp(`^(foot|toes)_${s}$`), таз: () => /^(pelvis|spine_01)/, спина: () => /^(spine_0[2345]|scapula|clavicle)/, голова: () => /^(head|neck)/,
};
export const part = (b, name) => { const [n, s = ''] = name.split(' '); return b.patch('часть ' + name, PART[n](s)); };
const NAMES = ['таз', 'спина', 'голова', ...['бедро', 'голень', 'стопа', 'плечо', 'предпл', 'кисть'].flatMap((n) => [n + ' r', n + ' l'])];
/** Отчёт: что где относительно пола и не проходят ли части тела друг сквозь друга (pairs — «кисть r/бедро r»). */
export function report(b, log, pairs = [], floor = F) {
  const w = b.world(), c = b.com();
  log(`над полом, мм: ${NAMES.map((n) => `${n} ${(b.gap(part(b, n), Y, floor, w) * 1000).toFixed(0)}`).join(', ')}`);
  log(`таз ${xyz(b.hips(w))}, плечи ${xyz(b.joint('upper_arm_r', w))} | ${xyz(b.joint('upper_arm_l', w))}, колени ${xyz(b.joint('shin_r', w))} | ${xyz(b.joint('shin_l', w))}, стопы ${xyz(b.joint('foot_r', w))} | ${xyz(b.joint('foot_l', w))}, центр тяжести ${xyz(c)}`);
  const auto = ['бедро r/бедро l', 'голень r/голень l', 'голень r/бедро l', 'голень l/бедро r', 'стопа r/голень l', 'стопа l/голень r', 'стопа r/стопа l', 'предпл r/спина', 'предпл l/спина', 'предпл r/голова', 'предпл l/голова', 'плечо r/голова', 'плечо l/голова', ...pairs];
  const bad = auto.map((p) => { const [a, d] = p.split('/'), r = into(b, part(b, a), part(b, d), w); return [p, r]; }).filter(([, r]) => r.mm < -4 && r.count > 3);
  log(`друг в друге: ${bad.map(([p, r]) => `${p} ${r.mm.toFixed(0)} мм (${r.count}) у ${r.where.map((v) => v.toFixed(2)).join(' ')}`).join('; ') || 'нет'}`);
}
/** Готовая поза. */
export const done = (b, log, levels, gear, pairs, floor) => { report(b, log, pairs, floor); return cycle(b, log, { rhythm: ONE, warm: false, levels, pose: () => ({}), gear: () => gear }); };
/** Расстояние от участка до цилиндра (ось через c вдоль d, полудлина h) — минус радиус, м. */
export function toRoll(b, p, { c, d, r, h }, world) {
  const P = b.surface(p, world);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - c.x, y = P[i + 1] - c.y, z = P[i + 2] - c.z, t = x * d.x + y * d.y + z * d.z; if (Math.abs(t) < h) m = Math.min(m, Math.sqrt(Math.max(0, x * x + y * y + z * z - t * t))); }
  return m - r;
}
/** То же до шара. */
export function toBall(b, p, { c, r }, world) { const P = b.surface(p, world); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - r; }
export { Body, SIDES, THREE, V, X, Y, Z, at, cm, deg, dress, elbowTo, facing, flip, flipQ, legSpan, minimize, openHand, rad, root, round, spin, xyz };
