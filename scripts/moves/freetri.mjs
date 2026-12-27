// Трицепс со свободным весом: французские жимы лёжа и над головой, кикбэки, разгибания с цепями, санями и полотенцем.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body, cm } from './lib/body.mjs';
import { onBench, sit, square, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, elbows } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { cup, dress } from './lib/hands.mjs';
import { blades, onDecline, onFloor } from './lib/presses.mjs';
import { flat, person } from './lib/barbench.mjs';
import { matGear } from './lib/supine.mjs';
import { KETTLES, R, ballGap, chinTop, cupped, girdle, horned, nearHead, skull, straight, through, toHead, upper } from './lib/freetri.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { STANCE } from './biceps.mjs';

const TRI = { triceps: 1 };
/** Разгибание: начинается с согнутых рук. */
const LOW = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }];
/** То же с паузой: наверху или внизу. */
const pause = (more) => tempo(LOW.map((p) => ({ ...p, dur: more[p.id] ?? p.dur })));
const OVERHEAD = { triceps: 1, deltoid_anterior: 0.3, abs: 0.2 };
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

  // ---------- над головой ----------
  // Стоя, прямой гриф узким хватом: предплечья уходят за голову, локти остаются над ней
  'n886': (fig, log) => {
    const b = girdle(stand(new Body(fig, { slant: 12 }), { ...STANCE, feet: { x: 0.14, z: 0, yaw: 10 }, neck: [2, 2, 2], load: [[0.3, V(0, 1.7, -0.1)]] }, log));
    const grip = straight(V(-0.09, 1, 0.1).normalize(), { half: 0.13, wrist: -6 }), bend = (k) => lerp(118, 16, k);
    return elbows(fig, log, {
      b, rhythm: tempo(LOW), levels: OVERHEAD, arm: (k) => grip.spec(bend(k)), track: grip.track(bend),
      gear: (body, frames, tracks) => { nearHead(body, frames, tracks, log, 0.12); return [{ kind: 'barbell', plates: [10] }]; },
    });
  },

  // Сидя на прямой скамье, EZ-гриф: локти сгибаются только до прямого угла и смотрят вперёд
  'n1356': (fig, log) => {
    const seat = 0.43, b = girdle(sit(new Body(fig, { slant: 14 }), { top: seat, z: 0, lean: -2, spine: [1, 1, 1, 0, 0], neck: [3, 3, 3], feet: { x: 0.2, z: 0.42, yaw: 14 }, seat: [-0.2, 0.1] }, log));
    const grip = skull(V(-0.02, 1, 0.1).normalize()), bend = (k) => lerp(94, 14, k);
    return elbows(fig, log, {
      b, rhythm: tempo(LOW), levels: OVERHEAD, arm: (k) => grip.spec(bend(k)), track: grip.track(bend),
      gear: (body, frames, tracks) => { nearHead(body, frames, tracks, log); return [{ kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }, { kind: 'ezbar', plates: [10] }]; },
    });
  },

  // Стоя, одна гантель на ладонях: предплечья опускаются, пока не коснутся бицепсов
  'n764': (fig, log) => {
    const b = new Body(fig), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log);
    dress(b, C);
    stand(b, { ...STANCE, feet: { x: 0.15, z: 0, yaw: 10 }, neck: [2, 2, 2], load: [[0.2, V(0, 1.75, -0.15)]] }, log);
    const pose = cupped(b, C, { u: V(-0.08, 1, 0.2).normalize(), bend: [122, 14], tip: [5, 12] });
    const res = cycle(b, log, { rhythm: tempo(LOW), pose, levels: OVERHEAD, gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }] });
    for (const k of [0, 1]) { const { r, tilt, c } = pose(k), h = b.hand('r'); log(`${k ? 'наверху' : 'внизу'}: гантель ${c.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Стоя, гиря за «рожки»: шар всё время висит за ладонями
  'n381': (fig, log) => {
    const kg = 12, slant = 6, b = new Body(fig, { ...gripFor(fig, KETTLES[kg].r, slant, log), slant });
    girdle(stand(b, { ...STANCE, feet: { x: 0.11, z: 0, yaw: 8 }, neck: [2, 2, 2], load: [[0.15, V(0, 1.65, -0.2)]] }, log));
    const pose = horned(b, kg, { u: V(-0.05, 1, 0.16).normalize(), bend: [112, 14], tilt: [0, 64] });
    const res = cycle(b, log, { rhythm: tempo(LOW), pose, levels: OVERHEAD, gear: () => [{ kind: 'kettlebell', kg }] });
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { const { r, ball } = pose(k), h = b.hand('r'); log(`${k}: шар ${ball.toArray().map(cm).join(' ')}, до тела ${cm(ballGap(b, ball, KETTLES[kg].ball))} см, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    return res;
  },
};
