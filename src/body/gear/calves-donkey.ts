import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { leave } from './cable';
import { tower } from './pull';
import { stepBase } from './calves-step';

/**
 * Тренажёр «ослик»: человек в наклоне опирается предплечьями, подушка рычага лежит на тазу. Рычаг качается на передней стойке:
 * его плечо проходит над спиной, а короткое, вниз от оси, тянет трос со стопкой грузов.
 * step — [верх подставки, где кончается её ровная часть, z]; rest — опора для предплечий [верх, от z, до z]; hand — рукоять [от середины, её середина y, z, наклон верхом вперёд, °], r — её радиус;
 * pivot — ось рычага [высота, z]; pad — от этой оси до середины нижней грани подушки [y, z] и насколько передний край ниже, ° (рычаг стоит ровно). Угол рычага — lever, плюс — подушка вверх; low — самый маленький.
 */
export interface CalfDonkey { kind: 'calfdonkey'; step: [number, number]; rest: [number, number, number]; hand: [number, number, number, number]; r: number; pivot: [number, number]; pad: [number, number, number]; low: number }

const POST = 0.07, WHEEL = 0.045;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;

export function calfdonkey(k: Kit, g: CalfDonkey) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('pad');
  const z1 = 1.14, yt = 1.46, t = tower(k, { z1, yt, nose: z1 - 0.02, count: 15, picked: 9 });
  // рама на полу: подставка, балка к башне, поперечина под передней стойкой
  const [ys, zs] = g.step;
  stepBase(k, { y: ys, z: zs, width: 0.5, deep: 0.25, wide: 0.6 });
  box(group, F, POST, 0.05, t.z2 - zs - 0.05, 0, 0.034, (t.z2 + zs + 0.05) / 2);
  box(group, F, 0.6, 0.055, 0.07, 0, 0.034, z1);
  feet(group, [[-0.295, 0, z1], [0.295, 0, z1]], 0.05, 0.082);

  // ---------- опора для предплечий: труба в трубе, высоту держит фиксатор ----------
  const [yr, from, to] = g.rest, zr = (from + to) / 2, th = 0.07;
  box(group, P, 0.54, th, to - from, 0, yr - th / 2, zr, 0.028);
  box(group, F, 0.44, 0.012, to - from - 0.08, 0, yr - th - 0.006, zr, 0.004);
  box(group, F, 0.075, 0.5, 0.075, 0, 0.3, zr);
  box(group, S, 0.055, yr - th - 0.5, 0.055, 0, (yr - th + 0.5) / 2, zr, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.552, zr, 0.006);
  knob(group, [-0.036, 0.5, zr], [-0.075, 0.5, zr], 0.024);
  for (let i = 0; i < 4; i++) bar(group, R, [-0.0285, 0.59 + i * 0.03, zr], [-0.0268, 0.59 + i * 0.03, zr], 0.0055, 14);
  beam(group, F, [0, 0.055, zr + 0.26], [0, 0.32, zr + 0.03], 0.04, 0.045);
  // рукояти: одна гнутая труба перед опорой
  const [xh, yh, zh, tip] = g.hand, c = Math.cos(tip * DEG), n = Math.sin(tip * DEG), on = (s: number, d: number): P3 => [s * xh, yh + d * c, zh + d * n], yb = yr - 0.118, down = (yb - yh) / c;
  tube(group, S, [on(-1, 0.084), on(-1, down), on(1, down), on(1, 0.084)], 0.0125, 0.035, 20);
  for (const s of SIDES) handle(group, on(s, -0.066), on(s, 0.066), g.r);
  beam(group, F, [0, yb, zr], [0, yb, zh + down * n + 0.02], 0.05, 0.042);

  // ---------- рычаг ----------
  const [yo, zo] = g.pivot, o = new THREE.Group();
  o.position.set(0, yo, zo);
  o.userData.moving = true;
  group.add(o);
  // вилка на передней стойке
  for (const s of SIDES) {
    beam(group, F, [s * 0.047, yo, z1 + 0.03], [s * 0.047, yo, zo - 0.03], 0.024, 0.07);
    beam(group, F, [s * 0.047, yo - 0.18, z1], [s * 0.047, yo - 0.015, zo + 0.035], 0.022, 0.03);
  }
  bar(group, S, [-0.067, yo, zo], [0.067, yo, zo], 0.0125, 20);
  bar(o, F, [-0.033, 0, 0], [0.033, 0, 0], 0.036, 32);
  // плечо над спиной: от оси вверх над головой и назад; на конце — стойка подушки в гильзе
  const [yp, zp, lean] = g.pad, ya = 0.18, tall = 0.075;
  tube(o, F, [[0, 0.01, -0.004], [0, ya, -0.085], [0, ya, zp]], 0.027, 0.09, 26);
  box(o, F, 0.068, 0.14, 0.068, 0, ya - 0.005, zp, 0.008);
  beam(o, F, [0, ya - 0.055, zp + 0.02], [0, ya - 0.012, zp + 0.13], 0.02, 0.03);
  const foot = yp + tall + 0.012, head = ya + 0.105;
  box(o, S, 0.048, head - foot, 0.048, 0, (head + foot) / 2, zp, 0.006);
  box(o, R, 0.052, 0.014, 0.052, 0, head, zp, 0.005);
  knob(o, [-0.033, ya + 0.02, zp], [-0.07, ya + 0.02, zp], 0.022);
  for (let y = foot + 0.035; y < ya - 0.09; y += 0.03) bar(o, R, [-0.025, y, zp], [-0.0233, y, zp], 0.005, 14);
  const pad = new THREE.Group();
  pad.position.set(0, yp, zp);
  pad.rotation.x = lean * DEG;
  o.add(pad);
  box(pad, P, 0.36, tall, 0.17, 0, tall / 2, 0, 0.03);
  box(pad, F, 0.25, 0.014, 0.11, 0, tall + 0.005, 0, 0.004);
  // короткое плечо вниз: от его конца трос идёт вокруг ролика на стойке, вверх и через верхние ролики к грузу
  const arm = 0.325, end = V(0, 0, 0), rf = 0.04, wheel = V(0, yo - arm + rf, 1.05), up = wheel.z + rf;
  beam(o, F, [0, -0.02, 0], [0, -arm - 0.02, 0.01], 0.03, 0.04);
  bar(o, S, [-0.021, -arm, 0.01], [0.021, -arm, 0.01], 0.009, 18);
  k.pulley(group, [0, wheel.y, wheel.z], 'x', rf);
  for (const s of SIDES) box(group, F, 0.005, 0.036, 0.075, s * 0.0205, wheel.y, wheel.z + 0.03, 0.002);
  k.still(group, [0, wheel.y, up], [0, t.yw, up]);
  k.pulley(group, [0, t.yw, up + WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, t.yw - WHEEL / 2 - 0.008, up + WHEEL, 0.002);
  k.still(group, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, up + WHEEL]);
  const line = k.cable(group);
  const put = (a: number) => {
    o.rotation.x = a;
    end.set(0, yo - arm * Math.cos(a) - 0.01 * Math.sin(a), zo - arm * Math.sin(a) + 0.01 * Math.cos(a));
    line.set(leave(wheel, end, rf, -1), end);
    t.lift(0.014 + Math.max(0, arm * (Math.sin(a) - Math.sin(g.low))));
  };
  put(g.low); // чтобы камера не считала место, куда тросы ещё не натянуты
  k.poses.push(({ lever = g.low }) => put(lever));
  k.reach.push(({ lever: a = g.low }) => {
    const co = Math.cos(a), si = Math.sin(a), at = (x: number, y: number, z: number) => V(x, yo + y * co - z * si, zo + y * si + z * co);
    return SIDES.flatMap((s) => [at(s * 0.03, head + 0.012, zp - 0.03), at(s * 0.18, yp, zp - 0.085), at(s * 0.18, yp + tall, zp - 0.085)]);
  });
}
