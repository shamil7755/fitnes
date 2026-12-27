// Пакет hips2, четвереньки и живот: прямая нога назад по очереди, удержание руки и ноги, круги поднятым коленом, подъёмы прямых ног лёжа.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, cm, flip, flipQ, other } from './body.mjs';
import { cycle } from './cycle.mjs';
import { armMix, aside, twoHands } from './deadbug-prone.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { FLAT, F, above, balance, elbowBack, mixLeg, onFours, thigh } from './quadruped.mjs';
import { minimize } from './solve.mjs';

const say = (p) => p.toArray().map(cm).join(' ');

/**
 * Свободная нога ходит между коленом на коврике и положением end; x — на сколько таз уходит к опорной ноге, м; mid — добавки на полпути.
 * Возвращает { b, place(u, сторона) }.
 */
export function lifting(fig, log, { end, x = 0.014, roll = 0, mid = {}, fours }) {
  const Q = onFours(fig, log, fours), { b } = Q;
  const place = (u, s = 'r', iters = 30) => {
    const k = s === 'r' ? 1 : -1, stood = Q.stand({ x: x * u * k, roll: roll * u * k, knees: [other(s)], iters }), p = mixLeg(Q.rest(s), end, u);
    for (const [n, v] of Object.entries(mid)) p[n] += v * 4 * u * (1 - u);
    return { ...stood, ...Q.leg(s, p) };
  };
  for (const u of [0, 0.15, 0.3, 0.5, 0.75, 1]) { const r = place(u); log(`u ${u}: колено ${r.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка руки ${r.error.toFixed(1)}, опорное колено мимо ${r.off.toFixed(1)} мм, центр тяжести внутри опоры на ${balance(b, Q, ['l']).toFixed(1)} см`); }
  return { ...Q, place };
}

/**
 * Правая нога и левая рука вытянуты, опора — правая ладонь и левое колено. arm и leg — конечные положения: arm — как free в armMix (для правой руки), leg — { turn, knee, ankle }.
 * part — какая доля нужного сдвига таза к опоре берётся. Возвращает { b, pose(u, вдох) }.
 */
export function reaching(fig, log, { arm, leg, roll = 0, part = 0.8, spine = [0, 0, 0, 0, 0] }) {
  const Q = onFours(fig, log, { base: 0.485, hand: 0.165, half: 0.095, bend: 3 }), { b } = Q, hands = twoHands(fig, log), pole = elbowBack(90, 12);
  let x = 0;
  const pose = (u, air = 0) => {
    const form = { ...FLAT, spine: spine.map((v, i) => v * u - [0, 0, 0.3, 0.8, 0.8][i] * air), neck: FLAT.neck.map((v) => v + 0.5 * air) };
    const s = Q.stand({ x: x * u, roll: roll * u, arms: ['r'], knees: ['l'], form, iters: 30 }), a = armMix(b, 'l', hands, Q.palm, pole, arm, u), l = Q.leg('r', mixLeg(Q.rest('r'), leg, u));
    return { ...s, a, l };
  };
  // таз и плечи уходят к опоре, пока центр тяжести не встанет почти над линией «ладонь — колено»
  const off = (v) => { x = v; pose(1); pose(1); return aside(b, Q.palms.r.p.clone().add(V(0, 0, 0.06)), flip(Q.spot.K).add(V(0, 0, -0.12))); }, a0 = off(0), a1 = off(0.01), full = (0.01 * a0) / (a0 - a1);
  x = Math.max(-0.05, Math.min(0.05, full * part));
  log(`центр тяжести без сдвига в стороне на ${cm(a0)} см, сдвиг ${cm(x)} см, осталось ${cm(off(x))}`);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = pose(u); log(`${u}: корпус ${b.pitch.toFixed(1)}°, плечи ${say(b.joint('upper_arm_r'))} | ${say(b.joint('upper_arm_l'))}, таз ${say(b.hips())}, рука ${r.a.bend.toFixed(0)}° (не достаёт ${r.a.miss.toFixed(1)}) ${say(b.joint('hand_l'))}, нога ${r.l.knee.toFixed(0)}° ${say(b.joint('foot_r'))} над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка ${r.error.toFixed(1)}, опорное колено мимо ${r.off.toFixed(1)}`); }
  return { b, pose };
}

/**
 * Круги поднятым в сторону коленом: бедро ходит по конусу с осью side ° от отвеса и раствором cone °, голень всё время смотрит назад. pose(f): f — угол на круге, °: 0 — колено впереди, 90 — выше всего.
 */
export function circling(fig, log, { side, cone, knee = 90, ankle = 62, x = 0.022, roll = 2 }) {
  const Q = onFours(fig, log), { b } = Q, base = thigh({ side }), c = Y.clone().negate().applyQuaternion(base), ahead = V(0, 0, 1), up = V(-Math.cos(rad(side)), Math.sin(rad(side)), 0);
  const pose = (f) => {
    const d = c.clone().multiplyScalar(Math.cos(rad(cone))).addScaledVector(ahead, Math.sin(rad(cone)) * Math.cos(rad(f))).addScaledVector(up, Math.sin(rad(cone)) * Math.sin(rad(f)));
    const s = Q.stand({ x, roll, knees: ['l'], iters: 30 });
    return { ...s, ...Q.leg('r', { turn: new THREE.Quaternion().setFromUnitVectors(c, d).multiply(base), knee, ankle }) };
  };
  const at = [];
  for (let i = 0; i < 8; i++) { const r = pose(i * 45), k = b.joint('shin_r'); at.push(k); log(`${i * 45}°: колено ${r.knee.toFixed(0)}° ${say(k)}, голеностоп ${say(b.joint('foot_r'))}, над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка руки ${r.error.toFixed(1)}, центр тяжести внутри опоры на ${balance(b, Q, ['l']).toFixed(1)} см`); }
  log(`круг колена: поперёк ${cm(at[0].distanceTo(at[4]))} и ${cm(at[2].distanceTo(at[6]))} см`);
  return { ...Q, pose };
}

/** Расстояние от точки до подушки скамьи со скруглёнными рёбрами, м (минус — внутри). */
const toPad = ({ top, width, thick, length }, r = 0.024) => (x, y, z) => {
  const q = [Math.abs(x) - width / 2 + r, Math.abs(y - top + thick / 2) - thick / 2 + r, Math.abs(z - length / 2) - length / 2 + r];
  return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r;
};
/**
 * Обхватить край опоры: пальцы правой кисти сгибаются по очереди от основания к кончику, пока дальняя половина каждой фаланги не ляжет на опору.
 * dist(x, y, z) — расстояние до опоры, sink — насколько подушечки вдавлены, м. Возвращает углы пальцев для b.fingers.
 */
export function wrapOn(b, fingers, dist, { sink = 0.001, max = [74, 75, 45] } = {}, log) {
  const { fig } = b, F4 = ['index', 'middle', 'ring', 'little'], rest = fig.pose({}).world, own = structuredClone(fingers), J = (n) => fig.joint(rest, n), out = [];
  b.fingers.r = own;
  for (const f of F4) for (let i = 1; i <= 3; i++) {
    const a = J(`${f}_0${i}_r`), d = i < 3 ? J(`${f}_0${i + 1}_r`).sub(a) : a.clone().sub(J(`${f}_02_r`)), L = i < 3 ? d.length() : 0.02;
    d.normalize();
    // у средних фаланг мало своих точек: вес кожи поделён с соседями
    const part = b.patch(`${f}${i}half`, new RegExp(`^${f}_0${i}_r`), (p) => V(...p).sub(a).dot(d) > 0.45 * L, i === 2 ? 0.25 : 0.5);
    const gap = (v) => { own[`${f}_0${i}`] = { ...own[`${f}_0${i}`], flexion: v }; const P = b.surface(part); let m = Infinity; for (let k = 0; k < P.length; k += 3) m = Math.min(m, dist(P[k], P[k + 1], P[k + 2])); return m + sink; };
    let lo = 0, hi = max[i - 1];
    if (gap(hi) > 0) { out.push(`${f}${i} ${hi}° (до опоры ${(gap(hi) * 1000).toFixed(0)} мм)`); continue; }
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
    gap((lo + hi) / 2); out.push(`${f}${i} ${((lo + hi) / 2).toFixed(0)}°`);
  }
  log?.(`пальцы на крае: ${out.join(', ')}`);
  return own;
}
/**
 * Лечь на живот на скамью: край подушки — у сгиба бёдер (z = 0), голова — к +z, лоб лежит, прямые руки держат передний край.
 * pad — { top, width, thick, length }, over — на сколько тазобедренные суставы впереди заднего края, м; hands — { x, curl, back, bend }: место кистей от середины, сгибы пальцев через край, на сколько запястье позади переднего края.
 * Возвращает { from, front, lap } — концы подушки. Ноги ставит тот, кто вызывает.
 */
export function onBench(b, log, { pad, over = 0.03, spine = [-2, -2, -1, 0, 1], hands: { x, curl, back, wrist = 0, sink = 0.002 } }) {
  const { fig } = b, front = (a, c) => (p, n) => n[2] > 0.3 && p[1] > a && p[1] < c && Math.abs(p[0]) < pad.width / 2 - 0.01, half = (f, lo, hi) => { for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  const chest = b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.34)), lap = b.patch('lap', /^(pelvis|spine_0[12]|thigh)/, front(0.86, 1.02)), brow = b.patch('brow', /^head/, (p, n) => n[2] > 0.3 && p[1] > 1.6), T = pad.top;
  b.spine = { flexion: spine };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 13 });
  b.setArms({ flexion: 168, abduction: 8, elbow: 12, protraction: 4, elevation: 13 });
  b.pitch = half((p) => { b.pitch = p; b.shift.set(0, 0, 0); return b.gap(lap, Y, 0) - b.gap(chest, Y, 0); }, 75, 115);
  b.shift.y -= b.gap(lap, Y, T) + 0.014;
  b.shift.z += over - b.hips().z;
  half((k) => { b.neck.flexion = k; return -(b.gap(brow, Y, T) + 0.004); }, -14, 24);
  const H = openHand(fig, { spread: 0, curl, thumb: { thumb_01: { flexion: 0, abduction: 6, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } }), end = pad.length, p = V(-x, T + H.lift - sink, end - back), q = H.turn(Y, V(0.02, 0, 1)), pole = V(-1, 0.35, -0.2);
  dress(b, H);
  b.aimAt('r', p, pole, -80);
  let r; for (let i = 0; i < 3; i++) r = planted(b, 'r', { p, q, pole, wrist }, { iters: 150 });
  const held = wrapOn(b, H.fingers, toPad(pad), {}, log);
  b.fingers.l = held;
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log(`на скамье: наклон ${b.pitch.toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}° на сустав, таз ${say(b.hips())}, плечо ${say(h.shoulder)}, локоть ${say(h.elbow)} (${b.arm.r.elbow.toFixed(0)}°), запястье ${say(h.wrist)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, лоб у z ${cm(b.joint('head').z)}`);
  return { front: end, H };
}
export { F, FLAT, SIDES, THREE, X, Y, cycle, flip, flipQ, lerp, minimize, thigh };
