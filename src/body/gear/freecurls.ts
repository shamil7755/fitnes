import * as THREE from 'three';
import { preacher, type Preacher } from './benches';
import { incline, type Incline } from './free';
import type { Kit, P3 } from './kit';

// Снаряды: подъёмы гантелей на бицепс.

const DEG = Math.PI / 180;

/** Наклонная скамья под гантели; балка на полу продолжена до гнезда подпорки. turned — на неё ложатся грудью: скамья развёрнута к человеку верхним краем, z — в её осях. */
export interface CurlIncline extends Omit<Incline, 'kind' | 'adjust'> { kind: 'curlincline'; turned?: boolean }
/** Скамья Скотта, на которую ложатся грудью с обратной стороны: та же самая, но развёрнута; все размеры — в её осях. */
export interface CurlPreacher extends Omit<Preacher, 'kind'> { kind: 'curlpreacher' }
/** Скамья с почти отвесной спинкой: размеры — как у наклонной. */
export interface CurlSeat extends Omit<Incline, 'kind' | 'adjust'> { kind: 'curlseat' }

/** Та же мастерская, но всё собирается в развёрнутой к человеку группе. */
function turn(k: Kit): Kit {
  const group = new THREE.Group();
  group.rotation.y = Math.PI;
  k.group.add(group);
  return { ...k, group };
}

export function curlincline(k: Kit, g: CurlIncline) {
  const own = g.turned ? turn(k) : k, { group, box, mat } = own, a = g.tilt * DEG;
  incline(own, { ...g, kind: 'incline', adjust: true });
  // гнездо подпорки стоит позади опоры с колёсами: туда доходит балка с резиновой пяткой (места — как в incline)
  const rear = g.z - g.back * Math.cos(a) * 0.8, sit = g.z - g.back * 0.62 * Math.cos(a) - (g.thick + 0.075) * Math.sin(a) - 0.16, end = sit - 0.05;
  box(group, mat('frame'), 0.06, 0.05, rear - end, 0, 0.045, (rear + end) / 2);
  box(group, mat('rubber'), 0.07, 0.024, 0.07, 0, 0.013, sit, 0.006);
}

export const curlpreacher = (k: Kit, g: CurlPreacher) => preacher(turn(k), { ...g, kind: 'preacher' });

export function curlseat(k: Kit, g: CurlSeat) {
  const { group, box, beam, feet, mat } = k, F = mat('frame'), a = g.tilt * DEG, b = g.rise * DEG;
  // точка на подушке: along — вдоль неё от сгиба, deep — вглубь от поверхности
  const onBack = (along: number, deep: number): P3 => [0, g.top + along * Math.sin(a) - deep * Math.cos(a), g.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): P3 => [0, g.top + along * Math.sin(b) - deep * Math.cos(b), g.z + along * Math.cos(b) + deep * Math.sin(b)];
  for (const [len, on, gap] of [[g.back, onBack, 0.02], [g.seat, onSeat, 0.012]] as const) {
    beam(group, mat('pad'), on(gap, g.thick / 2), on(len, g.thick / 2), g.width, g.thick, 0.024);
    beam(group, F, on(gap + 0.03, g.thick + 0.006), on(len - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  }
  // отвесная стойка за спинкой и две перемычки к ней
  const high = onBack(g.back * 0.8, g.thick + 0.012), post = high[2] - 0.075, front = g.z + g.seat * 0.7, y = 0.045;
  beam(group, F, [0, y, post], [0, high[1] + 0.05, post], 0.07, 0.07);
  box(group, mat('rubber'), 0.074, 0.012, 0.074, 0, high[1] + 0.054, post, 0.005);
  for (const along of [0.8, 0.25]) { const p = onBack(g.back * along, g.thick + 0.01); beam(group, F, [0, p[1], post], p, 0.05, 0.05); }
  // под сиденьем — балка от стойки, спереди — ножка; на полу — рама с поперечинами
  const under = g.top - g.thick - 0.045;
  beam(group, F, [0, under, post], [0, under, g.z + g.seat - 0.04], 0.06, 0.06);
  beam(group, F, [0, y, front], [0, under, front], 0.06, 0.06);
  box(group, F, 0.06, 0.05, front - post, 0, y, (front + post) / 2);
  beam(group, F, [0, y, post + 0.2], [0, under, post + 0.02], 0.045, 0.045);
  for (const [z, w] of [[front, 0.44], [post, 0.56]] as const) { box(group, F, w, 0.05, 0.06, 0, 0.032, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.045, 0.07); }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type FreecurlsGear = CurlIncline | CurlPreacher | CurlSeat;
export const FREECURLS = { curlincline, curlpreacher, curlseat };
