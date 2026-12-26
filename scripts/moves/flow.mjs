// Связки: приветствие солнцу.
import { V } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { openHand } from './lib/hands.mjs';
import { flow } from './lib/flow-keys.mjs';

const MAT = { width: 0.72, length: 1.9, thick: 0.012 };
/** Свободные руки: ладони вместе у груди и руки вверх (для правой руки, человек стоит ровно). */
const PRAYER = { at: V(-0.0304, 1.1, 0.295), fingers: V(0, 1, 0.12), palm: V(1, 0, 0), pole: V(-1, -0.7, 0) };
const UP = { aim: V(-0.01, 1, -0.06), bend: 4, fingers: V(0.03, 1, -0.1), palm: V(1, 0, 0), pole: V(-0.6, 0, 1) };

export const moves = {
  'sun-salutation': (fig, log) => {
    const palm = openHand(fig, { spread: 4 }, log), b = new Body(fig);
    const place = { knee: 4, com: 0, pitch: 0 }, rise = ['knee', 'com', 'pitch'], free = ['y', 'z', 'elbow'], lean = ['over', 'elbow', 'pitch'];
    const stand = { place, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0], girdle: [0, 0], feet: ['front', 0], hands: PRAYER };
    const reach = { place: { knee: 3, com: 0, pitch: -4 }, spine: [-2, -3, -4, -5, -4], neck: [-5, -5, -4], girdle: [0, 8], feet: ['front', 0], hands: UP };
    const fold = { knees: 0, place: { knee: 13, com: 0.048, pitch: 109 }, by: rise, spine: [11, 12, 12, 10, 8], neck: [3, 4, 3], girdle: [4, 0], feet: ['front', 0], hands: 'mat', elbows: [-0.6, 0, -0.8] };
    const half = { knees: 0, place: { knee: 8, elbow: 3, com: 0.06 }, spine: [5, 4.5, 2.5, 0, -2.5], neck: [-6, -6, -5], girdle: [2, 0], feet: ['front', 0], hands: 'mat', elbows: [-0.5, 0, -0.87] };
    /** Поза шага: таз высоко, спина круглая, колено стоящей впереди ноги чуть наружу — под животом остаётся место. */
    const pass = (y, z, r, l, out) => ({ place: { y, z, elbow: 4 }, by: free, spine: [8, 11, 12, 9, 5], neck: [0, 0, 0], girdle: [16, 2], feet: { r, l }, knees: out, hands: 'mat' });
    const side = { out: 32, side: 0.03 };
    return flow(b, log, {
      palm, floor: MAT.thick, feet: { front: { x: 0.1, z: 0, yaw: 5 }, back: { x: 0.1, z: -1.06, yaw: 1 } }, hands: { mat: { x: 0.205, z: 0.25, yaw: 6, pole: V(-0.5, 0, -0.87) } },
      keys: [
        { id: 'reach', dur: 2.2, hold: 0.6, phase: ['up', 'top'], ...reach },
        { id: 'stand', dur: 1.3, hold: 0.6, phase: ['down', 'touch'], ...stand, reach: { line: true, over: V(-0.06, 1.5, 0.36) } },
        { id: 'reach2', dur: 1.3, hold: 0.5, phase: ['up', 'top'], ...reach, reach: { line: true, over: V(-0.06, 1.5, 0.36) } },
        { id: 'fold', dur: 2.2, hold: 0.6, phase: ['down', 'touch'], ...fold },
        { id: 'half', dur: 0.95, hold: 0.4, phase: ['up', 'top'], ...half },
        { id: 'back', dur: 1.2, hold: 0, phase: ['down', 'down'], ...pass(0.73, -0.41, ['back', 62], ['front', 0], { r: 0, l: 20 }), step: { ...side, from: 0.08, to: 1 } },
        { id: 'back2', dur: 1.1, hold: 0, phase: ['down', 'down'], ...pass(0.68, -0.35, ['back', 64], ['back', 62], 0), step: side },
        { id: 'sink', dur: 0.4, phase: ['down', 'down'], hold: 0, place: { y: 0.54, z: -0.232, elbow: 3 }, by: free, spine: [2, 3, 3, 3, 2], hands: 'mat' },
        { id: 'plank', dur: 0.5, hold: 0.6, phase: ['down', 'down'], place: { knee: 4, elbow: 3, line: 2 }, by: free, spine: [-1, -2, -1, 0, 1], neck: [-4, -4, -4], girdle: [8, -4], feet: ['back', 64], hands: 'mat' },
        { id: 'low', dur: 1.3, hold: 0.5, phase: ['down', 'touch'], place: { knee: 4, elbow: 96, line: 2 }, by: ['knee', 'elbow', 'pitch'], spine: [-1, -2, -1, 0, 1], neck: [-5, -5, -5], girdle: [-4, -5], feet: ['back', 80], hands: 'mat', elbows: [-0.25, 0, -1] },
        { id: 'cobra', dur: 1.3, hold: 0.7, phase: ['up', 'top'], place: { knee: 3, elbow: 3, y: 0.18 }, by: ['knee', 'elbow', 'pitch'], spine: [-11, -12, -12, -12, -10], neck: [-7, -8, -7], girdle: [-8, -6], feet: ['back', 148], hands: 'mat', elbows: [-0.5, 0, -0.87] },
        { id: 'dog', dur: 1.5, hold: 1.2, phase: ['down', 'hold'], place: { knee: 6, elbow: 3, pitch: 128 }, by: ['knee', 'elbow', 'pitch'], spine: [2, 1, 0, -1, -2], neck: [2, 3, 3], girdle: [4, 12], feet: ['back', 18], hands: 'mat' },
        { id: 'front', dur: 1.2, hold: 0.3, phase: ['up', 'top'], ...pass(0.73, -0.43, ['front', 0], ['back', 60], { r: 20, l: 0 }), by: lean, step: side },
        { id: 'fold2', dur: 1.3, hold: 0.5, phase: ['down', 'touch'], ...fold, by: lean, step: side },
      ],
      levels: { hamstring: 0.8, lower_back: 0.6, front_deltoids: 0.7, triceps: 0.6, abs: 0.5, quadriceps: 0.5 },
      gear: () => [{ kind: 'mat', ...MAT, z: -0.38 }],
    });
  },
};
