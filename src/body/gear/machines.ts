import * as THREE from 'three';
import { SIDES, type Kit, type P3, type Side } from './kit';

// Тренажёры с грузом на тросе. Ось z — вперёд от человека, x < 0 — справа от него.

/** Сиденье и спинка: top — высота сиденья, z — место сгиба, tilt — наклон спинки к полу, °, back и seat — длины, rise — подъём переднего края, °. */
export interface Seat { top: number; z: number; width: number; thick: number; tilt: number; back: number; seat: number; rise: number }
/** «Бабочка»: pivot — ось рычага [от середины, z], arm — его длина, hand — высота рукояти, r — её радиус, from — угол рычага, при котором груз стоит на упоре. */
export interface PecDeck { kind: 'pecdeck'; seat: Seat; pivot: [number, number]; arm: number; hand: number; r: number; from: number }
/** Кроссовер: pulley — верхний ролик [от середины, высота, z], r — радиус рукояти, rope — самая короткая длина троса до неё. */
export interface Crossover { kind: 'crossover'; pulley: [number, number, number]; r: number; rope: number }
/** Жим от груди: axle — ось рычагов [высота, z], arm — от оси до рукояти, half — середина рукояти от середины тела, r — её радиус. */
export interface ChestPress { kind: 'chestpress'; seat: Seat; axle: [number, number]; arm: number; half: number; r: number; from: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const POST = 0.07;

/**
 * Общее у тренажёров сидя: рама на полу, сиденье на выдвижной стойке, спинка и башня со стопкой грузов за ней.
 * beam — высота верхней балки: она идёт от задней стойки вперёд до z = nose и держит рычаги.
 */
export function station(k: Kit, seat: Seat, { beam: yb, nose, count, picked }: { beam: number; nose: number; count: number; picked: number }) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = seat.tilt * DEG, b = seat.rise * DEG;
  const onBack = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(a) - deep * Math.cos(a), seat.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(b) - deep * Math.cos(b), seat.z + along * Math.cos(b) + deep * Math.sin(b)];

  // подушки на металлических подложках
  beam(group, mat('pad'), onBack(0.075, seat.thick / 2), onBack(seat.back, seat.thick / 2), seat.width, seat.thick, 0.026);
  beam(group, F, onBack(0.11, seat.thick + 0.006), onBack(seat.back - 0.035, seat.thick + 0.006), seat.width * 0.7, 0.012, 0.004);
  beam(group, mat('pad'), onSeat(-0.05, seat.thick / 2), onSeat(seat.seat, seat.thick / 2), seat.width + 0.05, seat.thick, 0.026);
  beam(group, F, onSeat(-0.02, seat.thick + 0.006), onSeat(seat.seat - 0.035, seat.thick + 0.006), seat.width * 0.75, 0.012, 0.004);

  // башня: передняя стойка сразу за спинкой, между стойками — плитки широкой стороной вбок
  const wide = 0.3, z1 = onBack(seat.back, seat.thick)[2] - 0.05 - POST / 2, zs = z1 - POST / 2 - 0.022 - wide / 2, z2 = zs - wide / 2 - 0.022 - POST / 2;
  for (const z of [z1, z2]) box(group, F, POST, yb + 0.02, POST, 0, yb / 2 + 0.01, z);
  box(group, F, POST, 0.08, nose - z2 + POST / 2, 0, yb, (nose + z2 - POST / 2) / 2);
  box(group, R, POST + 0.006, 0.086, 0.02, 0, yb, z2 - POST / 2 - 0.004, 0.006);
  // нижняя рама: балка вдоль и две поперечины на резиновых опорах
  const front = seat.z + seat.seat * 0.72, y = 0.046;
  box(group, F, POST, 0.05, front - z2, 0, y - 0.012, (front + z2) / 2);
  for (const [z, w] of [[front, 0.5], [z2, 0.66]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // спинка крепится к стойке двумя кронштейнами
  for (const along of [0.2, seat.back - 0.13]) { const p = onBack(along, seat.thick + 0.01); beam(group, F, p, [0, p[1], z1 + 0.02], 0.05, 0.05); }
  // сиденье: труба в трубе, высоту держит фиксатор
  const under = onSeat(seat.seat * 0.42, seat.thick + 0.01), zp = under[2];
  box(group, F, 0.075, 0.2, 0.075, 0, 0.17, zp);
  box(group, S, 0.055, under[1] - 0.2, 0.055, 0, (under[1] + 0.2) / 2, zp, 0.006);
  box(group, F, 0.12, 0.02, 0.2, 0, under[1] - 0.004, zp, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.266, zp, 0.006);
  knob(group, [-0.036, 0.222, zp], [-0.075, 0.222, zp], 0.024);
  for (let i = 0; i < 4; i++) bar(group, R, [-0.0282, 0.29 + i * 0.022, zp], [-0.0274, 0.29 + i * 0.022, zp], 0.0055, 14);

  // стопка грузов, сверху — перекладина, за которую её тянут два троса
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: wide, depth: 0.12, count, picked, height: yb - 0.04, turn: true });
  const yoke = pack.top.y;
  box(pack.up, S, 0.035, 0.02, 0.13, 0, yoke - 0.004, 0, 0.006); // плитки повёрнуты, поэтому «поперёк» здесь — вдоль z
  return { onSeat, zs, z1, z2, front, pack, yoke };
}

/** Тросы от кулачков к стопке: через два ролика над башней. lead — где трос сходит с кулачка (точка для каждой стороны). */
function lines(k: Kit, base: ReturnType<typeof station>, y: number, beam: number, lead: (side: Side) => THREE.Vector3) {
  const { group, mat } = k, r = 0.045, x = 0.052;
  const drops = SIDES.map((s) => {
    const from = lead(s), at = V(s * x, y - r, base.zs + r), dir = from.clone().setY(0).sub(V(at.x, 0, at.z)).normalize();
    const o = k.pulley(group, [at.x, at.y, at.z], 'x', r);
    o.rotation.set(0, Math.atan2(-dir.x, dir.z) * -1, Math.PI / 2, 'YXZ');
    // щека держит ролик на балке — сверху или снизу
    const h = Math.abs(at.y - beam) + 0.036;
    k.box(group, mat('frame'), 0.007, h, 0.034, s * (x - 0.0155), (at.y + beam) / 2 + Math.sign(at.y - beam) * 0.018, at.z, 0.003);
    const back = at.clone().addScaledVector(dir, -r);
    k.still(group, from.toArray() as unknown as P3, [at.x, y, at.z]);
    const c = k.cable(group);
    return { c, top: V(back.x, at.y, back.z), end: V(s * x, 0, base.zs) };
  });
  /** Поднять груз на h: трос от ролика до перекладины становится короче. */
  return (h: number) => { base.pack.lift(h); for (const { c, top, end } of drops) c.set(top, end.setY(base.yoke + h)); };
}

/** Кулачок: диск с канавкой и накладкой на болтах. Ось — y (или x, если flat = false). */
function cam(k: Kit, to: THREE.Object3D, at: P3, r: number, axis: 'x' | 'y') {
  const o = k.pulley(to, at, axis, r, undefined, false);
  for (const s of SIDES) k.add(o, new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.004, 32), k.mat('frame'), 0, s * 0.008, 0);
  k.add(o, new THREE.CylinderGeometry(r * 0.24, r * 0.24, 0.04, 24), k.mat('steel'));
  for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3; k.add(o, new THREE.CylinderGeometry(0.006, 0.006, 0.026, 12), k.mat('steel'), Math.cos(t) * r * 0.5, 0, Math.sin(t) * r * 0.5); }
  return o;
}

/** «Бабочка»: рычаги свисают с осей над плечами, рукояти отвесные. */
export function pecdeck(k: Kit, g: PecDeck) {
  const { group, box, bar, tube, handle, knob, mat } = k, [px, pz] = g.pivot, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const yb = g.seat.top + 1.22, rc = 0.088, base = station(k, g.seat, { beam: yb, nose: pz - 0.02, count: 14, picked: 6 });
  // поперечина с двумя осями и косынки, которыми она держится за балку
  box(group, F, px * 2 + 0.11, 0.08, 0.085, 0, yb, pz);
  for (const s of SIDES) k.beam(group, F, [s * 0.03, yb, pz - 0.17], [s * (px - 0.02), yb, pz - 0.03], 0.012, 0.07, 0.004);
  const yc = yb + 0.082, ya = yb - 0.092, lift = lines(k, base, yc, yb, (s) => { // трос сходит с внешнего края кулачка
    const c = V(s * px, yc, pz), t = V(s * 0.052, yc, base.zs + 0.045), d = Math.hypot(t.x - c.x, t.z - c.z), to = Math.atan2(t.x - c.x, t.z - c.z), w = Math.acos(rc / d) * -s;
    return V(c.x + rc * Math.sin(to + w), yc, c.z + rc * Math.cos(to + w));
  });
  const arms = SIDES.map((s) => {
    bar(group, S, [s * px, ya - 0.012, pz], [s * px, yc + 0.02, pz], 0.013);
    bar(group, F, [s * px, yb - 0.052, pz], [s * px, yb + 0.052, pz], 0.036, 32);
    // диск с отверстиями: штырём выбирают, насколько широко расходятся рычаги
    bar(group, S, [s * px, yb - 0.062, pz], [s * px, yb - 0.054, pz], 0.082, 48);
    for (let i = 0; i < 8; i++) { const t = (-10 + i * 24) * DEG; bar(group, R, [s * (px + Math.sin(t) * 0.066), yb - 0.0626, pz + Math.cos(t) * 0.066], [s * (px + Math.sin(t) * 0.066), yb - 0.0534, pz + Math.cos(t) * 0.066], 0.006, 12); }
    const o = new THREE.Group();
    o.position.set(s * px, 0, pz);
    o.userData.moving = true;
    group.add(o);
    cam(k, o, [0, yc, 0], rc, 'y');
    bar(o, F, [0, ya - 0.024, 0], [0, ya + 0.024, 0], 0.034, 32);
    tube(o, F, [[0, ya, 0.01], [0, ya, g.arm], [0, g.hand + 0.1, g.arm]], 0.0205, 0.13, 22);
    knob(o, [0, ya + 0.018, 0.066], [0, ya - 0.05, 0.066], 0.017);
    // рукоять: муфта, резиновая накладка, стальной наконечник
    bar(o, R, [0, g.hand + 0.092, g.arm], [0, g.hand + 0.118, g.arm], 0.025, 28);
    bar(o, S, [0, g.hand - 0.105, g.arm], [0, g.hand + 0.1, g.arm], g.r * 0.8, 20);
    handle(o, [0, g.hand - 0.09, g.arm], [0, g.hand + 0.085, g.arm], g.r);
    return o;
  });
  const turn = (a: number) => arms.forEach((o, i) => { o.rotation.y = SIDES[i] * a; });
  k.poses.push(({ lever: a = g.from }) => { turn(a); lift(0.012 + rc * (g.from - a)); });
  k.reach.push(({ lever: a = g.from }) => SIDES.flatMap((s) => [ya + 0.03, g.hand - 0.1].map((y) => V(s * (px + Math.sin(a) * (g.arm + 0.02)), y, pz + Math.cos(a) * (g.arm + 0.02)))));
}

/** Жим от груди: рычаги висят на оси над головой, внизу загнуты внутрь — это рукояти. */
export function chestpress(k: Kit, g: ChestPress) {
  const { group, box, bar, beam, tube, handle, mat } = k, [ya, za] = g.axle, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const rc = 0.1, base = station(k, g.seat, { beam: ya, nose: za + 0.02, count: 14, picked: 7 });
  const out = g.half + 0.125; // рычаг снаружи от кисти
  // ось в подшипниках на верхней балке
  for (const s of SIDES) bar(group, F, [s * 0.036, ya, za], [s * 0.05, ya, za], 0.046, 32);
  const lift = lines(k, base, ya - rc, ya, (s) => V(s * 0.066, ya - rc, za)); // трос сходит с нижнего края: рукояти вперёд — груз вверх
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  bar(o, S, [-out, 0, 0], [out, 0, 0], 0.0165);
  for (const s of SIDES) {
    cam(k, o, [s * 0.066, 0, 0], rc, 'x');
    bar(o, F, [s * (out - 0.034), 0, 0], [s * (out + 0.034), 0, 0], 0.034, 32);
    bar(o, R, [s * (out + 0.034), 0, 0], [s * (out + 0.04), 0, 0], 0.026, 28);
    tube(o, F, [[s * out, -0.01, 0], [s * out, -g.arm, 0], [s * (g.half + 0.066), -g.arm, 0]], 0.0205, 0.075, 22);
    // рукоять поперёк тела и вторая накладка — на самом рычаге, для хвата ладонями внутрь
    bar(o, S, [s * (g.half - 0.078), -g.arm, 0], [s * (g.half + 0.07), -g.arm, 0], g.r * 0.8, 20);
    handle(o, [s * (g.half - 0.066), -g.arm, 0], [s * (g.half + 0.066), -g.arm, 0], g.r);
    handle(o, [s * out, -g.arm + 0.09, 0], [s * out, -g.arm + 0.22, 0], 0.0235);
  }
  // педаль между стоп: ею подают рукояти вперёд перед первым повтором
  const zp = base.onSeat(g.seat.seat * 0.42, 0)[2] + 0.04, foot: P3 = [0, 0.1, base.front + 0.15];
  beam(group, F, [0, 0.17, zp], foot, 0.035, 0.03);
  k.rod(group, S, 0.012, 0.1, 0, 0.17, zp);
  const plate = box(group, R, 0.2, 0.014, 0.1, 0, foot[1] + 0.012, foot[2] + 0.025, 0.006);
  plate.rotation.x = 0.5;
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; lift(0.012 + rc * (a - g.from)); });
  k.reach.push(({ lever: a = g.from }) => SIDES.flatMap((s) => [V(s * (out + 0.04), ya, za), V(s * (out + 0.02), ya - Math.cos(a) * (g.arm + 0.02), za + Math.sin(a) * (g.arm + 0.02))]));
}

/** Середина рукояти на столько ближе к мизинцу, чем точка хвата: так кулак стоит на ней ровно, м. */
const OFF = 0.009;

/** Кроссовер: две башни со стопками, верхняя балка с перекладиной для подтягиваний, ролики наверху, рукояти на тросах. */
export function crossover(k: Kit, g: Crossover) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, [px, py, z0] = g.pulley;
  Object.assign(k.veil, { from: 0.8, to: 0.96, min: 0.2 });
  const yt = py + 0.26, xi = px + 0.075, xo = xi + 0.34, xs = (xi + xo) / 2, r = 0.045;
  const sides = SIDES.map((s) => {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s), P = mat('plate', s);
    for (const x of [xi, xo]) {
      box(group, F, POST, yt, POST, s * x, yt / 2, z0);
      box(group, F, 0.06, 0.05, 0.84, s * x, 0.032, z0 + 0.04);
      feet(group, [[s * x, 0, z0 - 0.375], [s * x, 0, z0 + 0.455]], 0.072, 0.045, s);
      // подкосы держат стойку спереди и сзади
      for (const e of SIDES) beam(group, F, [s * x, 0.05, z0 + e * 0.27], [s * x, 0.3, z0 + e * 0.02], 0.035, 0.035);
    }
    box(group, F, xo - xi, 0.05, 0.06, s * xs, 0.034, z0);
    box(group, F, xo - xi + POST + 0.16, 0.12, 0.1, s * (xs - 0.08), yt + 0.03, z0); // кожух: трос идёт внутри него
    const pack = k.stack(group, { x: s * xs, z: z0, base: 0.13, width: 0.25, depth: 0.11, count: 15, picked: 5, height: yt - 0.02, side: s });
    // отверстия, по которым переставляют каретку
    for (let y = 0.45; y < py - 0.12; y += 0.1) bar(group, R, [s * xi, y, z0 + POST / 2 - 0.001], [s * xi, y, z0 + POST / 2 + 0.0008], 0.0075, 14);
    // каретка с фиксатором и поворотный ролик
    box(group, P, 0.094, 0.15, 0.094, s * xi, py, z0, 0.01);
    knob(group, [s * xi, py + 0.035, z0 + 0.047], [s * xi, py + 0.035, z0 + 0.085], 0.024, s);
    for (const e of SIDES) box(group, F, 0.06, 0.012, 0.045, s * (px + 0.015), py + e * 0.062, z0, 0.004);
    const swivel = new THREE.Group();
    swivel.position.set(s * px, py, z0);
    swivel.userData.moving = true;
    group.add(swivel);
    for (const e of SIDES) { box(swivel, F, 0.005, 0.12, 0.034, e * 0.0165, 0, 0.012, 0.002); box(swivel, F, 0.005, 0.05, 0.05, e * 0.0165, 0, 0.032, 0.002); }
    k.pulley(swivel, [0, 0, r], 'x', r, s, false);
    bar(swivel, S, [-0.022, 0, r], [0.022, 0, r], 0.008, 16);
    k.still(group, [s * px, py, z0], [s * px, yt - 0.02, z0], s);
    // груз висит на подвижном ролике: два троса вверх, поднимается вдвое медленнее рукояти
    const rf = 0.032, top = pack.top.y + 0.02;
    k.pulley(pack.up, [0, top, 0], 'z', rf, s);
    const drops = [k.cable(group, s), k.cable(group, s)];
    // рукоять: стальная скоба, резиновая накладка, карабин и шарик-упор на тросе
    const hand = new THREE.Group(), grip = new THREE.Group();
    hand.userData.moving = true;
    group.add(hand);
    hand.add(grip);
    grip.position.x = OFF;
    handle(grip, [-0.056, 0, 0], [0.056, 0, 0], g.r, s);
    tube(grip, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12); // скоба длинная: рядом с ней свободно проходит запястье
    bar(grip, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
    tube(grip, S, [[0, 0.189, 0.012], [0, 0.189, -0.012], [0, 0.237, -0.012], [0, 0.237, 0.012], [0, 0.189, 0.012]], 0.0036, 0.011, 10);
    k.add(grip, new THREE.SphereGeometry(0.0155, 20, 14), R, 0, 0.255, 0);
    return { s, swivel, pack, top, rf, drops, hand, rope: k.cable(group, s) };
  });
  // верхняя балка и перекладина с резиновыми хватами
  box(group, mat('frame'), xi * 2, 0.07, 0.07, 0, yt + 0.03, z0);
  const pull: P3[] = [[-0.62, yt + 0.02, z0 + 0.03], [-0.56, yt - 0.02, z0 + 0.17], [0.56, yt - 0.02, z0 + 0.17], [0.62, yt + 0.02, z0 + 0.03]];
  tube(group, mat('steel'), pull, 0.0155, 0.07);
  for (const s of SIDES) { bar(group, mat('rubber'), [s * 0.3, yt - 0.02, z0 + 0.17], [s * 0.48, yt - 0.02, z0 + 0.17], 0.0185, 28); beam(group, mat('frame'), [s * 0.14, yt + 0.02, z0 + 0.03], [s * 0.14, yt - 0.012, z0 + 0.165], 0.03, 0.012, 0.004); }

  const x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), p = V(0, 0, 0), end = V(0, 0, 0), from = V(0, 0, 0), h = V(0, 0, 0), d = V(0, 0, 0), m = new THREE.Matrix4();
  k.poses.push(({ grip, gripL }) => {
    if (!grip) return;
    for (const o of sides) {
      // рукоять стоит поперёк троса, скоба смотрит на ролик
      const own = o.s > 0 ? gripL ?? grip : grip; // слева — отражение своей записи, а без неё — правой
      p.set(-o.s * own.p.x, own.p.y, own.p.z);
      x.set(1, 0, 0).applyQuaternion(own.q);
      if (o.s > 0) x.x = -x.x;
      from.set(o.s * px, py, z0);
      y.copy(from).sub(p);
      y.addScaledVector(x, -y.dot(x)).normalize();
      z.crossVectors(x, y);
      o.hand.position.copy(p);
      o.hand.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
      end.copy(p).addScaledVector(x, OFF).addScaledVector(y, 0.262);
      // ролик поворачивается к рукояти, трос сходит с него по касательной
      h.copy(end).sub(from).setY(0).normalize();
      o.swivel.rotation.y = Math.atan2(h.x, h.z);
      const c = from.clone().addScaledVector(h, r), leave = c.clone();
      for (let i = 0; i < 4; i++) { d.copy(end).sub(leave).normalize(); const flat = d.dot(h); leave.copy(c).addScaledVector(h, d.y * r).setY(c.y - flat * r); }
      o.rope.set(leave, end);
      const up = 0.014 + Math.max(0, p.distanceTo(from) - g.rope) / 2;
      o.pack.lift(up);
      o.drops.forEach((t, i) => t.set(V(o.s * xs + (i ? o.rf : -o.rf), o.top + up, z0), V(o.s * xs + (i ? o.rf : -o.rf), yt - 0.02, z0)));
    }
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MachineGear = PecDeck | ChestPress | Crossover;
export const MACHINES = { pecdeck, chestpress, crossover };
