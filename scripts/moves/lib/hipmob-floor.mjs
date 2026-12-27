// Подвижность таза сидя на коврике: наклон с широко разведёнными прямыми ногами («блинчик») и шинбокс 90/90 с наклоном к передней голени. Ноги с места не сходят, двигаются таз и корпус.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, Y, Z, X, flip, flipQ } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { LONG, fingers, onTips, trunk } from './hamstretch.mjs';
import { openHand } from './hands.mjs';
import { armsText } from './hipmob-seat.mjs';
import { footOnShin } from './quadruped.mjs';
import { Shell, drape, keep } from './stretch2-skin.mjs';
import { TOP, bisect, floors, inside, longLeg, say, sitDown, table } from './yoga4.mjs';

/**
 * Ладони на задней стороне шеи, пальцы встречаются посередине; кисти ходят вместе с головой. s — место над суставом головы, м, side — середина ладони от середины шеи сзади, °, tilt — пальцы вверх, °.
 * Возвращает arms(pole): pole — куда смотрит правый локоть.
 */
export function onNape(b, { s, side, tilt = 0, ...more }, log) {
  const w = b.world(), m = w[b.id('head')], up = Y.clone().transformDirection(m), rear = Z.clone().negate().transformDirection(m), a = rad(side), right = X.clone().negate().transformDirection(m);
  const shell = new Shell({ a: b.joint('head', w), d: up, e: rear, from: -0.12, to: 0.24 }).add(b.fig, b.patch('голова и шея', /^(head|neck_0\d)$/), w).done();
  const out = rear.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a)), along = rear.clone().multiplyScalar(Math.sin(a)).addScaledVector(right, -Math.cos(a));
  const H = drape(b, 'r', shell, { at: { s, out }, dir: along.multiplyScalar(Math.cos(rad(tilt))).addScaledVector(up, Math.sin(rad(tilt))), name: 'кисть на шее', ...more }, log), grab = keep(b, 'head', H, w);
  b.fingers.r = b.fingers.l = H.fingers;
  return (pole) => { const r = armTo(b, 'r', { ...grab(), pole }, { straight: 4 }); b.mirror('r', ['arm']); return { s: 'r', ...r }; };
}

/** «Блинчик»: прямые ноги разведены на open ° каждая, ладони на задней стороне шеи; корпус складывается от таза. T — позы корпуса (см. trunk), pole — куда смотрят локти в осях грудной клетки [начало, конец]. */
export function pancake(fig, { T, open, toe, nape, pole }, log) {
  const b = new Body(fig);
  let leg = null;
  const legs = () => { const l = leg ? leg.put() : longLeg(b, 'r', { open, toe, roll: 0 }); b.mirror('r', ['leg']); return l; };
  trunk(b, T, 1); sitDown(b, legs); leg = longLeg(b, 'r', { open, toe, roll: 0 }, log); legs();
  const seat = table(6, (u) => { trunk(b, T, u); return [sitDown(b, legs)]; });
  const body = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(); };
  body(0);
  const hold = onNape(b, nape, log);
  const arms = (u) => { const q = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('spine_05')]).multiply(new THREE.Quaternion().setFromRotationMatrix(b.fig.pose({}).world[b.id('spine_05')]).invert()); return hold(pole[0].clone().lerp(pole[1], u).applyQuaternion(q)); };
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), r = arms(u); log(`u ${u}: колено ${l.knee.toFixed(1)}, таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, голова ${say(b.joint('head'))}, локоть ${say(b.joint('forearm_r'))}; ${armsText(b, [r])}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/кисть l', 'кисть r/корпус', 'кисть r/голова', 'предплечье r/голова', 'предплечье r/плечо r', 'предплечье r/корпус', 'предплечье r/бедро r', 'корпус/бедро r', 'бедро r/бедро l'])); } };
  return { b, body, arms, show };
}

/**
 * Шинбокс: правая нога впереди (бедро вперёд, голень поперёк), левая сбоку (бедро влево, голень назад); колени и голени лежат на коврике.
 * front, back — { thigh, knee, turn, ankle, sink }: куда смотрит бедро от направления «вперёд» в свою сторону, °, сгиб колена, куда уходит голень (−1 — внутрь, 1 — назад), сгиб голеностопа, насколько колено вдавлено в коврик;
 * T — позы корпуса; tips — где кончики пальцев рук { r, l }: [в начале, в наклоне], каждое — [x, z, yaw]; bend — сгиб локтей [в начале, в наклоне], °; rise — подъём кисти, когда она стоит на кончиках пальцев.
 * Ладони скользят по коврику вперёд вместе с наклоном: сначала опора на кончики пальцев, внизу — на всю ладонь; запястье опускается ровно так, чтобы локти сгибались плавно.
 */
export function shinBox(fig, { T, front, back, tips, rise, bend, poles, sink = 0.018 }, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }), F = TOP, THIGH = 0.4223, SHIN = 0.3995, set = { r: front, l: back };
  const sides = (name, re, ...how) => Object.fromEntries(SIDES.map((s) => [s, b.patch(`${name} ${s}`, new RegExp(re.replace('S', s)), ...how)]));
  const knees = sides('колено', '^(shin|thigh)(_ease\\d)?_S$', (p) => p[1] < 0.5), feet = sides('стопа', '^(foot|toes)_S$'), under = sides('кисть низ', '^(hand|index|middle|ring|little|thumb)\\w*_S$');
  const y = { r: { k: 0.06, a: 0.05 }, l: { k: 0.06, a: 0.05 } }, spot = {}, own = (s) => (s === 'r' ? { v: (p) => p, q: (q) => q } : { v: flip, q: flipQ });
  /** Место колена и голеностопа по направлению бедра и сгибу колена; для левой ноги всё отражено. */
  const plan = (s) => {
    const { thigh, knee, turn } = set[s], h = own(s).v(b.joint('thigh_' + s)), ray = (a) => V(-Math.sin(a), 0, Math.cos(a)), a = rad(thigh);
    const K = h.clone().addScaledVector(ray(a), Math.sqrt(THIGH ** 2 - (h.y - y[s].k) ** 2)).setY(y[s].k);
    spot[s] = { K, A: K.clone().addScaledVector(ray(a + rad(turn * knee)), Math.sqrt(SHIN ** 2 - (y[s].k - y[s].a) ** 2)).setY(y[s].a) };
  };
  const legs = () => SIDES.map((s) => {
    const { K, A } = spot[s], f = own(s), h = f.v(b.joint('thigh_' + s)), q = footOnShin(fig, h, K, A, set[s].ankle);
    return b.legTo(s, { p: f.v(A.clone()), q: f.q(q), pole: f.v(K.clone().sub(h.clone().add(A).multiplyScalar(0.5))) });
  });
  const settle = () => { // колени, голени и стопы ложатся на коврик
    for (let i = 0; i < 6; i++) { SIDES.forEach(plan); legs(); for (const s of SIDES) { y[s].k -= b.gap(knees[s], Y, F) + set[s].sink; y[s].a -= b.gap(feet[s], Y, F) + 0.003; } }
    SIDES.forEach(plan);
  };
  trunk(b, T, 0); b.hipsAt(V(0, 0.12, 0)); settle();
  for (let i = 0; i < 2; i++) { sitDown(b, legs, { sink }); settle(); }
  const seat = table(6, (u) => { trunk(b, T, u); return [sitDown(b, legs, { sink })]; });
  const body = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(); };
  let drop = () => [0, 0], tent = null;
  const hand = (s, u, k, low) => {
    const [x, z, yaw] = tips[s][0].map((v, i) => lerp(v, tips[s][1][i], u)), f = own(s), t = onTips(H, V(-x, F, z), yaw, rise * k);
    t.p.y -= low; b.fingers[s] = fingers(LONG, H.fingers, 1 - k);
    return { s, ...armTo(b, s, { p: f.v(t.p), q: f.q(t.q), pole: f.v(poles[0].clone().lerp(poles[1], u)) }, { straight: 3 }) };
  };
  const hands = (u) => SIDES.map((s, i) => hand(s, u, tent(u)[i], drop(u)[i]));
  // запястье: при k = 1 — над кончиками пальцев, при 0 — ладонь лежит; нижняя точка кисти всё время на коврике
  const lay = (s, u, k) => { hand(s, u, k, 0); const low = b.gap(under[s], Y, F) + 0.002; return { low, r: hand(s, u, k, low) }; };
  { const T0 = [], N = 10;
    for (let i = 0; i <= N; i++) { const u = i / N; body(u); T0.push(SIDES.map((s) => { const k = bisect((k) => { const { r } = lay(s, u, k); return r.miss > 0.05 ? -90 : r.bend - lerp(bend[0], bend[1], u); }, 0, 1, 18); return [k, lay(s, u, k).low]; })); }
    const all = table(N, (u) => { const row = T0[Math.round(u * N)]; return [row[0][0], row[1][0], row[0][1], row[1][1]]; });
    tent = (u) => all(u).slice(0, 2); drop = (u) => all(u).slice(2); }
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), r = hands(u); log(`u ${u}: бёдра ${SIDES.map((s) => say(b.joint('thigh_' + s))).join(' | ')}, плечи ${say(b.joint('upper_arm_r'))} | ${say(b.joint('upper_arm_l'))}, колени ${SIDES.map((s) => say(b.joint('shin_' + s))).join(' | ')} (${l.map((e) => e.knee.toFixed(0)).join(' и ')}°), голеностопы ${SIDES.map((s) => say(b.joint('foot_' + s))).join(' | ')}, голова ${say(b.joint('head'))}, на пальцах ${tent(u).map((k) => k.toFixed(2)).join(' и ')}; ${armsText(b, r)}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/бедро r', 'кисть r/голень r', 'кисть l/стопа r', 'кисть l/бедро l', 'предплечье r/бедро r', 'предплечье r/голень r', 'предплечье l/голень r', 'корпус/бедро r', 'корпус/голень r', 'бедро r/бедро l'])); } };
  return { b, body, hands, show };
}
