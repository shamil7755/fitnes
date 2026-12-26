import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: плечи со штангой и гантелями.

/**
 * Скамья для жима сидя: спинка почти отвесная. top и z — высота и место сгиба подушек, tilt — наклон спинки к полу, °,
 * back — на какую длину от сгиба поднимается спинка, seat — длина сиденья, rise — на сколько ° приподнят его передний край.
 */
export interface Upright { kind: 'upright'; top: number; z: number; width: number; thick: number; tilt: number; back: number; seat: number; rise: number }

export function upright(k: Kit, g: Upright) {
  const { group, box, beam, bar, rod, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = g.tilt * Math.PI / 180, b = g.rise * Math.PI / 180, y = 0.045;
  // точка на подушке: along — вдоль неё от сгиба, deep — вглубь от поверхности
  const onBack = (along: number, deep: number): P3 => [0, g.top + along * Math.sin(a) - deep * Math.cos(a), g.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): P3 => [0, g.top + along * Math.sin(b) - deep * Math.cos(b), g.z + along * Math.cos(b) + deep * Math.sin(b)];
  beam(group, mat('pad'), onBack(0.035, g.thick / 2), onBack(g.back, g.thick / 2), g.width, g.thick, 0.026);
  beam(group, F, onBack(0.075, g.thick + 0.006), onBack(g.back - 0.04, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  // сиденье чуть шире спинки и заходит под неё
  beam(group, mat('pad'), onSeat(-0.06, g.thick / 2), onSeat(g.seat, g.thick / 2), g.width + 0.04, g.thick, 0.026);
  beam(group, F, onSeat(-0.03, g.thick + 0.006), onSeat(g.seat - 0.035, g.thick + 0.006), g.width * 0.74, 0.012, 0.004);

  // задняя стойка идёт от пола до верха спинки одной трубой и наклонена вместе с ней
  const deep = g.thick + 0.012 + 0.035, along = (h: number) => (h - g.top + deep * Math.cos(a)) / Math.sin(a), post = (h: number) => onBack(along(h), deep), low = post(y);
  beam(group, F, low, onBack(g.back - 0.07, deep), 0.07, 0.07);
  beam(group, R, onBack(g.back - 0.074, deep), onBack(g.back - 0.052, deep), 0.075, 0.075, 0.012);
  // балка под сиденьем и передняя стойка: труба в трубе, высоту держит фиксатор
  const under = g.thick + 0.012 + 0.025, zp = g.z + g.seat * 0.62, hp = onSeat(g.seat * 0.62, under)[1];
  beam(group, F, [0, onSeat(0, under)[1], post(onSeat(0, under)[1])[2]], onSeat(g.seat - 0.05, under), 0.06, 0.05);
  box(group, F, 0.07, 0.17, 0.07, 0, 0.13, zp);
  box(group, S, 0.052, hp - 0.17, 0.052, 0, (hp + 0.17) / 2, zp, 0.006);
  box(group, R, 0.076, 0.018, 0.076, 0, 0.218, zp, 0.006);
  knob(group, [-0.034, 0.178, zp], [-0.072, 0.178, zp], 0.022);
  // нижняя рама: сзади длиннее, чтобы скамья не опрокинулась назад
  const front = g.z + g.seat * 0.72, rear = g.z - 0.47;
  box(group, F, 0.07, 0.05, front - rear, 0, y - 0.008, (front + rear) / 2);
  for (const [z, w] of [[front, 0.44], [rear, 0.58]] as const) { box(group, F, w, 0.052, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // подкос от задней опоры к спинке: ползун на трубе с отверстиями меняет наклон
  const hold = onBack(g.back * 0.6, deep + 0.03), sit: P3 = [0, y + 0.02, rear + 0.09];
  beam(group, F, sit, hold, 0.05, 0.035);
  const mid = (t: number): P3 => [0, sit[1] + (hold[1] - sit[1]) * t, sit[2] + (hold[2] - sit[2]) * t];
  for (let i = 0; i < 6; i++) { const [, h, z] = mid(0.2 + i * 0.085); rod(group, R, 0.0075, 0.0525, 0, h, z, 14); }
  box(group, F, 0.09, 0.06, 0.1, 0, y + 0.04, sit[2] + 0.005, 0.012);
  knob(group, [-0.045, y + 0.045, sit[2] + 0.005], [-0.082, y + 0.045, sit[2] + 0.005], 0.02);
  rod(group, S, 0.013, 0.09, 0, hold[1], hold[2]);
  // колёса для перевозки
  for (const s of SIDES) { rod(group, R, 0.045, 0.026, s * 0.325, 0.045, rear, 28); rod(group, S, 0.02, 0.03, s * 0.325, 0.045, rear, 20); }
  bar(group, S, [-0.05, low[1] + 0.03, low[2]], [0.05, low[1] + 0.03, low[2]], 0.011, 16);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type DeltsGear = Upright;
export const DELTS = { upright };
