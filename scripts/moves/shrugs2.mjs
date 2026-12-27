// Шраги в машине Смита, без веса, в наклоне и на нижних блоках; становые с резиной, цепями, толстым грифом, с плинтов и на скорость.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, Z, cm } from './lib/body.mjs';
import { inclineGear, onBench, stand } from './lib/base.mjs';
import { PEGS, banded, caged } from './lib/barsquat.mjs';
import { person } from './lib/barbench.mjs';
import { chains } from './lib/chainbench.mjs';
import { KNURL } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { SHAFT, corner, pull } from './lib/hinge-bar.mjs';
import { smith, span } from './lib/machpress.mjs';
import { press } from './lib/row.mjs';
import { Thick, bareShrug, looseArms, railPunch } from './lib/shrugs2.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

// ---------- шраги ----------
/** Наверху задержаться, опускать медленнее, чем поднимать. Цикл начинается наверху. */
const SHRUG = [{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.0 }];
const TRAPS = { trapezius_upper: 1, levator_scapulae: 0.6, trapezius_middle: 0.5, forearm: 0.3 };
const LOW = { elevation: -7, upward: 0, protraction: 0 }, HIGH = { elevation: 23, upward: 10, protraction: -12 };
const FEET = { x: 0.13, z: 0, yaw: 10 };

// ---------- становые ----------
/** Цикл начинается внизу: это кадр для картинки. */
const FROM_LOW = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }];
const BACK = { lower_back: 1, hamstring: 1, gluteus_maximus: 1 }, LIFTED = { ...BACK, quadriceps: 0.5, trapezius: 0.45, forearm: 0.35 }, SHORT = { ...BACK, trapezius: 0.5, forearm: 0.35, quadriceps: 0.3 };
const FLAT = { spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)] };
const barbell = (...plates) => ({ kind: 'barbell', plates });
const LEGS = { x: 0.11, z: 0, yaw: 9 };
/** Обычная становая с пола: стопы на ширине таза, хват сверху чуть шире ног. */
const deadlift = (fig, log, { plates = [20], rhythm = FROM_LOW, body = new Body(fig, { slant: 10 }), line = [0.04, 0.05], levels = LIFTED, gear = () => [barbell(...plates)] } = {}) => {
  const lean = corner(66, 70, 0, 1.7);
  return pull(body, log, {
    ...FLAT, feet: LEGS, half: 0.245, floor: 0.225, path: (low) => { const knee = corner(low, 19, 3, 1.7); return (s) => ({ knee: knee(s), lean: lean(s) }); },
    share: 1, over: [0.02, 0.04], line, rhythm: tempo(rhythm), levels, gear,
  });
};
/** Верхняя часть становой: внизу гриф лежит на опоре, его ось на высоте y — чуть ниже колен. */
const fromPins = (fig, log, { y, rhythm, gear, levels = SHORT }) => {
  const lean = corner(56, 50, 0, 1);
  return pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: LEGS, half: 0.25, floor: y, path: (low) => { const knee = corner(low - 50, 18, 3, 1); return (s) => ({ knee: knee(s), lean: lean(s) }); },
    share: 1.3, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo(rhythm), levels, gear,
  });
};
/** Где вдоль z ходит гриф: середина его пути. */
const middle = ({ extra: { bar } }) => { const z = bar.map((p) => p[1]); return round((Math.min(...z) + Math.max(...z)) / 2, 1e3); };

export const moves = {
  // Гриф перед бёдрами ходит по направляющим отвесно, работают только плечи
  'n1027': (fig, log) => {
    const b = new Girdle(fig, { slant: 12 }), half = 0.26;
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: FEET, hip: 0.873, lean: 2, spine: 0, neck: [-1, -1, -1], load: [[0.6, V(0, 0.8, 0.15)]] }, log);
    const legs = b.patch('front', /^(thigh|pelvis|spine)/), y0 = b.joint('upper_arm_r').y - 0.6;
    const z = Math.max(...span(y0 - 0.02, y0 + 0.1, 6).map((y) => press(b, legs, V(0, y, 0.4), Z.clone().negate(), SHAFT + 0.004, 0.3).z));
    log(`гриф в ${cm(z)} см, плечи z ${cm(b.joint('upper_arm_r').z)}`);
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.12, -1, 0.15).normalize(), axis: () => OVER, pole: V(-0.6, 0, -1),
      where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000],
      track: (_, h) => ({ at: { r: V(-half, h.hold.y, z) }, tracks: { bar: [round(h.hold.y), round(z)] } }),
      rhythm: tempo(SHRUG), levels: TRAPS, gear: (_, { bar }) => [smith(bar, [20], { kind: 'smith' })],
    });
  },

  // Без веса: руки просто висят, кисти расслаблены
  'n1024': (fig, log) => {
    const b = looseArms(new Girdle(fig));
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: FEET, hip: 0.879, lean: 0, spine: 0, neck: [0, -1, -1] }, log);
    return bareShrug(b, log, { low: LOW, high: { ...HIGH, elevation: 25, upward: 12 }, arm: [V(-0.2, -1, 0), V(-0.27, -1, 0)], fore: V(-0.09, -1, 0.13), palm: V(0.2, 0, -1), rhythm: tempo(SHRUG), levels: { trapezius_upper: 1, levator_scapulae: 0.6, trapezius_middle: 0.5 } });
  },

  // Корпус наклонён и стоит на месте, руки висят отвесно; лопатки сходятся и поднимают гриф на несколько сантиметров
  'n1575': (fig, log) => {
    const b = new Girdle(fig, { slant: 12 }), half = 0.28, load = V(0, 0.5, 0.2), low = { protraction: 14, elevation: -4, upward: 0 }, high = { protraction: -18, elevation: 10, upward: 6 };
    const pose = (say) => stand(b, { feet: { x: 0.16, z: 0, yaw: 12 }, hip: 0.834, lean: 48, spine: [0, 0, -1, -1, -1], neck: [-7, -7, -7], load: [[0.8, load]] }, say);
    b.girdle(low, high, 0.5);
    for (let i = 0; i < 4; i++) { pose(i === 3 ? log : null); const s = b.joint('upper_arm_r'); load.z = s.z; load.y = s.y - 0.59; }
    const z = load.z;
    log(`гриф под плечами: z ${cm(z)}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}`);
    return shrug(b, log, {
      low, high, start: V(-0.18, -1, 0).normalize(), axis: () => OVER, pole: V(-0.7, 0, -1),
      where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000],
      track: (_, h) => ({ at: { r: V(-half, h.hold.y, z) }, tracks: { bar: [round(h.hold.y), round(z)] } }),
      rhythm: tempo(SHRUG), levels: { trapezius_middle: 1, rhomboids: 0.9, trapezius_upper: 0.85, trapezius_lower: 0.7, levator_scapulae: 0.5, forearm: 0.35, lower_back: 0.35, deltoid_posterior: 0.3 }, gear: () => [barbell(20, 10)],
    });
  },

  // Между двумя нижними блоками: тросы тянут руки вниз и в стороны, плечи идут вверх и внутрь
  'n1320': (fig, log) => {
    const b = new Girdle(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), from = 0.42, to = 0.3, P = { x: 0.88, y: 0.17 };
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: FEET, hip: 0.874, lean: 3, spine: 0, neck: [-1, -1, -1], load: [[0.2, V(0, 0.8, 0.02)]] }, log);
    const z = b.joint('upper_arm_r').z + 0.02, x = (u) => lerp(from, to, u);
    return shrug(b, log, {
      low: LOW, high: { ...HIGH, protraction: -14 }, twist: 0, start: V(-0.42, -1, 0.03).normalize(), axis: () => V(0, 0, -1), pole: V(-0.3, 0, -1), grips: 'r',
      where: (h, u) => [(h.hold.x + x(u)) * 1000, (h.hold.z - z) * 1000], track: (_, h, u) => ({ at: { r: V(-x(u), h.hold.y, z) } }),
      rhythm: tempo(SHRUG), levels: TRAPS,
      gear: (frames) => {
        const far = frames.map((f) => b.hand('r', f.world).hold.distanceTo(V(-P.x, P.y, z)));
        log(`трос от ролика до рукояти: ${cm(Math.min(...far))}–${cm(Math.max(...far))} см`);
        return [{ kind: 'pulleys', pulley: [P.x, P.y, round(z)], r: KNURL, rope: round(Math.min(...far)), picked: 8 }];
      },
    });
  },

  // Лёжа на спине под грифом Смита: чуть согнутые руки выпрямляются, и плечи отрываются от скамьи
  'n703': (fig, log) => {
    const S = { ...INCLINE }, b = onBench(person(fig, 12), { bench: S, sink: SITTING.sink, spine: SITTING.arch, feet: SITTING.feet }, log);
    return railPunch(b, log, {
      low: [-14, -6], high: [24, -4], bend: [28, 4], half: 0.25, z: 0.015, rhythm: tempo([{ id: 'top', dur: 1.0 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]),
      levels: { chest: 0.9, serratus_anterior: 1, deltoid_anterior: 0.6, triceps: 0.45 }, gear: (_, { bar }) => [inclineGear(b, S, { adjust: true }), smith(bar, [15])],
    });
  },

  // Петли с верха рамы тянут гриф вверх: сильнее всего у пола, наверху почти не помогают
  'n587': (fig, log) => {
    const move = deadlift(fig, log, { plates: [25, 10] }), z = middle(move);
    return banded(caged(move, { front: 0.42, rear: -0.72, high: [z], stop: 0.165 }, log), { x: 0.507, r: SHAFT + 0.0007, ends: [{ y: PEGS.high, z, r: PEGS.r + 0.0006 }], tight: 1.04 }, log);
  },

  // Гриф лежит на упорах рамы чуть ниже колен, ленты от её основания натягиваются к верху
  'n580': (fig, log) => {
    const y = 0.43, move = fromPins(fig, log, { y, rhythm: [{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.9 }], gear: () => [barbell(25)] }), z = middle(move), pegs = [z + 0.14, z - 0.14];
    return banded(caged(move, { front: 0.42, rear: -0.72, low: pegs, stop: round(y - SHAFT) }, log), { x: 0.79, ends: pegs.map((q) => ({ y: PEGS.low, z: round(q, 1e3), r: PEGS.r + 0.0006 })) }, log);
  },

  // Гриф почти вдвое толще обычного: пальцы не смыкаются с большим; разнохват — левая ладонь смотрит вперёд
  'n29': (fig, log) => {
    const r = 0.025, body = new Thick(fig, { ...gripFor(fig, r, 10, log), slant: 10 }, r, { mixed: true });
    return deadlift(fig, log, { body, line: [0.05, 0.06], levels: { ...LIFTED, forearm: 0.6 }, gear: () => [{ kind: 'thickbar', r, plates: [20] }] });
  },

  // Цепи перекинуты через концы грифа: у пола лежат почти целиком, наверху висят
  'n194': (fig, log) => { const move = deadlift(fig, log); move.extra.gear.push(chains(move.extra.bar, { x: 0.82, drop: 0 }, log)); return move; },

  // Блины стоят на плинтах, гриф чуть ниже коленных чашечек; возврат ровно две секунды
  'n999': (fig, log) => {
    const y = 0.43;
    return fromPins(fig, log, { y, rhythm: [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }], gear: (_, { bar }) => [{ kind: 'pullblocks', top: round(y - 0.225), inner: 0.62, width: 0.34, depth: 0.6, z: round(bar[0][1], 1e3) }, barbell(20, 20)] });
  },

  // Два быстрых подъёма подряд, опускание обычное, между подходами короткая пауза
  'n1036': (fig, log) => {
    const quick = [{ id: 'up', dur: 0.8 }, { id: 'top', dur: 0.3 }, { id: 'down', dur: 1.5 }];
    return deadlift(fig, log, { plates: [20], rhythm: [{ id: 'touch', dur: 0.9 }, ...quick, { id: 'touch', dur: 0.3 }, ...quick] });
  },
};
