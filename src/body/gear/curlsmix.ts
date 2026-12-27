import * as THREE from 'three';
import { creased, SIDES, type Kit, type P3 } from './kit';

// Снаряды: сгибания со штангой и на блоке, армрестлинг на блоке.

const DEG = Math.PI / 180;

/**
 * Скамья Скотта с обратной посадкой: сидят лицом к скату, грудь лежит на нём, руки свешены через верх на крутую сторону.
 * top — верхнее ребро [высота, z], slope и length — скат под грудью (спускается к −z), steep и drop — крутая сторона (к +z): наклон к полу, ° и длина.
 * seat — [верх сиденья, z его середины, наклон вперёд °, ширина, длина].
 */
export interface CurlReverse { kind: 'curlreverse'; top: [number, number]; slope: number; length: number; steep: number; drop: number; width: number; thick: number; seat: [number, number, number, number, number] }

/** Многоугольник со скруглёнными углами: [x, y, сколько срезано с каждой стороны угла]. */
function soft(pts: [number, number, number][]) {
  const s = new THREE.Shape(), n = pts.length, P = pts.map(([x, y]) => new THREE.Vector2(x, y));
  P.forEach((p, i) => {
    const r = pts[i][2], a = P[(i + n - 1) % n].clone().sub(p).normalize().multiplyScalar(r).add(p), b = P[(i + 1) % n].clone().sub(p).normalize().multiplyScalar(r).add(p);
    if (i) s.lineTo(a.x, a.y); else s.moveTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  return s;
}

export function curlreverse(k: Kit, g: CurlReverse) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const s = g.slope * DEG, p = g.steep * DEG, [yt, zt] = g.top, [ys, zs, tilt, ws, ls] = g.seat;
  // точки обеих сторон: along — вниз от ребра, deep — вглубь
  const slope = (along: number, deep: number): P3 => [0, yt - along * Math.sin(s) - deep * Math.cos(s), zt - along * Math.cos(s) + deep * Math.sin(s)];
  const steep = (along: number, deep: number): P3 => [0, yt - along * Math.sin(p) - deep * Math.cos(p), zt + along * Math.cos(p) - deep * Math.sin(p)];
  // подушка — один «домик» с круглым верхом
  const half = (Math.PI - s - p) / 2, b = 0.012, deep = g.thick / Math.sin(half), inner: P3 = [0, yt - deep * Math.sin(p + half), zt + deep * Math.cos(p + half)];
  const flat = ([, y, z]: P3, r: number): [number, number, number] => [z, y, r];
  const shape = soft([flat(slope(g.length, g.thick), 0.014), flat(slope(g.length, 0), 0.018), flat([0, yt, zt], 0.075), flat(steep(g.drop, 0), 0.018), flat(steep(g.drop, g.thick), 0.014), flat(inner, 0.004)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: g.width - 2 * b, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 });
  geo.rotateY(-Math.PI / 2).translate(g.width / 2 - b, 0, 0);
  k.add(group, creased(geo), mat('pad'));
  // под подушками — листы, под ними стойка: труба в трубе
  beam(group, F, slope(deep * 0.95, g.thick + 0.006), slope(g.length - 0.02, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  beam(group, F, steep(deep * 0.95, g.thick + 0.006), steep(g.drop - 0.02, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  const zc = inner[2] - 0.028, high = inner[1] - 0.075;
  box(group, F, 0.075, 0.44, 0.075, 0, 0.26, zc);
  box(group, S, 0.055, high - 0.42, 0.055, 0, (high + 0.42) / 2, zc, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.482, zc, 0.006);
  knob(group, [0, 0.42, zc + 0.036], [0, 0.42, zc + 0.075], 0.024);
  for (let i = 0; i < 4; i++) bar(group, R, [0, 0.53 + i * 0.03, zc + 0.0274], [0, 0.53 + i * 0.03, zc + 0.0282], 0.0055, 14);
  for (const e of SIDES) beam(group, F, [e * 0.03, high - 0.05, zc], [e * g.width * 0.3, slope(g.length * 0.72, g.thick + 0.012)[1], slope(g.length * 0.72, g.thick + 0.02)[2]], 0.03, 0.03); // подкосы к скату
  // сиденье наклонено вперёд, стоит на своей стойке
  const a = tilt * DEG, seat = (along: number, down: number): P3 => [0, ys - along * Math.sin(a) - down * Math.cos(a), zs + along * Math.cos(a) - down * Math.sin(a)];
  beam(group, mat('pad'), seat(-ls / 2, 0.034), seat(ls / 2, 0.034), ws, 0.068, 0.028);
  beam(group, F, seat(-ls / 2 + 0.03, 0.074), seat(ls / 2 - 0.03, 0.074), ws * 0.7, 0.012, 0.004);
  const under = seat(0, 0.08)[1];
  box(group, F, 0.075, 0.28, 0.075, 0, 0.18, zs);
  box(group, S, 0.055, under - 0.26, 0.055, 0, (under + 0.26) / 2, zs, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.322, zs, 0.006);
  knob(group, [0, 0.27, zs - 0.036], [0, 0.27, zs - 0.075], 0.024);
  // рама на полу: передняя опора — впереди носков
  const rear = zs - 0.17, front = zc + 0.38;
  box(group, F, 0.07, 0.05, front - rear, 0, 0.036, (front + rear) / 2);
  for (const [z, w] of [[rear, 0.5], [front, 0.62]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  beam(group, F, [0, 0.06, zc + 0.2], [0, 0.32, zc + 0.03], 0.045, 0.045);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CurlsmixGear = CurlReverse;
export const CURLSMIX = { curlreverse };
