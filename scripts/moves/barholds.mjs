// Висы, удержания и леверы на турнике.
import { V, lerp, tempo } from './lib/kit.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER, UNDER, legs } from './lib/hang.mjs';
import { HOLD, holdUp, offFeet, throughKeys } from './lib/barholds.mjs';

/** Перекладина на стойке: высота оси, радиус. */
const BAR = { height: 2.32, r: 0.0155 };
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.45, biceps_brachii_long: 0.5, biceps_brachii_short: 0.5, brachialis: 0.45, forearm: 0.3 };
const BICEPS = { biceps_brachii_long: 0.85, biceps_brachii_short: 0.85, brachialis: 0.7 };
const held = (fig, slant, log, r = BAR.r) => ({ ...gripFor(fig, r, slant, log), slant });
/** Верх подтягивания: корпус чуть отклонён назад, грудь поднята, лопатки вниз и вместе, лицо смотрит вперёд; ноги вместе и чуть впереди — так центр тяжести под перекладиной. */
const PULL = { lean: [1, -7], spine: [[0, 0], [0, -1], [-1, -2], [-1, -3], [0, -2]], neck: [[-1, 3], [-1, 3], [-1, 3]], protraction: [4, -13], elevation: [6, -9], pole: [V(-1, 0, 0.25), V(-0.55, -1, 0.1)] };
const calm = (thigh, knee = 6) => (b, k) => legs(b, { thigh: lerp(2, thigh, k), spread: 0.6, knee: lerp(8, knee, k), foot: lerp(-30, -36, k) });
const RIG = [{ kind: 'highbar', ...BAR }];

/** Леверы: перекладина ниже, чтобы тело было крупнее в кадре; r — радиус, height — ось. */
const low = (height) => ({ height, r: BAR.r }), rig = (height) => [{ kind: 'highbar', ...low(height) }], OUT = V(-1, 0, 0);
/** Вис перед леверами (колени согнуты: перекладина невысоко), колени у груди и прямое тело вровень с полом, лицом вверх. */
const HANG = { pitch: -4, spine: [1, 0, -1, -1, 0], neck: [1, 1, 1], pro: 0, up: -4, thigh: 36, knee: 102, foot: -30, spread: 1, turn: 2, elbow: 4, pole: V(-1, 0, 0.1) };
const TUCKED = { pitch: -84, spine: [4, 4, 3, 2, 1], neck: [3, 4, 4], pro: -2, up: -9, thigh: 108, knee: 120, foot: -30, spread: 1, turn: 6, elbow: 4, pole: OUT };
const FLAT = { pitch: -90, spine: [1, 1, 0, 0, 0], neck: [3, 4, 4], pro: -2, up: -10, thigh: 1, knee: 2, foot: -44, spread: 0.3, turn: 0, elbow: 4, pole: OUT };

export const moves = {
  // ---------- вис ----------
  // Локти прямые, плечи опущены от ушей и стоят; потом расслабленный вис — видно, чем он отличается, — и снова плечи вниз
  'n1688': (fig, log) => throughKeys(fig, log, {
    hold: held(fig, 15, log), P: V(-0.26, BAR.height, 0), rhythm: HOLD({ hold: 5, down: 1.4, touch: 0.6, up: 1.2 }), depth: 0.9, n: 10,
    keys: [
      { k: 0, pitch: 1, spine: [0, 0, 0, 0, 1], neck: [2, 2, 2], pro: 6, up: 15, thigh: 2, knee: 8, elbow: 4, pole: V(-1, 0, 0.25) },
      { k: 1, pitch: -3, spine: [0, 0, -1, -2, -2], neck: [0, 0, 0], pro: -5, up: -12, thigh: -1, knee: 5, elbow: 4, pole: V(-1, 0, 0.25) },
    ],
    levels: { forearm: 1, latissimus_dorsi: 0.6, trapezius_lower: 0.6, trapezius_middle: 0.4, teres_major: 0.35, rhomboids: 0.35 }, gear: RIG,
  }),

  // Локти прямые, а угол между руками и корпусом уменьшается почти до прямого: грудь идёт к перекладине, спина прогибается
  'n1629': (fig, log) => throughKeys(fig, log, {
    hold: held(fig, 15, log), P: V(-0.28, BAR.height, 0), rhythm: HOLD({ hold: 4.5, down: 2.2, touch: 0.5, up: 2.4 }), depth: 0.9, n: 16,
    keys: [
      { k: 0, pitch: -2, spine: [0, 0, -1, -2, -1], neck: [0, 0, 0], pro: -2, up: -8, thigh: 0, knee: 8, elbow: 4, pole: V(-1, 0, 0.2) },
      { k: 1, pitch: -24, spine: [-7, -8, -9, -9, -8], neck: [-4, -5, -5], pro: -18, up: -13, thigh: -14, knee: 58, elbow: 4, pole: V(-1, 0, 0.2) },
    ],
    levels: { latissimus_dorsi: 1, trapezius_lower: 0.9, trapezius_middle: 0.8, rhomboids: 0.6, teres_major: 0.6, deltoid_posterior: 0.5, forearm: 0.3, erector_spinae: 0.3 }, gear: RIG,
  }),

  // ---------- удержания в подтягивании ----------
  // Подбородок над перекладиной, хват сверху
  'n1154': (fig, log) => holdUp(fig, log, {
    ...PULL, hold: held(fig, 15, log), bar: BAR.height, half: 0.28, axis: OVER, top: 0.08, leg: calm(10), rhythm: HOLD(), levels: LATS, gear: () => RIG,
  }),

  // То же хватом снизу: ладони к себе, локти перед корпусом
  'n1227': (fig, log) => holdUp(fig, log, {
    ...PULL, hold: held(fig, 16, log), bar: BAR.height, half: 0.19, axis: UNDER, protraction: [6, -8], pole: [V(-0.1, 0, 1), V(-0.1, -1, 0.35)], top: 0.085, leg: calm(10), rhythm: HOLD(), levels: { ...LATS, ...BICEPS }, gear: () => RIG,
  }),

  // Остановка на полпути: локти согнуты под прямым углом
  'n1367': (fig, log) => holdUp(fig, log, {
    ...PULL, hold: held(fig, 15, log), bar: BAR.height, half: 0.33, axis: OVER, lean: [1, -4], neck: [[-1, 2], [-1, 2], [-1, 2]], protraction: [4, -9], pole: [V(-1, 0, 0.25), V(-0.8, -0.5, 0.6)], top: 0.33, leg: calm(5, 8), rhythm: HOLD({ down: 1.6, up: 1.4 }), levels: LATS, gear: () => RIG,
  }),

  // Опора помогает занять верхнее положение: ноги сгибаются и сходят с тумбы, тело остаётся на руках
  'n1703': (fig, log) => {
    const H = 1.98, TOP = 0.55, pole = V(-0.55, -1, 0.1);
    return offFeet(fig, log, {
      hold: held(fig, 15, log), hand: { p: V(-0.28, H, 0), axis: OVER, pole: () => pole }, y: (u) => H - lerp(0.075, 0.08, u), bar: H,
      posture: (b, { u, a = 0 }) => {
        b.pitch = lerp(-6, -8, u); b.spine = { flexion: [0, -1, -2 - a, -3 - a, -2 - a] }; b.neck = { flexion: 3 + a };
        for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(-9, -13, u), elevation: lerp(-2, -9, u) + 1.5 * a });
      },
      stand: { x: 0.1, z: -0.04, yaw: 6, floor: TOP }, free: { thigh: 33, knee: 100, spread: 1.5 },
      rhythm: HOLD({ hold: 4.6, down: 1.5, touch: 0.8, up: 1.5 }), levels: LATS, gear: [{ kind: 'highbar', height: H, r: BAR.r }, { kind: 'stepbox', top: TOP, width: 0.62, depth: 0.42, at: [0, 0] }],
    });
  },

  // Два полотенца через перекладину: колени согнуты, тело на прямых руках; отдых — стопы на полу
  'n1704': (fig, log) => {
    const H = 2.35, G = { kind: 'putowels', x: 0.19, height: H, bar: BAR.r, r: 0.018, wide: 0.08, tail: 0.15 };
    return offFeet(fig, log, {
      hold: held(fig, -32, log, G.r), hand: { p: V(-0.2, H - 0.36, 0), axis: V(0, -1, 0), tight: 2.5, look: 2, face: () => V(1, 0, 0), pole: () => V(-1, 0, 0.2) },
      posture: (b, { u, a = 0 }) => {
        b.pitch = lerp(1, -2, u); b.spine = { flexion: [0, 0, -1 - a, -1 - a, -1 - a] }; b.neck = { flexion: 1 + a };
        for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(4, -3, u), elevation: lerp(8, -8, u) + 1.5 * a });
      },
      stand: { x: 0.1, z: -0.04, yaw: 6, floor: 0 }, free: { thigh: 14, knee: 84, spread: 1.5 },
      rhythm: HOLD({ hold: 4.8, down: 1.4, touch: 0.8, up: 1.4 }), grips: 'r',
      levels: { forearm: 1, latissimus_dorsi: 0.6, teres_major: 0.35, trapezius_lower: 0.35, brachialis: 0.2 }, gear: [{ kind: 'highbar', height: H, r: BAR.r }, G],
    });
  },

  // ---------- леверы ----------
  // Передний вис: через группировку в прямую линию, лицом вверх
  'n1211': (fig, log) => throughKeys(fig, log, {
    hold: held(fig, 14, log), P: V(-0.25, 1.82, 0), rhythm: HOLD({ hold: 4.2, down: 2.6, touch: 0.6, up: 2.8 }), depth: 0.7,
    keys: [{ k: 0, ...HANG }, { k: 0.3, ...HANG, pitch: -30, spine: [3, 3, 2, 1, 0], neck: [1, 1, 1], up: -7, thigh: 84, knee: 112, foot: -30, turn: 4 }, { k: 0.62, ...TUCKED }, { k: 1, ...FLAT }],
    levels: { latissimus_dorsi: 1, rectus_abdominis: 0.9, teres_major: 0.7, deltoid_posterior: 0.5, trapezius_lower: 0.5, trapezius_middle: 0.4, obliques: 0.35, triceps_long: 0.3, gluteus_maximus: 0.3, forearm: 0.3 }, gear: rig(1.82),
  }),

  // Подтягивание в леверe: тело всё время вровень с полом, локти идут вниз, перекладина приходит к низу живота
  'n1214': (fig, log) => throughKeys(fig, log, {
    hold: held(fig, 14, log), P: V(-0.27, 1.56, 0), rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.4 }]), n: 16,
    lead: [HANG, { ...TUCKED }],
    keys: [{ k: 0, ...FLAT, y: null }, { k: 0.5, ...FLAT, pro: -8, y: -0.32, pole: V(-0.85, -0.6, 0.05) }, { k: 1, ...FLAT, pro: -14, up: -9, y: -0.165, pole: V(-0.7, -1, 0.1) }],
    levels: { latissimus_dorsi: 1, rectus_abdominis: 0.9, teres_major: 0.8, deltoid_posterior: 0.55, trapezius_middle: 0.5, trapezius_lower: 0.5, rhomboids: 0.5, biceps: 0.5, brachialis: 0.45, obliques: 0.35, forearm: 0.3 }, gear: rig(1.56),
  }),

  // Из верхней точки подтягивания плечи уходят назад, тело ложится вровень с полом; потом обратно к перекладине
  'n1213': (fig, log) => throughKeys(fig, log, {
    hold: held(fig, 15, log), P: V(-0.28, 1.78, 0), rhythm: tempo([{ id: 'touch', dur: 1.1 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }]),
    lead: [HANG, { ...TUCKED }],
    keys: [
      { k: 0, ...FLAT, y: null },
      { k: 0.35, ...FLAT, pitch: -66, spine: [1, 0, 0, -1, -1], neck: [2, 3, 3], pro: -8, up: -9, y: -0.3, pole: V(-0.8, -1, 0) },
      { k: 0.7, ...FLAT, pitch: -34, spine: [0, -1, -1, -2, -1], neck: [2, 3, 3], pro: -12, up: -9, thigh: 4, y: -0.18, pole: V(-0.7, -1, 0.05) },
      { k: 1, ...FLAT, pitch: -7, spine: [0, -1, -2, -3, -2], neck: [3, 3, 3], pro: -13, up: -9, thigh: 9, knee: 5, foot: -36, y: -0.08, pole: V(-0.55, -1, 0.1) },
    ],
    levels: { latissimus_dorsi: 1, rectus_abdominis: 0.85, teres_major: 0.8, deltoid_posterior: 0.5, trapezius_middle: 0.5, trapezius_lower: 0.5, rhomboids: 0.45, biceps: 0.55, brachialis: 0.5, obliques: 0.35, forearm: 0.3 }, gear: rig(1.78),
  }),
};
