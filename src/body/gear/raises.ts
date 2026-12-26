import * as THREE from 'three';
import { clip, column, hands, leave } from './cable';
import { grabbar } from './kick';
import { SIDES, type Kit } from './kit';
import { station, type Seat } from './machines';

// Снаряды: махи и разведения.

/**
 * Блочная стойка для одной руки, которую можно поставить с любой стороны от человека: at — место передней трубы [x, z], turn — куда смотрит ролик:
 * 0 — вперёд (стойка за спиной), −90 — вправо от человека (стойка слева), °. pulley — высота ролика, r — радиус одиночной рукояти, side — какая рука работает,
 * rope — самая короткая длина троса, picked — сколько плиток на штыре. rail — поручень для свободной руки: высота, вылет от трубы, половина длины и радиус.
 */
export interface OneCable { kind: 'onecable'; at: [number, number]; turn: number; pulley: number; r: number; side: 'r' | 'l'; rope: number; picked: number; rail?: { y: number; out: number; half: number; r: number } }

/**
 * Разведения сидя: два рычага качаются вокруг осей у плеч. pivot — ось [от середины, высота]; места в осях рычага — [от оси вдоль руки, наружу от неё, z]:
 * hand — середина рукояти, pad — поверхность валика, которая лежит на предплечье. r — радиус рукояти. Угол рычагов — lever, радианы: 0 — отвесно вниз, π/2 — в стороны; from — угол, при котором груз стоит на упоре.
 */
export interface LateralRaise { kind: 'lateralraise'; seat: Seat; pivot: [number, number]; hand: [number, number, number]; pad: [number, number, number]; r: number; from: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const LINE = 0.062, WHEEL = 0.045; // те же размеры, что в cable.ts
/** Середина рукояти на столько ближе к мизинцу, чем точка хвата; от точки хвата до конца троса — как у рукояти кроссовера. */
const OFF = 0.009, END = 0.262;

export function onecable(k: Kit, g: OneCable) {
  const place = (turn: number) => { const o = new THREE.Group(); o.position.set(g.at[0], 0, g.at[1]); o.rotation.y = turn * DEG; k.group.add(o); return o; };
  const home = place(g.turn);
  // сама стойка — обычная, но без прямой рукояти: вместо неё одиночная
  const lines: ReturnType<Kit['cable']>[] = [];
  let pack!: ReturnType<Kit['stack']>;
  column({
    ...k, group: home, poses: [], reach: [],
    cable: (...a: Parameters<Kit['cable']>) => { const c = k.cable(...a); lines.push(c); return c; },
    stack: (to: THREE.Object3D, o: Parameters<Kit['stack']>[1]) => (pack = k.stack(to, { ...o, picked: g.picked })),
  }, { kind: 'column', z: 0, pulley: g.pulley, face: 1, hold: 'bar', r: g.r, rope: g.rope });
  const bar = home.children[home.children.length - 1];
  bar.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  bar.removeFromParent();
  if (g.rail) grabbar({ ...k, group: place(g.turn + 180) }, { kind: 'grabbar', z: 0, ...g.rail });

  // рукоять: резиновая накладка, стальная скоба, карабин и шарик-упор
  const S = k.mat('steel'), hand = new THREE.Group(), grip = new THREE.Group();
  hand.userData.moving = true;
  k.group.add(hand);
  hand.add(grip);
  grip.position.x = OFF;
  k.handle(grip, [-0.056, 0, 0], [0.056, 0, 0], g.r);
  k.tube(grip, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12);
  k.bar(grip, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
  clip(k, grip, 0.189);

  const [drop, line] = lines, yw = 2.12 + 0.04 + WHEEL + 0.012, zs = -0.235; // ролик над грузом — как в column
  const wheel = V(0, g.pulley, LINE + WHEEL), from = home.localToWorld(wheel.clone()), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), end = V(0, 0, 0), m = new THREE.Matrix4();
  home.updateMatrixWorld(true);
  from.copy(wheel).applyMatrix4(home.matrixWorld);
  k.poses.push((s) => {
    const { p, d } = hands(s)[g.side === 'r' ? 0 : 1];
    x.copy(d).normalize();
    y.copy(from).sub(p);
    y.addScaledVector(x, -y.dot(x)).normalize();
    z.crossVectors(x, y);
    hand.position.copy(p);
    hand.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    end.copy(p).addScaledVector(x, OFF).addScaledVector(y, END);
    home.worldToLocal(end);
    const out = leave(wheel, end, WHEEL, 1), h = 0.014 + Math.max(0, out.distanceTo(end) - g.rope);
    line.set(out, end);
    pack.lift(h);
    drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs));
  });
  k.reach.push((s) => { const { p, d } = hands(s)[g.side === 'r' ? 0 : 1]; return SIDES.map((e) => p.clone().addScaledVector(d, e * 0.08)); });
}

export function lateralraise(k: Kit, g: LateralRaise) {
  const { group, box, beam, bar, tube, handle, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [px, py] = g.pivot, t = g.seat.tilt * DEG;
  // место на спинке у оси рычагов и передняя стойка башни (размеры — в station)
  const rest = g.seat.z - (py - g.seat.top) / Math.tan(t), post = g.seat.z - g.seat.back * Math.cos(t) - g.seat.thick * Math.sin(t) - 0.085, yb = py + 0.52;
  const base = station(k, g.seat, { beam: yb, nose: post + 0.04, count: 14, picked: 4 });
  const zl = rest - 0.04, zc = post - 0.062, rc = 0.075, rw = 0.04, yp = yb + 0.04 + rw + 0.016;
  box(group, R, 0.076, 0.086, 0.014, 0, yb, post + 0.043, 0.006);
  // поперечина держит обе оси, косынки — саму поперечину
  box(group, F, px * 2 + 0.09, 0.08, 0.07, 0, py, post);
  for (const s of SIDES) beam(group, F, [s * 0.03, py - 0.17, post], [s * (px - 0.02), py - 0.03, post], 0.05, 0.03, 0.004);
  // площадка с роликами на верхней балке
  box(group, F, 0.28, 0.012, 0.07, 0, yb + 0.046, zc + 0.01, 0.004);
  const arms = SIDES.map((s) => {
    bar(group, F, [s * px, py, post - 0.045], [s * px, py, post + 0.055], 0.036, 32);
    bar(group, S, [s * px, py, zc - 0.02], [s * px, py, zl + 0.03], 0.0135, 20);
    // трос: с внутреннего края кулачка вверх, через два ролика и вниз к грузу
    const a = V(s * (px - rc), yp, zc), e = V(s * 0.052, yp, base.zs), d = e.clone().sub(a).setY(0).normalize();
    for (const c of [a.clone().addScaledVector(d, rw), e.clone().addScaledVector(d, -rw)]) {
      const o = new THREE.Group();
      o.position.copy(c);
      o.rotation.y = Math.atan2(d.x, d.z);
      group.add(o);
      k.pulley(o, [0, 0, 0], 'x', rw);
      for (const e2 of SIDES) box(o, F, 0.005, rw + 0.026, 0.034, e2 * 0.0165, -rw / 2 - 0.008, 0, 0.002);
    }
    k.still(group, [a.x, py, zc], [a.x, yp, zc]);
    k.still(group, [a.x + d.x * rw, yp + rw, a.z + d.z * rw], [e.x - d.x * rw, yp + rw, e.z - d.z * rw]);
    const drop = k.cable(group);

    const o = new THREE.Group(), [hr, ho, hz] = g.hand, [pr, po, pz] = g.pad, low = pr + 0.105; // low — труба идёт под локтем и кулаком
    o.position.set(s * px, py, 0);
    o.userData.moving = true;
    group.add(o);
    const cam = new THREE.Group();
    cam.position.z = zc;
    o.add(cam);
    k.pulley(cam, [0, 0, 0], 'z', rc, undefined, false);
    for (const f of SIDES) bar(cam, F, [0, 0, f * 0.006], [0, 0, f * 0.0105], rc * 0.74, 36);
    bar(cam, S, [0, 0, -0.02], [0, 0, 0.02], 0.022, 24);
    // рычаг: от оси вдоль руки, под локтем вперёд и вверх к рукояти
    bar(o, F, [0, 0, zl - 0.024], [0, 0, zl + 0.024], 0.03, 32);
    bar(o, R, [0, 0, zl + 0.024], [0, 0, zl + 0.03], 0.024, 28);
    tube(o, F, [[0, 0, zl], [0, -low, zl], [s * ho, -low, hz], [s * ho, -hr - 0.066, hz]], 0.0165, 0.06, 20);
    bar(o, S, [s * ho, -hr - 0.07, hz], [s * ho, -hr + 0.062, hz], g.r * 0.8, 20);
    handle(o, [s * ho, -hr - 0.062, hz], [s * ho, -hr + 0.062, hz], g.r);
    // мягкий валик снаружи предплечья на скобе от той же трубы
    box(o, mat('pad'), 0.05, 0.12, 0.16, s * (po + 0.025), -pr, pz, 0.02);
    box(o, F, 0.01, 0.08, 0.11, s * (po + 0.054), -pr, pz, 0.004);
    const zt = pz, xt = ho * (zt - zl) / (hz - zl);
    tube(o, F, [[s * xt, -low, zt], [s * (po + 0.072), -low, zt], [s * (po + 0.072), -pr + 0.03, zt]], 0.0125, 0.04, 18);
    return { o, s, drop, x: e.x };
  });
  k.poses.push(({ lever: a = g.from }) => {
    const h = 0.012 + rc * (a - g.from);
    base.pack.lift(h);
    for (const m of arms) { m.o.rotation.z = m.s * a; m.drop.set(V(m.x, yp, base.zs), V(m.x, base.yoke + h, base.zs)); }
  });
  k.reach.push(({ lever: a = g.from }) => SIDES.flatMap((s) => [zl, g.hand[2]].map((z) => { const l = g.pad[0] + 0.125; return V(s * (px + Math.sin(a) * l), py - Math.cos(a) * l, z); })));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type RaisesGear = OneCable | LateralRaise;
export const RAISES = { onecable, lateralraise };
