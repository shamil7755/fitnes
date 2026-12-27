// Поперечный шпагат и шаги к нему: широкая стойка, ноги врозь сидя, ноги вдоль стены.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах. Обе стороны одинаковы: считается правая, левая отражается.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, Y, flip, flipQ } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { LONG, fingers, onTips, trunk } from './hamstretch.mjs';
import { openHand } from './hands.mjs';
import { ankles, hipHeight } from './stretch-pose.mjs';
import { footQ } from './still-stretchb.mjs';
import { palm as palmTo } from './still-bars.mjs';
import { lieDown } from './supine.mjs';
import { F, legSpan } from './yoga-floor.mjs';
import { longLeg, seatPart, sitDown, table } from './yoga4.mjs';

/** Широкая стойка: стопы целиком на полу, x — голеностоп от середины, колени согнуты на bend °, таз на z позади голеностопов. Возвращает обе ноги. */
export function wideStand(b, { x, z, bend = 4, yaw = 0, y = F }) {
  const f = { x, z: 0, y, yaw }, A = ankles(b, { r: f });
  b.hipsAt(V(0, Math.max(0.5, b.hips().y), z));
  hipHeight(b, 'r', A.r, bend);
  return b.steps(f);
}

/** Обе ладони лежат на полу или на опоре высотой top и не сходят с места: x, z — запястья, yaw — пальцы наружу от «вперёд», °. Возвращает arms() — поставить руки. */
export function palmsOn(b, { x, z, top = F, yaw = 6, pole = V(-0.8, 0, -0.6), spread = 3, curl }) {
  const H = openHand(b.fig, { spread, ...(curl ? { curl } : {}) }), to = { p: V(-x, top + H.lift - 0.002, z), q: H.turn(Y, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)))) };
  return () => { b.fingers.r = b.fingers.l = H.fingers; const r = armTo(b, 'r', { ...to, pole }, { straight: 3 }); b.mirror('r', ['arm']); return r; };
}

/**
 * Правая кисть стоит кончиками пальцев на опоре top, ладонь поднята на a ° (0 — лежит целиком); at — где кончики пальцев, yaw — пальцы наружу, °.
 * Высота запястья всегда такая, что самая низкая точка кисти касается опоры: кончики пальцев вдавлены на миллиметр, мягкая ладонь — на семь. Возвращает armTo.
 */
export function tipArm(b, H, { at, yaw = 6, a, top = F, pole = V(-0.6, 0, -0.8), straight = 3 }) {
  const low = b.patch('кисть r низ', /^(hand|index|middle|ring|little|thumb)\w*_r$/), t = onTips(H, at, yaw, a), go = () => armTo(b, 'r', { ...t, pole }, { straight });
  b.fingers.r = fingers(H.fingers, LONG, Math.min(1, a / 50)); go();
  t.p.y = top - 0.001 - 0.006 * Math.max(0, 1 - a / 25) ** 2 - (b.gap(low, Y, 0) - b.joint('hand_r').y); // от того, достаёт ли рука, это не зависит
  return go();
}

/** Обе кисти на кончиках пальцев: rise(u) — на сколько ° подняты ладони, tip — { x, z } кончиков пальцев правой руки, остальное — см. tipArm. Возвращает arms(u). */
export function onFingertips(b, { tip, rise, top = F, ...how }) {
  const H = openHand(b.fig, { spread: 4 }), at = V(-tip.x, top, tip.z);
  return (u) => { const r = tipArm(b, H, { at, a: rise(u), top, ...how }); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']); return r; };
}

/**
 * Сидя, прямые ноги врозь скользят пятками по коврику: open(u) — угол каждой от «вперёд», °; toe(u) — носок от отвеса вперёд. T — позы корпуса (см. trunk).
 * Возвращает body(u, air, more) — поставить всё, кроме рук; more — добавка к наклону носка.
 */
export function straddle(b, { T, open, toe = 5, roll = 0 }, log) {
  const legs = (u, more = 0) => { const l = longLeg(b, 'r', { open: open(u), toe: toe + more, roll }).put(); b.mirror('r', ['leg']); return l; };
  trunk(b, T, 1); sitDown(b, () => legs(1));
  const seat = table(6, (u) => { trunk(b, T, u); return [sitDown(b, () => legs(u))]; });
  log?.(`высота таза ${[0, 0.5, 1].map((u) => (seat(u)[0] * 100).toFixed(1)).join(' → ')} см`);
  return (u, air = 0, more = 0) => { trunk(b, T, u, air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(u, more); };
}

/**
 * Лёжа на спине, ягодицы у стены, прямые ноги лежат пятками на ней и раскрываются: out(u) — угол каждой от отвеса, °. Корпус лежит неподвижно.
 * Возвращает { legs(u), wall } — wall: где стена (z).
 */
export function upTheWall(b, { out, bend = 5, toe = V(0.35, 0.12, -1) }, log) {
  let wall = 0.13, lift = 0.05, l;
  const legs = (u) => {
    const a = rad(out(u)), H = b.joint('thigh_r'), d = V(-Math.sin(a), Math.cos(a), 0), z = wall - lift, L = Math.sqrt(legSpan(b.fig, bend) ** 2 - (z - H.z) ** 2);
    l = b.legTo('r', { p: H.clone().setZ(z).addScaledVector(d, L), q: footQ(b.fig, 'r', V(-toe.x * Math.sin(a), toe.y, toe.z).normalize(), d.clone().negate()), pole: V(-0.35 * Math.sin(a), 0, -1) });
    b.mirror('r', ['leg']);
    return l;
  };
  b.pitch = -98; b.hipsAt(V(0, 0.12, 0)); legs(1);
  lieDown(b, F, () => legs(1), {}, log);
  const butt = seatPart(b), heel = b.patch('пятка r', /^(foot|shin)(_ease\d)?_r$/);
  for (let i = 0; i < 5; i++) { wall = -b.gap(butt, V(0, 0, -1), 0) + 0.004; legs(1); lift += -b.gap(heel, V(0, 0, -1), 0) - wall + 0.002; legs(1); }
  // пятка касается стены при любом раскрытии
  const off = table(6, (u) => { lift = 0.05; for (let i = 0; i < 4; i++) { legs(u); lift += -b.gap(heel, V(0, 0, -1), 0) - wall + 0.002; } return [lift]; });
  return { wall, legs: (u) => { lift = off(u)[0]; return legs(u); } };
}

/** Лёжа на спине: прямые руки лежат в стороны ладонями вверх, кисти уже за краем коврика; angle — на сколько ° кисти ниже плеч. Ставится один раз: корпус не двигается. */
export function armsOut(b, angle, log, drop = 21) {
  const H = openHand(b.fig, { spread: 2, curl: [14, 18, 12] });
  for (const s of SIDES) {
    b.fingers[s] = H.fingers;
    const S = b.joint('upper_arm_' + s), a = rad(angle), y = 0.03, L = Math.sqrt(0.516 ** 2 - (S.y - y) ** 2), d = V(-Math.cos(a), 0, Math.sin(a)), D = s === 'r' ? d : flip(d);
    const e = rad(drop), q = H.turn(V(0, -Math.cos(e), 0).addScaledVector(d, -Math.sin(e)), d.clone().multiplyScalar(Math.cos(e)).addScaledVector(Y, -Math.sin(e))); // кисть расслаблена: пальцы лежат тыльной стороной на полу
    palmTo(b, s, { p: V(S.x, y, S.z).addScaledVector(D, L), q: s === 'r' ? q : flipQ(q), pole: V(0, -1, 0.2), wrist: 0, twists: [0, 40, 80], lim: { elbow: [-6, 60], supination: [-120, 60] } }, log);
  }
}
export { SIDES, flip, lerp };
