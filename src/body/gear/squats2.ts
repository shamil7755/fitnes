import * as THREE from 'three';
import { SIDES, corners, creased, place, type Kit, type Sample, type Side } from './kit';

// Снаряды: приседания без штанги.

/** Небольшой мяч радиуса r: путь ball — [x, y, z]. */
export interface SmallBall { kind: 'smallball'; r: number }

/**
 * Гиря. Начало — середина рукояти (верхней перекладины), рукоять идёт вдоль x, шар — внизу, по −y; размеры — в KETTLEBELLS.
 * hold — кто её держит: 'bell' — обе руки или никто: путь bell — точка и поворот (семь чисел); 'r' и 'l' — одна рука (рукоять grip или gripL), 'rl' — по гире в каждой.
 * spin и spinL — как повёрнута гиря вокруг рукояти в руке, радианы (Body.upright — чтобы висела ровно).
 */
export interface Kettlebell { kind: 'kettlebell'; kg: number; hold?: 'bell' | 'r' | 'l' | 'rl'; spin?: number; spinL?: number }

/** Вес → радиус шара, его середина под рукоятью, дно под рукоятью, радиус рукояти и половина ширины дужки по осям, м. */
export const KETTLEBELLS: Record<number, { ball: number; drop: number; low: number; r: number; half: number }> = {
  8: { ball: 0.078, drop: 0.144, low: 0.214, r: 0.015, half: 0.056 },
  12: { ball: 0.088, drop: 0.156, low: 0.236, r: 0.016, half: 0.06 },
  16: { ball: 0.096, drop: 0.166, low: 0.253, r: 0.0165, half: 0.063 },
  20: { ball: 0.104, drop: 0.175, low: 0.27, r: 0.0165, half: 0.064 },
  24: { ball: 0.111, drop: 0.182, low: 0.284, r: 0.017, half: 0.065 },
};

/** Мяч: гладкий, с двумя тонкими швами. */
export function smallball(k: Kit, g: SmallBall) {
  const o = new THREE.Group(), put = ({ at }: Sample) => { const [x, y, z] = at.ball; o.position.set(x, y, z); };
  o.userData.moving = true;
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 56, 36), k.mat('frame'));
  for (const s of SIDES) { const seam = k.add(o, new THREE.TorusGeometry(g.r * Math.cos(0.5), 0.0022, 8, 64), k.mat('rubber'), 0, g.r * Math.sin(0.5) * s, 0); seam.rotation.x = Math.PI / 2; }
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

function oneKettlebell(k: Kit, o: THREE.Object3D, kg: number, side?: Side) {
  const { ball, drop, low, r, half } = KETTLEBELLS[kg], flat = low - drop, a = Math.acos(flat / ball), N = 40;
  // шар со срезанным дном: профиль от середины дна до верхушки
  const profile = [new THREE.Vector2(0.0001, -flat), new THREE.Vector2(ball * Math.sin(a) - 0.004, -flat)];
  for (let i = 0; i <= N; i++) { const t = a + 0.05 + ((Math.PI - a - 0.05) * i) / N; profile.push(new THREE.Vector2(Math.max(0.0001, ball * Math.sin(t)), -ball * Math.cos(t))); }
  k.add(o, creased(new THREE.LatheGeometry(profile, 64)), k.mat('plate', side), 0, -drop, 0);
  // дужка: концы уходят в шар, у него она чуть уже
  const foot = half * 0.86, y = -drop + Math.sqrt(ball * ball - foot * foot) - 0.014;
  k.tube(o, k.mat('knurl', side), [[-foot, y, 0], [-half, 0, 0], [half, 0, 0], [foot, y, 0]], r, 0.034, 22);
  // дужка вырастает из шара плавным воротником
  for (const s of SIDES) k.bar(o, k.mat('knurl', side), [s * foot, y - 0.004, 0], [s * (foot + 0.0016), y + 0.022, 0], r + 0.009, 28, r + 0.001);
  for (const s of SIDES) { // вес — спереди и сзади на шаре
    const face = k.badge(o, new THREE.SphereGeometry(ball + 0.0006, 24, 16, Math.PI / 2 - 0.62, 1.24, Math.PI / 2 - 0.62, 1.24), () => weight(kg), side);
    face.position.set(0, -drop, 0);
    face.rotation.y = s > 0 ? 0 : Math.PI;
  }
}

/** Гиря: шар с плоским дном и стальная дужка. */
export function kettlebell(k: Kit, g: Kettlebell) {
  const hold = g.hold ?? 'bell', o = () => { const e = new THREE.Group(); e.userData.moving = true; k.group.add(e); return e; };
  if (hold === 'bell') {
    const bell = o(), put = ({ at }: Sample) => { const b = at.bell; bell.position.set(b[0], b[1], b[2]); bell.quaternion.set(b[3], b[4], b[5], b[6]); };
    oneKettlebell(k, bell, g.kg);
    k.poses.push(put);
    k.reach.push((s) => { put(s); return corners(bell); });
    return;
  }
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.42 });
  for (const side of SIDES.filter((s) => hold.includes(s < 0 ? 'r' : 'l'))) {
    const hand = o(), turn = new THREE.Group();
    hand.add(turn);
    turn.rotation.x = (side > 0 ? g.spinL ?? g.spin : g.spin) ?? 0;
    oneKettlebell(k, turn, g.kg, side);
    k.poses.push((s) => place(hand, side, s));
    k.reach.push((s) => { place(hand, side, s); return corners(hand); });
  }
}

/** Надпись на гире: вес и «кг». */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.42}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.43);
  x.font = `700 ${S * 0.17}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Squats2Gear = SmallBall | Kettlebell;
export const SQUATS2 = { smallball, kettlebell };
