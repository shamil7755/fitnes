import * as THREE from 'three';
import { creased, SIDES, type Kit } from './kit';

// Снаряды: планки, вис, блок, ролик.

/**
 * Ролик для пресса: колесо на оси, по бокам от него рукояти. r — радиус колеса, grip — радиус рукоятей, hand — середина ладони от середины колеса.
 * Где он — в tracks.wheel: [высота оси, z, поворот колеса, поворот рукоятей вместе с кистями], радианы.
 */
export interface AbWheel { kind: 'abwheel'; r: number; grip: number; hand: number }

export function abwheel(k: Kit, g: AbWheel) {
  const { add, rod, mat } = k, R = mat('rubber'), S = mat('steel'), F = mat('frame'), P = mat('plate');
  const wheel = new THREE.Group(), grips = new THREE.Group(), half = 0.026, r = g.r;
  for (const o of [wheel, grips]) { o.userData.moving = true; k.group.add(o); }
  // профиль вокруг оси x: [от оси, вдоль оси]
  const ring = (to: THREE.Object3D, m: THREE.Material, profile: [number, number][], seg = 64) => {
    const geo = new THREE.LatheGeometry(profile.map(([y, x]) => new THREE.Vector2(y, x)), seg);
    geo.rotateZ(-Math.PI / 2);
    return add(to, creased(geo), m);
  };
  // шина с канавкой посередине
  const body = r - 0.0045;
  ring(wheel, R, [[r * 0.72, -half + 0.004], [r * 0.76, -half], [body - 0.008, -half], [body - 0.002, -half + 0.004], [body, -half + 0.01], [body, -0.003], [body - 0.004, -0.0018], [body - 0.004, 0.0018], [body, 0.003], [body, half - 0.01], [body - 0.002, half - 0.004], [body - 0.008, half], [r * 0.76, half], [r * 0.72, half - 0.004], [r * 0.72, -half + 0.004]], 96);
  // протектор: косые грунтозацепы в два ряда, верх — ровно на радиусе колеса
  const teeth = 30, lug = new THREE.BoxGeometry(0.019, 0.0065, 0.0095);
  for (const s of SIDES) for (let i = 0; i < teeth; i++) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / teeth) * Math.PI * 2, o = add(wheel, lug.clone(), R);
    o.position.set(s * 0.0132, Math.cos(a) * (r - 0.00325), Math.sin(a) * (r - 0.00325));
    o.rotation.set(a, 0, 0);
    o.rotateY(s * 0.42);
  }
  lug.dispose();
  // диск с пятью спицами и ступица
  ring(wheel, F, [[r * 0.6, -0.013], [r * 0.735, -0.013], [r * 0.735, 0.013], [r * 0.6, 0.013], [r * 0.6, -0.013]]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, o = k.box(wheel, F, 0.016, r * 0.46, 0.02, 0, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 0.005);
    o.rotation.x = a;
  }
  ring(wheel, P, [[0.006, -half + 0.002], [0.017, -half + 0.002], [0.021, -half + 0.007], [0.021, half - 0.007], [0.017, half - 0.002], [0.006, half - 0.002]], 40);
  // ось и рукояти: рёбра под пальцами, буртики у колеса и на концах
  const from = half + 0.012, to = g.hand + 0.06;
  rod(grips, S, 0.0075, to * 2 - 0.01, 0, 0, 0, 24);
  for (const s of SIDES) {
    rod(grips, S, 0.012, 0.01, s * (half + 0.004), 0, 0, 28);
    rod(grips, R, g.grip, to - from, s * (from + to) / 2, 0, 0, 32);
    rod(grips, R, g.grip * 1.5, 0.007, s * (from + 0.0035), 0, 0, 32);
    rod(grips, R, g.grip * 1.22, 0.01, s * (to - 0.003), 0, 0, 32);
  }
  k.poses.push(({ at }) => {
    const w = at.wheel;
    if (!w) return;
    for (const o of [wheel, grips]) o.position.set(0, w[0], w[1]);
    wheel.rotation.x = w[2];
    grips.rotation.x = w[3] ?? 0;
  });
  k.reach.push(({ at }) => (at.wheel ? SIDES.flatMap((s) => [new THREE.Vector3(s * to, at.wheel[0], at.wheel[1]), ...SIDES.flatMap((e) => [new THREE.Vector3(s * half, at.wheel[0] + e * r, at.wheel[1]), new THREE.Vector3(s * half, at.wheel[0], at.wheel[1] + e * r)])]) : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CoreGear = AbWheel;
export const CORE = { abwheel };
