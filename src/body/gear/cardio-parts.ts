import * as THREE from 'three';
import { creased, type Kit, type P3 } from './kit';

// Общие детали кардиотренажёров: кожух, экран, ремешок, регулируемые опоры, обтекаемые формы.

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Пластина в плоскости вида сбоку: контур в точках (z, y), толщина wide вдоль x, середина в x. Рёбра скруглены на bevel. */
export function plate(k: Kit, to: THREE.Object3D, m: THREE.Material, shape: THREE.Shape, wide: number, x: number, bevel = 0.008, steps = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: wide - 2 * bevel, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: steps });
  g.translate(0, 0, -wide / 2 + bevel);
  g.rotateY(-Math.PI / 2);
  return k.add(to, creased(g), m, x);
}

/** Контур вокруг двух кругов [высота, вдоль, радиус]: дуги и общие касательные — «капля». */
export function drop([y1, z1, r1]: P3, [y2, z2, r2]: P3) {
  const d = Math.hypot(y2 - y1, z2 - z1), to = Math.atan2(y2 - y1, z2 - z1), a = Math.acos((r1 - r2) / d), s = new THREE.Shape();
  s.absarc(z1, y1, r1, to + a, to - a + Math.PI * 2, false);
  s.absarc(z2, y2, r2, to - a, to + a, false);
  s.closePath();
  return s;
}

/** Окно в кожухе: часть кольца между радиусами r0 и r1 вокруг точки (z, y), от угла a0 до a1. */
export function slot(y: number, z: number, r0: number, r1: number, a0: number, a1: number) {
  const p = new THREE.Path();
  p.absarc(z, y, r1, a0, a1, false);
  p.absarc(z, y, r0, a1, a0, true);
  p.closePath();
  return p;
}

/** Обтекаемая форма вдоль z: сечения [z, половина ширины, верх, толщина] — скруглённые прямоугольники; n — насколько они «квадратные». */
export function loft(cuts: [number, number, number, number][], n = 2.8, seg = 32) {
  const pos: number[] = [], idx: number[] = [], p = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / n);
  for (const [z, w, top, h] of cuts) for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; pos.push(w * p(Math.cos(a)), top - h / 2 + (h / 2) * p(Math.sin(a)), z); }
  for (let r = 0; r + 1 < cuts.length; r++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = r * seg + i, b = r * seg + j, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  for (const [r, flip] of [[0, true], [cuts.length - 1, false]] as const) {
    const [z, , top, h] = cuts[r], c = pos.length / 3;
    pos.push(0, top - h / 2, z);
    for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg); idx.push(...(flip ? [c, b, a] : [c, a, b])); }
  }
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Ремешок: лента шириной wide вдоль z по ломаной pts (точки x, y), толщина thick — наружу от дуги. Углы сглажены. */
export function ribbon(pts: [number, number][], wide: number, thick = 0.0028) {
  const line = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), false, 'centripetal').getPoints(pts.length * 4), last = line.length - 1;
  const area = line.reduce((sum, p, i) => { const q = line[i === last ? 0 : i + 1]; return sum + p.x * q.y - q.x * p.y; }, 0), t = area > 0 ? thick : -thick;
  const out = line.map((p, i) => { const d = line[Math.min(last, i + 1)].clone().sub(line[Math.max(0, i - 1)]).normalize(); return new THREE.Vector2(p.x + d.y * t, p.y - d.x * t); });
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...line.map((p) => new THREE.Vector2(p.x, p.y)), ...out.reverse()]), { depth: wide, bevelEnabled: false });
  g.translate(0, 0, -wide / 2);
  return creased(g);
}

/** Ремешок поверх стопы, которая вдоль меняет высоту: края идут каждый по своей ломаной — a при z = za, b при z = zb (точек поровну), толщина thick — наружу от дуги. */
export function wrap(a: [number, number][], b: [number, number][], za: number, zb: number, thick = 0.0028) {
  const smooth = (pts: [number, number][]) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), false, 'centripetal').getPoints(pts.length * 4);
  const edges = [smooth(a), smooth(b)].map((line, e) => {
    const last = line.length - 1, area = line.reduce((sum, p, i) => { const q = line[i === last ? 0 : i + 1]; return sum + p.x * q.y - q.x * p.y; }, 0), t = area > 0 ? thick : -thick, z = e ? zb : za;
    return { inner: line.map((p) => V(p.x, p.y, z)), outer: line.map((p, i) => { const d = line[Math.min(last, i + 1)].clone().sub(line[Math.max(0, i - 1)]).normalize(); return V(p.x + d.y * t, p.y - d.x * t, z); }) };
  });
  // четыре грани ленты: снаружи, передний край, изнутри, задний край
  const rings = [edges[0].outer, edges[1].outer, edges[1].inner, edges[0].inner], n = rings[0].length, P: number[] = [], flip = a[0][0] < a[a.length - 1][0];
  const quad = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3) => { for (const v of flip ? [p, r, q, p, s, r] : [p, q, r, p, r, s]) P.push(v.x, v.y, v.z); };
  for (let k = 0; k < 4; k++) for (let i = 0; i < n - 1; i++) quad(rings[k][i], rings[(k + 1) % 4][i], rings[(k + 1) % 4][i + 1], rings[k][i + 1]);
  quad(rings[3][0], rings[2][0], rings[1][0], rings[0][0]);
  quad(rings[0][n - 1], rings[1][n - 1], rings[2][n - 1], rings[3][n - 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  return creased(g);
}

/** Регулируемые опоры в точках [x, z]: резиновая пята на винте под балкой, низ которой на высоте under. */
export function levels(k: Kit, to: THREE.Object3D, at: (readonly [number, number])[], under: number) {
  for (const [x, z] of at) {
    k.bar(to, k.mat('rubber'), [x, 0.001, z], [x, 0.017, z], 0.026, 28, 0.021);
    k.bar(to, k.mat('steel'), [x, 0.017, z], [x, under + 0.004, z], 0.0065, 14);
    k.bar(to, k.mat('steel'), [x, under - 0.008, z], [x, under, z], 0.0125, 6);
  }
}

/** Экран: корпус w × h, середина в at, лицом вдоль направления (0, sin tilt, −cos tilt) — вверх и к человеку. draw рисует на чёрном стекле. */
export function screen(k: Kit, to: THREE.Object3D, at: P3, w: number, h: number, tilt: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const { box, mat } = k, o = new THREE.Group();
  o.position.set(at[0], at[1], at[2]);
  // у корпуса лицо — вдоль +z, верх — вдоль +y; разворачиваем к человеку и запрокидываем
  o.rotation.set(-tilt * Math.PI / 180, Math.PI, 0, 'YXZ');
  to.add(o);
  box(o, mat('plate'), w, h, 0.034, 0, 0, -0.018, 0.014);
  box(o, mat('rubber'), w - 0.022, h - 0.022, 0.004, 0, 0, -0.0005, 0.002);
  const face = k.badge(o, new THREE.PlaneGeometry(w - 0.036, h - 0.036), () => {
    const cv = document.createElement('canvas'), x = (cv.width = 640, cv.height = Math.round((640 * (h - 0.036)) / (w - 0.036)), cv.getContext('2d')!);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    draw(x, cv.width, cv.height);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });
  face.position.z = 0.0022;
  return o;
}

/** Цифры на экране: крупное время, под ним подпись и столбики темпа. */
export function readout(big: string, small: string) {
  return (x: CanvasRenderingContext2D, w: number, h: number) => {
    x.fillStyle = 'rgba(235,244,255,.95)';
    x.font = `700 ${h * 0.34}px Unbounded, Manrope, sans-serif`;
    x.fillText(big, w / 2, h * 0.27);
    x.fillStyle = 'rgba(235,244,255,.6)';
    x.font = `700 ${h * 0.12}px Manrope, sans-serif`;
    x.fillText(small, w / 2, h * 0.53);
    const bars = [0.35, 0.5, 0.65, 0.55, 0.8, 0.7, 0.9, 0.75, 1, 0.85, 0.6, 0.45], bw = (w * 0.8) / bars.length;
    bars.forEach((v, i) => { x.fillStyle = i < 8 ? 'rgba(235,244,255,.85)' : 'rgba(235,244,255,.3)'; x.fillRect(w * 0.1 + i * bw, h * 0.93 - v * h * 0.27, bw * 0.68, v * h * 0.27); });
  };
}
