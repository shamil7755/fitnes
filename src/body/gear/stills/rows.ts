import * as THREE from 'three';
import { clip, hands, leave } from '../cable';
import { loaded, PLATES, plateGeometry } from '../free';
import { SIDES, type Kit, type P3, type Sample } from '../kit';
import { station, type Seat } from '../machines';
import { latpull, tower, type LatPull } from '../pull';

// Снаряды неподвижных картинок: тяги и пуловеры.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WHEEL = 0.045;

/** Гири: сколько рукоять выше пола, когда гиря стоит, — KB. Гиря висит отвесно под рукой; only — только в одной руке. */
interface Bells { kind: 'rowbells'; only?: 'r' | 'l' }
const BALL = 0.099, DOWN = 0.158, FLAT = 0.09;
export const KB = DOWN + FLAT;
function rowbells(k: Kit, g: Bells) {
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.42 });
  const list = SIDES.filter((s) => !g.only || (g.only === 'r') === (s < 0)).map((s) => {
    const o = new THREE.Group(), S = k.mat('steel', s), P = k.mat('plate', s);
    o.userData.moving = true;
    k.group.add(o);
    // ядро со срезанным низом: на нём гиря стоит
    const prof: THREE.Vector2[] = [new THREE.Vector2(0.0001, -FLAT)];
    const a0 = Math.asin(-FLAT / BALL);
    for (let i = 0; i <= 30; i++) { const a = a0 + ((Math.PI / 2 - a0) * i) / 30; prof.push(new THREE.Vector2(Math.max(0.0001, BALL * Math.cos(a)), BALL * Math.sin(a))); }
    k.add(o, new THREE.LatheGeometry(prof, 56), P, 0, -DOWN, 0);
    // дужка: сходится к рукояти и расширяется к ядру
    const pts: P3[] = [[-0.056, -DOWN + 0.07, 0], [-0.077, -0.052, 0], [-0.062, 0, 0], [0.062, 0, 0], [0.077, -0.052, 0], [0.056, -DOWN + 0.07, 0]];
    k.tube(o, S, pts, 0.0165, 0.034, 24);
    return { s, o };
  });
  const x = V(0, 0, 0), y = V(0, 1, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  const put = (s: Sample) => { const h = hands(s); for (const { s: e, o } of list) { const { p, d } = h[e < 0 ? 0 : 1]; x.copy(d); y.set(0, 1, 0).addScaledVector(x, -x.y).normalize(); o.position.copy(p); o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y))); } };
  k.poses.push(put);
  k.reach.push((s) => hands(s).filter((_, i) => !g.only || (g.only === 'r') === (i === 0)).flatMap(({ p }) => [V(p.x - BALL, p.y - KB, p.z), V(p.x + BALL, p.y - KB, p.z), V(p.x, p.y - DOWN, p.z + BALL), V(p.x, p.y - DOWN, p.z - BALL)]));
}

/** Гриф, закреплённый одним концом на полу: x — сбоку от человека, y и z — шарнир. Угол — lever. */
interface Landmine { kind: 'rowmine'; x: number; y: number; z: number; plates: number[] }
function rowmine(k: Kit, g: Landmine) {
  const { box, bar, mat } = k, base = new THREE.Group(), F = mat('frame'), S = mat('steel'), R = mat('rubber');
  base.position.set(g.x, 0, g.z);
  k.group.add(base);
  box(base, F, 0.36, 0.016, 0.36, 0, 0.01, 0, 0.006);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) bar(base, S, [sx * 0.145, 0.016, sz * 0.145], [sx * 0.145, 0.026, sz * 0.145], 0.014, 16);
  for (const s of SIDES) box(base, F, 0.012, 0.09, 0.07, s * 0.048, 0.05, 0, 0.004);
  bar(base, S, [-0.062, g.y, 0], [0.062, g.y, 0], 0.011, 18);
  const o = new THREE.Group(), inner = 1.77, end = 2.2;
  o.position.set(0, g.y, 0);
  o.userData.moving = true;
  base.add(o);
  bar(o, F, [0, 0, -0.03], [0, 0, 0.26], 0.034, 32);
  bar(o, R, [0, 0, 0.26], [0, 0, 0.275], 0.036, 32);
  bar(o, S, [0, 0, 0.05], [0, 0, inner], 0.014, 28);
  bar(o, mat('knurl'), [0, 0, 1.2], [0, 0, inner - 0.03], 0.0144, 28);
  bar(o, S, [0, 0, inner], [0, 0, inner + 0.022], 0.037, 28);
  bar(o, S, [0, 0, inner + 0.022], [0, 0, end], 0.025, 28);
  let z = inner + 0.022;
  for (const kg of g.plates) { const [r, w] = PLATES[kg], p = k.add(o, plateGeometry(r, w), mat('plate'), 0, 0, z); p.rotation.y = -Math.PI / 2; z += w + 0.002; }
  bar(o, F, [0, 0, z], [0, 0, z + 0.028], 0.036, 30);
  k.poses.push(({ lever: a = 0.3 }) => { o.rotation.x = -a; });
  k.reach.push(({ lever: a = 0.3 }) => { const r = PLATES[g.plates[0]][0], at = (l: number, h: number) => V(g.x, g.y + l * Math.sin(a) + h * Math.cos(a), g.z + l * Math.cos(a) - h * Math.sin(a)); return [at(end, 0), at(1.85, r), at(1.85, -r), at(1.85, 0).setX(g.x - r), at(1.85, 0).setX(g.x + r)]; });
}

/** Верхний блок с широкой рукоятью, на которой два параллельных хвата: half — от середины до каждого. */
interface Neutral extends Omit<LatPull, 'kind' | 'bend'> { kind: 'rowneutral'; half: number }
function rowneutral(k: Kit, g: Neutral) {
  // готовый тренажёр без своего грифа и последнего троса
  const root = new THREE.Group(), poses: Kit['poses'] = [], { bar, tube, box, mat } = k, S = mat('steel');
  k.group.add(root);
  latpull({ ...k, group: root, poses, reach: [] } as Kit, { ...g, kind: 'latpull', bend: [0.35, 16] });
  const last = root.children.filter((c) => c.userData.live).at(-1);
  for (const c of [...root.children]) if (c.userData.moving || c === last) c.removeFromParent();
  const h = new THREE.Group(), up = 0.085, w = g.half + 0.05;
  h.userData.moving = true;
  k.group.add(h);
  bar(h, S, [-w, up, 0], [w, up, 0], 0.0145, 28);
  for (const s of SIDES) {
    bar(h, mat('rubber'), [s * w, up, 0], [s * (w + 0.012), up, 0], 0.019, 24);
    bar(h, mat('rubber'), [s * g.half, 0, -0.058], [s * g.half, 0, 0.058], g.r, 28);
    for (const e of SIDES) bar(h, S, [s * g.half, 0, e * 0.058], [s * g.half, 0, e * 0.07], g.r * 1.2, 24);
    tube(h, S, [[s * g.half, 0, -0.065], [s * g.half, 0.05, -0.065], [s * g.half, up, -0.03], [s * g.half, up, 0.03], [s * g.half, 0.05, 0.065], [s * g.half, 0, 0.065]], 0.0075, 0.03, 14);
  }
  bar(h, S, [-0.024, up, 0], [0.024, up, 0], 0.0195, 28);
  box(h, S, 0.012, 0.05, 0.026, 0, up + 0.034, 0, 0.004);
  clip(k, h, up + 0.052);
  const [yp, zp] = g.pulley, wheel = V(0, yp, zp + WHEEL), line = k.cable(k.group), x = V(1, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  k.poses.push((s) => {
    if (!s.grip) return;
    const [a, b] = hands(s);
    h.position.copy(a.p).add(b.p).multiplyScalar(0.5);
    z.copy(a.d).add(b.d).setX(0).normalize();
    y.set(0, yp, zp).sub(h.position).setX(0);
    y.addScaledVector(z, -y.dot(z)).normalize();
    h.quaternion.setFromRotationMatrix(m.makeBasis(x.crossVectors(y, z), y, z));
    const end = h.position.clone().addScaledVector(y, 0.2), from = leave(wheel, end, WHEEL, -1);
    line.set(from, end);
    poses.forEach((f) => f({ ...s, bar: [yp - from.distanceTo(end), zp] }));
  });
  k.reach.push((s) => hands(s).map(({ p }) => p.clone().setX(p.x * 1.2)));
}

/** Тяга сидя с упором в грудь: seat — верх сиденья, pad — [середина по высоте, z её лица, высота], hand — рукоять [высота, z], half — от середины, axle — ось подвешенных рычагов [высота, z]. */
interface RowSeat { kind: 'rowseat'; seat: number; pad: [number, number, number]; half: number; hand: [number, number]; axle: [number, number]; r: number }
function rowseat(k: Kit, g: RowSeat) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [ya, za] = g.axle, [yh, zh] = g.hand, [yp, zp, high] = g.pad, th = 0.075, z1 = za + 0.42, yt = ya + 0.16, rear = -0.24;
  const t = tower(k, { z1, yt, nose: za - 0.06, count: 15, picked: 7 });
  t.lift(0.24);
  // сиденье
  box(group, mat('pad'), 0.36, th, 0.36, 0, g.seat - th / 2, -0.04, 0.028);
  box(group, F, 0.27, 0.012, 0.27, 0, g.seat - th - 0.006, -0.04, 0.004);
  box(group, S, 0.055, g.seat - th - 0.06, 0.055, 0, (g.seat - th) / 2 + 0.02, -0.04, 0.006);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, -0.04);
  knob(group, [-0.036, 0.2, -0.04], [-0.075, 0.2, -0.04], 0.024);
  // подушка под грудь на стойке между ног
  const zc = zp + 0.195;
  beam(group, mat('pad'), [0, yp - high / 2, zp + 0.0325], [0, yp + high / 2, zp + 0.0325], 0.24, 0.065, 0.026);
  box(group, F, 0.17, high - 0.06, 0.012, 0, yp, zp + 0.071, 0.004);
  box(group, F, 0.07, yp + 0.05, 0.07, 0, (yp + 0.05) / 2, zc);
  box(group, R, 0.076, 0.014, 0.076, 0, yp + 0.056, zc, 0.006);
  box(group, S, 0.05, 0.05, zc - zp - 0.07, 0, yp, (zp + 0.07 + zc) / 2, 0.006);
  knob(group, [0.035, yp, zc], [0.075, yp, zc], 0.022);
  // рама на полу
  box(group, F, 0.07, 0.05, z1 - rear, 0, 0.034, (z1 + rear) / 2);
  for (const [z, w] of [[rear, 0.62], [z1, 0.66]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // ось под балкой, на ней два рычага; наверху — сектор, на который наматывается трос
  const xl = g.half + 0.13;
  bar(group, S, [-xl - 0.03, ya, za], [xl + 0.03, ya, za], 0.017, 28);
  box(group, F, 0.1, 0.17, 0.1, 0, ya + 0.06, za, 0.01);
  const cam = 0.1;
  bar(group, F, [0.075, ya, za], [0.095, ya, za], cam, 48);
  bar(group, R, [0.079, ya, za], [0.091, ya, za], cam + 0.002, 48);
  k.pulley(group, [0.085, ya + cam - 0.045, z1 - 0.09], 'x', 0.045);
  k.still(group, [0.085, ya + cam, za], [0.085, ya + cam, z1 - 0.09]);
  k.still(group, [0, t.yw + 0.045, t.zs - 0.045], [0, t.yw + 0.045, z1 - 0.045]);
  k.pulley(group, [0, t.yw, z1 - 0.045], 'x', 0.045);
  for (const s of SIDES) box(group, F, 0.005, 0.095, 0.036, s * 0.0165, t.yw - 0.03, z1 - 0.045, 0.002);
  for (const s of SIDES) {
    const Fs = mat('frame', s), top: P3 = [s * xl, ya, za], low: P3 = [s * xl, yh + 0.02, zh + 0.1];
    bar(group, Fs, [s * (xl - 0.034), ya, za], [s * (xl + 0.034), ya, za], 0.036, 32);
    beam(group, Fs, top, low, 0.04, 0.05);
    // от рычага к рукояти: скоба, ручка стоит отвесно
    const n = 0.36, at = (d: number, z = 0): P3 => [s * g.half, yh - d, zh - d * n + z];
    tube(group, mat('steel', s), [[s * xl, yh + 0.04, zh + 0.105], [s * xl, yh + 0.095, zh + 0.03], at(-0.095, 0), at(0.095, 0), [s * xl, yh - 0.095, zh + 0.03], [s * xl, yh + 0.0, zh + 0.105]], 0.0115, 0.035, 18);
    handle(group, at(-0.066), at(0.066), g.r, s);
  }
}

/** Рычажная тяга сверху: roller — валики над бёдрами, hand — рукоять [высота, z], half — от середины, tilt — её наклон наружу вниз, °, axle — оси рычагов впереди, plates — блины за осями. */
interface RowLever { kind: 'rowlever'; seat: number; roller: [number, number]; half: number; tilt: number; hand: [number, number]; axle: [number, number]; r: number; plates: number[] }
function rowlever(k: Kit, g: RowLever) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), [yr, zr] = g.roller, [ya, za] = g.axle, [yh, zh] = g.hand, th = 0.075, zs = -0.03, back = -0.2;
  box(group, mat('pad'), 0.36, th, 0.34, 0, g.seat - th / 2, zs, 0.028);
  box(group, F, 0.27, 0.012, 0.26, 0, g.seat - th - 0.006, zs, 0.004);
  box(group, F, 0.075, g.seat - th - 0.05, 0.075, 0, (g.seat - th) / 2 + 0.02, zs);
  box(group, F, 0.07, yr - 0.02, 0.07, 0, yr / 2, zr + 0.03);
  box(group, F, 0.09, 0.07, 0.09, 0, yr, zr + 0.03, 0.01);
  knob(group, [0, yr - 0.09, zr + 0.065], [0, yr - 0.09, zr + 0.1], 0.024);
  bar(group, S, [-0.3, yr, zr], [0.3, yr, zr], 0.013, 24);
  for (const s of SIDES) bar(group, mat('pad'), [s * 0.065, yr, zr], [s * 0.285, yr, zr], 0.048, 40);
  // стойка впереди: две колонны на поперечине, наверху — ось обоих рычагов
  const xp = 0.2, xl = g.half + 0.13, far = za + 0.42;
  box(group, F, 0.07, 0.05, za - back, 0, 0.034, (za + back) / 2);
  box(group, F, 0.56, 0.055, 0.07, 0, 0.034, back);
  feet(group, [[-0.275, 0, back], [0.275, 0, back]], 0.05, 0.082);
  box(group, F, 0.8, 0.055, 0.07, 0, 0.034, za);
  for (const s of SIDES) {
    box(group, F, 0.07, ya + 0.06, 0.07, s * xp, (ya + 0.06) / 2, za);
    box(group, F, 0.06, 0.055, far - za, s * xp, 0.034, (far + za) / 2);
    feet(group, [[s * xp, 0, far]], 0.072, 0.05); feet(group, [[s * 0.395, 0, za]], 0.05, 0.082);
    beam(group, F, [s * xp, 0.06, far - 0.06], [s * xp, 0.62, za + 0.02], 0.045, 0.045);
  }
  for (const y of [0.55, ya - 0.18]) box(group, F, xp * 2, 0.06, 0.05, 0, y, za);
  bar(group, S, [-xl - 0.036, ya, za], [xl + 0.036, ya, za], 0.018, 28);
  const d = V(0, yh - ya, zh - za), t = g.tilt * Math.PI / 180, dir = d.clone().normalize(), a = Math.atan2(-dir.y, -dir.z), peg = V(0, ya + 0.33 * Math.sin(a + 0.12), za + 0.33 * Math.cos(a + 0.12));
  for (const s of SIDES) {
    const Fs = mat('frame', s), on = (x: number): P3 => [s * x, yh - (x - g.half) * Math.tan(t), zh], e = on(xl);
    bar(group, Fs, [s * (xl - 0.034), ya, za], [s * (xl + 0.034), ya, za], 0.04, 32);
    // рычаг от ступицы к рукояти, рукоять повёрнута внутрь; за осью — плечо с блинами
    beam(group, Fs, [s * xl, ya, za], [e[0], e[1] - dir.y * 0.06, e[2] - dir.z * 0.06], 0.045, 0.055);
    tube(group, mat('steel', s), [[e[0], e[1] - dir.y * 0.09, e[2] - dir.z * 0.09], e, on(g.half - 0.085)], 0.0125, 0.035, 20);
    handle(group, on(g.half - 0.078), on(g.half + 0.07), g.r, s);
    beam(group, Fs, [s * xl, ya, za], [s * xl, peg.y, peg.z], 0.045, 0.055);
  }
  const pegs = new THREE.Group();
  pegs.position.copy(peg);
  group.add(pegs);
  loaded({ ...k, poses: [], reach: [] } as Kit, pegs, g.plates, xl + 0.024, 0.17);
  k.reach.push(() => SIDES.flatMap((s) => [V(s * (xl + 0.22), peg.y + 0.2, peg.z), V(s * (xl + 0.22), peg.y, peg.z + 0.2)]));
}

/** Пуловер: axle — ось рычагов у плеч [высота, z], elbow — локоть [от середины, высота, z], dir — куда смотрит плечо [y, z], hand — перекладина под кистями [высота, z]. */
interface RowPullover { kind: 'rowpullover'; seat: Seat; axle: [number, number]; elbow: [number, number, number]; dir: [number, number]; hand: [number, number]; r: number }
function rowpullover(k: Kit, g: RowPullover) {
  const { group, box, bar, beam, tube, feet, mat } = k, F = mat('frame'), S = mat('steel'), [ya, za] = g.axle, yb = ya + 0.42, base = station(k, g.seat, { beam: yb, nose: g.seat.z - 0.24, count: 15, picked: 7 }), xh = 0.37, xp = 0.45;
  const [xe, ye, ze] = g.elbow, d = V(0, g.dir[0], g.dir[1]).normalize(), n = V(0, -d.z, d.y), [yh, zh] = g.hand;
  base.pack.lift(0.2);
  for (const s of SIDES) {
    const Fs = mat('frame', s), Ss = mat('steel', s), Rs = mat('rubber', s);
    // стойка сбоку от сиденья с подшипником
    box(group, Fs, 0.06, ya + 0.05, 0.07, s * xp, (ya + 0.05) / 2, za);
    box(group, Rs, 0.066, 0.014, 0.076, s * xp, ya + 0.056, za, 0.006);
    box(group, Fs, 0.06, 0.055, 0.62, s * xp, 0.034, za);
    feet(group, [[s * xp, 0, za - 0.305], [s * xp, 0, za + 0.305]], 0.072, 0.05, s);
    beam(group, Fs, [s * xp, 0.05, za + 0.25], [s * xp, 0.42, za + 0.02], 0.04, 0.045);
    bar(group, Ss, [s * (xh - 0.03), ya, za], [s * (xp + 0.045), ya, za], 0.017, 26);
    bar(group, Fs, [s * (xh - 0.026), ya, za], [s * (xh + 0.026), ya, za], 0.05, 40);
    // рычаг вдоль плеча; подушка под локтем стоит на нём
    const mid = V(0, ye, ze).addScaledVector(d, -0.035).addScaledVector(n, 0.057), at = (x: number, l: number, h = 0): P3 => { const p = mid.clone().addScaledVector(d, l).addScaledVector(n, h); return [s * x, p.y, p.z]; };
    beam(group, Fs, [s * xh, ya, za], at(xh, 0.02, 0.045), 0.04, 0.05);
    beam(group, mat('pad', s), at(xe, -0.075, 0.03), at(xe, 0.075, 0.03), 0.13, 0.055, 0.022);
    beam(group, Fs, at(xe - 0.045, 0, 0.066), at(xh, 0, 0.066), 0.05, 0.014, 0.004);
    // от конца рычага вверх к перекладине
    tube(group, mat('steel'), [at(xh, 0.0, 0.05), at(xh, 0.075, 0.05), [s * xh, yh - 0.02, zh + 0.02], [s * (xh - 0.03), yh, zh], [s * 0.02, yh, zh]], 0.0145, 0.05, 22);
    bar(group, mat('rubber'), [s * 0.06, yh, zh], [s * 0.2, yh, zh], g.r + 0.001, 28);
    // трос: от ступицы назад к ролику у башни
    k.pulley(group, [s * (xh - 0.055), ya, base.zs], 'x', 0.05);
    bar(group, Fs, [s * (xh - 0.09), ya, za], [s * (xh - 0.07), ya, za], 0.05, 40);
    bar(group, S, [s * (xh - 0.075), ya, za], [s * xh, ya, za], 0.017, 20);
    k.still(group, [s * (xh - 0.08), ya + 0.05, za], [s * (xh - 0.055), ya + 0.05, base.zs], s);
    k.still(group, [s * (xh - 0.055), ya, base.zs - 0.05], [s * 0.05, base.yoke + 0.2, base.zs], s);
  }
  // поперечины связывают стойки с рамой
  box(group, F, xp * 2, 0.05, 0.06, 0, 0.034, za);
  box(group, F, (xh - 0.03) * 2, 0.05, 0.05, 0, ya, base.zs);
}

export const GEAR = { rowbells, rowmine, rowneutral, rowseat, rowlever, rowpullover };
