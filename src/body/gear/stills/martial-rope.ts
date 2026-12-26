import type { Kit } from '../kit';
import { ropeEnds, ropeLine, skiprope, type SkipRope } from '../jumps';

// Отдельно от martial.ts: тот читает и расчёт поз, а ему нужны файлы без зависимостей.

/** Скакалка из jumps.ts, но в кадр вписывается только её нынешнее положение, а не весь круг. */
export const ropestill = (k: Kit, g: SkipRope) => {
  skiprope({ ...k, reach: [] }, g);
  k.reach.push((s) => { const [a, b] = ropeEnds(s, g.tip); return ropeLine(a, b, g.length, Math.atan2(s.at.rope[1], s.at.rope[0]), { lag: g.lag, floor: g.r, n: 12 }); });
};

export const GEAR = { ropestill };
