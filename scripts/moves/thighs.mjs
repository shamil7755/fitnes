// Сведение и разведение ног сидя в тренажёре. Рычаги поворачиваются вокруг отвесных осей прямо под тазобедренными суставами,
// поэтому нога двигается вместе с рычагом как одно целое: подушка и площадка всё время у одного и того же места ноги.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, Y, Z, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { cycle } from './lib/cycle.mjs';
import { root } from './lib/solve.mjs';

/** Сиденье и спинка: top — высота сиденья, tilt — наклон спинки к полу, °, rise — подъём переднего края сиденья, °. */
const SEAT = { top: 0.495, width: 0.3, thick: 0.07, tilt: 78, back: 0.68, seat: 0.318, rise: 3 };
const SINK = { hips: 0.02, back: 0.012, seat: 0.016 };
/** Рукояти по бокам сиденья: от середины, над сиденьем, вдоль от тазобедренного сустава; tip — на сколько ° приподнят передний конец, r — радиус. */
const HAND = { x: 0.285, up: 0.065, z: -0.06, tip: 4, r: 0.0165 };
/** Нога в осях рычага: up — подъём колена над тазом, shin — насколько стопа впереди колена, toe — носок наружу, °. */
const LEG = { up: 2, shin: 6, toe: 5 };
/** Площадка под стопой: от голеностопа назад и вперёд, м. */
const FOOT = [-0.066, 0.172];

/**
 * way: 'in' — ноги сводят, подушки изнутри коленей, 'out' — разводят, подушки снаружи. shut и open — угол каждой ноги от направления «прямо вперёд», °.
 * pad — подушка у колена: along — середина вдоль бедра от сустава, up — выше него, size — толщина, высота, длина, м; press — насколько вдавлена кожа.
 */
function machine(fig, log, { way, shut, open, pad, rhythm, levels }) {
  const b = new Body(fig, { ...gripFor(fig, HAND.r, 6, log), slant: 6 }), side = way === 'in' ? 1 : -1; // куда от оси ноги лежит подушка: к середине или наружу
  const long = (n) => b.rig.joints[b.id(n)].offset.length(), thigh = long('shin_r'), shin = long('foot_r'), ankle = thigh * Math.cos(rad(LEG.up)) + shin * Math.sin(rad(LEG.shin));
  /** Куда смотрит правая нога при угле a, ° от «прямо вперёд». */
  const ahead = (a) => V(-Math.sin(rad(a)), 0, Math.cos(rad(a)));
  let plate = 0; // верх площадки под стопой
  const legs = (a) => {
    const d = ahead(a), p = b.joint('thigh_r').addScaledVector(d, ankle).addScaledVector(Y, thigh * Math.sin(rad(LEG.up)) - shin * Math.cos(rad(LEG.shin)));
    const step = (y) => b.step('r', { x: -p.x, z: p.z, y, yaw: a + LEG.toe, pole: V(d.x, 1, d.z) });
    if (!plate) { step(0); plate = p.y - b.joint('foot_r').y; }
    const leg = step(plate);
    b.mirror('r', ['leg']);
    return leg;
  };

  // сесть: таз и спина на спинке, ягодицы на сиденье; посадка и ноги чуть влияют друг на друга
  let leg;
  for (let i = 0; i < 5; i++) { b.lie({ top: SEAT.top, width: SEAT.width, sink: SINK, tilt: SEAT.tilt, seat: SEAT.rise, head: 3 }); plate = 0; leg = legs(shut); }
  const hip = b.joint('thigh_r');
  log(`сидит: таз ${hip.toArray().map(cm).join(' ')}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, наклон ${b.pitch.toFixed(1)}°, колено ${leg.knee.toFixed(0)}°, площадка на ${cm(plate)} см, не достаёт ${leg.miss.toFixed(1)} мм`);

  // подушка: кожа ноги в осях рычага [от оси ноги к подушке, высота, вдоль]; разворот — чтобы оба её конца прижимались одинаково
  const P = b.surface(b.patch('leg', /^(thigh|shin)(_ease\d)?_r/)), d = ahead(shut), inner = X.clone().multiplyScalar(Math.cos(rad(shut))).addScaledVector(Z, Math.sin(rad(shut))), skin = [];
  let mid = -Infinity; // докуда к середине доходит кожа сведённой ноги впереди таза
  for (let i = 0; i < P.length; i += 3) { const p = V(P[i], P[i + 1], P[i + 2]).sub(hip); skin.push([p.dot(inner) * side, p.y, p.dot(d)]); if (p.z > 0.08) mid = Math.max(mid, P[i]); }
  let near = 0.07; // от оси ноги до середины подушки
  const ends = (turn) => { // докуда выступает кожа перед задней и передней половиной подушки
    const c = Math.cos(rad(turn)), s = Math.sin(rad(turn)), best = [-Infinity, -Infinity];
    for (const [o, y, l] of skin) {
      const u = (l - pad.along) * c - (o - near) * s;
      if (Math.abs(u) < pad.size[2] / 2 - 0.01 && Math.abs(y - pad.up) < pad.size[1] / 2 - 0.01) { const k = u > 0 ? 1 : 0; best[k] = Math.max(best[k], o * c + (l - pad.along) * s); }
    }
    return best;
  };
  let turn = 0;
  for (let i = 0; i < 3; i++) { turn = root((t) => { const [p, q] = ends(t); return (p - q) * 1000; }, turn, turn + 5, 0.05); near = (Math.max(...ends(turn)) - pad.press) / Math.cos(rad(turn)); }
  log(`подушка: в ${cm(near)} см от оси ноги, разворот ${turn.toFixed(1)}°; между сведёнными бёдрами ${cm(-2 * mid)} см`);

  // кисти держат рукояти и не двигаются
  const t = rad(HAND.tip), hold = V(-HAND.x, SEAT.top + HAND.up, hip.z + HAND.z), axis = V(0, -Math.sin(t), -Math.cos(t)), pole = V(-0.35, 0, -1);
  b.aimAt('r', hold.clone().add(V(0.01, 0.08, 0)), pole, 0);
  let e;
  for (let i = 0; i < 3; i++) e = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist: 0 });
  b.mirror('r', ['arm']);
  log(`руки: ошибка ${e.error.toFixed(2)}, ${b.text()}`);

  const pose = (u) => { const a = way === 'in' ? lerp(open, shut, u) : lerp(shut, open, u); legs(a); return { at: { r: hold }, tracks: { lever: round(rad(a), 1e5) } }; };
  return cycle(b, log, {
    rhythm, pose, levels, warm: false,
    gear: () => [{
      kind: 'hips', way, seat: { ...SEAT, z: round(b.hinge) }, pivot: [round(-hip.x), round(hip.z)],
      pad: { at: [round(near), round(hip.y + pad.up), pad.along], turn: round(turn, 10), size: pad.size },
      foot: [round(plate), ...FOOT.map((v) => round(ankle + v))], hand: [HAND.x, round(hold.y), round(hold.z), HAND.tip], r: HAND.r, from: round(rad(way === 'in' ? open : shut)),
    }],
  });
}

const REP = { up: { id: 'up', dur: 1.4 }, top: { id: 'top', dur: 0.45 }, down: { id: 'down', dur: 2.0 }, touch: { id: 'touch', dur: 0.3 } };
/**
 * Цикл начинается с исходного положения: на картинке в списке у сведения ноги разведены (подушки изнутри коленей, видна внутренняя часть бёдер),
 * у разведения — вместе (подушки снаружи). Так эти два упражнения не спутать.
 */
const RHYTHM = [REP.touch, REP.up, REP.top, REP.down];

export const moves = {
  // Подушки изнутри коленей: ноги сходятся, груз поднимается
  'hip-adduction-machine': (fig, log) => machine(fig, log, {
    way: 'in', shut: 5, open: 42, pad: { along: 0.385, up: 0.005, size: [0.04, 0.15, 0.16], press: 0.012 }, rhythm: tempo(RHYTHM), levels: { abductors: 1 },
  }),

  // Подушки снаружи коленей: ноги расходятся, груз поднимается
  'hip-abduction-machine': (fig, log) => machine(fig, log, {
    way: 'out', shut: 3.5, open: 41, pad: { along: 0.37, up: 0.005, size: [0.05, 0.15, 0.17], press: 0.012 }, rhythm: tempo(RHYTHM),
    levels: { gluteus_medius: 1, gluteus_minimus: 1, tensor_fasciae_latae: 1, gluteus_maximus: 0.4 },
  }),
};
