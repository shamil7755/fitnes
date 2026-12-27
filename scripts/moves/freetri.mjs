// Трицепс со свободным весом: французские жимы лёжа и над головой, кикбэки, разгибания с цепями, санями и полотенцем.
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, cm } from './lib/body.mjs';
import { onBench, onThigh, sit, square, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, elbows } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { cup, dress } from './lib/hands.mjs';
import { blades, onDecline, onFloor } from './lib/presses.mjs';
import { person } from './lib/barbench.mjs';
import { deskGear, handleChain, hookOf, onDesk } from './lib/chainbench.mjs';
import { matGear } from './lib/supine.mjs';
import { KETTLES, R, ballGap, chestToThighs, chinTop, cupped, girdle, handOnShin, horned, kickback, nearHead, skull, straight, through, toHead, upper } from './lib/freetri.mjs';
import { mates, pulled, together, tow } from './lib/freetri-pull.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { STANCE } from './biceps.mjs';

const TRI = { triceps: 1 };
/** Разгибание: начинается с согнутых рук. */
const LOW = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }];
/** То же с паузой: наверху или внизу. */
const pause = (more) => tempo(LOW.map((p) => ({ ...p, dur: more[p.id] ?? p.dur })));
const OVERHEAD = { triceps: 1, deltoid_anterior: 0.3, abs: 0.2 };
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };

/** Короткая прямая скамья, на конце которой сидят: длинная не помещалась в кадр рядом с человеком. */
const SEAT = { kind: 'bench', top: 0.43, width: 0.28, length: 0.8, thick: 0.08, from: -0.7, alone: true };
/** Ладони друг к другу, рукоять гантели. */
const held = (fig, log, slant = 6) => new Body(fig, { ...gripFor(fig, KNURL, slant, log), slant });
/** Сидя на конце скамьи, корпус лежит почти на бёдрах, спина прямая, взгляд вперёд. */
const folded = (b, log) => { sit(b, { top: SEAT.top, z: 0, lean: 66, spine: [3, 4, 4, 3, 2], neck: [-11, -11, -9], feet: { x: 0.12, z: 0.53, yaw: 8 }, seat: [-0.2, 0.1] }, log); log(`от груди до бёдер ${chestToThighs(b).toFixed(1)} см`); return b; };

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

  // ---------- кикбэки ----------
  // Сидя на конце скамьи, работает одна рука, другая ладонь лежит на голени
  'n627': (fig, log) => {
    const b = folded(held(fig, log), log);
    handOnShin(b, {}, log);
    return kickback(fig, b, log, { only: true, levels: { 'triceps@r': 1, 'deltoid_posterior@r': 0.35 }, gear: [SEAT] });
  },

  // То же двумя руками
  'n629': (fig, log) => kickback(fig, folded(held(fig, log), log), log, { levels: { triceps: 1, deltoid_posterior: 0.35 }, gear: [SEAT] }),

  // Стоя в наклоне, свободная рука опирается о бедро ноги, стоящей впереди
  'n750': (fig, log) => {
    const b = held(fig, log);
    stand(b, { feet: { r: { x: 0.1, z: -0.12, yaw: 6 }, l: { x: 0.1, z: 0.14, yaw: 5 } }, hip: 0.79, lean: 70, spine: [2, 2, 1, 0, 0], neck: [-10, -10, -10], load: [[0.1, V(-0.2, 0.9, -0.2)]] }, log);
    onThigh(b, 'l', { k: 0.72, up: V(0.25, 0.4, 1), pole: V(1, 0.3, -0.4), slant: 0 }, log);
    return kickback(fig, b, log, { only: true, levels: { 'triceps@r': 1, 'deltoid_posterior@r': 0.35, lower_back: 0.3 }, gear: [] });
  },

  // Грудью на спинке, поднятой на 60°: тело от головы до пят — почти прямая, лопатки сведены, плечи позади корпуса
  'n1337': (fig, log) => {
    const desk = { top: 0.41, width: 0.27, thick: 0.07, back: 0.88, seat: 0.2, rise: 4, tilt: 60 }, b = girdle(held(fig, log), -10, -2);
    b.setArms({ flexion: -40, abduction: 10, elbow: 10, protraction: -10, elevation: -2 });
    onDesk(b, desk, { over: 0.02, neck: [-3, -3, -3], feet: { x: 0.27, yaw: 12, heel: 34, knee: 7 } }, log);
    return kickback(fig, b, log, { rise: 0.02, levels: { triceps: 1, deltoid_posterior: 0.35, rhomboids: 0.35 }, gear: [deskGear(desk)] });
  },

  // ---------- цепи, сани, полотенце ----------
  // Рукояти блока, на каждой висит цепь: внизу часть звеньев ложится на пол, вверху вес наибольший
  'n147': (fig, log) => {
    const lean = 28, hooks = [], bench = { ...FLAT, from: -0.24, length: 1.14 }, b = blades(onBench(person(fig, 10, { r: KNURL }, log), { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), [-4, -4]);
    const grip = straight(upper(4, 0.13), { half: 0.2, wrist: -8 }), bend = (k) => lerp(108, 13, k);
    return elbows(fig, log, {
      b, rhythm: pause({ top: 0.9 }), levels: TRI, grips: 'r', arm: (k) => grip.spec(bend(k)), track: (h) => { hooks.push(hookOf(h, lean)); return {}; },
      gear: () => [{ kind: 'bench', ...bench, alone: true }, { kind: 'chainhandles', r: KNURL, lean, ...handleChain(hooks, { tail: [-0.3, -0.4] }, log) }],
    });
  },

  // Сани за спиной: руки разгибаются и тянут их вперёд, потом человек сгибает руки и двумя шагами выбирает слабину
  'n698': (fig, log) => {
    const floor = 0.012, eye = 0.16, b = girdle(held(fig, log), 4, 6), feet = { r: { x: 0.1, z: -0.24, yaw: 8, y: floor, heel: 24 }, l: { x: 0.1, z: 0.2, yaw: 6, y: floor } };
    stand(b, { feet, hip: 0.848 + floor, lean: 10, spine: [3, 3, 2, 1, 0], neck: [-3, -3, -3], load: [[0.12, V(0, 1.6, -0.3)]] }, log);
    const spec = together(V(-0.04, Math.cos(rad(19)), Math.sin(rad(19))).normalize());
    return tow(b, log, {
      arm: (k) => spec(lerp(110, 14, k), lerp(22, -3, k)), far: 1.35, eye: floor + eye, feet, levels: OVERHEAD,
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.6 }]),
      go: { r: [0.05, 1.15], l: [1.22, 2.36] },
      heel: { r: [[0, 24], [0.4, 34], [1.1, 0], [1.6, 0], [2.6, 24]], l: [[0.6, 0], [1.35, 27], [1.6, 30], [2.3, 0]] },
      gear: ({ rear, long, mark }) => {
        const from = rear - 0.86, to = 0.6;
        return [{ kind: 'walkway', length: to - from, width: 0.86, step: mark, top: floor, z: (from + to) / 2 }, { kind: 'dragsled', top: floor, eye, r: KNURL, long, plates: [20, 10] }];
      },
    });
  },

  // Полотенце, другой конец которого держит партнёр за спиной: его кулаки идут за полотенцем и всё время его натягивают
  'n791': (fig, log) => {
    const r = 0.0145, slant = 6, half = 0.048, turn = 0.07, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
    girdle(stand(b, { ...STANCE, feet: { x: 0.16, z: 0, yaw: 10 }, neck: [2, 2, 2], load: [[0.08, V(0, 1.4, -0.3)]] }, log));
    const spec = together(V(-0.06, 1, 0.12).normalize(), { half });
    return pulled(b, log, {
      arm: (k) => spec(lerp(136, 16, k), lerp(26, -3, k)), long: 0.7, turn, angle: (k) => lerp(58, 64, k), levels: OVERHEAD,
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }]),
      gear: () => [{ kind: 'pulltowel', r, half: [half, half], turn, width: 0.15, tail: [0.07, 0.1] }, { kind: 'twofists', track: 'mate', mesh: mates(fig, { r, half }, log) }],
    });
  },
};
