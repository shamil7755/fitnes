// Подвижность таза сидя на стуле или скамье: лодыжка на колене («четвёрка») и вытянутая нога с опорой на пятку. Кисти лежат на своей ноге и ходят вместе с ней.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp } from './kit.mjs';
import { Body, Y, flip } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { drape, keep, legShell } from './stretch2-skin.mjs';
import { legSpan } from './yoga-floor.mjs';
import { bisect, inside, say, table } from './yoga4.mjs';

const mix = (a, u) => (Array.isArray(a) ? (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u)) : a);

/** Посадка: самая низкая точка таза и бёдер над сиденьем [от, до] по z — на sink ниже его верха. legs() ставит ноги. Возвращает высоту таза. */
export function seatOn(b, { top, seat, half = 0.17, sink = 0.018, from = top + 0.09 }, legs) {
  const part = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  let y = from;
  for (let i = 0; i < 5; i++) {
    b.hipsAt(V(0, y, 0)); legs();
    const P = b.surface(part);
    let low = Infinity;
    for (let k = 0; k < P.length; k += 3) if (P[k + 2] > seat[0] && P[k + 2] < seat[1] && Math.abs(P[k]) < half) low = Math.min(low, P[k + 1]);
    y += top - sink - low;
  }
  b.hipsAt(V(0, y, 0)); legs();
  return y;
}

/**
 * Кисти на своей ноге: у каждой { s — рука, bone и leg — на какой кости лежит, k — доля её длины, face — с какой стороны, dir — куда пальцы, pole — куда смотрит локоть [начало, конец] }.
 * Кладутся в позе, в которой вызвана функция. Возвращает arms(u).
 */
export function onOwnLeg(b, hands, log) {
  const w = b.world();
  const list = hands.map(({ s, bone, leg, k, face, dir, pole, ...more }) => {
    const [a, c] = [b.joint(`${bone}_${leg}`, w), b.joint(`${bone === 'thigh' ? 'shin' : 'foot'}_${leg}`, w)], d = c.clone().sub(a), L = d.length();
    d.normalize();
    const out = face.clone().addScaledVector(d, -face.dot(d)).normalize(), shell = legShell(b, leg, { bone, face: out, world: w, to: 1.12 });
    const H = drape(b, s, shell, { at: { s: k * L, out }, dir, name: `кисть ${s}`, ...more }, log);
    b.fingers[s] = H.fingers;
    return { s, pole, at: keep(b, `${bone}_${leg}`, H, w) };
  });
  return (u = 1) => list.map(({ s, pole, at }) => ({ s, ...armTo(b, s, { ...at(), pole: Array.isArray(pole) ? pole[0].clone().lerp(pole[1], u) : pole }, { straight: 4 }) }));
}
export const armsText = (b, r) => r.map((a) => `${a.s}: локоть ${a.bend.toFixed(0)}, мимо ${a.miss.toFixed(1)}, запястье ${wristOf(b, a.s).map((v) => v.toFixed(0)).join('/')}, супинация ${a.supination.toFixed(0)}`).join(' | ');

/**
 * Сидя «четвёркой»: стопа ноги o стоит на полу, лодыжка ноги s лежит поперёк бедра o у колена. shape(u, air) ставит корпус.
 * seat — часть сиденья по z, на которой лежит таз, sink — насколько он вдавлен (см. seatOn); rise — насколько колено s выше линии «таз — голеностоп» [начало, конец], fore — насколько оно вперёд; k — место лодыжки на бедре, out — за его середину наружу.
 */
export function seatFour(fig, { s, top, seat, sink, feet, shape, rise, fore = 0.1, k = 0.87, out = 0.02, hands, ankle = 8 }, log) {
  const b = new Body(fig), o = s === 'r' ? 'l' : 'r', side = (v) => (s === 'r' ? v : flip(v)), I = new THREE.Quaternion();
  const lower = b.patch('lower shin ' + s, new RegExp(`^(shin_${s}|foot_${s})$`), (p) => p[1] < 0.12), v = V(0, 0, 0);
  let lift = () => [0.1], up;
  const cross = (u, h) => {
    const w = b.world(), hip = b.joint('thigh_' + o, w), th = b.joint('shin_' + o, w).sub(hip);
    up = Y.clone().addScaledVector(th, -th.y / th.lengthSq()).normalize();
    const l = b.legTo(s, { p: hip.addScaledVector(th, k).addScaledVector(up, h).add(side(V(out, 0, 0))), q: I, pole: side(V(-1, mix(rise, u), fore)) });
    b.leg[s].foot = { dorsiflexion: ankle }; b.leg[s].toes = {};
    return l;
  };
  let stand, over;
  const legs = (u, h = lift(u)[0]) => { stand = b.step(o, feet); over = cross(u, h); };
  const height = () => table(4, (u) => { shape(b, u, 0); return [seatOn(b, { top, seat, sink }, () => legs(u))]; });
  let tall = height();
  const contact = (u) => {
    shape(b, u, 0); b.hipsAt(V(0, tall(u)[0], 0)); legs(u);
    const shell = legShell(b, o, { face: up });
    return [bisect((h) => { cross(u, h); const P = b.surface(lower); let g = Infinity; for (let i = 0; i < P.length; i += 3) g = Math.min(g, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return g + 0.003; }, 0.04, 0.17)];
  };
  lift = table(4, contact); tall = height(); lift = table(4, contact);
  const body = (u, air = 0) => { shape(b, u, air); b.hipsAt(V(0, tall(u)[0], 0)); legs(u); };
  body(1);
  const arms = onOwnLeg(b, hands.map((h) => ({ leg: s, ...h })), log);
  const show = (pairs = []) => { for (const u of [1, 0.5, 0]) {
    body(u); const r = arms(u);
    log(`u ${u}: таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}, опорное колено ${say(b.joint('shin_' + o))} ${stand.knee.toFixed(0)}°, лодыжка ${say(b.joint('foot_' + s))}, колено ${say(b.joint('shin_' + s))} ${over.knee.toFixed(0)}°; ${armsText(b, r)}`);
    log('   кожа: ' + inside(b, [`голень ${s}/бедро ${o}`, `стопа ${s}/бедро ${o}`, `бедро ${s}/корпус`, `бедро ${s}/бедро ${o}`, 'предплечье r/корпус', 'предплечье l/корпус', `предплечье ${s}/бедро ${s}`, `предплечье ${o}/голень ${s}`, `предплечье ${o}/бедро ${o}`, `кисть ${s}/бедро ${s}`, `кисть ${o}/голень ${s}`, `кисть ${o}/бедро ${o}`, ...pairs]));
  } };
  return { b, body, arms, show };
}

/**
 * Сидя на краю стула: правая нога вытянута, пятка стоит на низкой опоре (step — её верх), колено на весу; обе ладони лежат на бедре над коленной чашечкой.
 * bend — сгиб колена [свободно, под нажимом]: таз на месте, пятка чуть подаётся вперёд.
 */
export function kneePress(fig, { top, seat, step, foot, x, bend, up, shape, hands }, log) {
  const b = new Body(fig);
  let front, rear;
  const legs = (u) => {
    rear = b.step('l', foot);
    const h = b.joint('thigh_r'), knee = mix(bend, u), H = b.heelOn('r', { x, z: 0, y: step, yaw: 6, up: mix(up, u) }), p = H.p;
    p.z = h.z + Math.sqrt(legSpan(fig, knee) ** 2 - (h.y - p.y) ** 2 - (h.x - p.x) ** 2);
    front = b.legTo('r', { p, q: H.q, pole: V(-0.06, 1, 0.2) });
  };
  const tall = table(4, (u) => { shape(b, u, 0); return [seatOn(b, { top, seat }, () => legs(u))]; });
  const body = (u, air = 0) => { shape(b, u, air); b.hipsAt(V(0, tall(u)[0], 0)); legs(u); };
  body(1);
  const arms = onOwnLeg(b, hands.map((h) => ({ leg: 'r', bone: 'thigh', ...h })), log);
  const show = () => { for (const u of [1, 0.5, 0]) {
    body(u); const r = arms(u);
    log(`u ${u}: таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, колено ${say(b.joint('shin_r'))} ${front.knee.toFixed(0)}°, голеностоп ${say(b.joint('foot_r'))}, тыльное сгибание ${footAngle(b).toFixed(0)}°, левое колено ${rear.knee.toFixed(0)}°, не достаёт ${Math.max(front.miss, rear.miss).toFixed(0)}; ${armsText(b, r)}`);
    log('   кожа: ' + inside(b, ['кисть r/бедро r', 'кисть l/бедро r', 'кисть r/голень r', 'кисть l/голень r', 'кисть r/кисть l', 'предплечье r/бедро r', 'предплечье l/бедро r', 'предплечье r/корпус', 'предплечье l/корпус', 'бедро r/корпус']));
  } };
  return { b, body, arms, show };
}
/** Сгибание правой стопы в голеностопе: 0 — под прямым углом к голени, минус — носок от себя. */
function footAngle(b) { const a = b.joint('foot_r'), s = b.joint('shin_r').sub(a).normalize(), t = b.joint('toes_r').sub(a).normalize(), w = b.fig.pose({}).world, a0 = b.fig.joint(w, 'foot_r'), s0 = b.fig.joint(w, 'shin_r').sub(a0).normalize(), t0 = b.fig.joint(w, 'toes_r').sub(a0).normalize(); return ((s0.angleTo(t0) - s.angleTo(t)) * 180) / Math.PI; }
