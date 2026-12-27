import { SIDES, type Kit } from './kit';

// Снаряды: взятия на грудь и толчки со штангой.

/**
 * Подставки под блины штанги (плинты): две стопки ящиков по бокам от человека. top — верх, на нём стоят блины; x — середина стопки от середины грифа,
 * width — вдоль грифа, z — середина, depth — вдоль человека; step — высота верхних, тонких ящиков.
 */
export interface LiftBlocks { kind: 'liftblocks'; top: number; x: number; width: number; z: number; depth: number; step?: number }

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CleansGear = LiftBlocks;
export const CLEANS = { liftblocks };

function liftblocks(k: Kit, g: LiftBlocks) {
  const { group, box, mat } = k, skin = 0.012, gap = 0.003, thin = g.step ?? 0.07, body = g.top - skin;
  // снизу высокий ящик, сверху тонкие: ими подбирают высоту
  const n = Math.max(1, Math.round((body - 0.13) / thin)), low = body - n * thin, rows = [[0.008, low], ...Array.from({ length: n }, (_, i) => [low + i * thin, low + (i + 1) * thin])];
  for (const s of SIDES) {
    const P = mat('plate', s), F = mat('frame', s), R = mat('rubber', s), x = s * g.x, w = g.width, d = g.depth;
    rows.forEach(([a, b], i) => {
      const h = b - a - gap, y = a + h / 2, edge = 0.022;
      box(group, P, w - 0.012, h - 0.004, d - 0.012, x, y, g.z, 0.006);
      // окантовка по вертикальным рёбрам и рукояти-прорези на торцах
      for (const e of SIDES) for (const f of SIDES) box(group, F, edge, h, edge, x + e * (w / 2 - edge / 2), y, g.z + f * (d / 2 - edge / 2), 0.005);
      const hole = Math.min(0.03, h * 0.42), mid = i ? y : a + h * 0.72;
      for (const f of SIDES) box(group, R, 0.12, hole, 0.004, x, mid, g.z + f * (d / 2 - 0.0055), hole * 0.45);
      box(group, R, 0.004, hole, 0.13, x + s * (w / 2 - 0.0055), mid, g.z, hole * 0.45);
    });
    box(group, R, w - 0.03, 0.01, d - 0.03, x, 0.005, g.z, 0.004);
    // сверху резина, по краям бортики: блины не скатываются
    box(group, R, w, skin, d, x, g.top - skin / 2, g.z, 0.004);
    for (const f of SIDES) box(group, F, w, 0.04, 0.03, x, g.top + 0.012, g.z + f * (d / 2 - 0.015), 0.01);
  }
}
