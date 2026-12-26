import { SHAFT } from './free';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: жимы лёжа и с пола.

/**
 * Скамья с наклоном вниз головой: top и z — высота и место верхнего края подушки (там колени), tilt — наклон, °, length — её длина к голове;
 * knee и ankle — оси валиков [высота, z]: под коленями и на подъёме стоп, roller — их радиус. Годится и для скручиваний.
 */
export interface Decline { kind: 'decline'; top: number; z: number; tilt: number; width: number; length: number; thick: number; knee: [number, number]; ankle: [number, number]; roller: number }
/** Низкие стойки для жима с пола: width — между ними, z — их место, hook — высота, на которой лежит гриф. За головой их связывает балка на полу. */
export interface LowRack { kind: 'lowrack'; width: number; z: number; hook: number }

export function decline(k: Kit, g: Decline) {
  const { group, box, beam, bar, rod, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), a = g.tilt * Math.PI / 180;
  // точка скамьи: along — от верхнего края к голове, deep — вглубь подушки
  const on = (along: number, deep: number): P3 => [0, g.top - along * Math.sin(a) - deep * Math.cos(a), g.z - along * Math.cos(a) + deep * Math.sin(a)];
  beam(group, mat('pad'), on(0, g.thick / 2), on(g.length, g.thick / 2), g.width, g.thick, 0.024);
  beam(group, F, on(0.03, g.thick + 0.006), on(g.length - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  const deep = g.thick + 0.042, [yk, zk] = g.knee, [ya, za] = g.ankle;
  beam(group, F, on(-0.02, deep), on(g.length * 0.8, deep), 0.06, 0.06);

  // передняя стойка под верхним краем, задняя — под лопатками; внизу балка и две поперечины
  const front = on(0.2, deep), rear = on(g.length * 0.6, deep), zf = front[2] + 0.05, y = 0.045;
  beam(group, F, [0, y, zf], [0, front[1], front[2]], 0.06, 0.07);
  box(group, F, 0.06, rear[1] - 0.01, 0.06, 0, rear[1] / 2, rear[2]);
  box(group, F, 0.06, 0.05, zf - rear[2] + 0.2, 0, y - 0.008, (zf + rear[2]) / 2);
  for (const [z, w] of [[zf + 0.1, 0.52], [rear[2] - 0.1, 0.46]]) { box(group, F, w, 0.05, 0.06, 0, 0.032, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.045, 0.07); }
  // дуга с отверстиями: ею меняют наклон
  const brace = on(g.length * 0.34, deep);
  beam(group, F, [0, y, rear[2] + 0.12], brace, 0.045, 0.03);
  for (let i = 1; i <= 4; i++) { const t = 0.2 + i * 0.13; rod(group, R, 0.008, 0.048, 0, y + (brace[1] - y) * t, rear[2] + 0.12 + (brace[2] - rear[2] - 0.12) * t, 14); }
  rod(group, S, 0.013, 0.085, 0, brace[1], brace[2]);

  // валики: ось под коленями держит балка скамьи, ось у стоп — штанга между голенями
  const r = g.roller, half = 0.2, reach = 0.026;
  beam(group, F, on(0.12, deep), [0, yk, zk], 0.044, 0.05);
  beam(group, S, [0, yk, zk], [0, ya, za], 0.036, 0.034);
  box(group, F, 0.05, 0.07, 0.056, 0, yk, zk, 0.012);
  box(group, F, 0.05, 0.07, 0.056, 0, ya, za, 0.012);
  knob(group, [0, yk - 0.01, zk + 0.02], [0, yk - 0.01, zk + 0.052], 0.018);
  for (const [cy, cz] of [g.knee, g.ankle]) {
    rod(group, S, 0.011, half * 2 + 0.02, 0, cy, cz);
    for (const s of SIDES) {
      bar(group, mat('pad'), [s * (reach + 0.006), cy, cz], [s * (half - 0.006), cy, cz], r, 36);
      for (const [x0, x1] of [[reach, reach + 0.006], [half - 0.006, half]]) bar(group, mat('pad'), [s * x0, cy, cz], [s * x1, cy, cz], r * 0.93, 36);
      rod(group, R, 0.02, 0.012, s * (half + 0.008), cy, cz);
    }
  }
}

export function lowrack(k: Kit, g: LowRack) {
  const { group, box, beam, feet, mat } = k, F = mat('frame'), R = mat('rubber'), w = g.width / 2, h = g.hook + 0.09, back = g.z - 0.3;
  for (const s of SIDES) {
    box(group, F, 0.06, h, 0.06, s * w, h / 2, g.z);
    box(group, R, 0.066, 0.03, 0.066, s * w, h, g.z, 0.012);
    box(group, F, 0.06, 0.05, 0.56, s * w, 0.03, g.z - 0.05);
    feet(group, [[s * w, 0, g.z + 0.23], [s * w, 0, back - 0.03]], 0.07, 0.045);
    beam(group, F, [s * w, 0.05, back + 0.03], [s * w, h * 0.62, g.z - 0.02], 0.04, 0.04);
    box(group, R, 0.05, 0.022, 0.085, s * w, g.hook - SHAFT.r - 0.011, g.z + 0.07, 0.006);
    box(group, F, 0.05, 0.06, 0.016, s * w, g.hook - 0.002, g.z + 0.108, 0.006);
  }
  box(group, F, g.width, 0.05, 0.05, 0, 0.034, back);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PressesGear = Decline | LowRack;
export const PRESSES = { decline, lowrack };
