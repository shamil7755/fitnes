// Тяги и наклоны, часть четвёртая: сумо с лентами и цепями, широкая постановка, нижние блоки, гудморнинги на цепях и с лентой, нордические сгибания.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { corner, pull } from './lib/hinge-bar.mjs';
import { PEGS, banded, caged } from './lib/barsquat.mjs';
import { chains } from './lib/chainbench.mjs';
import { stepped } from './lib/deads4-bands.mjs';

/** Цикл начинается внизу: это кадр для картинки. */
const FROM_LOW = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }];
const BACK = { lower_back: 1, hamstring: 1, gluteus_maximus: 1 }, HELD = { ...BACK, trapezius: 0.35, forearm: 0.35 };
/** Локти прямых рук смотрят назад и чуть в стороны. */
const POLE = [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)];
/** Спина ровная, шея продолжает её линию. */
const FLAT = { spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: POLE };
const barbell = (...plates) => ({ kind: 'barbell', plates });

/** Становая сумо: стопы очень широко, носки наружу, руки между ног — как в готовой sumo-deadlift. */
const SUMO = { x: 0.38, z: 0, yaw: 38 };
function sumo(fig, log, { plates = [25], rhythm = FROM_LOW, over = [0.02, 0.035] } = {}) {
  const lean = corner(52, 54, 0, 1.4);
  return pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: SUMO, half: 0.185, floor: 0.225, path: (low) => { const knee = corner(low, 30, 3, 1.4); return (s) => ({ knee: knee(s), lean: lean(s) }); },
    share: 1, over, line: [0.04, 0.05], rhythm: tempo(rhythm), levels: { ...HELD, abductors: 0.6, quadriceps: 0.55 }, gear: () => [barbell(...plates)],
  });
}

export const moves = {
  // Стопы широко, ноги почти прямые, таз далеко сзади: каждый повтор начинается от пола
  'n869': (fig, log) => pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: { x: 0.35, z: 0, yaw: 26 }, half: 0.19, floor: 0.225, path: (low) => (s) => ({ knee: lerp(low, 4, s), lean: lerp(82, 0, s) }),
    share: 0.9, over: [0.01, 0.035], line: [0.03, 0.05], rhythm: tempo(FROM_LOW), levels: { ...HELD, abductors: 0.55 }, gear: () => [barbell(25)],
  }),

  // Ленты с верха рамы помогают у пола, где тяжелее всего
  'n589': (fig, log) => {
    const move = caged(sumo(fig, log), { front: 0.42, rear: -0.72, high: [0.045], stop: 0.165 }, log);
    return banded(move, { x: 0.507, r: 0.0147, ends: [{ y: PEGS.high, z: 0.045, r: PEGS.r + 0.0006 }], tight: 1.04 }, log);
  },

  // Каждая стопа стоит в своей петле, концы петли надеты на гриф по обе стороны голени
  'n806': (fig, log) => stepped(sumo(fig, log, { plates: [20] }), { inner: 0.29, outer: 0.48, foot: SUMO }, log),

  // Цепи перекинуты через концы грифа за блинами: у пола лежат почти целиком
  'n807': (fig, log) => { const move = sumo(fig, log); move.extra.gear.push(chains(move.extra.bar, { x: 0.82, drop: 0 }, log)); return move; },
};
