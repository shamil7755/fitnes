import * as THREE from 'three';
import { column, type Column } from './cable';
import { SIDES, type Kit, type P3, type Pose, type Sample } from './kit';

// Снаряды: бицепс на блоке и в тренажёре.

/**
 * Та же блочная стойка (cable.ts), но её можно сдвинуть вбок, чтобы ролик стоял напротив работающей руки: x — её середина.
 * hold: handle — одиночная рукоять со скобой в правой руке; rope — канат, который выходит из кулаков со стороны мизинцев (резиновые упоры — у больших пальцев).
 */
export interface LowCable { kind: 'lowcable'; x: number; z: number; pulley: number; face?: 1 | -1; hold: 'handle' | 'rope'; r: number; rope: number }
/**
 * Тренажёр Скотта: seat — [верх сиденья, z его середины], pad — верхний край подушки под руки [высота, z], slope — её наклон, °; axle — ось рычага [высота, z] на линии локтей,
 * arm — от оси до рукоятей, half — середина рукояти от середины тела, r — её радиус, from — угол рычага (0 — ровно вперёд, вверх — плюс), при котором груз стоит на упоре.
 */
export interface CurlMachine { kind: 'curlmachine'; seat: [number, number]; pad: [number, number]; slope: number; axle: [number, number]; arm: number; half: number; r: number; from: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const POST = 0.07, WHEEL = 0.045, LINE = 0.062;
/** Середина рукояти чуть ближе к мизинцу, чем точка хвата, — как у кроссовера, м. */
const OFF = 0.009, HOOK = 0.262;

export function lowcable(k: Kit, g: LowCable) {
  const { x, ...rest } = g, inner = new THREE.Group(), poses: Kit['poses'] = [], reach: Kit['reach'] = [];
  inner.position.x = x;
  k.group.add(inner);
  const own = { ...k, group: inner, poses, reach }, give = (s: Sample) => poses.forEach((f) => f(s));
  if (g.hold === 'rope') {
    column(own, { ...rest, kind: 'column', hold: 'rope' } as Column);
    const back = new THREE.Quaternion(0, 1, 0, 0), turned = (p?: Pose) => p && { p: p.p, q: p.q.clone().multiply(back) };
    k.poses.push((s) => give({ ...s, grip: turned(s.grip), gripL: turned(s.gripL) }));
    k.reach.push((s) => reach.flatMap((f) => f(s)));
    return;
  }
  column(own, { ...rest, kind: 'column', hold: 'bar', width: 0.4 } as Column);
  // от стойки с прямой рукоятью остаются трос и груз, сама рукоять здесь другая
  const bar = inner.children.find((c) => c.userData.moving)!;
  bar.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  bar.removeFromParent();
  const { handle, tube, mat } = k, S = mat('steel'), hand = new THREE.Group(), wheel = V(x, g.pulley, g.z + (g.face ?? -1) * (LINE + WHEEL));
  hand.userData.moving = true;
  k.group.add(hand);
  handle(hand, [OFF - 0.056, 0, 0], [OFF + 0.056, 0, 0], g.r);
  tube(hand, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]].map(([a, b, c]) => [a + OFF, b, c] as P3), 0.0052, 0.03, 12);
  k.bar(hand, S, [OFF - 0.074, 0, 0], [OFF + 0.074, 0, 0], 0.0062, 14);
  tube(hand, S, [[OFF, 0.189, 0.012], [OFF, 0.189, -0.012], [OFF, 0.237, -0.012], [OFF, 0.237, 0.012], [OFF, 0.189, 0.012]], 0.0036, 0.011, 10);
  k.add(hand, new THREE.SphereGeometry(0.0155, 20, 14), mat('rubber'), OFF, 0.255, 0);
  const ax = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), end = V(0, 0, 0), up = V(0, 0, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  // подвести трос стойки к точке: она ждёт середину прямой рукояти, а карабин той — на 11,5 см ближе к ролику
  const lead = () => {
    up.copy(wheel).sub(end).setX(0).normalize();
    const p = end.clone().addScaledVector(up, -0.115);
    p.x -= x;
    give({ at: {}, grip: { p, q }, gripL: { p: V(-p.x, p.y, p.z), q } });
  };
  end.copy(wheel).add(V(0, 0.5, (g.face ?? -1) * 0.3));
  lead(); // трос сразу на месте: по нему считается кадр
  k.poses.push(({ grip }) => {
    if (!grip) return;
    ax.set(1, 0, 0).applyQuaternion(grip.q);
    y.copy(wheel).sub(grip.p);
    y.addScaledVector(ax, -y.dot(ax)).normalize();
    hand.position.copy(grip.p);
    hand.quaternion.setFromRotationMatrix(m.makeBasis(ax, y, z.crossVectors(ax, y)));
    end.copy(grip.p).addScaledVector(ax, OFF).addScaledVector(y, HOOK);
    lead();
  });
  k.reach.push(({ grip }) => (grip ? [grip.p.clone()] : []));
}

export function curlmachine(k: Kit, g: CurlMachine) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = g.slope * Math.PI / 180, [ys, zs] = g.seat, [yp, zp] = g.pad, [ya, za] = g.axle, width = 0.56, long = 0.36, thick = 0.07;
  // точка подушки: along — вниз по скату от верхнего края, deep — вглубь
  const on = (along: number, deep: number, x = 0): P3 => [x, yp - along * Math.sin(a) - deep * Math.cos(a), zp + along * Math.cos(a) - deep * Math.sin(a)];
  beam(group, mat('pad'), on(0, thick / 2), on(long, thick / 2), width, thick, 0.028);
  beam(group, F, on(0.03, thick + 0.006), on(long - 0.03, thick + 0.006), width * 0.8, 0.012, 0.004);
  // стойка подушки и сиденье: труба в трубе, высоту держит фиксатор
  const mid = on(long * 0.5, thick + 0.012), zc = mid[2];
  beam(group, F, on(0.05, thick + 0.04), on(long - 0.04, thick + 0.04), 0.07, 0.056);
  box(group, F, POST, mid[1] - 0.05, POST, 0, (mid[1] + 0.01) / 2, zc);
  box(group, mat('pad'), 0.36, 0.075, 0.33, 0, ys - 0.0375, zs, 0.028);
  box(group, F, 0.27, 0.012, 0.25, 0, ys - 0.081, zs, 0.004);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, zs);
  box(group, S, 0.055, ys - 0.3, 0.055, 0, (ys + 0.14) / 2, zs, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.252, zs, 0.006);
  knob(group, [-0.036, 0.21, zs], [-0.075, 0.21, zs], 0.024);
  for (let i = 0; i < 3; i++) bar(group, R, [-0.0282, 0.28 + i * 0.022, zs], [-0.0274, 0.28 + i * 0.022, zs], 0.0055, 14);

  // башня с грузом: впереди слева, в одной плоскости с кулачком, поэтому трос идёт к ней прямо
  const out = width / 2 + 0.05, xc = out + 0.062, rc = 0.085, zt = za + 0.62, yt = 1.5, half = 0.205;
  for (const s of SIDES) box(group, F, POST, yt, POST, xc + s * half, yt / 2, zt);
  box(group, F, half * 2 + POST + 0.03, 0.08, POST, xc, yt, zt);
  for (const s of SIDES) box(group, R, 0.014, 0.086, POST + 0.006, xc + s * (half + POST / 2 + 0.018), yt, zt, 0.006);
  const pack = k.stack(group, { x: xc, z: zt, base: 0.13, width: 0.3, depth: 0.12, count: 14, picked: 5, height: yt - 0.04 });
  // ролик под балкой: трос от кулачка перегибается через него и спускается к грузу
  const yw = yt - 0.04 - 0.02 - WHEEL, zw = zt - WHEEL;
  k.pulley(group, [xc, yw, zw], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.09, 0.036, xc + s * 0.0165, yw + 0.032, zw, 0.002);
  box(group, F, 0.05, 0.03, 0.1, xc, yt - 0.03, zw + 0.01, 0.005);
  // касательная от верха кулачка к верху ролика (их радиусы разные)
  const dz = zw - za, dy = yw - ya, d = Math.hypot(dz, dy), tilt = Math.atan2(dy, dz) + Math.asin((WHEEL - rc) / d), n = V(0, Math.cos(tilt), -Math.sin(tilt));
  k.still(group, [xc, ya + n.y * rc, za + n.z * rc], [xc, yw + n.y * WHEEL, zw + n.z * WHEEL]);
  const drop = k.cable(group), lift = (h: number) => { pack.lift(h); drop.set(V(xc, pack.top.y + h, zt), V(xc, yw, zt)); };

  // рама на полу: продольная балка, опоры под сиденьем и подушкой, поперечина под башней
  const rear = zs - 0.15;
  box(group, F, POST, 0.05, zt - rear, 0, 0.034, (zt + rear) / 2);
  box(group, F, 0.52, 0.055, 0.07, 0, 0.034, rear);
  feet(group, [[-0.255, 0, rear], [0.255, 0, rear]], 0.05, 0.082);
  const l = -0.27, e = xc + half + 0.06;
  box(group, F, e - l, 0.055, 0.07, (e + l) / 2, 0.034, zt);
  feet(group, [[l + 0.005, 0, zt], [e - 0.005, 0, zt]], 0.05, 0.082);
  beam(group, F, [0, 0.06, zc + 0.22], [0, 0.3, zc + 0.03], 0.045, 0.045);

  // ось рычага: два подшипника по бокам подушки на трубе, которая проходит под ней
  const under = on(0.12, thick + 0.075);
  for (const s of SIDES) {
    tube(group, F, [[s * 0.02, under[1], under[2]], [s * out, under[1], under[2]], [s * out, ya - 0.02, za]], 0.021, 0.07, 20);
    bar(group, F, [s * (out - 0.026), ya, za], [s * (out + 0.026), ya, za], 0.036, 32);
  }
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  const arm = out + 0.034;
  for (const s of SIDES) {
    bar(o, S, [s * (out - 0.03), 0, 0], [s * (arm + (s > 0 ? 0.05 : 0.012)), 0, 0], 0.013, 20);
    box(o, F, 0.016, 0.075, 0.075, s * arm, 0, 0, 0.007);
    tube(o, F, [[s * arm, 0, 0.012], [s * arm, 0, g.arm], [s * (g.half + 0.074), 0, g.arm]], 0.0155, 0.06, 20);
    bar(o, S, [s * (g.half - 0.078), 0, g.arm], [s * (g.half + 0.078), 0, g.arm], g.r * 0.8, 20);
    handle(o, [s * (g.half - 0.066), 0, g.arm], [s * (g.half + 0.066), 0, g.arm], g.r);
  }
  // кулачок с накладками на болтах
  const cam = k.pulley(o, [xc, 0, 0], 'x', rc, undefined, false);
  for (const s of SIDES) k.add(cam, new THREE.CylinderGeometry(rc * 0.74, rc * 0.74, 0.004, 36), F, 0, s * 0.008, 0);
  k.add(cam, new THREE.CylinderGeometry(rc * 0.24, rc * 0.24, 0.036, 24), S);
  for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3; k.add(cam, new THREE.CylinderGeometry(0.006, 0.006, 0.026, 12), S, Math.cos(t) * rc * 0.52, 0, Math.sin(t) * rc * 0.52); }
  k.poses.push(({ lever: t = g.from }) => { o.rotation.x = -t; lift(0.012 + rc * (t - g.from)); });
  k.reach.push(({ lever: t = g.from }) => SIDES.map((s) => V(s * (arm + 0.02), ya + Math.sin(t) * (g.arm + 0.02), za + Math.cos(t) * (g.arm + 0.02))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CablecurlsGear = LowCable | CurlMachine;
export const CABLECURLS = { lowcable, curlmachine };
