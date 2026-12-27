// Отжимания и упоры на петлях, кольцах, брусьях: подвес, перекладина, стул и скамьи, тренажёр, катящиеся грифы.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { gripFor } from './lib/grip.mjs';
import { RING, ringGrip } from './lib/hanglegs-ring.mjs';
import { track } from './lib/muscleup.mjs';
import { breath, dipOn, drift, holdOn, pair, pressOn, standHold, still, suspension } from './lib/pushrings.mjs';
import { edgeDip, onHeels, onSoles } from './lib/pushrings-bench.mjs';
import { leanBar, leanOn, square } from './lib/pushrings-lean.mjs';
import { leverDip } from './lib/pushrings-lever.mjs';
import { rollOn } from './lib/pushrings-roll.mjs';
import { taps } from './lib/pushrings-taps.mjs';
import { mat } from './lib/pushups.mjs';
import { SITTING } from './pec-deck.mjs';

const BAR = 0.019, TUBE = 0.016; // перекладина и мягкая рукоять петель — радиусы, м
const HOOP = { R: RING.R, r: RING.r }, YOKE = { yoke: 0.2, half: 0.071 }; // мимо чего проходит рука: кольцо, треугольник лямок
const BEHIND = { triceps: 1, pectoralis_major_sternocostal: 0.35, pectoralis_major_abdominal: 0.35, deltoid_anterior: 0.45 }; // руки за спиной
const DIP = { triceps: 1, pectoralis_major_abdominal: 0.6, pectoralis_major_sternocostal: 0.6, deltoid_anterior: 0.45, abs: 0.25 };
/** Наклон кольца по ходу: внизу a, посередине m, вверху c — рука проходит мимо него, а не сквозь. */
const bump = (a, m, c) => (u) => a + (4 * m - 3 * a - c) * u + (2 * a + 2 * c - 4 * m) * u * u;
/** Повтор показывается с нижней точки. */
const RISE = tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }]);
/** Перекладина на двух стойках: стропы висят на ней, вокруг человека пусто. */
const frame = ({ bar, z }, half = 0.68) => ({ kind: 'lowbar', height: bar, z, half, r: BAR });
const hung = (o) => suspension({ top: 2 * RING.R, ...o });
const rings = ({ bar, half, z }) => ({ kind: 'dipringpair', bar, barR: BAR, z, half, ...RING });
const straps = ({ bar, half, z }) => ({ kind: 'swingstraps', bar, barR: BAR, z, half, r: TUBE });

export const moves = {
  // ---------- подвес: тело между стропами ----------
  // Кольца: колени согнуты, вверху кольца развёрнуты наружу
  'n605': (fig, log) => {
    const rig = hung({ bar: 2.12, half: 0.335, hang: 1.0 }), T = RISE.total, tilt = bump(8, 15, 13);
    const pose = track([
      { k: 0, pitch: 28, spine: [1, 1, 1, 0, 0], neck: [-4, -4, -4], pro: -10, up: 4, thigh: 8, knee: 68, spread: 1.5, foot: -28 },
      { k: 1, pitch: 9, spine: [1, 1, 1, 0, 0], neck: [-1, -1, -1], pro: 3, up: -9, thigh: 2, knee: 64, spread: 1.5, foot: -28 },
    ]);
    return dipOn(fig, log, {
      hold: ringGrip(fig, { slant: 11, up: -1 }, log), spots: (u, t) => pair(rig, { x: lerp(0.322, 0.3, u), yaw: lerp(3, 32, u), tilt: tilt(u) }, drift(t, T)), pose, pole: V(-0.28, 0, -1), wrist: -28,
      inside: (u) => lerp(0.02, 0.012, u), drop: 0, loop: HOOP, rhythm: RISE, levels: DIP, gear: () => [frame(rig), rings(rig)],
    });
  },

  // Петли: тело прямое от головы до пяток, ноги чуть впереди
  'n1731': (fig, log) => {
    const rig = suspension({ bar: 2.24, half: 0.33, hang: 1.13 }), T = RISE.total;
    const pose = track([
      { k: 0, pitch: 29, spine: [1, 1, 1, 0, 0], neck: [-4, -4, -4], pro: -10, up: 4, thigh: 5, knee: 4, spread: 0.5, foot: -34 },
      { k: 1, pitch: 12, spine: [1, 1, 1, 0, 0], neck: [-2, -2, -2], pro: 3, up: -9, thigh: 4, knee: 3, spread: 0.5, foot: -34 },
    ]);
    return dipOn(fig, log, {
      hold: { ...gripFor(fig, TUBE, 11, log), slant: 11 }, spots: (u, t) => pair(rig, { x: lerp(0.312, 0.288, u), yaw: lerp(0, 10, u), tilt: lerp(4.5, 9, u) }, drift(t, T)), pose, pole: V(-0.28, 0, -1), wrist: -28,
      inside: (u) => lerp(0.02, 0.012, u), drop: 0, loop: YOKE, rhythm: RISE, levels: DIP, gear: () => [frame(rig), straps(rig)],
    });
  },

  // Петли, стопы на полу чуть впереди: таз опускается между рукоятями, ноги помогают
  'n1221': (fig, log) => {
    const rig = suspension({ bar: 1.86, half: 0.33, hang: 0.672 }), T = RISE.total;
    const pose = track([
      { k: 0, pitch: 20, spine: [1, 1, 1, 0, 0], neck: [-3, -3, -3], pro: -10, up: 4, thigh: 60, knee: 80, spread: 1.5, foot: 0 },
      { k: 1, pitch: 5, spine: [1, 1, 1, 0, 0], neck: [-1, -1, -1], pro: 3, up: -9, thigh: 30, knee: 10, spread: 1.5, foot: 0 },
    ]);
    return dipOn(fig, log, {
      hold: { ...gripFor(fig, TUBE, 11, log), slant: 11 }, spots: (u, t) => pair(rig, { x: lerp(0.312, 0.288, u), yaw: lerp(0, 10, u), tilt: lerp(3.5, 9.2, u) }, drift(t, T, { size: 0.7 })), pose, pole: V(-0.28, 0, -1), wrist: -28,
      inside: (u) => lerp(0.02, 0.012, u), drop: 0, hips: (u) => lerp(0.015, -0.035, u), legs: (b) => b.steps({ x: 0.095, z: 0.37, yaw: 7 }), loop: YOKE, rhythm: RISE,
      levels: { triceps: 1, pectoralis_major_abdominal: 0.5, pectoralis_major_sternocostal: 0.5, deltoid_anterior: 0.45, quadriceps: 0.15, abs: 0.2 }, gear: () => [frame(rig), straps(rig)],
    });
  },

  // Удержание на кольцах: с пола на прямые руки, тело — как в «лодочке», кольца развёрнуты наружу
  'n1509': (fig, log) => {
    const hold = 3.6, rhythm = tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.2 }]), rig = hung({ bar: 2.12, half: 0.32, hang: 0.95 }), tilt = bump(9.5, 18.5, 17.5);
    const keys = track([
      { k: 0, pitch: 25, spine: [2, 2, 1, 0, 0], neck: [-4, -4, -4], pro: -6, up: 3, thigh: 0, knee: 0 },
      { k: 1, pitch: -9, spine: [6, 6, 4, 3, 1], neck: [-1, -1, -1], pro: 8, up: -11, thigh: 0, knee: 0 },
    ]);
    const pose = (u, t) => { const p = keys(u), k = 0.7 * breath(t, hold); return { ...p, spine: p.spine.map((v, i) => v - (i > 1 ? k : 0)) }; };
    return holdOn(fig, log, {
      hold: ringGrip(fig, { slant: 11, up: -1 }, log), spots: (u, t) => pair(rig, { x: lerp(0.315, 0.292, u), yaw: lerp(0, 36, u * u), tilt: tilt(u) }, drift(t, rhythm.total, { waves: 4 })), pose, pole: V(-0.28, 0, -1), wrist: -28,
      inside: (u) => lerp(0.02, 0.012, u), loop: HOOP, rhythm, levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.45, latissimus_dorsi: 0.35, abs: 0.6, trapezius_lower: 0.4 }, gear: () => [frame(rig), rings(rig)],
    });
  },

  // Удержание на брусьях: шаг между брусьями, ладони на поручни, вес уходит на прямые руки, стопы отрываются от пола
  'n1497': (fig, log) => {
    const hold = 3.6, rhythm = tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.0 }]), B = { height: 0.94, width: 0.58, length: 1.0, r: 0.0215 };
    const keys = track([
      { k: 0, pitch: 25, spine: [2, 2, 1, 0, 0], neck: [-4, -4, -4], pro: -6, up: 3, thigh: 0, knee: 0 },
      { k: 1, pitch: 3, spine: [1, 1, 1, 0, 0], neck: [-1, -1, -1], pro: 5, up: -11, thigh: 0, knee: 0 },
    ]);
    const pose = (u, t) => { const p = keys(u), k = 0.7 * breath(t, hold); return { ...p, spine: p.spine.map((v, i) => v - (i > 1 ? k : 0)) }; };
    return holdOn(fig, log, {
      hold: { ...gripFor(fig, B.r, 11, log), slant: 11 }, spots: () => still(V(-B.width / 2, B.height - B.r, 0)), pose, pole: V(-0.28, 0, -1), wrist: -28, inside: (u) => lerp(0.02, 0.012, u), feet: { x: 0.075, yaw: 7, z: 0.065 }, air: { x: 0.05, z: 0.015 },
      rhythm, levels: { triceps: 1, chest: 0.5, deltoid_anterior: 0.45, latissimus_dorsi: 0.35, trapezius_lower: 0.5, abs: 0.35 }, gear: () => [{ kind: 'dipbars', ...B, z: 0 }],
    });
  },

  // Низкая перекладина перед бёдрами: руки выпрямляются и берут часть веса, стопы остаются на полу
  'n1692': (fig, log) => {
    const hold = 3.6, rhythm = tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: 1.5 }]);
    const keys = track([
      { k: 0, pitch: 19, spine: [1, 1, 1, 0, 0], neck: [-4, -4, -4], pro: 0, up: 2 },
      { k: 1, pitch: 12, spine: [1, 1, 1, 0, 0], neck: [-3, -3, -3], pro: 4, up: -10 },
    ]);
    const pose = (u, t) => { const p = keys(u), k = 0.7 * breath(t, hold); return { ...p, thigh: 0, knee: 0, spine: p.spine.map((v, i) => v - (i > 1 ? k : 0)) }; };
    return standHold(fig, log, {
      hold: { ...gripFor(fig, BAR, 11, log), slant: 11 }, P: V(-0.24, 0.77, 0), r: BAR, pose, pole: V(-0.9, 0, -1), wrist: -30, feet: { x: 0.095, z: -0.24, yaw: 8 }, knee: [45, 6], hips: [0.04, 0.17],
      rhythm, levels: { triceps: 1, chest: 0.4, deltoid_anterior: 0.45, latissimus_dorsi: 0.3, trapezius_lower: 0.5, abs: 0.3 }, gear: (bar) => [{ kind: 'lowbar', height: bar.y, z: 0, half: 0.68, r: BAR }],
    });
  },

  // ---------- подвес: тело лёжа ----------
  // Кольца чуть выше пола на отвесных стропах: грудь опускается между ними, вверху кольца сведены и развёрнуты наружу
  'n1728': (fig, log) => pressOn(fig, log, {
    hold: ringGrip(fig, { slant: 8, up: -1 }, log), rig: (z) => hung({ bar: 1.35, half: 0.42, hang: 0.13, z: round(z - 0.03) }), way: (u) => ({ x: lerp(0.395, 0.285, u), yaw: lerp(6, 38, u ** 3), dz: lerp(-0.01, 0.005, u), tilt: bump(17.5, 21.5, 17.5)(u) }), off: (t) => drift(t, RISE.total),
    pole: (u) => V(bump(-0.7, -0.42, -0.5)(u), lerp(0.3, 0, u), bump(-0.7, -0.9, -0.87)(u)), loop: HOOP, rhythm: RISE, levels: { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, serratus_anterior: 0.3, abs: 0.35, obliques: 0.25, gluteal: 0.15 },
    gear: (rig) => [frame(rig, 0.72), rings(rig)],
  }),

  // ---------- наклон вперёд на петлях и у грифа ----------
  // Спиной к перекладине: прямые руки расходятся широкой дугой, тело опускается вперёд
  'n1727': (fig, log) => {
    const rig = suspension({ bar: 2.36, half: 0.4, hang: 0.756 }), open = rad(78), T = RISE.total;
    const line = {
      slack: (H, [tilt, lift]) => rig.spot('r', { x: Math.abs(H.x), dz: H.z - rig.z, tilt, lift }).p.y - H.y,
      spot: (s, H, u, o, [tilt, lift] = [0, 0]) => { const { p, up } = rig.spot(s, { x: Math.abs(H.x) + (o?.x ?? 0), dz: H.z - rig.z + (o?.dz ?? 0), tilt, lift }); return { p, up, axis: (Q) => square(V(-Math.sin(rad(50) * u), -Math.cos(rad(50) * u), 0).applyQuaternion(Q), s === 'r' ? up : V(-up.x, up.y, up.z)) }; },
    };
    return leanOn(fig, log, {
      hold: { ...gripFor(fig, TUBE, 6, log), slant: 6 }, body: { toe: -0.08, x: 0.1, neck: -2, pitch: 20 }, line, grips: 'rl', off: (t) => drift(t, T, { size: 0.7 }),
      arm: (u) => { const a = lerp(open, rad(9), u); return { u: V(-Math.sin(a), 0.04, Math.cos(a)).normalize(), m: V(Math.cos(a), 0, Math.sin(a)), bend: lerp(17, 14, u) }; },
      phi: [18, 8], blades: [-14, 9], wrist: 0, turn: 0, start: 1.28, tilt: (u) => [lerp(-3.5, 15, u), 0], loop: { ...YOKE, long: rig.len, part: 'forearm|radius|upper_arm|clavicle|scapula|spine|neck|head' }, rhythm: RISE, levels: { chest: 1, deltoid_anterior: 0.5, biceps: 0.2, serratus_anterior: 0.3, abs: 0.3 }, gear: () => [frame(rig), straps(rig)],
    });
  },

  // Лицом к рукоятям, руки у лба: сгибаются только локти, тело опускается под рукояти
  'n1220': (fig, log) => {
    const anchor = [2.2, 0.5], main = 0.35, x = 0.165, A = V(0, ...anchor), own = 0.85, far = main + Math.sqrt(own ** 2 - x ** 2);
    const line = {
      slack: (p) => V(0, p.y, p.z).distanceTo(A) - far,
      spot: (s, H) => { const up = A.clone().sub(V(0, H.y, H.z)).normalize(), p = A.clone().addScaledVector(up, -far).setX(-x), own1 = A.clone().addScaledVector(up, -main).sub(p).normalize(); return { p, axis: () => square(V(-1, 0, 0), own1) }; },
    };
    const phi = rad(35); // насколько плечи подняты выше перпендикуляра к телу
    return leanOn(fig, log, {
      hold: { ...gripFor(fig, TUBE, 6, log), slant: 6 }, body: { toe: 0, x: 0.09, neck: -1, pitch: 32 }, line,
      arm: (u) => ({ u: V(lerp(-0.25, -0.03, u), Math.sin(phi), Math.cos(phi)).normalize(), m: V(lerp(0.22, 0.35, u), Math.cos(phi), -Math.sin(phi)).normalize(), bend: lerp(92, 9, u) }),
      phi: [28, 14], blades: [4, 6], wrist: -12, turn: -165, start: 1.2, rhythm: RISE, levels: { triceps: 1, abs: 0.35, forearm: 0.25, deltoid_anterior: 0.2, latissimus_dorsi: 0.2 },
      gear: () => [{ kind: 'straps', anchor, main, mast: -0.44, base: [-0.78, 0.98], half: 0.5, r: TUBE }],
    });
  },

  // Гриф в стойке на уровне груди: тело опускается к нему лбом, сгибаются только локти
  'n91': (fig, log) => {
    const P = V(-0.2, 1.185, 1.28), r = 0.014;
    return leanBar(fig, log, {
      hold: { ...gripFor(fig, r, 12, log), slant: 12 }, body: { toe: 0, x: 0.05, yaw: 3, neck: -1, pitch: 34 }, P, bend: [84, 8], phi: [28, 15], pole: V(-0.4, -1, 0.35), blades: [4, 6], wrist: -14, start: 1.18,
      rhythm: RISE, levels: { triceps: 1, abs: 0.35, forearm: 0.25, deltoid_anterior: 0.2, latissimus_dorsi: 0.2 }, gear: () => [{ kind: 'leanrack', width: 1.1, z: P.z, hook: P.y }, { kind: 'barbell', plates: [10] }],
    });
  },

  // ---------- ладони на краю опоры за спиной ----------
  // Стул: колени согнуты, стопы на полу, таз в нескольких сантиметрах от сиденья
  'n1487': (fig, log) => edgeDip(fig, log, {
    seat: 0.45, edge: 0.02, thick: 0.045, curl: [58, 48], x: 0.185, legs: onSoles({ x: 0.11, z: 0.62, yaw: 7 }, (y) => lerp(0.155, 0.165, (y - 0.25) / 0.25)), top: 8, low: { bend: 92 },
    rhythm: RISE, levels: BEHIND, gear: () => [{ kind: 'edgechair', top: 0.45, width: 0.47, depth: 0.42 }],
  }),

  // Две скамьи: ладони на краю одной, пятки едва достают до другой, ноги прямые; вверху локти чуть согнуты
  'n926': (fig, log) => edgeDip(fig, log, {
    seat: 0.43, legs: onHeels({ z: 0.97, y: 0.43 }), lean: [-4, -10], top: 22, low: { drop: -0.03 },
    rhythm: RISE, levels: BEHIND, gear: () => [-0.145, 1.045].map((z) => ({ kind: 'bench', top: 0.43, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, z, 90] })),
  }),

  // Сидя в тренажёре: рукояти у бёдер идут вниз вместе с рычагом, груз поднимается в башне за спинкой
  'n208': (fig, log) => leverDip(fig, log, {
    seat: { top: 0.43, width: 0.29, thick: 0.07, tilt: 84, back: 0.7, seat: 0.36, rise: 0 }, sit: { sink: SITTING.sink, spine: SITTING.spine, head: -2, feet: { x: 0.17, z: 0.45, yaw: 10 } }, half: 0.275,
    rhythm: RISE, levels: { triceps: 1, pectoralis_major_abdominal: 0.45, deltoid_anterior: 0.4 },
  }),

  // Два EZ-грифа на блинах катятся под прямыми руками в стороны и обратно
  'n92': (fig, log) => {
    const r = 0.014, near = 0.18;
    return rollOn(fig, log, {
      hold: { ...gripFor(fig, r, 8, log), slant: 8 }, axle: 0.1625, x: [0.62, near], bend: [22, 10], pole: (u) => V(-0.85, lerp(0.7, 0.15, u), -0.35),
      rhythm: RISE, levels: { chest: 1, deltoid_anterior: 0.5, biceps: 0.2, serratus_anterior: 0.3, abs: 0.35, obliques: 0.25, gluteal: 0.15 }, gear: () => [{ kind: 'rollbars', plates: [10], near }],
    });
  },

  // ---------- планка ----------
  // Одна ладонь на противоположном плече, вес — на другой руке и широко стоящих носках; потом наоборот
  'n1146': (fig, log) => taps(fig, log, {
    feet: { x: 0.25, yaw: 6 }, levels: { abs: 1, obliques: 0.6, deltoid_anterior: 0.5, serratus_anterior: 0.35, triceps: 0.25, chest: 0.25, gluteal: 0.2, quadriceps: 0.15 },
    gear: (b) => [mat(b, { from: -0.12, width: 0.92 })],
  }),
};
