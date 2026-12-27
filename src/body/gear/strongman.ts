import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { road } from './cardio2';
import { PLATES, plateGeometry, SHAFT } from './free';
import { SIDES, type Kit, type P3 } from './kit';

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

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type StrongmanGear = TowSled | WalkYoke | Rickshaw | ConanWheel;
export const STRONGMAN = { towsled, walkyoke, rickshaw, conanwheel };
