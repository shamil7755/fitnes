import * as THREE from 'three';
import { PLATES } from './free';
import { SIDES, creased, type Kit, type P3 } from './kit';

// Снаряды: тяги со свободным весом.

const DEG = Math.PI / 180;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Т-тяга лёжа: грудь на наклонной подушке, рычаг с блинами ходит под ней. pivot — ось рычага у пола [высота, z];
 * hold — место рукоятей вдоль рычага, lift — насколько они выше него, half — от середины, level — при каком угле рычага рукояти стоят ровно, r — радиус;
 * pad — верхний край подушки [высота, z], slope — её наклон, °, length, width, thick — размеры; foot — площадки для стоп: [высота, z, наклон, °, от середины];
 * low — угол рычага внизу, plates — блины. Угол рычага — lever, радианы.
 */
export interface TBarLying {
  kind: 'tbarlying'; pivot: [number, number]; hold: number; lift: number; half: number; level: number; r: number;
  pad: [number, number]; slope: number; length: number; width: number; thick: number; foot: [number, number, number, number]; low: number; plates: number[];
}
/** Гиря в двух руках: дужка шириной с две кисти, от середины полого уходит вниз на slope °. Где её держат (кисти — в half от середины) — в tracks.kb: [высота, z]; r — радиус дужки, ball — радиус ядра, drop — от дужки до его середины. */
export interface KettlebellRow { kind: 'kettlebell-row'; kg: number; r: number; half: number; slope: number; ball: number; drop: number; base: number }

export function tbarlying(k: Kit, g: TBarLying) {
  const { group, box, beam, bar, tube, feet, knob, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const [py, pz] = g.pivot, a = g.slope * DEG, y = 0.045;
  // точка подушки: down — вдоль неё от верхнего края, deep — вглубь от поверхности
  const onPad = (down: number, deep: number): P3 => [0, g.pad[0] - down * Math.sin(a) - deep * Math.cos(a), g.pad[1] - down * Math.cos(a) + deep * Math.sin(a)];
  beam(group, mat('pad'), onPad(0, g.thick / 2), onPad(g.length, g.thick / 2), g.width, g.thick, 0.026);
  beam(group, F, onPad(0.03, g.thick + 0.006), onPad(g.length - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  const deep = g.thick + 0.037;
  beam(group, F, onPad(0.06, deep), onPad(g.length - 0.06, deep), 0.05, 0.05);
  // стойка подушки проходит между балками рычага
  const mid = onPad(g.length * 0.52, deep), front = g.pivot[1] + 1.27 * Math.cos(g.low), rear = pz - 0.1;
  beam(group, F, [0, y, mid[2]], [0, mid[1], mid[2]], 0.05, 0.07);
  box(group, F, 0.07, 0.05, front - rear, 0, y, (front + rear) / 2);
  for (const [z, w] of [[front, 0.62], [rear, 0.62]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // упор, на который ложится рычаг между подходами
  const rest = py + 1.27 * Math.sin(g.low) - 0.045;
  box(group, F, 0.06, rest - 0.05, 0.06, 0, rest / 2 + 0.02, front);
  box(group, R, 0.17, 0.02, 0.07, 0, rest, front, 0.006);
  // гнездо оси
  for (const s of SIDES) box(group, F, 0.014, py + 0.02, 0.1, s * 0.1, (py + 0.02) / 2 + 0.02, pz, 0.005);
  box(group, F, 0.214, 0.03, 0.1, 0, 0.055, pz, 0.005);
  bar(group, S, [-0.115, py, pz], [0.115, py, pz], 0.014, 20);
  // площадки для стоп: рифлёные, наклонены вслед за голенью
  const [fy0, fz, tip, fx] = g.foot, fy = fy0 - 0.004, t = tip * DEG, plate = (x: number, l: number, d: number): P3 => [x, fy + l * Math.sin(t) + d * Math.cos(t), fz + l * Math.cos(t) - d * Math.sin(t)];
  for (const s of SIDES) {
    const Fs = mat('frame', s), Rs = mat('rubber', s), x = s * fx;
    beam(group, Fs, plate(x, -0.085, -0.016), plate(x, 0.215, -0.016), 0.15, 0.016, 0.005);
    for (let i = 0; i < 8; i++) beam(group, Rs, plate(x - 0.066, -0.07 + i * 0.038, -0.007), plate(x + 0.066, -0.07 + i * 0.038, -0.007), 0.02, 0.008, 0.002);
    for (const l of [-0.02, 0.15]) { const p = plate(x, l, -0.03); beam(group, Fs, [x, y, p[2]], p, 0.045, 0.045); }
    for (const l of [-0.02, 0.15]) { const p = plate(x, l, -0.03); box(group, Fs, Math.abs(x) + 0.02, 0.045, 0.045, x / 2, y, p[2]); }
  }
  // рычаг: две балки по бокам стойки, впереди сходятся в одну втулку с блинами. Дальше всё вдоль z
  const o = new THREE.Group();
  o.position.set(0, py, pz);
  o.userData.moving = true;
  group.add(o);
  const join = 1.2, inner = 1.4, end = 1.62;
  for (const s of SIDES) { beam(o, F, [s * 0.062, 0, -0.03], [s * 0.062, 0, join], 0.03, 0.05); bar(o, F, [s * 0.045, 0, 0], [s * 0.08, 0, 0], 0.034, 28); }
  box(o, F, 0.156, 0.05, 0.06, 0, 0, join, 0.008);
  bar(o, F, [0, 0, join], [0, 0, inner], 0.027, 28);
  bar(o, S, [0, 0, inner], [0, 0, inner + 0.02], 0.037, 28);
  bar(o, S, [0, 0, inner + 0.02], [0, 0, end], 0.025, 28);
  let z = inner + 0.022;
  for (const kg of g.plates) {
    const [r, w] = PLATES[kg], prof = [[0.025, 0], [r * 0.3, 0], [r * 0.34, w * 0.2], [r * 0.82, w * 0.2], [r * 0.86, 0], [r - 0.006, 0], [r, 0.006], [r, w - 0.006], [r - 0.006, w], [r * 0.86, w], [r * 0.82, w * 0.8], [r * 0.34, w * 0.8], [r * 0.3, w], [0.025, w]].map(([x, q]) => new THREE.Vector2(x, q));
    k.add(o, creased(new THREE.LatheGeometry(prof, 64)), mat('plate'), 0, 0, z).rotation.x = Math.PI / 2;
    z += w + 0.002;
  }
  bar(o, F, [0, 0, z], [0, 0, z + 0.028], 0.036, 30);
  // рукояти: от балок в стороны и вверх, ладони смотрят друг на друга
  const c = Math.cos(g.level), n = Math.sin(g.level), at = (s: number, l: number): P3 => [s * g.half, g.lift - l * n, g.hold + l * c];
  for (const s of SIDES) {
    const Fs = mat('frame', s), low = at(s, -0.085);
    tube(o, Fs, [[s * 0.062, 0, low[2]], [s * g.half, 0, low[2]], low, at(s, 0.075)], 0.0145, 0.035, 20);
    beam(o, Fs, [s * 0.075, 0, low[2] - 0.12], [s * (g.half - 0.05), 0, low[2]], 0.024, 0.024);
    k.handle(o, at(s, -0.055), at(s, 0.08), g.r, s);
  }
  knob(group, [0, mid[1] - 0.12, mid[2] + 0.035], [0, mid[1] - 0.12, mid[2] + 0.075]);
  k.poses.push(({ lever = g.low }) => { o.rotation.x = -lever; });
  k.reach.push(({ lever: q = g.low }) => { const r = PLATES[g.plates[0]][0], m = inner + 0.04, l = V(0, py + Math.sin(q) * m, pz + Math.cos(q) * m); return [V(0, py + Math.sin(q) * end, pz + Math.cos(q) * end), ...SIDES.flatMap((s) => [l.clone().setX(s * r), l.clone().add(V(0, s * r * Math.cos(q), -s * r * Math.sin(q)))])]; });
}

export function kettlebell(k: Kit, g: KettlebellRow) {
  const { mat } = k, o = new THREE.Group(), P = mat('plate'), R = g.ball, w = 0.106, fall = (x: number) => (g.half - x) * Math.tan(g.slope * DEG);
  o.userData.moving = true;
  k.group.add(o);
  // ядро с плоским дном и плечиками под дужку
  const prof: THREE.Vector2[] = [new THREE.Vector2(0.0001, -g.base)];
  const from = Math.asin(Math.min(1, g.base / R));
  prof.push(new THREE.Vector2(R * Math.cos(from) - 0.006, -g.base));
  for (let i = 0; i <= 28; i++) { const t = -from + 0.05 + (Math.PI / 2 + from - 0.05) * i / 28; prof.push(new THREE.Vector2(Math.max(0.0001, R * Math.cos(t)), R * Math.sin(t))); }
  k.add(o, creased(new THREE.LatheGeometry(prof, 64)), P, 0, -g.drop, 0);
  const side = (s: number): P3[] => [[s * R * 0.66, -g.drop + R * 0.5, 0], [s * (w + 0.004), fall(w) - 0.03, 0], [s * w, fall(w), 0]];
  k.tube(o, mat('steel'), [...side(-1), [0, fall(0), 0], ...side(1).reverse()], g.r, 0.022, 26);
  // вес на обеих сторонах ядра
  for (const s of SIDES) {
    const face = k.badge(o, new THREE.SphereGeometry(R + 0.0012, 24, 16, (s > 0 ? Math.PI / 2 : -Math.PI / 2) - 0.6, 1.2, Math.PI / 2 - 0.6, 1.2), () => weight(g.kg));
    face.position.y = -g.drop;
  }
  const put = ([y, z, tilt = 0]: number[]) => { o.position.set(0, y, z); o.rotation.x = tilt; };
  k.poses.push(({ at }) => { if (at.kb) put(at.kb); });
  k.reach.push(({ at }) => (at.kb ? [[-R, 0, 0], [R, 0, 0], [0, 0, R], [0, 0, -R], [0, -g.base, 0]].map(([x, y, z]) => V(x, at.kb[0] - g.drop + y, at.kb[1] + z)) : []));
}

/** Надпись на гире: вес и «КГ» под ним. */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.36}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.43);
  x.font = `700 ${S * 0.15}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.7);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type RowsGear = TBarLying | KettlebellRow;
export const ROWS = { tbarlying, 'kettlebell-row': kettlebell };
