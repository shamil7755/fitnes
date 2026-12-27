import * as THREE from 'three';
import { GRIP_LEN } from './free';
import { corners, creased, place, SIDES, type Kit, type Side } from './kit';

// Снаряды: задняя дельта с гантелями и штангой.

/**
 * Скамья, на которую ложатся грудью, лицом к +z: top и z — высота и место сгиба подушек, tilt — наклон длинной подушки к полу, ° (0 — горизонтальная), back — её длина, seat — длина сиденья за сгибом (0 — подушка одна).
 * leg — передняя ножка из двух круглых стоек: [сколько от неё до верхнего края, от середины до каждой стойки, радиус]; за стойку держатся рукой, поэтому её нижняя, толстая часть с фиксатором кончается на высоте low.
 */
export interface FlyBench { kind: 'flybench'; top: number; z: number; tilt: number; back: number; seat: number; width: number; thick: number; leg: [number, number, number]; low: number }
/** Пара маленьких шестигранных гантелей — для подъёмов, где нужен совсем лёгкий вес: kg — вес одной (2, 3 или 5), остальное — как у обычных гантелей. */
export interface LightBells { kind: 'lightbells'; kg: number; r: number; spin?: number; spinL?: number }

/** Маленькие гантели: вес → [половина размера «под ключ», длина головы]. */
const LIGHT: Record<number, [number, number]> = { 2: [0.033, 0.04], 3: [0.037, 0.046], 5: [0.043, 0.054] };

export function flybench(k: Kit, g: FlyBench) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame'), a = g.tilt * Math.PI / 180, [end, px, r] = g.leg;
  // точка на подушке: along — вдоль неё от сгиба вверх, deep — вглубь от поверхности
  const on = (along: number, deep: number): [number, number, number] => [0, g.top + along * Math.sin(a) - deep * Math.cos(a), g.z + along * Math.cos(a) + deep * Math.sin(a)];
  const deep = g.thick + 0.045, from = g.seat ? 0.012 : 0;
  beam(group, mat('pad'), on(from, g.thick / 2), on(g.back, g.thick / 2), g.width, g.thick, 0.024);
  beam(group, F, on(from + 0.03, g.thick + 0.006), on(g.back - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  beam(group, F, on(0.02, deep), on(g.back - 0.05, deep), 0.06, 0.06);
  // передняя ножка: стойки упираются в пластину под подушкой, снизу они входят в трубы потолще — так меняют высоту
  const [, y, z] = on(g.back - end, g.thick + 0.007);
  beam(group, F, on(g.back - end - 0.04, g.thick + 0.007), on(g.back - end + 0.04, g.thick + 0.007), px * 2 + 0.05, 0.014, 0.004);
  for (const s of SIDES) {
    bar(group, mat('steel'), [s * px, 0.05, z], [s * px, y, z], r, 26);
    bar(group, F, [s * px, 0.04, z], [s * px, g.low, z], r + 0.0065, 26);
    bar(group, mat('rubber'), [s * px, g.low - 0.004, z], [s * px, g.low + 0.01, z], r + 0.0095, 26);
    knob(group, [s * px, g.low - 0.045, z + r], [s * px, g.low - 0.045, z + r + 0.036], 0.014);
  }
  box(group, F, px * 2 + 0.24, 0.05, 0.06, 0, 0.032, z);
  feet(group, [[-px - 0.115, 0, z], [px + 0.115, 0, z]], 0.045, 0.07);
  // задняя ножка: под сиденьем или под дальним концом подушки
  const rear = g.seat ? g.z - g.seat * 0.55 : g.z + 0.2, under = g.top - g.thick - 0.012;
  if (g.seat) {
    box(group, mat('pad'), g.width, g.thick, g.seat - 0.012, 0, g.top - g.thick / 2, g.z - 0.012 - (g.seat - 0.012) / 2, 0.024);
    box(group, F, g.width * 0.72, 0.012, g.seat - 0.06, 0, g.top - g.thick - 0.006, g.z - g.seat / 2, 0.004);
    box(group, F, 0.052, 0.06, g.seat - 0.01, 0, g.top - deep, g.z - g.seat / 2 + 0.02);
    // ось, на которой качается спинка
    k.rod(group, mat('steel'), 0.016, 0.11, 0, g.top - deep, g.z + 0.02);
  }
  box(group, F, 0.06, under - 0.04, 0.07, 0, (under - 0.04) / 2 + 0.03, rear);
  box(group, F, 0.44, 0.05, 0.06, 0, 0.032, rear);
  feet(group, [[-0.215, 0, rear], [0.215, 0, rear]], 0.045, 0.07);
  box(group, F, 0.06, 0.05, z - rear, 0, 0.045, (z + rear) / 2);
  beam(group, F, [0, 0.05, rear + 0.24], [0, under - 0.09, rear + 0.02], 0.045, 0.045);
}

export function lightbells(k: Kit, g: LightBells) {
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.42 });
  const hands = SIDES.map((side: Side) => {
    const hand = new THREE.Group(), o = new THREE.Group();
    k.group.add(hand);
    hand.add(o);
    o.rotation.x = (side > 0 ? g.spinL ?? g.spin : g.spin) ?? 0;
    hand.userData.moving = true;
    light(k, o, g, side);
    return hand;
  });
  k.poses.push((s) => hands.forEach((o, i) => place(o, SIDES[i], s)));
  k.reach.push((s) => hands.flatMap((o, i) => { place(o, SIDES[i], s); return corners(o); }));
}

/** Одна маленькая гантель: такая же, как большие, — шестигранные головы и рукоять с насечкой. Ось рукояти — x. */
function light(k: Kit, o: THREE.Object3D, { kg, r: gr }: LightBells, side: Side) {
  const [r, len] = LIGHT[kg], half = GRIP_LEN / 2;
  k.rod(o, k.mat('steel', side), gr * 0.9, GRIP_LEN + 0.02, 0);
  k.rod(o, k.mat('knurl', side), gr, GRIP_LEN - 0.024, 0);
  for (const s of SIDES) {
    k.rod(o, k.mat('steel', side), gr * 1.3, 0.007, s * (half - 0.003));
    const head = k.add(o, hexagon(r, len), k.mat('plate', side), s * half, 0, 0);
    if (s < 0) head.rotation.y = Math.PI;
    const face = k.badge(o, new THREE.CircleGeometry(r * 0.8, 40), () => weight(kg), side);
    face.position.set(s * (half + len + 0.0006), 0, 0);
    face.rotation.y = s * Math.PI / 2;
  }
}

/** Шестигранник с фасками, ось — x, внутренняя сторона в нуле; r — до середины грани. */
function hexagon(r: number, len: number) {
  const s = new THREE.Shape(), bevel = Math.min(0.01, r * 0.2), R = (r - bevel) / Math.cos(Math.PI / 6);
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * (i + 1), p = [R * Math.cos(a), R * Math.sin(a)] as const; if (i) s.lineTo(...p); else s.moveTo(...p); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.translate(0, 0, bevel);
  g.rotateY(Math.PI / 2);
  return creased(g);
}

/** Торец гантели: вес, «кг» и тонкое кольцо по краю. */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, S * 0.45, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.42}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), 0, -S * 0.06);
  x.font = `700 ${S * 0.16}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', 0, S * 0.24);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type ReardeltGear = FlyBench | LightBells;
export const REARDELT = { flybench, lightbells };
