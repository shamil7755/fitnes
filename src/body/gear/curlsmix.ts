import * as THREE from 'three';
import { clip, column, hands, leave, type Column } from './cable';
import { creased, SIDES, type Kit, type P3, type Sample } from './kit';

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

/** Волна изогнутой рукояти: [от середины, насколько отклонена], м. Кисти лежат на внешних скосах. */
const WAVE: [number, number][] = [[0.045, 0], [0.16, -0.0275], [0.27, 0], [0.315, 0]];
/**
 * Блочная стойка (как column), на тросе — изогнутая рукоять под хват сверху: большие пальцы выше мизинцев (в wrists2.ts такая же — под хват снизу).
 * wave — насколько она отклонена от середины там, где её держат, м.
 */
export interface CurlEz extends Omit<Column, 'kind' | 'hold' | 'width' | 'half' | 'cuff'> { kind: 'curlez'; wave: number }

export function curlez(k: Kit, g: CurlEz) {
  const { rod, mat } = k, own: Kit = { ...k, poses: [], reach: [] }, had = new Set(k.group.children);
  column(own, { ...g, kind: 'column', hold: 'bar', width: 0.5 });
  // от прямой рукояти остаются вертлюг посередине, скоба и карабин: первые пять деталей — сам гриф, насечка и наконечники
  const swivel = k.group.children.find((o) => !had.has(o) && o.userData.moving)!;
  for (const o of swivel.children.slice(0, 5)) { (o as THREE.Mesh).geometry.dispose(); swivel.remove(o); }
  const o = new THREE.Group(), [last] = WAVE.at(-1)!;
  o.userData.moving = true;
  k.group.add(o);
  k.tube(o, mat('steel'), [...WAVE].reverse().map(([x, y]) => [-x, y, 0] as const).concat(WAVE.map(([x, y]) => [x, y, 0] as const)), g.r, 0.03, 28);
  for (const s of SIDES) {
    const [[x0, y0], [x1, y1]] = [WAVE[1], WAVE[2]], at = (f: number) => [s * (x0 + (x1 - x0) * f), y0 + (y1 - y0) * f, 0] as const;
    k.bar(o, mat('knurl'), at(0.1), at(0.9), g.r + 0.0004, 28);
    rod(o, mat('rubber'), g.r * 1.45, 0.016, s * (last + 0.004));
  }
  const X = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4();
  /** Поставить волну по кистям; возвращает середину рукояти. */
  const put = (s: Sample) => {
    const [a, b] = hands(s);
    y.copy(a.d).setX(0).normalize(); // концы рукояти опущены туда же, куда мизинцы
    o.position.copy(a.p).add(b.p).multiplyScalar(0.5).addScaledVector(y, g.wave);
    o.quaternion.setFromRotationMatrix(m.makeBasis(X, y, z.crossVectors(X, y)));
    return o.position;
  };
  k.poses.push((s) => {
    const p = put(s).clone(), { q } = s.grip!;
    for (const f of own.poses) f({ ...s, grip: { p, q }, gripL: undefined }); // трос тянет за середину
  });
  k.reach.push((s) => { const p = put(s); return SIDES.map((e) => new THREE.Vector3(e * (last + 0.02), p.y, p.z)); });
}

/**
 * Два упора под стопы на раме блочной стойки, между ними проходит трос: z — плоскость, в которую упираются подошвы (человек со стороны −z),
 * x — [внутренний край, внешний], y — [низ, верх], base — передняя труба стойки (z).
 */
export interface Footrest { kind: 'footrest'; z: number; x: [number, number]; y: [number, number]; base: number }

export function footrest(k: Kit, g: Footrest) {
  const { group, box, beam, bar, mat } = k, F = mat('frame'), w = g.x[1] - g.x[0], h = g.y[1] - g.y[0], ym = (g.y[0] + g.y[1]) / 2;
  for (const s of SIDES) {
    const x = s * (g.x[0] + g.x[1]) / 2;
    box(group, mat('rubber'), w, h, 0.012, x, ym, g.z + 0.006, 0.005);
    box(group, F, w - 0.004, h - 0.006, 0.01, x, ym, g.z + 0.017, 0.004);
    for (let i = 0; i < 5; i++) box(group, mat('rubber'), w - 0.024, 0.006, 0.004, x, g.y[0] + h * (0.14 + i * 0.18), g.z + 0.0005, 0.0015);
    // держатель: от упора к поперечине стойки и подкос к её передней трубе
    beam(group, F, [x, 0.05, g.z + 0.02], [x, 0.05, g.base], 0.05, 0.05);
    beam(group, F, [x, g.y[1] - 0.05, g.z + 0.02], [s * 0.03, g.y[1] - 0.02, g.base], 0.035, 0.035);
    bar(group, mat('steel'), [x - 0.022, 0.05, g.base - 0.037], [x + 0.022, 0.05, g.base - 0.037], 0.007, 12);
  }
}

/**
 * Блочная стойка с ремнём для поворотов предплечья. Конец ремня — валик радиуса r в правом кулаке, он выступает на out: [у большого пальца, у мизинца]; у большого пальца ремень выходит,
 * огибает кисть сверху и идёт к тросу. over — с какой стороны он её огибает: −1 — тыл кисти, 1 — пальцы. width и long — ширина и длина ремня до кольца.
 * hull — сечение кулака поперёк предплечья: [вдоль рукояти к мизинцу, из ладони], м, по кругу (считает lib/curlsmix-wrestle.mjs).
 * at, turn, pulley, rope, picked — где стойка, куда повёрнута, высота ролика, самая короткая длина троса и сколько плиток на штыре: как в raises.ts.
 */
export interface TwistStrap { kind: 'twiststrap'; at: [number, number]; turn: number; pulley: number; rope: number; picked: number; r: number; width: number; long: number; out: [number, number]; over: 1 | -1; hull: [number, number][] }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LINE = 0.062, WHEEL = 0.045; // те же размеры, что в cable.ts
type P2 = [number, number];

/** Стойка без рукояти: pull(точка в мире) подводит к ней трос и поднимает груз, from — её ролик. */
function loose(k: Kit, g: Pick<TwistStrap, 'at' | 'turn' | 'pulley' | 'rope' | 'picked' | 'r'>) {
  const home = new THREE.Group(), lines: ReturnType<Kit['cable']>[] = [];
  let pack!: ReturnType<Kit['stack']>;
  home.position.set(g.at[0], 0, g.at[1]);
  home.rotation.y = g.turn * DEG;
  k.group.add(home);
  column({
    ...k, group: home, poses: [], reach: [],
    cable: (...a: Parameters<Kit['cable']>) => { const c = k.cable(...a); lines.push(c); return c; },
    stack: (to: THREE.Object3D, o: Parameters<Kit['stack']>[1]) => (pack = k.stack(to, { ...o, picked: g.picked })),
  }, { kind: 'column', z: 0, pulley: g.pulley, face: 1, hold: 'bar', r: g.r, rope: g.rope });
  const bar = home.children[home.children.length - 1];
  bar.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  bar.removeFromParent();
  const [drop, line] = lines, wheel = V(0, g.pulley, LINE + WHEEL), yw = 2.12 + 0.04 + WHEEL + 0.012, zs = -0.235, end = V(); // ролик над грузом — как в column
  home.updateMatrixWorld(true);
  return {
    from: wheel.clone().applyMatrix4(home.matrixWorld),
    pull(to: THREE.Vector3) {
      home.worldToLocal(end.copy(to));
      const out = leave(wheel, end, WHEEL, 1), h = 0.014 + Math.max(0, out.distanceTo(end) - g.rope);
      line.set(out, end);
      pack.lift(h);
      drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs));
    },
  };
}

/** Натянутая нить: из точки a, куда она вышла в сторону −x, до p, огибая выпуклый многоугольник hull со стороны over. Сгибается не круче радиуса bend. */
function taut(a: P2, p: P2, hull: P2[], over: 1 | -1, bend: number): P2[] {
  // сначала короткая дуга у выхода, дальше кисть
  let curl = Array.from({ length: 12 }, (_, i): P2 => { const f = (i + 1) * 15 * DEG; return [a[0] - bend * Math.sin(f), a[1] + over * bend * (1 - Math.cos(f))]; }), left = hull.slice();
  const path: P2[] = [a];
  let at = a, head: P2 = [-1, 0];
  const far = (q: P2) => Math.hypot(q[0] - at[0], q[1] - at[1]);
  /** На сколько нить поворачивает к точке q в сторону кисти. */
  const turn = (q: P2, back: number) => {
    const x = q[0] - at[0], y = q[1] - at[1], t = Math.atan2(-over * (head[0] * y - head[1] * x), head[0] * x + head[1] * y);
    return t < -back ? t + 2 * Math.PI : t;
  };
  for (let n = 0; n < 60; n++) {
    // следующая точка — та, до которой поворачивать меньше всего; p — конец пути
    let best = turn(p, 1), next: P2 | null = null;
    for (const q of [...curl, ...left]) if (far(q) > 1e-4) { const t = turn(q, 1e-4); if (t < best) { best = t; next = q; } }
    if (!next) break;
    const d = far(next), i = curl.indexOf(next);
    head = [(next[0] - at[0]) / d, (next[1] - at[1]) / d];
    at = next;
    path.push(next);
    if (i < 0) { curl = []; left = left.filter((q) => q !== next); } else curl = curl.slice(i + 1);
  }
  return path;
}

export function twiststrap(k: Kit, g: TwistStrap) {
  const { from, pull } = loose(k, g), C = k.mat('cord'), S = k.mat('steel'), N = 48, THICK = 0.003, [out, tail] = g.out;
  const hand = new THREE.Group(), ring = new THREE.Group();
  for (const o of [hand, ring]) { o.userData.moving = true; k.group.add(o); }
  // валик в кулаке: свёрнутый ремень, у мизинца — упор
  k.bar(hand, C, [-out, 0, 0], [tail, 0, 0], g.r, 24);
  k.bar(hand, k.mat('rubber'), [tail - 0.002, 0, 0], [tail + 0.011, 0, 0], g.r * 1.45, 28);
  // кольцо, в которое продет ремень, и карабин
  const w = g.width / 2 + 0.005;
  k.tube(ring, S, [[0, 0, 0], [w, 0, 0], [w, 0.012, 0], [0.008, 0.032, 0], [-0.008, 0.032, 0], [-w, 0.012, 0], [-w, 0, 0], [0, 0, 0]], 0.0032, 0.008, 12);
  k.bar(ring, C, [-g.width / 2, 0, 0], [g.width / 2, 0, 0], 0.0056, 18);
  clip(k, ring, 0.022);

  // ремень: на каждом ребре две точки снаружи, две изнутри и по две на кромках
  const geo = new THREE.BufferGeometry(), strap = k.add(k.group, geo, C), idx: number[] = [];
  strap.userData.live = strap.userData.moving = true;
  strap.frustumCulled = false;
  for (let i = 0; i < N - 1; i++) {
    const a = i * 8, b = a + 8;
    for (const [p, q] of [[0, 1], [3, 2], [4, 5], [6, 7]]) idx.push(a + p, b + p, a + q, a + q, b + p, b + q);
  }
  const pos = new THREE.BufferAttribute(new Float32Array(N * 24), 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(N * 24), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);

  const x = V(), y = V(), z = V(), d = V(), t = V(), e = V(), m = V(), p = V(), end = V(), basis = new THREE.Matrix4();
  const put = (i: number, side: number, up: number, half: number, n: THREE.Vector3, sign: number) => {
    p.addScaledVector(e, side * half).addScaledVector(m, up * THICK / 2);
    pos.setXYZ(i, p.x, p.y, p.z); nor.setXYZ(i, n.x * sign, n.y * sign, n.z * sign);
    p.addScaledVector(e, -side * half).addScaledVector(m, -up * THICK / 2);
  };
  k.poses.push(({ grip }) => {
    if (!grip) return;
    x.set(1, 0, 0).applyQuaternion(grip.q); y.set(0, 1, 0).applyQuaternion(grip.q); z.set(0, 0, 1).applyQuaternion(grip.q);
    hand.position.copy(grip.p); hand.quaternion.copy(grip.q);
    d.copy(from).sub(grip.p);
    // путь по кисти — в плоскости поперёк предплечья, дальше прямо к ролику
    const flat = taut([-out, 0], [d.dot(x), d.dot(y)], g.hull, g.over, 0.011), path = flat.map(([a, b]) => grip.p.clone().addScaledVector(x, a).addScaledVector(y, b)), last = path[path.length - 1];
    let used = 0;
    const along = path.map((q, i) => (i ? (used += q.distanceTo(path[i - 1])) : 0));
    d.copy(from).sub(last).normalize();
    const spot = (s: number, to: THREE.Vector3) => {
      if (s >= used) return to.copy(last).addScaledVector(d, s - used);
      let i = 1;
      while (along[i] < s) i++;
      return to.copy(path[i - 1]).lerp(path[i], (s - along[i - 1]) / (along[i] - along[i - 1]));
    };
    for (let i = 0; i < N; i++) {
      const s = (g.long * i) / (N - 1), f = Math.min(1, s / 0.05), half = g.r * 0.85 + (g.width / 2 - g.r * 0.85) * f * f * (3 - 2 * f), c = i * 8;
      t.copy(spot(Math.min(g.long, s + 0.004), end)).sub(spot(Math.max(0, s - 0.004), p)).normalize();
      e.copy(z).addScaledVector(t, -z.dot(t)).normalize();
      m.crossVectors(t, e);
      spot(s, p);
      put(c, -1, 1, half, m, 1); put(c + 1, 1, 1, half, m, 1); put(c + 2, -1, -1, half, m, -1); put(c + 3, 1, -1, half, m, -1);
      put(c + 4, 1, 1, half, e, 1); put(c + 5, 1, -1, half, e, 1); put(c + 6, -1, -1, half, e, -1); put(c + 7, -1, 1, half, e, -1);
    }
    pos.needsUpdate = nor.needsUpdate = true;
    // кольцо на конце ремня смотрит на ролик
    spot(g.long, ring.position);
    e.copy(z).addScaledVector(d, -z.dot(d)).normalize();
    ring.quaternion.setFromRotationMatrix(basis.makeBasis(e, d, m.crossVectors(e, d)));
    pull(end.copy(ring.position).addScaledVector(d, 0.084));
  });
  k.reach.push(({ grip }) => (grip ? [grip.p.clone()] : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CurlsmixGear = CurlReverse | CurlEz | Footrest | TwistStrap;
export const CURLSMIX = { curlreverse, curlez, footrest, twiststrap };
