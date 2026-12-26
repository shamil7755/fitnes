import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { V, drop, levels, loft, plate, readout, ribbon, screen, slot } from './cardio-parts';

/**
 * Велотренажёр: axle — ось каретки [высота, z], crank — длина шатуна, pedal — [середина педали от середины, от её оси до верха], saddle — [верх седла, z тазобедренных суставов],
 * grip — середина правой рукояти, turn — её концы отведены назад и опущены, °, r — радиус; strap — ремешок поверх стопы: z от оси педали и точки [наружу от её середины, вверх от её верха].
 * Где шатун — tracks.crank: [cos, sin] угла от верхней точки, наклон педалей носком вниз — tracks.tip: [правая, левая], радианы.
 */
export interface Bike { kind: 'bike'; axle: [number, number]; crank: number; pedal: [number, number]; saddle: [number, number]; grip: [number, number, number]; turn: [number, number]; r: number; strap: { z: number; line: [number, number][] } }

const DEG = Math.PI / 180;

export function bike(k: Kit, g: Bike) {
  const { group, box, beam, bar, tube, handle, knob, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate');
  const [ya, za] = g.axle, [px, top] = g.pedal, [ys, zh] = g.saddle, wheel: P3 = [ya + 0.045, za + 0.285, 0.235];

  // ---------- рама: балка по полу, поперечины на регулируемых опорах, колёсики для перевозки ----------
  const rear = zh - 0.24, front = wheel[1] + 0.22, y0 = 0.064;
  box(group, F, 0.075, 0.05, front - rear, 0, y0, (front + rear) / 2, 0.012);
  for (const [z, w] of [[rear, 0.5], [front, 0.54]] as const) {
    box(group, F, w, 0.056, 0.07, 0, y0, z, 0.014);
    for (const s of SIDES) box(group, R, 0.03, 0.06, 0.074, s * (w / 2 - 0.004), y0, z, 0.014);
    levels(k, group, SIDES.map((s) => [s * (w / 2 - 0.05), z] as const), y0 - 0.028);
  }
  for (const s of SIDES) { k.rod(group, R, 0.027, 0.022, s * 0.12, 0.036, front + 0.05, 28); for (const e of SIDES) box(group, F, 0.004, 0.036, 0.05, s * 0.12 + e * 0.015, 0.045, front + 0.038, 0.0015); k.rod(group, S, 0.006, 0.036, s * 0.12, 0.036, front + 0.05, 14); }

  // ---------- кожух: «капля» вокруг маховика и каретки, в окна видно, как крутится маховик ----------
  const shape = drop(wheel, [ya, za - 0.015, 0.11]), win = 5;
  for (let i = 0; i < win; i++) { const a = (i / win) * Math.PI * 2 + 0.3; shape.holes.push(slot(wheel[0], wheel[1], 0.085, 0.175, a + 0.16, a + (Math.PI * 2) / win - 0.16)); }
  const half = 0.05;
  plate(k, group, P, shape, half * 2, 0, 0.012, 40);
  for (const s of SIDES) { // кольцо вокруг окон и крышка на оси
    const ring = add(group, new THREE.TorusGeometry(0.196, 0.0035, 10, 72), S, s * half, wheel[0], wheel[1]);
    ring.rotation.y = Math.PI / 2;
    k.rod(group, F, 0.05, 0.008, s * (half + 0.002), wheel[0], wheel[1], 40);
    k.rod(group, S, 0.014, 0.014, s * (half + 0.004), wheel[0], wheel[1], 24);
  }
  for (const z of [wheel[1] - 0.05, za + 0.02]) box(group, F, 0.06, 0.09, 0.09, 0, y0 + 0.06, z);
  const fly = new THREE.Group();
  fly.position.set(0, wheel[0], wheel[1]);
  fly.userData.moving = true;
  group.add(fly);
  const rim = add(fly, new THREE.TorusGeometry(0.168, 0.012, 14, 72), S);
  rim.rotation.y = Math.PI / 2;
  k.rod(fly, F, 0.06, 0.03, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar(fly, S, [0, Math.cos(a) * 0.05, Math.sin(a) * 0.05], [0, Math.cos(a) * 0.165, Math.sin(a) * 0.165], 0.009, 14); }

  // ---------- седло на выдвижной стойке ----------
  const post = zh - 0.03, foot = post + 0.17, at = (y: number): number => foot + ((post - foot) * (y - 0.1)) / (ys - 0.1), collar = 0.655;
  beam(group, F, [0, 0.07, at(0.07)], [0, collar, at(collar)], 0.05, 0.085, 0.02);
  beam(group, R, [0, collar - 0.012, at(collar - 0.012)], [0, collar + 0.014, at(collar + 0.014)], 0.056, 0.092, 0.012);
  beam(group, S, [0, collar, at(collar)], [0, ys - 0.075, at(ys - 0.075)], 0.03, 0.052, 0.01);
  for (let i = 1; i < 7; i++) { const y = collar + 0.02 + i * 0.024; if (y < ys - 0.1) for (const s of SIDES) k.rod(group, R, 0.0045, 0.0012, s * 0.0152, y, at(y), 14); }
  knob(group, [0, collar - 0.045, at(collar - 0.045) - 0.036], [0, collar - 0.052, at(collar - 0.045) - 0.075], 0.024);
  box(group, F, 0.05, 0.03, 0.09, 0, ys - 0.068, post - 0.022, 0.01); // салазки: седло сдвигают вперёд и назад
  for (const s of SIDES) tube(group, S, [[s * 0.01, ys - 0.05, post + 0.03], [s * 0.02, ys - 0.056, post + 0.005], [s * 0.022, ys - 0.055, post - 0.06], [s * 0.05, ys - 0.036, post - 0.09]], 0.004, 0.02, 10);
  // широкая часть — под ягодицами, узкий нос — между бёдрами
  const shell: [number, number, number, number][] = [[-0.144, 0.05, -0.01, 0.026], [-0.137, 0.076, -0.004, 0.039], [-0.122, 0.099, 0.001, 0.049], [-0.098, 0.11, 0.002, 0.053], [-0.072, 0.104, 0, 0.053], [-0.052, 0.08, -0.004, 0.051], [-0.034, 0.05, -0.011, 0.046], [-0.014, 0.029, -0.018, 0.04], [0.015, 0.02, -0.024, 0.033], [0.05, 0.0165, -0.028, 0.027], [0.072, 0.014, -0.03, 0.022], [0.082, 0.008, -0.034, 0.013]];
  add(group, loft(shell), mat('pad'), 0, ys, zh);
  add(group, loft(shell.slice(0, 7).map(([z, w, t, h]) => [z * 0.985 - 0.001, w * 0.95, t - h * 0.72, h * 0.36])), R, 0, ys, zh);

  // ---------- стойка руля, руль, экран ----------
  const [gx, gy, gz] = g.grip, [back, down] = g.turn.map((v) => v * DEG), stem = V(0, gy - 0.012, gz + 0.075), low = V(0, 0.09, wheel[1] + 0.1);
  beam(group, F, low.toArray() as unknown as P3, stem.toArray() as unknown as P3, 0.055, 0.075, 0.018);
  box(group, F, 0.075, 0.056, 0.07, 0, stem.y, stem.z, 0.016);
  for (const s of SIDES) k.rod(group, S, 0.007, 0.01, s * 0.04, stem.y, stem.z - 0.018, 14);
  const d = V(Math.cos(back) * Math.cos(down), -Math.sin(down), -Math.sin(back) * Math.cos(down)); // вдоль правой рукояти наружу, x — по модулю
  const on = (s: number, l: number): P3 => [s * (-gx + d.x * l), gy + d.y * l, gz + d.z * l], half2 = (s: number): P3[] => [on(s, 0.078), on(s, -0.075), [s * 0.085, stem.y + 0.004, stem.z]];
  tube(group, S, [...half2(-1), ...half2(1).reverse()], 0.0135, 0.045, 20);
  for (const s of SIDES) { handle(group, on(s, -0.066), on(s, 0.07), g.r); bar(group, R, on(s, 0.07), on(s, 0.082), g.r * 1.1, 28, g.r * 0.95); }
  // дуга впереди руля: за неё берутся, когда наклоняются сильнее
  tube(group, S, [[-0.1, stem.y + 0.002, stem.z + 0.002], [-0.105, stem.y + 0.05, stem.z + 0.15], [0.105, stem.y + 0.05, stem.z + 0.15], [0.1, stem.y + 0.002, stem.z + 0.002]], 0.012, 0.06, 18);
  for (const s of SIDES) bar(group, R, [s * 0.1012, stem.y + 0.014, stem.z + 0.038], [s * 0.1036, stem.y + 0.036, stem.z + 0.106], 0.0145, 24);
  const panel = V(0, stem.y + 0.125, stem.z + 0.065);
  beam(group, F, [0, stem.y, stem.z + 0.005], [0, panel.y - 0.03, panel.z + 0.018], 0.05, 0.04, 0.012);
  screen(k, group, panel.toArray() as unknown as P3, 0.23, 0.15, 42, readout('20:00', 'темп 60'));

  // ---------- шатуны и педали ----------
  const cranks = new THREE.Group(), xc = px - 0.066;
  cranks.position.set(0, ya, za);
  cranks.userData.moving = true;
  group.add(cranks);
  k.rod(cranks, S, 0.014, xc * 2 + 0.02, 0);
  const pedals = SIDES.map((s) => {
    k.rod(cranks, F, 0.07, 0.006, s * (half + 0.006), 0, 0, 48); // диск у шатуна
    const up = -s; // правый шатун смотрит вверх, левый — вниз
    beam(cranks, S, [s * xc, up * -0.012, 0], [s * xc, up * (g.crank + 0.012), 0], 0.013, 0.027, 0.005);
    k.rod(cranks, F, 0.021, 0.018, s * xc, 0, 0, 28);
    k.rod(cranks, S, 0.012, 0.02, s * xc, up * g.crank, 0, 24);
    const o = new THREE.Group();
    o.userData.moving = true;
    group.add(o);
    k.rod(o, S, 0.006, 0.03, -s * 0.054);
    box(o, F, 0.102, top * 2 - 0.005, 0.1, 0, -0.0015, 0, 0.008);
    box(o, R, 0.096, 0.004, 0.094, 0, top - 0.002, 0, 0.0018);
    for (let i = -2; i <= 2; i++) box(o, R, 0.09, 0.005, 0.007, 0, top - 0.0028, i * 0.019, 0.0015);
    // ремешок: от краёв педали поверх стопы, сбоку пряжка
    const edge = 0.0525, line: [number, number][] = [[edge, -0.009], ...g.strap.line, [-edge, -0.009]];
    add(o, ribbon(line.map(([x, y]) => [s * x, top + y]), 0.026), R, 0, 0, g.strap.z);
    box(o, S, 0.004, 0.016, 0.031, s * (edge + 0.0025), top + 0.004, g.strap.z, 0.0015);
    return o;
  });
  k.poses.push(({ at: a }) => {
    const [c, s] = a.crank, t = Math.atan2(s, c);
    cranks.rotation.x = t;
    fly.rotation.x = t * 2;
    pedals.forEach((o, i) => { const e = i ? -1 : 1; o.position.set(SIDES[i] * px, ya + e * c * g.crank, za + e * s * g.crank); o.rotation.x = a.tip[i]; });
  });
  // педали за весь круг
  k.reach.push(() => SIDES.flatMap((s) => Array.from({ length: 12 }, (_, i) => V(s * (px + 0.055), ya + Math.cos((i * Math.PI) / 6) * (g.crank + 0.03), za + Math.sin((i * Math.PI) / 6) * (g.crank + 0.05)))));
}
