import * as THREE from 'three';
import { drive, POST, SIDE, type Drive } from './curls-drive';
import { creased, place, SIDES, type Kit, type P3 } from './kit';

// Снаряды: поясница без штанги.

/** Полотенце под пяткой: сложено, лежит на полу и едет вместе со стопой (track towel — [x, z]). size — [ширина, длина, толщина]. */
export interface Towel { kind: 'towel'; size: [number, number, number] }
/** Ремень вокруг ног и скамьи: line — обвод [x, y] по порядку, z — место, width — ширина ленты. */
export interface LegStrap { kind: 'legstrap'; line: [number, number][]; z: number; width: number }
/** Пара лёгких блинов с прорезью у края: кисть держит обод как ручку (tracks grip/gripL). r — радиус блина, thick — толщина, rim — толщина обода-ручки. */
export interface GripPlates { kind: 'gripplates'; r: number; thick: number; rim: number }
/**
 * Обратная гиперэкстензия: человек лежит животом на высокой подушке, головой к +z, ноги свисают за её задний край.
 * pad — [верх, задний край, передний край], width и thick — её ширина и толщина; axle — ось рычага на линии тазобедренных суставов [высота, z], arm и roller — до валика за голенями и его радиус,
 * front — валик перед голенями в осях рычага [вдоль, вперёд]; from — угол рычага на упоре; hand и grip — рукояти, как у legbench; head — докуда достаёт макушка.
 */
export interface ReverseHyper { kind: 'reversehyper'; pad: [number, number, number]; width: number; thick: number; axle: [number, number]; arm: number; roller: number; front: [number, number]; from: number; hand: [number, number, number, number]; grip: number; head: number }
/**
 * Разгибание спины сидя: seat — [верх, задний край, передний край] сиденья, axle — ось рычага на линии тазобедренных суставов, arm и roller — до валика за спиной и его радиус,
 * low — низкий упор за крестцом [высота, поверхность по z], plate — площадка для стоп [высота, z, наклон °], from — угол рычага на упоре. Башня с грузом — перед человеком: спина открыта.
 */
export interface BackMachine { kind: 'backmachine'; seat: [number, number, number]; width: number; thick: number; axle: [number, number]; arm: number; roller: number; low: [number, number]; plate: [number, number, number]; from: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;

export function towel(k: Kit, g: Towel) {
  const o = new THREE.Group(), [w, l, t] = g.size, m = k.mat('frame');
  o.userData.moving = true;
  k.group.add(o);
  // три слоя: верхний чуть короче, видно, что полотенце сложено
  for (let i = 0; i < 3; i++) k.box(o, m, w - i * 0.006, t / 3, l - i * 0.012, 0, (i + 0.5) * t / 3, -i * 0.003, 0.0034);
  k.poses.push(({ at }) => { if (at.towel) o.position.set(at.towel[0], 0, at.towel[1]); });
  k.reach.push(({ at }) => (at.towel ? [V(at.towel[0], 0, at.towel[1] + l / 2)] : []));
}

export function legstrap(k: Kit, g: LegStrap) {
  const pts = g.line.map(([x, y]) => new THREE.Vector2(x, y)), n = pts.length, thick = 0.0035;
  const area = pts.reduce((s, p, i) => s + p.cross(pts[(i + 1) % n]), 0), way = area > 0 ? 1 : -1;
  const outer = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], d = b.clone().sub(a).normalize(); return new THREE.Vector2(p.x + d.y * thick * way, p.y - d.x * thick * way); });
  const shape = new THREE.Shape(outer);
  shape.holes.push(new THREE.Path(pts));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: g.width, bevelEnabled: false, curveSegments: 1 });
  k.add(k.group, creased(geo), k.mat('rubber'), 0, 0, g.z - g.width / 2);
  // пряжка сбоку, на отвесном участке справа
  const x = Math.min(...pts.map((p) => p.x)), at = pts.filter((p) => p.x < x + 0.004), y = at.reduce((s, p) => s + p.y, 0) / at.length;
  k.box(k.group, k.mat('steel'), 0.008, 0.046, g.width + 0.014, x - thick - 0.003, y, g.z, 0.003);
  k.box(k.group, k.mat('rubber'), 0.004, 0.02, g.width + 0.002, x - thick - 0.0075, y, g.z, 0.001);
}

export function gripplates(k: Kit, g: GripPlates) {
  // ось обода — x, середина блина — дальше от запястья (+z), толщина — вдоль y
  const c = g.r - g.rim / 2, slot = 0.036, near = c - g.rim / 2 - 0.001, half = 0.05;
  const shape = new THREE.Shape().absarc(0, 0, g.r, 0, Math.PI * 2, false), hole = new THREE.Path(), y0 = near - slot, r = slot / 2;
  hole.moveTo(-half + r, y0).lineTo(half - r, y0).absarc(half - r, y0 + r, r, -Math.PI / 2, Math.PI / 2, false).lineTo(-half + r, near).absarc(-half + r, y0 + r, r, Math.PI / 2, Math.PI * 1.5, false);
  const eye = new THREE.Path().absarc(0, 0, 0.0145, 0, Math.PI * 2, true);
  shape.holes.push(hole, eye);
  const b = 0.0045;
  for (const s of SIDES) {
    const o = new THREE.Group();
    o.userData.moving = true;
    k.group.add(o);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: g.thick - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 3, curveSegments: 40 });
    geo.translate(0, 0, -g.thick / 2 + b);
    geo.rotateX(-Math.PI / 2); // y фигуры → −z: обод у ладони
    geo.translate(0, 0, c);
    k.add(o, creased(geo), k.mat('plate'));
    // стальная втулка и светлый кант: блин виден на любом фоне
    k.add(o, new THREE.TorusGeometry(0.0145, 0.0022, 10, 36).rotateX(Math.PI / 2), k.mat('steel'), 0, g.thick / 2 - 0.0015, c);
    k.add(o, new THREE.TorusGeometry(0.0145, 0.0022, 10, 36).rotateX(Math.PI / 2), k.mat('steel'), 0, -g.thick / 2 + 0.0015, c);
    k.poses.push((t) => place(o, s, t));
    k.reach.push(({ grip, gripL }) => { const p = s < 0 ? grip : gripL ?? grip; if (!p) return []; return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4, v = V(Math.sin(a) * g.r, 0, c + Math.cos(a) * g.r).applyQuaternion(p.q).add(p.p); return s < 0 ? v : v.setX(-v.x); }); });
  }
}

/** На сколько ось рычага вынесена наружу от обычного места: таз шире коленей. */
const OUT = 0.035;
/** Рычаг с осью у таза: тот же узел, что у тренажёров для ног, но дальше от тела; валик — свой, ровно посередине. */
function hipDrive(k: Kit, g: Drive, half: number) {
  const base = new THREE.Group(), o = new THREE.Group();
  base.position.x = OUT;
  k.group.add(base);
  const t = drive({ ...k, group: base }, { ...g, roller: g.roller - 0.007 });
  o.position.set(0, g.axle[0], g.axle[1]);
  o.userData.moving = true;
  k.group.add(o);
  const roll = (y: number, z: number) => {
    k.bar(o, k.mat('pad'), [-half, y, z], [half, y, z], g.roller, 44);
    for (const s of SIDES) k.bar(o, k.mat('rubber'), [s * (half - 0.003), y, z], [s * (half + 0.004), y, z], g.roller * 1.04, 44);
  };
  roll(-g.arm, 0);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; });
  return { base, arm: o, roll, z2: t.z2 };
}
/** Боковая балка: от стойки с осью по полу к башне, с подкосом. */
function sideRail(k: Kit, base: THREE.Group, z0: number, z2: number, foot: number) {
  const F = k.mat('frame', 1);
  k.box(base, F, POST, 0.05, z2 - z0, SIDE, 0.034, (z2 + z0) / 2);
  k.feet(base, [[SIDE, 0, z0]], 0.082, 0.05, 1);
  k.beam(base, F, [SIDE, 0.05, foot + 0.24], [SIDE, 0.32, foot + 0.02], 0.04, 0.045);
}

export function reversehyper(k: Kit, g: ReverseHyper) {
  const { group, box, beam, bar, tube, handle, feet, mat } = k, F = mat('frame'), R = mat('rubber'), S = mat('steel'), [top, z0, z1] = g.pad, mid = (z0 + z1) / 2, under = top - g.thick;
  // подушка на стальной пластине и балке
  box(group, mat('pad'), g.width, g.thick, z1 - z0, 0, top - g.thick / 2, mid, 0.03);
  box(group, F, g.width * 0.76, 0.012, z1 - z0 - 0.05, 0, under - 0.006, mid, 0.004);
  const ys = under - 0.012 - 0.03, a = z0 + 0.2, b = z1 - 0.05; // стойки стоят впереди: сзади место для стоп
  box(group, F, 0.06, 0.06, b - z0 + 0.0, 0, ys, (b + z0 + 0.06) / 2);
  const d = hipDrive(k, { axle: g.axle, arm: g.arm, roller: g.roller, from: g.from, way: -1, to: 1, tower: [g.head + 0.09 + POST / 2, 1.5], picked: 6 }, 0.165);
  // валик перед голенями: кронштейн от рычага, стопы — между валиками
  const [along, ahead] = g.front, x = SIDE - 0.068 + OUT;
  d.roll(-along, ahead);
  beam(d.arm, mat('frame', 1), [x, -g.arm, 0.0], [x, -along, ahead], 0.03, 0.034, 0.005);
  bar(d.arm, S, [-0.16, -along, ahead], [x + 0.016, -along, ahead], 0.0095, 20);
  k.reach.push(({ lever: t = g.from }) => { const c = Math.cos(t), s = Math.sin(t); return [V(-0.17, g.axle[0] - along * c + ahead * s, g.axle[1] + along * s + ahead * c)]; });

  // две стойки под подушкой, балка на полу до башни, поперечины
  for (const z of [a + 0.06, b]) box(group, F, POST, ys, POST, 0, ys / 2 + 0.01, z);
  beam(group, F, [0, ys - 0.22, a + 0.07], [0, ys - 0.02, z0 + 0.08], 0.045, 0.045);
  box(group, F, POST, 0.05, d.z2 - a, 0, 0.034, (d.z2 + a) / 2);
  box(group, F, SIDE + OUT + 0.27, 0.055, 0.07, (SIDE + OUT - 0.27) / 2, 0.034, b);
  feet(group, [[-0.265, 0, b]], 0.05, 0.082);
  sideRail(k, d.base, g.axle[1] - 0.05, d.z2, g.axle[1]);
  // ступенька: с неё ложатся на подушку
  box(group, F, 0.42, 0.03, 0.05, -0.03, 0.3, b + 0.02, 0.006);
  box(group, R, 0.13, 0.012, 0.15, -0.175, 0.32, b + 0.02, 0.004);

  // рукояти под передним краем подушки
  const [xh, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), grip = (s: number, e: number): P3 => [s * xh, yh + e * dy, zh + e * dz], [, yl, zl] = grip(1, -0.1), yc = yl - 0.025, zc = zl - 0.035;
  tube(group, F, [grip(-1, 0.07), grip(-1, -0.1), [-xh, yc, zc], [xh, yc, zc], grip(1, -0.1), grip(1, 0.07)], g.grip * 0.86, 0.04, 20);
  for (const s of SIDES) { handle(group, grip(s, -0.062), grip(s, 0.066), g.grip); bar(group, R, grip(s, 0.066), grip(s, 0.078), g.grip * 1.2, 24); }
  beam(group, F, [0, yc, b], [0, yc, zc + 0.02], 0.046, 0.046);
}

export function backmachine(k: Kit, g: BackMachine) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [top, z0, z1] = g.seat, mid = (z0 + z1) / 2, under = top - g.thick;
  box(group, mat('pad'), g.width, g.thick, z1 - z0, 0, top - g.thick / 2, mid, 0.028);
  box(group, F, g.width * 0.76, 0.012, z1 - z0 - 0.05, 0, under - 0.006, mid, 0.004);
  const [yp, zp, slope] = g.plate, s = Math.sin(slope * DEG), c = Math.cos(slope * DEG), P = (along: number, deep: number): P3 => [0, yp + along * s - deep * c, zp + along * c + deep * s];
  const d = hipDrive(k, { axle: g.axle, arm: g.arm, roller: g.roller, from: g.from, way: 1, to: 1, tower: [P(0.24, 0)[2] + 0.1 + POST / 2, 1.42], picked: 6 }, 0.185);
  k.reach.push(({ lever: t = g.from }) => { const y = g.axle[0] - Math.cos(t) * g.arm, z = g.axle[1] + Math.sin(t) * g.arm; return [V(-0.19, y + g.roller, z), V(-0.19, y, z - g.roller)]; });
  // стойка сиденья: труба в трубе с фиксатором
  box(group, F, 0.075, 0.24, 0.075, 0, 0.17, mid);
  box(group, S, 0.055, under - 0.26, 0.055, 0, (under + 0.24) / 2, mid, 0.006);
  box(group, F, 0.12, 0.02, 0.2, 0, under - 0.02, mid, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.29, mid, 0.006);
  knob(group, [-0.036, 0.24, mid], [-0.075, 0.24, mid], 0.024);
  // низкий упор за крестцом: держится на пластине под сиденьем
  const [yl, zl] = g.low, back = zl - 0.036;
  bar(group, mat('pad'), [-0.12, yl, back], [0.12, yl, back], 0.036, 40);
  for (const e of SIDES) bar(group, R, [e * 0.117, yl, back], [e * 0.123, yl, back], 0.038, 40);
  beam(group, F, [0, under - 0.03, mid - 0.04], [0, under - 0.03, back - 0.042], 0.05, 0.03);
  beam(group, F, [0, under - 0.045, back - 0.042], [0, yl, back - 0.042], 0.05, 0.022);
  // балка на полу до башни, задняя поперечина
  const rear = back - 0.12;
  box(group, F, POST, 0.05, d.z2 - rear, 0, 0.034, (d.z2 + rear) / 2);
  box(group, F, SIDE + OUT + 0.27, 0.055, 0.07, (SIDE + OUT - 0.27) / 2, 0.034, rear);
  feet(group, [[-0.265, 0, rear], [SIDE + OUT, 0, rear]], 0.05, 0.082);
  sideRail(k, d.base, rear, d.z2, g.axle[1]);
  // площадка для стоп: рифлёная, на двух подпорках
  beam(group, F, P(-0.09, 0.011), P(0.23, 0.011), 0.4, 0.018, 0.006);
  for (let i = 0; i < 7; i++) beam(group, R, P(-0.06 + i * 0.042, 0.002), P(-0.04 + i * 0.042, 0.002), 0.36, 0.004, 0.0015);
  for (const e of SIDES) { const p = P(0.17, 0.02); beam(group, F, [e * 0.12, 0.05, p[2] + 0.02], [e * 0.12, p[1], p[2]], 0.035, 0.035); }
  box(group, F, 0.32, 0.04, 0.05, 0, 0.034, P(0.17, 0)[2] + 0.02);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Posterior2Gear = Towel | LegStrap | GripPlates | ReverseHyper | BackMachine;
export const POSTERIOR2 = { towel, legstrap, gripplates, reversehyper, backmachine };
