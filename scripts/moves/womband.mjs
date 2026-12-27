// Резинки: петля над коленями и на лодыжках, длинная лента в руках.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { square, stand } from './lib/base.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { strap } from './lib/bands-ring.mjs';
import { STRAIGHT } from './lib/cabtri.mjs';
import { cycle } from './lib/cycle.mjs';
import { elbows } from './lib/elbow.mjs';
import { KICK } from './lib/freetri.mjs';
import { atChest } from './lib/lunges2-arms.mjs';
import { lunges } from './lib/lunges2-step.mjs';
import { underfoot } from './lib/rotators-band.mjs';
import { legAlong, legDown, lieOnArm, matGear, palmAhead, ray } from './lib/sidelying.mjs';
import { squatting, stance, tell } from './lib/squat-body.mjs';
import { BACK, LOOSE, SQUAT, armsAhead, mix, quads } from './lib/squats2.mjs';
import { BODY, backPress, behindHead, held, palmOnThigh, sole } from './lib/womband-long.mjs';
import { aside, behind, legAway } from './lib/womband-stand.mjs';
import { bandSkin, kneeLoop, kneesApart, loopOn, poses, pulses, thighOut } from './lib/womband.mjs';

const GLUTES = { gluteus_maximus: 1, gluteus_medius: 0.9, gluteus_minimus: 0.8 };
/** Стопы на ширине плеч, колени разведены чуть сильнее носков. */
const WIDTH = stance({ x: 0.2, yaw: 16, knee: 28 });
/** Поочерёдный шаг назад: внизу и стоя — короткие остановки. */
const STEP = [{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 2.3, next: true }];
/** Шаг назад на носок, как в обычном выпаде назад, но короче и мельче: петля не пускает бёдра далеко. */
const BACKWARD = {
  air: [0.09, 0.63], tilt: [[0, 0], [0.1, 14], [0.34, 34], [0.63, 43], [1, 55]], lift: 0.055, peak: 0.42, soft: 1.4,
  y: (low) => [[0, 0.872], [0.3, 0.84], [0.56, 0.73], [1, low]],
  push: (c0, c1) => ({ x: [[0.05, 0.09], [0.5, 0.09], [0.74, 0]], z: [[0, c0], [0.08, 0.1], [0.38, 0.1], [0.5, -0.45], [0.6, -0.45], [0.78, c1]] }),
};
/** Усилие с остановкой: начинается с самого сильного натяжения. */
const OPEN = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }];

export const moves = {
  // ---------- петля над коленями ----------
  // Стопы на ширине плеч, таз идёт назад и вниз, руки поднимаются вперёд
  'n100490': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), feet = WIDTH, lean = [34, 3];
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const arms = (u) => { b.pitch = mix(lean, u); armsAhead(b, { up: mix([86, 4], u), side: mix([2, 8], u), bend: mix([10, 14], u), twist: mix([-45, -8], u), protraction: mix([10, 0], u) }); };
    const body = squatting(b, { feet, lean, knee: [116, 8], neck: [-7, -1], extra: arms });
    const loop = kneeLoop(b, { worlds: poses(b, body) });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    const res = cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...quads(0.9), ...GLUTES, adductor_magnus: 0.4, lower_back: 0.3, hamstring: 0.3 },
      pose: (u) => { body(u); return { tracks: loop.tracks(b.world()) }; }, gear: (_, tracks) => [loop.gear(tracks, log)],
    });
    bandSkin(b, res, log);
    return res;
  },

  // Та же стойка: таз ходит на 5–10 см у самой нижней точки, ноги не выпрямляются
  'n100528': (fig, log) => {
    const b = new Body(fig), feet = WIDTH;
    b.spine = BACK; b.hipsAt(V(0, 0.6, 0)); b.pitch = 32; b.steps(feet);
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.13, 0.27)) }, log);
    const body = squatting(b, { feet, lean: [33, 31], knee: [117, 105], neck: [-6, -6] });
    const loop = kneeLoop(b, { worlds: poses(b, body, [0, 1]) });
    for (const u of [1, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    const res = cycle(b, log, {
      rhythm: pulses(4, 16 / 15), levels: { ...quads(1), ...GLUTES, adductor_magnus: 0.4, lower_back: 0.3 },
      pose: (u) => { body(u); return { tracks: loop.tracks(b.world()) }; }, gear: (_, tracks) => [loop.gear(tracks, log)],
    });
    bandSkin(b, res, log);
    return res;
  },

  // Шаг назад: колено передней ноги над стопой, руки сложены перед грудью, ноги меняются
  'n100496': (fig, log) => {
    const { b, hands } = atChest(fig, log);
    const res = lunges(fig, log, { b, hands, dir: -1, rhythm: STEP, levels: { quads: 1, glute: 1, medius: 0.8, hams: 0.45, inner: 0.3, calf: 0.3 }, T: { x: 0.115, hip: 0.42, heel: 55, shin: 0.07, lean: [2, 8], gap: 0.09 }, go: BACKWARD, check: true });
    return loopOn(b, res, { above: 0.11, reach: 0.1, rows: 11, less: -3, tight: 1.1 }, log);
  },

  // Сидя на краю стула: стопы стоят на месте, колени расходятся в стороны
  'n100719': (fig, log) => {
    const b = new Body(fig), CHAIR = { kind: 'stretchchair', x: 0, z: -0.4, height: 0.94, half: 0.225, r: 0.016, turn: 0 };
    b.pitch = 4; b.spine = { flexion: [-1, -1, 0, 0, 0] }; b.neck = { flexion: [-1, 0, 0] };
    const body = kneesApart(b, { top: 0.481, seat: [-0.3, CHAIR.z + 0.48], feet: { x: 0.17, z: 0.4, yaw: 10 }, x: [0.125, 0.29] }, log);
    body(0);
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.14, 0.27)) }, log);
    const loop = kneeLoop(b, { above: 0.095, worlds: poses(b, body, [0, 0.5, 1]) });
    for (const u of [0, 0.5, 1]) { const l = body(u); log(`u ${u}: колени ${l.map((k) => k.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((k) => k.miss.toFixed(1)).join(' ')}, бедро наружу ${thighOut(b).toFixed(0)}°, колено ${b.joint('shin_r').toArray().map((v) => (v * 100).toFixed(1)).join(' ')}`); }
    const res = cycle(b, log, {
      rhythm: tempo(OPEN), levels: { gluteus_medius: 1, gluteus_minimus: 0.9, gluteus_maximus: 0.8, tensor_fasciae_latae: 0.35, piriformis: 0.35 },
      pose: (u) => { body(u); return { tracks: loop.tracks(b.world()) }; }, gear: (_, tracks) => [CHAIR, loop.gear(tracks, log)],
    });
    bandSkin(b, res, log);
    return res;
  },

  // Лёжа на левом боку: нижняя нога согнута и лежит, верхняя прямая поднимается и растягивает петлю
  'n100481': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 22, bend: 78 }), body = (u) => legAlong(b, 'r', { dir: ray(lerp(3, 0, u), lerp(-2, 34, u)), foot: 4 });
    lieOnArm(b, { legs: () => { low(); body(0); } }, log);
    const put = palmAhead(b, {}, log), loop = kneeLoop(b, { worlds: poses(b, body, [0, 0.5, 1]) });
    const res = cycle(b, log, {
      rhythm: tempo(OPEN), levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.35, 'tensor_fasciae_latae@r': 0.35 },
      pose: (u) => { body(u); put(); return { tracks: loop.tracks(b.world()) }; }, gear: (_, tracks) => [matGear(0.12, 2), loop.gear(tracks, log)],
    });
    bandSkin(b, res, log);
    return res;
  },

  // ---------- петля на лодыжках ----------
  // Стоя на левой ноге, левая рука на спинке стула: прямая правая нога идёт в сторону, корпус отвесный
  'n100491': (fig, log) => legAway(fig, log, {
    end: (f) => aside(f, { a: 32 }), rhythm: tempo(OPEN),
    levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.35, 'tensor_fasciae_latae@r': 0.35, 'gluteus_medius@l': 0.35 },
  }),

  // То же место: прямая правая нога идёт назад, поясница не прогибается
  'n100492': (fig, log) => legAway(fig, log, {
    end: (f) => behind(f, { a: 24 }), lean: 6, roll: 2, rhythm: tempo(OPEN),
    levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.5, 'gluteus_medius@r': 0.35, 'gluteus_medius@l': 0.35, lower_back: 0.25 },
  }),

  // ---------- длинная лента в руках ----------
  // Шаг вперёд, лента за спиной под лопатками и под руками: кулаки идут от груди вперёд и чуть вверх
  'n100512': (fig, log) => backPress(fig, log, {
    stance: { feet: { r: { x: 0.12, z: -0.3, yaw: 16 }, l: { x: 0.11, z: 0.1, yaw: 8 } }, hip: 0.846, lean: 6, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, y: 1.19,
    from: [0.09, -0.125, 0.15], to: [0.005, -0.045, 0.555], axis: [V(0, -1, 0), V(0, -1, 0)], pole: [V(-0.6, -0.95, -0.2), V(-0.7, -0.75, 0)], girdle: [{ protraction: -10, elevation: -4 }, { protraction: 6, elevation: -4 }],
    rhythm: tempo(OPEN), levels: { chest: 1, deltoid_anterior: 0.5, triceps: 0.5 },
  }),

  // Стоит на середине ленты: локти у корпуса, работает только локоть
  'n100509': (fig, log) => {
    const thick = 0.0045, b = stand(new Body(fig, held(fig, log)), { feet: { x: 0.105, y: thick, z: 0, yaw: 8 }, hip: 0.874, lean: 1, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), u = V(-0.2, -1, 0.05).normalize(), m = square(u, V(-0.1, 0, 1));
    const res = elbows(fig, log, {
      b, grips: 'rl', rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }]), levels: { biceps: 1, brachialis: 0.7, brachioradialis: 0.4, forearm: 0.35 },
      arm: (k) => ({ u, m, bend: lerp(16, 124, k), twist: 88, wrist: 2 }), gear: (body, frames, tracks) => [underfoot(body, frames, tracks, { width: 0.045, thick, tight: 1.12 }, log)],
    });
    bandSkin(b, res, log, { body: BODY });
    return res;
  },

  // Наклон, правая стопа стоит на конце ленты, левая ладонь на бедре: правое плечо вдоль корпуса, предплечье идёт назад до прямой руки.
  // Ладонь повёрнута вполоборота назад: иначе в конце прядь выходит вдоль самого кулака и лента переворачивается
  'n100529': (fig, log) => {
    const thick = 0.0045, b = new Body(fig, held(fig, log));
    stand(b, { feet: { r: { x: 0.112, y: thick, z: 0.02, yaw: 5 }, l: { x: 0.13, z: 0.02, yaw: 8 } }, hip: 0.78, lean: 58, spine: [2, 2, 1, 0, 0], neck: [-8, -8, -8] }, log);
    palmOnThigh(b, 'l', { k: 0.68, dir: V(-0.6, -1, 0.5), pole: V(1, 0.1, -0.3) }, log);
    const u = V(-0.2, 0.09, -1).normalize(), m = square(u, V(-0.24, -1, 0));
    const res = elbows(fig, log, {
      b, only: true, grips: 'r', rhythm: KICK, levels: { 'triceps@r': 1, 'deltoid_posterior@r': 0.35, lower_back: 0.3 }, arm: (k) => ({ u, m, bend: lerp(94, 14, k), twist: -38, wrist: 0 }),
      gear: (body, frames, tracks) => [strap('kick', [{ fist: 'r' }, ...sole(body, 'r', { world: frames[0].world })], { width: 0.042, thick, loop: false, tight: 1.12 }).gear(tracks, log)],
    });
    bandSkin(b, res, log, { body: BODY });
    return res;
  },

  // Левый кулак держит ленту за спиной у лопаток, правое плечо у головы смотрит вверх: разгибается только локоть
  'n100510': (fig, log) => {
    const u = V(-0.12, 1, 0.02).normalize(), m = square(u, V(0.16, 0, -1));
    return behindHead(fig, log, {
      stance: { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 0, spine: [0, 0, 0, 0, 0], neck: [3, 2, 0] }, girdle: { r: { protraction: 8, elevation: 8 }, l: { protraction: -4, elevation: 0 } },
      arm: (k) => ({ u, m, bend: lerp(126, STRAIGHT, k), twist: -80 }), low: { x: -0.01, y: 1.19, axis: V(0.06, -1, 0.13).normalize(), pole: V(0.5, -1, -0.5) },
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), levels: { 'triceps_long@r': 1, 'triceps@r': 0.85 },
    });
  },
};
