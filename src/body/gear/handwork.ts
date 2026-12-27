import * as THREE from 'three';
import { PLATES, SHAFT } from './free';
import { SIDES, corners, creased, place, type Kit, type Sample } from './kit';
import { cssColor, lum } from '../sculpt';

// Снаряды: кисти, хват, эспандеры.

/**
 * Гриф разборной гантели, у которого блины только на одном конце, — в правой руке (grip). Держат его за другой, пустой конец.
 * side — с какой стороны кулака блины: −1 — у большого пальца, 1 — у мизинца; long — от середины кулака до них, м; plates — от ближнего к дальнему, кг; r — радиус рукояти.
 */
export interface LeverBell { kind: 'leverbell'; r: number; side: 1 | -1; long: number; plates: number[] }
/** Кувалда в правой руке (grip), её держат за нижний край рукояти: side — с какой стороны кулака головка, long — от середины кулака до неё, м; r — радиус рукояти. */
export interface Sledgehammer { kind: 'sledgehammer'; r: number; side: 1 | -1; long: number; kg: number }
/**
 * Гибкий резиновый стержень с продольными рёбрами: концы — в кулаках, а между ними он гнётся и скручивается сам.
 * Концы лежат в tracks под именами flexR и flexL: [середина кулака, поворот]; ось x смотрит наружу вдоль стержня, y — на одно и то же ребро. Разошлось ребро у кулаков — стержень скручен.
 * r — радиус, long — длина, half — от середины стержня до середины кулака, м.
 */
export interface FlexBar { kind: 'flexbar'; r: number; long: number; half: number }
/** Толстые резиновые накладки на рукояти: по одной в каждом кулаке (grip), надеты на гантели. r — радиус снаружи, long — длина, м; spin — поворот вокруг рукояти, рад: разрез накладки смотрит вверх. */
export interface FatGrips { kind: 'fatgrips'; r: number; long: number; spin?: number }
/**
 * Блин, который лежит ступицей вверх, и его поднимают за неё: tracks.disc — середина ступицы внизу (там, где она выходит из блина) и поворот, y — вверх.
 * r — радиус ступицы, high — на сколько она выше дна выемки, base — дно выемки над полом, м.
 */
export interface HubPlate { kind: 'hubplate'; kg: number; r: number; high: number; base: number }
/**
 * Ведро с сухим рисом на полу. Стенки и рис спереди полупрозрачные, чтобы была видна кисть внутри.
 * at — место [x, z], r — радиусы дна и верха, height — высота, level — уровень риса, wrist — где в рис уходит рука [x, z], м.
 */
export interface RiceBucket { kind: 'ricebucket'; at: [number, number]; r: [number, number]; height: number; level: number; wrist: [number, number] }

/** Гантельные блины: вес → [радиус, толщина], м. */
const DISCS: Record<number, [number, number]> = { 5: [0.105, 0.026], 2.5: [0.082, 0.022], 1.25: [0.064, 0.018] };

/** Блин с отверстием hole: ось — x, внутренняя сторона в нуле, обод и ступица толще середины. */
function disc(r: number, w: number, hole: number) {
  const b = 0.004, d = w * 0.22, half: [number, number][] = [[hole, 0], [hole + 0.013, 0], [hole + 0.017, d], [r * 0.8, d], [r * 0.85, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b]];
  const g = new THREE.LatheGeometry([...half.map(([y, x]) => new THREE.Vector2(y, x)), ...[...half].reverse().map(([y, x]) => new THREE.Vector2(y, w - x))], 64);
  return creased(g.rotateZ(-Math.PI / 2));
}

/** Гайка-«звёздочка» с шестью лепестками: ось — x, начало в нуле. */
function starNut(r: number, w: number) {
  const s = new THREE.Shape(), N = 72;
  for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI, p = r * (1 - 0.13 * (0.5 + 0.5 * Math.cos(6 * a))); if (i) s.lineTo(p * Math.cos(a), p * Math.sin(a)); else s.moveTo(p, 0); }
  s.closePath();
  return creased(new THREE.ExtrudeGeometry(s, { depth: w - 0.004, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, 0.002).rotateY(Math.PI / 2));
}

/** Снаряд в правой руке: группа, которая ходит за рукоятью; ось рукояти — x, к мизинцу. */
function inHand(k: Kit) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  k.poses.push((s) => place(o, -1, s));
  k.reach.push((s) => { place(o, -1, s); return corners(o); });
  return o;
}

export function leverbell(k: Kit, g: LeverBell) {
  const hand = inHand(k), o = new THREE.Group(), S = k.mat('steel'), P = k.mat('plate'), tail = 0.064;
  // дальше блины — в сторону +x
  if (g.side < 0) o.rotation.y = Math.PI;
  hand.add(o);
  k.bar(o, k.mat('knurl'), [-tail, 0, 0], [0.066, 0, 0], g.r, 30);
  for (const x of [-tail, 0.066]) k.rod(o, S, g.r * 1.22, 0.007, x, 0, 0, 30);
  k.bar(o, S, [0.066, 0, 0], [g.long + 0.075, 0, 0], g.r * 0.88, 28);
  // упорное кольцо, блины, гайка
  k.rod(o, S, 0.026, 0.012, g.long - 0.006, 0, 0, 36);
  let x = g.long;
  for (const kg of g.plates) {
    const [r, w] = DISCS[kg];
    k.add(o, disc(r, w, g.r * 0.9), P, x, 0, 0);
    for (const s of SIDES) {
      const face = k.badge(o, new THREE.RingGeometry(r * 0.44, r * 0.8, 60, 1), () => kilos(kg));
      face.position.set(s > 0 ? x + w - w * 0.22 + 0.0007 : x + w * 0.22 - 0.0007, 0, 0);
      face.rotation.y = (s * Math.PI) / 2;
    }
    x += w + 0.0015;
  }
  k.add(o, starNut(0.029, 0.017), k.mat('frame'), x, 0, 0);
}

export function sledgehammer(k: Kit, g: Sledgehammer) {
  const hand = inHand(k), o = new THREE.Group(), R = k.mat('rubber'), tail = 0.075;
  if (g.side < 0) o.rotation.y = Math.PI;
  hand.add(o);
  // рукоять: резиновая накладка с буртиками внизу, дальше гладкий черенок, у головки — защитная муфта
  k.bar(o, R, [-tail, 0, 0], [0.13, 0, 0], g.r, 30);
  k.bar(o, R, [-tail - 0.012, 0, 0], [-tail, 0, 0], g.r * 1.22, 30, g.r * 1.3);
  for (const x of [0.13, 0.142]) k.rod(o, R, g.r * 1.13, 0.006, x, 0, 0, 30);
  k.bar(o, k.mat('frame'), [0.13, 0, 0], [g.long - 0.02, 0, 0], g.r * 0.92, 30);
  k.bar(o, R, [g.long - 0.115, 0, 0], [g.long - 0.028, 0, 0], g.r * 1.12, 30, g.r * 1.32);
  // головка: восьмигранный брус поперёк рукояти, бойки чуть расширены
  const a = 0.0285, c = a * 0.42, half = 0.066, oct = new THREE.Shape([[a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c], [-a + c, -a], [a - c, -a]].map(([x, y]) => new THREE.Vector2(x, y)));
  k.add(o, creased(new THREE.ExtrudeGeometry(oct, { depth: half * 2 - 0.03, bevelEnabled: false }).translate(0, 0, -half + 0.015)), k.mat('plate'), g.long, 0, 0);
  for (const s of SIDES) k.bar(o, k.mat('steel'), [g.long, 0, s * (half - 0.015)], [g.long, 0, s * half], a * 1.17, 40);
  for (const s of SIDES) k.bar(o, k.mat('steel'), [g.long, 0, s * half], [g.long, 0, s * (half + 0.004)], a * 1.17, 40, a * 1.02);
  k.bar(o, k.mat('frame'), [g.long + a - 0.002, 0, 0], [g.long + a + 0.004, 0, 0], g.r * 0.85, 24);
  for (const s of SIDES) { // вес на щеках головки
    const face = k.badge(o, new THREE.PlaneGeometry(0.075, 0.0375), () => tag(`${g.kg} КГ`));
    face.position.set(g.long, s * (a + 0.0006), 0);
    face.rotation.set(-s * Math.PI / 2, 0, s * Math.PI / 2, 'XYZ');
  }
}

export function fatgrips(k: Kit, g: FatGrips) {
  const h = g.long / 2, hole = 0.0135, c = 0.0032, half: [number, number][] = [[hole, -h], [g.r - c, -h], [g.r - c * 0.3, -h + c * 0.3], [g.r, -h + c]];
  const shell = creased(new THREE.LatheGeometry([...half, ...[...half].reverse().map(([y, x]) => [y, -x]), half[0]].map(([y, x]) => new THREE.Vector2(y, x)), 56).rotateZ(-Math.PI / 2));
  const hands = SIDES.map((side) => {
    const hand = new THREE.Group(), o = new THREE.Group();
    k.group.add(hand);
    hand.add(o);
    hand.userData.moving = true;
    o.rotation.x = g.spin ?? 0;
    k.add(o, shell, k.mat('rubber', side), 0, 0, 0);
    // разрез, через который накладку надевают, и мелкие канавки у краёв
    k.box(o, k.mat('plate', side), g.long - 0.004, 0.0012, 0.0022, 0, g.r - 0.0002, 0, 0.0004);
    for (const s of SIDES) k.rod(o, k.mat('plate', side), g.r + 0.0002, 0.0016, s * (h - 0.0085), 0, 0, 56);
    return hand;
  });
  k.poses.push((s) => hands.forEach((o, i) => place(o, SIDES[i], s)));
}

export function hubplate(k: Kit, g: HubPlate) {
  const [R, w] = PLATES[g.kg], o = new THREE.Group(), hole = SHAFT.sleeveR, low = -g.base, rim = w - g.base, in1 = R * 0.8, in2 = R * 0.84, c = 0.006;
  o.userData.moving = true;
  k.group.add(o);
  // сечение от отверстия: дно, обод, выемка, ступица чуть сужается кверху
  const P: [number, number][] = [[hole, low], [R * 0.3, low], [R * 0.34, low + 0.003], [R * 0.82, low + 0.003], [R * 0.86, low], [R - c, low], [R - c * 0.3, low + c * 0.3], [R, low + c], [R, rim - c], [R - c * 0.3, rim - c * 0.3], [R - c, rim], [in2, rim], [in1, 0],
    [g.r + 0.004, 0], [g.r + 0.0008, 0.002], [g.r - 0.0002, 0.006], [g.r - 0.0008, g.high - 0.003], [g.r - 0.0035, g.high], [hole, g.high], [hole, low]];
  k.add(o, creased(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 96)), k.mat('plate'), 0, 0, 0);
  const bush: [number, number][] = [[hole - 0.0012, low], [hole + 0.004, low - 0.0004], [hole + 0.004, g.high + 0.0007], [hole - 0.0012, g.high], [hole - 0.0012, low]];
  k.add(o, creased(new THREE.LatheGeometry(bush.map(([x, y]) => new THREE.Vector2(x, y)), 60)), k.mat('steel'), 0, 0, 0);
  const face = k.badge(o, new THREE.RingGeometry(R * 0.36, in1 * 0.985, 72, 1), () => kilos(g.kg));
  face.position.y = 0.0007;
  face.rotation.x = -Math.PI / 2;
  const put = ({ at }: Pick<Sample, 'at'>) => { const v = at.disc; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return Array.from({ length: 12 }, (_, i) => new THREE.Vector3(R * Math.cos((i * Math.PI) / 6), low, R * Math.sin((i * Math.PI) / 6)).applyMatrix4(o.matrixWorld)); });
}

/** Рисовые зёрна вперемешку на квадрате, края которого сходятся: count — сколько их, fill — чем залит фон между ними, alpha — насколько видны сами зёрна. */
function grains(count: number, fill: string, alpha: number) {
  const S = 768, long = 25, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = fill;
  x.fillRect(0, 0, S, S);
  let seed = 11;
  const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, twins = (v: number) => (v < long ? [v, v + S] : v > S - long ? [v, v - S] : [v]);
  for (let i = 0; i < count; i++) {
    const a = dice() * S, b = dice() * S, turn = dice() * Math.PI, l = long * (0.85 + dice() * 0.3), w = l * 0.15, tone = 0.78 + dice() * 0.22, c = [222, 211, 184].map((v) => Math.round(v * tone));
    for (const px of twins(a)) for (const py of twins(b)) {
      x.setTransform(Math.cos(turn), Math.sin(turn), -Math.sin(turn), Math.cos(turn), px, py);
      x.fillStyle = `rgba(74,66,50,${(alpha * 0.55).toFixed(2)})`;
      x.beginPath(); x.ellipse(l * 0.05, w * 0.45, l / 2, w * 1.15, 0, 0, 7); x.fill();
      x.fillStyle = `rgba(${c.join()},${alpha})`;
      x.beginPath(); x.ellipse(0, 0, l / 2, w, 0, 0, 7); x.fill();
    }
  }
  return cv;
}

export function ricebucket(k: Kit, g: RiceBucket) {
  const o = new THREE.Group(), [r0, r1] = g.r, H = g.height, at = (y: number) => r0 + ((r1 - r0) * y) / H, F = k.mat('frame'), wall = 0.0025, low = 0.012;
  o.position.set(g.at[0], 0, g.at[1]);
  k.group.add(o);
  /** Полупрозрачная деталь: order — очередь рисования (от дальних к ближним), inside — видна изнутри. */
  const veil = (geo: THREE.BufferGeometry, order: number, inside: boolean, draw: () => THREE.Texture, rough = 0.85) => {
    const m = k.badge(o, geo, draw), mat = m.material as THREE.MeshStandardMaterial;
    Object.assign(mat, { side: inside ? THREE.BackSide : THREE.FrontSide, depthWrite: false, roughness: rough, polygonOffset: false });
    m.renderOrder = order;
    m.receiveShadow = false; // ведро полное: тени от кисти внутри него не бывает
    return m;
  };
  const tint = (light: string, dark: string) => () => { const cv = document.createElement('canvas'); cv.width = cv.height = 4; const x = cv.getContext('2d')!; x.fillStyle = lum(cssColor('--bg')) > 0.5 ? light : dark; x.fillRect(0, 0, 4, 4); return texture(cv); };
  const tube = (a: number, b: number, gap: number) => new THREE.CylinderGeometry(at(b) - gap, at(a) - gap, b - a, 72, 1, true).translate(0, (a + b) / 2, 0);
  // рис: у дальней стенки, на дне и сверху — сплошной, у ближней стенки — редкий, сквозь него видно кисть; w × h — размер листа, м
  const rice = (count: number, fill: string, alpha: number) => { let cv: HTMLCanvasElement; return (w: number, h: number) => () => { const t = texture((cv ??= grains(count, fill, alpha))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 0.22, h / 0.22); return t; }; };
  const solid = rice(5200, 'rgb(122,111,87)', 0.95), thin = rice(1500, 'rgba(150,138,110,.2)', 0.34), around = 4 * 0.22, tall = g.level - low;
  veil(tube(low, g.level, wall + 0.001), 1, true, solid(around, tall));
  veil(new THREE.CircleGeometry(at(low) - wall - 0.001, 72).rotateX(-Math.PI / 2).translate(0, low + 0.001, 0), 1, false, solid(2 * at(low), 2 * at(low)));
  const R = at(g.level) - wall - 0.0005, top = new THREE.RingGeometry(0.0001, R, 72, 22).rotateX(-Math.PI / 2), p = top.attributes.position;
  for (let i = 0; i < p.count; i++) { // вокруг руки рис чуть приподнят, по кругу лежит неровно
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x - (g.wrist[0] - g.at[0]), z - (g.wrist[1] - g.at[1])), edge = Math.min(1, (R - Math.hypot(x, z)) / 0.02);
    p.setY(i, g.level + edge * (0.011 * Math.exp(-((d / 0.055) ** 2)) + 0.0022 * Math.sin(x * 61 + 1.3) * Math.cos(z * 47) + 0.0014 * Math.sin(x * 118 - z * 93)));
  }
  top.computeVertexNormals();
  const heap = veil(top, 2, false, solid(2 * R, 2 * R));
  heap.receiveShadow = true;
  veil(tube(low, g.level, wall + 0.001), 3, false, thin(around, tall));
  // стенки
  veil(tube(low, H - 0.004, 0), 0, true, tint('rgba(120,132,150,.3)', 'rgba(150,165,190,.16)'), 0.4);
  veil(tube(low, H - 0.004, 0), 4, false, tint('rgba(120,132,150,.2)', 'rgba(160,176,200,.12)'), 0.3);
  // дно, кромка с ребром жёсткости
  const ring = (y: number, w: number, out: number) => k.add(o, creased(new THREE.LatheGeometry([[at(y) - wall, 0], [at(y) + out - 0.001, 0], [at(y) + out, 0.001], [at(y) + out, w - 0.001], [at(y) + out - 0.001, w], [at(y) - wall, w], [at(y) - wall, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 80)), F, 0, y - w, 0);
  k.bar(o, F, [0, 0.001, 0], [0, low, 0], r0 - 0.001, 64, at(low) - 0.0005);
  ring(H, 0.009, 0.005);
  ring(H - 0.024, 0.004, 0.0035);
  // дужка лежит с дальней стороны: проволока и пластиковая ручка
  const ear = H - 0.036, hang = 1.05, a = at(ear) + 0.006, b = 0.175, arc = (t: number): [number, number, number] => { const q = Math.PI * t; return [-a * Math.cos(q), ear - b * Math.sin(q) * Math.cos(hang), -b * Math.sin(q) * Math.sin(hang)]; };
  k.tube(o, k.mat('steel'), Array.from({ length: 25 }, (_, i) => arc(i / 24)), 0.0022, 0.02, 10);
  k.tube(o, k.mat('rubber'), Array.from({ length: 9 }, (_, i) => arc(0.41 + 0.18 * (i / 8))), 0.0085, 0.02, 16);
  for (const s of SIDES) k.bar(o, F, [s * (at(ear) - 0.001), ear, 0], [s * (a + 0.004), ear, 0], 0.012, 24);
  k.reach.push(() => [[-r1, 0, 0], [r1, 0, 0], [0, 0, r1], [0, 0, -r1]].map(([x, y, z]) => new THREE.Vector3(x + g.at[0], y, z + g.at[1])));
}

const FIST = 0.043, RIBS = 12, SEG = 48, FREE = 30; // половина кулака; рёбра стержня; граней вокруг; отрезков между кулаками

/** Осевая линия гибкого стержня справа налево: точки, направления и сторона, куда смотрит первое ребро. */
function bent(g: FlexBar, { at }: Pick<Sample, 'at'>) {
  const V = THREE.Vector3, end = (v: number[]) => { const q = new THREE.Quaternion(v[3], v[4], v[5], v[6]).normalize(); return { p: new V(v[0], v[1], v[2]), x: new V(1, 0, 0).applyQuaternion(q), y: new V(0, 1, 0).applyQuaternion(q) }; };
  const R = end(at.flexR), L = end(at.flexL), tail = g.long / 2 - g.half, P: THREE.Vector3[] = [], T: THREE.Vector3[] = [], w: number[] = [];
  const put = (p: THREE.Vector3, t: THREE.Vector3, k: number) => { P.push(p); T.push(t); w.push(k); };
  // конец в кулаке прямой; между кулаками — плавная кривая
  for (const d of [tail, tail - 0.004, 0]) put(R.p.clone().addScaledVector(R.x, d), R.x.clone().negate(), 0);
  const a = R.p.clone().addScaledVector(R.x, -FIST), b = L.p.clone().addScaledVector(L.x, -FIST), l = a.distanceTo(b), m = R.x.clone().multiplyScalar(-l), n = L.x.clone().multiplyScalar(l);
  for (let i = 0; i <= FREE; i++) {
    const t = i / FREE, t2 = t * t, t3 = t2 * t;
    put(new V().addScaledVector(a, 2 * t3 - 3 * t2 + 1).addScaledVector(m, t3 - 2 * t2 + t).addScaledVector(b, 3 * t2 - 2 * t3).addScaledVector(n, t3 - t2),
      new V().addScaledVector(a, 6 * t2 - 6 * t).addScaledVector(m, 3 * t2 - 4 * t + 1).addScaledVector(b, 6 * t - 6 * t2).addScaledVector(n, 3 * t2 - 2 * t).normalize(), t);
  }
  for (const d of [0, tail - 0.004, tail]) put(L.p.clone().addScaledVector(L.x, d), L.x.clone(), 1);
  // ребро переносится вдоль линии без поворота вокруг неё, а то, на сколько оно разошлось с левым кулаком, делится поровну по свободной части
  const U = [R.y.clone()], q = new THREE.Quaternion();
  for (let i = 1; i < P.length; i++) U.push(U[i - 1].clone().applyQuaternion(q.setFromUnitVectors(T[i - 1], T[i])));
  const last = U[U.length - 1], twist = Math.atan2(last.clone().cross(L.y).dot(L.x), last.dot(L.y));
  U.forEach((u, i) => u.applyAxisAngle(T[i], twist * w[i]).addScaledVector(T[i], -u.dot(T[i])).normalize());
  return { P, T, U };
}

export function flexbar(k: Kit, g: FlexBar) {
  const rows = FREE + 7, ring = SEG + 1, mesh = (name: 'rubber' | 'frame', count: number, idx: number[]) => {
    const geo = new THREE.BufferGeometry().setIndex(idx), pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', pos); geo.setAttribute('normal', nor);
    const o = k.add(k.group, geo, k.mat(name));
    o.userData.live = o.userData.moving = true;
    o.frustumCulled = false;
    return { pos, nor };
  };
  // стержень: круглое сечение и два торца
  const body: number[] = [], strip: number[] = [], E = rows * ring;
  for (let i = 1; i < rows; i++) for (let j = 0; j < SEG; j++) { const a = (i - 1) * ring + j, b = a + ring; body.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const s of [0, 1]) for (let j = 0; j < SEG; j++) { const c = E + s * (ring + 1), a = c + 1 + j; body.push(...(s ? [c, a, a + 1] : [c, a + 1, a])); }
  // рёбра: по четыре точки в сечении — подошва, верх, верх, подошва
  for (let r = 0; r < RIBS; r++) for (let i = 1; i < rows; i++) for (let j = 0; j < 3; j++) { const a = (r * rows + i - 1) * 4 + j, b = a + 4; strip.push(a, a + 1, b, a + 1, b + 1, b); }
  const tube = mesh('rubber', E + 2 * (ring + 1), body), ribs = mesh('frame', RIBS * rows * 4, strip);
  const low = g.r * 0.92, turn = (2 * Math.PI) / RIBS, wide = turn * 0.27, PROFILE = [[-wide * 1.25, 0, -0.9], [-wide * 0.8, 1, -0.25], [wide * 0.8, 1, 0.25], [wide * 1.25, 0, 0.9]];
  const e = new THREE.Vector3(), f = new THREE.Vector3(), W = new THREE.Vector3(), n = new THREE.Vector3();
  const round = (u: THREE.Vector3, a: number) => { e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a)); f.copy(W).multiplyScalar(Math.cos(a)).addScaledVector(u, -Math.sin(a)); };
  const put = ({ pos, nor }: typeof tube, i: number, p: THREE.Vector3, d: THREE.Vector3, r: number, m: THREE.Vector3) => { pos.setXYZ(i, p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); nor.setXYZ(i, m.x, m.y, m.z); };
  k.poses.push((s) => {
    const { P, T, U } = bent(g, s);
    for (let i = 0; i < rows; i++) {
      W.copy(T[i]).cross(U[i]);
      for (let j = 0; j <= SEG; j++) { round(U[i], (j / SEG) * 2 * Math.PI); put(tube, i * ring + j, P[i], e, low, e); }
      const tip = i === 0 || i === rows - 1 ? 0 : 1; // у торца ребро сходит на нет
      for (let r = 0; r < RIBS; r++) PROFILE.forEach(([a, top, side], j) => {
        round(U[i], r * turn + a);
        n.copy(e).addScaledVector(f, side).normalize();
        put(ribs, (r * rows + i) * 4 + j, P[i], e, top && tip ? g.r : low - 0.0002, n);
      });
    }
    for (const c of [0, 1]) {
      const i = c ? rows - 1 : 0, from = E + c * (ring + 1), m = n.copy(T[i]).multiplyScalar(c ? 1 : -1).clone();
      W.copy(T[i]).cross(U[i]);
      put(tube, from, P[i], m, 0, m);
      for (let j = 0; j <= SEG; j++) { round(U[i], (j / SEG) * 2 * Math.PI); put(tube, from + 1 + j, P[i], e, low, m); }
    }
    for (const x of [tube, ribs]) x.pos.needsUpdate = x.nor.needsUpdate = true;
  });
  k.reach.push((s) => bent(g, s).P.filter((_, i) => i % 6 === 0));
}

/** Надпись по кругу блина: вес сверху и снизу. */
function kilos(kg: number) {
  const S = 384, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.15}px Unbounded, Manrope, sans-serif`;
  // буквы идут по дуге: у маленького блина строка не помещается
  const R = S * 0.385, text = [...`${kg} КГ`.replace('.', ',')], w = text.map((c) => x.measureText(c).width), all = w.reduce((a, b) => a + b);
  for (const a of [0, Math.PI]) {
    let from = -all / 2;
    text.forEach((c, i) => { x.save(); x.rotate(a + (from + w[i] / 2) / R); x.fillText(c, 0, -R); x.restore(); from += w[i]; });
  }
  return texture(cv);
}
/** Надпись в одну строку. */
function tag(text: string) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 78px Unbounded, Manrope, sans-serif';
  x.fillText(text, 128, 66);
  return texture(cv);
}
function texture(cv: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type HandworkGear = LeverBell | Sledgehammer | FlexBar | FatGrips | HubPlate | RiceBucket;
export const HANDWORK = { leverbell, sledgehammer, flexbar, fatgrips, hubplate, ricebucket };
