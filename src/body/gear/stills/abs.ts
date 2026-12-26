import * as THREE from 'three';
import { column, cuff, leave, type Column, type Cuff } from '../cable';
import { PLATES, SHAFT, barbell, plateGeometry } from '../free';
import { SIDES, type Kit, type P3, type Sample } from '../kit';

// Снаряды для неподвижных картинок пресса. Позы не меняются, поэтому почти всё стоит сразу на месте: числа считает scripts/moves/still-abs.mjs.

type Q4 = [number, number, number, number];
type N3 = [number, number, number];
/** Мяч: at — середина, r — радиус. soft — большой гимнастический (кольца по бокам), иначе медбол со швами. */
interface Ball { kind: 'absball'; at: N3; r: number; soft?: boolean }
/** Штанга в любом положении: середина и поворот. */
interface Bar { kind: 'absbar'; at: N3; q: Q4; plates: number[] }
/** Гиря: at — середина рукояти, along — её направление, down — куда висит шар. */
interface Kettle { kind: 'abskettle'; at: N3; along: N3; down: N3; r: number }
/** Скамья с рукоятями за головой: подушка проходит через (0, top, z) с наклоном tilt к полу (голова выше); up и low — её длина от этой точки к голове и к ногам; grip — [за край подушки, над ней, полширины, радиус]. */
interface Pad { kind: 'abspad'; top: number; z: number; tilt: number; up: number; low: number; width: number; thick: number; grip: [number, number, number, number] }
/** Стойка с подлокотниками: back — z лицевой стороны спинки, seat — её высота [от, до]; arm — [верх подлокотника, z от, z до, x], grip — [x, y середины, z], r — радиус рукояти. */
interface Chair { kind: 'abschair'; back: number; high: [number, number]; arm: [number, number, number, number]; grip: N3; r: number }
/** Блин с двумя вырезами-рукоятями: at — середина, along — ось через рукояти, up — ось рукояти; half — рукоять от середины, r — её радиус. */
interface GripPlate { kind: 'absplate'; at: N3; along: N3; up: N3; half: number; r: number }
/** Гриф, закреплённый одним концом в шарнире на полу: from — шарнир, to — свободный конец, plate — на сколько блин не доходит до конца. */
interface Mine { kind: 'absmine'; from: N3; to: N3; plate: number }
/** Петли: anchor — где закреплены, ends — рукояти [середина, направление] справа и слева, r — радиус рукояти; beam — рисовать балку, к которой они подвешены. */
interface Loops { kind: 'absloops'; anchor: N3; ends: { at: N3; along: N3 }[]; r: number; beam?: boolean }
/** Блочная стойка, повёрнутая как угодно: at — [x, z, поворот °], ролик смотрит вдоль повёрнутой оси z. to — середина рукояти, along — её направление, half — полдлины. */
interface Block { kind: 'absblock'; at: N3; pulley: number; to: N3; along: N3; half: number; r: number }
/** Манжета на второй ноге с тросом к тому же ролику wheel. */
interface Second { kind: 'abscuff'; cuff: Cuff; r: number; wheel: N3; track: number[] }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), of = (p: N3) => V(...p), arr = (v: THREE.Vector3) => v.toArray() as unknown as P3;
const LINE = 0.062, WHEEL = 0.045;

function ball(k: Kit, g: Ball) {
  const o = new THREE.Group();
  o.position.set(...g.at);
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 56, 40), k.mat(g.soft ? 'frame' : 'plate'));
  const ring = (at: number, w: number, axis: 'x' | 'y' | 'z', m: 'rubber' | 'frame') => { // тонкий поясок на шаре
    const r = Math.sqrt(Math.max(0, g.r ** 2 - at ** 2)), t = k.add(o, new THREE.TorusGeometry(r - w * 0.55, w, 10, 72), k.mat(m));
    if (axis === 'x') { t.rotation.y = Math.PI / 2; t.position.x = at; } else if (axis === 'y') { t.rotation.x = Math.PI / 2; t.position.y = at; } else t.position.z = at;
  };
  if (g.soft) for (const e of [-0.78, -0.62, -0.46, 0.46, 0.62, 0.78]) ring(e * g.r, 0.0042, 'x', 'rubber');
  else { ring(0, 0.0035, 'x', 'rubber'); ring(0, 0.0035, 'y', 'rubber'); for (const e of [-0.62, 0.62]) ring(e * g.r, 0.003, 'z', 'rubber'); }
}

function bar(k: Kit, g: Bar) {
  const o = new THREE.Group(), poses: Kit['poses'] = [], put = (s: Sample) => poses.forEach((f) => f({ ...s, bar: [0, 0, 0] }));
  o.position.set(...g.at); o.quaternion.set(...g.q);
  k.group.add(o);
  barbell({ ...k, group: o, poses, reach: [] }, { kind: 'barbell', plates: g.plates });
  o.children.forEach((c) => { c.userData.moving = false; });
  put({ at: {} });
}

function kettle(k: Kit, g: Kettle) {
  const o = new THREE.Group(), x = of(g.along).normalize(), y = of(g.down).negate();
  y.addScaledVector(x, -y.dot(x)).normalize();
  o.position.set(...g.at);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  k.group.add(o);
  const R = 0.092, c = -0.118, S = k.mat('steel');
  k.add(o, new THREE.SphereGeometry(R, 48, 32), k.mat('plate'), 0, c - 0.012, 0);
  k.bar(o, k.mat('plate'), [0, c - 0.012 - R + 0.012, 0], [0, c - 0.012 - R - 0.004, 0], 0.056, 40);
  // дужка: прямая рукоять, плавно сходящая к шару
  k.tube(o, S, [[-0.058, c + 0.045, 0], [-0.075, -0.03, 0], [-0.058, 0, 0], [0.058, 0, 0], [0.075, -0.03, 0], [0.058, c + 0.045, 0]], g.r, 0.032, 22);
}

function pad(k: Kit, g: Pad) {
  const { group, box, beam, feet, mat } = k, F = mat('frame'), a = g.tilt * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
  // точка подушки: along — к голове, deep — вглубь
  const on = (along: number, deep: number, x = 0): P3 => [x, g.top + along * s - deep * c, g.z - along * c - deep * s], deep = g.thick + 0.045;
  beam(group, mat('pad'), on(-g.low, g.thick / 2), on(g.up, g.thick / 2), g.width, g.thick, 0.024);
  beam(group, F, on(-g.low + 0.03, g.thick + 0.006), on(g.up - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  beam(group, F, on(-g.low + 0.02, deep), on(g.up + 0.02, deep), 0.06, 0.06);
  const y = 0.045, ends = [on(-g.low + 0.16, deep), on(g.up - 0.2, deep)];
  for (const p of ends) { box(group, F, 0.06, p[1] - 0.03, 0.07, 0, p[1] / 2, p[2]); box(group, F, 0.5, 0.05, 0.06, 0, 0.032, p[2]); feet(group, [[-0.245, 0, p[2]], [0.245, 0, p[2]]], 0.045, 0.07); }
  box(group, F, 0.05, 0.04, Math.abs(ends[0][2] - ends[1][2]), 0, y - 0.01, (ends[0][2] + ends[1][2]) / 2);
  if (g.tilt > 8) { const m = on((g.up - g.low) / 2, deep); beam(group, F, [0, y, m[2] + 0.12], m, 0.05, 0.04); }
  // рукояти: труба огибает край подушки и поднимается за головой
  const [over, lift, half, r] = g.grip, S = mat('steel');
  k.tube(group, S, [on(g.up - 0.12, deep, half + 0.085), on(g.up + over, deep * 0.6, half + 0.085), on(g.up + over, -lift, half + 0.085), on(g.up + over, -lift, 0), on(g.up + over, -lift, -half - 0.085), on(g.up + over, deep * 0.6, -half - 0.085), on(g.up - 0.12, deep, -half - 0.085)], r * 0.86, 0.045, 20);
  k.bar(group, F, on(g.up - 0.1, deep, -half - 0.09), on(g.up - 0.1, deep, half + 0.09), 0.022);
  for (const e of SIDES) k.handle(group, on(g.up + over, -lift, e * (half - 0.058)), on(g.up + over, -lift, e * (half + 0.058)), r);
}

function chair(k: Kit, g: Chair) {
  const { group, box, beam, feet, mat } = k, zp = g.back - 0.06 - 0.06, [y0, y1] = g.high, x = 0.31, [ya, z0, z1, xa] = g.arm;
  k.box(group, mat('pad'), 0.3, y1 - y0, 0.06, 0, (y0 + y1) / 2, g.back - 0.03, 0.024);
  box(group, mat('frame'), 0.24, y1 - y0 - 0.06, 0.014, 0, (y0 + y1) / 2, g.back - 0.066, 0.004);
  for (const s of SIDES) {
    const F = mat('frame', s);
    box(group, F, 0.07, y1 + 0.02, 0.07, s * x, (y1 + 0.02) / 2, zp);
    box(group, mat('rubber', s), 0.076, 0.02, 0.076, s * x, y1 + 0.025, zp, 0.008);
    box(group, F, 0.07, 0.055, 1.02, s * x, 0.034, zp + 0.26);
    feet(group, [[s * x, 0, zp - 0.245], [s * x, 0, zp + 0.765]], 0.084, 0.05, s);
    beam(group, F, [s * x, 0.055, zp + 0.42], [s * x, 0.5, zp + 0.02], 0.04, 0.045);
    // подлокотник на кронштейне и рукоять перед ним
    box(group, mat('pad', s), 0.12, 0.05, z1 - z0, s * xa, ya - 0.025, (z0 + z1) / 2, 0.02);
    beam(group, F, [s * xa, ya - 0.075, zp], [s * xa, ya - 0.075, z1 + 0.02], 0.05, 0.045);
    beam(group, F, [s * x, ya - 0.34, zp + 0.02], [s * xa, ya - 0.09, z1 - 0.1], 0.036, 0.04);
    if (Math.abs(xa - x) > 0.04) box(group, F, Math.abs(xa - x) + 0.07, 0.05, 0.06, s * (xa + x) / 2, ya - 0.075, zp);
    k.tube(group, mat('steel', s), [[s * xa, ya - 0.075, z1], [s * g.grip[0], ya - 0.075, g.grip[2]], [s * g.grip[0], g.grip[1] + 0.07, g.grip[2]]], g.r * 0.86, 0.04, 20);
    k.handle(group, [s * g.grip[0], g.grip[1] - 0.055, g.grip[2]], [s * g.grip[0], g.grip[1] + 0.06, g.grip[2]], g.r, s);
  }
  for (const y of [y0 + 0.08, y1 - 0.08, 0.3]) box(group, mat('frame'), x * 2, 0.06, 0.05, 0, y, zp);
  box(group, mat('frame'), x * 2, 0.05, 0.06, 0, 0.034, zp);
}

function gripplate(k: Kit, g: GripPlate) {
  const o = new THREE.Group(), x = of(g.along).normalize(), y = of(g.up);
  y.addScaledVector(x, -y.dot(x)).normalize();
  o.position.set(...g.at);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  k.group.add(o);
  // обод: круг со срезанными боками, за ним два выреза, дальше — сплошная середина
  const P = k.mat('plate'), h = g.half, R = h + 0.012, w = 0.03, rim = new THREE.Shape(), n = 64;
  const edge = (r: number, flat: number) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return new THREE.Vector2(Math.max(-flat, Math.min(flat, r * Math.cos(t))), r * Math.sin(t)); });
  rim.setFromPoints(edge(R, h - 0.055));
  rim.holes.push(new THREE.Path().absarc(0, 0, SHAFT.sleeveR, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(rim, { depth: w - 0.01, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3, curveSegments: 24 });
  geo.translate(0, 0, -(w - 0.01) / 2);
  k.add(o, geo, P);
  for (const s of SIDES) k.tube(o, P, [[s * (h - 0.075), 0.125, 0], [s * (h - 0.02), 0.115, 0], [s * h, 0.075, 0], [s * h, -0.075, 0], [s * (h - 0.02), -0.115, 0], [s * (h - 0.075), -0.125, 0]], g.r, 0.05, 20);
  for (const s of SIDES) { const t = k.add(o, new THREE.TorusGeometry(0.052, 0.004, 10, 48), k.mat('steel')); t.position.z = s * (w / 2); }
}

function mine(k: Kit, g: Mine) {
  const a = of(g.from), b = of(g.to), d = b.clone().sub(a).normalize(), at = (t: number) => arr(b.clone().addScaledVector(d, -t)), S = k.mat('steel');
  const y = Math.min(0.03, a.y);
  k.box(k.group, k.mat('frame'), 0.3, 0.03, 0.3, a.x, y / 2 + 0.002, a.z);
  k.box(k.group, k.mat('frame'), 0.09, a.y + 0.03, 0.09, a.x, (a.y + 0.03) / 2, a.z);
  k.bar(k.group, k.mat('frame'), a.clone().addScaledVector(d, -0.09), a.clone().addScaledVector(d, 0.14), 0.034, 28);
  k.bar(k.group, S, a.clone().addScaledVector(d, 0.02), at(0.24), SHAFT.r);
  k.bar(k.group, S, at(0.262), at(0.24), 0.037);
  k.bar(k.group, S, at(0.24), at(0), SHAFT.sleeveR);
  const [R, w] = PLATES[10], disc = k.add(k.group, plateGeometry(R, w), k.mat('plate'));
  disc.position.copy(b).addScaledVector(d, -g.plate - w);
  disc.quaternion.setFromUnitVectors(V(1, 0, 0), d);
}

function loops(k: Kit, g: Loops) {
  const A = of(g.anchor), C = k.mat('cord'), S = k.mat('steel'), R = k.mat('rubber');
  if (g.beam) {
    const y = A.y + 0.05, x = 0.62;
    for (const s of SIDES) { const F = k.mat('frame', s); k.box(k.group, F, 0.07, y + 0.04, 0.07, s * x, (y + 0.04) / 2, A.z); k.box(k.group, F, 0.07, 0.055, 0.9, s * x, 0.034, A.z); k.feet(k.group, [[s * x, 0, A.z - 0.44], [s * x, 0, A.z + 0.44]], 0.084, 0.05, s); k.beam(k.group, F, [s * x, 0.05, A.z - 0.36], [s * x, 0.42, A.z - 0.02], 0.04, 0.045); }
    k.box(k.group, k.mat('frame'), x * 2 + 0.07, 0.08, 0.07, 0, y, A.z);
  }
  const mid = g.ends.reduce((s, e) => s.add(of(e.at)), V(0, 0, 0)).multiplyScalar(1 / g.ends.length), d = mid.sub(A).normalize(), knot = A.clone().addScaledVector(d, 0.34);
  k.bar(k.group, C, A, knot, 0.012, 14);
  k.bar(k.group, S, A.clone().addScaledVector(d, -0.01), A.clone().addScaledVector(d, 0.05), 0.017, 18);
  k.bar(k.group, S, knot.clone().addScaledVector(d, -0.03), knot.clone().addScaledVector(d, 0.02), 0.019, 18);
  for (const e of g.ends) {
    const p = of(e.at), x = of(e.along).normalize(), to = knot.clone().sub(p);
    to.addScaledVector(x, -to.dot(x)).normalize();
    const top = p.clone().addScaledVector(to, 0.2), near = [-1, 1].map((s) => p.clone().addScaledVector(x, s * 0.068));
    k.handle(k.group, arr(p.clone().addScaledVector(x, -0.06)), arr(p.clone().addScaledVector(x, 0.06)), g.r);
    k.bar(k.group, S, near[0], near[1], g.r * 0.5, 14);
    for (const n of near) k.bar(k.group, C, n, top, 0.006, 12);
    k.bar(k.group, C, top, knot, 0.0095, 14);
    k.bar(k.group, R, top.clone().addScaledVector(to, -0.012), top.clone().addScaledVector(to, 0.02), 0.014, 16);
  }
}

function block(k: Kit, g: Block) {
  const inner = new THREE.Group(), poses: Kit['poses'] = [], [x, z, turn] = g.at;
  inner.position.set(x, 0, z); inner.rotation.y = turn * Math.PI / 180;
  k.group.add(inner);
  inner.updateMatrix();
  const wheelL = V(0, g.pulley, LINE + WHEEL), back = inner.matrix.clone().invert(), wheel = wheelL.clone().applyMatrix4(inner.matrix), S = k.mat('steel');
  // рукоять поперёк троса, скоба смотрит на ролик
  const ax = of(g.along).normalize(), p = of(g.to), y = wheel.clone().sub(p);
  y.addScaledVector(ax, -y.dot(ax)).normalize();
  const hand = new THREE.Group(), h = g.half;
  hand.position.copy(p);
  hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, y, ax.clone().cross(y)));
  k.group.add(hand);
  k.handle(hand, [-h, 0, 0], [h, 0, 0], g.r);
  k.tube(hand, S, [[-h - 0.014, -0.006, 0], [-h - 0.014, 0.085, 0], [0, 0.205, 0], [h + 0.014, 0.085, 0], [h + 0.014, -0.006, 0]], 0.0052, 0.03, 12);
  k.bar(hand, S, [-h - 0.018, 0, 0], [h + 0.018, 0, 0], 0.0062, 14);
  k.tube(hand, S, [[0, 0.189, 0.012], [0, 0.189, -0.012], [0, 0.237, -0.012], [0, 0.237, 0.012], [0, 0.189, 0.012]], 0.0036, 0.011, 10);
  k.add(hand, new THREE.SphereGeometry(0.0155, 20, 14), k.mat('rubber'), 0, 0.255, 0);
  const end = p.clone().addScaledVector(y, 0.262).applyMatrix4(back), long = Math.sqrt(Math.max(0, end.distanceToSquared(wheelL) - WHEEL ** 2));
  column({ ...k, group: inner, poses, reach: [] }, { kind: 'column', z: 0, pulley: g.pulley, face: 1, hold: 'bar', width: 0.4, r: g.r, rope: long - 0.3 } as Column);
  const bar0 = inner.children.find((c) => c.userData.moving)!;
  bar0.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  bar0.removeFromParent();
  // стойка ждёт середину прямой рукояти: карабин той на 11,5 см ближе к ролику
  const up = wheelL.clone().sub(end).setX(0).normalize(), c = end.clone().addScaledVector(up, -0.115), q = new THREE.Quaternion();
  poses.forEach((f) => f({ at: {}, grip: { p: c, q }, gripL: { p: V(-c.x, c.y, c.z), q } }));
}

function second(k: Kit, g: Second) {
  const w = of(g.wheel), line = k.cable(k.group), poses: Kit['poses'] = [];
  cuff({ ...k, poses, reach: [] }, g.cuff, g.r, w, (to) => line.set(leave(w, to, WHEEL, -1), to));
  k.poses.push((s) => poses.forEach((f) => f({ ...s, at: { ...s.at, cuff: g.track } })));
}

export const GEAR = { absball: ball, absbar: bar, abskettle: kettle, abspad: pad, abschair: chair, absplate: gripplate, absmine: mine, absloops: loops, absblock: block, abscuff: second };
