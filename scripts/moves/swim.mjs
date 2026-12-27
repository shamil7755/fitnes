// Плавание: кроль в разном темпе и со снарядами, упражнения на дыхание, доска, бортик, перекат на спину, баттерфляй, комплекс и бег в воде.
import { BREATH, CALM, FAST, LEVEL, Swimmer, V, Z, clock, frac, over, soft } from './lib/swim.mjs';
import { BOARD, HOOK, afloat, buoy, pads } from './lib/swim-gear.mjs';
import { back, breast, fly, relay } from './lib/swim-styles.mjs';
import { stand } from './lib/base.mjs';
import { RUN, gait } from './lib/gait.mjs';
import { lerp } from './lib/kit.mjs';

const STROKE = { latissimus_dorsi: 1, front_deltoids: 0.8, deltoid_lateral: 0.8, back_deltoids: 0.8, chest: 0.8, triceps: 0.6, teres: 0.6, abs: 0.4, obliques: 0.4, gluteal: 0.45, quadriceps: 0.45, hamstring: 0.4, calves: 0.3 };

/** Кроль по кругу: hand — часы правой руки [[секунда, доля], …] на один цикл period, левая — на полцикла позже; cycles — циклов в повторе, from — с какой секунды показ, breaths — на каких циклах вдох: { r: [0], l: [1] }. */
function laps(S, { period, cycles = 1, keys, from = 0, breaths = { r: [0] }, beats = 3, legs = {}, style = CALM, up, tracks, blow, ...rest }) {
  const own = keys ? clock(keys, period, 1) : (t) => t / period, total = period * cycles; // пузыри — пока лицо не повёрнуто за вдохом
  const air = (t) => ['r', 'l'].reduce((sum, s) => { const g = own(t + (s === 'r' ? 0 : period / 2)), k = ((Math.floor(g) % cycles) + cycles) % cycles; return sum + (breaths[s]?.includes(k) ? (s === 'r' ? 1 : -1) * Math.max(0, BREATH(frac(g))) : 0); }, 0);
  return S.film({
    total, ...rest, tracks, ...(blow ? { blow: { when: (t) => (Math.abs(air(t + from)) < 0.25 ? blow : 0) } } : {}),
    pose(t0) { const t = t0 + from; if (beats) S.kick((beats * t) / period, legs); else S.b.leg = legs(own(t)); S.crawl({ g: { r: own(t), l: own(t + period / 2) }, air: air(t), style, up }); },
  });
}

/**
 * Боббинг: pose(k, t) ставит тело, k — 0 под водой, 1 — лицо над водой. out, up, breath — сколько секунд длятся выдох, подъём и вдох, остальное — погружение;
 * from — сколько секунд выдоха уже прошло в начале показа.
 */
function bob(S, { total, out, up, breath, from = 1.2, level, blow, pose, levels, width = 1.9, z = 0.1 }) {
  const down = total - out - up - breath, k = (t) => soft((t - out) / up) - soft((t - total + down) / down), own = (t) => (((t + from) % total) + total) % total;
  return S.film({
    total, speed: 0, water: { level, length: width, width, z, loop: 1.4 }, levels, pose: (t) => pose(k(own(t)), own(t)),
    phases: [{ id: 'hold', dur: out - from }, { id: 'up', dur: up }, { id: 'in', dur: breath }, { id: 'down', dur: down }, { id: 'hold', dur: from }],
    blow: { when: (t) => (own(t) > 0.1 && own(t) < out - 0.35 ? blow : 0), wide: 0.045, ahead: 0.085, spread: 0.024 },
  });
}
const BREATHING = { abs: 1, obliques: 0.6, intercostals: 0.5 };

export const moves = {
  // Стоя по грудь в воде: присесть под воду на долгий выдох, встать, вдохнуть
  'n1612': (fig, log) => {
    const S = new Swimmer(fig, log, { hand: { spread: 2, curl: [4, 8, 6] } }), total = 6, out = 3.5, up = 0.75;
    return bob(S, {
      total, out, up, breath: 0.9, level: 1.27, blow: 0.85, levels: BREATHING,
      pose(k, t) {
        const { b } = S, press = soft((t - out) / 0.5) - soft((t - out - 0.5) / 1.1), float = Math.sin((2 * Math.PI * 2 * t) / total);
        stand(b, { feet: { x: 0.15, z: 0, yaw: 14 }, hip: lerp(0.53, 0.82, k) + 0.004 * float * (1 - k), lean: lerp(24, 4, k), spine: lerp(1.5, 0, k), neck: lerp(4, -2, k) });
        S.arm('r', { P: V(-0.5, lerp(1.05, 1.13, k) - 0.12 * press, b.joint('upper_arm_r').z + 0.22 + 0.02 * float), pole: V(-0.5, -0.5, -0.8), face: V(-0.1, -1, 0.05) });
        b.mirror('r', ['arm']);
      },
    });
  },

  // Там, где до дна не достать: медленнее, ноги висят и мягко работают, руки опираются о воду
  'n1616': (fig, log) => {
    const S = new Swimmer(fig, log, { hand: { spread: 2, curl: [6, 12, 8] } }), total = 8.4, out = 4.3, up = 1.4;
    return bob(S, {
      total, out, up, breath: 1.3, from: 1.5, level: 2.16, blow: 0.6, levels: BREATHING,
      pose(k, t) {
        const { b } = S, slow = soft(t / out) - soft((t - out) / up), high = lerp(1.27, 1.57, k) - 0.05 * slow;
        b.pitch = lerp(11, 3, k); b.spine = { flexion: lerp(1.3, 0, k) }; b.neck = { flexion: lerp(4, -3, k) };
        S.kick((4 * t) / total, { thigh: [13, 12], knee: [27, 14], out: 4, turn: -7, point: 24 });
        b.hipsAt(V(0, high, 0));
        const a = b.joint('upper_arm_r'), up1 = 1 - soft((t - out) / 1.2) + soft((t - out - 1.2) / (total - out - 1.2)), w = lerp(24, 74, up1) * Math.PI / 180;
        S.arm('r', { P: V(a.x - 0.46 * Math.sin(w), a.y - 0.46 * Math.cos(w), a.z + lerp(0.12, 0.2, up1)), pole: V(-0.3, -0.35, -1), face: V(0.15, -1, 0.05) });
        b.mirror('r', ['arm']);
      },
    });
  },

  // Бег по дну бассейна: корпус прямо, колени высоко, руки под водой. Вода держит тело, поэтому оно взлетает и опускается медленнее, чем на суше:
  // шаг рассчитан как быстрый и показан растянутым во времени
  'n101008': (fig, log) => {
    const period = 0.8, total = 1.4, fps = 30, arm = (f) => Math.cos(2 * Math.PI * (f - 0.27)), { frames, extra } = gait(fig, log, {
      ...RUN, speed: 1.75, period, duty: 0.44, fps: (total * fps) / period, from: 0.7, blend: [0.14, 0.2],
      foot: { ...RUN.foot, land: 0, flat: 0.05, rise: 0.17, off: 54 },
      pelvis: { tilt: 3, turn: [6, -0.12], list: [3.5, 0.14], sway: 0.012 },
      start: { height: 0.845, dip: 0.025, gain: 0.008, ahead: 0.2, drift: 0.003 },
      weights: { ankle: 0.25, land: 2, thigh: 1 },
      trunk: { ...RUN.trunk, turn: [-8, -0.18], look: 2 },
      arms: (f) => ({ flexion: -10 + 28 * arm(f), abduction: 13, rotation: -16, elbow: 84 + 8 * arm(f), supination: -80, hand: 0, deviation: 0, protraction: 5 * arm(f), elevation: -2 }),
      curves: {
        knee: [[0, 28], [0.06, 29], [0.12, 32], [0.2, 32], [0.28, 27], [0.36, 21], [0.44, 21], [0.5, 40], [0.55, 60], [0.6, 77], [0.66, 91], [0.72, 95], [0.78, 86], [0.84, 64], [0.9, 39], [0.95, 26]],
        thigh: [[0, 22], [0.06, 20], [0.12, 14], [0.2, 5], [0.28, -4], [0.36, -12], [0.44, -16], [0.5, -10], [0.55, 4], [0.6, 22], [0.66, 43], [0.72, 57], [0.78, 60], [0.84, 50], [0.9, 35], [0.95, 25]],
        ankle: [[0, 2], [0.06, 8], [0.14, 15], [0.22, 15], [0.32, 6], [0.44, -16], [0.5, -20], [0.58, -15], [0.68, -8], [0.8, -2], [0.92, 1]],
      },
      levels: { quadriceps: 1, hamstring: 0.9, gluteal: 0.6, calves: 0.5, iliacus: 0.5, psoas_major: 0.5, abs: 0.4 },
      gear: (loop) => [{ kind: 'water', level: 1.25, length: 2.1, width: 1.6, loop, z: 0.05 }],
    });
    return { frames: frames.map((f, i) => ({ ...f, t: i / fps })), tempo: { total, phases: [{ id: 'hold', from: 0, to: total }], u: () => 1 }, extra: { ...extra, fps } };
  },

  // Быстрый, но не предельный темп: вдох на каждый третий гребок — то вправо, то влево
  'n1693': (fig, log) => laps(new Swimmer(fig, log), {
    period: 1.8, cycles: 3, from: 1.26, breaths: { r: [0], l: [2] }, speed: 1.5, legs: { thigh: [6, 10], knee: [14, 13] },
    levels: { ...STROKE, gluteal: 0.5, quadriceps: 0.5 },
  }),

  // Спринт: частый гребок с почти прямым проносом, сильные ноги, один вдох на три цикла
  'n1096': (fig, log) => laps(new Swimmer(fig, log), {
    period: 1.2, cycles: 3, fps: 40, from: 0.94, breaths: { r: [1] }, speed: 1.9, style: FAST, legs: { thigh: [6, 12], knee: [16, 16] },
    levels: { ...STROKE, quadriceps: 0.6, gluteal: 0.6, hamstring: 0.45, calves: 0.35 },
  }),

  // Заминка: длинное скольжение после каждого гребка, ноги едва шевелятся
  'n1617': (fig, log) => laps(new Swimmer(fig, log), {
    period: 4.8, keys: [[0, 0], [0.45, 0.075], [1.5, 0.13], [2.2, 0.36], [2.8, 0.58], [3.1, 0.64]], from: 2.8, speed: 0.75, legs: { thigh: [5, 6], knee: [10, 7] },
    levels: { ...STROKE, latissimus_dorsi: 0.9, abs: 0.6, gluteal: 0.6, triceps: 0.7 },
  }),

  // Ровный выдох в воду: пузыри идут всё время, пока лицо в воде
  'n1690': (fig, log) => laps(new Swimmer(fig, log), {
    period: 3.2, keys: [[0, 0], [0.45, 0.12], [1.15, 0.33], [1.9, 0.58], [2.15, 0.64]], from: 0.5, speed: 0.95, legs: { thigh: [5, 7], knee: [11, 8] },
    blow: 0.9, phases: [{ id: 'hold', dur: 1.2 }, { id: 'in', dur: 1 }, { id: 'hold', dur: 1 }],
    levels: STROKE,
  }),

  // Колобашка между бёдрами: ноги лежат неподвижно, гребут только руки
  'n100953': (fig, log) => {
    const S = new Swimmer(fig, log), B = buoy(S);
    const legs = () => Object.fromEntries(['r', 'l'].map((s) => [s, { thigh: { flexion: 1, abduction: 6, rotation: -6 }, shin: { flexion: 5 }, foot: { dorsiflexion: -40, inversion: 4 }, toes: { extension: -8 } }]));
    return laps(S, { period: 2.6, from: 0.7, beats: 0, legs, speed: 1, style: { ...CALM, hips: 26, chest: 34 }, gear: [B.gear], tracks: (t, b) => B.tracks(b), levels: { ...STROKE, gluteal: 0.2, quadriceps: 0.2, hamstring: 0.2, calves: 0.15, abductors: 0.3, abs: 0.45 } });
  },

  // Лопатки на ладонях: захват воды медленнее и заметнее обычного
  'n100955': (fig, log) => {
    const S = new Swimmer(fig, log, { hand: { spread: 2, curl: [0, 0, 0] } }), P = pads(S);
    return laps(S, { period: 3, keys: [[0, 0], [0.4, 0.11], [1.1, 0.3], [1.75, 0.58], [1.98, 0.64]], from: 2.5, speed: 1.15, gear: [P.gear], tracks: (t, b) => P.tracks(b), levels: STROKE });
  },

  // Доска под вытянутыми руками, лицо в воде; на вдох голова поднимается вперёд
  'n1611': (fig, log) => {
    const S = new Swimmer(fig, log, { hand: HOOK }), total = 5.4, air = over(total, [[0, 0], [2.9, 0], [3.35, 0.75], [3.7, 1], [4.1, 0.85], [4.6, 0.1], [4.95, 0]]);
    let board;
    return S.film({
      total, speed: 0.8, gear: [BOARD], tracks: () => ({ swimboard: board.track }), blow: { when: (t) => (air(t) < 0.03 ? 0.85 : 0) },
      phases: [{ id: 'hold', dur: 3 }, { id: 'in', dur: 1.4 }, { id: 'hold', dur: 1 }],
      levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.8, calves: 0.6, iliacus: 0.6, psoas_major: 0.6, abs: 0.8, lower_back: 0.35 },
      pose(t) {
        const k = Math.max(0, air(t));
        S.kick(t / 0.6, { thigh: [8, 10], knee: [9, 8] });
        S.lie({ pitch: 85 - 4 * k, spine: { flexion: -2 * k }, neck: { flexion: -5 - 12 * k }, up: 0.005 - 0.015 * k });
        board = afloat(V(0, LEVEL + 0.02, 1.215), 15 - 6 * k);
        for (const s of ['r', 'l']) S.palmOn(s, { p: board.under(-0.075), n: board.n, dir: board.along, pole: V(-1, -0.25, 0), girdle: { elevation: 12, protraction: 6 } });
      },
    });
  },

  // На боку: нижняя рука вытянута вперёд с доской, верхняя лежит на бедре; голова смотрит на дно и поворачивается вверх за вдохом
  'n1614': (fig, log) => {
    const S = new Swimmer(fig, log, { hand: HOOK }), total = 5.4, air = over(total, [[0, 0], [2.7, 0], [3.2, 0.8], [3.6, 1], [4.1, 0.95], [4.7, 0.12], [5.05, 0]]), turn = 58;
    let board;
    return S.film({
      total, speed: 0.8, gear: [BOARD], tracks: () => ({ swimboard: board.track }), blow: { when: (t) => (air(t) < 0.03 ? 0.85 : 0) },
      phases: [{ id: 'hold', dur: 2.8 }, { id: 'in', dur: 1.7 }, { id: 'hold', dur: 0.9 }],
      levels: { gluteal: 1, quadriceps: 0.9, hamstring: 0.8, front_deltoids: 0.8, deltoid_lateral: 0.8, back_deltoids: 0.8, obliques: 0.5, abs: 0.5, calves: 0.4, neck: 0.4, latissimus_dorsi: 0.35 },
      pose(t) {
        const k = Math.max(0, air(t)), b = S.b;
        S.kick(t / 0.6, { thigh: [5, 11], knee: [10, 9] });
        S.lie({ pitch: 83, turn, neck: { flexion: -4, rotation: (-(turn - 8) + k * (turn + 38)) / 3, side_bend: 3 + 3 * k } });
        board = afloat(V(-0.1, LEVEL + 0.02, 1.215), 17);
        S.palmOn('r', { p: board.under(0), n: board.n, dir: Z, pole: V(-0.6, -1, 0), girdle: { elevation: 14, protraction: 4 } });
        S.arm('l', { P: V(-0.2, S.axis + 0.005, -0.025), pole: V(-0.7, 0.7, 0), face: V(1, -0.15, 0), girdle: { elevation: -3 } });
      },
    });
  },

  // Баттерфляй: обе руки вместе, волна от груди к стопам, два удара ногами за гребок
  'n100959': (fig, log) => {
    const S = new Swimmer(fig, log), period = 2, own = clock([[0, 0], [0.38, 0.13], [0.78, 0.34], [1.22, 0.58], [1.36, 0.65]], period, 1), from = 1.52;
    return S.film({
      total: period, speed: 1.4, pose: (t) => fly(S, own(t + from)),
      levels: { latissimus_dorsi: 1, front_deltoids: 0.8, deltoid_lateral: 0.9, back_deltoids: 0.8, abs: 0.9, chest: 0.6, triceps: 0.6, teres: 0.6, lower_back: 0.5, gluteal: 0.5, quadriceps: 0.45, hamstring: 0.4, obliques: 0.35, calves: 0.3 },
    });
  },

  // Несколько гребков кролем, потом перекат на спину на два-три спокойных вдоха: левая рука вытянута за головой, правая у бедра
  'n1615': (fig, log) => {
    const S = new Swimmer(fig, log), total = 11.2, side = V(-0.225, S.axis - 0.02, 0.0);
    const own = clock([[0, 0.58], [4.55, 0.58], [5.05, 0.66], [5.65, 0.9], [9.35, 2.44], [9.75, 2.55], [10.05, 2.58]], total, 2), over180 = over(total, [[0, 1], [4.0, 1], [4.6, 0.62], [5.2, 0.02], [5.5, 0], [9.5, 0], [9.85, 0.04], [10.4, 0.6], [11, 1]]);
    const breath = over(total, [[0, 0], [0.9, 1], [2.1, 0], [3, 1], [4.1, 0], [5, 0], [10.4, 0]]);
    return S.film({
      total, speed: 0.8, blow: { when: (t) => (t > 5.3 && t < 9.55 ? 0.85 : 0) },
      phases: [{ id: 'hold', dur: 4.2 }, { id: 'turn', dur: 1 }, { id: 'pull', dur: 4.6 }, { id: 'roll', dur: 1.4 }],
      levels: { ...STROKE, abs: 0.9, obliques: 0.6 },
      pose(t) {
        const k = Math.min(1, Math.max(0, over180(t))), g = own(t), air = breath(t) * k;
        S.kick((t * 14) / total, { thigh: [6 - 5 * k, 9 - k], knee: [13, 11] });
        S.crawl({ g: { r: g, l: g + 0.5 }, turn: -180 * k, size: 1 - k, up: 0.004 * air, rest: { r: [k, { P: side, pole: V(-0.8, 0.6, 0), face: V(1, 0, 0) }] } });
        S.b.spine.flexion = -0.5 * air;
      },
    });
  },

  // Комплекс: баттерфляй, на спине, брасс, кроль — одно за другим; между ними скольжение с вытянутыми руками
  'n100960': (fig, log) => {
    const total = 17.6, A = new Swimmer(fig, log), B = new Swimmer(fig, log), C = new Swimmer(fig, log), D = new Swimmer(fig, log), swell = (x, from, to, a = 0.6) => Math.max(0, Math.min(1, (x - from) / a, (to - x) / a));
    // часы каждого стиля: в начале и в конце руки вытянуты вперёд
    const f1 = clock([[0, 0.05], [0.55, 0.075], [0.95, 0.2], [1.3, 0.38], [1.62, 0.57], [1.76, 0.64], [2.3, 0.97], [2.65, 1.1], [3.0, 1.33], [3.4, 1.57], [3.54, 1.64], [4.08, 1.97], [4.4, 2.045], [5.1, 2.05]], 5.2, 2);
    const r2 = clock([[0, 0.03], [0.7, 0.05], [1.1, 0.2], [2.7, 1.0], [4.4, 1.85], [4.85, 2.02], [5.6, 2.03]], 5.7, 2), l2 = clock([[0, 0.03], [1.7, 0.05], [2.15, 0.22], [3.75, 1.0], [4.3, 1.02], [5.6, 1.03]], 5.7, 1);
    const f3 = clock([[0, 0.02], [0.6, 0.08], [1.55, 0.46], [2.35, 0.84], [2.95, 1.08], [3.9, 1.46], [4.7, 1.84], [5.4, 1.97], [5.7, 2.0]], 5.8, 2);
    const r4 = clock([[0, 0.05], [0.5, 0.08], [0.95, 0.28], [2.35, 1.05], [3.5, 1.7], [4.0, 2.0], [4.3, 2.05], [4.9, 2.06]], 5, 2), l4 = clock([[0, 0.05], [1.35, 0.08], [1.8, 0.28], [3.15, 1.0], [3.5, 1.05], [4.9, 1.06]], 5, 1);
    return relay(fig, log, {
      total, fps: 25, speed: 1.3, start: 1.6,
      parts: [
        { S: A, from: -0.52, to: 4.68, pose: (x) => fly(A, f1(x), swell(x, 0.2, 5, 0.5)) },
        { S: B, from: 3.8, to: 9.4, pose: (x) => back(B, { r: r2(x), l: l2(x) }, x * 1.4, swell(x, 0.3, 5.3)), roll: -180 },
        { S: C, from: 8.52, to: 14.12, pose: (x) => breast(C, f3(x)), roll: -180 },
        { S: D, from: 13.32, to: 18.04, pose: (x) => { const a = swell(x, 0.3, 4.4); D.kick(x * 1.6, { thigh: [6, 10 * a], knee: [6 + 7 * a, 11 * a] }); D.crawl({ g: { r: r4(x), l: l4(x) }, air: BREATH(frac(r4(x))) * (r4(x) < 1 ? 1 : 0), size: 1 }); } },
      ],
      phases: [{ id: 'hold', dur: 4.25 }, { id: 'back', dur: 4.7 }, { id: 'breast', dur: 4.75 }, { id: 'free', dur: 3.9 }],
      levels: { latissimus_dorsi: 1, front_deltoids: 0.9, deltoid_lateral: 0.9, back_deltoids: 0.9, chest: 0.6, triceps: 0.6, teres: 0.6, abs: 0.5, gluteal: 0.5, quadriceps: 0.5, abductors: 0.45, hamstring: 0.4, lower_back: 0.35, obliques: 0.35, calves: 0.3 },
    });
  },

  // У бортика: левая рука держится за край, правая вдоль тела; голова поворачивается вправо вместе с плечом
  'n1613': (fig, log) => {
    const S = new Swimmer(fig, log, { hand: { spread: 2, curl: [0, 2, 1] } }), total = 4.9, air = over(total, [[0, 0], [2.5, 0], [2.95, 0.8], [3.3, 1], [3.7, 0.9], [4.2, 0.1], [4.55, 0]]), top = LEVEL + 0.05, edge = 1.06;
    return S.film({
      total, speed: 0, water: { length: 2.75, z: edge + 0.33 - 1.375 }, gear: [{ kind: 'swimwall', z: edge, top, x: [-0.62, 0.62], deep: 0.36 }], blow: { when: (t) => (air(t) < 0.03 ? 0.85 : 0) },
      phases: [{ id: 'hold', dur: 2.6 }, { id: 'in', dur: 1.5 }, { id: 'hold', dur: 0.8 }],
      levels: { ...BREATHING, neck: 0.6 },
      pose(t) {
        const k = Math.max(0, air(t)), b = S.b, turn = -4 - 18 * k;
        S.kick(t / 0.7, { thigh: [4, 8], knee: [11, 9] });
        S.lie({ pitch: 84, turn, neck: { flexion: -5, rotation: (-turn - k * (100 + turn)) / 3, side_bend: -5 * k } });
        S.palmOn('l', { p: V(-0.15, top + 0.002, edge - 0.004), dir: V(0.06, 0, 1), pole: V(-1, -0.4, 0), girdle: { elevation: 12, protraction: 4 } });
        if (!S.ready.r) { b.setArm('r', { flexion: 2, abduction: 3, rotation: 4, elbow: 9, supination: -92, hand: 4, protraction: 0, elevation: -2 }); S.ready.r = true; }
      },
    });
  },
};
