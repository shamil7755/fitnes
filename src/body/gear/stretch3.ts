import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: растяжка ног. Стул, за спинку которого держатся.

/**
 * Стул. x, z — середина верхней трубы спинки у пола; height — её высота, half — половина ширины спинки, r — радиус трубы.
 * turn — куда от спинки уходит сиденье, °: 0 — вперёд (человек стоит за стулом), 90 — влево от человека (стул стоит сбоку, спинка к нему).
 */
export interface StretchChair { kind: 'stretchchair'; x: number; z: number; height: number; half: number; r: number; turn?: number }

export function stretchchair(k: Kit, g: StretchChair) {
  const { box, bar, tube, mat } = k, F = mat('frame'), P = mat('pad'), R = mat('rubber'), o = new THREE.Group(), w = g.half, h = g.height, seat = 0.46, deep = 0.42;
  o.position.set(g.x, 0, g.z);
  o.rotation.y = ((g.turn ?? 0) * Math.PI) / 180;
  k.group.add(o);
  // спинка и задние ножки — одна гнутая труба: книзу ножки отставлены назад, спинка чуть откинута
  const low = (s: number): P3 => [s * w, 0.012, -0.03], knee = (s: number): P3 => [s * w, seat - 0.03, 0.055];
  tube(o, F, [low(-1), knee(-1), [-w, h, 0], [w, h, 0], knee(1), low(1)], g.r, 0.045, 24);
  // верхняя часть трубы обтянута: за неё держатся
  bar(o, R, [-w + 0.05, h, 0], [w - 0.05, h, 0], g.r + 0.0012, 28);
  const back = (y: number) => 0.055 * (1 - (y - seat + 0.03) / (h - seat + 0.03));
  for (const y of [h - 0.11, h - 0.21]) box(o, P, w * 2 - 0.012, 0.05, 0.016, 0, y, back(y), 0.007);
  // сиденье на раме и передние ножки
  box(o, P, w * 2 - 0.03, 0.042, deep, 0, seat, 0.055 + g.r + deep / 2, 0.018);
  for (const s of SIDES) {
    const x = s * (w - 0.03), front = 0.055 + deep;
    bar(o, F, [s * (w - 0.004), seat - 0.032, 0.055], [x, seat - 0.032, front], 0.011, 18);
    bar(o, F, [x, seat - 0.03, front - 0.02], [s * w, 0.012, front + 0.02], 0.0125, 18);
    bar(o, F, [s * w, 0.2, 0.012], [s * (w - 0.01), 0.2, front + 0.008], 0.008, 14);
    bar(o, R, [s * w, 0, -0.0325], [s * w, 0.03, -0.0265], g.r + 0.005, 20);
    bar(o, R, [s * w, 0, front + 0.021], [s * w, 0.03, front + 0.019], 0.018, 20);
  }
  bar(o, F, [-w + 0.03, seat - 0.032, 0.055 + deep - 0.01], [w - 0.03, seat - 0.032, 0.055 + deep - 0.01], 0.011, 18);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Stretch3Gear = StretchChair;
export const STRETCH3 = { stretchchair };
