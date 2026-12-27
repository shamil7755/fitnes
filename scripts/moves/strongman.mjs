// Силовой экстрим: сани, рамы, йок, бревно, камни, покрышка.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, sign } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { barOnBack } from './lib/squat-body.mjs';
import { inElbows } from './lib/lunges3-zercher.mjs';
import { trap } from './lib/deads3-trap.mjs';
import { carried, march, onCircle } from './lib/strongman-walk.mjs';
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

/** Поясница прямая, грудь расправлена. */
const BRACED = [0, 0, -1, -1, -1];
/** Рама «рикша»: рукояти на half от середины и на rise выше опор, радиус рукояти r. */
const RICK = { kind: 'rickshaw', half: 0.315, rise: 0.45, r: 0.0165, plates: [25] };
/** Балка колеса Конана. */
const WHEEL = { kind: 'conanwheel', r: 0.03, plates: [25, 25, 20] };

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

  // Перекладина на верху спины, кисти на боковых стойках: частые короткие шаги, рама чуть приподнята над полом
  'n876': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), top = 0.014, step = 0.33, w = 0.56, post = 0.026, r = 0.03, drop = -0.16;
    b.spine = { flexion: BRACED }; b.neck = { flexion: -2 }; b.pitch = 8; b.hipsAt(V(0, 0.84 + top, 0));
    const bar = barOnBack(b, { half: 0.3, r, protraction: -6 }, log), id = b.id('spine_05'), turn = () => new THREE.Quaternion().setFromRotationMatrix(b.world()[id]), own = turn().invert();
    b.grasp({ ...gripFor(fig, post, 8, log), slant: 8 });
    let fresh = true;
    const arms = () => {
      const q = turn().multiply(own).normalize(), c = bar(), to = {}, axis = V(0, -1, 0).applyQuaternion(q);
      for (const s of SIDES) {
        const k = sign(s), p = V(k * w, drop, 0).applyQuaternion(q).add(c), pole = V(k * 0.5, -1, -0.5);
        if (fresh) b.aimAt(s, p.clone().add(V(-k * 0.05, 0, 0.05)), pole, 0);
        b.reach(s, (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 30)], { iters: fresh ? 200 : 40, lim: { hand: [-35, 40] } });
        to[s] = p;
      }
      fresh = false;
      return { at: to, tracks: { yoke: [...c.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] } };
    };
    const res = march(b, log, {
      walk: { step, duty: 0.65, floor: top, width: 0.09, yaw: 8, ahead: 0.3, heel: 6, flat: 0.12, off: 0.44, toe: 24, clear: 0.014 }, period: 1, strides: 4, first: 0.5, hip: 0.838, bob: 0.004, sway: 0.016, turn: 3, drop: 1.2, lean: 8, spine: BRACED, neck: -2, arms,
      levels: { quadriceps: 0.9, gluteal: 0.85, abs: 0.5, obliques: 0.4, lower_back: 0.55, calves: 0.5, soleus: 0.5, trapezius_upper: 0.3 }, gear: () => [],
    });
    const c = res.extra.tracks.yoke[0], high = c[1] - top - 0.055;
    log(`перекладина ${c.slice(0, 3).map(cm).join(' ')}, ${b.text()}, левая ${b.text('l')}`);
    res.extra.gear = [{ kind: 'walkyoke', x: w, r, post, high: round(high), plates: [20, 20], road: { loop: step * 2, marks: 2, top, length: 2.2, width: 0.8 } }];
    return res;
  },

  // Внутри рамы, прямые руки держат рукояти по бокам: плечи опущены назад, быстрые короткие шаги
  'n603': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, RICK.r, 14, log), slant: 14 }), top = 0.014, step = 0.36;
    b.setArms({ flexion: 0, abduction: 12, elbow: 8, supination: -75, protraction: -8, elevation: 1 });
    const res = march(b, log, {
      walk: { step, duty: 0.63, floor: top, width: 0.08, yaw: 6, ahead: 0.27, heel: 10, flat: 0.11, off: 0.42, toe: 30, clear: 0.018 }, period: 1.1, strides: 3, first: 0.5, hip: 0.855, bob: 0.005, sway: 0.014, turn: 3, drop: 1.4, lean: 4, spine: [0, 0, 0, -1, -1], neck: -1, arms: carried({ half: RICK.half }),
      levels: { trapezius_upper: 1, trapezius_middle: 0.6, forearm: 1, abs: 0.3, obliques: 0.3, quadriceps: 0.2, gluteal: 0.2, calves: 0.15, soleus: 0.15 }, gear: () => [{ ...RICK, road: { loop: step * 2, marks: 2, top, length: 2.2, width: 0.56 } }],
    });
    log(`рама ${res.extra.tracks.frame[0].map(cm).join(' ')} (над полом ${cm(res.extra.tracks.frame[0][1] - RICK.rise - top)}), ${b.text()}`);
    return res;
  },

  // Та же рама с пола: рукояти у голеней, ноги толкают, таз и плечи поднимаются вместе
  'n604': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, RICK.r, 14, log), slant: 14 }), feet = { x: 0.13, z: 0, yaw: 8 };
    const res = trap(b, log, {
      feet, half: RICK.half, rise: RICK.rise, floor: 0, from: 72, path: (low) => (s) => ({ knee: lerp(low, 4, s), lean: lerp(44, 1, s) }), z: 0.03, over: [0.0, 0.0], share: 1.6, spine: [0, 0, 0, 0, 0], neck: [-7, -1], girdle: [[8, 0], [-8, 1]],
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.8 }, { id: 'down', dur: 1.7 }]), levels: { quadriceps: 0.9, gluteal: 1, hamstring: 0.6, lower_back: 0.6, trapezius: 0.5, forearm: 0.35 }, gear: () => [RICK],
    });
    const { bar, ...rest } = res.extra;
    return { ...res, extra: { ...rest, tracks: { frame: bar.map(([y, z]) => [0, round(y + RICK.rise), z]) } } };
  },

  // Балка лежит в сгибах локтей, другой её конец — на оси: человек идёт вокруг неё по кругу
  'n180': (fig, log) => {
    const b = new Body(fig), top = 0.014, R = 2.05, turnBy = Math.PI / 3, strides = 3, step = (R * turnBy) / (strides * 2), lean = -3, spine = [0, 0, -1, -1, -1];
    b.spine = { flexion: spine }; b.neck = { flexion: -3 }; b.pitch = lean; b.hipsAt(V(0, 0.846 + top, 0));
    const bar = inElbows(fig, b, { hands: [-0.12, 0.36], pole: V(-0.35, -1, -0.2), protraction: 10, r: WHEEL.r, skin: 0.004 }, log), z0 = -bar().z, mean = bar().y;
    const res = march(b, log, {
      walk: { step, duty: 0.64, floor: top, width: 0.09, yaw: 7, ahead: 0.27, heel: 8, flat: 0.12, off: 0.43, toe: 28, clear: 0.016 }, period: 1.1, strides, first: 0.5, z: z0, hip: 0.846, bob: 0.004, sway: 0.014, turn: 3, drop: 1.3, lean, spine, neck: -3, look: 3, ring: { R, z: 0 },
      arms: (body, f, t) => { const c = bar(); return { tracks: { beam: [round(c.y), round(c.z)], wheel: onCircle((TAU * t) / (1.1 * strides)) } }; },
      levels: { quadriceps: 0.9, gluteal: 0.9, biceps: 0.55, brachialis: 0.5, abs: 0.5, obliques: 0.4, trapezius: 0.5, lower_back: 0.5, calves: 0.3 }, grips: '',
      gear: () => [{ ...WHEEL, R, high: round(mean), turn: round(turnBy, 1e5), marks: 6, top }],
    });
    log(`балка ${res.extra.tracks.beam.map((v) => v.map(cm).join(' ')).filter((_, i) => i % 6 === 0).join(' | ')}`);
    return res;
  },
};
