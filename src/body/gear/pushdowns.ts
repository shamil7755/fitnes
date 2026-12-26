import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { clip, column, hands, leave } from './cable';
import { PLATES, SHAFT, loaded, plateGeometry } from './free';
import { station, type Seat } from './machines';
import { gravitron } from './pull';

// Снаряды: трицепс на блоке и брусьях.

/**
 * Блочная стойка с рукоятью, которой нет у обычной: angle — уголок для двух рук (концы опущены на slope °, half — от середины до ладони), single — скоба для правой руки.
 * x — насколько стойка сдвинута вбок, z — передняя труба, pulley — высота ролика, face — куда он смотрит, r — радиус рукояти, rope — самая короткая длина троса, picked — сколько плиток поднято.
 */
export interface PushCable { kind: 'pushcable'; x: number; z: number; pulley: number; face?: 1 | -1; hold: 'angle' | 'single'; half?: number; slope?: number; r: number; rope: number; picked: number }
/**
 * Разгибание рук сидя: плечи лежат на подушке, рычаг качается вокруг оси на линии локтей. axle — ось [высота, z], arm — от неё до рукоятей, half — рукоять от середины, tilt — на сколько ° её верх отклонён от себя, r — её радиус;
 * pad — середина подушки [высота верха, z, наклон вперёд вниз, °, длина]; from — угол рычага, при котором груз стоит на упоре (0 — вперёд, вверх — плюс), радианы.
 */
export interface TricepsPress { kind: 'tricepspress'; seat: Seat; axle: [number, number]; arm: number; half: number; tilt: number; r: number; pad: [number, number, number, number]; from: number }
/** Блин, который лежит на человеке: где он — в tracks.disc (ось блина — x, нижняя сторона в нуле). */
export interface Disc { kind: 'disc'; kg: number }
/** Гравитрон с брусьями: height — ось поручней, half — от середины до каждого, r — радиус. Подушка под коленями — tracks.pad. */
export interface DipAssist { kind: 'dipassist'; height: number; half: number; r: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const WHEEL = 0.045, LINE = 0.062; // как у стойки в cable.ts
/** Середина рукояти-скобы на столько ближе к мизинцу, чем точка хвата: так кулак стоит на ней ровно, м. */
const OFF = 0.009;

export function pushcable(k: Kit, g: PushCable) {
  const { box, bar, tube, handle, mat } = k, S = mat('steel'), R = mat('rubber'), face = g.face ?? -1;
  // сама стойка — та же, что у прямой рукояти: ей показывают равноценную рукоять прямо под роликом, лишние детали не берутся
  const spare = new THREE.Group(), own: Kit['poses'] = [], place = new THREE.Group();
  place.position.x = g.x;
  k.group.add(place);
  column({ ...k, group: spare, poses: own, reach: [], stack: (to, o) => k.stack(to, { ...o, picked: g.picked }) }, { kind: 'column', z: g.z, pulley: g.pulley, face, hold: 'bar', r: g.r, rope: g.rope });
  place.add(spare.children[0]);
  const wheel = V(g.x, g.pulley, g.z + face * (LINE + WHEEL)), line = k.cable(k.group), low = V(0, 0, 0), q = new THREE.Quaternion();
  const pull = (to: THREE.Vector3) => {
    line.set(leave(wheel, to, WHEEL, face), to);
    low.set(0, g.pulley - wheel.distanceTo(to) - 0.115, wheel.z);
    own.forEach((f) => f({ grip: { p: low, q }, at: {} }));
  };

  const h = new THREE.Group(), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), end = V(0, 0, 0), m = new THREE.Matrix4();
  h.userData.moving = true;
  k.group.add(h);
  if (g.hold === 'angle') {
    // уголок: середина выше концов, поэтому большие пальцы выше мизинцев
    const a = (g.slope ?? 30) * DEG, half = g.half ?? 0.1, w = half + 0.062, on = (s: number, d: number): P3 => [s * d * Math.cos(a), -d * Math.sin(a), 0], long = (e: number) => e / Math.cos(a);
    tube(h, S, [on(-1, long(w)), [0, 0, 0], on(1, long(w))], g.r * 0.9, 0.03, 26);
    for (const s of SIDES) {
      bar(h, R, on(s, long(half - 0.058)), on(s, long(half + 0.052)), g.r, 28);
      bar(h, R, on(s, long(half + 0.05)), on(s, long(half + 0.062)), g.r * 1.5, 28);
    }
    box(h, S, 0.014, 0.062, 0.028, 0, 0.026, 0, 0.004);
    clip(k, h, 0.052);
    k.poses.push((s) => {
      const [p, l] = hands(s);
      y.copy(p.d).add(l.d).setX(0).negate().normalize();
      h.position.copy(p.p).add(l.p).multiplyScalar(0.5).addScaledVector(y, half * Math.tan(a));
      h.quaternion.setFromRotationMatrix(m.makeBasis(x.set(1, 0, 0), y, z.crossVectors(x, y)));
      pull(end.copy(h.position).addScaledVector(y, 0.115));
    });
  } else {
    // скоба длинная: рядом с ней свободно проходит запястье
    const o = new THREE.Group();
    o.position.x = OFF;
    h.add(o);
    handle(o, [-0.056, 0, 0], [0.056, 0, 0], g.r);
    tube(o, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12);
    bar(o, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
    clip(k, o, 0.189);
    k.poses.push((s) => {
      const [{ p, d }] = hands(s);
      y.copy(wheel).sub(p);
      y.addScaledVector(d, -y.dot(d)).normalize();
      h.position.copy(p);
      h.quaternion.setFromRotationMatrix(m.makeBasis(x.copy(d), y, z.crossVectors(x, y)));
      pull(end.copy(p).addScaledVector(d, OFF).addScaledVector(y, 0.262));
    });
  }
  k.reach.push((s) => hands(s).slice(0, g.hold === 'single' ? 1 : 2).map(({ p }) => p.clone()));
}

const POST = 0.07, SIDE = 0.35, LINE_X = 0.42, CAM = 0.105, LOW = 0.128; // стойка с осью, линия троса сбоку, кулачок, нижние ролики

/** Тренажёр на трицепс: башня за спинкой, подушка для плеч и рычаг — перед человеком. Трос идёт слева: справа руки видны целиком. */
export function tricepspress(k: Kit, g: TricepsPress) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), L = mat('frame', 1), SL = mat('steel', 1), RL = mat('rubber', 1), [ya, za] = g.axle;
  Object.assign(k.veil, { from: 0.8, to: 0.96, min: 0.25 });
  const yb = g.seat.top + 1.16, rear = g.seat.z - g.seat.back * Math.cos(g.seat.tilt * DEG) - 0.16, base = station(k, g.seat, { beam: yb, nose: rear, count: 14, picked: 5 }), { zs } = base;

  // ---------- груз и трос: из-под кулачка вниз, вдоль пола к башне, вверх и через два ролика к стопке ----------
  const yw = yb + 0.04 + WHEEL + 0.012, zc = za - CAM, z0 = zc - WHEEL, z9 = zs + WHEEL;
  box(group, L, LINE_X - 0.02, 0.06, 0.06, (LINE_X - 0.02) / 2, yb, zs);
  box(group, RL, 0.012, 0.066, 0.066, LINE_X - 0.019, yb, zs, 0.005);
  for (const x of [WHEEL, LINE_X - WHEEL]) {
    k.pulley(group, [x, yw, zs], 'z', WHEEL, 1);
    for (const e of SIDES) box(group, L, 0.036, WHEEL + 0.05, 0.005, x, yw - WHEEL / 2 - 0.008, zs + e * 0.0165, 0.002);
  }
  k.still(group, [WHEEL, yw + WHEEL, zs], [LINE_X - WHEEL, yw + WHEEL, zs], 1);
  k.still(group, [LINE_X, yw, zs], [LINE_X, LOW, zs], 1);
  k.still(group, [LINE_X, LOW - WHEEL, z0], [LINE_X, LOW - WHEEL, z9], 1);
  k.still(group, [LINE_X, ya, zc], [LINE_X, LOW, zc], 1);
  for (const z of [z0, z9]) {
    k.pulley(group, [LINE_X, LOW, z], 'x', WHEEL, 1, false);
    bar(group, SL, [SIDE + 0.03, LOW, z], [LINE_X + 0.02, LOW, z], 0.008, 16);
    bar(group, L, [LINE_X + 0.014, LOW, z], [LINE_X + 0.019, LOW, z], WHEEL * 0.45, 24);
    box(group, L, 0.012, 0.12, 0.05, SIDE + POST / 2 + 0.004, 0.098, z, 0.003);
  }
  const drop = k.cable(group), lift = (h: number) => { base.pack.lift(h); drop.set(V(0, base.pack.top.y + h, zs), V(0, yw, zs)); };
  lift(0.012);

  // ---------- рама перед сиденьем ----------
  const zf = za + 0.46, [yp, zp, slope, long] = g.pad, a = slope * DEG, thick = 0.05;
  box(group, F, POST, 0.05, zf - base.front, 0, 0.034, (zf + base.front) / 2);
  box(group, F, 0.5, 0.055, POST, 0, 0.034, zf);
  feet(group, [[-0.245, 0, zf], [0.245, 0, zf]], 0.05, 0.082);
  box(group, L, POST, 0.05, za + 0.1 - base.z2, SIDE, 0.034, (za + 0.1 + base.z2) / 2);
  feet(group, [[SIDE, 0, za + 0.1]], 0.082, 0.05, 1);
  box(group, L, SIDE, 0.05, 0.06, SIDE / 2, 0.034, base.z2);
  // подушка: along — вдоль плеч вниз, deep — вглубь
  const on = (along: number, deep: number): P3 => [0, yp - along * Math.sin(a) - deep * Math.cos(a), zp + along * Math.cos(a) - deep * Math.sin(a)];
  // у каждой руки своя половина: между ними свободно груди
  const off = ([, y, z]: P3, x: number): P3 => [x, y, z];
  for (const s of SIDES) {
    beam(group, mat('pad'), off(on(-long / 2, thick / 2), s * 0.2), off(on(long / 2, thick / 2), s * 0.2), 0.165, thick, 0.022);
    beam(group, F, off(on(-long / 2 + 0.03, thick + 0.006), s * 0.2), off(on(long / 2 - 0.01, thick + 0.006), s * 0.2), 0.11, 0.012, 0.004);
  }
  // под ней поперечина, она держит обе оси; средняя стойка — труба в трубе
  const c = on(long / 2 - 0.012, thick + 0.036), yc = c[1], zm = c[2], mid = yc * 0.55;
  box(group, F, SIDE + 0.355, 0.05, 0.05, (SIDE - 0.355) / 2, yc, zm);
  box(group, F, POST, mid, POST, 0, mid / 2, zm);
  box(group, S, 0.052, yc - mid, 0.052, 0, (yc + mid) / 2, zm, 0.006);
  box(group, mat('rubber'), 0.077, 0.018, 0.077, 0, mid + 0.004, zm, 0.006);
  knob(group, [-0.034, mid - 0.05, zm], [-0.072, mid - 0.05, zm], 0.022);
  for (let i = 0; i < 4; i++) bar(group, mat('rubber'), [-0.0267, mid + 0.04 + i * 0.03, zm], [-0.0259, mid + 0.04 + i * 0.03, zm], 0.005, 14);
  beam(group, F, [0, 0.05, zm + 0.22], [0, 0.3, zm + 0.02], 0.04, 0.045);
  // щека с осью справа, слева — стойка от пола
  const FR = mat('frame', -1);
  beam(group, FR, [-SIDE, yc - 0.025, zm], [-SIDE, ya, za], 0.012, 0.06, 0.004);
  bar(group, FR, [-SIDE - 0.02, ya, za], [-SIDE + 0.018, ya, za], 0.036, 32);
  box(group, L, 0.06, ya, 0.06, SIDE, ya / 2 + 0.02, za);
  beam(group, L, [SIDE, yc, zm], [SIDE, yc, za], 0.045, 0.045);
  bar(group, L, [SIDE - 0.04, ya, za], [SIDE + 0.04, ya, za], 0.046, 36);

  // ---------- рычаг: скоба вокруг обеих рук, рукояти стоят на её поперечине ----------
  const o = new THREE.Group(), xa = 0.292, down = 0.092, t = g.tilt * DEG, zc2 = g.arm - down * Math.tan(t), up = (x: number, d: number): P3 => [x, d * Math.cos(t), g.arm + d * Math.sin(t)];
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  tube(o, F, [[-xa, 0, 0], [-xa, -down * 0.6, g.arm * 0.6], [-xa, -down, zc2], [xa, -down, zc2], [xa, -down * 0.6, g.arm * 0.6], [xa, 0, 0]], 0.0165, 0.06, 22);
  for (const s of SIDES) {
    bar(o, mat('steel', s), [s * (xa - 0.02), 0, 0], [s * (SIDE + (s > 0 ? 0.1 : 0.026)), 0, 0], 0.0145, 24);
    bar(o, mat('frame', s), [s * (xa - 0.019), 0, 0], [s * (xa + 0.019), 0, 0], 0.03, 32);
    bar(o, S, up(s * g.half, -down / Math.cos(t)), up(s * g.half, 0.074), g.r * 0.8, 20);
    bar(o, F, up(s * g.half, -down + 0.012), up(s * g.half, -down + 0.03), g.r * 1.3, 24);
    handle(o, up(s * g.half, -0.06), up(s * g.half, 0.068), g.r);
  }
  const cam = k.pulley(o, [LINE_X, 0, 0], 'x', CAM, 1, false);
  for (const s of SIDES) k.add(cam, new THREE.CylinderGeometry(CAM * 0.72, CAM * 0.72, 0.004, 40), L, 0, s * 0.008, 0);
  k.add(cam, new THREE.CylinderGeometry(CAM * 0.26, CAM * 0.26, 0.04, 28), SL);
  for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.5; k.add(cam, new THREE.CylinderGeometry(0.0065, 0.0065, 0.026, 12), SL, Math.cos(q) * CAM * 0.5, 0, Math.sin(q) * CAM * 0.5); }
  // трос на кулачке: часть, намотанная всегда, и часть, которую он уносит с собой
  const wound = (into: THREE.Object3D) => k.tube(into, mat('cord', 1), Array.from({ length: 19 }, (_, i): P3 => { const t = Math.PI - 2 * (i / 18); return [LINE_X, Math.sin(t) * (CAM - 0.002), Math.cos(t) * (CAM - 0.002)]; }), 0.005, 0.004, 10);
  const still = new THREE.Group(), own = new THREE.Group();
  still.position.set(0, ya, za);
  group.add(still);
  wound(still);
  own.rotation.x = g.from;
  o.add(own);
  wound(own);
  k.poses.push(({ lever: q = g.from }) => { o.rotation.x = -q; lift(0.012 + CAM * Math.max(0, g.from - q)); });
  k.reach.push(({ lever: q = g.from }) => SIDES.flatMap((s) => [-down - 0.02, 0.08].map((d) => V(s * (xa + 0.02), ya + g.arm * Math.sin(q) + d * Math.cos(q), za + g.arm * Math.cos(q) - d * Math.sin(q)))));
}

export function disc(k: Kit, g: Disc) {
  const o = new THREE.Group(), [r, w] = PLATES[g.kg], put = (v: number[]) => { o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]); };
  o.userData.moving = true;
  k.group.add(o);
  k.add(o, plateGeometry(r, w), k.mat('plate'));
  k.bar(o, k.mat('steel'), [0.001, 0, 0], [w - 0.001, 0, 0], SHAFT.sleeveR + 0.004, 32); // втулка в середине блина
  // надпись — та же, что у блинов штанги
  const spare = new THREE.Group();
  loaded({ ...k, poses: [], reach: [] }, spare, [g.kg], 0, 0.1);
  const face = spare.children.find((c) => c.userData.draw)!;
  face.position.set(w * 0.8 + 0.0008, 0, 0);
  face.rotation.set(0, Math.PI / 2, 0);
  o.add(face);
  k.poses.push(({ at }) => { if (at.disc) put(at.disc); });
  k.reach.push(({ at }) => (at.disc ? Array.from({ length: 8 }, (_, i) => V(w / 2, r * Math.cos(i * Math.PI / 4), r * Math.sin(i * Math.PI / 4)).applyQuaternion(new THREE.Quaternion(at.disc[3], at.disc[4], at.disc[5], at.disc[6])).add(V(at.disc[0], at.disc[1], at.disc[2]))) : []));
}

export function dipassist(k: Kit, g: DipAssist) {
  gravitron(k, { kind: 'gravitron', height: 2.2, half: 0.36, r: 0.0165, slope: 14 });
  // поручни: от передней стойки башни назад, по бокам от человека; снизу подкосы
  const { group, box, bar, beam, tube, mat } = k, y = g.height, z1 = 0.6, zb = z1 - POST / 2 - 0.022, end = -0.15;
  box(group, mat('frame'), 0.13, 0.17, 0.02, 0, y - 0.03, z1 - POST / 2 - 0.006, 0.004);
  bar(group, mat('frame'), [-g.half + 0.02, y, zb], [g.half - 0.02, y, zb], g.r * 0.94, 26);
  for (const s of SIDES) {
    const F = mat('frame'), R = mat('rubber'), x = s * g.half; // тонкие: сбоку не закрывают человека
    tube(group, F, [[s * 0.05, y, zb], [x, y, zb], [x, y, end]], g.r * 0.94, 0.07, 24);
    beam(group, F, [s * 0.045, y - 0.1, z1 - 0.045], [s * (g.half - 0.02), y - 0.012, z1 - 0.14], 0.03, 0.03);
    bar(group, R, [x, y, end + 0.015], [x, y, 0.16], g.r, 28);
    for (const z of [end + 0.012, 0.16]) bar(group, R, [x, y, z], [x, y, z + 0.008], g.r * 1.16, 28);
    bar(group, R, [x, y, end - 0.006], [x, y, end + 0.004], g.r * 1.05, 28);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PushdownsGear = PushCable | TricepsPress | Disc | DipAssist;
export const PUSHDOWNS = { pushcable, tricepspress, disc, dipassist };
