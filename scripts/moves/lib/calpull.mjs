// Подтягивания воркаута: общее для пачки — перекладина, осанка, пауза с дыханием, тело вплотную к перекладине, подтягивание на кольцах.
import { V, lerp, tempo } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, sign, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { UNDER, byElbow, legs } from './hang.mjs';
import { ringGrip } from './hanglegs-ring.mjs';
import { course, mix } from './pullups2.mjs';
import { drift, room, suspension } from './pushrings.mjs';

/** Перекладина на стойке: высота оси, радиус. */
export const BAR = { height: 2.32, r: 0.0155 };
export const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
export const BICEPS = { biceps_brachii_long: 0.85, biceps_brachii_short: 0.85, brachialis: 0.7 };
export const held = (fig, slant, log, r = BAR.r) => ({ ...gripFor(fig, r, slant, log), slant });
/** Осанка подтягивания, пары чисел — [в висе, наверху]: чуть отклониться назад, лопатки вниз и вместе. */
export const PULL = { lean: [2, -16], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [-1, -3], protraction: [4, -14], elevation: [6, -6], thigh: [2, -5], knee: [7, 15] };
/** Поставить корпус, лопатки и ноги на доле пути k; w — вдох (0…1): грудь чуть раскрывается. */
export function shape(b, k, w = 0, P = PULL) {
  b.pitch = lerp(...P.lean, k);
  b.spine = { flexion: P.spine.map((v, i) => mix(v, k) - (i > 1 ? 0.7 * w : 0)) }; b.neck = { flexion: lerp(...P.neck, k) + 0.5 * w };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(...P.protraction, k), elevation: lerp(...P.elevation, k) + 0.8 * w });
  legs(b, { thigh: lerp(...P.thigh, k), spread: P.spread ?? 1, knee: lerp(...P.knee, k) });
}

/** Ход с паузой id, в которой человек дышит: к числам отрезков (course) добавлен w — вдох, 0…1; n — сколько вдохов за паузу. */
export function paused(start, list, id, n = 1) {
  const R = course(start, list), p = R.phases.find((q) => q.id === id);
  return { ...R, at: (t) => { const x = (((t % R.total) + R.total) % R.total - p.from) / (p.to - p.from); return { ...R.at(t), w: x > 0 && x < 1 ? (1 - Math.cos(2 * Math.PI * n * x)) / 2 : 0 }; } };
}

/** Рука хватом снизу на перекладине: half — от середины, to — куда смотрит локоть наверху. Ладонь повёрнута к себе до предела, поэтому перекладина может лежать в ней чуть наискось. */
export const under = (half, to, tight = 14) => ({ p: V(-half, BAR.height, 0), axis: UNDER, tight, pole: ({ k }) => V(-0.1, 0, 1).lerp(to, k) });

/** Насколько участок не доходит до точек кистей, м (минус — заходит в них): ближайшие вершины, вдоль z. Для груди, которая подходит к кулакам. */
export function toFists(b, part, reach = 0.012) {
  const fists = b.surface(b.patch('кулаки', /^(hand|index|middle|ring|little|thumb)/)), P = b.surface(part);
  let m = Infinity;
  for (let i = 0; i < fists.length; i += 6) for (let j = 0; j < P.length; j += 3) if (Math.abs(fists[i] - P[j]) < reach && Math.abs(fists[i + 1] - P[j + 1]) < reach) m = Math.min(m, fists[i + 2] - P[j + 2]);
  return m;
}

/**
 * Подтягивание на кольцах: стропы перекинуты через балку (bar — высота, half — от середины), hang — высота рукояти под отвесной стропой.
 * turn, x — [в висе, наверху]: поворот кисти (90 — ладони вперёд, 0 — друг к другу) и рукоять от середины; top — на сколько плечевые суставы ниже рукоятей наверху. Кольца чуть гуляют, каждое по-своему (drift).
 */
export function ringPull(fig, log, { rig: G, turn, x, top, pole, straight = 6, slant = 8, posture, rhythm, levels, gear, still = 0.6 }) {
  const b = new Body(fig, ringGrip(fig, { R: G.R, r: G.r, slant }, log)), S = suspension({ ...G, top: 2 * G.R });
  const spots = (k, t, size = still) => { const d = drift(t, rhythm.total, { waves: 1, size }); return Object.fromEntries(SIDES.map((s) => [s, S.spot(s, { x: lerp(...x, k) + d[s].x, dz: d[s].dz, yaw: 180 + lerp(...turn, k) + d[s].yaw })])); };
  const middle = (P) => P.r.p.clone().add(P.l.p).multiplyScalar(0.5), shoulders = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  /** y — плечи от рукоятей, м; null — высоту задают прямые руки. */
  const place = (k, y, t = 0, { times = 2, iters = 30, size } = {}) => {
    const P = spots(k, t, size), po = pole[0].clone().lerp(pole[1], k);
    let error = 0;
    posture(b, k);
    for (let i = 0; i <= times; i++) {
      if (y !== null) b.shift.y += middle(P).y + y - shoulders().y;
      let d = 0;
      error = 0;
      for (const s of SIDES) {
        const q = P[s].p.clone(), e = b.reach(s, (h, [c = 0]) => [at(h.hold, q.setY(P[s].p.y + c)), along(h.dir, P[s].axis), elbowTo(h, s === 'r' ? po : flip(po), 160), y === null ? (h.a.elbow - straight) * 3 : 0], { extra: y === null ? [[0, -0.4, 0.4]] : [], iters, lim: { hand: [-40, 40] } });
        d += (e.extra[0] ?? 0) / 2; error = Math.max(error, e.error);
      }
      if (y === null) b.shift.y -= d;
      if (i < times) { const c = b.com(), m = middle(P); b.shift.x += m.x - c.x; b.shift.z += m.z - c.z; }
    }
    return { P, error, y: shoulders().y - middle(P).y };
  };
  posture(b, 0);
  for (const s of SIDES) b.aim(s, { u: V(sign(s) * 0.2, 1, 0.05).normalize(), m: (s === 'r' ? pole[0] : flip(pole[0])).clone().negate().setY(0), bend: 8, twist: 0 });
  b.shift.y = G.hang - 0.59 - b.joint('upper_arm_r').y;
  let f;
  for (let i = 0; i < 8; i++) f = place(0, null, 0, { times: 1, iters: 120, size: 0 });
  const low = f.y, tell = () => { const h = b.hand('r'); return `плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, рукоять ${xyz(h.hold)}, стопа ${xyz(b.joint('foot_r'))}, ${b.text()}`; };
  log(`вис: ошибка ${f.error.toFixed(1)}, плечи ниже рукоятей на ${cm(-low)} см, ${tell()}`);
  for (let i = 1; i <= 14; i++) f = place(i / 14, lerp(low, -top, i / 14), 0, { times: 2, iters: 60, size: 0 });
  const bent = b.arm.r.elbow, free = (k) => { const P = place(k, lerp(low, -top, k), 0, { times: 2, iters: 40, size: 0 }).P; return room(b, 'r', P.r, { R: G.R, r: G.r, long: S.len, part: 'forearm|radius|upper_arm|head' }).map((a) => a.join('…')).join(' и '); };
  log(`наверху: ошибка ${f.error.toFixed(1)}, ${tell()}`);
  log(`рука и голова не задевают кольцо и стропу при наклоне, °: ${[1, 0.75, 0.5, 0.25, 0].map((k) => `${k}: ${free(k)}`).join(', ')}`);
  for (let i = 1; i <= 10; i++) place(i / 10, lerp(low, -top, i / 10), 0, { times: 1, iters: 40 });
  const even = (k) => byElbow(k, straight, bent);
  return cycle(b, log, {
    rhythm, levels, gear, grips: 'rl',
    pose: (_, t) => { const k = even(rhythm.at(t).k), { P } = place(k, lerp(low, -top, k), t); return { at: { r: P.r.p, l: P.l.p } }; },
  });
}
export { course, tempo };
