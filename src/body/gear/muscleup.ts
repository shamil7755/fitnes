import { SIDES, type Kit } from './kit';

// Снаряды: выходы силой и удержания.

/**
 * «Капитанский стул»: спинка и два подлокотника с рукоятями, ноги висят свободно. top — верх подлокотников, half — они от середины,
 * back — лицевая сторона спинки (z), from, to — подлокотник вдоль z; grip — середина правой рукояти, lean — на сколько она наклонена вперёд, радианы, r — её радиус.
 */
export interface CaptainsChair { kind: 'captainschair'; top: number; half: number; back: number; from: number; to: number; grip: [number, number, number]; lean: number; r: number }

export function captainschair(k: Kit, g: CaptainsChair) {
  const { group, box, bar, beam, tube, feet, mat } = k, F = mat('frame'), zp = g.back - 0.17, x = g.half + 0.08, under = g.top - 0.062;
  // спинка на двух кронштейнах
  const low = g.top - 0.3, high = g.top + 0.3;
  box(group, mat('pad'), 0.3, high - low, 0.065, 0, (low + high) / 2, g.back - 0.0325, 0.026);
  box(group, F, 0.2, high - low - 0.08, 0.012, 0, (low + high) / 2, g.back - 0.071, 0.004);
  for (const y of [low + 0.12, high - 0.12]) {
    box(group, F, 0.06, 0.05, 0.075, 0, y, g.back - 0.11);
    box(group, F, x * 2, 0.06, 0.05, 0, y, zp);
  }
  box(group, F, x * 2, 0.06, 0.05, 0, 0.32, zp);
  for (const s of SIDES) {
    const S = mat('frame', s), R = mat('rubber', s), top = high + 0.02, front = g.grip[2], xg = s * Math.abs(g.grip[0]), mid = (g.from + g.to) / 2;
    // стойка и полоз
    box(group, S, 0.07, top, 0.07, s * x, top / 2, zp);
    box(group, R, 0.076, 0.02, 0.076, s * x, top + 0.004, zp, 0.008);
    box(group, S, 0.07, 0.055, 1.05, s * x, 0.034, zp + 0.36);
    feet(group, [[s * x, 0, zp - 0.14], [s * x, 0, zp + 0.86]], 0.084, 0.05, s);
    beam(group, S, [s * x, 0.05, zp + 0.4], [s * x, 0.5, zp + 0.02], 0.04, 0.045);
    // подлокотник: подушка на полке, под ней балка от стойки и косынка
    box(group, mat('pad', s), 0.125, 0.058, g.to - g.from, s * g.half, g.top - 0.029, mid, 0.024);
    box(group, S, 0.1, 0.01, g.to - g.from - 0.03, s * g.half, under - 0.001, mid, 0.004);
    box(group, S, 0.05, 0.05, front - 0.03 - zp, s * x, under - 0.031, (front - 0.03 + zp) / 2);
    box(group, S, 0.12, 0.03, 0.1, s * (g.half + 0.03), under - 0.02, mid, 0.006);
    beam(group, S, [s * x, under - 0.3, zp + 0.02], [s * x, under - 0.04, mid], 0.036, 0.04);
    // рукоять: труба выходит из балки и поднимается через кулак
    const at = (h: number): [number, number, number] => [xg, g.grip[1] + h * Math.cos(g.lean), front + h * Math.sin(g.lean)];
    const root = at(-0.105);
    tube(group, mat('steel', s), [[s * x, under - 0.031, front - 0.05], [s * x, under - 0.031, root[2]], [xg, under - 0.031, root[2]], at(-0.02), at(0.066)], g.r * 0.82, 0.02, 20);
    bar(group, R, at(-0.06), at(0.068), g.r, 28);
    bar(group, R, at(0.066), at(0.073), g.r * 1.28, 28);
    // подножка: с неё встают на тренажёр
    box(group, S, 0.13, 0.022, 0.12, s * (x + 0.095), 0.27, zp + 0.02, 0.006);
    box(group, R, 0.12, 0.008, 0.11, s * (x + 0.095), 0.284, zp + 0.02, 0.003);
  }
}

/** Брусья поперёк взгляда: человек держится за ближний (z = 0), дальний — на apart впереди. height — верх брусьев, r — радиус, length — вдоль x. */
export interface CrossBars { kind: 'crossbars'; height: number; apart: number; length: number; r: number }

export function crossbars(k: Kit, g: CrossBars) {
  const { group, tube, box, bar, beam, feet, mat } = k, y = g.height - g.r, x = g.length / 2, low = [-0.1, g.apart + 0.1];
  for (const [i, z] of [0, g.apart].entries()) {
    const F = mat('frame'), l = low[i];
    tube(group, F, [[-x - 0.05, 0.05, l], [-x, 0.7, z], [-x, y, z], [x, y, z], [x, 0.7, z], [x + 0.05, 0.05, l]], g.r * 0.94, 0.11, 22);
    // резиновые накладки там, где держатся руки
    for (const s of SIDES) {
      bar(group, mat('rubber'), [s * 0.16, y, z], [s * 0.4, y, z], g.r, 28);
      for (const e of [0.16, 0.4]) bar(group, mat('rubber'), [s * e, y, z], [s * (e + (e > 0.3 ? 0.008 : -0.008)), y, z], g.r * 1.16, 28);
    }
  }
  for (const s of SIDES) {
    const F = mat('frame', s), mid = g.apart / 2;
    box(group, F, 0.07, 0.05, g.apart + 0.5, s * (x + 0.05), 0.032, mid);
    feet(group, [[s * (x + 0.05), 0, mid - g.apart / 2 - 0.25], [s * (x + 0.05), 0, mid + g.apart / 2 + 0.25]], 0.084, 0.05, s);
    for (const h of [0.7, 1.15]) beam(group, F, [s * x, h, 0], [s * x, h, g.apart], 0.035, 0.04);
  }
  // передняя связь по полу: за ближним брусом пол свободен
  box(group, mat('frame'), (x + 0.05) * 2, 0.05, 0.06, 0, 0.034, low[1]);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MuscleupGear = CaptainsChair | CrossBars;
export const MUSCLEUP = { captainschair, crossbars };
