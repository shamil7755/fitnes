import * as THREE from 'three';
import { road } from './cardio2';
import { loaded, PLATES } from './free';
import { creased, place, SIDES, type Kit, type P3 } from './kit';
import type { Seat } from './machines';

// Снаряды: рычажные тренажёры для жима с блинами на рогах; сани на стропах с рукоятями.

/**
 * Жим рычагов сидя, вес — блины на рогах. axle — ось рычагов [высота, z], arm — от оси до рукояти, half — середина рукояти от середины тела, r — её радиус.
 * Угол рычага (lever): 0 — рукоять впереди оси, +90° — над ней; from и to — у груди и на прямых руках.
 * horn — рог с блинами: [от оси, на сколько радиан он дальше рукояти в сторону роста угла]; 0 — рог на самом рычаге.
 * post — где стоят задние стойки (z); если ось впереди них, её держат балки над головой. null — ось у пола, по бокам от сиденья.
 * bar — рукояти соединены в один гриф.
 */
export interface PlatePress { kind: 'platepress'; seat: Seat; axle: [number, number]; arm: number; half: number; r: number; from: number; to: number; horn: [number, number]; plates: number[]; post: number | null; bar?: boolean }

/**
 * Сани на двух стропах с рукоятями, человек стоит к ним спиной; под ним и под санями — полоса, которая едет назад (road — как в cardio2.ts, z — её середина).
 * eye — кольца на носах полозьев: [от середины, высота]; где они вдоль пути — tracks.sled: [z]. Рукояти стоят в руках (grip и gripL), r — их радиус, yoke — высота треугольника из лямок.
 * plates — блины на штыре, снизу вверх. Длину строп снаряд не проверяет: сани должны ехать так, чтобы она не менялась.
 */
export interface StrapSled { kind: 'strapsled'; eye: [number, number]; r: number; yoke: number; plates: number[]; road: { loop: number; marks: number; top: number; length: number; width: number; z: number } }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07;

/** Сиденье на выдвижной стойке, спинка и балка на полу от rear до поперечины у стоп. Возвращает точку спинки: along — от сгиба вверх, deep — вглубь. */
export function chair(k: Kit, seat: Seat, rear: number, wide = 0.5) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = seat.tilt * DEG, b = seat.rise * DEG;
  const onBack = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(a) - deep * Math.cos(a), seat.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(b) - deep * Math.cos(b), seat.z + along * Math.cos(b) + deep * Math.sin(b)];
  beam(group, mat('pad'), onBack(0.075, seat.thick / 2), onBack(seat.back, seat.thick / 2), seat.width, seat.thick, 0.026);
  beam(group, F, onBack(0.11, seat.thick + 0.006), onBack(seat.back - 0.035, seat.thick + 0.006), seat.width * 0.7, 0.012, 0.004);
  beam(group, mat('pad'), onSeat(-0.05, seat.thick / 2), onSeat(seat.seat, seat.thick / 2), seat.width + 0.05, seat.thick, 0.026);
  beam(group, F, onSeat(-0.02, seat.thick + 0.006), onSeat(seat.seat - 0.035, seat.thick + 0.006), seat.width * 0.75, 0.012, 0.004);
  const front = seat.z + seat.seat * 0.72;
  box(group, F, POST, 0.05, front - rear, 0, 0.034, (front + rear) / 2);
  box(group, F, wide, 0.055, POST, 0, 0.034, front);
  feet(group, [[-wide / 2 + 0.005, 0, front], [wide / 2 - 0.005, 0, front]], 0.05, 0.082);
  // сиденье: труба в трубе, высоту держит фиксатор
  const under = onSeat(seat.seat * 0.42, seat.thick + 0.01), zp = under[2];
  box(group, F, 0.075, 0.2, 0.075, 0, 0.158, zp);
  box(group, S, 0.055, under[1] - 0.2, 0.055, 0, (under[1] + 0.2) / 2, zp, 0.006);
  box(group, F, 0.12, 0.02, 0.2, 0, under[1] - 0.004, zp, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.254, zp, 0.006);
  knob(group, [-0.036, 0.21, zp], [-0.075, 0.21, zp], 0.024);
  for (let i = 0; i < 4; i++) bar(group, R, [-0.0282, 0.278 + i * 0.022, zp], [-0.0274, 0.278 + i * 0.022, zp], 0.0055, 14);
  return onBack;
}

export function platepress(k: Kit, g: PlatePress) {
  const { group, box, bar, beam, tube, rod, handle, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const [ya, za] = g.axle, [L, turn] = g.horn, xl = g.half + 0.125, low = g.post === null, way = Math.sign(g.to - g.from);
  const rest = g.from - way * 2.2 * DEG; // на упоре рычаг лежит чуть ниже начала движения
  // точка рычага в мире: l — от оси, a — угол, off — в сторону роста угла
  const at = (l: number, a: number, x: number, off = 0): P3 => [x, ya + l * Math.sin(a) + off * Math.cos(a), za + l * Math.cos(a) - off * Math.sin(a)];

  if (low) {
    // ось у пола: по бокам от сиденья — балки со стойками-подшипниками, спинку держит стойка за ней
    const xs = xl + 0.08, back = at(L, rest + turn, 0)[2] - 0.16, onBack = chair(k, g.seat, back, xs * 2), front = g.seat.z + g.seat.seat * 0.72;
    const zb = onBack(g.seat.back * 0.75, g.seat.thick)[2] - 0.11, top = onBack(g.seat.back - 0.1, 0)[1] + 0.03;
    box(group, F, POST, top, POST, 0, top / 2 + 0.01, zb);
    box(group, R, POST + 0.006, 0.014, POST + 0.006, 0, top + 0.012, zb, 0.006);
    for (const along of [0.24, g.seat.back - 0.13]) { const p = onBack(along, g.seat.thick + 0.01); beam(group, F, p, [0, p[1], zb + 0.02], 0.05, 0.05); }
    beam(group, F, [0, 0.05, back + 0.06], [0, top * 0.55, zb - 0.01], 0.045, 0.045);
    box(group, F, xs * 2, 0.055, POST, 0, 0.034, back);
    // упор под плечом с блинами
    const lie = at(L * 0.62, rest + turn, 0, -way * 0.027), zr = lie[2];
    box(group, F, xs * 2, 0.05, 0.06, 0, 0.034, zr);
    for (const s of SIDES) {
      const Fs = mat('frame', s), Ss = mat('steel', s), Rs = mat('rubber', s);
      box(group, Fs, 0.06, 0.055, front - back + POST, s * xs, 0.034, (front + back) / 2);
      feet(group, [[s * xs, 0, back - 0.02], [s * xs, 0, front + 0.02]], 0.074, 0.06, s);
      box(group, Fs, 0.05, ya, 0.1, s * xs, ya / 2 + 0.02, za);
      bar(group, Fs, [s * (xs - 0.03), ya, za], [s * (xs + 0.03), ya, za], 0.05, 32);
      bar(group, Ss, [s * (xl - 0.042), ya, za], [s * (xs + 0.036), ya, za], 0.0165);
      bar(group, Fs, [s * xl, 0.05, zr], [s * xl, lie[1] - 0.024, zr], 0.018, 24);
      bar(group, Rs, [s * xl, lie[1] - 0.024, zr], [s * xl, lie[1], zr], 0.024, 24);
    }
  } else {
    // ось наверху: две задние стойки, рычаги снаружи от них; если ось впереди стоек — её держат балки над головой
    const zp = g.post!, xs = xl - 0.088, h = ya + 0.05, ahead = za - zp > 0.12, onBack = chair(k, g.seat, zp);
    for (const y of [0.034, h - 0.04]) box(group, F, xs * 2, y < 0.1 ? 0.055 : 0.07, 0.06, 0, y, zp);
    for (const along of [Math.min(0.3, g.seat.back * 0.4), g.seat.back - 0.12]) {
      const p = onBack(along, g.seat.thick + 0.01);
      box(group, F, xs * 2, 0.05, 0.05, 0, p[1], zp);
      beam(group, F, p, [0, p[1], zp + 0.01], 0.05, 0.046);
    }
    for (const s of SIDES) {
      const Fs = mat('frame', s), Ss = mat('steel', s), Rs = mat('rubber', s), x = s * xs;
      box(group, Fs, POST, h, 0.08, x, h / 2 + 0.01, zp);
      box(group, Rs, POST + 0.006, 0.014, 0.086, x, h + 0.012, zp, 0.006);
      const z0 = zp - 0.36, z1 = zp + 0.4;
      box(group, Fs, 0.06, 0.055, z1 - z0, x, 0.034, (z0 + z1) / 2);
      feet(group, [[x, 0, z0 + 0.01], [x, 0, z1 - 0.01]], 0.074, 0.05, s);
      beam(group, Fs, [x, 0.05, z0 + 0.05], [x, 0.7, zp - 0.02], 0.045, 0.045);
      if (ahead) {
        box(group, Fs, 0.06, 0.075, za - zp + 0.06, x, ya, (za + zp) / 2 + 0.03);
        beam(group, Fs, [x, ya - 0.34, zp + 0.02], [x, ya - 0.03, zp + 0.32], 0.04, 0.045);
      }
      bar(group, Fs, [x - 0.036, ya, za], [x + 0.036, ya, za], 0.052, 32);
      bar(group, Ss, [s * (xs - 0.05), ya, za], [s * (xl + 0.044), ya, za], 0.0165);
      // резиновый упор, на котором рычаг лежит между подходами
      const p = at(0.17, rest, s * xl, -way * 0.0225), q = at(0.17, rest, s * xl, -way * 0.05), side = at(0.17, rest, s * xs, -way * 0.05);
      bar(group, Rs, q, p, 0.021, 24);
      bar(group, Fs, side, [s * (xl + 0.012), q[1], q[2]], 0.013, 18);
      beam(group, Fs, side, [x, ya + (ahead ? 0 : -0.16), za + (ahead ? -0.1 : 0)], 0.03, 0.03);
    }
  }

  // рычаги: внутри группы рукоять стоит на +z
  const o = new THREE.Group(), on = (l: number, a: number, x: number): P3 => [x, l * Math.sin(a), l * Math.cos(a)];
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    const Fs = mat('frame', s), Rs = mat('rubber', s), x = s * xl;
    bar(o, Fs, [s * (xl - 0.034), 0, 0], [s * (xl + 0.034), 0, 0], 0.037, 32);
    if (!low) bar(o, Rs, [s * (xl + 0.034), 0, 0], [s * (xl + 0.04), 0, 0], 0.028, 28);
    if (g.bar) {
      tube(o, Fs, [[x, 0, 0.01], [x, 0, g.arm]], 0.0205, 0.075, 22);
      rod(o, F, 0.027, 0.05, x, 0, g.arm, 28);
    } else tube(o, Fs, [[x, 0, 0.01], [x, 0, g.arm], [s * (g.half + 0.066), 0, g.arm]], 0.0205, 0.075, 22);
    if (Math.abs(turn) > 0.05) {
      // плечо с блинами и косынка между ним и рычагом
      beam(o, Fs, on(0.02, turn, x), on(L + 0.03, turn, x), 0.045, 0.05);
      const w = Math.min(0.2, L * 0.45);
      beam(o, Fs, on(w, turn, x), on(w, 0, x), 0.026, 0.026);
    } else rod(o, Fs, 0.034, 0.05, x, 0, L, 28);
    if (!g.bar) bar(o, S, [s * (g.half - 0.078), 0, g.arm], [s * (g.half + 0.07), 0, g.arm], g.r * 0.8, 20);
    handle(o, [s * (g.half - 0.066), 0, g.arm], [s * (g.half + 0.066), 0, g.arm], g.r);
  }
  if (g.bar) rod(o, S, g.r * 0.85, xl * 2 + 0.06, 0, 0, g.arm);
  const pegs = new THREE.Group(), [, py, pz] = on(L, turn, 0);
  pegs.position.set(0, py, pz);
  o.add(pegs);
  loaded({ ...k, poses: [], reach: [] }, pegs, g.plates, xl + 0.012, 0.16);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; });
  const rp = PLATES[g.plates[0]][0];
  k.reach.push(({ lever: a = g.from }) => { const c = at(L, a + turn, 0); return SIDES.flatMap((s) => [[0, rp], [0, -rp], [rp, 0], [-rp, 0]].map(([y, z]) => V(s * (xl + 0.2), c[1] + y, c[2] + z)).concat(V(...at(g.arm + 0.02, a, s * (xl + 0.02))))); });
}

// ---------- сани на стропах ----------
/** Плоская лента шириной w между точками; flat — куда смотрит её ширина. */
function webbing(k: Kit, w: number, t: number) {
  const o = k.add(k.group, new THREE.BoxGeometry(w, 1, t), k.mat('cord')), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  o.userData.live = true;
  o.scale.setScalar(0); // как у троса: пока не натянута, в кадр не вписывается
  return (a: THREE.Vector3, b: THREE.Vector3, flat: THREE.Vector3) => {
    y.copy(b).sub(a);
    o.scale.set(1, y.length(), 1);
    y.normalize();
    x.copy(flat).addScaledVector(y, -flat.dot(y)).normalize();
    z.copy(x).cross(y);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    o.position.copy(a).add(b).multiplyScalar(0.5);
  };
}

/** Середина рукояти на столько ближе к мизинцу, чем точка хвата; половина её длины, м. */
const OFF = 0.007, HALF = 0.066;

export function strapsled(k: Kit, g: StrapSled) {
  const { group, box, bar, beam, rod, mat, add } = k, F = mat('frame'), S = mat('steel'), P = mat('plate'), R = mat('rubber'), [ex, ey] = g.eye, top = g.road.top;
  const strip = new THREE.Group();
  strip.position.z = g.road.z;
  group.add(strip);
  road({ ...k, group: strip }, { kind: 'road', ...g.road });

  // сани: в своих осях кольца стоят на z = 0, пол — y = 0, назад — минус z
  const o = new THREE.Group(), h = ey - top, nose = -0.1, tail = -0.66, pin = -0.38;
  o.position.y = top;
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    const x = s * ex;
    // полоз: снизу стальная полоса, нос загнут вверх до кольца, хвост — чуть-чуть
    box(o, F, 0.062, 0.046, nose - tail, x, 0.032, (nose + tail) / 2, 0.01);
    box(o, S, 0.068, 0.008, nose - tail, x, 0.0045, (nose + tail) / 2, 0.003);
    beam(o, S, [x, 0.005, nose + 0.004], [x, h + 0.022, 0.006], 0.068, 0.008, 0.003);
    beam(o, S, [x, 0.005, tail + 0.004], [x, 0.045, tail - 0.045], 0.068, 0.008, 0.003);
    beam(o, F, [x, 0.05, nose - 0.05], [x, h - 0.012, -0.03], 0.03, 0.022, 0.005);
    // кольцо в проушине
    bar(o, F, [x, h, -0.012], [x, h, 0.012], 0.013, 24);
    const ring = add(o, new THREE.TorusGeometry(0.017, 0.0042, 12, 32), S, x, h, 0.016);
    ring.rotation.y = Math.PI / 2;
  }
  // поперечины, площадка под вес, блины на штыре
  for (const z of [nose - 0.055, tail + 0.06]) box(o, F, ex * 2 - 0.05, 0.04, 0.055, 0, 0.034, z, 0.008);
  bar(o, S, [-ex, h - 0.03, -0.024], [ex, h - 0.03, -0.024], 0.0125, 22);
  box(o, F, ex * 2 - 0.05, 0.012, 0.4, 0, 0.058, pin, 0.004);
  let y = 0.0645;
  for (const kg of g.plates) {
    const [R0, w] = PLATES[kg], half = w / 2, pts = [[0.026, -half * 0.8], [0.06, -half], [0.075, -half * 0.55], [R0 * 0.78, -half * 0.55], [R0 * 0.84, -half], [R0 - 0.006, -half], [R0, -half + 0.006], [R0, half - 0.006], [R0 - 0.006, half], [R0 * 0.84, half], [R0 * 0.78, half * 0.55], [0.075, half * 0.55], [0.06, half], [0.026, half * 0.8]].map(([a, b]) => new THREE.Vector2(a, b));
    add(o, creased(new THREE.LatheGeometry(pts, 64)), P, 0, y + half, pin);
    y += w + 0.001;
  }
  bar(o, S, [0, 0.056, pin], [0, y + 0.12, pin], 0.0245, 32);
  bar(o, F, [0, y + 0.004, pin], [0, y + 0.03, pin], 0.042, 32);

  // стропы: рукоять, треугольник из лямок, прошивка, лента с пряжкой до кольца на санях
  const part = () => { const e = new THREE.Group(); e.userData.moving = true; group.add(e); return e; };
  const sides = SIDES.map((s) => {
    const hand = part(), knot = part(), buckle = part(), hem = part();
    rod(hand, R, g.r, HALF * 2 - 0.01, OFF);
    for (const e of SIDES) { rod(hand, R, g.r * 1.3, 0.007, OFF + e * (HALF - 0.006)); rod(hand, S, g.r * 0.8, 0.012, OFF + e * (HALF + 0.003)); }
    box(knot, R, 0.036, 0.034, 0.014, 0, 0, 0, 0.005);
    box(buckle, S, 0.042, 0.034, 0.016, 0, 0, 0, 0.005);
    box(buckle, R, 0.026, 0.05, 0.011, 0, -0.036, 0.006, 0.004);
    box(hem, R, 0.034, 0.05, 0.012, 0, 0, 0, 0.004);
    return { s, hand, knot, buckle, hem, line: webbing(k, 0.03, 0.006), webs: SIDES.map((e) => ({ e, set: webbing(k, 0.026, 0.004) })) };
  });
  const X = V(1, 0, 0), m = new THREE.Matrix4(), d = V(0, 0, 0), flat = V(0, 0, 0), axis = V(0, 0, 0), across = V(0, 0, 0), p = V(0, 0, 0), eye = V(0, 0, 0), knot = V(0, 0, 0), end = V(0, 0, 0);
  /** Поставить деталь в точку q: её ось y — вдоль ленты, ширина — как у ленты. */
  const stand = (e: THREE.Object3D, q: THREE.Vector3) => { const x = flat.clone().addScaledVector(d, -flat.dot(d)).normalize(); e.position.copy(q); e.quaternion.setFromRotationMatrix(m.makeBasis(x, d, x.clone().cross(d))); };
  k.poses.push((q) => {
    const z = q.at.sled?.[0];
    if (z === undefined || !q.grip) return;
    o.position.z = z;
    for (const { s, hand, knot: K, buckle, hem, line, webs } of sides) {
      place(hand, s, q);
      axis.copy(X).applyQuaternion(hand.quaternion);
      p.copy(hand.position).addScaledVector(axis, OFF);
      eye.set(s * ex, ey, z + 0.03);
      d.copy(eye).sub(p).normalize();
      knot.copy(p).addScaledVector(d, g.yoke);
      // лента стоит почти на ребре, наружная сторона чуть смотрит вниз: так её видно и сбоку, и спереди, и сзади
      flat.copy(X).multiplyScalar(0.5).add(across.copy(X).cross(d).multiplyScalar(s));
      line(knot, end.copy(eye), flat);
      stand(K, knot);
      stand(buckle, end.copy(knot).lerp(eye, 0.3));
      stand(hem, end.copy(eye).addScaledVector(d, -0.045));
      across.copy(axis).cross(d).normalize();
      for (const w of webs) w.set(end.copy(p).addScaledVector(axis, w.e * (HALF + 0.005)), knot.clone().addScaledVector(axis, w.e * 0.006), across);
    }
  });
  const r0 = Math.max(...g.plates.map((kg) => PLATES[kg][0]));
  k.reach.push(({ at }) => (at.sled ? SIDES.flatMap((s) => [[ex + 0.035, 0, 0.03], [ex + 0.035, 0, tail - 0.05], [r0, y, pin - r0], [r0, y, pin + r0], [0.03, y + 0.12, pin]].map(([x, u, z]) => V(s * x, top + u, at.sled[0] + z))) : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MachpressGear = PlatePress | StrapSled;
export const MACHPRESS = { platepress, strapsled };
