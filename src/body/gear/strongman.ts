import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { road } from './cardio2';
import { PLATES, plateGeometry } from './free';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: силовой экстрим — сани на привязи, рамы, йок, бревно, камни, покрышка.

/** Лента на теле в осях кости: c — середина среза, u и n — его оси, skin — ряды поперёк ленты через step, от середины до кожи, мм; arc — от какой точки до какой она видна (без него — кругом). */
export interface Band { c: number[]; u: number[]; n: number[]; step: number; skin: number[][]; arc?: [number, number] }
/**
 * Сани на привязи к упряжи или поясу: belt — лента вокруг груди или таза, straps — лямки, rings — кольца сзади (всё — в осях кости, путь harness — её место и поворот).
 * tail — стропа от пояса по крестцу до кольца (точки в тех же осях, ширина — вдоль x). long — от середины колец до проушины саней, eye — её высота, yoke — где сходятся две ветви (0 — кольцо одно), line — стропа или цепь. Путь sled — проушина по z. road — полоса под ногами (путь belt).
 */
export interface TowSled { kind: 'towsled'; eye: number; long: number; yoke: number; line: 'strap' | 'chain'; plates: number[]; belt: Band; straps: Band[]; tail?: number[][]; rings: number[][]; road: { loop: number; marks: number; top: number; length: number; width: number; z: number } }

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

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type StrongmanGear = TowSled;
export const STRONGMAN = { towsled };
