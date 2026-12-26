import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { footplate, panel, shell, stance } from './ellipse-parts';

/**
 * Степпер: две педали на параллельных рычагах, поэтому площадки всё время ровные. hinge — верхняя ось рычагов на корпусе [высота, z], arm — их длина, gap — на сколько нижний рычаг ниже верхнего.
 * pedal — точка педали под голеностопом от верхней оси на педали: [выше, ближе к человеку]; foot — от середины.
 * rail — поручни: x — от середины, прямой участок от front до back [высота, z], r — радиус.
 * Наклон рычагов — tracks.step [правый, левый], радианы: плюс — педаль выше оси.
 */
export interface Stepper {
  kind: 'stepper'; hinge: [number, number]; arm: number; gap: number; pedal: [number, number]; foot: number;
  rail: { x: number; front: [number, number]; back: [number, number]; r: number };
}

/** Поперёк: половина корпуса, рычаги сбоку от него. */
const CASE = 0.07, ARM = 0.098;

export function stepper(k: Kit, g: Stepper) {
  const { group, box, bar, beam, tube, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  Object.assign(k.veil, { from: 0.9, to: 0.99, min: 0.5 }); // поручень тонкий и почти не закрывает ногу, зато видно, за что держится рука
  const [yh, zh] = g.hinge, { x, front: [yf, zf], back: [yb, zb], r } = g.rail, z1 = 0.92, z0 = zb - 0.27;
  // рама на полу
  box(group, F, 0.086, 0.052, z1 - z0, 0, 0.052, (z1 + z0) / 2, 0.012);
  stance(k, group, z1, 0.28);
  stance(k, group, z0, x + 0.03);
  // корпус: внизу широкий, к консоли сужается; в нём спрятан привод
  shell(k, group, R, [[0.36, 0.06], [1.0, 0.06], [0.99, 0.26], [0.86, 0.66], [0.79, 0.98], [0.69, 0.98], [0.64, 0.7], [0.44, 0.44], [0.35, 0.28]], { w: CASE * 2, corner: 0.09, bevel: 0.018 });
  // хребет рамы: спереди от пола до верха корпуса, выше — стойка консоли
  shell(k, group, F, [[0.92, 0.055], [1.014, 0.055], [1.004, 0.264], [0.874, 0.664], [0.803, 0.99], [0.745, 0.99], [0.81, 0.64], [0.935, 0.24]], { w: CASE * 2 + 0.012, corner: 0.07, bevel: 0.014 });
  shell(k, group, F, [[0.7, 0.9], [0.78, 0.9], [0.745, 1.2], [0.735, 1.42], [0.675, 1.42], [0.675, 1.2]], { w: 0.076, corner: 0.06, bevel: 0.014 });
  panel(k, group, [0, 1.475, 0.665], { w: 0.3, h: 0.2, tilt: 40 });
  for (const s of SIDES) {
    // поручень: от стойки в сторону, вдоль человека назад и вниз на заднюю опору
    const m = mat('steel', s), slope = Math.atan2(yf - yb, zf - zb), on = (z: number): P3 => [s * x, yb + (z - zb) * Math.tan(slope), z];
    tube(group, m, [[0, yf + 0.03, 0.71], [s * 0.1, yf + 0.03, 0.71], [s * x, yf + 0.012, 0.66], on(zf - 0.1), [s * x, yb, zb], [s * x, 0.07, z0]], r * 0.94, 0.12, 24);
    bar(group, mat('rubber', s), on(-0.02), on(0.44), r, 28);
    for (const z of [-0.026, 0.434]) bar(group, mat('rubber', s), on(z), on(z + 0.012), r * 1.18, 28);
    // оси рычагов на корпусе
    for (const y of [yh, yh - g.gap]) { bar(group, F, [s * (CASE - 0.01), y, zh], [s * (CASE + 0.012), y, zh], 0.026, 28); bar(group, S, [s * CASE, y, zh], [s * (ARM + 0.02), y, zh], 0.0095, 16); }
  }
  const [up, near] = g.pedal, moving = () => { const o = new THREE.Group(); o.userData.moving = true; group.add(o); return o; };
  const sides = SIDES.map((s) => {
    // рычаги: начало — на корпусе, тянутся назад, к человеку
    const links = [0, 1].map((i) => {
      const o = moving();
      o.position.set(0, yh - i * g.gap, zh);
      beam(o, F, [s * ARM, 0, 0.004], [s * ARM, 0, -g.arm - 0.004], 0.02, 0.03, 0.006);
      for (const z of [0, -g.arm]) { bar(o, F, [s * (ARM - 0.013), 0, z], [s * (ARM + 0.013), 0, z], 0.021, 28); bar(o, R, [s * (ARM + 0.013), 0, z], [s * (ARM + 0.019), 0, z], 0.016, 24); }
      return o;
    });
    // педаль с кронштейном: начало — точка под голеностопом
    const o = moving(), px = s * g.foot;
    footplate(k, o, { x: px, half: 0.074, back: 0.092, front: 0.224, wall: 0.026 });
    beam(o, F, [s * ARM, -up + 0.014, near], [s * ARM, -up - g.gap - 0.02, near], 0.052, 0.018, 0.005);
    for (const y of [-up, -up - g.gap]) bar(o, S, [s * (ARM - 0.024), y, near], [s * (ARM + 0.024), y, near], 0.0095, 16);
    beam(o, F, [s * ARM, -up - g.gap * 0.55, near + 0.002], [s * ARM, -0.03, -0.04], 0.05, 0.026, 0.006);
    return { s, links, o };
  });
  const at = (b: number): [number, number] => [yh + g.arm * Math.sin(b) + up, zh - g.arm * Math.cos(b) - near];
  k.poses.push(({ at: { step } }) => { if (step) sides.forEach(({ links, o }, i) => { const [y, z] = at(step[i]); links.forEach((l) => { l.rotation.x = step[i]; }); o.position.set(0, y, z); }); });
  k.reach.push(({ at: { step } }) => (step ? step.map((b, i) => { const [y, z] = at(b); return new THREE.Vector3(SIDES[i] * (g.foot + 0.08), y, z - 0.09); }) : []));
}
