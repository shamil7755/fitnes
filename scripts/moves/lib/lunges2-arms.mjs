// Руки в выпадах: на поясе, с гантелями вдоль тела, сложены перед грудью. set(first) ставит руки в каждом кадре, load(world) — груз для центра тяжести.
import { V, rad } from './kit.mjs';
import { Body, SIDES, sign } from './body.mjs';
import { gripFor } from './grip.mjs';
import { KNURL, dumbbells } from './elbow.mjs';
import { hangArms, loads } from './lunge-kit.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { clasp } from './bands-clasp.mjs';

/** Гантели в опущенных руках. */
export function withBells(fig, log, kg = 12) {
  const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 });
  return { b, hands: { set: (first = false) => hangArms(b, {}, first), load: (w) => loads(b, kg, w), grips: 'rl', gear: (frames) => dumbbells(kg, { spinL: b.upright('l', frames[0].world) })(b, frames) } };
}

/** Кисти на поясе: ладонь на боку таза, пальцы вперёд и чуть вниз; дальше они едут вместе с тазом. */
export function onWaist(fig, log) {
  const b = new Body(fig), pole = V(-1, 0, -0.25);
  let held;
  const set = (first) => {
    if (first || !held) {
      b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
      const h = b.joint('thigh_r');
      held = lay(b, 'r', { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: V(h.x - 0.065, h.y + 0.165, h.z), n: V(-1, 0.36, 0), dir: V(0.2, -0.35, 1), thumb: [-10, 50, 5], flex: [12, 22], pole, wrist: -45 }, log);
      b.fingers.l = held.fingers;
    }
    // руки симметричны в осях таза: считается правая, левая — отражение
    const was = { pelvis: b.pelvis, spine: b.spine, roll: b.roll, yaw: b.yaw };
    b.pelvis = { ...b.pelvis, rotation: 0, side_bend: 0 }; b.spine = { ...b.spine, rotation: 0, side_bend: 0 }; b.roll = 0; b.yaw = 0;
    touch(b, 'r', held, { pole, iters: 25, wrist: -45 });
    b.mirror('r', ['arm']);
    Object.assign(b, was);
  };
  return { b, hands: { set, load: () => [], late: true } };
}

/** Кисти сложены перед грудью и едут вместе с корпусом; down и ahead — середина кистей от плеч. */
export function atChest(fig, log, { down = 0.12, ahead = 0.27 } = {}) {
  const b = new Body(fig);
  let ready = false;
  return {
    b, hands: {
      load: () => [],
      set: () => {
        if (ready) return;
        ready = true;
        const S = SIDES.reduce((p, s) => p.add(b.joint('upper_arm_' + s)), V(0, 0, 0)).multiplyScalar(0.5);
        clasp(b, { p: S.add(V(0, -down, ahead)) }, log);
      },
    },
  };
}

/** Кисть, мягко собранная в неплотный кулак, как при беге: пальцы вместе, большой лежит сверху сбоку. */
const LOOSE = {
  index_01: { flexion: 44, spread: -5 }, index_02: { flexion: 52 }, index_03: { flexion: 24 },
  middle_01: { flexion: 51, spread: -8 }, middle_02: { flexion: 58 }, middle_03: { flexion: 26 },
  ring_01: { flexion: 56, spread: -11 }, ring_02: { flexion: 60 }, ring_03: { flexion: 28 },
  little_01: { flexion: 58, spread: -15 }, little_02: { flexion: 58 }, little_03: { flexion: 28 },
  thumb_01: { flexion: 2, abduction: 12, rotation: 6 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 28 },
};
/** Руки качаются вперёд-назад, как при ходьбе: at — { r, l }: [плечо вперёд, °, сгиб локтя, °] относительно корпуса. */
export function swinging(fig) {
  const b = new Body(fig, { grip: LOOSE });
  const set = (at) => {
    const turn = b.turn();
    for (const s of SIDES) {
      const [fore, bend] = at[s], a = rad(fore), k = sign(s);
      b.aim(s, { u: V(k * 0.2, -Math.cos(a), Math.sin(a)).applyQuaternion(turn), m: V(-k * 0.03, Math.sin(a), Math.cos(a)).applyQuaternion(turn), bend, twist: 8 });
      Object.assign(b.arm[s], { hand: 4, deviation: 0 });
    }
  };
  return { b, set };
}
