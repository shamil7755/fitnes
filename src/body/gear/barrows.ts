import * as THREE from 'three';
import { loaded, PLATES, SHAFT } from './free';
import { SIDES, type Kit, type P3 } from './kit';
import { station, type Seat } from './machines';
import { tower } from './pull';

// Снаряды: тяги штанги, Т-гриф, тренажёры для спины.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Втулки с блинами на своей оси: k без общих путей штанги. */
const own = (k: Kit) => ({ ...k, poses: [], reach: [] }) as Kit;

/**
 * Т-гриф на раме: pivot — шарнир рычага за спиной [высота, z], hold — от него до стойки рукояти, stem — высота стойки над рычагом, half — кисть от середины рукояти,
 * deck — верх площадок для стоп, peg — где на рычаге блины, low — угол, при котором рычаг лежит на упоре, радианы. Угол рычага — lever.
 */
interface TRow { kind: 'brtbar'; pivot: [number, number]; hold: number; stem: number; half: number; deck: number; plates: number[]; peg: number; low: number }
function brtbar(k: Kit, g: TRow) {
  const { group, box, bar, beam, handle, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [py, pz] = g.pivot;
  const rear = pz - 0.05, rest = pz + 1.27, zf = 0.055;
  // рама на полу: балка вдоль, две поперечины на резиновых опорах
  box(group, F, 0.07, 0.05, rest - rear, 0, 0.034, (rest + rear) / 2);
  for (const [z, w] of [[rear, 0.6], [rest, 0.56]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // шарнир: две щеки с подкосами, между ними ось
  for (const s of SIDES) {
    box(group, F, 0.012, py + 0.045, 0.1, s * 0.05, (py + 0.045) / 2 + 0.01, pz, 0.005);
    bar(group, S, [s * 0.056, py, pz], [s * 0.066, py, pz], 0.02, 24);
  }
  bar(group, S, [-0.062, py, pz], [0.062, py, pz], 0.013, 20);
  // площадки для стоп по сторонам рычага
  for (const z of [zf - 0.15, zf + 0.15]) box(group, F, 0.66, 0.036, 0.05, 0, 0.028, z);
  for (const s of SIDES) {
    box(group, F, 0.255, 0.02, 0.42, s * 0.215, g.deck - 0.014, zf, 0.006);
    box(group, R, 0.235, 0.006, 0.4, s * 0.215, g.deck - 0.003, zf, 0.002);
    for (const e of SIDES) box(group, R, 0.05, 0.024, 0.06, s * 0.31, 0.013, zf + e * 0.15, 0.006);
  }
  // упор: на нём рычаг лежит между подходами
  const yr = py + 1.27 * Math.tan(g.low) - 0.031 / Math.cos(g.low);
  box(group, F, 0.06, yr - 0.07, 0.06, 0, (yr - 0.03) / 2 + 0.02, rest);
  box(group, R, 0.085, 0.022, 0.075, 0, yr - 0.011, rest, 0.007);
  beam(group, F, [0, 0.05, rest - 0.24], [0, yr - 0.08, rest - 0.02], 0.04, 0.04);
  // рычаг: в кадре вся группа поворачивается вокруг оси
  const o = new THREE.Group();
  o.position.set(0, py, pz);
  o.userData.moving = true;
  group.add(o);
  bar(o, F, [-0.036, 0, 0], [0.036, 0, 0], 0.034, 32);
  box(o, F, 0.05, 0.06, g.peg + 0.05, 0, 0, (g.peg + 0.05) / 2, 0.01);
  box(o, R, 0.054, 0.064, 0.012, 0, 0, g.peg + 0.052, 0.005);
  // стойка с подкосом и поперечная рукоять
  box(o, F, 0.045, g.stem + 0.02, 0.05, 0, g.stem / 2, g.hold);
  beam(o, F, [0, 0.02, g.hold + 0.2], [0, g.stem - 0.05, g.hold + 0.015], 0.035, 0.035);
  bar(o, S, [-0.05, g.stem, g.hold], [0.05, g.stem, g.hold], 0.024, 28);
  const end = g.half + 0.105;
  bar(o, S, [-end, g.stem, g.hold], [end, g.stem, g.hold], 0.0135, 26);
  for (const s of SIDES) { handle(o, [s * (g.half - 0.085), g.stem, g.hold], [s * (g.half + 0.085), g.stem, g.hold], 0.0148); bar(o, R, [s * end, g.stem, g.hold], [s * (end + 0.01), g.stem, g.hold], 0.0185, 24); }
  // блины с обеих сторон рычага
  const pegs = new THREE.Group();
  pegs.position.set(0, 0, g.peg);
  o.add(pegs);
  loaded(own(k), pegs, g.plates, 0.026, 0.15);
  k.poses.push(({ lever: a = g.low }) => { o.rotation.x = -a; });
  const r = PLATES[g.plates[0]][0];
  k.reach.push(({ lever: a = g.low }) => { const c = V(0, py + g.peg * Math.sin(a), pz + g.peg * Math.cos(a)), h: P3 = [0, py + g.hold * Math.sin(a) + g.stem * Math.cos(a), pz + g.hold * Math.cos(a) - g.stem * Math.sin(a)]; return [...SIDES.flatMap((s) => [V(s * 0.2, c.y + r, c.z), V(s * 0.2, c.y - r, c.z), V(s * 0.2, c.y, c.z + r), V(s * 0.2, c.y, c.z - r), V(s * end, h[1], h[2])])]; });
}

/** Высокая скамья для тяги лёжа: top — верх подушки, from — её край у головы (z), length — длина к ногам. Стойки стоят дальше от головы: под грудью свободно, там ходит гриф. */
interface High { kind: 'brhigh'; top: number; width: number; thick: number; from: number; length: number }
function brhigh(k: Kit, g: High) {
  const { group, box, bar, beam, feet, knob, mat } = k, F = mat('frame'), zc = g.from - g.length / 2, under = g.top - g.thick, rail = under - 0.028, near = g.from - 0.5, far = g.from - g.length + 0.16, front = g.from + 0.16;
  box(group, mat('pad'), g.width, g.thick, g.length, 0, g.top - g.thick / 2, zc, 0.022);
  box(group, F, g.width * 0.84, 0.012, g.length * 0.96, 0, under - 0.006, zc, 0.004);
  for (const s of SIDES) box(group, F, 0.03, 0.032, g.length * 0.94, s * 0.075, rail, zc, 0.006);
  // рама: балка по полу, две поперечины, две стойки с перекладинами под рейками
  box(group, F, 0.07, 0.05, front - far, 0, 0.034, (front + far) / 2);
  for (const [z, w] of [[front, 0.62], [far, 0.62]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  const y1 = rail - 0.016;
  for (const z of [near, far]) {
    box(group, F, 0.075, 0.34, 0.075, 0, 0.21, z);
    box(group, mat('steel'), 0.055, y1 - 0.34, 0.055, 0, (y1 + 0.34) / 2 - 0.01, z, 0.006);
    box(group, mat('rubber'), 0.081, 0.018, 0.081, 0, 0.385, z, 0.006);
    box(group, F, 0.2, 0.03, 0.08, 0, y1 - 0.012, z, 0.006);
    knob(group, [-0.036, 0.33, z], [-0.075, 0.33, z], 0.024);
  }
  // подкос держит вылет подушки, не заходя туда, где ходит гриф
  for (const s of SIDES) beam(group, F, [s * 0.075, 0.42, near + 0.01], [s * 0.075, rail - 0.01, near + 0.17], 0.025, 0.03, 0.006);
  box(group, F, 0.18, 0.05, 0.05, 0, 0.42, near + 0.02, 0.008);
  bar(group, mat('steel'), [-0.1, 0.2, near], [0.1, 0.2, near], 0.012, 16);
}

/** Штанга с опущенной серединой: она обходит скамью снизу. drop — на сколько опущена, inside — половина ширины изгиба, м. */
interface Camber { kind: 'brcamber'; plates: number[]; drop: number; inside: number }
function brcamber(k: Kit, g: Camber) {
  const { bar, tube, mat } = k, moving = new THREE.Group(), { r, inner, sleeve } = SHAFT, w = g.inside;
  k.group.add(moving);
  tube(moving, mat('steel'), [[-inner, 0, 0], [-w - 0.012, 0, 0], [-w + 0.012, -g.drop, 0], [w - 0.012, -g.drop, 0], [w + 0.012, 0, 0], [inner, 0, 0]], r, 0.034, 26);
  for (const s of SIDES) { bar(moving, mat('knurl'), [s * (w + 0.045), 0, 0], [s * 0.42, 0, 0], r + 0.0004, 26); bar(moving, mat('knurl'), [s * 0.435, 0, 0], [s * 0.56, 0, 0], r + 0.0004, 26); }
  loaded(k, moving, g.plates, inner, sleeve);
}

const WHEEL = 0.045;
type Set2 = readonly [number, number];
/** Сиденье на выдвижной стойке: top — верх подушки, z — середина. */
function stool(k: Kit, top: number, z: number, width = 0.36, long = 0.35) {
  const { group, box, knob, mat } = k, F = mat('frame'), S = mat('steel'), th = 0.075;
  box(group, mat('pad'), width, th, long, 0, top - th / 2, z, 0.028);
  box(group, F, width * 0.75, 0.012, long * 0.76, 0, top - th - 0.006, z, 0.004);
  box(group, S, 0.055, top - th - 0.06, 0.055, 0, (top - th) / 2 + 0.02, z, 0.006);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, z);
  box(group, mat('rubber'), 0.081, 0.018, 0.081, 0, 0.246, z, 0.006);
  knob(group, [-0.036, 0.2, z], [-0.075, 0.2, z], 0.024);
}
/** Поперечина на полу с резиновыми опорами. */
function crossFoot(k: Kit, z: number, w: number) { k.box(k.group, k.mat('frame'), w, 0.055, 0.07, 0, 0.034, z); k.feet(k.group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }

/**
 * Тяга сидя: рычаг висит на оси axle [высота, z] под верхней балкой, arm — его длина до рукояти, half — ручка от середины, tilt — на сколько ° её верх подан вперёд от линии рычага.
 * hold: side — два рычага по бокам; v — один посередине с двумя параллельными ручками; bar — один с коротким грифом. pad — упор для груди [середина по высоте, z лица, высота]; foot — площадки для стоп [высота, z, наклон, °, от середины];
 * tower — передняя стойка башни с грузом (z), from — угол рычага на вытянутых руках. Угол — lever: плюс — к человеку.
 */
interface SeatRow { kind: 'brseat'; hold: 'side' | 'v' | 'bar'; seat: number; axle: Set2; arm: number; half: number; r: number; tilt: number; from: number; pad?: [number, number, number]; foot: [number, number, number, number]; tower: number }
function brseat(k: Kit, g: SeatRow) {
  const { group, box, bar, beam, tube, handle, knob, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [ya, za] = g.axle, z1 = g.tower, yt = ya + 0.13, rear = -0.24, POST = 0.07;
  const t = tower(k, { z1, yt, nose: za - 0.09, count: 15, picked: 7 });
  stool(k, g.seat, -0.04);
  // рама на полу
  box(group, F, POST, 0.05, z1 - rear, 0, 0.034, (z1 + rear) / 2);
  crossFoot(k, rear, 0.62); crossFoot(k, z1, 0.6);
  if (g.pad) { // подушка под грудь на стойке между ног
    const [yp, zp, high] = g.pad, zc = zp + 0.19;
    beam(group, mat('pad'), [0, yp - high / 2, zp + 0.0325], [0, yp + high / 2, zp + 0.0325], 0.24, 0.065, 0.026);
    box(group, F, 0.17, high - 0.06, 0.012, 0, yp, zp + 0.071, 0.004);
    box(group, F, 0.065, yp + 0.05, 0.065, 0, (yp + 0.05) / 2, zc);
    box(group, R, 0.071, 0.014, 0.071, 0, yp + 0.056, zc, 0.006);
    box(group, S, 0.05, 0.05, zc - zp - 0.07, 0, yp, (zp + 0.07 + zc) / 2, 0.006);
    knob(group, [0.0325, yp, zc], [0.072, yp, zc], 0.022);
  }
  // площадки для стоп на поперечной трубе
  {
    const [y, z, tip, x] = g.foot, a = tip * Math.PI / 180, along = V(0, Math.sin(a), Math.cos(a)), up = V(0, Math.cos(a), -Math.sin(a)), mid = V(0, y, z).addScaledVector(along, 0.08);
    const on = (s: number, l: number, d: number): P3 => { const p = mid.clone().addScaledVector(along, l).addScaledVector(up, d); return [s, p.y, p.z]; };
    for (const s of SIDES) {
      beam(group, F, on(s * x, -0.15, -0.012), on(s * x, 0.15, -0.012), 0.13, 0.014, 0.005);
      for (let i = -3; i <= 3; i++) beam(group, R, on(s * x - 0.058, i * 0.04, -0.0035), on(s * x + 0.058, i * 0.04, -0.0035), 0.018, 0.006, 0.002);
      beam(group, F, on(s * x, -0.158, 0.004), on(s * x, -0.146, 0.004), 0.13, 0.03, 0.004);
    }
    const hold = on(0, 0.02, -0.042);
    bar(group, F, [-x - 0.05, hold[1], hold[2]], [x + 0.05, hold[1], hold[2]], 0.02, 24);
    if (hold[1] > 0.1) beam(group, F, [0, 0.05, hold[2] + 0.03], [0, hold[1] + 0.02, hold[2] + 0.005], 0.06, 0.06);
  }
  // ось под балкой
  if (g.hold === 'side') box(group, F, 0.1, 0.17, 0.1, 0, ya + 0.05, za, 0.01);
  else { for (const x of SIDES) box(group, F, 0.012, 0.2, 0.09, x * 0.046, ya + 0.065, za, 0.005); box(group, F, 0.08, 0.05, 0.09, 0, ya + 0.075, za, 0.008); } // две щеки на балке, рычаг между ними
  const xl = g.half + 0.13, wide = g.hold === 'side' ? xl + 0.03 : 0.075;
  bar(group, S, [-wide, ya, za], [wide, ya, za], 0.017, 28);
  const o = new THREE.Group(), hook = 0.3, xc = 0.058, L = g.arm, turn = (y: number, z: number, a: number) => V(xc, ya + y * Math.cos(a) - z * Math.sin(a), za + y * Math.sin(a) + z * Math.cos(a));
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  const tl = g.tilt * Math.PI / 180, grip = (x: number, d: number, out = 0): P3 => [x, -L - d * Math.cos(tl) + out * Math.sin(tl), -d * Math.sin(tl) - out * Math.cos(tl)]; // вдоль ручки вниз — d, от человека — минус out
  if (g.hold === 'side') {
    for (const s of SIDES) {
      const Fs = mat('frame', s), Ss = mat('steel', s), x = s * xl, h = s * g.half;
      bar(o, Fs, [x - 0.034, 0, 0], [x + 0.034, 0, 0], 0.036, 32);
      beam(o, Fs, [x, 0, 0], [x, -L + 0.13, 0.04], 0.04, 0.05);
      tube(o, Ss, [[x, -L + 0.2, 0.04], [x, -L + 0.13, 0.05], grip(x, -0.1, -0.05), grip(h, -0.1), grip(h, 0.1), grip(x, 0.1, -0.05), [x, -L + 0.1, 0.05], [x, -L + 0.16, 0.04]], 0.0115, 0.035, 18);
      handle(o, grip(h, -0.066), grip(h, 0.066), g.r, s);
    }
    // перемычка связывает рычаги, за неё тянет трос
    bar(o, F, [-xl, -hook, 0.012], [xl, -hook, 0.012], 0.02, 26);
  } else {
    bar(o, F, [-0.036, 0, 0], [0.036, 0, 0], 0.036, 32);
    if (g.hold === 'v') {
      beam(o, F, [0, 0, 0], [0, -L + 0.12, 0.062], 0.042, 0.05);
      box(o, F, 0.042, 0.27, 0.036, 0, -L, 0.07, 0.008);
      for (const e of SIDES) tube(o, S, [grip(-g.half, e * 0.06), grip(-g.half, e * 0.098), [0, -L - e * 0.11, 0.066], grip(g.half, e * 0.098), grip(g.half, e * 0.06)], 0.0095, 0.03, 18);
      for (const s of SIDES) handle(o, grip(s * g.half, -0.062), grip(s * g.half, 0.062), g.r);
    } else {
      beam(o, F, [0, 0, 0], [0, -L + 0.05, 0.012], 0.042, 0.05);
      box(o, F, 0.05, 0.075, 0.045, 0, -L + 0.012, 0.004, 0.01);
      const end = g.half + 0.1;
      bar(o, S, [-end, -L, 0], [end, -L, 0], g.r * 0.92, 26);
      for (const s of SIDES) { handle(o, [s * (g.half - 0.06), -L, 0], [s * (g.half + 0.075), -L, 0], g.r); bar(o, R, [s * end, -L, 0], [s * (end + 0.01), -L, 0], g.r * 1.3, 24); }
    }
  }
  // крюк троса сбоку от рычага
  box(o, S, 0.012, 0.05, 0.05, xc - 0.008, -hook, 0.03, 0.004);
  if (g.hold !== 'side') bar(o, S, [0.02, -hook, 0.02], [xc, -hook, 0.02], 0.009, 14);
  // трос: от рычага к ролику на стойке, вверх вдоль неё, над балкой к стопке
  const zp = z1 - 0.09, yp = ya - hook + WHEEL, line = k.cable(group), zv = zp + WHEEL;
  k.pulley(group, [xc, yp, zp], 'x', WHEEL);
  box(group, F, 0.045, 0.05, 0.09, 0.045, yp, zp + 0.06, 0.006);
  k.still(group, [xc, yp, zv], [xc, t.yw, zv]);
  k.pulley(group, [xc, t.yw, zp], 'x', WHEEL);
  box(group, F, 0.006, 0.1, 0.036, xc - 0.0165, t.yw - 0.03, zp, 0.002);
  k.still(group, [xc, t.yw + WHEEL, zp], [0, t.yw + WHEEL, t.zs - WHEEL]);
  const from = turn(-hook, 0.05, g.from).distanceTo(V(xc, yp - WHEEL, zp));
  k.poses.push(({ lever: a = g.from }) => {
    o.rotation.x = a;
    const p = turn(-hook, 0.05, a), c = V(xc, yp - WHEEL, zp);
    line.set(p, c);
    t.lift(0.012 + Math.max(0, p.distanceTo(c) - from));
  });
}

/** Сиденье и валики над бёдрами: roller — [высота, z]. */
function clamped(k: Kit, seat: number, [yr, zr]: Set2) {
  const { group, box, bar, knob, mat } = k, F = mat('frame'), S = mat('steel');
  stool(k, seat, -0.03, 0.36, 0.34);
  box(group, F, 0.07, yr - 0.02, 0.07, 0, yr / 2, zr + 0.03);
  box(group, S, 0.052, 0.12, 0.052, 0, yr + 0.02, zr + 0.03, 0.006);
  box(group, F, 0.09, 0.07, 0.09, 0, yr, zr + 0.03, 0.01);
  knob(group, [0, yr - 0.09, zr + 0.065], [0, yr - 0.09, zr + 0.1], 0.024);
  bar(group, S, [-0.3, yr, zr], [0.3, yr, zr], 0.013, 24);
  for (const s of SIDES) { bar(group, mat('pad'), [s * 0.065, yr, zr], [s * 0.285, yr, zr], 0.048, 40); for (const e of [0.062, 0.288]) bar(group, mat('rubber'), [s * (e - 0.003), yr, zr], [s * (e + 0.003), yr, zr], 0.051, 40); }
}
/**
 * Рычажная тяга сверху: axle — ось рычагов впереди человека [высота, z], arm — от неё до рукояти, half — рукоять от середины, tilt — её наклон наружу вниз при угле mid, °; from и to — углы рычага на вытянутых руках и у груди.
 * Угол — lever: плюс — рукояти выше оси.
 */
interface Down { seat: number; roller: Set2; axle: Set2; arm: number; half: number; tilt: number; mid: number; r: number; from: number; to: number }
/** Два рычага на общей оси с рукоятями; возвращает группу, которую поворачивает lever. */
function arms(k: Kit, g: Down) {
  const { bar, beam, tube, handle, mat } = k, [ya, za] = g.axle, xl = g.half + 0.135, o = new THREE.Group(), t = g.tilt * Math.PI / 180, L = g.arm;
  o.position.set(0, ya, za);
  o.userData.moving = true;
  k.group.add(o);
  for (const s of SIDES) {
    const Fs = mat('frame', s), Ss = mat('steel', s), on = (d: number): P3 => [s * (g.half + d * Math.cos(t)), -d * Math.sin(t) * Math.cos(g.mid), -L + d * Math.sin(t) * Math.sin(g.mid)], out = on(0.135 / Math.cos(t));
    bar(o, Fs, [s * (xl - 0.034), 0, 0], [s * (xl + 0.034), 0, 0], 0.04, 32);
    beam(o, Fs, [s * xl, 0, 0], [out[0], out[1], out[2] + 0.075], 0.045, 0.055);
    tube(o, Ss, [[out[0], out[1], out[2] + 0.12], out, on(-0.085)], 0.0125, 0.035, 20);
    handle(o, on(-0.076), on(0.072), g.r, s);
  }
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = a; });
  k.reach.push(({ lever: a = g.from }) => SIDES.map((s) => V(s * (xl + 0.03), ya + L * Math.sin(a), za - L * Math.cos(a))));
  return { o, xl };
}

/** Груз — блины на плечах рычагов за осью: рукояти идут вниз, блины вверх. */
interface DownPlates extends Down { kind: 'brdown'; plates: number[] }
function brdown(k: Kit, g: DownPlates) {
  const { group, box, bar, beam, feet, mat } = k, F = mat('frame'), S = mat('steel'), [ya, za] = g.axle, back = -0.2, xp = 0.2, far = za + 0.46, { o, xl } = arms(k, g);
  clamped(k, g.seat, g.roller);
  // рама: балка от сиденья, две колонны с общей осью наверху, подкосы
  box(group, F, 0.07, 0.05, za - back, 0, 0.034, (za + back) / 2);
  crossFoot(k, back, 0.56); crossFoot(k, za, 0.84);
  for (const s of SIDES) {
    box(group, F, 0.07, ya + 0.05, 0.07, s * xp, (ya + 0.05) / 2, za);
    box(group, mat('rubber'), 0.076, 0.014, 0.076, s * xp, ya + 0.056, za, 0.006);
    box(group, F, 0.06, 0.055, far - za, s * xp, 0.034, (far + za) / 2);
    feet(group, [[s * xp, 0, far]], 0.072, 0.05);
    beam(group, F, [s * xp, 0.06, far - 0.05], [s * xp, 0.66, za + 0.02], 0.045, 0.045);
  }
  for (const y of [0.6, ya - 0.2]) box(group, F, xp * 2, 0.06, 0.05, 0, y, za);
  bar(group, S, [-xl - 0.036, ya, za], [xl + 0.036, ya, za], 0.018, 28);
  // плечо с блинами продолжает рычаг за осью
  const peg = 0.32, drop = -0.03, pegs = new THREE.Group();
  for (const s of SIDES) beam(o, mat('frame', s), [s * xl, 0, 0], [s * xl, drop, peg + 0.03], 0.045, 0.055);
  pegs.position.set(0, drop, peg);
  o.add(pegs);
  loaded(own(k), pegs, g.plates, xl + 0.024, 0.17);
  // упоры: на них рычаги лежат между подходами
  const r = PLATES[g.plates[0]][0], low = g.from + 1.5 * Math.PI / 180 + Math.atan2(-drop, peg + 0.03), yl = ya - 0.16 * Math.sin(low) - 0.032 / Math.cos(low), zl = za + 0.16 * Math.cos(low);
  for (const s of SIDES) { const Fs = mat('frame', s); beam(group, Fs, [s * xp, yl - 0.03, za], [s * xp, yl - 0.03, zl + 0.02], 0.05, 0.04); box(group, Fs, xl - xp + 0.05, 0.03, 0.04, s * (xl + xp) / 2, yl - 0.03, zl, 0.006); box(group, mat('rubber', s), 0.05, 0.018, 0.05, s * xl, yl - 0.008, zl, 0.006); }
  k.reach.push(({ lever: a = g.from }) => { const c = V(0, ya + drop * Math.cos(a) - peg * Math.sin(a), za + drop * Math.sin(a) + peg * Math.cos(a)); return SIDES.flatMap((s) => [V(s * (xl + 0.2), c.y + r, c.z), V(s * (xl + 0.2), c.y - r, c.z), V(s * (xl + 0.2), c.y, c.z + r)]); });
}

/** Груз — стопка плиток со штифтом в раме за осью: её поднимает среднее плечо рычага. */
interface DownPin extends Down { kind: 'brpin' }
function brpin(k: Kit, g: DownPin) {
  const { group, box, bar, beam, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [ya, za] = g.axle, back = -0.2, xp = 0.215, L2 = 0.36, zs = za + L2, z2 = zs + 0.2, yt = 1.5, { o, xl } = arms(k, g);
  clamped(k, g.seat, g.roller);
  box(group, F, 0.07, 0.05, z2 - back, 0, 0.034, (z2 + back) / 2);
  crossFoot(k, back, 0.56); crossFoot(k, za, 0.7); crossFoot(k, z2, 0.7);
  for (const s of SIDES) {
    for (const z of [za, z2]) box(group, F, 0.06, yt, 0.06, s * xp, yt / 2, z);
    box(group, F, 0.06, 0.06, z2 - za, s * xp, yt - 0.03, (z2 + za) / 2);
    for (const z of [za - 0.034, z2 + 0.034]) box(group, R, 0.066, 0.066, 0.01, s * xp, yt - 0.03, z, 0.004);
    box(group, F, 0.09, 0.1, 0.075, s * xp, ya, za, 0.01); // подшипник
  }
  for (const z of [zs, z2]) box(group, F, xp * 2, 0.05, 0.05, 0, yt - 0.03, z);
  bar(group, S, [-xl - 0.036, ya, za], [xl + 0.036, ya, za], 0.018, 28);
  // среднее плечо: от оси к месту над стопкой
  bar(o, F, [-0.04, 0, 0], [0.04, 0, 0], 0.038, 32);
  beam(o, F, [0, 0, 0], [0, 0, L2], 0.045, 0.055);
  bar(o, S, [-0.03, 0, L2 - 0.005], [0.03, 0, L2 - 0.005], 0.011, 16);
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: 0.32, depth: 0.12, count: 15, picked: 7, height: yt - 0.05 }), drop = k.cable(group), end = (a: number) => ya - L2 * Math.sin(a);
  k.poses.push(({ lever: a = g.from }) => { const h = 0.01 + Math.max(0, end(a) - end(g.from)); pack.lift(h); drop.set(V(0, pack.top.y + h, zs), V(0, end(a), za + L2 * Math.cos(a))); });
}

/**
 * Пуловер: axle — ось рычагов у плечевых суставов [высота, z]; elbow — локоть [от середины, от оси], hand — перекладина под кистями [вверх, вперёд от оси], когда плечо смотрит вперёд (lever = 0), half — кисть от середины, from — угол в начале.
 * Угол — lever, радианы: плюс — локти выше плеч.
 */
interface Pull { kind: 'brpull'; seat: Seat; axle: Set2; elbow: Set2; hand: Set2; half: number; r: number; from: number }
function brpull(k: Kit, g: Pull) {
  const { group, box, bar, beam, tube, feet, mat } = k, F = mat('frame'), [ya, za] = g.axle, base = station(k, g.seat, { beam: ya + 0.42, nose: g.seat.z - 0.24, count: 15, picked: 7 }), xh = 0.37, xp = 0.45, [xe, le] = g.elbow, [yh, zh] = g.hand, cam = 0.075;
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    const Fs = mat('frame', s), Ss = mat('steel', s), Rs = mat('rubber', s);
    // стойка сбоку от сиденья с подшипником
    box(group, Fs, 0.06, ya + 0.05, 0.07, s * xp, (ya + 0.05) / 2, za);
    box(group, Rs, 0.066, 0.014, 0.076, s * xp, ya + 0.056, za, 0.006);
    box(group, Fs, 0.06, 0.055, 0.62, s * xp, 0.034, za);
    feet(group, [[s * xp, 0, za - 0.305], [s * xp, 0, za + 0.305]], 0.072, 0.05, s);
    beam(group, Fs, [s * xp, 0.05, za + 0.25], [s * xp, 0.42, za + 0.02], 0.04, 0.045);
    bar(group, Ss, [s * (xh - 0.03), ya, za], [s * (xp + 0.045), ya, za], 0.017, 26);
    // рычаг идёт вдоль плеча, подушка под локтем стоит на нём
    const at = (x: number, l: number, h = 0): P3 => [s * x, -h, le - 0.035 + l]; // l — вдоль плеча, h — вниз от него
    bar(o, Fs, [s * (xh - 0.026), 0, 0], [s * (xh + 0.026), 0, 0], 0.05, 40);
    beam(o, Fs, [s * xh, 0, 0], at(xh, 0.02, 0.1), 0.04, 0.05);
    beam(o, mat('pad', s), at(xe, -0.075, 0.087), at(xe, 0.075, 0.087), 0.13, 0.055, 0.022);
    beam(o, Fs, at(xe - 0.045, 0, 0.123), at(xh, 0, 0.123), 0.05, 0.014, 0.004);
    // от конца рычага к перекладине
    tube(o, mat('steel'), [at(xh, 0, 0.105), at(xh, 0.09, 0.1), [s * xh, yh - 0.03, zh + 0.045], [s * (xh - 0.03), yh, zh], [s * 0.02, yh, zh]], 0.0145, 0.05, 22);
    bar(o, mat('rubber'), [s * (g.half - 0.065), yh, zh], [s * (g.half + 0.075), yh, zh], g.r + 0.001, 28);
    // кулачок на ступице: трос идёт по его верху назад к ролику у башни
    k.pulley(group, [s * (xh - 0.055), ya, base.zs], 'x', 0.05);
    bar(o, Fs, [s * (xh - 0.09), 0, 0], [s * (xh - 0.07), 0, 0], cam, 40);
    bar(o, Rs, [s * (xh - 0.087), 0, 0], [s * (xh - 0.073), 0, 0], cam + 0.002, 40);
    bar(o, Ss, [s * (xh - 0.09), 0, 0], [s * xh, 0, 0], 0.017, 20);
    k.still(group, [s * (xh - 0.08), ya + cam, za], [s * (xh - 0.055), ya + 0.05, base.zs], s);
    const line = k.cable(group, s);
    k.poses.push(({ lever: a = g.from }) => line.set(V(s * (xh - 0.055), ya, base.zs - 0.05), V(s * 0.05, base.yoke + lift(a), base.zs)));
  }
  const lift = (a: number) => 0.01 + Math.max(0, (g.from - a) * cam);
  box(group, F, xp * 2, 0.05, 0.06, 0, 0.034, za);
  box(group, F, (xh - 0.03) * 2, 0.05, 0.05, 0, ya, base.zs);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; base.pack.lift(lift(a)); });
  k.reach.push(({ lever: a = g.from }) => SIDES.map((s) => V(s * xh, ya + yh * Math.cos(a) + zh * Math.sin(a), za + zh * Math.cos(a) - yh * Math.sin(a))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarrowsGear = TRow | High | Camber | SeatRow | DownPlates | DownPin | Pull;
export const BARROWS = { brtbar, brhigh, brcamber, brseat, brdown, brpin, brpull };
