// Силовой экстрим: сани, рамы, йок, бревно, камни, покрышка.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { FIST } from './lib/gait.mjs';
import { stroll } from './lib/traps-walk.mjs';
import { Blades, fromTop, held } from './lib/rearcable.mjs';
import { SLED, sledFly, sledWalk } from './lib/rearcable-sled.mjs';
import { belt, harness, tow } from './lib/strongman-tow.mjs';
import { crawl } from './lib/strongman-crawl.mjs';

const TAU = Math.PI * 2;
/** Кисть на таком месте от плечевого сустава: направление на неё и сгиб локтя (плечо 27,1 см, предплечье 24,8 см). */
const toWrist = (w) => { const l = w.length(), c = (l * l - 0.2708 ** 2 - 0.2476 ** 2) / (2 * 0.2708 * 0.2476); return { d: w.clone().divideScalar(l), bend: Math.acos(Math.min(0.999, Math.max(-1, c))) / rad(1) }; };

export const moves = {
  // Лицом к саням, руки прямые, тело отклонено назад и держится за верёвки: короткие шаги назад, сани едут следом
  'n31': (fig, log) => {
    const period = 1.2, strides = 3, res = sledWalk(new Blades(fig, held(fig, log, 12)), log, {
      walk: { step: 0.28, duty: 0.64, width: 0.1, yaw: 8, ahead: 0.6, heel: 7, flat: 0.12, off: 0.44, toe: 22, clear: 0.016 }, period, strides, first: 0.5, hip: 0.775 + SLED.top, bob: 0.005, sway: 0.018, turn: 3, drop: 1.4, lean: -24, spine: [4, 4, 3, 2, 1], neck: 7, breath: 0.3,
      hold: { d: V(-0.05, -0.7, 0.71), bend: 6, axis: V(0, -0.72, -0.69), pole: V(-0.6, -0.5, -0.5), girdle: { protraction: 8, elevation: 0, upward: 0 } }, long: 1.15, kg: [25, 20],
      rhythm: tempo([{ id: 'hold', dur: period * strides }]), levels: { quadriceps: 1, gluteal: 0.5, calves: 0.5, soleus: 0.5, forearm: 0.3 },
    });
    res.extra.fit = [0.4, 0.8, 1.2];
    return res;
  },

  // Рукояти подтягиваются к нижним рёбрам, сани подъезжают; потом по шагу каждой ногой назад — и верёвки снова вытянуты
  'n701': (fig, log) => {
    const feet = { x: 0.14, z: 0.02, y: SLED.top, yaw: 8 }, b = stand(new Blades(fig, held(fig, log, 12)), { feet, hip: 0.822 + SLED.top, lean: -5, spine: [0, 0, 0, 0, -1], neck: 2, over: -0.03 }, log);
    const far = V(-0.01, -0.31, 0.4), near = V(-0.055, -0.325, 0.02);
    return sledFly(b, log, {
      feet, long: 1.28, begin: -10, arm: (u) => ({ ...toWrist(far.clone().lerp(near, u)), axis: V(0, lerp(-0.84, -0.88, u), lerp(-0.54, -0.48, u)), pole: V(lerp(-0.5, -0.32, u), lerp(-0.9, -0.5, u), lerp(-0.3, -1, u)) }),
      girdle: [{ protraction: 14, elevation: 1, upward: 0 }, { protraction: -17, elevation: -4, upward: 0 }], rhythm: fromTop({ top: 0.7, down: 2.4, touch: 0.35, up: 1.2 }),
      walk: [['r', 0, 0.46, 0, 1], ['l', 0.42, 0.9, 0, 1]], lift: 0.04, heel: 16, sway: 0.03, kg: [25, 10],
      levels: { latissimus_dorsi: 1, trapezius_middle: 0.6, rhomboids: 0.6, deltoid_posterior: 0.55, biceps: 0.5, brachialis: 0.5, trapezius_lower: 0.4, forearm: 0.3 },
    });
  },

  // Спиной к саням: корпус наклонён вперёд, упряжь тянет за грудь, ноги отталкиваются назад до конца
  'n696': (fig, log) => {
    const b = new Body(fig), period = 1.3, strides = 3, top = 0.014, way = 0.42;
    for (const s of SIDES) b.fingers[s] = FIST;
    const res = stroll(b, log, {
      walk: { step: way, duty: 0.63, floor: top, width: 0.085, yaw: 6, ahead: 0, heel: 3, flat: 0.06, off: 0.26, toe: 48, rise: 1.5, clear: 0.045 }, period, strides, first: 0.55, hip: 0.81 + top, bob: 0.006, sway: 0.018, turn: 5, drop: 2, lean: 33, spine: [1, 1, 1, 0, 0], neck: -7, breath: 0.3,
      arms: (body, f) => {
        for (const s of SIDES) { const c = Math.cos(TAU * (s === 'r' ? f : f + 0.5)); body.setArm(s, { flexion: 28 - 30 * c, abduction: 8, rotation: -4, elbow: 84 - 8 * c, supination: -84, hand: 0, protraction: 0, elevation: 0 }); }
        return {};
      },
      mark: way, rhythm: tempo([{ id: 'hold', dur: period * strides }]), levels: { gluteal: 1, quadriceps: 0.9, hamstring: 0.6, calves: 0.6, soleus: 0.55, lower_back: 0.3 }, gear: () => [],
    });
    const { tracks, gear } = tow(b, res.frames, { on: harness(b, res.frames), long: 1.85, road: { loop: way * 2, marks: 2, top } }, log);
    res.extra.tracks = { ...tracks, belt: res.frames.map(({ t }) => { const a = TAU * t / period; return [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)]; }) };
    res.extra.gear = [gear];
    res.extra.fit = [0.4, 0.8, 1.2];
    return res;
  },

  // На четвереньках, спина плоская: ноги толкают по очереди, ладони держат равновесие; от пояса назад к саням идёт цепь
  'n68': (fig, log) => {
    const b = new Body(fig), way = 0.5, res = crawl(b, log, {
      period: 1.4, strides: 3, way, first: 0.1,
      hand: { x: 0.2, front: 0.2, yaw: 8, clear: 0.02, dip: 26 }, foot: { x: 0.115, yaw: 6, front: -0.13, heel: [40, 62], clear: 0.045 },
      trunk: { hip: 0.585, lean: 99, spine: [0, 1, 1, 1, 0], neck: -15, sway: 0.012, bob: 0.004, turn: 3, roll: 1.6 },
      levels: { quadriceps: 0.9, gluteal: 1, deltoid_anterior: 0.5, deltoid_lateral: 0.5, hamstring: 0.5, calves: 0.5, soleus: 0.5, abs: 0.35, triceps: 0.3 },
    });
    const { tracks, gear } = tow(b, res.frames, { on: belt(b, res.frames, { eye: [0.115, -1.2] }), long: 1.08, front: 1.06, line: 'chain', plates: [25, 20], road: { loop: way, marks: 2, top: 0.014 } }, log);
    Object.assign(res.extra.tracks, tracks);
    res.extra.gear = [gear];
    res.extra.fit = [0.4, 0.8, 1.2];
    return res;
  },
};
