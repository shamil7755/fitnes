// Подвижность таза на четвереньках: колени (или одно колено) и руки стоят на месте, а таз уходит назад к пяткам и возвращается; спина ровная.
// Мир: y вверх, пол y = 0, голова к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, Y, flip, flipQ } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { ankleOf } from './hipmob-lying.mjs';
import { openHand } from './hands.mjs';
import { armsText } from './hipmob-seat.mjs';
import { armSpan, footTurn, kneel, palmDown, shape, shinDown, touches } from './yoga-floor.mjs';
import { bisect, inside, lowOf, say } from './yoga4.mjs';

const F = 0.01, THIGH = 0.4223, SHIN = 0.3995;

/**
 * Рок-бэк: опора — ладони и левое колено, правая нога выпрямлена в сторону, вся стопа на полу, носок вперёд. swing — наклон левого бедра назад от отвеса [в начале, в конце], °;
 * out — где правый голеностоп (от середины, м), z — вперёд от левого колена, yaw — носок наружу, roll — на сколько ° приподнят наружный край стопы; x — на сколько таз уходит к опорной ноге.
 */
export function rockBack(fig, { swing, hand, half, base, foot, x, arm = 3, spine, neck, girdle }, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }), palm = palmDown(H, { x: hand, z: base, yaw: 4 }), knee = shinDown(fig, { x: half, z: 0, inward: 0.01 }), far = armSpan(fig, arm);
  for (const s of SIDES) b.fingers[s] = H.fingers;
  const c = rad(foot.yaw), toe = V(-Math.sin(c), 0, Math.cos(c)), up = Y.clone().multiplyScalar(Math.cos(rad(foot.roll))).addScaledVector(Y.clone().cross(toe), Math.sin(rad(foot.roll))), q = footTurn(fig, toe, up), A = V(-foot.x, -0.002 - lowOf(b, 'r', q), foot.z), K = flip(knee.K);
  let r, l, k;
  const body = (u, air = 0) => {
    const a = lerp(swing[0], swing[1], u), side = lerp(x[0], x[1], u);
    shape(b, { spine: spine.map((v, i) => v + (i > 1 ? 0.35 * air : 0)), neck, ...girdle }); b.roll = 0;
    // левый тазобедренный сустав — на дуге вокруг колена; наклон корпуса — такой, чтобы руки остались почти прямыми
    const place = (p) => { b.pitch = p; const w = b.world(), h = b.joint('thigh_l', w), dx = side + 0.0865 - K.x, R = Math.sqrt(THIGH ** 2 - dx * dx); b.shift.add(V(K.x + dx, K.y + R * Math.cos(rad(a)), K.z - R * Math.sin(rad(a))).sub(h)); };
    bisect((p) => { place(p); return b.joint('upper_arm_r').distanceTo(palm.p) - far; }, 62, 104, 22);
    k = kneel(b, 'l', knee);
    l = b.legTo('r', { p: A, q, pole: V(0, 0.25, 1) });
    r = SIDES.map((s) => ({ s, ...armTo(b, s, { p: s === 'r' ? palm.p : flip(palm.p), q: s === 'r' ? palm.q : flipQ(palm.q), pole: s === 'r' ? V(-0.35, 0, -1) : V(0.35, 0, -1) }, { straight: 2 }) }));
  };
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); log(`u ${u}: наклон ${b.pitch.toFixed(1)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, левое колено мимо ${k.off.toFixed(1)} мм, правое ${l.knee.toFixed(1)}° (не достаёт ${l.miss.toFixed(1)}), голеностоп ${say(A)} (${ankleOf(b, 'r', { toe, up }).map((v) => v.toFixed(0)).join('/')}°), центр тяжести ${say(b.com())}; ${armsText(b, r)}`); touches(b, log, '   '); log('   кожа: ' + inside(b, ['бедро l/голень l', 'бедро r/корпус', 'бедро l/корпус', 'корпус/голень l'])); } };
  return { b, body, show };
}

/**
 * «Лягушка»: колени широко разведены и лежат на коврике, стопы — внутренними краями, предплечья на коврике; таз раскачивается от них к стопам и обратно.
 * knee — колено от середины, foot — на сколько стопа дальше колена, swing — наклон бёдер назад от отвеса [впереди, сзади], °; elbow — локоть { x, z }: z — впереди коленей.
 */
export function frogRock(fig, { knee, foot, swing, elbow, wrist, spine, neck, girdle, curl }, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 3, curl }), q = footTurn(fig, V(-1, 0, foot.toe), V(0, 0, 1));
  for (const s of SIDES) b.fingers[s] = H.fingers;
  const inner = b.patch('foot in', /^(foot|toes)_r/), low = b.patch('knee in', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.3 && p[1] < 0.5), fore = b.patch('fore low', /^(forearm|radius)(_ease\d)?_r/), K = V(-knee, F + 0.05, 0), A = V(-knee - foot.out, F + 0.045, -Math.sqrt(SHIN ** 2 - foot.out ** 2)), E = V(-elbow.x, F + 0.043, elbow.z), W = V(0, 0, 0);
  let l, r;
  const hips = (a) => { const w = b.world(), h = b.joint('thigh_r', w), dx = h.x - K.x, R = Math.sqrt(THIGH ** 2 - dx * dx); b.shift.add(V(0, K.y + R * Math.cos(rad(a)) - h.y, K.z - R * Math.sin(rad(a)) - h.z)); };
  const legs = () => { const h = b.joint('thigh_r'); l = b.legTo('r', { p: A, q, pole: K.clone().sub(h.clone().add(A).multiplyScalar(0.5)) }); b.mirror('r', ['leg']); };
  const palm = () => { const f = V(wrist.in, 0, 1).normalize(); W.copy(E).add(V(0, wrist.drop, 0)).addScaledVector(f, Math.sqrt(0.2476 ** 2 - wrist.drop ** 2)); return { p: W, q: H.turn(Y, V(wrist.in * wrist.turn, 0, 1)) }; };
  const body = (u, air = 0) => {
    const a = lerp(swing[0], swing[1], u);
    shape(b, { spine: spine.map((v, i) => v + (i > 1 ? 0.35 * air : 0)), neck, ...girdle });
    const S = () => b.joint('upper_arm_r');
    bisect((p) => { b.pitch = p; hips(a); return S().distanceTo(E) - 0.2708; }, 70, 112, 22);
    legs();
    r = { s: 'r', ...armTo(b, 'r', { ...palm(), pole: E.clone().sub(S().clone().add(W).multiplyScalar(0.5)) }) };
    b.mirror('r', ['arm']);
  };
  b.pitch = 88; b.hipsAt(V(0, 0.3, 0));
  for (let i = 0; i < 8; i++) { body(0.5); const w = b.world(); A.y -= b.gap(inner, Y, F, w) + 0.003; K.y -= (b.gap(low, Y, F, w) + 0.006) * 0.8; E.y -= (b.gap(fore, Y, F, w) + 0.004) * 0.7; }
  { const hand = b.patch('hand low', /^(hand|index|middle|ring|little|thumb)/); for (let i = 0; i < 6; i++) { body(0.5); wrist.drop -= (b.gap(hand, Y, F) + 0.002) * 0.8; } }
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); log(`u ${u}: наклон ${b.pitch.toFixed(1)}°, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))} ${l.knee.toFixed(0)}° (не достаёт ${l.miss.toFixed(1)}), плечо ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}, голова ${say(b.joint('head'))}; ${armsText(b, [r])}`); touches(b, log, '   '); log('   кожа: ' + inside(b, ['бедро r/голень r', 'бедро r/корпус', 'корпус/голень r', 'кисть r/кисть l', 'голова/предплечье r', 'голова/кисть r'])); } };
  return { b, body, show, K, A, E };
}
