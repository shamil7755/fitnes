import { SIDES, type Kit, type P3 } from './kit';

// Скамьи под отдельные упражнения.

/**
 * Скамья Скотта: seat — [верх сиденья, z его середины], pad — верхний край подушки под руки [высота, z], slope — её наклон к полу, °.
 * Человек сидит лицом к +z, подушка спускается вперёд.
 */
export interface Preacher { kind: 'preacher'; seat: [number, number]; pad: [number, number]; slope: number; width: number; length: number; thick: number }

export function preacher(k: Kit, g: Preacher) {
  const { group, box, beam, bar, tube, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = g.slope * Math.PI / 180, [ys, zs] = g.seat, [yp, zp] = g.pad;
  // точка подушки: along — вниз по скату от верхнего края, deep — вглубь
  const on = (along: number, deep: number, x = 0): P3 => [x, yp - along * Math.sin(a) - deep * Math.cos(a), zp + along * Math.cos(a) - deep * Math.sin(a)];
  beam(group, mat('pad'), on(0, g.thick / 2), on(g.length, g.thick / 2), g.width, g.thick, 0.03);
  beam(group, F, on(0.03, g.thick + 0.006), on(g.length - 0.03, g.thick + 0.006), g.width * 0.8, 0.012, 0.004);
  // стойка подушки: наклонный кронштейн и труба в трубе
  const mid = on(g.length * 0.5, g.thick + 0.012), zc = mid[2];
  beam(group, F, on(0.06, g.thick + 0.04), on(g.length - 0.05, g.thick + 0.04), 0.06, 0.05);
  box(group, F, 0.075, 0.42, 0.075, 0, 0.25, zc);
  box(group, S, 0.055, mid[1] - 0.44, 0.055, 0, (mid[1] + 0.4) / 2, zc, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.462, zc, 0.006);
  knob(group, [0.036, 0.42, zc], [0.075, 0.42, zc], 0.024);
  for (let i = 0; i < 3; i++) bar(group, R, [0.0274, 0.5 + i * 0.024, zc], [0.0282, 0.5 + i * 0.024, zc], 0.0055, 14);
  // подставка под гриф: две дуги с крючками под нижним краем подушки
  for (const s of SIDES) {
    const x = s * 0.17, from = on(g.length - 0.07, g.thick + 0.02, x), tip = on(g.length + 0.1, g.thick * 0.7, x);
    tube(group, S, [from, on(g.length + 0.045, g.thick + 0.02, x), tip, on(g.length + 0.1, -0.005, x)], 0.0105, 0.03, 16);
    bar(group, R, on(g.length + 0.1, -0.012, x), on(g.length + 0.1, 0.02, x), 0.014, 18);
  }
  // сиденье на своей стойке
  box(group, mat('pad'), 0.34, 0.075, 0.32, 0, ys - 0.0375, zs, 0.028);
  box(group, F, 0.26, 0.012, 0.24, 0, ys - 0.081, zs, 0.004);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, zs);
  box(group, S, 0.055, ys - 0.3, 0.055, 0, (ys + 0.14) / 2, zs, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.252, zs, 0.006);
  knob(group, [0.036, 0.21, zs], [0.075, 0.21, zs], 0.024);
  // рама на полу
  const rear = zs - 0.14, front = zc + 0.25; // передняя опора — впереди носков
  box(group, F, 0.07, 0.05, front - rear, 0, 0.036, (front + rear) / 2);
  for (const [z, w] of [[rear, 0.5], [front, 0.66]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  beam(group, F, [0, 0.06, zc - 0.19], [0, 0.3, zc - 0.03], 0.045, 0.045);
}
