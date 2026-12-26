// Блочная стойка (src/body/gear/cable.ts): где у неё ролик и какой длины трос.
import { V, round } from './kit.mjs';

const LINE = 0.062, WHEEL = 0.045; // те же размеры, что в cable.ts

/** Середина ролика стойки. */
export const wheelOf = ({ z, pulley, face = -1 }) => V(0, pulley, z + face * (LINE + WHEEL));
/** Самая короткая длина троса за повтор: ends — точки карабина по кадрам. */
export const shortest = (column, ends) => { const w = wheelOf(column); return round(Math.min(...ends.map((p) => Math.sqrt(Math.max(0, p.distanceToSquared(w) - WHEEL ** 2))))); };
/** Карабин прямой рукояти: на 11,5 см от её середины в сторону ролика. */
export const barEnd = (column, hold) => { const c = V(0, hold.y, hold.z), d = wheelOf(column).sub(c).setX(0).normalize(); return c.addScaledVector(d, 0.115); };
/** Карабин V-образной рукояти: рука h держит одну из двух параллельных ручек. */
export const vEnd = (column, { hold, dir }) => { const c = V(0, hold.y, hold.z), a = dir.clone().setX(0).normalize(), d = wheelOf(column).sub(c).setX(0); return c.addScaledVector(d.addScaledVector(a, -d.dot(a)).normalize(), 0.2); };
