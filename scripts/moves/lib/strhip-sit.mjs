// «Лягушка» на прямых руках и «бабочка» с наклоном вбок.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, Y, Z, flip, flipQ } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { LONG, fingers, onTips, trunk } from './hamstretch.mjs';
import { openHand } from './hands.mjs';
import { onNape } from './hipmob-floor.mjs';
import { armsText } from './hipmob-seat.mjs';
import { F, SHIN, THIGH, armSpan, footTurn, palmDown, shape, touches } from './yoga-floor.mjs';
import { bisect, floors, inside, say, sitDown, table } from './yoga4.mjs';

/**
 * «Лягушка»: опора — ладони прямых рук и широко разведённые колени, стопы лежат внутренними краями носками наружу. Таз уходит назад, к стопам, и вперёд, спина прямая.
 * knee — колено от середины, foot — { out: на сколько стопа дальше колена, toe: насколько носок вперёд }, swing — наклон бёдер назад от отвеса [впереди, сзади], °; hand — { x, z, yaw } запястья.
 */
export function frogOnHands(fig, { knee, foot, swing, hand, arm = 4, spine, neck, girdle, range = [45, 104] }, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }), q = footTurn(fig, V(-1, 0, foot.toe), V(0, 0, 1)), palm = palmDown(H, hand), far = armSpan(fig, arm);
  for (const s of SIDES) b.fingers[s] = H.fingers;
  const inner = b.patch('foot in', /^(foot|toes)_r/), low = b.patch('knee in', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.3 && p[1] < 0.5), K = V(-knee, F + 0.05, 0), A = V(-knee - foot.out, F + 0.045, -Math.sqrt(SHIN ** 2 - foot.out ** 2));
  let l, r;
  const hips = (a) => { const w = b.world(), h = b.joint('thigh_r', w), dx = h.x - K.x, R = Math.sqrt(THIGH ** 2 - dx * dx); b.shift.add(V(0, K.y + R * Math.cos(rad(a)) - h.y, K.z - R * Math.sin(rad(a)) - h.z)); };
  const body = (u, air = 0) => {
    const a = lerp(swing[0], swing[1], u);
    shape(b, { spine: spine.map((v, i) => v + (i > 1 ? 0.35 * air : 0)), neck, ...girdle });
    bisect((p) => { b.pitch = p; hips(a); return b.joint('upper_arm_r').distanceTo(palm.p) - far; }, ...range, 22); // наклон корпуса такой, чтобы руки остались прямыми
    const h = b.joint('thigh_r');
    l = b.legTo('r', { p: A, q, pole: K.clone().sub(h.clone().add(A).multiplyScalar(0.5)) }); b.mirror('r', ['leg']);
    r = { s: 'r', ...armTo(b, 'r', { ...palm, pole: V(-0.6, 0, -0.8) }, { straight: 2 }) }; b.mirror('r', ['arm']);
  };
  b.pitch = 75; b.hipsAt(V(0, 0.3, 0));
  for (let i = 0; i < 8; i++) { body(0.5); const w = b.world(); A.y -= b.gap(inner, Y, F, w) + 0.003; K.y -= (b.gap(low, Y, F, w) + 0.006) * 0.8; }
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); log(`u ${u}: наклон ${b.pitch.toFixed(1)}°, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))} ${l.knee.toFixed(0)}° (не достаёт ${l.miss.toFixed(1)}), плечо ${say(b.joint('upper_arm_r'))}, голова ${say(b.joint('head'))}, тяжесть ${say(b.com())}; ${armsText(b, [r])}`); touches(b, log, '   '); log('   кожа: ' + inside(b, ['бедро r/голень r', 'бедро r/корпус', 'корпус/голень r', 'предплечье r/бедро r'])); } };
  return { b, body, show };
}

/** «Бабочка»: стопы стоят на наружных рёбрах подошва к подошве, z — голеностопы впереди таза, lift — насколько колени смотрят вверх. Возвращает legs(). */
export function soles(b, { z = 0.3, lift = 0.22, fore = 0.12 } = {}) {
  const { fig } = b, a0 = fig.joint(fig.pose({}).world, 'foot_r'), foot = b.patch('foot r', /^(foot|toes)_r$/), v = V(0, 0, 0), q = footTurn(fig, Z, V(-Math.cos(rad(5)), Math.sin(rad(5)), 0));
  let edge = Infinity, sole = -Infinity;
  for (const i of foot.ids) { v.fromArray(fig.rest.P, i * 3).sub(a0).applyQuaternion(q); edge = Math.min(edge, v.y); sole = Math.max(sole, v.x); }
  const p = V(-sole - 0.0005, F - 0.003 - edge, z), pole = V(-1, lift, fore);
  return () => ({ r: b.legTo('r', { p, q, pole }), l: b.legTo('l', { p: flip(p), q: flipQ(q), pole: flip(pole) }) });
}

/**
 * Сидя в «бабочке»: наклон влево. Правая кисть за головой, её локоть поднимается к потолку, левая рука опирается сбоку: сначала на кончики пальцев, внизу — на всю ладонь.
 * T — позы корпуса (см. trunk), nape — место кисти на голове (см. onNape), pole — куда смотрит правый локоть в осях грудной клетки [в начале, в наклоне];
 * tip — где кончики пальцев левой руки { x, z }, yaw — их поворот наружу, rise — подъём ладони в начале, °; prop — куда смотрит левый локоть.
 */
export function sideButterfly(fig, { T, z, nape, pole, tip, yaw = 80, rise = 60, prop = V(0.3, 0, -1) }, log) {
  const b = new Body(fig), legs = soles(b, { z }), H = openHand(fig, { spread: 4 }), low = b.patch('кисть l низ', /^(hand|index|middle|ring|little|thumb)\w*_l$/), S5 = b.id('spine_05'), rest = new THREE.Quaternion().setFromRotationMatrix(fig.pose({}).world[S5]).invert();
  trunk(b, T, 1);
  const seat = table(6, (u) => { trunk(b, T, u); return [sitDown(b, legs)]; });
  let l;
  const body = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(V(0, seat(u)[0], 0)); l = legs(); };
  body(0);
  const hold = onNape(b, nape, log), behind = structuredClone(b.fingers.r);
  const support = (u, d) => {
    const k = 1 - u, t = onTips(H, V(-tip.x, F, tip.z), yaw, rise * k);
    t.p.y -= d; b.fingers.l = fingers(H.fingers, LONG, k);
    return { s: 'l', ...armTo(b, 'l', { p: flip(t.p), q: flipQ(t.q), pole: prop }, { straight: 3 }) };
  };
  const arms = (u, d = drop(u)[0]) => {
    const q = new THREE.Quaternion().setFromRotationMatrix(b.world()[S5]).multiply(rest), was = { ...b.arm.l };
    const r = hold(pole[0].clone().lerp(pole[1], u).applyQuaternion(q));
    b.arm.l = was; b.fingers.r = behind;
    return [r, support(u, d)];
  };
  let drop = () => [0];
  { const t = table(8, (u) => { body(u); arms(u, 0); return [b.gap(low, Y, F) + 0.001]; }); drop = t; }
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const a = arms(u); log(`u ${u}: таз ${say(b.hips())}, колено ${l.r.knee.toFixed(0)}° ${say(b.joint('shin_r'))} (не достаёт ${l.r.miss.toFixed(1)}), плечи ${say(b.joint('upper_arm_r'))} | ${say(b.joint('upper_arm_l'))}, локти ${say(b.joint('forearm_r'))} | ${say(b.joint('forearm_l'))}, голова ${say(b.joint('head'))}; ${armsText(b, a)}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/голова', 'предплечье r/голова', 'плечо r/голова', 'предплечье l/бедро l', 'кисть l/бедро l', 'предплечье l/корпус'])); } };
  return { b, body, arms, show };
}
