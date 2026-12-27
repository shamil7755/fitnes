// Выпады и зашагивания: в движении, назад с платформы, в сторону, с опорой, на петлях, в машине Смита; русский твист с касанием пола.
import { onWaist } from './lib/lunges2-arms.mjs';
import { walking } from './lib/lunges2-walk.mjs';
import { barred, edgeRow, stepping, withRod } from './lib/lungesb-step.mjs';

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
};
