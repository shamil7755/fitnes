import { SIDES, type Kit, type P3 } from './kit';
import { drive, POST, SIDE } from './curls-drive';

/**
 * Тренажёр для сгибания ног лёжа: человек лежит лицом вниз, головой к +z. top и z — высота и место сгиба скамьи под тазом, chest и thighs — подушки вперёд и назад от него [длина, ширина, наклон вниз, °], thick — их толщина;
 * axle — ось рычага на линии коленей [высота, z], arm — от неё до валика, roller — его радиус, from — угол рычага, при котором груз стоит на упоре. hand — рукояти [от середины, высота, z, на сколько ° поднят передний конец], grip — их радиус.
 * head — докуда достаёт макушка: за ней стоит башня.
 */
export interface LegBench { kind: 'legbench'; top: number; z: number; chest: [number, number, number]; thighs: [number, number, number]; thick: number; axle: [number, number]; arm: number; roller: number; from: number; hand: [number, number, number, number]; grip: number; head: number }

const DEG = Math.PI / 180;

export function legbench(k: Kit, g: LegBench) {
  const { group, box, beam, bar, tube, handle, feet, mat } = k, F = mat('frame'), R = mat('rubber'), side = mat('frame', 1), [, zk] = g.axle;
  // точка подушки: along — от сгиба, deep — вглубь; e = 1 — к голове, −1 — к коленям
  const on = (e: 1 | -1, along: number, deep: number): P3 => { const a = (e > 0 ? g.chest : g.thighs)[2] * DEG; return [0, g.top - along * Math.sin(a) - deep * Math.cos(a), g.z + e * (along * Math.cos(a) - deep * Math.sin(a))]; };
  for (const e of SIDES) {
    const [long, wide] = e > 0 ? g.chest : g.thighs, from = 0.02;
    beam(group, mat('pad'), on(e, from, g.thick / 2), on(e, long, g.thick / 2), wide, g.thick, 0.028);
    beam(group, F, on(e, from + 0.03, g.thick + 0.006), on(e, long - 0.03, g.thick + 0.006), wide * 0.74, 0.012, 0.004);
    beam(group, F, on(e, -0.01, g.thick + 0.04), on(e, long - 0.07, g.thick + 0.04), 0.06, 0.056);
  }
  const t = drive(k, { axle: g.axle, arm: g.arm, roller: g.roller, from: g.from, way: -1, to: 1, tower: [g.head + 0.07 + POST / 2, 1.42], picked: 5 });

  // стойки: под бёдрами и под грудью, балка на полу до башни
  const y = (e: 1 | -1, z: number) => { const a = (e > 0 ? g.chest : g.thighs)[2] * DEG; return g.top - Math.abs(z - g.z) * Math.tan(a) - (g.thick + 0.05) / Math.cos(a); };
  const zb = g.z - g.thighs[0] * 0.52, zf = on(1, g.chest[0] - 0.13, 0)[2];
  for (const [e, z] of [[-1, zb], [1, zf]] as const) box(group, F, POST, y(e, z), POST, 0, y(e, z) / 2 + 0.01, z);
  box(group, F, POST, 0.05, t.z2 - zb, 0, 0.034, (t.z2 + zb) / 2);
  box(group, F, SIDE + 0.27, 0.055, 0.07, (SIDE - 0.27) / 2, 0.034, zb);
  feet(group, [[-0.265, 0, zb]], 0.05, 0.082);
  box(group, F, 0.54, 0.055, 0.07, 0, 0.034, zf);
  feet(group, [[-0.265, 0, zf]], 0.05, 0.082);
  // боковая балка: от стойки с осью вдоль троса к башне
  const from = zk - 0.05;
  box(group, side, POST, 0.05, t.z2 - from, SIDE, 0.034, (t.z2 + from) / 2);
  feet(group, [[SIDE, 0, from]], 0.082, 0.05, 1);
  beam(group, side, [SIDE, 0.05, zk + 0.24], [SIDE, 0.3, zk + 0.02], 0.04, 0.045);

  // рукояти под передним краем скамьи: гнутая труба на выносе от передней стойки
  const [xh, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), grip = (s: number, d: number): P3 => [s * xh, yh + d * dy, zh + d * dz], [, yl, zl] = grip(1, -0.1), yc = yl - 0.025, zc = zl - 0.035;
  tube(group, F, [grip(-1, 0.07), grip(-1, -0.1), [-xh, yc, zc], [xh, yc, zc], grip(1, -0.1), grip(1, 0.07)], g.grip * 0.86, 0.04, 20);
  for (const s of SIDES) { handle(group, grip(s, -0.062), grip(s, 0.066), g.grip); bar(group, R, grip(s, 0.066), grip(s, 0.078), g.grip * 1.2, 24); }
  beam(group, F, [0, yc, zf], [0, yc, zc + 0.02], 0.046, 0.046);
}
