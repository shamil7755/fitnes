// Жимы в машине Смита и в тренажёрах. Плечевые суставы — в z = 0, если не сказано иначе.
import { V, lerp, round } from './kit.mjs';

/** Машина Смита под этот повтор: гриф ходит в z, упоры — чуть ниже его нижней точки. Поперечины на полу нет: внутри стоит скамья. */
export const smith = (bar, plates, more = {}) => ({ kind: 'smithopen', z: round(bar[0][1]), half: 0.6, height: 2.1, plates, stop: round(Math.min(...bar.map(([y]) => y)) - 0.095), ...more });
/** n + 1 чисел от a до b. */
export const span = (a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
/** Угол плеча к горизонтали, °: 0 — плечо параллельно полу, минус — локоть ниже плеча. */
export const level = (h) => (Math.asin((h.elbow.y - h.shoulder.y) / h.elbow.distanceTo(h.shoulder)) * 180) / Math.PI;
export { V };
