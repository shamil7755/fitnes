// Выпады и зашагивания: в движении, назад с платформы, в сторону, с опорой, на петлях, в машине Смита; русский твист с касанием пола.
import { V, round, tempo } from './lib/kit.mjs';
import { Body, X, Y, along, at, cm, elbowTo } from './lib/body.mjs';
import { otherSide } from './lib/crunches.mjs';
import { gripFor } from './lib/grip.mjs';
import { legLevels } from './lib/lunge-kit.mjs';
import { atChest, onWaist, swinging } from './lib/lunges2-arms.mjs';
import { walking } from './lib/lunges2-walk.mjs';
import { barOnBack } from './lib/squat-body.mjs';
import { railJump, sideLunge, splitSquat } from './lib/lungesb-split.mjs';
import { oneLegStep, stepDrive } from './lib/lungesb-box.mjs';
import { barred, edgeRow, stepping, withRod } from './lib/lungesb-step.mjs';
import { trxSplit } from './lib/lungesb-trx.mjs';
import { floorTwist } from './lib/lungesb-twist.mjs';

const LEGS = { quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.35, calf: 0.3 };
/** Выпады в движении: время от нижнего положения — см. walking. */
const WALKING = {
  off: 0.62, on: 2.15, heel: 1.4, lift: 0.085, peak: 0.4, wait: [0.02, 0], turn: 3,
  y: (low) => [[0.1, low], [0.62, 0.59], [1.3, 0.85], [2.1, 0.675], [3, low]],
  com: (c, L) => [[0.05, c], [0.62, -0.2], [1.35, 0.13], [2.1, 0.485], [2.95, L + c]],
};

export const moves = {
  // Человек со штангой на плечах идёт выпадами: задняя нога сразу шагает в следующий выпад, под ногами едет дорожка
  'n66': (fig, log) => {
    const { b, hands, rod } = barred(fig, log, { plates: [10] });
    return withRod(walking(fig, log, { b, hands, floor: 0.012, levels: LEGS, T: { hip: 0.49, heel: 60, shin: 0.09, lean: [4, 7], gap: 0.03 }, go: WALKING }), rod);
  },
  // То же без штанги, руки на поясе
  'n95': (fig, log) => walking(fig, log, { ...onWaist(fig, log), floor: 0.012, levels: LEGS, T: { hip: 0.5, heel: 60, shin: 0.09, lean: [2, 6], gap: 0.03 }, go: WALKING }),
  // Выпады вперёд без остановок: ни внизу, ни стоя нет паузы, следующая нога шагает сразу
  'n1559': (fig, log) => stepping(fig, log, {
    ...onWaist(fig, log), dir: 1, first: 'l', levels: LEGS, T: { hip: 0.5, heel: 60, shin: 0.1, lean: [2, 8] }, ends: [4, -4],
    rhythm: [{ id: 'touch', dur: 0.07 }, { id: 'up', dur: 1.25 }, { id: 'top', dur: 0.07 }, { id: 'down', dur: 1.35, next: true }],
    go: {
      rate: 3.3, air: [0.1, 0.63], tilt: [[0, 0], [0.11, 19], [0.36, 8], [0.61, -13], [0.76, 0]], heel: [[0.2, 0], [0.6, 36], [1, 60]], lift: 0.075, peak: 0.36,
      y: (low, up) => [[0, up], [0.3, 0.838], [0.575, 0.735], [1, low]],
      push: (c0, c1) => ({
        x: [[0.07, 0.09], [0.57, 0.09], [0.74, 0]], z: [[0.02, c0], [0.3, 0.16], [0.53, 0.18], [0.6, 0.78], [0.7, 0.78], [0.8, c1]],
        back: { x: [[0.07, 0.09], [0.57, 0.09], [0.74, 0]], z: [[0.02, c0], [0.2, 0.09], [0.52, 0.17], [0.6, 0.78], [0.7, 0.78], [0.8, c1]] },
      }),
    },
  }),
  // Обе стопы на низкой платформе; шаг назад на пол, колено опускается до пола, пауза
  'n258': (fig, log) => {
    const { b, hands, rod } = barred(fig, log, { plates: [10] }), top = 0.12, box = { kind: 'stepbox', top, width: 0.7, depth: 0.42, at: [0, 0.1] };
    const res = stepping(fig, log, {
      b, hands: { ...hands, gear: () => [...hands.gear(), box] }, dir: -1, rise: top, levels: LEGS, T: { hip: 0.5, heel: 60, shin: 0.105, lean: [4, 14], gap: 0.004 },
      rhythm: [{ id: 'touch', dur: 0.7 }, { id: 'up', dur: 2.0 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 2.2, next: true }],
      go: {
        air: [0.09, 0.62], tilt: [[0, 0], [0.1, 14], [0.34, 34], [0.62, 43], [1, 60]], lift: 0.05, peak: 0.42, when: { z: [0.02, 0.86], y: [0.3, 1] },
        y: (low, up) => [[0, up], [0.3, up - 0.085], [0.64, 0.635], [1, low]],
        push: (c0, c1) => ({ x: [[0.05, 0.09], [0.5, 0.09], [0.74, 0]], z: [[0, c0], [0.08, 0.1], [0.38, 0.1], [0.5, -0.5], [0.6, -0.5], [0.78, c1]] }),
      },
    });
    edgeRow(b, res.frames, log, { top, back: box.at[1] - box.depth / 2 });
    return withRod(res, rod);
  },

  // Широкий шаг в сторону: правая нога сгибается и держит вес, левая остаётся прямой, обе стопы на полу целиком
  'n1108': (fig, log) => {
    const { b, hands } = atChest(fig, log, { down: 0.1, ahead: 0.28 });
    return otherSide(fig, sideLunge(fig, log, {
      b, set: hands.set, T: { hip: 0.47, knee: 112, straight: 7, lean: [2, 36], yaw: 14 },
      rhythm: [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 2.2 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.3 }],
      levels: { ...legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.9 }, 'l'), 'abductors@r': 0.5 },
    }));
  },
  // Правая нога впереди, левая рука держится за стойку только для равновесия
  'n1640': (fig, log) => {
    const { b, hands } = onWaist(fig, log), post = { kind: 'post', x: 0.46, z: 0, r: 0.026, height: 1.35 }, P = V(-post.x, 1.04, 0), pole = V(-0.5, -1, -0.35);
    let waist, held, off = 0;
    // считается слева направо: впереди левая, держится правая рука; готовое отражается
    const set = (first) => {
      if (waist) b.arm.r = { ...waist };
      hands.set(first); waist = { ...b.arm.r };
      if (first) { b.grasp({ ...gripFor(fig, post.r + 0.0025, 8, log), slant: 8 }, ['r']); return; }
      if (!held) { P.z = round(b.joint('upper_arm_r').z + 0.3); b.aimAt('r', P.clone().add(V(0.06, 0, -0.05)), pole, 0); } else b.arm.r = { ...held };
      const r = b.reach('r', (h) => [at(h.hold, P, 3000), along(h.dir, Y.clone().negate(), 40), elbowTo(h, pole, 30)], { iters: held ? 40 : 200 });
      held = { ...b.arm.r }; off = Math.max(off, r.error);
    };
    const res = splitSquat(fig, log, {
      b, set, T: { hip: 0.5, heel: 60, shin: 0.085, lean: [2, 4], gap: 0.03, up: 48, open: 22 }, drift: -0.045,
      rhythm: [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }], levels: legLevels({ quads: 1, glute: 0.9, medius: 0.35, hams: 0.4, inner: 0.35 }, 'l'),
      gear: () => [{ ...post, z: P.z }],
    });
    log(`стойка у z ${cm(P.z)}, рука: ошибка до ${off.toFixed(2)}, ${b.text('r')}`);
    return otherSide(fig, res);
  },
  // Гриф ходит по отвесным направляющим над тазом; обе стопы на полу, задняя на носке
  'n1391': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), half = 0.32;
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 }; b.pitch = 6; b.hipsAt(V(0, 0.87, 0));
    const bar = barOnBack(b, { half }, log);
    let z;
    const res = splitSquat(fig, log, {
      b, T: { hip: 0.5, heel: 60, shin: 0.07, lean: [5, 9], spine: [-0.6, -1], neck: [-3, -2], gap: 0.03, up: 46, open: 20 }, keep: () => bar(),
      rhythm: [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }], levels: legLevels({ quads: 1, glute: 0.9, medius: 0.3, hams: 0.45, inner: 0.35 }, 'l'),
      track: () => { const p = bar(); z ??= round(p.z); return { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), z] } }; },
      gear: (frames) => [{ kind: 'smith', z, half: 0.6, height: 2.1, plates: [15], stop: round(Math.min(...frames.map((f) => bar(f.world).y)) - 0.14) }],
    });
    log(`гриф ходит в z ${cm(z)}, вбок от направляющих до ${(Math.max(...res.frames.map((f) => Math.abs(bar(f.world).z - z))) * 1000).toFixed(2)} мм`);
    return otherSide(fig, res);
  },
  // Гриф на направляющих лежит на верху спины; толчок, в воздухе ноги меняются местами, мягкое приземление в выпад
  'n439': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), half = 0.32, plates = [5];
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 }; b.pitch = 6; b.hipsAt(V(0, 0.87, 0));
    const bar = barOnBack(b, { half }, log);
    return railJump(fig, log, {
      b, bar, share: 30 / 72, frames: 39, air: 11, start: 9, lift: 0.17, knee: 27, T: { hip: 0.47, heel: 62, shin: 0.08, lean: [6, 10], gap: 0.055 },
      levels: legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.5, calf: 0.7 }),
      gear: (path) => [{ kind: 'smith', z: round(path[0].z), half: 0.6, height: 2.1, plates, stop: round(Math.min(...path.map((p) => p.y)) - 0.14) }],
    });
  },
  // Подъём задней стопы лежит в люльке петли, крепление сверху позади; почти весь вес — на передней ноге
  'n816': (fig, log) => {
    const { b, hands } = atChest(fig, log, { down: 0.1, ahead: 0.27 });
    return trxSplit(fig, log, {
      b, set: hands.set, F: 'r', foot: { x: 0.085, z: 0, yaw: 6 }, loop: { height: 0.46, z: [-0.83, -0.63], x: 0.1 }, anchor: [2.2, -0.73], mast: -1.23, base: [-1.47, -0.12], half: 0.42,
      T: { knee: [100, 13], lean: [26, 8], neck: [-7, -2], drop: [24, 42], curl: [32, 50], side: 0.045, share: [0.66, 0.81], gap: 0.075 },
      rhythm: [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }], levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.35 }, 'r'),
    });
  },
  // Правая стопа на высоком ящике, левая висит за его краем и не помогает; левая рука держит ленту, которая висит на раме
  'n684': (fig, log) => {
    const { b, hands } = onWaist(fig, log), top = 0.58, foot = { x: 0.07, z: 0, y: top, yaw: 5, pole: V(-0.12, 0, 1) }, back = -0.08, cage = { kind: 'powercage', half: 0.58, front: 0.45, back: -0.78, height: 2.45, hook: 1.3, stop: 0.3 };
    const R = 0.0165, P = V(0.17, 1.66, 0.44), pole = V(0.5, -1, -0.3), beam = V(P.x, cage.height - 0.035, cage.front);
    let held;
    b.shift.y = top;
    // правая кисть на поясе, левая держит нижний конец ленты
    const set = () => {
      hands.set(); b.fingers.r ??= {};
      if (held) b.arm.l = { ...held }; else { b.grasp({ ...gripFor(fig, 0.011, 6, log), slant: 6 }, ['l']); b.aimAt('l', P.clone().add(V(0, 0, -0.07)), pole, 0); }
      b.reach('l', (h) => [at(h.hold, P, 3000), along(h.dir, X, 40), elbowTo(h, pole, 30)], { iters: held ? 25 : 200, wrist: -10 });
      held = { ...b.arm.l };
    };
    const res = oneLegStep(fig, log, {
      b, set, foot, back, gap: 0.025, T: { knee: [120, 6], lean: [43, 3], spine: [0.8, -0.3], neck: [-9, -1], leg: [-4, -11], bend: [17, 32], toe: [-6, -18] }, over: { x: -0.004, z: [-0.01, 0] },
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.3 }]), levels: legLevels({ quads: 1, glute: 1, medius: 0.5, hams: 0.45, inner: 0.35 }, 'r'),
      gear: () => [cage, { kind: 'squatbox', top, width: 0.5, depth: 0.42, z: round(back + 0.42) }, { kind: 'band', loop: true, over: [{ at: [beam.x, beam.y, beam.z, 0, 0, -Math.SQRT1_2, Math.SQRT1_2].map((v) => round(v, 1e5)), r: R }, { fist: 'l' }], width: 0.034, thick: 0.0045, rest: 1.52 }],
    });
    log(`рука: ${b.text('l')}, мимо ленты до ${(Math.max(...res.frames.map((f) => b.hand('l', f.world).hold.distanceTo(P))) * 1000).toFixed(2)} мм`);
    return res;
  },
  // Шаг на платформу, стоя на ней — колено второй ноги вверх, шаг обратно; ноги меняются
  'n794': (fig, log) => {
    const top = 0.37;
    return stepDrive(fig, log, {
      ...swinging(fig), top, floor: 0.45, up: { z: 0.36, y: top + 0.49 }, edge: -0.085, lean: [2, 24, 2],
      W: { hold: 0.55, down: 1.6, off: 1.85, land: 2.7, step: 2.85, on: 3.75, lift: 4.05, end: 5.15 },
      phases: (w) => [['top', w.hold], ['down', w.land - w.hold], ['touch', w.step - w.land], ['up', w.end - w.step]],
      levels: { quads: 1, glute: 1, medius: 0.5, hams: 0.4, inner: 0.3, calf: 0.3 }, gear: () => [{ kind: 'stepbox', top, width: 0.56, depth: 0.42, at: [0, 0.125] }],
    });
  },

  // Сидя с отклоном назад, стопы на весу: корпус поворачивается вправо и влево, обе руки каждый раз касаются пола сбоку от таза
  'n1564': (fig, log) => floorTwist(fig, log, {
    trunk: { pitch: -46, flexion: [3, 3, 2, 1, 0], neck: [6, 6, 6], turn: [7, 10, 13, 13, 12], bend: [2, 3, 3, 3, 1], reach: [6, 16, -6], look: 3, head: 4, roll: 4 }, back: 0.035,
    legs: { thigh: 35, shin: -20, x: 0.05, point: 22, out: 0.3 },
    hand: {
      mid: { at: V(-0.165, 0.48, 0.05), d: V(0.35, 0, 0.93), n: V(-0.3, 0.95, 0), pole: V(-1, -0.3, 0) },
      near: { at: [-0.41, -0.17], d: V(0.0, -0.65, 0.75), n: V(-0.3, 0.7, 0.6), pole: V(-1, 0.1, -0.8) },
      far: { at: [0.3, -0.08], d: V(0.3, -0.93, 0.1), n: V(0.55, 0.3, 0.78), pole: V(0.15, 0.5, 0.85) },
    },
    mat: { z: 0.1, width: 1, length: 1.5 },
    levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.7, lower_back: 0.35, iliacus: 0.45, psoas_major: 0.45, rectus_femoris: 0.4 },
  }),
};
