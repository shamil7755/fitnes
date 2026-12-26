import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';

// Общие детали кардиотренажёров, на которых работают стоя: кожухи, диски, площадка для стопы, консоль, ножки.

type ZY = readonly [number, number];
const TAU = Math.PI * 2;

/** Круг из n точек. */
const circle = (z: number, y: number, r: number, n: number) => Array.from({ length: n }, (_, i) => new THREE.Vector2(z + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)));
/** Замкнутый контур [z, y] со скруглёнными углами. */
function outline(pts: ZY[], corner: number) {
  const n = pts.length, at = (i: number) => new THREE.Vector2(...pts[(i + n) % n]);
  return pts.flatMap((_, i) => {
    const p = at(i), a = at(i - 1).sub(p), b = at(i + 1).sub(p), c = Math.min(corner, a.length() * 0.49, b.length() * 0.49);
    return new THREE.QuadraticBezierCurve(p.clone().addScaledVector(a.normalize(), c), p, p.clone().addScaledVector(b.normalize(), c)).getPoints(12);
  });
}
/**
 * Плоская фигура с окнами, вытянутая поперёк машины: x — середина, w — ширина, bevel — скругление краёв.
 * Нормали заданы точно, а не усреднены по граням: большие щёки остаются плоскими, а края — гладкими.
 */
function across(rim: THREE.Vector2[], holes: THREE.Vector2[][], x: number, w: number, bevel: number, seg: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], caps: THREE.Vector2[][] = [], { isClockWise, triangulateShape } = THREE.ShapeUtils;
  const point = (e: number, p: THREE.Vector2, a: number, b: number, n: THREE.Vector2) => { pos.push(x + e, p.y, p.x); nor.push(a, b * n.y, b * n.x); };
  [rim, ...holes].forEach((list, h) => {
    const c = isClockWise(list) === !h ? [...list].reverse() : list, n = c.length, from = pos.length / 3, rows = 2 * (seg + 1);
    // наружу от детали; у длинного прямого края вес больше, поэтому он не «заваливается» к скруглению
    const out = c.map((_, i) => { const d = c[(i + 1) % n].clone().sub(c[(i + n - 1) % n]); return new THREE.Vector2(d.y, -d.x).normalize(); });
    for (let j = 0; j < rows; j++) {
      const side = j > seg ? 1 : -1, a = ((j > seg ? j - seg - 1 : j - seg) / seg) * (Math.PI / 2), inset = bevel * (1 - Math.cos(a));
      c.forEach((p, i) => point(side * (w / 2 - bevel) + bevel * Math.sin(a), p.clone().addScaledVector(out[i], -inset), Math.sin(a), Math.cos(a), out[i]));
      if (j) for (let i = 0; i < n; i++) { const q = (i + 1) % n, l = from + (j - 1) * n, r = from + j * n; idx.push(l + i, r + i, l + q, r + i, r + q, l + q); }
    }
    caps.push(c.map((p, i) => p.clone().addScaledVector(out[i], -bevel)));
  });
  const flat = caps.flat(), faces = triangulateShape(caps[0], caps.slice(1)), none = new THREE.Vector2();
  for (const e of SIDES) {
    const from = pos.length / 3;
    for (const p of flat) point((e * w) / 2, p, e, 0, none);
    for (const [a, b, c] of faces) { // обход граней: снаружи — против часовой стрелки
      const turn = flat[b].clone().sub(flat[a]).cross(flat[c].clone().sub(flat[a])) * e > 0;
      idx.push(from + a, from + (turn ? c : b), from + (turn ? b : c));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  return g;
}

/** Кожух: боковой контур [z, y], вытянутый поперёк. holes — сквозные круглые окна [z, y, радиус]. */
export function shell(k: Kit, to: THREE.Object3D, m: THREE.Material, pts: ZY[], { x = 0, w, corner = 0.05, bevel = 0.012, holes = [] }: { x?: number; w: number; corner?: number; bevel?: number; holes?: [number, number, number][] }) {
  return k.add(to, across(outline(pts, corner), holes.map(([z, y, r]) => circle(z, y, r, 48)), x, w, bevel, 5), m);
}

/** Диск с осью x: n круглых окон радиуса hole на расстоянии ring от оси. */
export function disc(k: Kit, to: THREE.Object3D, m: THREE.Material, { r, w, x = 0, n = 0, hole = 0, ring = 0, turn = 0 }: { r: number; w: number; x?: number; n?: number; hole?: number; ring?: number; turn?: number }) {
  const holes = Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * TAU; return circle(ring * Math.sin(a), ring * Math.cos(a), hole, 32); });
  return k.add(to, across(circle(0, 0, r, 80), holes, x, w, 0.003, 2), m);
}

/**
 * Площадка для стопы: рифлёная резина в неглубоком лотке с бортиком спереди и по бокам. Верх — в y = 0, начало — под голеностопом;
 * back и front — края от него, half — половина ширины.
 */
export function footplate(k: Kit, to: THREE.Object3D, { x, half, back, front, wall = 0.02 }: { x: number; half: number; back: number; front: number; wall?: number }) {
  const { box, tube, mat } = k, F = mat('frame'), R = mat('rubber'), len = front + back, zc = (front - back) / 2;
  box(to, F, half * 2 + 0.012, 0.014, len + 0.008, x, -0.014, zc, 0.006);
  box(to, R, half * 2 - 0.004, 0.008, len - 0.008, x, -0.0058, zc, 0.003);
  for (let z = -back + 0.03; z < front - 0.03; z += 0.026) box(to, R, half * 2 - 0.03, 0.003, 0.011, x, -0.0012, z, 0.0012);
  // бортик: сзади открыт, чтобы легко встать; нижний валик закрывает просвет под скруглёнными углами
  const e = half + 0.001, y = wall - 0.007, rim = (h: number, from: number): P3[] => [[x - e, h, from], [x - e, h, front], [x + e, h, front], [x + e, h, from]];
  tube(to, R, [[x - e, -0.006, -back + 0.004], ...rim(y, -back + 0.05), [x + e, -0.006, -back + 0.004]], 0.0085, 0.04, 14);
  tube(to, R, rim(0.002, -back + 0.045), 0.0085, 0.04, 14);
  for (const s of SIDES) box(to, R, 0.009, wall, len - 0.075, x + s * e, wall / 2 - 0.012, zc + 0.018, 0.003);
  box(to, R, half * 2 - 0.05, wall, 0.009, x, wall / 2 - 0.012, front, 0.003);
}

/** Консоль с экраном: середина в точке p, экран повёрнут к человеку и наклонён на tilt ° от отвесного. */
export function panel(k: Kit, to: THREE.Object3D, p: P3, { w, h, tilt }: { w: number; h: number; tilt: number }) {
  const { box, bar, mat } = k, o = new THREE.Group(), th = 0.042;
  o.position.set(p[0], p[1], p[2]);
  o.rotation.set((-tilt * Math.PI) / 180, Math.PI, 0, 'YXZ');
  to.add(o);
  box(o, mat('pad'), w, h, th, 0, 0, 0, 0.018);
  box(o, mat('rubber'), w - 0.03, h - 0.03, 0.006, 0, 0, th / 2, 0.003);
  const face = k.badge(o, new THREE.PlaneGeometry(w * 0.72, h * 0.56), screen);
  face.position.set(0, h * 0.1, th / 2 + 0.0036);
  // клавиши под экраном: средняя больше остальных
  for (let i = -2; i <= 2; i++) bar(o, mat(i ? 'frame' : 'steel'), [i * w * 0.15, -h * 0.33, th / 2 + 0.002], [i * w * 0.15, -h * 0.33, th / 2 + 0.007], i ? 0.0085 : 0.012, 20);
  return o;
}

/** Экран консоли: время, пульс и столбики нагрузки. */
function screen() {
  const cv = document.createElement('canvas'), W = 512, H = 300;
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d')!;
  x.fillStyle = '#0d1a26';
  x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill();
  x.textBaseline = 'middle';
  x.fillStyle = '#e9f6ff';
  x.font = '700 80px Unbounded, Manrope, sans-serif';
  x.fillText('18:24', 34, 76);
  x.fillStyle = '#7fd4ee';
  x.font = '700 34px Manrope, sans-serif';
  x.textAlign = 'right';
  x.fillText('ПУЛЬС', W - 34, 48);
  x.font = '700 50px Unbounded, Manrope, sans-serif';
  x.fillText('128', W - 34, 96);
  [3, 4, 5, 5, 6, 7, 7, 6, 5, 6, 7, 5, 4, 3].forEach((v, i) => { x.fillStyle = i < 8 ? '#5cc6e6' : '#33566a'; x.fillRect(34 + i * 32, H - 28 - v * 15, 22, v * 15); });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Поперечная опора рамы на полу: труба от края до края, заглушки и регулируемые ножки. */
export function stance(k: Kit, to: THREE.Object3D, z: number, half: number) {
  const { box, bar, mat } = k;
  box(to, mat('frame'), half * 2, 0.052, 0.07, 0, 0.052, z, 0.012);
  for (const s of SIDES) {
    box(to, mat('rubber'), 0.03, 0.058, 0.076, s * (half + 0.006), 0.052, z, 0.012);
    bar(to, mat('steel'), [s * (half - 0.05), 0.012, z], [s * (half - 0.05), 0.03, z], 0.008, 14);
    bar(to, mat('rubber'), [s * (half - 0.05), 0, z], [s * (half - 0.05), 0.014, z], 0.027, 24, 0.02);
  }
}
