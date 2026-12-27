import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { road } from './cardio2';
import { PLATES, plateGeometry, SHAFT } from './free';
import { creased, SIDES, type Kit, type P3 } from './kit';

// Снаряды: силовой экстрим — сани на привязи, рамы, йок, бревно, камни, покрышка.

/** Лента на теле в осях кости: c — середина среза, u и n — его оси, skin — ряды поперёк ленты через step, от середины до кожи, мм; arc — от какой точки до какой она видна (без него — кругом). */
export interface Band { c: number[]; u: number[]; n: number[]; step: number; skin: number[][]; arc?: [number, number] }
/**
 * Сани на привязи к упряжи или поясу: belt — лента вокруг груди или таза, straps — лямки, rings — кольца сзади (всё — в осях кости, путь harness — её место и поворот).
 * tail — стропа от пояса по крестцу до кольца (точки в тех же осях, ширина — вдоль x). long — от середины колец до проушины саней, eye — её высота, yoke — где сходятся две ветви (0 — кольцо одно), line — стропа или цепь. Путь sled — проушина по z. road — полоса под ногами (путь belt).
 */
export interface TowSled { kind: 'towsled'; eye: number; long: number; yoke: number; line: 'strap' | 'chain'; plates: number[]; belt: Band; straps: Band[]; tail?: number[][]; rings: number[][]; road: { loop: number; marks: number; top: number; length: number; width: number; z: number } }

/** Полоса под ногами (см. road): движется путём belt, середина — на z = 0. */
interface Way { loop: number; marks: number; top: number; length: number; width: number }
/** Йок на плечах: перекладина радиуса r, стойки радиуса post на ±x, high — от перекладины вниз до полозьев. Путь yoke — середина перекладины и поворот. */
export interface WalkYoke { kind: 'walkyoke'; x: number; r: number; post: number; high: number; plates: number[]; road?: Way }
/** Рама «рикша», сзади открытая: рукояти вдоль стоп на half от середины и на rise выше опор, r — их радиус, plates — блины на каждом из четырёх штырей. Путь frame — середина между рукоятями [x, y, z]. */
export interface Rickshaw { kind: 'rickshaw'; half: number; rise: number; r: number; plates: number[]; road?: Way }
/**
 * Колесо Конана: стойка с осью слева от человека на расстоянии R (на z = 0), от неё — балка радиуса r на высоте high, блины на ней plates.
 * Дорожка — часть круга: за повтор она поворачивается на turn (рад), на этом угле marks меток. Пути: beam — балка у человека [высота, z], wheel — доля повтора (полный оборот).
 */
export interface ConanWheel { kind: 'conanwheel'; r: number; R: number; high: number; turn: number; marks: number; top: number; plates: number[] }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), TAU = Math.PI * 2;
/** Часть снаряда, которая двигается сама. */
const part = (k: Kit, to: THREE.Object3D = k.group) => { const o = new THREE.Group(); o.userData.moving = true; to.add(o); return o; };

/** Лента по коже: снаружи, изнутри и кромки. */
function bandGeometry({ c, u, n, step, skin, arc }: Band, thick: number) {
  const rows = skin.length, count = skin[0].length, [from, to] = arc ?? [0, count], N = V(...n as [number, number, number]), U = V(...u as [number, number, number]), W = N.clone().cross(U), C = V(...c as [number, number, number]);
  const at = (i: number, j: number, out: number) => { const q = ((j % count) + count) % count, a = (j / count) * TAU, r = skin[i][q] / 1000 + out; return C.clone().addScaledVector(N, (i - (rows - 1) / 2) * step).addScaledVector(U, Math.cos(a) * r).addScaledVector(W, Math.sin(a) * r); };
  const pos: number[] = [], idx: number[] = [], sheet = (lines: ((j: number) => THREE.Vector3)[]) => {
    const start = pos.length / 3, wide = to - from + 1;
    for (const line of lines) for (let j = from; j <= to; j++) pos.push(...line(j).toArray());
    for (let i = 0; i + 1 < lines.length; i++) for (let j = 0; j < wide - 1; j++) { const a = start + i * wide + j, b = a + wide; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  const all = skin.map((_, i) => i);
  sheet(all.map((i) => (j) => at(i, j, thick)));
  sheet([...all].reverse().map((i) => (j) => at(i, j, 0.0004)));
  sheet([(j) => at(0, j, 0.0004), (j) => at(0, j, thick)]);
  sheet([(j) => at(rows - 1, j, thick), (j) => at(rows - 1, j, 0.0004)]);
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Плоская лента между двумя подвижными точками; flat — куда смотрит её ширина. */
function webbing(k: Kit, w: number, t: number, to: THREE.Object3D = k.group) {
  const o = k.add(to, new THREE.BoxGeometry(w, 1, t), k.mat('cord')), x = V(), y = V(), z = V(), m = new THREE.Matrix4();
  o.userData.live = true;
  o.scale.setScalar(0); // пока не натянута, в кадр не вписывается
  return (a: THREE.Vector3, b: THREE.Vector3, flat: THREE.Vector3) => {
    y.copy(b).sub(a);
    o.scale.set(1, y.length(), 1);
    y.normalize();
    x.copy(flat).addScaledVector(y, -flat.dot(y)).normalize();
    z.copy(x).cross(y);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    o.position.copy(a).add(b).multiplyScalar(0.5);
  };
}

/** Звенья цепи вдоль −y от нуля на длину long: овалы из прутка, через один повёрнуты на четверть оборота. */
function chainGeometry(long: number, pitch = 0.036, wire = 0.0048) {
  const n = Math.max(1, Math.round(long / pitch)), step = long / n, R = 0.0125, list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(R, wire, 7, 16), p = g.attributes.position, half = step / 2 + wire - R;
    for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) + Math.sign(Math.round(p.getY(v) * 1e6)) * half);
    if (i % 2) g.rotateY(Math.PI / 2);
    list.push(g.translate(0, -(i + 0.5) * step, 0).toNonIndexed());
  }
  const out = mergeGeometries(list)!;
  list.forEach((g) => g.dispose());
  return out;
}

/** Низкие сани с одной проушиной впереди: в своих осях она стоит на z = 0, пол — y = 0, сани уходят назад. Возвращает высоту и длину. */
function lowSled(k: Kit, o: THREE.Object3D, h: number, plates: number[]) {
  const { box, bar, beam, tube, add, mat } = k, F = mat('frame'), S = mat('steel'), xs = 0.235, nose = -0.2, tail = -0.78, pin = -0.49;
  for (const s of SIDES) {
    const x = s * xs;
    box(o, F, 0.062, 0.046, nose - tail, x, 0.032, (nose + tail) / 2, 0.01);
    box(o, S, 0.068, 0.008, nose - tail, x, 0.0045, (nose + tail) / 2, 0.003);
    beam(o, S, [x, 0.005, nose - 0.004], [x, 0.082, nose + 0.075], 0.068, 0.008, 0.003);
    beam(o, S, [x, 0.005, tail + 0.004], [x, 0.045, tail - 0.045], 0.068, 0.008, 0.003);
    // дышло: две трубы сходятся к проушине
    tube(o, F, [[x, 0.05, nose - 0.05], [x * 0.92, h * 0.8, nose + 0.05], [s * 0.012, h, -0.012]], 0.0135, 0.06, 16);
  }
  const ring = add(o, new THREE.TorusGeometry(0.021, 0.0055, 12, 32), S, 0, h, 0.006);
  ring.rotation.y = Math.PI / 2;
  bar(o, S, [-0.02, h, -0.014], [0.02, h, -0.014], 0.013, 20);
  for (const z of [nose - 0.06, tail + 0.06]) box(o, F, xs * 2 - 0.05, 0.04, 0.055, 0, 0.034, z, 0.008);
  box(o, F, xs * 2 - 0.05, 0.012, 0.44, 0, 0.058, pin, 0.004);
  let y = 0.0645;
  for (const kg of plates) { const [r, w] = PLATES[kg]; add(o, plateGeometry(r, w).rotateZ(Math.PI / 2), mat('plate'), 0, y + w / 2, pin); y += w + 0.001; }
  bar(o, S, [0, 0.056, pin], [0, y + 0.13, pin], 0.0245, 32);
  bar(o, F, [0, y + 0.004, pin], [0, y + 0.03, pin], 0.042, 32);
  return { top: y + 0.13, tail: tail - 0.045, pin, half: xs + 0.034 };
}

export function towsled(k: Kit, g: TowSled) {
  const { group, box, bar, add, mat } = k, S = mat('steel'), P = mat('pad'), strip = new THREE.Group();
  strip.position.z = g.road.z;
  group.add(strip);
  road({ ...k, group: strip }, { kind: 'road', ...g.road });
  const sled = part(k), ey = g.eye - g.road.top, size = lowSled(k, sled, ey, g.plates);
  sled.position.y = g.road.top;

  // ---------- упряжь: ленты по коже, кольца в накладках ----------
  const body = part(k), rings = g.rings.map((p) => V(...p as [number, number, number])), C = V(...g.belt.c as [number, number, number]), N = V(...g.belt.n as [number, number, number]);
  for (const s of g.straps) add(body, bandGeometry(s, 0.005), P);
  add(body, bandGeometry(g.belt, 0.007), P);
  if (g.tail) for (let i = 1; i < g.tail.length; i++) k.beam(body, mat('cord'), g.tail[i - 1] as unknown as P3, g.tail[i] as unknown as P3, 0.036, 0.005, 0.002);
  if (!g.tail) for (const p of rings) {
    const o = new THREE.Group(), out = p.clone().sub(C).addScaledVector(N, -p.clone().sub(C).dot(N)).normalize();
    o.position.copy(p);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(N.clone().cross(out), N, out));
    body.add(o);
    box(o, mat('rubber'), 0.05, 0.05, 0.012, 0, 0, -0.012, 0.005);
    add(o, new THREE.TorusGeometry(0.019, 0.0042, 12, 32), S, 0, -0.012, 0.004);
  }

  // ---------- привязь ----------
  const chain = g.line === 'chain', span = g.long - g.yoke, clip = 0.05, far = part(k), knot = part(k), straps = chain ? [] : [webbing(k, 0.032, 0.006)], arms = g.yoke ? rings.map(() => webbing(k, 0.028, 0.005)) : [];
  if (chain) add(far, chainGeometry(span - clip), S);
  bar(far, S, [0, -span + clip + 0.004, 0], [0, -span + 0.012, 0], 0.007, 14); // карабин у саней
  if (g.yoke || g.tail) add(knot, new THREE.TorusGeometry(0.02, 0.0052, 12, 32), S); else box(knot, mat('rubber'), 0.038, 0.05, 0.016, 0, -0.05, 0, 0.005);
  const eye = V(), M = V(), J = V(), d = V(), flat = V(), at = rings.map(() => V()), q = new THREE.Quaternion(), o = V();
  k.poses.push(({ at: t }) => {
    const h = t.harness, z = t.sled?.[0];
    if (!h || z === undefined) return;
    sled.position.z = z;
    body.position.fromArray(h);
    body.quaternion.fromArray(h, 3);
    q.fromArray(h, 3); o.fromArray(h);
    M.set(0, 0, 0);
    rings.forEach((p, i) => M.add(at[i].copy(p).applyQuaternion(q).add(o)));
    M.divideScalar(rings.length);
    eye.set(0, g.eye, z);
    d.copy(M).sub(eye).normalize();
    J.copy(M).addScaledVector(d, -g.yoke);
    far.position.copy(J);
    far.quaternion.setFromUnitVectors(UP, d);
    knot.position.copy(J);
    knot.quaternion.copy(far.quaternion);
    flat.set(0.55, 0, 0).add(V(1, 0, 0).cross(d)); // лента стоит почти на ребре: так её видно и сбоку, и сверху
    straps[0]?.(J, eye.clone().addScaledVector(d, clip), flat);
    arms.forEach((set, i) => set(at[i], J, V(0, 1, 0)));
  });
  const r0 = Math.max(...g.plates.map((kg) => PLATES[kg][0]));
  k.reach.push(({ at: t }) => (t.sled ? SIDES.flatMap((s) => [[size.half, 0, -0.1], [size.half, 0, size.tail], [r0, size.top - 0.13, size.pin - r0], [0.03, size.top, size.pin]].map(([x, y, z]) => V(s * x, g.road.top + y, t.sled[0] + z))) : []));
}

/** Блины на коротком штыре вдоль x, наружу от точки at. */
function onPeg(k: Kit, o: THREE.Object3D, s: number, [x, y, z]: P3, plates: number[], spare = 0.05) {
  let out = 0.012;
  for (const kg of plates) { const [r, w] = PLATES[kg], m = k.add(o, plateGeometry(r, w), k.mat('plate'), s * (x + out), y, z); if (s < 0) m.rotation.y = Math.PI; out += w + 0.002; }
  k.bar(o, k.mat('steel'), [s * (x - 0.02), y, z], [s * (x + out + spare), y, z], SHAFT.sleeveR, 26);
  k.bar(o, k.mat('frame'), [s * (x + out), y, z], [s * (x + out + 0.022), y, z], SHAFT.sleeveR + 0.014, 26);
  return out + spare;
}

export function walkyoke(k: Kit, g: WalkYoke) {
  const { box, bar, beam, knob, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), o = part(k), top = 0.17, low = -g.high + 0.03, peg = low + 0.235, half = 0.52;
  if (g.road) road(k, { kind: 'road', ...g.road });
  bar(o, S, [-g.x - 0.02, 0, 0], [g.x + 0.02, 0, 0], g.r, 36);
  for (const s of SIDES) {
    const x = s * g.x;
    bar(o, F, [x, low, 0], [x, top, 0], g.post, 32);
    bar(o, R, [x, top, 0], [x, top + 0.014, 0], g.post * 1.06, 32);
    bar(o, F, [x, -0.055, 0], [x, 0.055, 0], g.post + 0.013, 32); // муфта: перекладину переставляют по высоте
    knob(o, [x + s * 0.03, 0, 0], [x + s * 0.06, 0, 0], 0.02);
    for (let y = -0.42; y > low + 0.4; y -= 0.09) bar(o, R, [x + s * (g.post - 0.002), y, 0], [x + s * (g.post + 0.001), y, 0], 0.008, 14);
    box(o, F, 0.07, 0.06, half * 2, x, low, 0);
    for (const e of SIDES) {
      beam(o, F, [x, low + 0.02, e * (half - 0.06)], [x, low + 0.56, e * 0.02], 0.045, 0.045);
      box(o, R, 0.076, 0.066, 0.05, x, low, e * (half - 0.005), 0.012);
      box(o, F, 0.05, 0.27, 0.05, x, low + 0.135, e * 0.29);
      onPeg(k, o, s, [g.x + 0.025, peg, e * 0.29], g.plates);
    }
  }
  k.poses.push(({ at }) => { if (at.yoke) { o.position.fromArray(at.yoke); o.quaternion.fromArray(at.yoke, 3); } });
  const r0 = PLATES[g.plates[0]][0], wide = g.x + 0.09 + g.plates.reduce((q, kg) => q + PLATES[kg][1], 0);
  k.reach.push(({ at }) => (at.yoke ? SIDES.flatMap((s) => [V(s * wide, peg, 0.29 + r0), V(s * wide, peg, -0.29 - r0), V(s * wide, low - 0.03, 0.29), V(s * (g.x + 0.03), top + 0.014, 0), V(s * g.x, low - 0.03, half), V(s * g.x, low - 0.03, -half)].map((p) => p.applyQuaternion(new THREE.Quaternion().fromArray(at.yoke, 3)).add(V().fromArray(at.yoke)))) : []));
}

export function rickshaw(k: Kit, g: Rickshaw) {
  const { box, bar, beam, tube, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), o = part(k), low = -g.rise, X = g.half + 0.03, front = 0.66, back = -0.5, peg = low + 0.262, zp = 0.36;
  if (g.road) road(k, { kind: 'road', ...g.road });
  // П-образная рама: две боковые балки и поперечина впереди, сзади проход открыт
  for (const s of SIDES) {
    const x = s * X;
    box(o, F, 0.055, 0.055, front - back, x, low + 0.045, (front + back) / 2, 0.01);
    for (const z of [front - 0.05, back + 0.05]) box(o, R, 0.066, 0.03, 0.09, x, low + 0.015, z, 0.01);
    // скоба с рукоятью: две стойки наклонены внутрь, рукоять вдоль стоп
    tube(o, F, [[x, low + 0.06, -0.15], [s * g.half, 0, -0.1], [s * g.half, 0, 0.1], [x, low + 0.06, 0.15]], g.r * 0.96, 0.03, 22);
    bar(o, mat('knurl'), [s * g.half, 0, -0.072], [s * g.half, 0, 0.072], g.r, 28);
    for (const e of SIDES) {
      box(o, F, 0.05, 0.25, 0.05, x, low + 0.185, e * zp);
      beam(o, F, [x, low + 0.07, e * (zp - 0.17)], [x, low + 0.24, e * (zp - 0.02)], 0.035, 0.035);
      onPeg(k, o, s, [X + 0.02, peg, e * zp], g.plates);
    }
  }
  box(o, F, X * 2 + 0.055, 0.055, 0.055, 0, low + 0.045, front - 0.027, 0.01);
  for (const s of SIDES) beam(o, F, [s * X, low + 0.045, front - 0.2], [s * (X - 0.17), low + 0.045, front - 0.03], 0.04, 0.04);
  bar(o, S, [-0.09, low + 0.075, front - 0.027], [0.09, low + 0.075, front - 0.027], 0.012, 18);
  k.poses.push(({ at }) => { if (at.frame) o.position.fromArray(at.frame); });
  const r0 = PLATES[g.plates[0]][0], wide = X + 0.08 + g.plates.reduce((q, kg) => q + PLATES[kg][1], 0);
  k.reach.push(({ at }) => (at.frame ? SIDES.flatMap((s) => [[X, low, front], [X, low, back], [wide, peg, zp + r0], [wide, peg, -zp - r0]].map(([x, y, z]) => V(s * x, y, z).add(V().fromArray(at.frame)))) : []));
}

/** Рисунок дорожки по кругу: поперечные черты и светлые метки по краям, одна клетка — одна метка. */
function lane() {
  const cv = document.createElement('canvas'), W = 512, H = 224, x = cv.getContext('2d')!;
  cv.width = W; cv.height = H;
  x.fillStyle = 'rgba(255,255,255,.62)';
  for (const e of [0.03, 0.91]) x.fillRect(e * W, H * 0.18, 0.06 * W, H * 0.64);
  x.fillStyle = 'rgba(255,255,255,.12)';
  x.fillRect(0.15 * W, H / 2 - 3, 0.7 * W, 6);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function conanwheel(k: Kit, g: ConanWheel) {
  const { group, bar, add, mat, badge } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), wide = 0.86, span = 1.15, cut = g.turn / g.marks, n = 64;
  // ---------- дорожка: часть кольца, рисунок на ней едет ----------
  const inner = g.R - wide / 2, outer = g.R + wide / 2, at = (a: number, r: number, y: number): P3 => [g.R - r * Math.cos(a), y, r * Math.sin(a)];
  const shape = (y0: number, y1: number, in0: number, out0: number, half: number) => {
    const pos: number[] = [], idx: number[] = [], quad = (p: P3, q: P3, u: P3, v: P3) => { const i = pos.length / 3; pos.push(...p, ...q, ...u, ...v); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (let i = 0; i < n; i++) {
      const a = -half + (2 * half * i) / n, b = -half + (2 * half * (i + 1)) / n;
      quad(at(a, in0, y1), at(a, out0, y1), at(b, out0, y1), at(b, in0, y1));
      quad(at(a, out0, y0), at(b, out0, y0), at(b, out0, y1), at(a, out0, y1));
      quad(at(b, in0, y0), at(a, in0, y0), at(a, in0, y1), at(b, in0, y1));
    }
    quad(at(-half, in0, y0), at(-half, out0, y0), at(-half, out0, y1), at(-half, in0, y1));
    quad(at(half, out0, y0), at(half, in0, y0), at(half, in0, y1), at(half, out0, y1));
    const o = new THREE.BufferGeometry().setIndex(idx);
    o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    o.computeVertexNormals();
    return o;
  };
  const half = span / 2;
  add(group, shape(0, g.top, inner, outer, half), R);
  const pos: number[] = [], uv: number[] = [], tone: number[] = [], idx: number[] = [], in1 = inner + 0.03, out1 = outer - 0.03, h1 = half - 0.012;
  for (let i = 0; i <= n; i++) {
    const a = -h1 + (2 * h1 * i) / n, clear = Math.min(1, (h1 - Math.abs(a)) / 0.16);
    for (const [r, u] of [[in1, 1], [out1, 0]]) { pos.push(...at(a, r, g.top + 0.0006)); uv.push(u, a / cut); tone.push(1, 1, 1, clear); }
    if (i) { const j = i * 2; idx.push(j - 2, j - 1, j + 1, j - 2, j + 1, j); }
  }
  const face = new THREE.BufferGeometry().setIndex(idx);
  face.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); face.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); face.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4));
  face.computeVertexNormals();
  let moved = 0;
  const lines = badge(group, face, () => { const t = lane(); t.offset.y = moved; return t; }), own = lines.material as THREE.MeshStandardMaterial;
  own.vertexColors = true;

  // ---------- стойка с осью: поворачивается вместе с полом ----------
  const post = part(k), ribs = Math.round((Math.PI * 2) / g.turn);
  post.position.x = g.R;
  bar(post, F, [0, 0, 0], [0, 0.022, 0], 0.36, 64);
  bar(post, R, [0, 0.022, 0], [0, 0.03, 0], 0.34, 64, 0.325);
  bar(post, F, [0, 0.02, 0], [0, g.high - 0.1, 0], 0.052, 40);
  for (let i = 0; i < ribs; i++) { const a = (i / ribs) * TAU, c = Math.cos(a), s = Math.sin(a); k.beam(post, F, [c * 0.31, 0.03, s * 0.31], [c * 0.05, 0.4, s * 0.05], 0.03, 0.045); bar(post, S, [c * 0.32, 0.022, s * 0.32], [c * 0.32, 0.04, s * 0.32], 0.013, 6); }

  // ---------- балка: вилка на оси, труба до человека, блины ----------
  const beam = part(k), end = g.R + 0.47, H = g.high;
  beam.position.set(g.R, H, 0); // в осях балки человек — в сторону −x
  bar(beam, S, [0, -0.115, 0], [0, 0.075, 0], 0.062, 40);
  bar(beam, F, [0, -0.09, 0], [0, 0.05, 0], 0.075, 40);
  bar(beam, S, [0, 0.075, 0], [0, 0.1, 0], 0.03, 6);
  bar(beam, F, [-0.05, 0, 0], [-g.R + 0.5, 0, 0], 0.036, 32);
  k.beam(beam, F, [-0.05, -0.075, 0], [-0.5, -0.02, 0], 0.03, 0.04);
  bar(beam, S, [-g.R + 0.52, 0, 0], [-end, 0, 0], g.r, 32);
  bar(beam, R, [-end, 0, 0], [-end - 0.012, 0, 0], g.r * 1.05, 32);
  bar(beam, S, [-g.R + 0.49, 0, 0], [-g.R + 0.53, 0, 0], 0.052, 32);
  let x = -g.R + 0.55;
  for (const kg of g.plates) { const [r, w] = PLATES[kg]; add(beam, plateGeometry(r, w), mat('plate'), x + 0.02, 0, 0); x += w + 0.002; }
  bar(beam, F, [x + 0.022, 0, 0], [x + 0.05, 0, 0], 0.055, 32);
  k.poses.push(({ at: t }) => {
    const b = t.beam, w = t.wheel;
    if (!b || !w) return;
    beam.rotation.set(0, Math.atan2(b[1], g.R), Math.asin((H - b[0]) / g.R));
    const a = Math.atan2(w[1], w[0]);
    post.rotation.y = (((a / TAU) + 1) % 1) * g.turn;
    moved = (((a / TAU) + 1) % 1) * g.marks;
    if (own.map) own.map.offset.y = moved;
  });
  const r0 = PLATES[g.plates[0]][0];
  k.reach.push(() => [...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => V(g.R + 0.37 * Math.cos(i * Math.PI / 4), 0, 0.37 * Math.sin(i * Math.PI / 4))), V(g.R, H + 0.1, 0), V(0.6, H + r0, 0), V(-0.48, H, 0), ...[-half, half].flatMap((a) => [V(...at(a, outer, 0)), V(...at(a, inner, 0))])]);
}

/**
 * Рама-рычаг с машиной: рукояти вдоль стоп на half от середины, на высоте rise и на z; r — их радиус. pivot — ось у дальнего конца [высота, z], car — где у машины ближний край.
 * Путь raise — на сколько рычаг повёрнут вокруг оси, рад.
 */
export interface CarLift { kind: 'carlift'; half: number; rise: number; z: number; r: number; pivot: [number, number]; car: number }

/** Небольшая машина передом к человеку: base — на чём стоят колёса, z — передний край. */
function littleCar(k: Kit, o: THREE.Object3D, base: number, z: number) {
  const { box, bar, add, tube, mat } = k, P = mat('plate'), R = mat('rubber'), S = mat('steel'), long = 2.2, W = 0.6, at = (x: number, y: number, u: number): P3 => [x, base + y, z + u];
  /** Скруглённый брусок, у которого верх сдвинут и сужен: move меняет каждую точку. */
  const shaped = (w: number, h: number, d: number, r: number, move: (p: THREE.Vector3) => void, m: THREE.Material) => {
    const g = new RoundedBoxGeometry(w, h, d, 6, r), p = g.attributes.position, v = V();
    for (let i = 0; i < p.count; i++) { move(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
    return add(o, creased(g), m);
  };
  // кузов: капот ниже багажника; кабина сужается кверху, стёкла наклонены
  shaped(W * 2, 0.44, long, 0.1, (p) => { const f = p.z / long + 0.5; if (p.y > 0) p.y -= 0.12 * (1 - f); p.y += base + 0.39; p.z += z + long / 2; }, P);
  const low = [0.5, 2.1], top = [0.98, 1.84], y0 = 0.5, y1 = 1.13, wide = (v: number) => 0.575 - 0.1 * v, along = (s: number, v: number) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(low[0], top[0], v), THREE.MathUtils.lerp(low[1], top[1], v), s);
  shaped(1, y1 - y0, 1, 0.07, (p) => { const v = p.y / (y1 - y0) + 0.5, s = p.z + 0.5, x = p.x * 2 * wide(v); p.set(x, base + y0 + v * (y1 - y0), z + along(s, v)); }, P);
  const glass = (q: P3[]) => { const [a, b, c, d] = q.map((e) => V(...e)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize().multiplyScalar(0.004), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((e) => e.clone().add(n).toArray()), 3)); g.computeVertexNormals(); add(o, g, R); };
  const v0 = 0.24, v1 = 0.88, side = (s: number, a: number, b: number) => { const p = (u: number, v: number) => at(s * wide(v), y0 + v * (y1 - y0), along(u, v)); glass(s < 0 ? [p(a, v0), p(b, v0), p(b, v1), p(a, v1)].reverse() as P3[] : [p(a, v0), p(b, v0), p(b, v1), p(a, v1)].reverse() as P3[]); };
  const cross = (s: number) => { const p = (x: number, v: number) => at(x * wide(v), y0 + v * (y1 - y0), along(s, v)); return [p(-0.84, v0), p(0.84, v0), p(0.84, v1), p(-0.84, v1)] as P3[]; };
  for (const s of SIDES) { side(s, 0.1, 0.5); side(s, 0.56, 0.9); }
  glass([...cross(0)].reverse()); glass(cross(1));
  // колёса в тёмных арках
  for (const u of [0.42, 1.78]) {
    bar(o, R, at(-W - 0.003, 0.25, u), at(W + 0.003, 0.25, u), 0.285, 56);
    for (const s of SIDES) {
      bar(o, R, at(s * (W - 0.16), 0.235, u), at(s * (W + 0.018), 0.235, u), 0.235, 56);
      bar(o, S, at(s * W, 0.235, u), at(s * (W + 0.024), 0.235, u), 0.15, 44);
      bar(o, P, at(s * W, 0.235, u), at(s * (W + 0.03), 0.235, u), 0.05, 28);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; bar(o, R, at(s * (W + 0.02), 0.235 + 0.1 * Math.cos(a), u + 0.1 * Math.sin(a)), at(s * (W + 0.026), 0.235 + 0.1 * Math.cos(a), u + 0.1 * Math.sin(a)), 0.024, 18); }
    }
  }
  // перед: фары, решётка, бампер, номер
  for (const s of SIDES) {
    bar(o, S, at(s * 0.42, 0.4, 0.03), at(s * 0.42, 0.4, -0.012), 0.082, 40);
    bar(o, mat('pad'), at(s * 0.42, 0.4, -0.01), at(s * 0.42, 0.4, -0.018), 0.066, 40, 0.05);
    add(o, new THREE.SphereGeometry(0.06, 24, 16).scale(0.7, 0.8, 1), P, ...at(s * 0.66, 0.68, 0.74));
    bar(o, S, at(s * (W + 0.004), 0.47, 1.42), at(s * (W + 0.004), 0.47, 1.52), 0.009, 14);
    for (const u of [0.78, 1.55]) box(o, R, 0.006, 0.36, 0.007, s * (W - 0.0005), base + 0.4, z + u, 0.002);
  }
  box(o, R, 0.44, 0.08, 0.02, 0, base + 0.4, z - 0.002, 0.008);
  for (const y of [0.385, 0.415]) box(o, S, 0.42, 0.008, 0.02, 0, base + y, z - 0.007, 0.003);
  tube(o, S, [at(-W - 0.02, 0.255, 0.16), at(-W + 0.03, 0.255, -0.04), at(W - 0.03, 0.255, -0.04), at(W + 0.02, 0.255, 0.16)], 0.026, 0.09, 18);
  box(o, mat('frame'), 0.3, 0.075, 0.012, 0, base + 0.255, z - 0.07, 0.004);
  return { long, high: y1, wide: W + 0.03 };
}

export function carlift(k: Kit, g: CarLift) {
  const { group, box, bar, tube, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), lever = part(k), o = new THREE.Group(), [py, pz] = g.pivot, base = 0.1, X = g.half + 0.105, z0 = g.car - 0.07;
  lever.position.set(0, py, pz);
  o.position.set(0, -py, -pz); // дальше всё — в мире, как рама стоит на опоре
  lever.add(o);
  // настил: два швеллера под колёсами, поперечины, на дальнем конце — ось в стойках
  for (const s of SIDES) {
    box(o, F, 0.24, 0.05, pz - z0 + 0.06, s * 0.52, base - 0.026, (z0 + pz) / 2 - 0.03, 0.01);
    for (const e of SIDES) box(o, F, 0.02, 0.05, pz - z0 - 0.02, s * 0.52 + e * 0.112, base + 0.012, (z0 + pz) / 2 - 0.04, 0.006);
    box(o, R, 0.12, 0.05, 0.12, s * 0.52, 0.026, z0 + 0.09, 0.012);
    // плечо рамы: от настила вверх и назад, мимо ног; рукоять — скобой внутрь
    tube(o, F, [[s * 0.52, base - 0.02, z0 + 0.2], [s * X, base + 0.03, z0 + 0.02], [s * X, g.rise, z0 - 0.17], [s * X, g.rise, g.z - 0.26]], 0.026, 0.11, 24);
    bar(o, R, [s * X, g.rise, g.z - 0.26], [s * X, g.rise, g.z - 0.275], 0.027, 24);
    tube(o, F, [[s * X, g.rise, g.z - 0.135], [s * g.half, g.rise, g.z - 0.1], [s * g.half, g.rise, g.z + 0.1], [s * X, g.rise, g.z + 0.135]], g.r * 0.96, 0.03, 22);
    bar(o, mat('knurl'), [s * g.half, g.rise, g.z - 0.072], [s * g.half, g.rise, g.z + 0.072], g.r, 28);
    // стойка оси на полу
    box(group, R, 0.13, 0.02, 0.2, s * 0.75, 0.01, pz, 0.006);
    box(group, F, 0.04, 0.1, 0.12, s * 0.75, 0.066, pz, 0.012);
  }
  for (const z of [z0 + 0.03, z0 + 0.75, z0 + 1.4, pz - 0.12]) box(o, F, 0.82, 0.045, 0.06, 0, base - 0.028, z, 0.008);
  bar(o, S, [-0.8, py, pz], [0.8, py, pz], 0.022, 28);
  bar(o, F, [-0.7, py, pz], [0.7, py, pz], 0.036, 28);
  const car = littleCar(k, o, base, g.car);
  k.poses.push(({ at }) => { if (at.raise) lever.rotation.x = at.raise[0]; });
  const q = new THREE.Quaternion(), P = V(0, py, pz);
  k.reach.push(({ at }) => (at.raise ? SIDES.flatMap((s) => [[X, g.rise, g.z - 0.27], [car.wide, base, g.car], [car.wide, base, g.car + car.long], [0.5, base + car.high, g.car + 1.0], [0.5, base + car.high, g.car + 1.85], [0.8, 0, pz]].map(([x, y, z]) => V(s * x, y, z).sub(P).applyQuaternion(q.setFromAxisAngle(V(1, 0, 0), at.raise[0])).add(P))) : []));
}

/**
 * Бревно: r — радиус, half — половина длины; рукояти радиуса grip утоплены в вырезах на ±hand от середины и лежат поперёк бревна (вдоль z при угле 0), вырез открыт вверх, откуда приходит рука.
 * Путь log — [высота, z, поворот вокруг x].
 */
export interface StrongLog { kind: 'stronglog'; r: number; half: number; hand: number; grip: number }
export function stronglog(k: Kit, g: StrongLog) {
  const { bar, add, mat } = k, o = part(k), W = mat('plate'), S = mat('steel'), slot = 0.1, open = 1.32, wall = 0.013;
  const solid = (a: number, b: number) => add(o, turned([[a, 0], [a, g.r - 0.006], [a + 0.006, g.r], [b - 0.006, g.r], [b, g.r - 0.006], [b, 0]], 88), W);
  solid(-g.hand + slot, g.hand - slot);
  for (const s of SIDES) {
    if (s > 0) solid(g.hand + slot, g.half); else solid(-g.half, -g.hand - slot);
    // вырез: от бревна остаётся стенка снизу и по бокам, в ней — рукоять
    const c = new THREE.Shape(); // в плоскости среза: вправо — z, вверх — y; угол отсчитывается от верха
    const spot = (a: number, q: number) => [Math.sin(a) * q, Math.cos(a) * q] as const, n = 48, from = open, to = TAU - open;
    for (let i = 0; i <= n; i++) { const [x, y] = spot(from + ((to - from) * i) / n, g.r); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const [x, y] = spot(from + ((to - from) * i) / n, g.r - wall); c.lineTo(x, y); }
    c.closePath();
    const geo = new THREE.ExtrudeGeometry(c, { depth: slot * 2, bevelEnabled: false }).translate(0, 0, -slot).rotateY(-Math.PI / 2).rotateX(0); // срез: x → z, вытянуто вдоль x
    add(o, creased(geo), W, s * g.hand, 0, 0);
    bar(o, mat('knurl'), [s * g.hand, 0, -g.r + wall * 0.6], [s * g.hand, 0, g.r - wall * 0.6], g.grip, 30);
    for (const e of SIDES) bar(o, S, [s * g.hand, 0, e * (g.r - wall - 0.012)], [s * g.hand, 0, e * (g.r - wall * 0.7)], g.grip + 0.008, 26);
    for (const x of [g.half - 0.05, g.half - 0.2]) add(o, turned([[x - 0.016, g.r - 0.002], [x - 0.014, g.r + 0.003], [x + 0.014, g.r + 0.003], [x + 0.016, g.r - 0.002]].map(([a, q]) => [s * a, q] as [number, number]).sort((a, b) => a[0] - b[0]), 88), S);
    bar(o, S, [s * g.half, 0, 0], [s * (g.half + 0.006), 0, 0], 0.045, 40);
  }
  k.poses.push(({ at }) => { if (at.log) { o.position.set(0, at.log[0], at.log[1]); o.rotation.x = at.log[2]; } });
  k.reach.push(({ at }) => (at.log ? SIDES.flatMap((s) => [[g.r, 0], [-g.r, 0], [0, g.r], [0, -g.r]].map(([y, z]) => V(s * g.half, at.log[0] + y, at.log[1] + z))) : []));
}

/**
 * Ступени пауэр-стэйрс: edge — где начинается первая, rise и run — высота и глубина ступени, count — сколько их, width — ширина. Груз — круглый блок радиуса r с рукоятью поперёк:
 * high — рукоять над дном, grip — её радиус. Путь weight — [высота рукояти, z, наклон груза вперёд, рад].
 */
export interface PowerStairs { kind: 'powerstairs'; edge: number; rise: number; run: number; count: number; width: number; r: number; high: number; grip: number }
export function powerstairs(k: Kit, g: PowerStairs) {
  const { group, box, bar, add, tube, mat } = k, F = mat('frame'), R = mat('rubber'), S = mat('steel'), end = g.edge + g.run * g.count;
  for (let i = 0; i < g.count; i++) {
    const z = g.edge + i * g.run, y = i * g.rise, deep = end - z;
    box(group, F, g.width, g.rise - 0.018, deep, 0, y + (g.rise - 0.018) / 2, z + deep / 2, 0.012);
    box(group, R, g.width - 0.03, 0.02, g.run + 0.01 - (i === g.count - 1 ? 0.02 : 0), 0, y + g.rise - 0.01, z + g.run / 2 + 0.012, 0.005);
    box(group, S, g.width - 0.03, 0.012, 0.02, 0, y + g.rise - 0.012, z + 0.006, 0.004);
    for (const s of SIDES) box(group, R, 0.006, g.rise * 0.42, deep - 0.18, s * (g.width / 2 + 0.0005), y + g.rise * 0.46, z + deep / 2, 0.003);
  }
  const o = part(k), body = new THREE.Group(), q = g.r;
  o.add(body);
  body.position.y = -g.high; // дальше — от дна груза
  const disc = (y0: number, y1: number, r: number, m: THREE.Material) => add(body, creased(new THREE.LatheGeometry([[0, y0], [r - 0.008, y0], [r, y0 + 0.008], [r, y1 - 0.008], [r - 0.008, y1], [0, y1]].map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-4), b)), 64)), m);
  disc(0, 0.018, q - 0.01, R);
  const discs = Math.max(3, Math.floor((g.high - 0.15) / 0.062)), up = 0.018 + discs * 0.062;
  for (let i = 0; i < discs; i++) disc(0.018 + i * 0.062, 0.018 + i * 0.062 + 0.059, q, mat('plate'));
  disc(up, up + 0.014, q * 0.9, F);
  bar(body, S, [0, up + 0.006, 0], [0, g.high, 0], 0.021, 30);
  tube(body, F, [[-q * 0.74, up + 0.008, 0], [-0.15, up + 0.07, 0], [-0.15, g.high, 0], [0.15, g.high, 0], [0.15, up + 0.07, 0], [q * 0.74, up + 0.008, 0]], g.grip * 0.96, 0.03, 24);
  bar(body, mat('knurl'), [-0.118, g.high, 0], [0.118, g.high, 0], g.grip, 28);
  k.poses.push(({ at }) => { if (at.weight) { o.position.set(0, at.weight[0], at.weight[1]); o.rotation.x = -at.weight[2]; } });
  k.reach.push(({ at }) => [...SIDES.flatMap((s) => [V(s * g.width / 2, 0, g.edge), V(s * g.width / 2, 0, end), V(s * g.width / 2, g.rise * g.count, end), V(s * g.width / 2, g.rise * g.count, end - g.run)]), ...(at.weight ? [V(q, at.weight[0] - g.high, at.weight[1] - q), V(-q, at.weight[0] - g.high, at.weight[1] - q)] : [])]);
}

/**
 * То, что поднимают в обхват: stone — каменный шар радиуса r; drum — толстая труба радиуса r между блинами (half — половина её длины); keg — кег на боку: r — бочка, half — до ободов, ring — радиус обода;
 * bag — мешок с песком, стоит: r и half — половина высоты. Путь haul — [высота, z, поворот вокруг x]. platform — подставка, на которую груз ставят: z — ближний край, high — верх, width и depth.
 */
export interface StrongLoad { kind: 'strongload'; what: 'stone' | 'drum' | 'keg' | 'bag'; r: number; half: number; ring?: number; plates?: number[]; platform?: { z: number; high: number; width: number; depth: number } }

/** Тело вращения вокруг оси x: точки [вдоль, радиус]. */
const turned = (pts: [number, number][], seg = 72) => creased(new THREE.LatheGeometry(pts.map(([x, r]) => new THREE.Vector2(Math.max(r, 1e-4), x)), seg)).rotateZ(-Math.PI / 2);

/** Подставка для груза: настил с невысоким бортиком сзади на сварных ногах. */
function platform(k: Kit, { z, high, width, depth }: NonNullable<StrongLoad['platform']>) {
  const { group, box, beam, mat } = k, F = mat('frame'), R = mat('rubber'), X = width / 2 - 0.04, z1 = z + depth, th = 0.05;
  box(group, F, width, th, depth, 0, high - 0.012 - th / 2, z + depth / 2, 0.012);
  box(group, R, width - 0.04, 0.014, depth - 0.04, 0, high - 0.007, z + depth / 2, 0.005);
  box(group, F, width, 0.075, 0.03, 0, high + 0.012, z1 - 0.015, 0.01);
  for (const s of SIDES) for (const e of [z + 0.045, z1 - 0.045]) { box(group, F, 0.06, high - th - 0.03, 0.06, s * X, (high - th - 0.03) / 2 + 0.018, e, 0.01); box(group, R, 0.076, 0.02, 0.076, s * X, 0.01, e, 0.006); }
  for (const s of SIDES) { box(group, F, 0.04, 0.05, depth - 0.12, s * X, 0.16, z + depth / 2); beam(group, F, [s * X, 0.18, z + 0.06], [s * X, high - 0.1, z1 - 0.06], 0.034, 0.034); }
  for (const e of [z + 0.045, z1 - 0.045]) box(group, F, X * 2 - 0.05, 0.05, 0.04, 0, 0.16, e);
}

export function strongload(k: Kit, g: StrongLoad) {
  const { bar, add, tube, mat } = k, o = part(k), S = mat('steel'), F = mat('frame'), R = mat('rubber');
  let wide = g.r, round = g.r;
  if (g.what === 'stone') {
    const geo = new THREE.IcosahedronGeometry(g.r, 48), p = geo.attributes.position, v = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const [x, y, z] = v.clone().multiplyScalar(1 / g.r).toArray(), w = Math.sin(x * 9 + y * 5) * Math.sin(y * 11 - z * 4) * Math.sin(z * 8 + x * 6) + 0.5 * Math.sin(x * 23 + z * 17) * Math.sin(y * 21 + 1);
      v.multiplyScalar(1 + w * 0.0035);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    add(o, geo, mat('plate'));
  }
  if (g.what === 'drum') {
    const h = g.half;
    add(o, turned([[-h, 0], [-h, g.r - 0.004], [-h + 0.004, g.r], [h - 0.004, g.r], [h, g.r - 0.004], [h, 0]]), F);
    for (const s of SIDES) {
      add(o, turned([[s * (h - 0.05), g.r], [s * (h - 0.046), g.r + 0.004], [s * (h - 0.022), g.r + 0.004], [s * (h - 0.018), g.r]].sort((a, b) => a[0] - b[0]) as [number, number][]), S);
      wide = h + onPeg(k, o, s, [h, 0, 0], g.plates ?? []);
    }
    round = PLATES[(g.plates ?? [25])[0]][0];
  }
  if (g.what === 'keg') {
    const h = g.half, q = g.ring ?? g.r - 0.012, b = h - 0.055, side = (s: number): [number, number][] => [[b - 0.045, g.r], [b - 0.018, g.r - 0.012], [b, q - 0.006], [b + 0.01, q - 0.03], [b + 0.016, 0.06], [b + 0.016, 0]].map(([x, y]) => [s * x, y]);
    const rib = (x: number): [number, number][] => [[x - 0.022, g.r], [x - 0.012, g.r + 0.006], [x, g.r + 0.0085], [x + 0.012, g.r + 0.006], [x + 0.022, g.r]];
    add(o, turned([...side(-1).reverse(), ...rib(-0.075), ...rib(0.075), ...side(1)]), S);
    for (const s of SIDES) {
      const ring = add(o, new THREE.TorusGeometry(q, 0.012, 18, 84), S, s * (h - 0.012), 0, 0);
      ring.rotation.y = Math.PI / 2;
      // обод держится на коротких стенках, между ними — прорези для пальцев
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, wall = new THREE.CylinderGeometry(q + 0.004, q + 0.004, 0.056, 10, 1, true, a - 0.17, 0.34), m = add(o, wall.rotateZ(Math.PI / 2), mat('frame'), s * (h - 0.04), 0, 0); (m.material as THREE.Material) = twoSided(m.material as THREE.MeshStandardMaterial); }
    }
    bar(o, F, [-h + 0.052, 0, 0], [-h + 0.02, 0, 0], 0.028, 28);
    bar(o, R, [-h + 0.02, 0, 0], [-h + 0.014, 0, 0], 0.02, 24);
    wide = h; round = g.r + 0.0085;
  }
  if (g.what === 'bag') {
    // набитый мешок: низ осел и плоский, у нижних углов — «уши» шва, верх собран складками и перевязан шнуром, хвост завалился вперёд
    const H = g.half, m = 144, pos: number[] = [], idx: number[] = [], knot = H + 0.004, tail = 0.062, wave = (e: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (e - a) / (b - a))); return t * t * (3 - 2 * t); };
    const side = new THREE.SplineCurve([[0, -H], [g.r * 0.62, -H], [g.r * 0.84, -H + 0.012], [g.r * 0.965, -H + 0.05], [g.r * 1.01, -H * 0.58], [g.r * 1.015, -H * 0.25], [g.r * 0.99, H * 0.2], [g.r * 0.935, H * 0.52], [g.r * 0.79, H * 0.74], [g.r * 0.54, H * 0.895], [g.r * 0.29, H * 0.97], [0.034, knot]].map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(88);
    const row = (q: number, c: THREE.Vector3, tilt: number, folds: number, sag: number) => {
      const i = pos.length / 3;
      for (let j = 0; j <= m; j++) {
        const b = (j / m) * TAU, y = c.y, ear = sag * Math.exp(-(((Math.abs(Math.sin(b)) - 1) / 0.035) ** 2)) * Math.exp(-(((y + H - 0.028) / 0.034) ** 2)) * 0.024;
        const crease = sag * (0.0034 * Math.sin(y * 96 + Math.sin(b * 2 + 0.6) * 2.4 + Math.sin(b * 5) * 0.7) * Math.exp(-(((y + H * 0.62) / (H * 0.42)) ** 2)) * (0.55 + 0.45 * Math.sin(b * 3 + 1)) + 0.0016 * Math.sin(b * 6 + Math.sin(y * 19) * 1.8)), pleat = folds * (Math.cos(b * 13 + Math.sin(b * 2) * 0.9) * 0.7 + Math.cos(b * 7 + 1.3) * 0.3), r = q + ear + crease + q * pleat;
        const x = r * Math.sin(b), z = r * Math.cos(b);
        pos.push(c.x + x, c.y - z * Math.sin(tilt), c.z + z * Math.cos(tilt));
        if (i && j) { const e = i + j, d = e - m - 1; idx.push(d - 1, d, e, d - 1, e, e - 1); }
      }
    };
    for (const p of side) row(p.x, V(0, p.y, 0), 0, 0.17 * wave(p.y, H * 0.42, knot), 1 - wave(p.y, H * 0.3, H * 0.8));
    let c = V(0, knot, 0);
    for (let i = 1; i <= 12; i++) { const e = i / 12, tilt = 1.02 * wave(e, 0, 0.8); c = c.clone().add(V(0, Math.cos(tilt), Math.sin(tilt)).multiplyScalar(tail / 12)); row(0.034 + 0.03 * Math.sin(e * 1.9), c, tilt, 0.17 + 0.06 * e, 0); }
    row(0.045, c.clone().add(V(0, -0.006, -0.008)), 1.02, 0.2, 0);
    row(0, c.clone().add(V(0, -0.012, -0.02)), 1.02, 0, 0);
    const geo = new THREE.BufferGeometry().setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    // шов сетки сзади: у совпадающих точек общая нормаль
    const nn = geo.attributes.normal, u = V(), w = V();
    for (let i = 0; i < nn.count; i += m + 1) { u.fromBufferAttribute(nn, i).add(w.fromBufferAttribute(nn, i + m)).normalize(); nn.setXYZ(i, u.x, u.y, u.z); nn.setXYZ(i + m, u.x, u.y, u.z); }
    add(o, geo, mat('plate'));
    for (const y of [-0.0045, 0.0045]) { const ring = add(o, new THREE.TorusGeometry(0.0375, 0.0052, 12, 60), mat('cord'), 0, knot + y, 0); ring.rotation.x = Math.PI / 2; }
    for (const s of SIDES) tube(o, mat('cord'), [[s * 0.006, knot, 0.038], [s * 0.018, knot - 0.006, 0.062], [s * 0.028, knot - 0.026, 0.088], [s * 0.032, knot - 0.058, 0.118]], 0.0036, 0.02, 10);
    round = Math.hypot(g.r, H) * 0.93;
  }
  if (g.platform) platform(k, g.platform);
  k.poses.push(({ at }) => { if (at.haul) { o.position.set(0, at.haul[0], at.haul[1]); o.rotation.x = at.haul[2] ?? 0; } });
  k.reach.push(({ at }) => (at.haul ? [[wide, 0, round], [wide, 0, -round], [-wide, 0, round], [-wide, 0, -round], [0, round, 0], [0, -round, 0]].map(([x, y, z]) => V(x, at.haul[0] + y, at.haul[1] + z)) : []));
  if (g.platform) { const { z, high, width, depth } = g.platform; k.reach.push(() => SIDES.flatMap((s) => [V(s * width / 2, high, z), V(s * width / 2, high + 0.05, z + depth), V(s * width / 2, 0, z), V(s * width / 2, 0, z + depth)])); }
}
const twoSided = (m: THREE.MeshStandardMaterial) => { m.side = THREE.DoubleSide; return m; };

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type StrongmanGear = TowSled | WalkYoke | Rickshaw | ConanWheel | StrongLoad | CarLift | StrongLog | PowerStairs | BigTyre;
/**
 * Большая покрышка, которую переворачивают: r — радиус, width — ширина. Путь tyre — [высота, z, cos, sin] её середины и поворота вокруг x. Обе стороны одинаковы, а грунтозацепы косые в одну сторону,
 * поэтому перевёрнутая она выглядит так же, как лежала, и круг замыкается. road — полоса под ногами: едет, когда человек шагает следом.
 */
export interface BigTyre { kind: 'bigtyre'; r: number; width: number; road: Way & { z: number } }
export function bigtyre(k: Kit, g: BigTyre) {
  const o = part(k), { r: R, width: w, road: way } = g, h = w / 2, hole = R * 0.52, half: [number, number][] = [[hole, -h * 0.62], [hole + 0.02, -h * 0.8], [R * 0.72, -h], [R * 0.88, -h * 0.97], [R - 0.045, -h * 0.86], [R - 0.028, -h * 0.72]];
  const strip = new THREE.Group();
  strip.position.z = way.z;
  k.group.add(strip);
  road({ ...k, group: strip }, { kind: 'road', ...way });
  const up = (l: [number, number][]) => l.map(([a, b]): [number, number] => [a, -b]).reverse(), inner: [number, number][] = [[hole + 0.03, h * 0.5], [R - 0.1, h * 0.6], [R - 0.1, -h * 0.6], [hole + 0.03, -h * 0.5], [hole, -h * 0.62]];
  k.add(o, creased(new THREE.LatheGeometry([...half, ...up(half), ...inner].map(([a, b]) => new THREE.Vector2(a, b)), 96)), k.mat('rubber'));
  const n = 29;
  for (let i = 0; i < n; i++) for (const s of SIDES) {
    const lug = new THREE.Group();
    lug.rotation.y = ((i + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
    o.add(lug);
    k.box(lug, k.mat('plate'), 0.055, h * 0.98, 0.034, 0, s * h * 0.46, R - 0.018, 0.008).rotation.z = 0.38;
  }
  for (const s of SIDES) for (const q of [0.66, 0.8]) { const ring = k.add(o, new THREE.TorusGeometry(R * q, 0.006, 10, 90), k.mat('plate'), 0, s * (q > 0.7 ? h - 0.005 : h * 0.95), 0); ring.rotation.x = Math.PI / 2; }
  k.poses.push(({ at }) => { if (at.tyre) { o.position.set(0, at.tyre[0], at.tyre[1]); o.rotation.x = Math.atan2(at.tyre[3], at.tyre[2]); } });
  k.reach.push(({ at }) => { if (!at.tyre) return []; const [y, z, c, e] = at.tyre; return [...SIDES.map((s) => V(s * R, y, z)), ...SIDES.flatMap((u) => SIDES.map((v) => V(0, y + v * h * c - u * R * e, z + v * h * e + u * R * c)))]; });
}

export const STRONGMAN = { towsled, walkyoke, rickshaw, conanwheel, strongload, carlift, stronglog, powerstairs, bigtyre };
