import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { tower } from './pull';
import { stepBase } from './calves-step';

/**
 * Тренажёр для подъёма на носки стоя: каретка с подушками ходит по двум направляющим перед человеком и поднимает груз.
 * step — [верх подставки, где кончается её ровная часть, z]; дальше — от плечевых суставов по высоте (их высота — tracks.ride, low — самая низкая):
 * pad — подушка на плече [от середины, середина нижней грани, z, насколько наружный край ниже, °]; hand — рукоять [от середины, середина, z, наклон верхом к человеку, °]; r — её радиус.
 */
export interface CalfStand { kind: 'calfstand'; step: [number, number]; pad: [number, number, number, number]; hand: [number, number, number, number]; r: number; low: number }

const POST = 0.07, WHEEL = 0.045;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;

export function calfstand(k: Kit, g: CalfStand) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const z1 = 0.57, yt = 1.98, t = tower(k, { z1, yt, nose: z1 - 0.045, count: 15, picked: 9 });
  // рама на полу: подставка, балка к башне, поперечина под передней стойкой
  const [ys, zs] = g.step, deep = 0.25;
  stepBase(k, { y: ys, z: zs, width: 0.5, deep, wide: 0.6 });
  box(group, F, POST, 0.05, t.z2 - zs - 0.05, 0, 0.034, (t.z2 + zs + 0.05) / 2);
  box(group, F, 0.6, 0.055, 0.07, 0, 0.034, z1);
  feet(group, [[-0.295, 0, z1], [0.295, 0, z1]], 0.05, 0.082);
  // направляющие каретки в двух скобах: трос проходит между скобой и стойкой
  const zr = z1 - 0.1, y0 = 0.24, y1 = yt - 0.09;
  for (const s of SIDES) {
    bar(group, S, [s * 0.085, y0, zr], [s * 0.085, y1, zr], 0.0135, 22);
    for (const y of [y0, y1]) box(group, F, 0.022, 0.045, 0.12, s * 0.049, y, z1 - 0.055, 0.004);
    bar(group, R, [s * 0.085, y0 + 0.02, zr], [s * 0.085, y0 + 0.07, zr], 0.024, 22); // отбойник
  }
  for (const y of [y0, y1]) box(group, F, 0.25, 0.045, 0.032, 0, y, zr, 0.005);
  // отверстия на стойке: по росту выбирают, откуда начинается ход
  for (let y = 0.9; y < 1.5; y += 0.075) for (const s of SIDES) bar(group, R, [s * (POST / 2 - 0.001), y, z1], [s * (POST / 2 + 0.0008), y, z1], 0.0075, 14);

  // ---------- каретка ----------
  const o = new THREE.Group(), [xp, yp, zp, roll] = g.pad, th = 0.07, yb = yp + th + 0.034, zc = z1 - 0.15, back = zp - 0.085;
  o.userData.moving = true;
  group.add(o);
  box(o, F, 0.24, 0.3, 0.018, 0, yb - 0.115, zr - 0.036, 0.006);
  box(o, F, 0.38, 0.06, 0.05, 0, yb, zc, 0.008);
  knob(o, [0, yb - 0.13, zr - 0.045], [0, yb - 0.13, zr - 0.085], 0.024);
  for (const s of SIDES) {
    for (const y of [yb - 0.225, yb - 0.02]) bar(o, F, [s * 0.085, y - 0.035, zr], [s * 0.085, y + 0.035, zr], 0.026, 26);
    // рычаг над плечом, подкос к каретке, подушка на металлической подложке
    beam(o, F, [s * xp, yb, zc + 0.02], [s * xp, yb, back], 0.05, 0.04);
    box(o, R, 0.056, 0.046, 0.014, s * xp, yb, back - 0.004, 0.006);
    beam(o, F, [s * 0.112, yb - 0.21, zr - 0.05], [s * (xp - 0.004), yb - 0.006, zc - 0.185], 0.03, 0.035);
    const pad = new THREE.Group();
    pad.position.set(s * xp, yp, zp);
    pad.rotation.z = -s * roll * DEG;
    o.add(pad);
    box(pad, mat('pad'), 0.13, th, 0.22, 0, th / 2, 0, 0.028);
    box(pad, F, 0.092, 0.012, 0.16, 0, th + 0.005, 0, 0.004);
    // рукоять: труба от рычага вниз, с наклоном
    const [xh, yh, zh, tip] = g.hand, c = Math.cos(tip * DEG), n = Math.sin(tip * DEG), on = (d: number): P3 => [s * xh, yh - d * c, zh + d * n];
    const up = (yb - yh) / c;
    tube(o, S, [[s * xp, yb, on(-up)[2]], on(-up), on(0.072)], 0.0125, 0.03, 20);
    handle(o, on(-0.066), on(0.064), g.r);
  }
  // трос: от каретки вниз, вокруг ролика у пола, вверх вдоль стойки и через верхние ролики к грузу
  const rf = 0.035, low = V(0, 0.125, zr);
  k.pulley(group, [0, low.y, low.z], 'x', rf);
  box(group, F, 0.055, 0.03, 0.07, 0, 0.066, zr, 0.005);
  k.still(group, [0, low.y, zr + rf], [0, t.yw, zr + rf]);
  k.pulley(group, [0, t.yw, zr + rf + WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, t.yw - WHEEL / 2 - 0.008, zr + rf + WHEEL, 0.002);
  k.still(group, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, zr + rf + WHEEL]);
  const line = k.cable(group), hook = yb - 0.265, from = V(0, low.y, zr - rf);
  const put = (y: number) => { o.position.y = y; line.set(from, V(0, y + hook, zr - rf)); t.lift(0.014 + Math.max(0, y - g.low)); };
  put(g.low); // чтобы камера не считала место, куда тросы ещё не натянуты
  k.poses.push(({ at }) => put(at.ride?.[0] ?? g.low));
  k.reach.push(({ at }) => { const y = at.ride?.[0] ?? g.low; return SIDES.flatMap((s) => [V(s * (xp + 0.07), y + yb + 0.03, back), V(s * (g.hand[0] + 0.02), y + g.hand[1] - 0.08, g.hand[2] + 0.05)]); });
}
