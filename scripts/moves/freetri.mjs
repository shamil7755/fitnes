// Трицепс со свободным весом: французские жимы лёжа и над головой, кикбэки, разгибания с цепями, санями и полотенцем.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { onBench, square } from './lib/base.mjs';
import { elbows } from './lib/elbow.mjs';
import { blades, onDecline, onFloor } from './lib/presses.mjs';
import { flat, person } from './lib/barbench.mjs';
import { matGear } from './lib/supine.mjs';
import { R, chinTop, nearHead, skull, straight, through, toHead, upper } from './lib/freetri.mjs';
import { FLAT, LYING } from './bench-press.mjs';

const TRI = { triceps: 1 };
/** Разгибание: начинается с согнутых рук. */
const LOW = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }];
/** То же с паузой: наверху или внизу. */
const pause = (more) => tempo(LOW.map((p) => ({ ...p, dur: more[p.id] ?? p.dur })));
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };

export const moves = {
  // ---------- лёжа со штангой ----------
  // Голова у края скамьи, плечи вытянуты за голову вдоль пола: предплечья свисают за краем скамьи и поднимаются до одной линии с плечами
  'n444': (fig, log) => {
    const bench = { ...FLAT, from: -0.24, length: 1.14 }, b = blades(onBench(person(fig, 14), { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), [2, 12]);
    const u = upper(84, 0.17), grip = straight(u, { half: 0.17, wrist: -6, m: square(u, V(0, -1, 0)) }), bend = (k) => lerp(96, 12, k);
    return elbows(fig, log, {
      b, rhythm: pause({ top: 1.0 }), levels: TRI, arm: (k) => grip.spec(bend(k)), track: grip.track(bend),
      gear: (body, frames, tracks) => { nearHead(body, frames, tracks, log, 0.1); return [{ kind: 'bench', ...bench, alone: true }, { kind: 'barbell', plates: [10] }]; },
    });
  },

  // Голова свисает с края скамьи, гриф опускается к подбородку: плечи отклонены к ногам
  'n445': (fig, log) => {
    const bench = { ...FLAT, from: -0.075, length: 1.18 }, b = blades(onBench(new Body(fig, { slant: 14 }), { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet, head: -13 }, log), [-6, -4]);
    const chin = chinTop(b), low = through(b, (lean) => skull(upper(lean), { wrist: -14 }), V(0, chin.y + R + 0.008, chin.z), [-24, 128], log), bend = (k) => lerp(low.bend, 8, k);
    return elbows(fig, log, {
      b, rhythm: pause({ top: 1.0 }), levels: TRI, arm: (k) => low.grip.spec(bend(k)), track: low.grip.track(bend),
      gear: (body, frames, tracks) => { nearHead(body, frames, tracks, log); return [{ kind: 'bench', ...bench, alone: true }, { kind: 'ezbar', plates: [10] }]; },
    });
  },

  // Скамья вниз головой, ноги под валиками, плечи отвесны, гриф опускается ко лбу
  'n201': (fig, log) => {
    const b = person(fig, 12), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log), grip = skull(upper(3));
    blades(b, [-4, -4]);
    const low = toHead(b, grip, { from: 96 }, log), bend = (k) => lerp(low, 12, k);
    return elbows(fig, log, {
      b, rhythm: tempo(LOW), levels: TRI, arm: (k) => grip.spec(bend(k)), track: grip.track(bend),
      gear: (body, frames, tracks) => { nearHead(body, frames, tracks, log); return [G, { kind: 'ezbar', plates: [10] }]; },
    });
  },

  // На полу: блины каждый раз ложатся на пол за головой, и штанга на мгновение стоит без нагрузки
  'n1316': (fig, log) => {
    const mat = matGear(0.42, { width: 0.68, length: 1.8 }), b = person(fig, 12);
    onFloor(b, { floor: mat.thick, feet: { x: 0.17, z: 0.42, yaw: 10 } }, log);
    blades(b, [0, 2]);
    const low = through(b, (lean) => skull(upper(lean, 0.06)), V(0, 0.1625, -0.41), [30, 91], log), bend = (k) => lerp(low.bend, 14, k);
    return elbows(fig, log, {
      b, rhythm: pause({ touch: 0.8 }), levels: TRI, arm: (k) => low.grip.spec(bend(k)), track: low.grip.track(bend),
      gear: (body, frames, tracks) => { nearHead(body, frames, tracks, log); return [mat, { kind: 'ezbar', plates: [10] }]; },
    });
  },
};
