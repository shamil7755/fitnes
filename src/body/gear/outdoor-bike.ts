import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { V, loft } from './cardio-parts';

/**
 * Городской велосипед, который едет вперёд. ground — высота дороги, wheel — радиус колеса с шиной, axles — [заднее колесо z, переднее z], axle — ось каретки [высота, z], crank — длина шатуна,
 * pedal — [середина педали от середины, от её оси до верха], saddle — [верх седла, z тазобедренных суставов], grip — середина правой рукояти, turn — концы руля отведены назад на °, r — её радиус.
 * Где шатун — tracks.crank: [cos, sin] угла от верхней точки, наклон педалей носком вниз — tracks.tip: [правая, левая], радианы; колёса за повтор делают turns оборотов и крутятся вместе с дорогой (tracks.belt).
 */
export interface CityBike { kind: 'citybike'; ground: number; wheel: number; axles: [number, number]; axle: [number, number]; crank: number; pedal: [number, number]; saddle: [number, number]; grip: [number, number, number]; turn: number; r: number; turns: number }

export function citybike(k: Kit, g: CityBike) {
  const { group, box, beam, bar, rod, tube, handle, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate');
  const R0 = g.wheel, yw = g.ground + R0, [zr, zf] = g.axles, [yb, zb] = g.axle, [px, top] = g.pedal, [ys, zh] = g.saddle, [gx, gy, gz] = g.grip;

  // ---------- колёса: шина, обод, спицы, втулка; вентиль и отражатели показывают, что колесо крутится ----------
  const wheels = [zr, zf].map((z) => {
    const o = new THREE.Group(), hub = z === zr ? 0.03 : 0.026;
    o.position.set(0, yw, z);
    o.userData.moving = true;
    group.add(o);
    const ring = (m: THREE.Material, r: number, t: number) => { const c = add(o, new THREE.TorusGeometry(r, t, 14, 96), m); c.rotation.y = Math.PI / 2; };
    ring(R, R0 - 0.018, 0.018);
    ring(S, R0 - 0.041, 0.0095);
    rod(o, S, 0.016, hub * 2 + 0.01, 0);
    for (const s of SIDES) rod(o, S, 0.024, 0.004, s * hub, 0, 0, 24);
    const n = 28, rim = R0 - 0.046;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, s = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? 0.55 : -0.55);
      bar(o, S, [s * hub, Math.cos(b) * 0.022, Math.sin(b) * 0.022], [s * 0.004, Math.cos(a) * rim, Math.sin(a) * rim], 0.0013, 6);
    }
    for (const a of [0.7, 0.7 + Math.PI]) box(o, F, 0.012, 0.022, 0.07, 0, Math.cos(a) * R0 * 0.66, Math.sin(a) * R0 * 0.66, 0.004).rotation.x = a;
    return o;
  });

  // ---------- рама ----------
  const lean = 0.3444, tilt = (y: number) => zf - 0.043 - (y - yw + 0.015) * lean; // ось руля: наклон 71°
  const crown = yw + R0 + 0.03, low = crown + 0.035, high = low + 0.135, seatZ = (y: number) => zb - ((y - yb) * (zb - zh + 0.02)) / (ys - yb); // труба под седлом идёт от каретки к середине седла
  const T = (a: P3, b: P3, r: number, m = F, r2 = r) => bar(group, m, a, b, r, 24, r2);
  const collar = Math.min(ys - 0.13, 0.8);
  T([0, yb, zb], [0, collar, seatZ(collar)], 0.0155);
  T([0, low - 0.012, tilt(low - 0.012)], [0, high, tilt(high)], 0.0215);
  T([0, high - 0.03, tilt(high - 0.03)], [0, collar - 0.03, seatZ(collar - 0.03)], 0.0165);
  T([0, low + 0.028, tilt(low + 0.028)], [0, yb, zb], 0.021);
  for (const s of SIDES) {
    T([s * 0.062, yw, zr], [s * 0.012, collar - 0.045, seatZ(collar - 0.045) - 0.01], 0.0085);
    T([s * 0.062, yw, zr], [s * 0.034, yb + 0.004, zb - 0.02], 0.0105, F, 0.0095);
    box(group, F, 0.008, 0.045, 0.05, s * 0.062, yw, zr, 0.004);
    rod(group, S, 0.011, 0.014, s * 0.071, yw, zr, 20);
    // вилка: перья с небольшим выносом вперёд
    tube(group, F, [[s * 0.052, crown - 0.005, tilt(crown)], [s * 0.056, yw + 0.17, tilt(yw + 0.17)], [s * 0.056, yw, zf]], 0.0115, 0.12, 16);
    rod(group, S, 0.011, 0.02, s * 0.066, yw, zf, 20);
  }
  rod(group, F, 0.016, 0.115, 0, crown, tilt(crown));
  T([0, crown, tilt(crown)], [0, low, tilt(low)], 0.0185);
  rod(group, F, 0.0265, 0.076, 0, yb, zb, 32);
  rod(group, F, 0.0075, 0.04, 0, collar - 0.09, seatZ(collar - 0.09) - 0.035); // мостик между перьями

  // ---------- седло ----------
  T([0, collar - 0.02, seatZ(collar - 0.02)], [0, ys - 0.06, seatZ(ys - 0.06)], 0.0135, S);
  T([0, collar - 0.014, seatZ(collar - 0.014)], [0, collar + 0.012, seatZ(collar + 0.012)], 0.019);
  box(group, S, 0.05, 0.024, 0.045, 0, ys - 0.056, seatZ(ys - 0.056), 0.006);
  for (const s of SIDES) tube(group, S, [[s * 0.012, ys - 0.052, zh + 0.06], [s * 0.022, ys - 0.054, zh + 0.02], [s * 0.022, ys - 0.053, zh - 0.05], [s * 0.048, ys - 0.036, zh - 0.09]], 0.0036, 0.02, 10);
  const shell: [number, number, number, number][] = [[-0.142, 0.03, -0.012, 0.02], [-0.135, 0.056, -0.005, 0.032], [-0.12, 0.076, 0.001, 0.04], [-0.098, 0.084, 0.002, 0.044], [-0.072, 0.078, 0, 0.044], [-0.05, 0.06, -0.004, 0.042], [-0.03, 0.04, -0.01, 0.038], [-0.008, 0.026, -0.016, 0.034], [0.02, 0.019, -0.021, 0.029], [0.06, 0.016, -0.025, 0.024], [0.095, 0.0135, -0.028, 0.02], [0.106, 0.008, -0.032, 0.012]];
  add(group, loft(shell), mat('pad'), 0, ys, zh);

  // ---------- руль: вынос, труба с отведёнными назад концами, рукояти, тормозные ручки, звонок, фонарь ----------
  const b = (g.turn * Math.PI) / 180, at = (s: number, l: number): P3 => [s * (-gx + Math.cos(b) * l), gy, gz - Math.sin(b) * l], in0 = 0.05, zc = gz + Math.sin(b) * (-gx - in0); // l — вдоль рукояти наружу от середины ладони
  T([0, high, tilt(high)], [0, gy - 0.03, tilt(gy - 0.03)], 0.0175);
  beam(group, F, [0, gy - 0.045, tilt(gy - 0.045)], [0, gy, zc], 0.032, 0.036, 0.012);
  rod(group, F, 0.0215, 0.05, 0, gy, zc);
  tube(group, S, [at(-1, 0.075), [-in0, gy, zc], [in0, gy, zc], at(1, 0.075)], 0.0112, 0.05, 20);
  for (const s of SIDES) {
    handle(group, at(s, -0.062), at(s, 0.068), g.r);
    bar(group, R, at(s, 0.068), at(s, 0.077), g.r * 1.12, 24, g.r);
    // тормозная ручка — перед рукоятью, чуть ниже
    const o = at(s, -0.092), e = at(s, 0.03);
    bar(group, F, at(s, -0.104), at(s, -0.08), 0.0165, 24);
    tube(group, S, [[o[0], o[1] - 0.004, o[2] + 0.012], [o[0], o[1] - 0.018, o[2] + 0.052], [e[0], e[1] - 0.024, e[2] + 0.062]], 0.0048, 0.02, 12);
  }
  bar(group, S, [0.085, gy + 0.012, zc], [0.085, gy + 0.03, zc], 0.019, 28, 0.012);
  const lamp = V(0, gy - 0.055, zc + 0.05);
  bar(group, P, [0, lamp.y, lamp.z - 0.02], [0, lamp.y - 0.006, lamp.z + 0.032], 0.02, 28, 0.029);
  bar(group, S, [0, lamp.y - 0.006, lamp.z + 0.031], [0, lamp.y - 0.0065, lamp.z + 0.035], 0.0265, 28);
  // тросики: от ручек к раме одной петлёй
  for (const s of SIDES) { const o = at(s, -0.1); tube(group, R, [[o[0] - s * 0.004, o[1] - 0.008, o[2] + 0.02], [s * 0.1, gy - 0.02, zc + 0.075], [s * 0.03, gy - 0.12, zc + 0.03], [s * 0.022, low + 0.03, tilt(low) + 0.012]], 0.0028, 0.09, 8); }

  // ---------- привод: звезда, цепь, задняя звезда ----------
  const xc = -0.046, big = 0.08, small = 0.04, chain = (e: number) => bar(group, P, [xc, yb + e * big, zb], [xc, yw + e * small, zr], 0.0045, 8);
  chain(1); chain(-1);
  rod(group, S, small, 0.012, xc, yw, zr, 28);
  const cranks = new THREE.Group(), arm = -0.082;
  cranks.position.set(0, yb, zb);
  cranks.userData.moving = true;
  group.add(cranks);
  rod(cranks, S, 0.011, 0.17, 0);
  const star = add(cranks, new THREE.TorusGeometry(big - 0.004, 0.005, 8, 48), S, xc);
  star.rotation.y = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; beam(cranks, S, [xc, 0, 0], [xc, Math.cos(a) * (big - 0.006), Math.sin(a) * (big - 0.006)], 0.005, 0.013, 0.002); }
  const pedals = SIDES.map((s) => {
    const up = -s, x = s * -arm; // правый шатун смотрит вверх, левый — вниз
    beam(cranks, S, [x, up * -0.012, 0], [x, up * (g.crank + 0.012), 0], 0.012, 0.025, 0.005);
    rod(cranks, S, 0.0075, px - 0.05 - 0.078, s * (px - 0.05 + 0.078) / 2, up * g.crank, 0, 16);
    const o = new THREE.Group();
    o.userData.moving = true;
    group.add(o);
    box(o, P, 0.096, top * 2 - 0.004, 0.09, 0, -0.001, 0, 0.007);
    box(o, R, 0.09, 0.004, 0.084, 0, top - 0.002, 0, 0.0018);
    for (let i = -2; i <= 2; i++) box(o, R, 0.084, 0.005, 0.006, 0, top - 0.0028, i * 0.017, 0.0015);
    for (const e of SIDES) box(o, S, 0.05, 0.012, 0.004, 0, 0, e * 0.0452, 0.0015);
    return o;
  });
  k.poses.push(({ at: a }) => {
    if (a.crank) {
      const [c, s] = a.crank;
      cranks.rotation.x = Math.atan2(s, c);
      pedals.forEach((o, i) => { const e = i ? -1 : 1; o.position.set(SIDES[i] * px, yb + e * c * g.crank, zb + e * s * g.crank); o.rotation.x = a.tip[i]; });
    }
    if (a.belt) for (const w of wheels) w.rotation.x = Math.atan2(a.belt[1], a.belt[0]) * g.turns;
  });
  k.reach.push(() => [zr - R0, zf + R0].flatMap((z) => [V(0, yw, z), V(0, g.ground, z)]));
}
