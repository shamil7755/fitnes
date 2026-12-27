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
import { mixFingers } from './lib/balls.mjs';
import { FIST } from './lib/gait.mjs';
import { stroll } from './lib/traps-walk.mjs';
import { Blades, fromTop, held } from './lib/rearcable.mjs';
import { SLED, sledFly, sledWalk } from './lib/rearcable-sled.mjs';
import { belt, harness, tow } from './lib/strongman-tow.mjs';
import { crawl } from './lib/strongman-crawl.mjs';
import { ball, barrel, course, haul, hug, roll, sack } from './lib/strongman-load.mjs';
import { openHand } from './lib/hands.mjs';
import { lever } from './lib/strongman-lift.mjs';
import { loading, rims } from './lib/strongman-carry.mjs';
import { flipping } from './lib/strongman-flip.mjs';

const TAU = Math.PI * 2, mixed = (A, B) => mixFingers(A, B, 0.45);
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

  // Рама с машиной лежит дальним концом на полу: ближний поднимают за рукояти по бокам, она поворачивается как рычаг
  'n142': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, RICK.r, 14, log), slant: 14 }), feet = { x: 0.13, z: 0, yaw: 9 }, half = 0.32, floor = 0.42, pivot = [0.06, 2.78];
    return lever(b, log, {
      feet, half, floor, z: -0.03, hinge: pivot, from: 88, path: (low) => (s) => ({ knee: lerp(low, 4, s), lean: lerp(45, 0, s) }), over: [0, 0], share: 1, spine: [0, 0, 0, 0, 0], neck: [[-7, -1]].concat([[-7, -1], [-7, -1]]), girdle: [[8, 0], [-9, 1]],
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.8 }, { id: 'down', dur: 1.8 }]), levels: { quadriceps: 1, gluteal: 1, hamstring: 0.6, lower_back: 0.6, trapezius: 0.5, forearm: 0.35 },
      gear: (z) => [{ kind: 'carlift', half, rise: floor, z: round(z), r: RICK.r, pivot, car: 0.7 }],
    });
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

  // Груз с рукоятью стоит между ногами перед ступенями: ноги и спина разгибаются, тело откидывается назад, груз взлетает и ложится на ступень
  'n558': (fig, log) => {
    const G = { kind: 'powerstairs', edge: 0.36, rise: 0.42, run: 0.5, count: 3, width: 1.3, r: 0.13, high: 0.46, grip: 0.0165 }, half = 0.062, b = new Body(fig, { ...gripFor(fig, G.grip, 10, log), slant: 10 }), feet = { x: 0.32, z: 0, yaw: 26 }, z0 = 0.07, z1 = G.edge + 0.17, top = G.rise + G.high;
    const phases = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.45 }, { id: 'top', dur: 0.75 }, { id: 'down', dur: 2.4 }], total = 5;
    const heel = course([[0, 0.8, 0], [1.36, 15], [1.8, 5], [2.15, 2.6, 0]], total), way = course([[0, 0.4, [G.high, z0, 0]], [0.92, [0.62, 0.1, 0]], [1.2, [0.82, 0.185, -0.06]], [1.47, [0.985, 0.36, 0.12]], [1.86, 2.6, [top, z1, 0]], [3.02, [top + 0.07, 0.37, 0.06]], [3.42, [0.85, 0.215, 0]], [3.95, [0.715, 0.165, 0]], [4.5, [0.55, 0.095, 0]]], total);
    const arms = (m, s, o, t, iters) => {
      const k = sign(s), p = V(k * half, o.y, o.z), pole = V(k * 0.7, 0.1, -0.8);
      m.reach(s, (h) => [at(h.hold, p), along(h.dir, V(k, 0, 0)), elbowTo(h, pole, 60)], { iters, lim: { hand: [-40, 40], deviation: [-20, 25] } });
      return { tilt: 0, deep: 0, miss: m.hand(s).hold.distanceTo(p) * 1000 };
    };
    return haul(b, log, {
      phases, shape: { r: 0, discs: [], rho: () => 0, far: () => 1 }, feet: (t) => ({ ...feet, heel: heel(t) }), arms, soft: 0, starts: [{ flexion: 25, abduction: 8, elbow: 14, supination: -155 }, { flexion: 40, abduction: 12, elbow: 20, supination: -140 }],
      body: {
        hip: [[0, 0.4, 0.638], [0.92, 0.76], [1.4, 0.872], [1.8, 0.85], [2.2, 2.6, 0.836], [3.05, 0.845], [3.4, 0.84], [3.95, 0.775], [4.5, 0.692]], lean: [[0, 0.4, 38], [0.92, 25], [1.32, -4], [1.76, 18], [2.2, 2.6, 28], [3.05, 10], [3.4, 6], [3.95, 19], [4.5, 31]],
        z: [[0, 0.4, -0.2], [0.92, -0.13], [1.34, 0.01], [1.76, 0.036], [2.2, 2.6, -0.02], [3.05, -0.01], [3.4, -0.035], [3.95, -0.115], [4.5, -0.17]],
        spine: [[0, 0.4, [0, 0, 0, 0, 0]], [1.32, [0, -1, -2, -2, -2]], [2.2, 2.6, [0, 0, 0, 0, 0]]], neck: [[0, 0.4, -7], [1.32, 0], [2.2, 2.6, -5], [3.4, 0]], girdle: [[0, 0.4, [8, 0]], [1.32, [4, 10]], [1.76, [12, 6]], [2.2, 2.6, [14, 3]], [3.2, [6, 6]]],
      },
      load: () => 0, way: [{ from: 0, held: 0 }], angle: (t) => way(t)[2], exact: (t, S) => { const [y, z] = way(t); return [Math.max(y, S.y - Math.sqrt(Math.max(0, 0.588 ** 2 - (Math.abs(S.x) - half) ** 2 - (z - S.z) ** 2))), z]; },
      levels: { quadriceps: 0.85, hamstring: 0.9, gluteal: 1, lower_back: 0.6, trapezius: 0.55, adductor_longus: 0.5, adductor_brevis: 0.5, adductor_magnus: 0.5, forearm: 0.35 }, tracks: (o) => ({ weight: [round(o.y), round(o.z), round(o.a, 1e4)] }), gear: () => [G],
    });
  },

  // Каменный шар: руки обнимают его снизу, спина чуть округлена; на бёдра, перехват сверху, на грудь, два шага — и на платформу
  'n28': (fig, log) => {
    const R = 0.23, b = new Body(fig), hand = openHand(fig, { spread: 5, curl: [10, 16, 10], thumb: { thumb_01: { flexion: 2, abduction: 16, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 8 } } }, log), high = 0.95, edge = 0.66, shape = ball(R);
    for (const s of SIDES) b.fingers[s] = hand.fingers;
    const chest = { n: [-0.8, 0.15, 0.58], d: [0.55, -0.1, 0.83], pole: [-1, -0.1, 0.1] }, put = { n: [-0.86, 0.12, -0.5], d: [0.45, 0.2, 0.87], pole: [-1, -0.6, -0.3] }, near = { n: [-0.99, 0.08, 0.1], d: [0.28, 0, 0.96], pole: [-1, -0.4, -0.1] }, lap = { n: [-0.62, -0.1, 0.78], d: [0.6, -0.6, 0.4], pole: [-1, 0.2, 0.2] }, low = { n: [-0.7, -0.62, 0.34], d: [0.66, -0.75, 0], pole: [-1, 0.2, 0.3] };
    return loading(b, log, {
      far: 0.36, steps: 2, home: { x: 0.25, yaw: 20 }, close: { x: 0.16, yaw: 9 }, arch: b.arch({ z: 0, yaw: 10 }), shape, high: [high + R, edge + 0.24], over: [high + R + 0.07, edge + 0.04], chest: 1.21, front: 0.74, spot: 0.19, share: 0.6, lean: 0.03,
      pose: {
        chest: { hip: 0.838, lean: -13, spine: [-1, 0, 2, 4, 4], neck: -2, girdle: [22, 3] }, load: { hip: 0.866, lean: 4, spine: [0, 0, 1, 1, 1], neck: 0, girdle: [20, 2] }, lap: { hip: 0.45, lean: 14, spine: [1, 2, 3, 4, 4], neck: -2, girdle: [22, 0] },
        front: { hip: 0.74, lean: 50, spine: [1, 3, 4, 4, 3], neck: -4, girdle: [22, 0] }, floor: { hip: 0.65, lean: 90, spine: [1, 3, 5, 4, 3], neck: -10, girdle: [22, 0] },
      },
      arms: (m, total, stay) => hug(hand, shape, [[...stay, chest], [m.load[1] - 0.44, near], [...m.top, put], [m.take[0] + 0.44, near], [m.take[1], m.back[1], chest], [...m.lap, lap], [...m.floor, low], [...m.regrip, lap]], total, { limb: [0.052, 0.056, 0.049, 0.036] }),
      tilt: (m, stay) => [[...stay, 0], [...m.top, 0.6], [m.take[1], m.back[1], 0], [...m.lap, 1.6], [...m.floor, 3.6], [...m.regrip, 1.6]].sort((a, c) => a[0] - c[0]),
      levels: { hamstring: 1, gluteal: 1, lower_back: 0.9, biceps: 0.5, quadriceps: 0.6, trapezius: 0.5, forearm: 0.5 }, tracks: (o) => ({ haul: [round(o.y), round(o.z), round(o.a, 1e4)] }),
      gear: () => [{ kind: 'strongload', what: 'stone', r: R, half: R, platform: { z: edge, high, width: 0.84, depth: 0.6 } }],
    });
  },

  // Мешок стоит на полу, руки обнимают его как можно шире; у груди он держится и на ходу, на платформу его ставят толчком ног
  'n620': (fig, log) => {
    const R = 0.19, tall = 0.25, b = new Body(fig), hand = openHand(fig, { spread: 5, curl: [12, 18, 12], thumb: { thumb_01: { flexion: 2, abduction: 16, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 8 } } }, log), high = 0.89, edge = 0.99, shape = sack(R, tall - R);
    for (const s of SIDES) b.fingers[s] = hand.fingers;
    const chest = { n: [-0.82, -0.12, 0.56], d: [0.54, -0.25, 0.8], pole: [-1, -0.5, 0.05], h: -0.06 }, put = { n: [-1, -0.05, 0.12], d: [0.18, -0.15, 1], pole: [-1, -0.6, -0.2], h: -0.05 }, lap = { n: [-0.7, -0.05, 0.7], d: [0.66, -0.4, 0.6], pole: [-1, 0, 0.1], h: -0.02 }, low = { n: [-0.76, -0.3, 0.55], d: [0.6, -0.6, 0.5], pole: [-1, 0.2, 0.3], h: -0.08 };
    return loading(b, log, {
      far: 0.8, steps: 5, pace: [0.37, 0.42], dur: { top: 0.6, drop: 1.0, lower: 1.5, lift: 1.6, rise: 1.2 }, home: { x: 0.18, yaw: 14 }, close: { x: 0.14, yaw: 9 }, arch: b.arch({ z: 0, yaw: 10 }), shape, high: [high + tall, edge + 0.24], over: [high + tall + 0.09, edge + 0.13], chest: 1.19, front: 0.75, rest: tall, share: 0.6, bed: 0.045, lean: 0.03,
      pose: {
        chest: { hip: 0.85, lean: -7, spine: [0, -1, -2, -2, -2], neck: 2, girdle: [16, 2] }, load: { hip: 0.866, lean: 8, spine: [0, 0, 0, 0, 0], neck: 0, girdle: [18, 4] }, lap: { hip: 0.46, lean: 12, spine: [1, 2, 3, 3, 2], neck: 0, girdle: [18, 0] },
        front: { hip: 0.79, lean: 48, spine: [1, 3, 3, 3, 2], neck: -12, girdle: [20, 0] }, floor: { hip: 0.67, lean: 82, spine: [1, 3, 4, 4, 2], neck: -15, girdle: [20, 0] },
      },
      arms: (m, total, stay) => hug(hand, shape, [[...stay, chest], [...m.top, put], [m.take[1], m.back[1], chest], [...m.lap, lap], [...m.floor, low], [...m.regrip, lap]], total),
      tilt: (m, stay) => [[...stay, -0.08], [...m.top, 0], [m.take[1], m.back[1], -0.08], [...m.lap, 0.14], [m.lower[0] + 0.55, 0.4], [...m.floor, 0], [m.lift[0] + 0.75, 0.4], [...m.regrip, 0.14]].sort((a, c) => a[0] - c[0]),
      levels: { hamstring: 1, gluteal: 1, lower_back: 0.9, biceps: 0.55, quadriceps: 0.6, trapezius: 0.5, forearm: 0.5 }, tracks: (o) => ({ haul: [round(o.y), round(o.z), round(o.a, 1e4)] }),
      gear: () => [{ kind: 'strongload', what: 'bag', r: R, half: tall, platform: { z: edge, high, width: 0.84, depth: 0.6 } }],
    });
  },

  // Кег лежит на боку: кисти на ободах с торцов; с пола на бёдра, там перехват под низ обода, у груди — к платформе
  'n373': (fig, log) => {
    const G = { r: 0.176, half: 0.26, ring: 0.163 }, grip = 0.013, b = new Body(fig, { ...gripFor(fig, grip, 12, log), slant: 12 }), closed = b.fingers.r, high = 1.0, edge = 1.03, body = G.r + 0.0085, shape = roll(body, G.half - 0.02);
    const held = { at: 14, turn: 20, pole: [-1, 0.2, -0.2] }, put = { at: 42, turn: 46, pole: [-1, 0, -0.2] }, lap = { at: 28, turn: 32, pole: [-1, 0.2, -0.2] }, low = { at: 42, turn: 38, pole: [-1, 0.3, -0.2] };
    return loading(b, log, {
      far: 0.86, steps: 5, pace: [0.37, 0.42], dur: { top: 0.6, drop: 1.0, lower: 1.5, lift: 1.6, rise: 1.2 }, home: { x: 0.17, yaw: 12 }, close: { x: 0.14, yaw: 9 }, arch: b.arch({ z: 0, yaw: 10 }), shape, high: [high + body, edge + 0.245], over: [high + body + 0.07, edge + 0.16], chest: 1.21, front: 0.67, rest: body, share: 0.6, lean: 0.03,
      pose: {
        chest: { hip: 0.85, lean: -8, spine: [0, -1, -2, -2, -2], neck: 2, girdle: [12, 2] }, load: { hip: 0.866, lean: 6, spine: [0, 0, 0, 0, 0], neck: 0, girdle: [16, 4] }, lap: { hip: 0.46, lean: 14, spine: [1, 2, 2, 2, 1], neck: 0, girdle: [14, 0] },
        front: { hip: 0.73, lean: 56, spine: [0, 1, 2, 2, 1], neck: -6, girdle: [16, 0] }, floor: { hip: 0.565, lean: 86, spine: [1, 2, 2, 2, 1], neck: -10, girdle: [18, 0] },
      },
      arms: (m, total, stay) => rims({ q: G.ring, x: G.half - 0.012, closed, loose: closed, shape: barrel(G.r, G.half) }, [[...stay, held], [...m.top, put], [m.take[1], m.back[1], held], [...m.lap, lap], [...m.floor, low], [...m.regrip, lap]], total),
      tilt: (m, stay) => [[...stay, 0], [...m.top, -0.14], [m.take[1], m.back[1], 0], [...m.lap, -0.17], [...m.floor, 0.28], [...m.regrip, -0.17]].sort((a, c) => a[0] - c[0]),
      levels: { hamstring: 1, gluteal: 1, lower_back: 0.9, biceps: 0.55, quadriceps: 0.6, trapezius: 0.5, forearm: 0.55 }, tracks: (o) => ({ haul: [round(o.y), round(o.z), round(o.a, 1e4)] }),
      gear: () => [{ kind: 'strongload', what: 'keg', ...G, platform: { z: edge, high, width: 0.84, depth: 0.6 } }],
    });
  },

  // Бревно: с пола на бёдра, перекат на грудь с локтями вперёд, подсед и толчок ногами, жим; голова проходит под бревном
  'n430': (fig, log) => {
    const G = { kind: 'stronglog', r: 0.15, half: 0.78, hand: 0.3, grip: 0.0165 }, b = new Body(fig, { ...gripFor(fig, G.grip, 12, log), slant: 12 }), shape = roll(G.r, G.half), home = { x: 0.15, z: 0, yaw: 10 }, mid = b.arch(home);
    const phases = [{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.4 }, { id: 'down', dur: 2.9 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }, { id: 'hold', dur: 0.5 }, { id: 'up', dur: 2.0 }], total = 11.7;
    const heel = course([[0, 0.8, 0], [10.25, 0], [10.7, 12], [11.35, 11.5, 0]], total), P = Math.PI;
    const elbow = course([[0, 0.8, [-0.7, -0.3, 0.6]], [2.1, 2.5, [-0.5, -0.9, 0.4]], [3.8, [-0.9, 0, -0.5]], [5.4, 5.9, [-0.9, 0, -0.5]], [7.6, 8.0, [-0.9, 0, -0.5]], [9.2, 9.75, [-0.5, -0.9, 0.4]], [10.8, [-0.6, -0.7, 0.5]]], total);
    const arms = (m, s, o, t, iters) => {
      const k = sign(s), e = elbow(t), pole = V(-k * e[0], e[1], e[2]), p = V(k * G.hand + (o.x ?? 0), o.y, o.z), axis = V(0, Math.sin(o.a), -Math.cos(o.a)), into = V(0, Math.cos(o.a), Math.sin(o.a));
      const q = m.reach(s, (h) => { const f = h.elbow.clone().sub(p).normalize(); return [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 14), Math.min(0, f.dot(into) - 0.5) * 120, Math.max(0, Math.abs(f.x) - 0.3 * Math.max(0.5, f.dot(into))) * 200]; }, { iters, stiff: 1.2, lim: { hand: [-44, 34], deviation: [-30, 28] } });
      const h = m.hand(s);
      return { tilt: 0, miss: h.hold.distanceTo(p) * 1000, deep: 0, cost: q.error };
    };
    return haul(b, log, {
      phases, shape, feet: (t) => ({ ...home, heel: heel(t) }), arms,
      body: {
        hip: [[0, 0.8, 0.875], [1.7, 0.852], [2.1, 2.5, 0.866], [3.75, 0.485], [4.65, 0.7], [5.4, 5.9, 0.575], [6.75, 0.72], [7.6, 8.0, 0.48], [9.2, 9.7, 0.866], [10.15, 0.8], [10.62, 0.885], [11.3, 11.7, 0.875]],
        lean: [[0, 0.8, 1], [2.1, 2.5, -9], [3.75, 14], [4.65, 50], [5.4, 5.9, 76], [6.75, 48], [7.6, 8.0, 14], [9.2, 9.7, -9], [10.15, -7], [10.7, -5]],
        spine: [[0, 0.8, [0, 0, 0, -1, -1]], [2.1, 2.5, [0, -1, -2, -3, -3]], [3.75, [0, 1, 1, 1, 1]], [5.4, 5.9, [0, 0, 0, 0, 0]], [7.6, 8.0, [0, 1, 1, 1, 1]], [9.2, 9.7, [0, -1, -2, -3, -3]]],
        neck: [[0, 0.8, 4], [1.7, -9], [2.1, 2.5, -10], [3.75, 0], [5.4, 5.9, -9], [7.6, 8.0, 0], [9.2, 9.7, -10], [10.7, -9]],
        girdle: [[0, 0.8, [0, 12]], [2.1, 2.5, [16, 6]], [3.75, [8, 0]], [5.4, 5.9, [12, 0]], [7.6, 8.0, [8, 0]], [9.2, 9.7, [16, 6]]], mid: [[0, 4.0, mid], [5.4, 5.6, mid - 0.02], [7.0, 11.6, mid]],
      },
      load: [[0, 4.5, 0.7], [5.4, 5.55, 0], [6.6, 11.6, 0.7]],
      angle: [[0, 0.8, -P], [2.1, 2.5, -0.81 * P], [3.75, -0.25 * P], [5.4, 5.9, 0], [7.6, 8.0, -0.25 * P], [9.2, 9.7, -0.81 * P]],
      way: [{ from: 0, to: 0.8, on: 'at', at: [2.0, mid + 0.02] }, { from: 2.1, to: 2.5, on: 'chest', y: 1.36 }, { from: 3.75, on: 'lap' }, { from: 4.65, on: 'front', y: 0.57, gap: 0.01 }, { from: 5.4, to: 5.9, on: 'floor', gap: 0.012, held: 0 }, { from: 6.75, on: 'front', y: 0.6, gap: 0.01 }, { from: 7.6, to: 8.0, on: 'lap' }, { from: 9.2, to: 9.7, on: 'chest', y: 1.365 }, { from: 10.15, on: 'chest', y: 1.3 }],
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.9, quadriceps: 0.9, gluteal: 0.9, triceps: 0.6, hamstring: 0.5, trapezius: 0.5, lower_back: 0.5 }, tracks: (o) => ({ log: [round(o.y), round(o.z), round(o.a, 1e5)] }), gear: () => [G],
    });
  },

  // Толстая труба между блинами вместо камня: руки обнимают её снизу, с пола на бёдра, потом таз разгибается и она поднимается по телу на грудь
  'n27': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.15, z: 0, yaw: 10 }, shape = roll(0.15, 0.36), hand = openHand(fig, { spread: 2, curl: [16, 26, 16], thumb: { thumb_01: { flexion: 4, abduction: 12, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 14 } } }, log), mid = b.arch(feet);
    for (const s of SIDES) b.fingers[s] = hand.fingers;
    const phases = [{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.3 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }], total = 8;
    const low = { n: [0, -0.5, 0.87], d: [0.3, -0.87, -0.5], pole: [-1, 0.3, 0.4], x: -0.16 }, lap = { n: [0, -0.05, 1], d: [0.35, -1, 0], pole: [-1, 0.2, 0.2], x: -0.15 }, high = { n: [0, 0.3, 0.95], d: [0.4, -0.9, 0.3], pole: [-1, 0.2, 0], x: -0.14 };
    return haul(b, log, {
      phases, feet, shape,
      body: {
        hip: [[0, 0.8, 0.87], [2.1, 2.4, 0.47], [3.35, 0.75], [4.1, 4.6, 0.685], [5.45, 0.77], [6.3, 6.7, 0.47]], lean: [[0, 0.8, -8], [2.1, 2.4, 15], [3.35, 55], [4.1, 4.6, 92], [5.45, 55], [6.3, 6.7, 15]],
        spine: [[0, 0.8, [0, -1, -2, -2, -2]], [2.1, 2.4, [1, 2, 3, 3, 2]], [4.1, 4.6, [1, 2, 3, 3, 2]], [6.3, 6.7, [1, 2, 3, 3, 2]]], neck: [[0, 0.8, 2], [2.1, 2.4, 0], [4.1, 4.6, -10], [6.3, 6.7, 0]],
        girdle: [[0, 0.8, [16, 2]], [2.1, 2.4, [18, 0]], [4.1, 4.6, [20, 0]], [6.3, 6.7, [18, 0]]], mid: [[0, 2.6, mid], [4.1, 4.3, mid - 0.02], [5.7, 7.9, mid]],
      },
      load: [[0, 3.1, 0.8], [4.1, 4.2, 0], [5.3, 7.9, 0.8]],
      way: [{ from: 0, to: 0.8, on: 'chest', y: 1.18 }, { from: 2.1, to: 2.4, on: 'lap' }, { from: 3.35, on: 'front', y: 0.58, gap: 0.01 }, { from: 4.1, to: 4.6, on: 'floor', y: 0.225, gap: 0.012, held: 0 }, { from: 5.45, on: 'front', y: 0.62, gap: 0.01 }, { from: 6.3, to: 6.7, on: 'lap' }],
      arms: hug(hand, shape, [[0, 0.8, high], [2.1, 2.4, lap], [4.0, 4.7, low], [6.3, 6.7, lap]], total, { limb: [0.052, 0.055, 0.048, 0.036] }),
      levels: { hamstring: 1, gluteal: 1, lower_back: 0.9, biceps: 0.5, quadriceps: 0.55, trapezius: 0.5, forearm: 0.5 }, tracks: (o) => ({ haul: [round(o.y), round(o.z), 0] }), gear: () => [{ kind: 'strongload', what: 'drum', r: 0.15, half: 0.36, plates: [25, 20] }],
    });
  },

  // Покрышка плашмя: грудь на краю, пальцы под ним; ноги поднимают край, под него встаёт колено, ладони толкают — и она падает, а человек шагает следом
  'n823': (fig, log) => {
    const R = 0.58, W = 0.44, top = 0.014, b = new Body(fig), hooked = openHand(fig, { spread: 2, curl: [6, 58, 26] }, log), flat = openHand(fig, { spread: 5, curl: [0, 2, 2] }, log), go = 2 * R + W, late = 0.3, total = 5.8 + late;
    const home = { x: 0.23, z: -0.62, y: 0.004, yaw: 32, heel: 36 }, next = { ...home, z: home.z + go };
    // пока покрышка лежит на колене, руки перехватываются: на это даётся ещё late секунд
    const wait = (nodes) => nodes.map((n) => [...n.slice(0, -1).map((t) => (t > 1.86 ? t + late : t)), n.at(-1)]);
    return flipping(b, log, {
      r: R, width: W, top, total, off: 2.97 + late, first: 2.62, cam: [1.0, 4.1 + late], press: [0, 1.5, 0.9, 0.4],
      angle: wait([[0, 0.5, 0], [1.1, 18], [1.45, 35], [1.8, 50], [2.15, 65], [2.6, 90], [2.97, 113], [3.4, 146]]),
      body: [...wait([[0, 0.5, { y: 0.475, z: -0.39, lean: 72 }], [1.1, { y: 0.645, z: -0.26, lean: 59 }], [1.45, { y: 0.75, z: -0.03, lean: 47 }], [1.8, { y: 0.77, z: 0.07, lean: 41 }]]), [2.0, { y: 0.765, z: 0.15, lean: 40 }], ...wait([[2.18, { y: 0.67, z: 0.14, lean: 44 }], [2.6, { y: 0.69, z: 0.44, lean: 42 }], [2.97, { y: 0.75, z: 0.76, lean: 33 }], [3.5, { y: 0.845, z: 0.93, lean: 14 }], [3.85, { y: 0.852, z: 1.01, lean: 9 }], [5.65, { y: 0.475, z: -0.39 + go, lean: 72 }]])],
      spine: wait([[0, 0.5, [1, 1, 1, 0, 0]], [1.8, [0, 0, 0, 0, 0]], [3.6, 3.9, [0, 0, 0, 0, 0]]]), neck: wait([[0, 0.5, -9], [1.8, -8], [2.97, -5], [3.6, 3.9, 0]]), girdle: wait([[0, 0.6, [14, 2]], [1.9, [6, 0]], [2.2, [-6, 0]], [2.97, [16, 0]], [3.6, 4.0, [0, 0]], [5.4, [14, 2]]]),
      feet: {
        r: [...wait([[0, 0.6, home], [1.32, { ...home, y: 0.007, heel: 56 }], [1.58, { x: 0.17, z: -0.26, y: 0.13, yaw: 16, heel: 54 }]]), [2.0, { knee: true, x: 0.12, yaw: 5, heel: 36 }], ...wait([[2.42, { x: 0.13, z: 0.42, yaw: 8, heel: 4 }], [3.0, { x: 0.13, z: 0.42, yaw: 8, heel: 44 }], [3.18, { x: 0.18, z: 0.72, y: 0.06, yaw: 20, heel: 30 }], [3.38, 4.3, { ...next, y: 0, heel: 0 }], [5.6, next]])],
        l: wait([[0, 0.6, home], [0.94, { ...home, y: 0.006, heel: 48 }], [1.13, { x: 0.18, z: -0.36, y: 0.05, yaw: 18, heel: 40 }], [1.33, { x: 0.14, z: -0.08, yaw: 8, heel: 6 }], [2.52, { x: 0.14, z: -0.08, y: 0.007, yaw: 8, heel: 54 }], [2.72, { x: 0.15, z: 0.32, y: 0.06, yaw: 10, heel: 36 }], [2.92, { x: 0.15, z: 0.72, yaw: 12, heel: 0 }], [3.48, { x: 0.15, z: 0.72, yaw: 12, heel: 12 }], [3.64, { x: 0.19, z: 0.85, y: 0.04, yaw: 22, heel: 14 }], [3.82, 4.3, { ...next, y: 0, heel: 0 }], [5.6, next]]),
      },
      knee: { x: 0.12, shin: 8 },
      hook: { hand: hooked, x: 0.33, from: 5.32 + late, to: 1.8, pole: V(-0.9, 0.1, -0.7), soft: 20, wrist: 0, way: wait([[0, 0.5, [R, -0.1, 4, 0]], [1.1, [R, -0.125, 14, 0]], [1.86, [R, -0.145, 24, 0]], [5.0, 5.34, [R, -0.04, 0, 0.09]], [5.58, [R, -0.1, 4, 0.02]]]), starts: [{ flexion: 70, abduction: 15, elbow: 30, supination: -60 }, { flexion: 70, abduction: 15, elbow: 30, supination: -10 }, { flexion: 60, abduction: 30, elbow: 60, supination: 10 }] },
      push: { hand: flat, x: 0.2, e: 0.07, yaw: -8, from: 2.52, to: 2.92 + late, pole: V(-0.45, -1, -0.2), starts: [{ flexion: 30, abduction: 20, elbow: 90, supination: -120 }, { flexion: 50, abduction: 20, elbow: 70, supination: -120 }, { flexion: 20, abduction: 40, elbow: 100, supination: -90 }] },
      rest: { arm: { flexion: 14, abduction: 9, rotation: -6, elbow: 26, supination: -72, hand: 0 }, fingers: mixed(flat.fingers, hooked.fingers), at: [0.32, 0.45] }, over: { flexion: -60, abduction: -4, elbow: 165, supination: -150, hand: -85 },
      phases: [{ id: 'up', dur: 0.65 }, { id: 'hold', dur: 1.13 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.12 }],
      levels: { quadriceps: 1, gluteal: 1, hamstring: 0.6, chest: 0.5, triceps: 0.5, lower_back: 0.5, calves: 0.35 }, gear: (loop) => [{ kind: 'bigtyre', r: R, width: W, road: { loop: round(loop), marks: 3, top, length: 2.5, width: 1.36, z: 0.18 } }],
    });
  },
};
