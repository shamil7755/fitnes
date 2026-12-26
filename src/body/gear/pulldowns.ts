import * as THREE from 'three';
import { clip, column, hands, leave } from './cable';
import { loaded } from './free';
import { SIDES, type Kit, type P3, type Sample } from './kit';
import { latpull, type LatPull } from './pull';

// Снаряды: тяги на блоке.

/** Верхний блок с другой рукоятью: v — две параллельные ручки (half — от середины до каждой), one — одиночная в правой руке. rope — самая короткая длина троса. Рукоять — в grip. */
export interface Pulldown extends Omit<LatPull, 'kind' | 'bend'> { kind: 'pulldown'; hold: 'v' | 'one'; half?: number }
/** Нижний блок с одиночной рукоятью в правой руке: z — передняя труба стойки, pulley — высота ролика, r — радиус рукояти, rope — самая короткая длина троса. */
export interface LowRow { kind: 'lowrow'; z: number; pulley: number; r: number; rope: number }
/**
 * Рычажная тяга с упором в грудь: seat — верх сиденья, axle — оси рычагов [высота, z], arm — от оси до середины рукояти, half — рукоять от середины тела, r — её радиус,
 * tip — на сколько ° рукоять наклонена вперёд от рычага, plates — блины на каждом рычаге, кг; pad — подушка: [середина по высоте, z её лица, высота]. lever — угол рычага: 0 — отвесно, вперёд — плюс; from — угол, при котором рычаг лежит на упоре.
 */
export interface LeverRow { kind: 'leverrow'; seat: number; axle: [number, number]; arm: number; half: number; r: number; tip: number; plates: number[]; pad: [number, number, number]; from: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07, WHEEL = 0.045, LINE = 0.062;

/** Готовый тренажёр без его рукояти и последнего троса: их место занимают свои. Возвращает то, что двигает груз. */
function bare(k: Kit, make: (own: Kit) => void) {
  const root = new THREE.Group(), poses: Kit['poses'] = [];
  k.group.add(root);
  make({ ...k, group: root, poses, reach: [] });
  const line = root.children.filter((c) => c.userData.live).at(-1);
  for (const c of [...root.children]) if (c.userData.moving || c === line) { c.removeFromParent(); c.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); }
  return (s: Sample) => poses.forEach((f) => f(s));
}

/** Рукоять на тросе: ставит её по кадру и возвращает точку карабина. */
type Hold = (s: Sample, wheel: THREE.Vector3) => THREE.Vector3;

/** Две параллельные ручки: щёки сходятся к карабину. */
function pair(k: Kit, r: number, half: number): Hold {
  const { bar, tube, mat } = k, S = mat('steel'), h = new THREE.Group();
  h.userData.moving = true;
  k.group.add(h);
  for (const s of SIDES) {
    bar(h, mat('rubber'), [s * half, 0, -0.058], [s * half, 0, 0.058], r, 28);
    for (const e of SIDES) {
      bar(h, S, [s * half, 0, e * 0.058], [s * half, 0, e * 0.068], r * 1.2, 24);
      tube(h, S, [[s * half, 0, e * 0.063], [s * half, 0.035, e * 0.063], [0, 0.128, e * 0.006]], 0.0058, 0.03, 12);
    }
  }
  bar(h, S, [0, 0.126, -0.016], [0, 0.126, 0.016], 0.013, 24);
  clip(k, h, 0.136);
  const x = V(1, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  k.reach.push((s) => hands(s).map(({ p }) => p.clone()));
  return (s, wheel) => {
    const [a, b] = hands(s);
    h.position.copy(a.p).add(b.p).multiplyScalar(0.5);
    z.copy(a.d).add(b.d).setX(0).normalize();
    y.copy(wheel).sub(h.position).setX(0);
    y.addScaledVector(z, -y.dot(z)).normalize();
    h.quaternion.setFromRotationMatrix(m.makeBasis(x.crossVectors(y, z), y, z));
    return h.position.clone().addScaledVector(y, 0.2);
  };
}

/** Одиночная рукоять в правой руке: накладка в стальной скобе. */
function single(k: Kit, r: number): Hold {
  const { bar, tube, handle, mat } = k, S = mat('steel'), h = new THREE.Group(), OFF = 0.009; // середина накладки ближе к мизинцу: кулак стоит на ней ровно
  h.userData.moving = true;
  k.group.add(h);
  const g = new THREE.Group();
  g.position.x = OFF;
  h.add(g);
  handle(g, [-0.056, 0, 0], [0.056, 0, 0], r);
  tube(g, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [-0.008, 0.195, 0], [0.008, 0.195, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12);
  bar(g, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
  clip(k, g, 0.189);
  const x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  k.reach.push((s) => [hands(s)[0].p.clone()]);
  return (s, wheel) => {
    const [{ p, d }] = hands(s);
    x.copy(d);
    y.copy(wheel).sub(p);
    y.addScaledVector(x, -y.dot(x)).normalize();
    h.position.copy(p);
    h.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y)));
    return p.clone().addScaledVector(x, OFF).addScaledVector(y, 0.253);
  };
}

export function pulldown(k: Kit, g: Pulldown) {
  const [yp, zp] = g.pulley, load = bare(k, (own) => latpull(own, { ...g, kind: 'latpull', bend: [0.35, 16] }));
  const hold = g.hold === 'v' ? pair(k, g.r, g.half ?? 0.062) : single(k, g.r), wheel = V(0, yp, zp + WHEEL), over = V(0, yp, zp), line = k.cable(k.group);
  k.poses.push((s) => {
    if (!s.grip) return;
    const end = hold(s, over), from = leave(wheel, end, WHEEL, -1);
    line.set(from, end);
    load({ ...s, bar: [yp - from.distanceTo(end), zp] });
  });
}

export function lowrow(k: Kit, g: LowRow) {
  const load = bare(k, (own) => column(own, { ...g, kind: 'column', hold: 'bar' })), hold = single(k, g.r), wheel = V(0, g.pulley, g.z - LINE - WHEEL), line = k.cable(k.group), q = new THREE.Quaternion();
  k.poses.push((s) => {
    if (!s.grip) return;
    const end = hold(s, wheel), from = leave(wheel, end, WHEEL, -1);
    line.set(from, end);
    load({ ...s, gripL: undefined, grip: { p: V(0, g.pulley, wheel.z - Math.hypot(from.distanceTo(end), WHEEL) - 0.115), q } });
  });
}

/** Рычажная тяга: сидят лицом к подушке, рычаги идут по бокам от ног снизу вверх, блины — на плечах рычагов впереди. */
export function leverrow(k: Kit, g: LeverRow) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const [ya, za] = g.axle, [yp, zp, high] = g.pad, xl = g.half + 0.15, xs = xl + 0.075, reach = 0.4, th = 0.075, zf = za + 0.24, end = za + 0.62, rear = -0.24;
  // сиденье: труба в трубе
  box(group, mat('pad'), 0.36, th, 0.36, 0, g.seat - th / 2, -0.04, 0.028);
  box(group, F, 0.27, 0.012, 0.27, 0, g.seat - th - 0.006, -0.04, 0.004);
  box(group, S, 0.055, g.seat - th - 0.06, 0.055, 0, (g.seat - th) / 2 + 0.02, -0.04, 0.006);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, -0.04);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.246, -0.04, 0.006);
  knob(group, [-0.036, 0.2, -0.04], [-0.075, 0.2, -0.04], 0.024);
  // стойка подушки: между ног, подушку можно придвинуть
  const zc = zp + 0.065 + 0.13;
  beam(group, mat('pad'), [0, yp - high / 2, zp + 0.0325], [0, yp + high / 2, zp + 0.0325], 0.24, 0.065, 0.026);
  box(group, F, 0.17, high - 0.06, 0.012, 0, yp, zp + 0.071, 0.004);
  box(group, F, POST, yp + 0.05, POST, 0, (yp + 0.05) / 2, zc);
  box(group, R, POST + 0.006, 0.014, POST + 0.006, 0, yp + 0.056, zc, 0.006);
  box(group, F, 0.09, 0.09, 0.1, 0, yp, zc, 0.01);
  box(group, S, 0.05, 0.05, zc - zp - 0.07, 0, yp, (zp + 0.07 + zc) / 2, 0.006);
  knob(group, [0.045, yp, zc], [0.085, yp, zc], 0.022);
  beam(group, F, [0, 0.05, zf - 0.02], [0, 0.34, zc + 0.02], 0.045, 0.045);
  // рама на полу
  box(group, F, POST, 0.05, zf - rear, 0, 0.034, (zf + rear) / 2);
  box(group, F, 0.62, 0.055, POST, 0, 0.034, rear);
  feet(group, [[-0.305, 0, rear], [0.305, 0, rear]], 0.05, 0.082);
  box(group, F, xs * 2, 0.055, POST, 0, 0.034, zf);
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  // плечо с блинами: при угле from оно почти лежит на упоре
  const low = -4 * DEG, on = (l: number, x: number, d = 0): P3 => { const a = low + g.from; return [x, l * Math.sin(a) + d * Math.cos(a), l * Math.cos(a) - d * Math.sin(a)]; };
  for (const s of SIDES) {
    const Fs = mat('frame', s), Ss = mat('steel', s), Rs = mat('rubber', s);
    // боковая балка и стойка с подшипником
    box(group, Fs, 0.06, 0.055, end - za + 0.13, s * xs, 0.034, (end + za - 0.1) / 2 + 0.015);
    feet(group, [[s * xs, 0, end], [s * xs, 0, za - 0.09]], 0.072, 0.05, s);
    box(group, Fs, 0.05, ya + 0.02, 0.08, s * xs, (ya + 0.02) / 2, za);
    beam(group, Fs, [s * xs, 0.05, za + 0.2], [s * xs, ya - 0.05, za + 0.02], 0.035, 0.04);
    bar(group, Fs, [s * (xs - 0.027), ya, za], [s * (xs + 0.03), ya, za], 0.046, 32);
    bar(group, Ss, [s * (xl - 0.04), ya, za], [s * (xs + 0.036), ya, za], 0.0165);
    // упор под плечом рычага: на нём оно лежит между подходами
    const rest = ya + (zf - za) * Math.tan(low) - 0.026;
    bar(group, Fs, [s * xl, 0.05, zf], [s * xl, rest - 0.028, zf], 0.018, 24);
    bar(group, Rs, [s * xl, rest - 0.028, zf], [s * xl, rest, zf], 0.024, 24);
    // рычаг: от ступицы вверх, наверху загнут внутрь и вниз — это рукоять
    bar(o, Fs, [s * (xl - 0.034), 0, 0], [s * (xl + 0.034), 0, 0], 0.036, 32);
    const t = g.tip * DEG, grip = (d: number): P3 => [s * g.half, g.arm + d * Math.cos(t), d * Math.sin(t)], top = grip(0.125);
    tube(o, Fs, [[s * xl, 0.02, 0], [s * xl, g.arm - 0.12, 0], [s * xl, top[1], top[2]], top, grip(0.09)], 0.0185, 0.05, 22);
    bar(o, Ss, grip(-0.078), grip(0.1), g.r * 0.8, 20);
    handle(o, grip(-0.068), grip(0.068), g.r, s);
    beam(o, Fs, on(0.02, s * xl), on(reach + 0.03, s * xl), 0.05, 0.05);
    beam(o, Fs, on(0.17, s * xl, 0.01), [s * xl, 0.17, 0], 0.03, 0.03);
  }
  const pegs = new THREE.Group(), [, py, pz] = on(reach, 0);
  pegs.position.set(0, py, pz);
  o.add(pegs);
  loaded({ ...k, poses: [], reach: [] }, pegs, g.plates, xl + 0.018, 0.17);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = a; });
  const rp = 0.2;
  k.reach.push(({ lever: a = g.from }) => { const c = V(0, py, pz).applyAxisAngle(V(1, 0, 0), a); return SIDES.flatMap((s) => [[0, rp], [0, -rp], [rp, 0], [-rp, 0]].map(([y, z]) => V(s * (xl + 0.2), ya + c.y + y, za + c.z + z)).concat(V(s * xl, ya + Math.cos(a) * (g.arm + 0.12), za + Math.sin(a) * (g.arm + 0.12)))); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PulldownsGear = Pulldown | LowRow | LeverRow;
export const PULLDOWNS = { pulldown, lowrow, leverrow };
