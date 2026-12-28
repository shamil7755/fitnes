// Пакет matroll: перемещения с опорой на ладони и стопы — «краб» (животом вверх) и «горилла» (прыжками в приседе).
// Человек остаётся на месте, пол едет назад, как дорожка: ладони и стопы, пока стоят, едут вместе с ним и по нему не скользят.
// Мир: y вверх, лицом к +z; правая сторона — x < 0. Верх дорожки — F. Углы — в градусах, длины — в метрах.
import { SIDES, X, Y, cm, spin, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armTo, footing, wristOf } from './flow-limbs.mjs';
import { OnHands, V, curve, ease, film, lerp } from './handstand.mjs';
import { wayTrack } from './traps-walk.mjs';
import { palmDown } from './yoga-floor.mjs';

const F = 0.012, mod1 = (x) => x - Math.floor(x);
/** Дорожка под человеком: mark — шаг меток, путь за повтор делится на него без остатка. */
const strip = (mark, z = 0, width = 0.94) => ({ kind: 'walkway', length: 2.15, width, step: mark, top: F, z });

/**
 * Опора, которая шагает: way — путь тела за повтор, duty — доля повтора, когда она стоит. along(f, land) — где она вдоль пола в долю f от касания: стоя едет с полом, в воздухе догоняет без рывка;
 * air(f) — насколько она поднята: 0…1.
 */
export function strider(way, duty) {
  const L = 1 - duty;
  return {
    along(f, land) {
      if (f <= duty) return land - way * f;
      const x = (f - duty) / L, x3 = x ** 3, x4 = x3 * x, x5 = x4 * x, v = -way * L, p0 = land - way * duty;
      return p0 * (1 - 10 * x3 + 15 * x4 - 6 * x5) + v * (x - 6 * x3 + 8 * x4 - 3 * x5) + land * (10 * x3 - 15 * x4 + 6 * x5) + v * (-4 * x3 + 7 * x4 - 3 * x5);
    },
    air: (f) => (f <= duty ? 0 : Math.sin((Math.PI * (f - duty)) / L) ** 2),
  };
}
/** Ладонь на полу и в воздухе: k — насколько поднята, lift — на сколько над полом её нижняя точка; кисть при этом свисает пальцами вниз на droop °. Возвращает итог armTo. */
function handAt(b, s, hands, palm, z, { k, lift = 0.05, droop = 16, pole, straight = 3 }) {
  const part = b.patch(`ладонь ${s}`, new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}$`)), p = palm.p.clone().add(V(0, 0, z)), q = spin(X, droop * k).multiply(palm.q), put = () => armTo(b, s, { p: side(s, p), q: sideQ(s, q), pole: side(s, pole) }, { straight });
  b.fingers[s] = hands.between(0.6 * k);
  let r = put();
  if (k > 0) { p.y += lerp(-0.002, lift, k) - b.gap(part, Y, F); r = put(); }
  return r;
}

/** «Краб»: таз поднят, ладони позади, пальцы к пяткам. Правая рука шагает вместе с левой ногой, левая — с правой; человек идёт ногами вперёд. */
export function crabWalk(fig, log, { way = 0.36, period = 1.7, duty = 0.58, first = 0.8, chest = { y: 0.55, z: -0.46 }, lean = 71, hand = { x: 0.205, yaw: 16, land: 0.1, lift: 0.045 }, foot = { x: 0.125, yaw: 8, land: 0.51, lift: 0.05 }, levels }) {
  const hands = twoHands(fig, log), b = new OnHands(fig, { hand: hands.H, floor: F }), palm = palmDown(hands.H, { x: hand.x, z: 0, yaw: hand.yaw }), { along, air } = strider(way, duty), sole = footing(fig).place, seen = {}, turn = (f, at) => Math.cos(2 * Math.PI * (f - at));
  const trunk = (f) => {
    const step = turn(f, 0.95); // правая стопа шагнула вперёд — правая сторона таза идёт за ней
    b.blades(-9, -3);
    b.body({ at: V(-0.018 * turn(f, 0.79), chest.y + 0.004 * Math.cos(4 * Math.PI * (f - 0.04)), chest.z), pitch: -lean, yaw: 2.5 * step, twist: -1.5 * turn(f, 0.79), spine: [3, 3, 2, 1, 0], neck: [12, 13, 13] });
    b.spine.rotation = Array(5).fill(-0.7 * step);
  };
  const pose = (t) => {
    const f = first + t / period;
    trunk(f);
    for (const s of SIDES) {
      const own = mod1(f + (s === 'r' ? 0.5 : 0)), k = air(own), z = chest.z + along(own, hand.land);
      seen['рука ' + s] = handAt(b, s, hands, palm, z, { k, lift: hand.lift, pole: V(-0.35, 0.1, -1) });
    }
    for (const s of SIDES) {
      const own = mod1(f + (s === 'r' ? 0 : 0.5)), k = air(own), z = along(own, foot.land), off = 16 * ease(own, duty - 0.16, duty) * (1 - ease(own, duty, 1)); // стопа уходит с пятки на носок
      const o = sole(s, { x: foot.x, z, yaw: foot.yaw, phi: off, floor: F, clear: foot.lift * k, loose: k });
      seen['нога ' + s] = b.legTo(s, { p: o.p, q: o.q, toes: o.toes, pole: side(s, V(-0.1, 1, 0.25)) });
    }
    return { tracks: { way: wayTrack(way * (t / period), way / 2) } };
  };
  const seat = b.patch('краб таз', /^(pelvis|thigh)/, (p) => p[1] > 0.68);
  const text = () => `таз ${xyz(b.hips())}, над полом ${cm(b.gap(seat, Y, F))}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}; ${SIDES.map((s) => { const a = seen['рука ' + s], l = seen['нога ' + s]; return `${s}: локоть ${a.bend.toFixed(0)}°${a.miss > 0.05 ? ` НЕ ДОСТАЁТ ${a.miss.toFixed(0)}` : ''} (${a.supination.toFixed(0)}; ${wristOf(b, s).map((v) => v.toFixed(0)).join('/')}), колено ${l.knee.toFixed(0)}°${l.miss > 0.05 ? ` НОГА НЕ ДОСТАЁТ ${l.miss.toFixed(0)} мм` : ''} ${xyz(b.joint('shin_' + s))}`; }).join('; ')}, центр тяжести ${xyz(b.com())}, лицо вверх на ${(-b.pitch - 9 - 38).toFixed(0)}°`;
  for (const f of [0, 0.12, 0.3, 0.5, 0.62, 0.8, 0.92]) { pose((f - first) * period); log(`${f}: ${text()}`); }
  // отрезки: пока одна рука и другая нога в воздухе — up, пока на полу все четыре — touch
  const edges = [[0, duty - 0.5, 'touch'], [duty - 0.5, 0.5, 'up'], [0.5, duty, 'touch'], [duty, 1, 'up']], phases = [], round = (v) => Math.round(v * period * 15) / 15;
  for (const lap of [0, 1]) for (const [a, c, id] of edges) { const from = Math.max(0, a - first + lap), to = Math.min(1, c - first + lap); if (round(to) - round(from) > 1e-6) phases.push({ id, from: round(from), to: round(to) }); }
  phases.at(-1).to = period;
  return cycle(b, log, { rhythm: { total: period, phases, u: () => 0 }, pose: (_, t) => pose(t), gear: () => [strip(way / 2, 0)], levels });
}

/**
 * «Горилла»: глубокий присед, стопы шире ладоней, ладони между коленями. Ладони коротким прыжком переставляются вперёд, вес уходит на них — и стопы мягко прыгают следом и встают снаружи от рук.
 * tilt — наклон таза, curl — сгиб спины по пути: спина чуть круглая, иначе в низком приседе бедро ушло бы за корпус.
 * way — путь за один прыжок. Всё задано по времени от отрыва ладоней: где плечи, как наклонён корпус и насколько подняты пятки; пол едет ровно.
 */
export function gorilla(fig, log, { way = 0.4, T = 1.8, hand = { x: 0.12, yaw: 6, z: 0.2, lift: 0.05, pole: [-0.15, 0.1, -1] }, foot = { x: 0.31, yaw: 38, knee: [-1.25, 0.35, 1] }, tilt = [42, 46, 60, 90, 84, 58, 40], curl = [28, 28, 22, 14, 24, 32, 32], levels }) {
  const AT = { hands: 13 / 30, off: 23 / 30, on: 35 / 30 }, hands = twoHands(fig, log), b = new OnHands(fig, { hand: hands.H, floor: F }), palm = palmDown(hands.H, { x: hand.x, z: 0, yaw: hand.yaw }), sole = footing(fig).place;
  const slip = (t) => (way * t) / T; // на сколько уехал пол
  const loop = (list) => curve(list, T), sz = loop([[0, 0.35], [0.21, 0.445], [AT.hands, 0.54], [AT.off, 0.685], [0.98, 0.728], [AT.on, 0.742], [1.46, 0.75]].map(([t, z]) => [t, z - slip(t)]));
  const sy = loop([[0, 0.515], [0.21, 0.543], [AT.hands, 0.547], [AT.off, 0.545], [0.98, 0.54], [AT.on, 0.522], [1.46, 0.5]]), at = [0, 0.21, AT.hands, AT.off, 0.98, AT.on, 1.46], pitch = loop(at.map((t, i) => [t, tilt[i]])), round = loop(at.map((t, i) => [t, curl[i]]));
  const neck = loop([[0, -11], [AT.hands, -13], [AT.off, -17], [0.98, -17], [AT.on, -14], [1.46, -11]]), heel = curve([[AT.on - T, 34, -190], [1.36 - T, 9], [1.6 - T, 2], [0, 4], [0.21, 12], [AT.hands, 28], [AT.off, 60, 60]]);
  const hop = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from))), arc = (k) => (4 * k * (1 - k)) ** 1.8;
  let arm, leg;
  const pose = (time) => {
    const t = ((time % T) + T) % T;
    b.blades(9, -2);
    b.body({ at: V(0, sy(t), sz(t)), pitch: pitch(t), spine: [0.26, 0.26, 0.24, 0.16, 0.08].map((k) => k * round(t)), neck: Array(3).fill(neck(t)) });
    { // ладони: в воздухе до AT.hands, потом стоят и едут с полом
      const k = hop(t, 0, AT.hands), z = hand.z + way * ease(k, 0, 1) - slip(t);
      arm = handAt(b, 'r', hands, palm, z, { k: k < 1 ? arc(k) : 0, lift: hand.lift, droop: 18, pole: V(...hand.pole) });
    }
    b.mirror('r', ['arm']); b.fingers.l = b.fingers.r;
    { // стопы: стоят, поднимая пятки, прыгают и опускаются с носка на всю стопу
      const k = hop(t, AT.off, AT.on), air = t > AT.off && t < AT.on, phi = air ? lerp(60, 34, ease(k, 0, 1)) - 8 * Math.sin(Math.PI * k) : heel(t >= AT.on ? t - T : t), z = way * ease(k, 0, 1) - slip(t);
      const o = sole('r', { x: foot.x, z, yaw: foot.yaw, phi, floor: F, clear: air ? 0.075 * arc(k) : 0, loose: air ? 0.7 * Math.sin(Math.PI * k) : 0 });
      leg = b.legTo('r', { p: o.p, q: o.q, toes: o.toes, pole: V(...foot.knee) });
    }
    b.mirror('r', ['leg']);
  };
  const flex = () => { const w = b.world(), A = b.joint('foot_r', w), K = b.joint('shin_r', w), t = b.joint('toes_r', w); return 90 - (Math.acos(K.clone().sub(A).normalize().dot(t.clone().sub(A).normalize())) * 180) / Math.PI; };
  for (let t = 0; t < T; t += 0.12) { pose(t); log(`${t.toFixed(2)}: таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))}, локоть ${arm.bend.toFixed(0)}°${arm.miss > 0.05 ? ` НЕ ДОСТАЁТ ${arm.miss.toFixed(0)}` : ''} (${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}), ладонь ${xyz(b.joint('hand_r'))}, колено ${leg.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))} согнут на ${flex().toFixed(0)}°, центр тяжести ${xyz(b.com())}`); }
  pose(0);
  const phases = [{ id: 'reach', dur: AT.hands }, { id: 'load', dur: AT.off - AT.hands }, { id: 'up', dur: AT.on - AT.off }, { id: 'down', dur: T - AT.on }];
  return film(b, log, { dur: T, fps: 30, phases, pose, tracks: (t) => ({ way: wayTrack(slip(t), way / 2) }), levels, gear: () => [strip(way / 2, 0.15)] });
}
