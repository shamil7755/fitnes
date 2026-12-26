import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';

// Общее у тренажёров для ног с рычагом: стойка с осью на линии коленей, рычаг с валиком, кулачок, трос и башня с грузом.
// Всё это — слева от человека: справа ноги видны целиком.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const POST = 0.07;
/** Где по x стоят рычаг, стойка с осью и кулачок с тросом. */
export const ARM = 0.206, SIDE = 0.274, LINE = 0.342;
const WHEEL = 0.045, CAM = 0.115, LOW = 0.128; // ролики, кулачок, высота нижних роликов

export interface Drive {
  /** Ось рычага: высота и z. */
  axle: readonly [number, number];
  /** От оси до середины валика и радиус валика. */
  arm: number; roller: number;
  /** Угол рычага, при котором груз стоит на упоре: 0 — отвесно вниз, вперёд — плюс, радианы. */
  from: number;
  /** Куда рычаг идёт на усилии: 1 — вперёд и вверх, −1 — назад. */
  way: 1 | -1;
  /** Куда от коленей до башни: −1 — она за спиной, 1 — впереди. */
  to: 1 | -1;
  /** Передняя (ближняя к человеку) стойка башни, её высота. */
  tower: readonly [number, number];
  picked: number;
}

/** Башня с грузом: две стойки, верхняя балка, стопка и ролики наверху. Трос спускается сбоку, на линии кулачка. */
function tower(k: Kit, { tower: [z1, yb], to, picked }: Drive) {
  const { group, box, beam, feet, mat } = k, F = mat('frame'), R = mat('rubber'), wide = 0.29, zs = z1 + to * (POST / 2 + 0.022 + wide / 2), z2 = zs + to * (wide / 2 + 0.022 + POST / 2);
  for (const z of [z1, z2]) box(group, F, POST, yb, POST, 0, yb / 2, z);
  const len = Math.abs(z2 - z1) + POST + 0.02;
  box(group, F, POST, 0.08, len, 0, yb, zs);
  for (const e of SIDES) box(group, R, POST + 0.006, 0.086, 0.014, 0, yb, zs + e * (len / 2 + 0.003), 0.006);
  // задняя опора с косынками
  box(group, F, 0.72, 0.055, 0.07, 0, 0.034, z2);
  feet(group, [[-0.355, 0, z2], [0.355, 0, z2]], 0.05, 0.082);
  for (const s of SIDES) beam(group, F, [s * 0.2, 0.055, z2], [s * 0.022, 0.3, z2], 0.032, 0.032);
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: wide, depth: 0.12, count: 14, picked, height: yb - 0.04, turn: true });

  // вынос вбок и два ролика наверху: трос от груза идёт через них к боковой линии
  const yw = yb + 0.04 + WHEEL + 0.012, G = mat('frame', 1);
  box(group, G, LINE - 0.02 - POST / 2, 0.06, 0.06, (LINE - 0.02 + POST / 2) / 2, yb, zs);
  box(group, mat('rubber', 1), 0.012, 0.066, 0.066, LINE - 0.019, yb, zs, 0.005);
  for (const x of [WHEEL, LINE - WHEEL]) {
    k.pulley(group, [x, yw, zs], 'z', WHEEL, 1);
    for (const e of SIDES) box(group, G, 0.036, WHEEL + 0.05, 0.005, x, yw - WHEEL / 2 - 0.008, zs + e * 0.0165, 0.002);
  }
  k.still(group, [WHEEL, yw + WHEEL, zs], [LINE - WHEEL, yw + WHEEL, zs], 1);
  k.still(group, [LINE, yw, zs], [LINE, LOW, zs], 1);
  const drop = k.cable(group);
  const lift = (h: number) => { pack.lift(h); drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs)); };
  lift(0.012); // чтобы трос сразу был на месте: по нему тоже считается кадр
  return { zs, z2, lift };
}

/** Рычаг с валиком и всё, что он двигает. Возвращает башню, чтобы продолжить от неё раму. */
export function drive(k: Kit, g: Drive) {
  const { group, box, bar, beam, knob, mat } = k, [y, z] = g.axle, { way, to } = g;
  const F = mat('frame', 1), S = mat('steel', 1), R = mat('rubber', 1), t = tower(k, g);

  // стойка с подшипником; диск с отверстиями задаёт, откуда начинается движение
  box(group, F, POST, y, POST, SIDE, y / 2 + 0.03, z);
  bar(group, F, [SIDE - 0.047, y, z], [SIDE + 0.047, y, z], 0.054, 40);
  bar(group, S, [SIDE - 0.043, y, z], [SIDE - 0.036, y, z], 0.09, 48);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; bar(group, R, [SIDE - 0.0436, y + Math.sin(a) * 0.074, z + Math.cos(a) * 0.074], [SIDE - 0.0425, y + Math.sin(a) * 0.074, z + Math.cos(a) * 0.074], 0.006, 12); }

  // трос: с кулачка вниз, под нижним роликом — к башне, там под вторым — вверх
  const zc = z + way * CAM, z0 = zc + to * WHEEL, z9 = t.zs - to * WHEEL;
  for (const at of [z0, z9]) {
    k.pulley(group, [LINE, LOW, at], 'x', WHEEL, 1, false);
    bar(group, S, [SIDE + 0.03, LOW, at], [LINE + 0.02, LOW, at], 0.008, 16);
    bar(group, F, [LINE + 0.014, LOW, at], [LINE + 0.019, LOW, at], WHEEL * 0.45, 24);
    box(group, F, 0.012, 0.12, 0.05, SIDE + POST / 2 + 0.004, 0.098, at, 0.003);
  }
  k.still(group, [LINE, y, zc], [LINE, LOW, zc], 1);
  k.still(group, [LINE, LOW - WHEEL, z0], [LINE, LOW - WHEEL, z9], 1);

  // рычаг: муфта на оси, труба в трубе — длину подгоняют под голень, валик на стальной оси
  const o = new THREE.Group();
  o.position.set(0, y, z);
  o.userData.moving = true;
  group.add(o);
  bar(o, S, [ARM - 0.034, 0, 0], [LINE + 0.026, 0, 0], 0.0165, 24);
  bar(o, F, [ARM - 0.024, 0, 0], [ARM + 0.022, 0, 0], 0.042, 36);
  bar(o, R, [ARM - 0.03, 0, 0], [ARM - 0.024, 0, 0], 0.03, 28);
  const joint = -g.arm * 0.6;
  beam(o, F, [ARM, -0.02, 0], [ARM, joint, 0], 0.042, 0.046, 0.006);
  beam(o, S, [ARM, joint + 0.05, 0], [ARM, -g.arm - 0.026, 0], 0.03, 0.034, 0.005);
  box(o, R, 0.048, 0.016, 0.052, ARM, joint, 0, 0.005);
  for (let i = 0; i < 3; i++) bar(o, R, [ARM - 0.0156, joint - 0.026 - i * 0.022, 0], [ARM - 0.0146, joint - 0.026 - i * 0.022, 0], 0.0048, 12);
  knob(o, [ARM, joint + 0.036, -way * 0.022], [ARM, joint + 0.036, -way * 0.054], 0.02, 1);
  bar(o, S, [-0.182, -g.arm, 0], [ARM + 0.016, -g.arm, 0], 0.0095, 20);
  bar(o, mat('pad'), [-0.168, -g.arm, 0], [0.172, -g.arm, 0], g.roller, 44);
  for (const x of [-0.171, 0.175]) bar(o, mat('rubber'), [x - 0.003, -g.arm, 0], [x + 0.003, -g.arm, 0], g.roller * 1.05, 44);

  // кулачок с накладкой на болтах
  const cam = k.pulley(o, [LINE, 0, 0], 'x', CAM, 1, false);
  for (const s of SIDES) k.add(cam, new THREE.CylinderGeometry(CAM * 0.72, CAM * 0.72, 0.004, 40), F, 0, s * 0.008, 0);
  k.add(cam, new THREE.CylinderGeometry(CAM * 0.26, CAM * 0.26, 0.04, 28), S);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; k.add(cam, new THREE.CylinderGeometry(0.0065, 0.0065, 0.026, 12), S, Math.cos(a) * CAM * 0.5, 0, Math.sin(a) * CAM * 0.5); }
  // трос на кулачке: часть, намотанная всегда, и часть, которую он уносит с собой
  const wound = 2.15, rope = (into: THREE.Object3D, at: number) => { // дуга от at в сторону намотки; углы — как у рычага, от +z вверх
    const pts: P3[] = Array.from({ length: 19 }, (_, i) => { const a = at + way * wound * (i / 18); return [LINE, Math.sin(a) * (CAM - 0.002), Math.cos(a) * (CAM - 0.002)]; });
    return k.tube(into, mat('cord', 1), pts, 0.005, 0.004, 10);
  };
  const still = new THREE.Group(), start = way > 0 ? 0 : Math.PI;
  still.position.set(0, y, z);
  group.add(still);
  rope(still, start);
  const own = new THREE.Group();
  own.rotation.x = g.from; // при этом угле рычага его часть совпадает с неподвижной
  o.add(own);
  rope(own, start);

  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; t.lift(0.012 + CAM * Math.abs(a - g.from)); });
  k.reach.push(({ lever: a = g.from }) => { const p = [y - Math.cos(a) * g.arm, z + Math.sin(a) * g.arm] as const; return [-0.175, ARM + 0.02].flatMap((x) => SIDES.map((e) => V(x, p[0] + e * g.roller, p[1] + e * g.roller))); });
  return t;
}
