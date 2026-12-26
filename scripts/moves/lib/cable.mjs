// Блочная стойка (src/body/gear/cable.ts): где у неё ролик и какой длины трос.
import { V, round } from './kit.mjs';

const LINE = 0.062, WHEEL = 0.045; // те же размеры, что в cable.ts

/** Середина ролика стойки. */
export const wheelOf = ({ z, pulley, face = -1 }) => V(0, pulley, z + face * (LINE + WHEEL));
/** Самая короткая длина троса за повтор: ends — точки карабина по кадрам. */
export const shortest = (column, ends) => { const w = wheelOf(column); return round(Math.min(...ends.map((p) => Math.sqrt(Math.max(0, p.distanceToSquared(w) - WHEEL ** 2))))); };
/** Карабин прямой рукояти: на 11,5 см от её середины в сторону ролика. */
export const barEnd = (column, hold) => { const c = V(0, hold.y, hold.z), d = wheelOf(column).sub(c).setX(0).normalize(); return c.addScaledVector(d, 0.115); };
