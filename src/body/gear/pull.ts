import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { leave, clip } from './cable';

// Снаряды для спины: перекладина, верхний блок, скамья к нижнему блоку, гравитрон, Т-гриф.

/** Перекладина на стойке: height — ось, r — радиус. Стойка позади человека, а с ahead — перед ним: тогда хорошо видно спину. */
export interface PullUp { kind: 'pullup'; height: number; r: number; ahead?: boolean }
/**
 * Верхний блок: seat — высота сиденья, pulley — [высота ролика, z, где с него сходит трос], roller — валики над бёдрами [высота, z],
 * bend — где концы грифа загнуты вниз [от середины, наклон, °], r — его радиус, rope — самая короткая длина троса. Гриф — в bar: [высота, z].
 */
export interface LatPull { kind: 'latpull'; seat: number; pulley: [number, number]; roller: [number, number]; bend: [number, number]; r: number; rope: number }
/** Скамья к нижнему блоку: top — верх сиденья, z — где сидят, plate — упор для стоп [высота голеностопа, z, наклон к полу, °], to — z стойки блока. */
export interface RowBench { kind: 'rowbench'; top: number; z: number; plate: [number, number, number]; to: number }
/** Т-гриф: гриф закреплён на полу в точке [y, z], рукоять — в hold метрах от неё: ±half от середины, на lift выше грифа. turn — какую долю наклона грифа рукоять отыгрывает назад: ручки остаются почти ровными. Угол грифа — lever. */
export interface TBar { kind: 'tbar'; y: number; z: number; hold: number; half: number; lift: number; turn: number; r: number; plates: number[] }
/** Гравитрон: height — высота рукоятей, half — от середины, slope — наклон рукоятей наружу вниз, °. Подушка под коленями — tracks.pad. */
export interface Gravitron { kind: 'gravitron'; height: number; half: number; r: number; slope: number }

const POST = 0.07, WHEEL = 0.045;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;

export function pullup(k: Kit, g: PullUp) {
  const { box, bar, beam, tube, feet, mat } = k, S = mat('steel'), h = g.height, group = new THREE.Group();
  if (g.ahead) group.scale.z = -1;
  k.group.add(group);
  const x = 0.53, z = -0.56, top = h + 0.075;
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s);
    // стойка, вынос вперёд и косынка под ним
    box(group, F, POST, top + 0.03, POST, s * x, (top + 0.03) / 2, z);
    box(group, R, POST + 0.006, 0.02, POST + 0.006, s * x, top + 0.036, z, 0.008);
    beam(group, F, [s * x, top - 0.02, z], [s * x, top - 0.02, 0.045], 0.05, 0.06);
    beam(group, F, [s * x, top - 0.34, z + 0.02], [s * x, top - 0.04, -0.25], 0.04, 0.045);
    box(group, R, 0.056, 0.066, 0.014, s * x, top - 0.02, 0.05, 0.006);
    // перекладина держится в хомуте
    bar(group, F, [s * (x - 0.025), h, 0], [s * (x + 0.025), h, 0], g.r * 1.9, 28);
    // опора на полу: полоз вперёд и назад, подкос
    box(group, F, POST, 0.055, 1.18, s * x, 0.034, z + 0.24);
    feet(group, [[s * x, 0, z - 0.345], [s * x, 0, z + 0.825]], 0.084, 0.05, s);
    beam(group, F, [s * x, 0.05, z + 0.42], [s * x, 0.46, z + 0.02], 0.04, 0.045);
    bar(group, R, [s * 0.215, h, 0], [s * 0.4, h, 0], g.r + 0.0012, 28);
  }
  for (const y of [0.4, top - 0.02]) box(group, mat('frame'), x * 2, 0.06, 0.05, 0, y, z);
  box(group, mat('frame'), x * 2, 0.05, 0.06, 0, 0.034, z);
  const ends: P3[] = [[-0.72, h - 0.075, 0.03], [-0.6, h, 0], [0.6, h, 0], [0.72, h - 0.075, 0.03]];
  tube(group, S, ends, g.r, 0.05, 24);
  for (const s of SIDES) bar(group, mat('rubber', s), [s * 0.715, h - 0.072, 0.0288], [s * 0.728, h - 0.08, 0.032], g.r * 1.25, 20);
}

/**
 * Башня со стопкой грузов: передняя стойка в z = z1, задняя дальше от человека, верх yt. Трос идёт над верхней балкой.
 * nose — докуда балка выступает к человеку; там висит ролик. Возвращает подъём груза: lift(h).
 */
export function tower(k: Kit, { z1, yt, nose, count, picked }: { z1: number; yt: number; nose: number; count: number; picked: number }) {
  const { group, box, beam, feet, mat } = k, F = mat('frame'), R = mat('rubber'), deep = 0.45, z2 = z1 + deep, zs = z1 + deep / 2;
  for (const z of [z1, z2]) box(group, F, POST, yt, POST, 0, yt / 2, z);
  const from = nose, to = z2 + POST / 2 + 0.01;
  box(group, F, POST, 0.08, to - from, 0, yt, (from + to) / 2);
  for (const z of [from - 0.003, to + 0.003]) box(group, R, POST + 0.006, 0.086, 0.014, 0, yt, z, 0.006);
  if (z1 - nose > 0.3) beam(group, F, [0, yt - 0.34, z1 - 0.01], [0, yt - 0.02, z1 - 0.3], 0.045, 0.05);
  // задняя опора; передняя у каждого тренажёра своя
  box(group, F, 0.72, 0.055, 0.07, 0, 0.034, z2);
  feet(group, [[-0.355, 0, z2], [0.355, 0, z2]], 0.05, 0.082);
  for (const s of SIDES) beam(group, F, [s * 0.2, 0.055, z2], [s * 0.022, 0.3, z2], 0.032, 0.032);
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: 0.29, depth: 0.12, count, picked, height: yt - 0.04, turn: true });
  // трос от груза через ролик над балкой
  const yw = yt + 0.04 + WHEEL + 0.012, drop = k.cable(group);
  k.pulley(group, [0, yw, zs - WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, yw - WHEEL / 2 - 0.008, zs - WHEEL, 0.002);
  const lift = (h: number) => { pack.lift(h); drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs)); };
  return { z2, zs, yw, lift };
}

/** Верхний блок: сиденье с валиками для бёдер, башня впереди, ролик над головой на выносе балки. */
export function latpull(k: Kit, g: LatPull) {
  const { group, box, bar, beam, tube, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const [yp, zp] = g.pulley, [yr, zr] = g.roller, yt = yp + WHEEL + 0.05, z1 = 0.7;
  const t = tower(k, { z1, yt, nose: zp - 0.02, count: 15, picked: 7 });
  // ролик под концом балки: трос приходит по верху и уходит вниз
  const wheel = V(0, yp, zp + WHEEL), over = V(0, t.yw, zp + WHEEL + 0.06);
  k.pulley(group, over.toArray() as unknown as P3, 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, over.y - WHEEL / 2 - 0.008, over.z, 0.002);
  k.still(group, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, over.z]);
  k.still(group, [0, t.yw, over.z - WHEEL], [0, yp, over.z - WHEEL]);
  k.pulley(group, [0, yp, zp + WHEEL], 'x', WHEEL, undefined, false);
  for (const s of SIDES) box(group, F, 0.006, 0.13, 0.05, s * 0.0165, yp + 0.045, zp + WHEEL, 0.002);
  bar(group, S, [-0.026, yp, zp + WHEEL], [0.026, yp, zp + WHEEL], 0.008, 16);
  // сиденье и стойка с валиками: высота валиков меняется
  const zs = 0.0, th = 0.075;
  box(group, mat('pad'), 0.36, th, 0.34, 0, g.seat - th / 2, zs - 0.03, 0.028);
  box(group, F, 0.27, 0.012, 0.26, 0, g.seat - th - 0.006, zs - 0.03, 0.004);
  box(group, F, 0.075, g.seat - th - 0.05, 0.075, 0, (g.seat - th) / 2 + 0.02, zs - 0.03);
  box(group, F, POST, yr - 0.02, POST, 0, yr / 2, zr + 0.03);
  box(group, S, 0.052, 0.12, 0.052, 0, yr + 0.02, zr + 0.03, 0.006);
  box(group, F, 0.09, 0.07, 0.09, 0, yr, zr + 0.03, 0.01);
  knob(group, [0, yr - 0.09, zr + 0.065], [0, yr - 0.09, zr + 0.1], 0.024);
  for (let i = 0; i < 3; i++) bar(group, R, [-0.0265, yr + 0.05 + i * 0.012, zr + 0.03], [-0.0255, yr + 0.05 + i * 0.012, zr + 0.03], 0.004, 12);
  bar(group, S, [-0.3, yr, zr], [0.3, yr, zr], 0.013, 24);
  for (const s of SIDES) { bar(group, mat('pad'), [s * 0.065, yr, zr], [s * 0.285, yr, zr], 0.048, 40); for (const e of [0.062, 0.288]) bar(group, R, [s * (e - 0.003), yr, zr], [s * (e + 0.003), yr, zr], 0.051, 40); }
  // рама на полу: балка от сиденья к башне, поперечины
  const back = zs - 0.17;
  box(group, F, POST, 0.05, t.z2 - back, 0, 0.034, (t.z2 + back) / 2);
  for (const [z, w] of [[back, 0.56], [z1, 0.5]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  beam(group, F, [0, 0.055, zr + 0.24], [0, 0.3, zr + 0.05], 0.04, 0.045);
  // гриф: прямая середина, концы загнуты вниз
  const h = new THREE.Group(), w = 0.56, [xb, slope] = g.bend, end3 = (s: number, x: number): P3 => [s * x, -(x - xb) * Math.tan(slope * DEG), 0];
  h.userData.moving = true;
  group.add(h);
  tube(h, S, [end3(-1, w), [-xb, 0, 0], [xb, 0, 0], end3(1, w)], g.r, 0.03, 24);
  for (const s of SIDES) { bar(h, R, end3(s, xb + 0.018), end3(s, w - 0.035), g.r + 0.0012, 28); bar(h, R, end3(s, w - 0.006), end3(s, w + 0.012), g.r * 1.45, 24); }
  bar(h, S, [-0.024, 0, 0], [0.024, 0, 0], g.r * 1.35, 28);
  box(h, S, 0.012, 0.05, 0.026, 0, 0.034, 0, 0.004);
  clip(k, h, 0.052);
  const cable = k.cable(group), y = V(0, 0, 0), end = V(0, 0, 0);
  k.poses.push(({ bar: b }) => {
    if (!b) return;
    h.position.set(0, b[0], b[1]);
    y.copy(wheel).setZ(zp).sub(h.position).normalize();
    h.rotation.x = Math.atan2(y.z, y.y);
    end.copy(h.position).addScaledVector(y, 0.115);
    const out = leave(wheel, end, WHEEL, -1);
    cable.set(out, end);
    t.lift(0.014 + Math.max(0, Math.hypot(yp - b[0], zp - b[1]) - g.rope));
  });
  k.reach.push(({ bar: b }) => (b ? SIDES.map((s) => V(s * (w + 0.02), b[0], b[1])) : []));
}

/** Скамья с упором для стоп: стоит перед блочной стойкой и соединена с ней балкой. */
export function rowbench(k: Kit, g: RowBench) {
  const { group, box, bar, beam, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), th = 0.075;
  const from = g.z - 0.32, to = g.z + 0.3, len = to - from, zc = (from + to) / 2, [ya, za, tilt] = g.plate, a = tilt * DEG;
  box(group, mat('pad'), 0.32, th, len, 0, g.top - th / 2, zc, 0.028);
  box(group, F, 0.24, 0.012, len - 0.08, 0, g.top - th - 0.006, zc, 0.004);
  box(group, F, 0.06, 0.06, len - 0.05, 0, g.top - th - 0.04, zc);
  for (const z of [from + 0.08, to - 0.08]) box(group, F, POST, g.top - th - 0.06, POST, 0, (g.top - th - 0.06) / 2 + 0.02, z);
  // балка до стойки блока, задняя поперечина
  box(group, F, POST, 0.05, g.to - from - 0.08, 0, 0.034, (from + 0.08 + g.to) / 2);
  box(group, F, 0.56, 0.055, 0.07, 0, 0.034, from + 0.08);
  feet(group, [[-0.275, 0, from + 0.08], [0.275, 0, from + 0.08]], 0.05, 0.082);
  // упор: две рифлёные площадки на поперечной трубе. Стопа стоит на них всей подошвой
  const along = V(0, Math.sin(a), Math.cos(a)), up = V(0, Math.cos(a), -Math.sin(a)), mid = V(0, ya, za).addScaledVector(along, 0.045);
  const at = (s: number, l: number, d: number): P3 => { const p = mid.clone().addScaledVector(along, l).addScaledVector(up, d); return [s, p.y, p.z]; };
  for (const s of SIDES) {
    const x = s * 0.145;
    beam(group, F, at(x, -0.15, -0.012), at(x, 0.15, -0.012), 0.13, 0.014, 0.005);
    for (let i = -3; i <= 3; i++) beam(group, R, at(x - 0.058, i * 0.04, -0.0035), at(x + 0.058, i * 0.04, -0.0035), 0.018, 0.006, 0.002);
    beam(group, F, at(x, -0.158, 0.004), at(x, -0.146, 0.004), 0.13, 0.03, 0.004); // бортик под пяткой
  }
  const hold = at(0, 0, -0.045);
  bar(group, F, [-0.21, hold[1], hold[2]], [0.21, hold[1], hold[2]], 0.02, 24);
  beam(group, F, [0, 0.05, hold[2] + 0.03], [0, hold[1] + 0.02, hold[2] + 0.005], 0.06, 0.06);
  beam(group, F, [0, 0.05, hold[2] + 0.24], [0, hold[1] - 0.01, hold[2] + 0.02], 0.045, 0.045);
  bar(group, S, [-0.05, hold[1], hold[2]], [0.05, hold[1], hold[2]], 0.024, 24);
}

/** Блины: вес → [радиус, толщина] — как у штанги (free.ts). */
const PLATES: Record<number, [number, number]> = { 20: [0.225, 0.044], 15: [0.2, 0.038], 10: [0.1625, 0.03], 5: [0.115, 0.024] };

/** Т-гриф: гриф в поворотном гнезде на полу, под него подведена V-образная рукоять. */
export function tbar(k: Kit, g: TBar) {
  const { group, box, bar, tube, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  // гнездо: плита на полу, стакан на шарнире
  box(group, F, 0.36, 0.016, 0.36, 0, 0.01, g.z, 0.006);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) bar(group, S, [sx * 0.145, 0.016, g.z + sz * 0.145], [sx * 0.145, 0.026, g.z + sz * 0.145], 0.014, 16);
  for (const s of SIDES) box(group, F, 0.012, 0.09, 0.07, s * 0.048, 0.05, g.z, 0.004);
  bar(group, S, [-0.062, g.y, g.z], [0.062, g.y, g.z], 0.011, 18);
  const o = new THREE.Group();
  o.position.set(0, g.y, g.z);
  o.userData.moving = true;
  group.add(o);
  // дальше всё вдоль z: в кадре группа поворачивается на угол грифа
  bar(o, F, [0, 0, -0.03], [0, 0, 0.26], 0.034, 32);
  bar(o, R, [0, 0, 0.26], [0, 0, 0.275], 0.036, 32);
  const inner = 1.77, end = 2.2;
  bar(o, S, [0, 0, 0.05], [0, 0, inner], 0.014, 28);
  bar(o, S, [0, 0, inner], [0, 0, inner + 0.022], 0.037, 28);
  bar(o, S, [0, 0, inner + 0.022], [0, 0, end], 0.025, 28);
  let z = inner + 0.022;
  for (const kg of g.plates) {
    const [r, w] = PLATES[kg], prof = [[0.025, 0], [r * 0.3, 0], [r * 0.34, w * 0.2], [r * 0.82, w * 0.2], [r * 0.86, 0], [r - 0.006, 0], [r, 0.006], [r, w - 0.006], [r - 0.006, w], [r * 0.86, w], [r * 0.82, w * 0.8], [r * 0.34, w * 0.8], [r * 0.3, w], [0.025, w]].map(([x, y]) => new THREE.Vector2(x, y));
    const m = k.add(o, new THREE.LatheGeometry(prof, 64), mat('plate'), 0, 0, z);
    m.rotation.x = Math.PI / 2;
    z += w + 0.002;
  }
  bar(o, F, [0, 0, z], [0, 0, z + 0.028], 0.036, 30);
  // рукоять: дуга проходит под грифом, ручки — по бокам от него
  const v = new THREE.Group(), y = g.lift;
  v.position.z = g.hold;
  o.add(v);
  v.userData.moving = true;
  for (const s of SIDES) {
    tube(v, S, [[s * g.half, y, 0.064], [s * g.half, y - 0.03, 0.062], [0, -0.03, 0.012], [-s * g.half, y - 0.03, -0.062], [-s * g.half, y, -0.064]], 0.0075, 0.03, 14);
    bar(v, R, [s * g.half, y, -0.058], [s * g.half, y, 0.058], g.r, 26);
    for (const e of SIDES) bar(v, S, [s * g.half, y, e * 0.058], [s * g.half, y, e * 0.071], g.r * 1.15, 24);
  }
  k.poses.push(({ lever: a = 0.2 }) => { o.rotation.x = -a; v.rotation.x = a * g.turn; });
  k.reach.push(({ lever: a = 0.2 }) => { const r = PLATES[g.plates[0]][0]; return [V(0, g.y + Math.sin(a) * end, g.z + Math.cos(a) * end), ...SIDES.flatMap((s) => [V(s * r, g.y + Math.sin(a) * 1.85, g.z + Math.cos(a) * 1.85), V(0, g.y + Math.sin(a) * 1.85 + s * r * Math.cos(a), g.z + Math.cos(a) * 1.85 - s * r * Math.sin(a))])]; });
}

/** Гравитрон: колени на подушке, она поднимается вместе с человеком, а стопка грузов опускается и помогает. */
export function gravitron(k: Kit, g: Gravitron) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel');
  const z1 = 0.6, yt = g.height + 0.1, x = 0.5, t = tower(k, { z1, yt, nose: z1 - 0.05, count: 15, picked: 9 });
  const a = g.slope * DEG;
  for (const s of SIDES) {
    // консоли от башни назад, к рукоятям
    const Fs = mat('frame', s), Rs = mat('rubber', s);
    beam(group, Fs, [s * 0.03, yt, z1], [s * x, yt, z1 - 0.12], 0.06, 0.07);
    beam(group, Fs, [s * x, yt, z1 - 0.13], [s * x, yt, -0.03], 0.05, 0.06);
    box(group, Rs, 0.056, 0.066, 0.014, s * x, yt, -0.035, 0.006);
    beam(group, Fs, [s * 0.03, yt - 0.36, z1 - 0.01], [s * (x - 0.06), yt - 0.04, z1 - 0.12], 0.04, 0.045);
    // рукоять: труба от консоли вниз и внутрь
    const on = (d: number): P3 => [s * (g.half + d * Math.cos(a)), g.height - d * Math.sin(a), 0];
    tube(group, mat('steel', s), [[s * x, yt - 0.02, 0], [s * x, on(0.14)[1], 0], on(0.02), on(-0.14)], 0.0135, 0.03, 20);
    handle(group, on(-0.1), on(0.085), g.r, s);
    // подножки, с которых встают на подушку
    beam(group, Fs, [s * 0.03, 0.3, z1 - 0.02], [s * 0.36, 0.3, z1 - 0.12], 0.05, 0.05);
    box(group, Rs, 0.14, 0.022, 0.2, s * 0.4, 0.326, z1 - 0.17, 0.008);
    // направляющие каретки
    bar(group, S, [s * 0.085, 0.16, z1 - 0.1], [s * 0.085, 1.62, z1 - 0.1], 0.0135, 22);
  }
  for (const y of [0.16, 1.62]) box(group, F, 0.26, 0.04, 0.1, 0, y, z1 - 0.075, 0.006);
  // рама на полу
  const front = -0.3;
  box(group, F, POST, 0.05, t.z2 - front, 0, 0.034, (t.z2 + front) / 2);
  for (const [z, w] of [[front, 0.8], [z1, 0.6]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // каретка с подушкой
  const o = new THREE.Group(), zp = -0.04;
  o.userData.moving = true;
  group.add(o);
  box(o, mat('pad'), 0.46, 0.07, 0.32, 0, -0.035, zp, 0.028);
  box(o, F, 0.36, 0.012, 0.24, 0, -0.076, zp, 0.004);
  for (const s of SIDES) { beam(o, F, [s * 0.13, -0.1, zp - 0.08], [s * 0.1, -0.1, z1 - 0.12], 0.045, 0.05); bar(o, F, [s * 0.085, -0.19, z1 - 0.1], [s * 0.085, -0.02, z1 - 0.1], 0.026, 26); }
  box(o, F, 0.24, 0.05, 0.03, 0, -0.16, z1 - 0.135, 0.006);
  box(o, F, 0.24, 0.05, 0.03, 0, -0.05, z1 - 0.135, 0.006);
  knob(o, [0.12, -0.16, z1 - 0.135], [0.155, -0.16, z1 - 0.135], 0.02);
  // трос каретки: вверх к ролику на передней стойке башни
  const yw = yt - 0.14, line = k.cable(group);
  k.pulley(group, [0, yw, z1 - POST / 2 - 0.028], 'x', 0.026);
  k.still(group, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, z1 - 0.02]);
  k.pulley(group, [0, t.yw, z1 - 0.02], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, t.yw - WHEEL / 2 - 0.008, z1 - 0.02, 0.002);
  const low = Infinity;
  let base = low;
  const put = (y: number) => { o.position.y = y; line.set(V(0, y - 0.03, z1 - 0.112), V(0, yw, z1 - 0.112)); };
  k.poses.push(({ at }) => { const y = at.pad?.[0] ?? 0.6; base = Math.min(base, y); put(y); t.lift(0.014 + Math.max(0, TRAVEL - (y - LOW))); });
  k.reach.push(({ at }) => { const y = at.pad?.[0] ?? 0.6; return SIDES.map((s) => V(s * 0.23, y - 0.08, zp - 0.16)); });
}
const LOW = 0.6, TRAVEL = 0.66; // нижнее положение подушки и её ход, м

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PullGear = PullUp | LatPull | RowBench | TBar | Gravitron;
export const PULL = { pullup, latpull, rowbench, tbar, gravitron };
