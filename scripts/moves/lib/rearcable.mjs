// Задние дельты на блоках, с резиной и с санями: общие детали пакета — лопатки, пути рук, ритмы.
import { V, lerp, s5, tempo } from './kit.mjs';
import { Body, SIDES } from './body.mjs';
import { gripFor } from './grip.mjs';

/** Радиус рукояти на тросе и на резине. */
export const HANDLE = 0.0165;
export const held = (fig, log, slant = 22, r = HANDLE) => ({ ...gripFor(fig, r, slant, log), slant });

/**
 * Тело, у которого лопатка поворачивается (arm.upward) — без этого рукам над головой некуда подниматься —
 * и сводится своим ходом (arm.pull, °: плюс — вперёд, минус — к позвоночнику), отдельно от пути рук.
 */
export class Blades extends Body {
  angles() {
    const out = super.angles();
    for (const s of SIDES) {
      const a = this.arm[s], o = out['scapula_' + s];
      o.protraction += a.pull ?? 0;
      o.elevation += a.lift ?? 0;
      o.upward = a.upward ?? 0;
    }
    return out;
  }
  /** Одинаковые лопатки с обеих сторон. */
  blades(values, sides = SIDES) { for (const s of sides) Object.assign(this.arm[s], values); return this; }
}

/** Плавная ступень между a и b. */
export const step = (a, b, x) => s5(Math.min(1, Math.max(0, (x - a) / (b - a))));
/** Повтор, который начинается с верхней точки: пауза, медленное возвращение, растяжение, усилие. */
export const fromTop = ({ top = 0.8, down = 2.1, touch = 0.3, up = 1.4 } = {}) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);

/** Мышцы задней части плеча: главная — задняя дельта, помогают середина трапеции и ромбовидные. */
export const REAR = { deltoid_posterior: 1, trapezius_middle: 0.55, rhomboids: 0.5, trapezius_lower: 0.35, infraspinatus: 0.4, teres_minor: 0.4 };
/** То же, когда упражнение поровну для задней дельты и трапеции. */
export const REAR_TRAPS = { deltoid_posterior: 1, trapezius_middle: 0.9, trapezius_lower: 0.6, rhomboids: 0.6, infraspinatus: 0.5, teres_minor: 0.5 };
/** Только правая сторона. */
export const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [k.includes('@') ? k : k + '@r', v]));

/** Точка на ломаной дуге: ключи [доля пути, вектор], между ними — плавно, без остановок (Кэтмулл — Ром). */
export function through(keys, k) {
  const n = keys.length, i = Math.min(n - 2, Math.max(0, keys.findIndex((e, j) => j < n - 1 && k <= keys[j + 1][0]))), [k0, a] = keys[i], [k1, b] = keys[i + 1];
  const slope = (j) => (j <= 0 || j >= n - 1 ? V(0, 0, 0) : keys[j + 1][1].clone().sub(keys[j - 1][1]).divideScalar(keys[j + 1][0] - keys[j - 1][0]));
  const h = k1 - k0, x = Math.min(1, Math.max(0, (k - k0) / h)), x2 = x * x, x3 = x2 * x;
  return a.clone().multiplyScalar(2 * x3 - 3 * x2 + 1).addScaledVector(slope(i), (x3 - 2 * x2 + x) * h).addScaledVector(b, -2 * x3 + 3 * x2).addScaledVector(slope(i + 1), (x3 - x2) * h);
}
/** То же для числа. */
export const number = (keys, k) => through(keys.map(([x, v]) => [x, V(v, 0, 0)]), k).x;
/** Сколько от плеча до рукояти при таком сгибе локтя, м. */
const span = (bend) => Math.sqrt(0.2708 ** 2 + 0.3276 ** 2 + 2 * 0.2708 * 0.3276 * Math.cos(bend * Math.PI / 180));
/** Доля времени → доля пути, при которой рукоять идёт с ровной скоростью. way(k) → { dir, elbow }. */
export function evenly(way, N = 60) {
  const table = [[0, 0]];
  for (let i = 0, was = null; i <= N; i++) {
    const { dir, elbow } = way(i / N), p = dir.clone().normalize().multiplyScalar(span(elbow));
    if (was) table.push([i / N, table.at(-1)[1] + p.distanceTo(was) + 0.001]);
    was = p;
  }
  return (k) => { const want = Math.min(1, Math.max(0, k)) * table[N][1], i = Math.max(1, table.findIndex((e) => e[1] >= want - 1e-9)), [k0, d0] = table[i - 1], [k1, d1] = table[i]; return lerp(k0, k1, Math.min(1, Math.max(0, (want - d0) / (d1 - d0)))); };
}

/**
 * Мах почти прямой рукой по дуге от a к b (направления от плеча): u → { d, pole }. Локоть смотрит туда, куда идёт рука, — он её ведёт, — и чуть вниз (drop).
 */
export function swing(a, b, drop = 0.45) {
  const p = a.clone().normalize(), q = b.clone().normalize(), w = p.angleTo(q), side = q.clone().addScaledVector(p, -q.dot(p)).normalize();
  return (u) => { const x = w * u, d = p.clone().multiplyScalar(Math.cos(x)).addScaledVector(side, Math.sin(x)); return { d, pole: side.clone().multiplyScalar(Math.cos(x)).addScaledVector(p, -Math.sin(x)).add(V(0, -drop, 0)) }; };
}
