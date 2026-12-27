// Подъёмы перед собой: гантели, штанга, блин, лента, рукояти на нижнем блоке — и движения рядом с ними: «руль», «обнажение меча», лэндмайн, выкруты.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, Y } from './lib/body.mjs';
import { onBench, inclineGear, sit, stand } from './lib/base.mjs';
import { barEnd, shortest, wheelOf } from './lib/cable.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { BENCH } from './lib/delts-press.mjs';
import { raise } from './lib/delts-raise.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { barClear, barRaise, bellClear, glide, handleGap, headRaise, passThrough, rainbow, ropeGap, startAt, wheel } from './lib/frontraise.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { onHead } from './lib/neck-plate.mjs';
import { wheelGrip } from './lib/overhead.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { oneArm } from './lib/raises-one.mjs';
import { underfoot } from './lib/rotators-band.mjs';

/** Цикл начинается наверху: это кадр для картинки. */
const RAISE = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.45 }];
const FRONT = { deltoid_anterior: 1, deltoid_lateral: 0.5, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.3, serratus_anterior: 0.35 };
const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [`${k}@r`, v]));
const held = (fig, slant, log, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
/** Куда смотрит локоть в руке, поднятой на a ° от отвеса: наружу и чуть против хода. */
const back = (a, k = 0.4) => V(-1, -k * Math.sin(rad(a)), -k * Math.cos(rad(a)));

/** Спиной к нижнему блоку, трос идёт между ног: стойка близко и ноги широко, поэтому он проходит ниже паха. */
const ASTRIDE = { feet: { x: 0.23, z: 0.12, yaw: 14 }, hip: 0.84, lean: 5, spine: 0, neck: [-1, -1, 0] };
const LOW = { z: -0.44, pulley: 0.14, face: 1, r: 0.0145 };
/** Трос за повтор: от ролика до карабина рукояти, середина которой — mid(рука). */
const taut = (b, log, C, mid) => ({ frames }) => ropeGap(b, log, frames, wheelOf(C), (f) => barEnd(C, mid(b.hand('r', f.world))));

/** «Руль»: блин 10 кг за края, цикл начинается, когда блин повёрнут примерно наполовину: на картинке видно, что им рулят. */
function steer(fig, log, b, how) {
  const kg = 10, disc = onHead({ at: () => ({ p: V(0, 0, 0), n: V(0, 0, 1) }) }, { kg, az: 0, y: 0, soft: -0.015 }), hold = wheelGrip(fig, disc, {}, log);
  return wheel(b, log, {
    hold, rhythm: startAt(tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 1.75 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.75 }]), 0.87), gear: () => [{ kind: 'heldplate', kg }],
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.6, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.3, serratus_anterior: 0.35, forearm: 0.35 }, ...how,
  });
}

export const moves = {
  // Широкая стойка; ладони держат гантель за верхнюю голову, она всё время висит отвесно
  'n689': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.2, z: 0, yaw: 16 };
    return headRaise(fig, b, log, {
      kg: 16, slope: [42, 82], raise: (u) => lerp(19, 97, u), bend: 9, pole: (u) => V(-1, lerp(0, -0.8, u), lerp(-0.7, 0, u)), wrist: 0,
      body: (u, C) => stand(b, { feet, hip: 0.852, lean: lerp(1, -1, u), spine: 0, neck: [0, 0, 1], load: [[0.1, C]] }),
      rhythm: tempo(RAISE), levels: FRONT,
    });
  },

  // Спина и голова на скамье, руки с гантелями идут от бёдер вверх
  'n292': (fig, log) => {
    const bench = { ...BENCH, top: 0.43, tilt: 55, width: 0.29, thick: 0.075, back: 0.88, seat: 0.31, rise: 4 };
    const b = onBench(new Body(fig, held(fig, 10, log)), { bench, sink: { hips: 0.01, back: 0.01, head: 0.004, seat: 0.007 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.17, z: 0.7, yaw: 12 } }, log);
    return raise(b, log, {
      arm: (u) => { const a = lerp(60.3, 103, u); return { d: V(-lerp(0.05, 0.03, u), -Math.cos(rad(a)), Math.sin(rad(a))), bend: 9, axis: V(-1, 0, lerp(-0.1, -0.05, u)).normalize(), pole: back(a), wrist: 0 }; },
      protraction: [4, 6], elevation: [-2, 0], begin: -70, rhythm: tempo([{ id: 'top', dur: 1.0 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.45 }]), levels: FRONT,
      gear: (frames) => [...dumbbells(8)(b, frames), inclineGear(b, bench, { adjust: true })], near: bellClear(b, log, [0.055, 0.126]),
    });
  },

  // Одиночная рукоять в правой руке, трос идёт сбоку от бедра; левая нога впереди, левая кисть на поясе
  'n1465': (fig, log) => {
    const r = 0.0165, b = stand(new Body(fig, held(fig, 10, log, r)), { feet: { r: { x: 0.11, z: -0.12, yaw: 12 }, l: { x: 0.11, z: 0.15, yaw: 7 } }, hip: 0.858, lean: 4, spine: 0, neck: [-1, -1, 0] }, log);
    const post = { at: [-0.32, -0.64], turn: 0, pulley: 0.2, r, side: 'r', picked: 2 };
    onWaist(b, log);
    const res = oneArm(b, log, {
      post, rhythm: tempo(RAISE), protraction: [4, 6], elevation: [-2, 0], begin: -70,
      arm: (u) => { const a = lerp(14, 91, u); return { d: V(-lerp(0.2, 0.06, u), -Math.cos(rad(a)), Math.sin(rad(a))), bend: 12, axis: V(-1, lerp(0, -0.1, u), lerp(-0.2, 0, u)), pole: back(a) }; },
      levels: right({ ...FRONT, deltoid_lateral: 0.4 }),
    });
    handleGap(b, log, post, res);
    return res;
  },

  // SZ-рукоять за внешние скосы, трос между ног
  'n1085': (fig, log) => {
    const slant = 10, G = { x: 0.221, y: 0.026, slope: 0.4727 }, b = stand(new Body(fig, { slant }), ASTRIDE, log), C = { kind: 'ezcable', ...LOW, wave: G.y };
    const mid = (h) => h.hold.clone().addScaledVector(h.dir.clone().setX(0).normalize(), G.y).setX(0), grips = (frames) => frames.map((f) => barEnd(C, mid(b.hand('r', f.world))));
    return barRaise(b, log, {
      half: G.x, rise: (u) => lerp(14, 91, u), bend: 13, pole: (u) => back(lerp(14, 91, u)), wrist: () => -4, grips: 'r', rhythm: tempo(RAISE), levels: FRONT,
      axis: (_, a) => V(-1, -G.slope * Math.sin(a), -G.slope * Math.cos(a)).normalize(), // выгиб рукояти смотрит вперёд внизу и вверх — наверху
      gear: (frames) => [{ ...C, rope: shortest(C, grips(frames)) }], near: taut(b, log, C, mid),
    });
  },

  // Короткая прямая рукоять хватом сверху, трос между ног
  'n1478': (fig, log) => {
    const b = stand(new Body(fig, { slant: 12 }), { ...ASTRIDE, lean: 4 }, log), C = { kind: 'column', ...LOW, hold: 'bar', width: 0.4 }, mid = (h) => h.hold.clone().setX(0);
    return barRaise(b, log, {
      half: 0.125, rise: (u) => lerp(13, 89, u), bend: 13, pole: (u) => back(lerp(13, 89, u)), wrist: () => -4, grips: 'r', rhythm: tempo([{ id: 'top', dur: 0.75 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.5 }]), levels: FRONT,
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, mid(b.hand('r', f.world))))) }], near: taut(b, log, C, mid),
    });
  },

  // Гриф узким хватом идёт от бёдер до места прямо над головой, локти всё время чуть согнуты
  'n767': (fig, log) => {
    const b = new Body(fig, { slant: 12 }), feet = { x: 0.15, z: 0, yaw: 11 }, rise = (u) => lerp(10, 177, u);
    const body = (u, p) => stand(b, { feet, hip: 0.87, lean: lerp(0, -1, u), spine: 0, neck: [0, 0, 0], load: [[0.12, p]] });
    body(0, V(0, 0.8, 0.2));
    return barRaise(b, log, {
      half: 0.15, rise, bend: 15, body, pole: (u) => back(rise(u)), wrist: (u) => lerp(0, -10, u), protraction: [4, 8], elevation: [-2, 2], rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 2.05 }]),
      levels: { ...FRONT, trapezius_upper: 0.35 }, track: (h) => ({ bar: [round(h.hold.y), round(h.hold.z)] }), gear: () => [{ kind: 'barbell', plates: [5] }], near: barClear(b, log),
    });
  },

  // Стоит на середине ленты, концы в кулаках
  'n1651': (fig, log) => {
    const thick = 0.004, b = new Body(fig, held(fig, 10, log, 0.008)), feet = { x: 0.105, z: 0, yaw: 8, y: thick };
    stand(b, { feet, hip: 0.874, lean: 1, spine: 0, neck: [0, 0, 0] }, log);
    return raise(b, log, {
      arm: (u) => { const a = lerp(17, 91, u); return { d: V(-lerp(0.06, 0.03, u), -Math.cos(rad(a)), Math.sin(rad(a))), bend: 12, axis: V(-1, lerp(0, -0.1, u), lerp(-0.2, 0, u)).normalize(), pole: back(a), wrist: 0 }; },
      protraction: [4, 6], elevation: [-2, 0], begin: -70, rhythm: tempo(RAISE), levels: FRONT, gear: (frames, tracks) => [underfoot(b, frames, tracks, { width: 0.045, thick, tight: 1.12 }, log)],
    });
  },

  // Стоя: блин на уровне плеч поворачивают, как руль
  'n143': (fig, log) => {
    const b = stand(new Body(fig), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.872, lean: -2, spine: 0, neck: [0, 0, 1], load: [[0.1, V(0, 1.35, 0.5)]] }, log);
    return steer(fig, log, b, {});
  },
  // Сидя на краю скамьи: блин чуть ниже глаз
  'n1083': (fig, log) => {
    const b = sit(new Body(fig), { top: 0.45, z: 0, lean: 1, spine: 0, neck: 0, feet: { x: 0.17, z: 0.42, yaw: 12 } }, log);
    return steer(fig, log, b, { up: 0.06, tilt: 8, gear: () => [{ kind: 'heldplate', kg: 10 }, { kind: 'bench', top: 0.45, width: 0.28, length: 1.1, thick: 0.08, from: -0.95, alone: true }] });
  },

  // Рукоять идёт от противоположного бедра вверх и наружу, большой палец по пути разворачивается вверх; блок — слева внизу
  'n1309': (fig, log) => {
    const r = 0.0165, b = stand(new Body(fig, held(fig, 10, log, r)), { feet: { x: 0.15, z: 0, yaw: 12 }, hip: 0.868, lean: 2, spine: 0, neck: [-1, -1, 0] }, log);
    dress(b, openHand(fig, LOOSE), ['l']);
    b.setArm('l', { flexion: -4, abduction: 9, elbow: 14, supination: -95 });
    const low = V(0.615, -0.75, 0.243).normalize(), high = V(-0.62, 0.7, 0.35).normalize(), all = Math.acos(low.dot(high)), side = high.clone().addScaledVector(low, -high.dot(low)).normalize();
    const post = { at: [0.78, 0.28], turn: -90, pulley: 0.2, r, side: 'r', picked: 2 }, res = oneArm(b, log, {
      post, protraction: [12, -4], elevation: [-2, 5], begin: -90,
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.35 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.9 }]),
      arm: (u) => {
        const d = low.clone().multiplyScalar(Math.cos(all * u)).addScaledVector(side, Math.sin(all * u)), up = Y.clone().addScaledVector(d, -d.y).normalize(), out = d.clone().cross(up), t = rad(lerp(-110, 15, u));
        return { d, bend: lerp(32, 12, u), axis: up.multiplyScalar(-Math.cos(t)).addScaledVector(out, -Math.sin(t)), pole: V(-0.8, -0.35, 0.35).lerp(V(-0.3, -1, 0), u) };
      },
      levels: right({ deltoid_anterior: 0.9, deltoid_lateral: 1, deltoid_posterior: 0.6, supraspinatus: 0.5, trapezius_middle: 0.55, trapezius_lower: 0.6, trapezius_upper: 0.5, infraspinatus: 0.35, serratus_anterior: 0.35 }),
    });
    handleGap(b, log, post, res);
    return res;
  },

  // Гриф в шарнире: свободный конец в прямых руках идёт дугой от одного бедра над серединой к другому
  'n1492': (fig, log) => {
    const b = new Body(fig, held(fig, 10, log, 0.025)), G = { kind: 'landmine', x: 0, y: 0.06, z: 1.72, hold: 2.1, plates: [10] }, T = { hold: 0.25, go: 2.15 }, half = T.hold + T.go;
    /** −1 — конец грифа у правого бедра, 1 — у левого. */
    const path = (t) => { const x = ((t % (2 * half)) + 2 * half) % (2 * half), k = x % half, v = k < T.hold ? -1 : -1 + 2 * glide((k - T.hold) / T.go); return x < half ? v : -v; };
    const spans = (from) => [['touch', 0, T.hold], ['up', T.hold, T.hold + T.go / 2], ['down', T.hold + T.go / 2, half]].map(([id, a, z]) => ({ id, from: round(from + a), to: round(from + z) }));
    return rainbow(b, log, {
      G, hold: [2.15, 2.055], arm: [0.525, 0.515, 0.484], side: [118, 113], yaw: 42, chest: 38, feet: { x: 0.215, z: 0, yaw: 16 }, hip: [0.852, 0.812], path,
      swing: { r: [0, 5, 8, 9, 12], l: [-13, -9, -6, -4, -4] }, rhythm: { total: 2 * half, phases: [...spans(0), ...spans(half)], u: (t) => Math.cos(path(t) * Math.PI / 2) },
      gear: () => [G], levels: { abs: 0.9, obliques: 1, deltoid_anterior: 0.6, deltoid_lateral: 0.5, pectoralis_major_clavicular: 0.3, serratus_anterior: 0.35, erector_spinae: 0.3 },
    });
  },

  // Прямые руки широким хватом проводят палку над головой за спину и обратно
  'n1138': (fig, log) => {
    const r = 0.0135, b = stand(new Body(fig, held(fig, 28, log, r)), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.872, lean: 0, spine: 0, neck: 0 }, log), ends = [-62, 236];
    return passThrough(b, log, {
      half: 0.47, way: (u) => lerp(ends[0], ends[1], u), roll: [-165, -85, 5], girdle: (a) => ({ protraction: lerp(4, -13, glide(Math.min(1, Math.max(0, (a + 60) / 240)))), elevation: 9 * Math.max(0, Math.sin(rad(a))) }),
      rhythm: startAt(((p) => ({ ...tempo(p), u: (t) => { const R = tempo(p), x = t % R.total, k = R.phases.find((q) => x < q.to) ?? R.phases.at(-1), v = glide((x - k.from) / (k.to - k.from)); return k.id === 'up' ? v : k.id === 'down' ? 1 - v : k.id === 'top' ? 1 : 0; } }))([{ id: 'up', dur: 2.9 }, { id: 'top', dur: 0.3 }, { id: 'down', dur: 2.9 }, { id: 'touch', dur: 0.3 }]), 1.65),
      gear: () => [{ kind: 'pressstick', r, half: 0.65 }], levels: { deltoid_lateral: 1, deltoid_anterior: 0.8, deltoid_posterior: 0.7, trapezius_lower: 0.6, infraspinatus: 0.5, pectoralis_major_clavicular: 0.4 },
    });
  },
};
