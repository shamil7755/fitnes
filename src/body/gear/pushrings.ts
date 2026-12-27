import * as THREE from 'three';
import { SIDES, place, type Kit, type Sample, type Side } from './kit';

// Снаряды: отжимания и упоры на петлях, кольцах, брусьях.

/**
 * Гимнастические кольца, которые двигаются вместе с кистями: каждое на своей стропе, перекинутой через перекладину (сама перекладина — отдельный снаряд).
 * bar — высота её оси, barR — радиус, z — где она, half — стропа от середины; R — радиус осевой линии кольца, r — радиус трубы.
 * Кольцо держат за нижнюю точку: её место и направление трубы берутся из руки (grip, gripL). Верх кольца смотрит на крепление — стропа всегда прямая.
 * Длину стропы снаряд не проверяет: рукояти ведут вокруг крепления функцией suspension() из scripts/moves/lib/pushrings.mjs с теми же bar, half и z.
 */
export interface SwingRings { kind: 'swingrings'; bar: number; barR: number; z: number; half: number; R: number; r: number }
/** То же, но на стропах — мягкие рукояти подвесных петель; yoke — высота треугольника лямок над рукоятью, м (0.2). */
export interface SwingStraps { kind: 'swingstraps'; bar: number; barR: number; z: number; half: number; r: number; yoke?: number }

type Vec = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);
const soft = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };

// ---------- ленты ----------
const WRAP = 10, NEAR = 7, FAR = 12; // сечений: вокруг трубы, у каждого конца, между ними
/**
 * Стропа-петля, которая меняется каждый кадр: снизу обнимает трубу (середина a, направление da, радиус ra), сверху — перекладину (b, db, rb), между ними два слоя сходятся.
 * По пути лента поворачивается от одного направления к другому. w — ширина, t — толщина.
 */
function sling(k: Kit, w: number, t: number) {
  const n = 2 * (WRAP + 1) + 2 * (2 * NEAR + FAR), idx: number[] = [], geo = new THREE.BufferGeometry();
  const attr = () => new THREE.BufferAttribute(new Float32Array(n * 8 * 3), 3).setUsage(THREE.DynamicDrawUsage), pos = attr(), nor = attr();
  // сечение — прямоугольник; у каждой его стороны свои вершины, поэтому рёбра чёткие
  for (let i = 0; i < n; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, c = ((i + 1) % n) * 8 + f * 2; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  geo.setAttribute('position', pos);
  geo.setAttribute('normal', nor);
  geo.setIndex(idx);
  const mesh = k.add(k.group, geo, k.mat('cord'));
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  const D = V(), x = V(), m = V(), o = V(), p = V(), q = V(), e = V();
  return (a: Vec, da: Vec, ra: number, b: Vec, db: Vec, rb: number) => {
    const long = a.distanceTo(b), thin = 0.0032;
    let i = 0;
    D.copy(b).sub(a).normalize();
    /** f — доля высоты, up и out — от оси стропы вверх и к лицевой стороне, tilt — наклон лицевой стороны. */
    const put = (f: number, up: number, out: number, tilt: number) => {
      x.copy(da).lerp(db, f).addScaledVector(D, -(x.dot(D))).normalize();
      m.crossVectors(x, D);
      o.copy(m).multiplyScalar(Math.cos(tilt)).addScaledVector(D, Math.sin(tilt));
      p.copy(a).lerp(b, f).addScaledVector(D, up).addScaledVector(m, out);
      const at = (j: number, sx: number, h: number, nx: Vec, sign: number) => { q.copy(p).addScaledVector(x, sx * w / 2).addScaledVector(o, h); pos.setXYZ(i * 8 + j, q.x, q.y, q.z); e.copy(nx).multiplyScalar(sign); nor.setXYZ(i * 8 + j, e.x, e.y, e.z); };
      at(0, -1, 0, o, -1); at(1, 1, 0, o, -1);
      at(2, 1, 0, x, 1); at(3, 1, t, x, 1);
      at(4, 1, t, o, 1); at(5, -1, t, o, 1);
      at(6, -1, t, x, -1); at(7, -1, 0, x, -1);
      i++;
    };
    const gap = (d: number) => (d < 0.1 ? THREE.MathUtils.lerp(ra, thin, soft(d / 0.1)) : long - d < 0.1 ? THREE.MathUtils.lerp(rb, thin, soft((long - d) / 0.1)) : thin);
    const stops: number[] = [];
    for (let j = 1; j <= NEAR; j++) stops.push(0.1 * j / NEAR);
    for (let j = 1; j <= FAR; j++) stops.push(0.1 + (long - 0.2) * j / (FAR + 1));
    for (let j = NEAR; j >= 1; j--) stops.push(long - 0.1 * j / NEAR);
    for (let j = 0; j <= WRAP; j++) { const u = Math.PI * (1 + j / WRAP); put(0, Math.sin(u) * ra, Math.cos(u) * ra, u); }
    for (const d of stops) put(d / long, 0, gap(d), 0);
    for (let j = 0; j <= WRAP; j++) { const u = Math.PI * j / WRAP; put(1, Math.sin(u) * rb, Math.cos(u) * rb, u); }
    for (const d of stops.reverse()) put(d / long, 0, -gap(d), Math.PI);
    pos.needsUpdate = nor.needsUpdate = true;
  };
}
/** Плоская лента между двумя точками; flat — куда смотрит её ширина. */
function ribbon(k: Kit, w: number, t: number) {
  const o = k.add(k.group, new THREE.BoxGeometry(w, 1, t), k.mat('cord')), x = V(), y = V(), z = V(), m = new THREE.Matrix4();
  o.userData.live = true;
  o.scale.setScalar(0); // пока лента не натянута, в кадр не вписывается
  return (a: Vec, b: Vec, flat: Vec) => {
    y.copy(b).sub(a);
    o.scale.set(1, y.length(), 1);
    y.normalize();
    x.copy(flat).addScaledVector(y, -flat.dot(y)).normalize();
    z.crossVectors(x, y);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    o.position.copy(a).add(b).multiplyScalar(0.5);
  };
}
/** Поставить деталь в точку p: её ось y — вдоль d, ось x — как можно ближе к flat. */
function stand(o: THREE.Object3D, p: Vec, d: Vec, flat: Vec) {
  const x = flat.clone().addScaledVector(d, -flat.dot(d)).normalize();
  o.position.copy(p);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, x.clone().cross(d)));
}
/** Куда вдоль рукояти смотрит большой палец этой руки, поперёк стропы d. Так лента не перекручивается рывком, когда кисть проходит прямое положение. */
const thumb = (o: THREE.Object3D, s: Side, d: Vec) => { const x = X.clone().applyQuaternion(o.quaternion).multiplyScalar(s); return x.addScaledVector(d, -x.dot(d)).normalize(); };
/** Верх кольца или треугольника лямок отклонён от стропы d на tracks.sway °: [наружу от тела (минус — внутрь), к большому пальцу]. Так стропа проходит мимо руки, а не сквозь неё. */
function sway(s: Side, flat: Vec, d: Vec, sample: Sample) {
  const [out, lift = 0] = sample.at.sway ?? [0], tan = (a: number) => Math.tan((a * Math.PI) / 180);
  return d.clone().addScaledVector(flat.clone().cross(d), -s * tan(out)).addScaledVector(flat, tan(lift)).normalize();
}
/** В какую сторону лента ложится на перекладину: туда, куда ближе от рукояти. */
const across = (flat: Vec, s: Side) => V(flat.x * s < -0.5 ? -s : s, 0, 0);
const moving = (k: Kit) => { const o = new THREE.Group(); o.userData.moving = true; k.group.add(o); return o; };
/** Пряжка, которой меняют длину стропы, и прошивка под ней. */
function buckle(k: Kit, w: number) {
  const o = moving(k);
  k.box(o, k.mat('steel'), w + 0.012, 0.03, 0.017, 0, 0, 0, 0.004);
  k.box(o, k.mat('rubber'), w * 0.7, 0.014, 0.02, 0, 0.002, 0, 0.003);
  return o;
}

// ---------- кольца и петли на перекладине ----------
const WEB = 0.032, TAPE = 0.0024;
export function swingrings(k: Kit, g: SwingRings) {
  const sides = SIDES.map((s) => {
    const o = moving(k);
    k.add(o, new THREE.TorusGeometry(g.R, g.r, 22, 72), k.mat('frame'), 0, g.R, 0);
    return { s, o, hand: new THREE.Group(), strap: sling(k, WEB, TAPE), clasp: buckle(k, WEB), A: V(s * g.half, g.bar, g.z) };
  });
  k.poses.push((sample) => {
    for (const { s, o, hand, strap, clasp, A } of sides) {
      place(hand, s, sample);
      const P = hand.position, d = A.clone().sub(P).normalize(), flat = thumb(hand, s, d), B = across(flat, s), e = sway(s, flat, d, sample), top = P.clone().addScaledVector(e, 2 * g.R);
      stand(o, P, e, flat);
      strap(top, flat, g.r + 0.0004, A, B, g.barR + 0.0004);
      const f = 0.34 / top.distanceTo(A);
      stand(clasp, top.clone().lerp(A, f), A.clone().sub(top).normalize(), flat.clone().lerp(B, f));
    }
  });
  k.reach.push((sample) => sides.flatMap(({ s, hand }) => { place(hand, s, sample); const p = hand.position; return [p.clone().setY(p.y - g.r), V(p.x + s * g.R, p.y + g.R, p.z), V(p.x, p.y + g.R, p.z + g.R), V(p.x, p.y + g.R, p.z - g.R)]; }));
}

const HALF = 0.066; // половина рукояти петли
export function swingstraps(k: Kit, g: SwingStraps) {
  const yoke = g.yoke ?? 0.2, { mat, rod, box } = k;
  const sides = SIDES.map((s) => {
    const o = moving(k), knot = moving(k), M = mat('rubber');
    // рукоять: мягкая трубка, по краям буртики, из них выходят лямки
    rod(o, M, g.r, HALF * 2 - 0.01, 0);
    for (const e of SIDES) { rod(o, M, g.r * 1.32, 0.007, e * (HALF - 0.006)); rod(o, mat('steel'), g.r * 0.8, 0.012, e * (HALF + 0.003)); }
    box(knot, M, 0.036, 0.036, 0.014, 0, 0, 0, 0.005);
    return { s, o, knot, strap: sling(k, WEB * 0.94, TAPE), clasp: buckle(k, WEB * 0.94), webs: SIDES.map((e) => ({ e, set: ribbon(k, 0.026, 0.004) })), A: V(s * g.half, g.bar, g.z) };
  });
  k.poses.push((sample) => {
    for (const { s, o, knot, strap, clasp, webs, A } of sides) {
      place(o, s, sample);
      const P = o.position, d = A.clone().sub(P).normalize(), axis = X.clone().applyQuaternion(o.quaternion), flat = thumb(o, s, d), B = across(flat, s), e = sway(s, flat, d, sample), top = P.clone().addScaledVector(e, yoke), face = axis.clone().cross(e).normalize();
      strap(top, flat, 0.004, A, B, g.barR + 0.0004);
      const f = 0.3 / top.distanceTo(A), along = A.clone().sub(top).normalize();
      stand(knot, top, e.clone().add(along).normalize(), flat);
      stand(clasp, top.clone().lerp(A, f), along, flat.clone().lerp(B, f));
      // пара лямок сходится к прошивке
      for (const { e, set } of webs) set(P.clone().addScaledVector(axis, e * (HALF + 0.005)), top.clone().addScaledVector(axis, e * 0.006), face);
    }
  });
  k.reach.push((sample: Sample) => sides.map(({ s, o }) => { place(o, s, sample); return o.position.clone(); }));
}

// ---------- гриф в стойке, на который опираются руками ----------
/** Стойка, в которой гриф лежит в крюках со стороны человека (z — где гриф, человек — ближе к нулю): тело толкает гриф к стойкам, а не из крюков. */
export interface LeanRack { kind: 'leanrack'; width: number; z: number; hook: number }
export function leanrack(k: Kit, g: LeanRack) {
  const { group, box, beam, mat, feet } = k, w = g.width / 2, h = g.hook + 0.14, z = g.z + 0.072, R = 0.014;
  for (const s of SIDES) {
    const F = mat('frame', s), M = mat('rubber', s);
    box(group, F, 0.06, h, 0.06, s * w, h / 2, z);
    box(group, M, 0.066, 0.03, 0.066, s * w, h, z, 0.012);
    // опора: к человеку длиннее — туда стойку тянет вес тела
    box(group, F, 0.06, 0.05, 0.86, s * w, 0.034, z - 0.1);
    beam(group, F, [s * w, 0.05, z - 0.3], [s * w, 0.36, z - 0.02], 0.035, 0.035);
    feet(group, [[s * w, 0, z - 0.49], [s * w, 0, z + 0.29]], 0.075, 0.06);
    // крюк: полка и бортик
    box(group, M, 0.05, 0.022, 0.085, s * w, g.hook - R - 0.011, g.z + 0.002, 0.006);
    box(group, F, 0.05, 0.062, 0.016, s * w, g.hook - 0.002, g.z - 0.036, 0.006);
  }
  for (const y of [0.2, 0.62]) box(group, mat('frame'), g.width, 0.05, 0.05, 0, y, z);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PushringsGear = SwingRings | SwingStraps | LeanRack;
export const PUSHRINGS = { swingrings, swingstraps, leanrack };
