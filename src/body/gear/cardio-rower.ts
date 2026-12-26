import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { V, levels, loft, plate, readout, screen, slot, wrap } from './cardio-parts';

/**
 * Гребной тренажёр с воздушным маховиком: seat — верх сиденья, plate — упор для стоп [высота и z под голеностопом, наклон к полу, °], foot — [голеностоп от середины, носок наружу, °],
 * fan — середина маховика [высота, z, радиус кожуха], port — откуда выходит цепь [высота, z], hold — середина хвата от середины рукояти, bend — на сколько ° её концы отведены к человеку, r — радиус,
 * strap — ремешок поверх стопы: z — где идут его края, вдоль стопы от голеностопа, line — точки каждого края [наружу от оси стопы, вверх от подошвы].
 * Рукоять — в bar: [высота, z], сиденье — tracks.seat, поворот маховика — tracks.fan: [cos, sin].
 */
export interface Rower {
  kind: 'rower'; seat: number; plate: [number, number, number]; foot: [number, number]; fan: [number, number, number]; port: [number, number]; hold: number; bend: number; r: number;
  strap: { z: [number, number]; line: [[number, number][], [number, number][]] };
}

const DEG = Math.PI / 180, TURN = Math.PI * 2;

export function rower(k: Kit, g: Rower) {
  const { group, box, beam, bar, tube, handle, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate');
  const [ya, za, ra] = g.fan, [yp, zp] = g.port, [yf, zf, tilt] = g.plate, top = g.seat - 0.095, tall = 0.066, rear = -0.88, nose = 0.56;

  // ---------- направляющая, задняя опора, рама под маховиком ----------
  box(group, F, 0.05, tall, nose - rear, 0, top - tall / 2, (nose + rear) / 2, 0.01);
  box(group, S, 0.03, 0.004, nose - rear - 0.03, 0, top + 0.001, (nose + rear) / 2, 0.0015);
  for (const s of SIDES) box(group, P, 0.003, 0.02, nose - rear - 0.04, s * 0.025, top - tall / 2, (nose + rear) / 2, 0.001);
  box(group, R, 0.056, tall + 0.008, 0.02, 0, top - tall / 2, rear - 0.004, 0.006);
  for (const z of [rear + 0.035, 0.115]) box(group, R, 0.034, 0.03, 0.022, 0, top + 0.014, z, 0.006); // упоры, за которые сиденье не съедет
  const leg = rear + 0.1;
  beam(group, F, [0, 0.05, leg - 0.03], [0, top - tall + 0.012, leg + 0.03], 0.05, 0.07, 0.014);
  const lowBar = top - tall / 2, base = 0.062, bend = zf + 0.42, front = za + 0.17;
  beam(group, F, [0, lowBar, nose - 0.04], [0, base, bend], 0.056, 0.062, 0.014);
  box(group, F, 0.056, 0.05, front - bend + 0.03, 0, base, (front + bend) / 2, 0.012);
  for (const [z, w] of [[leg - 0.03, 0.46], [front, 0.5]] as const) {
    box(group, F, w, 0.052, 0.06, 0, base, z, 0.014);
    for (const s of SIDES) box(group, R, 0.03, 0.056, 0.064, s * (w / 2 - 0.004), base, z, 0.014);
    levels(k, group, SIDES.map((s) => [s * (w / 2 - 0.05), z] as const), base - 0.026);
  }
  for (const s of SIDES) { // вилка, на которой держится ось маховика
    beam(group, F, [s * 0.088, base - 0.01, za - 0.09], [s * 0.088, ya, za], 0.012, 0.045, 0.004);
    beam(group, F, [s * 0.088, base - 0.01, za + 0.11], [s * 0.088, ya, za], 0.012, 0.045, 0.004);
    k.rod(group, F, 0.034, 0.02, s * 0.09, ya, za, 32);
    k.rod(group, S, 0.013, 0.012, s * 0.101, ya, za, 20);
  }
  for (const z of [za - 0.09, za + 0.11]) box(group, F, 0.19, 0.03, 0.045, 0, base, z, 0.008);

  // ---------- кожух: боковины с прорезями, по ободу — решётка, внутри вращаются лопасти ----------
  const half = 0.074;
  for (const s of SIDES) {
    const disc = new THREE.Shape();
    disc.absarc(za, ya, ra, 0, TURN, false);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TURN; disc.holes.push(slot(ya, za, ra * 0.36, ra * 0.83, a + 0.05, a + TURN / 20 - 0.05)); }
    plate(k, group, P, disc, 0.012, s * half, 0.003, 60);
    const rim = add(group, new THREE.TorusGeometry(ra - 0.002, 0.0065, 12, 90), F, s * (half + 0.001), ya, za);
    rim.rotation.y = Math.PI / 2;
    k.rod(group, F, ra * 0.3, 0.006, s * (half + 0.007), ya, za, 48);
  }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TURN; bar(group, P, [-half, ya + Math.cos(a) * (ra - 0.007), za + Math.sin(a) * (ra - 0.007)], [half, ya + Math.cos(a) * (ra - 0.007), za + Math.sin(a) * (ra - 0.007)], 0.0036, 6); }
  const fan = new THREE.Group();
  fan.position.set(0, ya, za);
  fan.userData.moving = true;
  group.add(fan);
  k.rod(fan, F, 0.07, 0.1, 0, 0, 0, 36);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TURN, c = Math.cos(a), s = Math.sin(a); beam(fan, S, [0, c * 0.06, s * 0.06], [0, c * ra * 0.82, s * ra * 0.82], 0.1, 0.004, 0.001); }

  // ---------- выход цепи и держатель экрана ----------
  const neck = V(0, yp - ya, zp - za).normalize(), mouth = V(0, yp, zp), inner = mouth.clone().addScaledVector(neck, -0.06);
  beam(group, F, inner.toArray() as unknown as P3, mouth.toArray() as unknown as P3, 0.05, 0.06, 0.012);
  k.rod(group, R, 0.016, 0.03, 0, yp + 0.017, zp - 0.008, 24); // ролики, между которыми идёт цепь
  k.rod(group, R, 0.016, 0.03, 0, yp - 0.019, zp - 0.008, 24);
  for (const s of SIDES) box(group, F, 0.005, 0.075, 0.04, s * 0.0185, yp, zp - 0.004, 0.002);
  const arm: P3[] = [[0, ya + ra - 0.02, za + 0.03], [0, ya + ra + 0.2, za + 0.06], [0, 1.0, za - 0.06], [0, 1.015, za - 0.12]];
  tube(group, F, arm, 0.0145, 0.1, 20);
  box(group, F, 0.06, 0.03, 0.09, 0, ya + ra, za + 0.03, 0.01);
  screen(k, group, [0, 1.02, za - 0.165], 0.19, 0.15, 14, readout('2:15', '20 гребков'));

  // ---------- упоры для стоп: каждый развёрнут вдоль своей стопы; в его осях x — от оси стопы, y — от подошвы к голени, z — к носку ----------
  const a = tilt * DEG, [apart, yaw] = g.foot, on = (l: number, d: number): [number, number] => [yf + l * Math.sin(a) + d * Math.cos(a), zf + l * Math.cos(a) - d * Math.sin(a)];
  for (const s of SIDES) {
    const slope = new THREE.Group(), o = new THREE.Group();
    slope.position.set(s * apart, yf, zf);
    slope.rotation.x = -a;
    o.rotation.y = s * yaw * DEG;
    group.add(slope.add(o));
    box(o, F, 0.114, 0.014, 0.272, 0, -0.013, 0.068, 0.005);
    box(o, R, 0.1, 0.007, 0.252, 0, -0.0035, 0.07, 0.003);
    for (let i = 0; i < 9; i++) box(o, R, 0.086, 0.003, 0.005, 0, 0, -0.035 + i * 0.025, 0.001);
    // чашка, в которую упирается пятка
    const cup = new THREE.Shape(), [r0, r1, zc, x0] = [0.0225, 0.0295, -0.034, s * 0.007];
    cup.moveTo(x0 - r1, -0.012);
    cup.lineTo(x0 - r1, -zc);
    cup.absarc(x0, -zc, r1, Math.PI, 0, true);
    cup.lineTo(x0 + r1, -0.012);
    cup.lineTo(x0 + r0, -0.012);
    cup.lineTo(x0 + r0, -zc);
    cup.absarc(x0, -zc, r0, 0, Math.PI, false);
    cup.lineTo(x0 - r0, -0.012);
    const wall = new THREE.ExtrudeGeometry(cup, { depth: 0.026, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 3, curveSegments: 24 });
    wall.rotateX(-Math.PI / 2); // вверх от упора, пятка — к минусу z
    add(o, wall, R, 0, -0.004, 0);
    // ремешок поверх стопы и пряжка снаружи
    const edge = 0.0565, [line0, line1] = g.strap.line.map((l) => ([[edge, -0.017], ...l, [-edge, -0.017]] as [number, number][]).map(([x, y]): [number, number] => [s * x, y]));
    add(o, wrap(line0, line1, ...g.strap.z), R);
    const zs = (g.strap.z[0] + g.strap.z[1]) / 2;
    box(o, S, 0.004, 0.02, g.strap.z[1] - g.strap.z[0] + 0.005, s * (edge + 0.003), 0.002, zs, 0.0015);
  }
  // поперечины под упорами и щёки, которыми они держатся за направляющую
  for (const l of [0.0, 0.14]) { const [y, z] = on(l, -0.034); bar(group, F, [-apart - 0.045, y, z], [apart + 0.045, y, z], 0.013, 20); }
  for (const s of SIDES) beam(group, F, [s * 0.036, ...on(-0.03, -0.04)], [s * 0.036, ...on(0.17, -0.04)], 0.014, 0.05, 0.004);

  // ---------- сиденье на роликах ----------
  const seat = new THREE.Group();
  seat.userData.moving = true;
  group.add(seat);
  const pad: [number, number, number, number][] = [[-0.118, 0.105, -0.008, 0.02], [-0.112, 0.128, -0.002, 0.034], [-0.095, 0.142, 0.001, 0.042], [-0.05, 0.148, 0, 0.044], [0, 0.146, -0.002, 0.043], [0.045, 0.14, -0.008, 0.041], [0.08, 0.128, -0.018, 0.036], [0.105, 0.11, -0.029, 0.028], [0.118, 0.088, -0.038, 0.014]];
  add(seat, loft(pad, 3.4, 40), mat('pad'), 0, g.seat, 0);
  box(seat, F, 0.17, 0.008, 0.17, 0, g.seat - 0.047, -0.01, 0.003);
  for (const s of SIDES) {
    box(seat, F, 0.006, 0.1, 0.17, s * 0.034, g.seat - 0.098, -0.01, 0.003);
    for (const e of SIDES) {
      k.rod(seat, R, 0.0165, 0.024, s * 0.014, top + 0.019, -0.01 + e * 0.062, 24); // едут по верху направляющей
      k.rod(seat, S, 0.007, 0.012, s * 0.039, top + 0.019, -0.01 + e * 0.062, 16);
    }
    k.rod(seat, R, 0.011, 0.016, s * 0.026, top - tall - 0.012, -0.01, 20); // прижимной ролик снизу
  }
  k.rod(seat, S, 0.005, 0.08, 0, top - tall - 0.012, -0.01, 14);

  // ---------- рукоять и цепь ----------
  const h = new THREE.Group(), slope = Math.tan(g.bend * DEG), end = g.hold + 0.062, pt = (x: number): P3 => [x, 0, -Math.max(0, Math.abs(x) - 0.05) * slope];
  h.userData.moving = true;
  group.add(h);
  tube(h, S, [pt(-end), pt(-0.05), pt(0.05), pt(end)], g.r * 0.8, 0.03, 22);
  for (const s of SIDES) { handle(h, pt(s * (g.hold - 0.062)), pt(s * (g.hold + 0.058)), g.r); bar(h, R, pt(s * (g.hold + 0.057)), pt(s * (end + 0.004)), g.r * 1.12, 26, g.r * 0.95); }
  bar(h, F, [-0.034, 0, 0], [0.034, 0, 0], g.r * 1.12, 28);
  box(h, F, 0.03, 0.022, 0.05, 0, 0, 0.026, 0.008);
  k.rod(h, S, 0.005, 0.034, 0, 0, 0.042, 14);
  const chain = k.cable(group, undefined, 0.0048), from = V(0, 0, 0), hole = V(0, yp, zp - 0.004);
  k.poses.push(({ bar: b, at }) => {
    if (!b) return;
    h.position.set(0, b[0], b[1]);
    from.set(0, b[0], b[1] + 0.046);
    h.rotation.x = Math.atan2(b[0] - hole.y, hole.z - b[1]) * 0.6; // рукоять чуть смотрит на выход цепи
    from.set(0, b[0] - Math.sin(h.rotation.x) * 0.046, b[1] + Math.cos(h.rotation.x) * 0.046);
    chain.set(from, hole);
    seat.position.z = at.seat[0];
    fan.rotation.x = -Math.atan2(at.fan[1], at.fan[0]);
  });
  k.reach.push(({ bar: b, at }) => [...(b ? SIDES.map((s) => V(s * (end + 0.01), b[0], b[1])) : []), V(0, g.seat, at.seat[0] - 0.12)]);
}
