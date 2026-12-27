import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: наклоны в сторону, скручивания с весом.

/**
 * Римский стул: короткое сиденье без спинки, перед ним стойка с двумя парами валиков — над подъёмом стоп и под голенями.
 * seat — [верх подушки, задний край, передний край]; upper и lower — оси валиков [высота, z], r — их радиус. Человек сидит лицом к +z.
 */
export interface RomanChair { kind: 'romanchair'; seat: [number, number, number]; upper: [number, number]; lower: [number, number]; r: number }
/**
 * Тренажёр для наклонов в сторону: сиденье с упорами по бокам таза, за спиной — рычаг, который качается вправо и влево вокруг оси вдоль z.
 * На рычаге подушка под лопатки и два упора у плеч. seat — [верх, задний край, передний край]; hips — упоры у таза [от середины до внутренней стороны, высота, z];
 * axle — ось [высота, z рычага]; pads — упоры у плеч [от середины до внутренней стороны, высота, z]; back — подушка [высота середины, z лицевой стороны].
 * Угол рычага — track lean, радианы, плюс — вправо от человека. Кривошип тянет трос и поднимает груз при наклоне в любую сторону.
 */
export interface FlankMachine { kind: 'flankmachine'; seat: [number, number, number]; hips: [number, number, number]; axle: [number, number]; pads: [number, number, number]; back: [number, number] }

/** Мягкий валик вдоль x из двух половин: между ними проходит стойка. */
function drum(k: Kit, [y, z]: [number, number], r: number, half: number, reach = 0.03) {
  const { group, bar, rod, mat } = k;
  rod(group, mat('steel'), 0.011, half * 2 + 0.02, 0, y, z);
  for (const s of SIDES) {
    bar(group, mat('pad'), [s * (reach + 0.006), y, z], [s * (half - 0.006), y, z], r, 36);
    for (const [a, b] of [[reach, reach + 0.006], [half - 0.006, half]]) bar(group, mat('pad'), [s * a, y, z], [s * b, y, z], r * 0.93, 36);
    rod(group, mat('rubber'), 0.02, 0.012, s * (half + 0.008), y, z);
  }
}

export function romanchair(k: Kit, g: RomanChair) {
  const { group, box, beam, rod, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), [top, z0, z1] = g.seat, [yu, zu] = g.upper, [yl, zl] = g.lower, thick = 0.09;
  box(group, mat('pad'), 0.42, thick, z1 - z0, 0, top - thick / 2, (z0 + z1) / 2, 0.036);
  box(group, F, 0.34, 0.014, z1 - z0 - 0.08, 0, top - thick - 0.007, (z0 + z1) / 2, 0.004);
  // задняя стойка держит сиденье, передняя — валики; внизу балка и две поперечины
  const under = top - thick - 0.014, zs = (z0 + z1) / 2 - 0.02, zf = (zu + zl) / 2, rear = z0 - 0.16, nose = zf + 0.2, y = 0.04;
  box(group, F, 0.06, under, 0.07, 0, under / 2, zs);
  box(group, F, 0.06, 0.05, nose - rear, 0, y, (nose + rear) / 2);
  for (const z of [rear, nose]) { box(group, F, 0.62, 0.05, 0.065, 0, 0.034, z); feet(group, [[-0.305, 0, z], [0.305, 0, z]], 0.045, 0.078); }
  beam(group, F, [0, y, zs + 0.3], [0, under - 0.12, zs + 0.02], 0.045, 0.045);
  // передняя стойка: труба с отверстиями, в ней — выдвижная с валиками
  const joint = Math.min(yu, yl) - 0.13;
  box(group, F, 0.056, joint, 0.06, 0, joint / 2 + 0.01, zf);
  box(group, S, 0.036, Math.max(yu, yl) - joint + 0.03, 0.04, 0, (Math.max(yu, yl) + joint) / 2, zf, 0.006);
  for (let i = 0; i < 4; i++) rod(group, mat('rubber'), 0.007, 0.0375, 0, joint + 0.03 + i * 0.035, zf, 14);
  knob(group, [0.028, joint - 0.04, zf], [0.064, joint - 0.04, zf], 0.02);
  for (const p of [g.upper, g.lower]) { beam(group, F, [0, p[0], zf], [0, p[0], p[1] + (p[1] > zf ? 0.02 : -0.02)], 0.044, 0.044); drum(k, p, g.r, 0.215); }
  // ручки по бокам сиденья: за них держатся, когда садятся и встают
  const yh = under - 0.03;
  for (const s of SIDES) {
    tube(group, F, [[s * 0.02, yh, zs], [s * 0.25, yh, zs], [s * 0.25, yh, zs + 0.2]], 0.0155, 0.06, 20);
    handle(group, [s * 0.25, yh, zs + 0.09], [s * 0.25, yh, zs + 0.205], 0.0185);
  }
}

export function flankmachine(k: Kit, g: FlankMachine) {
  const { group, box, beam, bar, rod, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('pad'), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const [top, z0, z1] = g.seat, [xh, yh, zh] = g.hips, [ya, za] = g.axle, [xp, yp, zp] = g.pads, [yb, zb] = g.back, thick = 0.08, zc = za - 0.1, z3 = zc - 0.36, h = 1.16, crank = 0.17, zk = zc - 0.075;
  // сиденье и упоры у таза
  box(group, P, 0.42, thick, z1 - z0, 0, top - thick / 2, (z0 + z1) / 2, 0.03);
  box(group, F, 0.34, 0.014, z1 - z0 - 0.06, 0, top - thick - 0.007, (z0 + z1) / 2, 0.004);
  const under = top - thick - 0.014, zs = (z0 + z1) / 2 + 0.02, nose = z1 + 0.03;
  box(group, F, 0.07, under, 0.07, 0, under / 2, zs);
  for (const s of SIDES) {
    const M = mat('frame', s), x = xh + 0.045;
    box(group, mat('pad', s), 0.045, 0.15, 0.23, s * (xh + 0.0225), yh, zh, 0.02);
    box(group, M, 0.012, 0.11, 0.17, s * (x + 0.006), yh, zh, 0.004);
    beam(group, M, [s * (x + 0.02), yh, zh], [s * (x + 0.02), under - 0.03, zh], 0.04, 0.04);
    beam(group, M, [0, under - 0.03, zh], [s * (x + 0.04), under - 0.03, zh], 0.04, 0.04);
    knob(group, [s * (x + 0.04), under - 0.03, zh], [s * (x + 0.075), under - 0.03, zh], 0.018, s);
  }
  // основание: балка от сиденья до груза и поперечины
  box(group, F, 0.07, 0.05, nose - z3 + 0.1, 0, 0.04, (nose + z3 - 0.1) / 2);
  for (const [z, w] of [[nose, 0.62], [z3 - 0.13, 0.62]] as const) { box(group, F, w, 0.05, 0.065, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.045, 0.078); }

  // стойка с осью: рычаг перед ней, кривошип позади
  box(group, F, 0.075, ya + 0.06, 0.085, 0, (ya + 0.06) / 2, zc);
  bar(group, F, [0, ya, zc - 0.06], [0, ya, zc + 0.06], 0.05, 40);
  bar(group, S, [0, ya, zk - 0.03], [0, ya, za + 0.045], 0.016, 28);
  bar(group, R, [0, ya, za + 0.045], [0, ya, za + 0.053], 0.026, 28);

  // рычаг: стойка, перекладина и два вылета вперёд с упорами
  const o = new THREE.Group(), xs = xp + 0.05, up = yp - ya;
  o.position.set(0, ya, 0);
  o.userData.moving = true;
  group.add(o);
  bar(o, F, [0, 0, za - 0.03], [0, 0, za + 0.03], 0.055, 40);
  box(o, F, 0.06, up + 0.03, 0.05, 0, (up + 0.03) / 2, za);
  box(o, F, (xs + 0.03) * 2, 0.05, 0.05, 0, up, za);
  for (const s of SIDES) {
    box(o, F, 0.045, 0.045, zp - za + 0.06, s * (xs + 0.03), up, (zp + 0.06 + za) / 2);
    box(o, F, 0.012, 0.16, 0.1, s * (xs + 0.004), up, zp, 0.004);
    box(o, P, 0.05, 0.2, 0.14, s * (xp + 0.025), up, zp, 0.022);
    knob(o, [s * (xs + 0.03), up + 0.02, za], [s * (xs + 0.03), up + 0.058, za], 0.018);
  }
  box(o, P, 0.3, 0.2, 0.05, 0, yb - ya, zb - 0.025, 0.022);
  box(o, F, 0.2, 0.12, 0.012, 0, yb - ya, zb - 0.056, 0.004);
  beam(o, F, [0, yb - ya, zb - 0.056], [0, yb - ya, za], 0.05, 0.05);

  // кривошип: при наклоне в любую сторону его конец уходит от ролика и вытягивает трос
  const arm = new THREE.Group();
  arm.position.set(0, ya, zk);
  arm.userData.moving = true;
  group.add(arm);
  bar(arm, F, [0, 0, -0.012], [0, 0, 0.012], 0.045, 32);
  box(arm, F, 0.04, crank, 0.02, 0, -crank / 2, 0, 0.006);
  bar(arm, S, [0, -crank, -0.026], [0, -crank, 0.012], 0.009, 18);
  bar(arm, R, [0, -crank, -0.026], [0, -crank, -0.031], 0.016, 18);

  // груз позади: направляющие, перекладина с роликами и трос через нижний ролик
  const t = k.stack(group, { x: 0, z: z3, base: 0.12, width: 0.24, depth: 0.12, count: 12, picked: 5, height: h }), r = 0.04, ze = zk - 0.02, low = ya - crank - 0.03 - r;
  for (const s of SIDES) { box(group, mat('frame', s), 0.045, h, 0.05, s * 0.19, h / 2 + 0.03, z3); }
  box(group, F, 0.425, 0.05, 0.06, 0, h + 0.03, z3);
  box(group, F, 0.05, 0.05, ze - z3 + 0.04, 0, h + 0.03, (ze + z3) / 2);
  for (const z of [ze - r, z3 + r]) k.pulley(group, [0, h + 0.055 + r + 0.02, z], 'x', r);
  for (const e of SIDES) box(group, F, 0.005, 0.07, ze - z3 - r, e * 0.0165, h + 0.085, (ze + z3) / 2, 0.002);
  k.pulley(group, [0, low, ze - r], 'x', r);
  for (const e of SIDES) box(group, F, 0.005, 0.03, 0.1, e * 0.0165, low, ze - r + 0.02, 0.002);
  // трос идёт от кривошипа к нижнему ролику, огибает его, поднимается к перекладине и спускается к грузу
  const yt = h + 0.055 + 2 * r + 0.02, live = k.cable(group), drop = k.cable(group), end = V(0, low, ze), rest = crank;
  k.still(group, [0, low, ze - 2 * r], [0, yt - r, ze - 2 * r]);
  k.still(group, [0, yt, ze - r], [0, yt, z3 + r]);
  const far = Math.hypot(ya - low, 0) - rest;
  k.poses.push(({ at }) => {
    const a = at.lean?.[0] ?? 0, e = V(crank * Math.sin(a), ya - crank * Math.cos(a), ze), lift = 0.012 + e.distanceTo(end) - far;
    o.rotation.z = a; arm.rotation.z = a;
    live.set(e, end);
    t.lift(lift);
    drop.set(V(0, yt - r, z3), V(0, t.top.y + lift, z3));
  });
  k.reach.push(({ at }) => { const a = at.lean?.[0] ?? 0, c = Math.cos(a), s = Math.sin(a); return SIDES.map((e) => { const x = e * (xs + 0.05), y = up + 0.1; return V(x * c - y * s, ya + x * s + y * c, zp); }); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SidebendsGear = RomanChair | FlankMachine;
export const SIDEBENDS = { romanchair, flankmachine };
