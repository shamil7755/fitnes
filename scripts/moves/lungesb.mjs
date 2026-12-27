// Выпады и зашагивания: в движении, назад с платформы, в сторону, с опорой, на петлях, в машине Смита; русский твист с касанием пола.
import { V, round } from './lib/kit.mjs';
import { Body, Y, along, at, cm, elbowTo } from './lib/body.mjs';
import { otherSide } from './lib/crunches.mjs';
import { gripFor } from './lib/grip.mjs';
import { legLevels } from './lib/lunge-kit.mjs';
import { atChest, onWaist } from './lib/lunges2-arms.mjs';
import { walking } from './lib/lunges2-walk.mjs';
import { barOnBack } from './lib/squat-body.mjs';
import { railJump, sideLunge, splitSquat } from './lib/lungesb-split.mjs';
import { barred, edgeRow, stepping, withRod } from './lib/lungesb-step.mjs';
import { trxSplit } from './lib/lungesb-trx.mjs';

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
};
