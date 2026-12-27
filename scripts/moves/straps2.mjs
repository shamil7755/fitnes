// Петли TRX и кольца: тяги, сгибания, пресс.
import { V, lerp, rad, s5, tempo } from './lib/kit.mjs';
import { X } from './lib/body.mjs';
import { onWaist } from './lib/calves3-hold.mjs';
import { gripFor } from './lib/grip.mjs';
import { RING, ringGrip } from './lib/hanglegs-ring.mjs';
import { feetHung } from './lib/straps2-floor.mjs';
import { arc, below, drawing, folding, hung, mast, shape, swinging } from './lib/straps2.mjs';

const TUBE = 0.016; // мягкая рукоять петель, м
/** Начинается в конце усилия: это кадр для картинки. */
const PULL = tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]);
const ANCHOR = [2.05, 0.75], MAIN = 0.35, STRAPS = { anchor: ANCHOR, main: MAIN };
/** Перекладина на стойке. */
const BAR = { height: 2.32, r: 0.0155 };
const BACK = { latissimus_dorsi: 1, rhomboids: 0.6, trapezius_middle: 0.6, teres: 0.5, biceps: 0.5, brachialis: 0.4, back_deltoids: 0.5, forearm: 0.25, abs: 0.2, gluteal: 0.25, lower_back: 0.2 };
const CURL = { biceps: 1, brachialis: 0.6, front_deltoids: 0.25, abs: 0.2, gluteal: 0.2, back_deltoids: 0.2 };

const CORE = { rectus_abdominis: 1, external_oblique: 0.55, internal_oblique: 0.55, transversus_abdominis: 0.55 };
/** Начинается внизу, в растянутом положении: оно и на картинке. */
const REACH = tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }]);
const TUCK = tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.5 }]);

const tube = (fig, slant) => ({ ...gripFor(fig, TUBE, slant), slant });
const frameOf = (anchor, main) => ({ mast: anchor[1] + 0.52, base: [anchor[1] - 0.95, anchor[1] + 0.68], half: 0.46 });
/** Рукоять в кулаке, который смотрит большим пальцем вверх или назад: поперёк предплечья, мизинец на tilt ° ближе к запястью. */
const neutral = (fore, tilt = 0) => X.clone().cross(fore).normalize().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(fore, -Math.sin(rad(tilt)));

/** Прямая планка со стопами в петлях. */
const FLAT = { spine: [2, 2, 1, 0, 0], twist: [0, 0, 0, 0, 0], bend: [0, 0, 0, 0, 0], neck: [-2, -2, -2], protraction: 9, elevation: -4, knee: 4, drop: 50, aside: 0, yaw: 0, out: 0, lead: 0.01 };

export const moves = {
  // ---------- тяги ----------
  // К лицу: локти высоко и в стороны, кисти приходят к вискам, плечи раскрываются — большие пальцы уходят назад, а рукояти ложатся вдоль строп
  'n1730': (fig, log) => hung(fig, log, {
    hold: tube(fig, 10), lean: 38, strap: STRAPS, x: 0.13, laps: 3,
    posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, 0, -2, -2]], neck: [2, 2], protraction: [10, -13], elevation: [1, 2] }),
    axis: (k, { line, fore }) => arc(below(line), neutral(fore), 0.9 * k), pole: [V(-0.5, -0.9, 0), V(-1, -0.02, 0.05)],
    goal: drawing(V(-0.245, 0.25, 0.065)), rhythm: PULL, gear: () => [{ kind: 'strapset', ...STRAPS, mast: frameOf(ANCHOR, MAIN) }],
    levels: { deltoid_posterior: 1, trapezius_middle: 0.9, trapezius_lower: 0.6, rhomboids: 0.6, infraspinatus: 0.6, teres_minor: 0.5, deltoid_lateral: 0.5, biceps: 0.35, brachialis: 0.35, abs: 0.2, gluteal: 0.2 },
  }),

  // Почти прямые руки поднимаются вверх и в стороны: рычаг длинный, поэтому тело стоит прямее, чем в тягах
  'n1729': (fig, log) => hung(fig, log, {
    hold: tube(fig, 10), lean: 34, strap: STRAPS, x: 0.15, open: 9, laps: 3, share: 'angle',
    posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, -1, -1, -1]], neck: [2, 1], protraction: [8, 0], elevation: [0, 2] }),
    axis: (k, { line, fore }) => { const a = arc(arc(below(line), X.clone().negate(), 0.35), line.clone().cross(fore).normalize(), k); return a.addScaledVector(line, -a.dot(line)).normalize(); },
    pole: [V(-0.6, -1, 0), V(-0.85, 0.1, -0.6)], goal: swinging(V(-0.42, 0.9, 0.06)), rhythm: PULL, gear: () => [mast(ANCHOR, MAIN)],
    levels: { trapezius_lower: 1, trapezius_middle: 0.8, deltoid_lateral: 0.9, deltoid_posterior: 0.8, deltoid_anterior: 0.5, infraspinatus: 0.5, supraspinatus: 0.5, serratus_anterior: 0.35, abs: 0.25, gluteal: 0.2 },
  }),

  // Кольца на двух стропах: тело между вертикалью и горизонталью, кольца по пути поворачиваются ладонями друг к другу
  'n1678': (fig, log) => hung(fig, log, {
    hold: { ...ringGrip(fig, { slant: 8 }, log), slant: 8 }, lean: 54, strap: { kind: 'rings', anchor: [BAR.height, 0], half: 0.25 }, x: 0.2, stand: { z: -0.4 },
    posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, 0, -2, -2]], neck: [2, 2], protraction: [10, -14], elevation: [1, -6] }),
    axis: (k, { line, front }) => arc(arc(below(line), X.clone().negate(), 0.5), below(line.clone().lerp(front, 0.6)), s5(Math.min(1, k * 1.25))), pole: [V(-0.6, -1, -0.1), V(-0.45, -0.6, -1)],
    goal: drawing(V(-0.225, -0.2, 0.115)), rhythm: PULL, levels: BACK,
    gear: () => [{ kind: 'pullup', ...BAR, ahead: true }, { kind: 'ringpull', bar: [BAR.height, 0, BAR.r], half: 0.25, ...RING }],
  }),

  // Лёжа под креплением: тело почти горизонтально, на полу только пятки, грудь поднимается к кистям
  'n358': (fig, log) => {
    const anchor = [2.05, -0.98];
    return hung(fig, log, {
      hold: tube(fig, 8), lean: 83, strap: { anchor, main: MAIN }, x: 0.17, stand: { x: 0.08, yaw: 5, spread: 0, heel: -14 },
      posture: shape({ spine: [[0, 0, 0, 0, 0], [0, -1, -1, -2, -2]], neck: [2, 2], protraction: [8, -14], elevation: [2, -6] }),
      axis: (k, { line, front }) => below(line.clone().lerp(front, 0.5 * k)), pole: [V(-0.4, -1, -0.1), V(-0.45, -0.6, -1)],
      goal: drawing(V(-0.22, -0.17, 0.125)), rhythm: PULL, levels: BACK, gear: () => [mast(anchor, MAIN, { mast: -1.95, base: [-2.15, -0.5], half: 0.5 })],
    });
  },

  // Петли на турнике с параллельными рукоятями: наглядно, что вместо подтягиваний делают тягу
  'n1472': (fig, log) => {
    const r = 0.0165, bar = [BAR.height, 0.17, r], anchor = [BAR.height - 0.1, 0.17], main = 0.4;
    return hung(fig, log, {
      hold: tube(fig, 8), lean: 46, strap: { anchor, main }, x: 0.14, stand: { z: -0.52 },
      posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, 0, -2, -2]], neck: [2, 2], protraction: [11, -16], elevation: [1, -5] }),
      axis: (k, { line, front }) => below(line.clone().lerp(front, 0.7 * k)), pole: [V(-0.35, -1, -0.1), V(-0.6, -0.5, -1)],
      goal: drawing(V(-0.235, -0.17, 0.11)), rhythm: PULL, levels: { ...BACK, latissimus_dorsi: 0.9, rhomboids: 0.9, trapezius_middle: 0.9 },
      gear: () => [{ kind: 'neutralbar', height: BAR.height, r, ahead: 0.17, half: 0.235, long: 0.085 }, { kind: 'strapset', anchor, main, bar }],
    });
  },

  // ---------- сгибания ----------
  // «Молотки»: ладони друг к другу, кулаки идут к вискам, рукояти продолжают ленты
  'n1216': (fig, log) => {
    const anchor = [2.05, 0.45], main = 0.3;
    return hung(fig, log, {
      hold: tube(fig, 14), lean: 35, strap: { anchor, main }, x: 0.17, wrist: 2, share: 'angle',
      posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, 0, 0, 1]], neck: [1, 1], protraction: [6, 6], elevation: [0, 0] }),
      axis: (k, { fore }) => neutral(fore, lerp(0, 12, k)), pole: [V(-0.25, -1, 0), V(-0.25, -1, 0.2)], goal: folding(V(-0.16, 0.86, -0.42)), rhythm: PULL,
      levels: { ...CURL, brachialis: 1, brachioradialis: 1, forearm: 0.5 }, gear: () => [{ kind: 'strapset', anchor, main, mast: frameOf(anchor, main) }],
    });
  },

  // «Горилла»: локти расходятся в стороны на высоте груди, кулаки приходят к груди
  'n1217': (fig, log) => {
    const anchor = [2.05, 0.6], main = 0.3;
    return hung(fig, log, {
      hold: tube(fig, 10), lean: 38, strap: { anchor, main }, x: 0.2, wrist: 2,
      posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, 0, -1, -1]], neck: [1, 1], protraction: [8, 0], elevation: [0, 0] }),
      axis: (k, { line, front }) => below(line.clone().lerp(front, 0.4 * k)), pole: [V(-0.55, -0.85, 0), V(-1, -0.1, 0.1)], goal: drawing(V(-0.125, -0.02, 0.245)), rhythm: PULL,
      levels: { ...CURL, brachioradialis: 0.9, forearm: 0.5, brachialis: 0.8 }, gear: () => [mast(anchor, main)],
    });
  },

  // Одной рукой: вторая рукоять висит свободно, корпус не разворачивается, в конце ладонь поворачивается к лицу
  'n1218': (fig, log) => {
    const anchor = [2.05, 0.45], main = 0.3;
    let waist, own;
    return hung(fig, log, {
      hold: tube(fig, 12), lean: 28, strap: { kind: 'lone', anchor, main }, x: 0.1, wrist: 3, share: 'angle', stand: { x: 0.15, yaw: 8 },
      posture: shape({ spine: [[0, 0, 0, 0, 1], [0, 0, 0, 0, 1]], neck: [1, 1], protraction: [6, 6], elevation: [0, 0] }),
      axis: (k, { fore }) => neutral(fore).applyAxisAngle(fore, rad(90) * s5(Math.min(1, k * 1.1))), pole: [V(-0.25, -1, 0), V(-0.25, -1, 0.2)], goal: folding(V(0.06, 0.88, -0.46)), rhythm: PULL,
      free: (b) => { waist ??= onWaist(b, 'l', {}, log); own ??= (waist(120), { arm: b.arm.l, fingers: b.fingers.l }); b.arm.l = { ...own.arm }; b.fingers.l = own.fingers; },
      levels: { 'biceps@r': 1, 'brachialis@r': 0.6, 'forearm@r': 0.45, 'front_deltoids@r': 0.25, abs: 0.25, obliques: 0.3, gluteal: 0.2 },
      gear: ({ own: long }) => [{ kind: 'strapset', anchor, main, mast: frameOf(anchor, main), loose: Math.round(long * 1e4) / 1e4 }],
    });
  },

  // ---------- стопы в петлях ----------
  // Стопы в люльках, ладони под плечами: колени идут к груди, спина округляется, таз чуть поднимается
  'n814': (fig, log) => feetHung(fig, log, {
    anchor: [2.05, -1.08], main: MAIN, mast: { mast: -1.86, base: [-2.05, -0.62], half: 0.46 }, plank: FLAT,
    tuck: { spine: [9, 10, 9, 8, 6], twist: [0, 0, 0, 0, 0], bend: [0, 0, 0, 0, 0], neck: [3, 3, 3], protraction: 15, elevation: 2, knee: 121, drop: 27, aside: 0, yaw: 0, out: 0, lead: 0.03, chest: 120 },
    rhythm: TUCK, levels: { ...CORE, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.35, deltoid_anterior: 0.5, serratus_anterior: 0.35 },
  }),

  // Оба колена идут к правому локтю: таз поворачивается, правый бок сжимается, плечи остаются над ладонями
  'n1215': (fig, log) => feetHung(fig, log, {
    anchor: [2.05, -1.08], main: MAIN, mast: { mast: -1.86, base: [-2.05, -0.62], half: 0.46 }, plank: FLAT,
    tuck: { spine: [8, 9, 8, 7, 6], twist: [5, 6, 6, 5, 4], bend: [5, 5, 5, 4, 3], neck: [2, 2, 2], protraction: 15, elevation: 2, knee: 121, drop: 28, aside: 0.2, yaw: 25, out: 0.8, lead: 0.05, chest: 116.5 },
    rhythm: TUCK, levels: { ...CORE, 'external_oblique@r': 1, 'internal_oblique@r': 1, rectus_abdominis: 0.9, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.35, deltoid_anterior: 0.5, serratus_anterior: 0.35 },
  }),

  // ---------- вперёд с опорой на петли ----------
  // Ролл-аут стоя: руки от груди уходят вперёд и вверх, прямое тело наклоняется вслед за ними, пятки поднимаются
  'n1212': (fig, log) => {
    const anchor = [2.05, 1.3];
    return hung(fig, log, {
      hold: tube(fig, 10), lean: -22, strap: { anchor, main: MAIN }, x: 0.19, stand: { x: 0.09, yaw: 4, toe: 8, knee: 2 }, open: 9, laps: 3, share: 'angle', reverse: true, wrist: -8,
      posture: shape({ spine: [[2, 2, 1, 1, 0], [2, 2, 1, 0, 0]], neck: [-1, -3], protraction: [6, 4], elevation: [0, 10] }), first: V(0, 0.21, 0.98),
      axis: () => X.clone().negate().applyAxisAngle(V(0, 1, 0), rad(10)), pole: [V(-0.8, -0.6, 0), V(-0.9, 0, -0.45)], goal: swinging(V(-0.02, 0.93, 0.37)), rhythm: REACH,
      levels: { ...CORE, latissimus_dorsi: 0.5, triceps_long: 0.35, deltoid_anterior: 0.35, serratus_anterior: 0.35, erector_spinae: 0.35 }, gear: () => [mast(anchor, MAIN, { mast: 2.1, base: [0.55, 2.26], half: 0.5 })],
    });
  },

  // Фоллаут: рукояти ниже пояса, тело уходит почти к полу, прямые руки поднимаются за голову
  'n812': (fig, log) => {
    const anchor = [2.05, 1.45];
    return hung(fig, log, {
      hold: tube(fig, 10), lean: -39, strap: { anchor, main: MAIN }, x: 0.2, stand: { x: 0.09, yaw: 4, toe: 8, knee: 2 }, open: 9, laps: 3, share: 'angle', reverse: true, wrist: -8,
      posture: shape({ spine: [[2, 2, 1, 1, 0], [2, 2, 1, 0, 0]], neck: [-1, -3], protraction: [8, 4], elevation: [-1, 12] }), first: V(0, -0.2, 0.98),
      axis: () => X.clone().negate().applyAxisAngle(V(0, 1, 0), rad(12)), pole: [V(-0.7, -0.75, 0), V(-0.9, 0, -0.45)], goal: swinging(V(-0.02, 0.94, 0.34)), rhythm: REACH,
      levels: { ...CORE, latissimus_dorsi: 0.6, triceps_long: 0.4, deltoid_anterior: 0.35, serratus_anterior: 0.35, erector_spinae: 0.35 }, gear: () => [mast(anchor, MAIN, { mast: 2.42, base: [0.8, 2.6], half: 0.5 })],
    });
  },
};
