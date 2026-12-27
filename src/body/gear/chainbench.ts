import * as THREE from 'three';
import { hands } from './cable';
import { SHAFT } from './free';
import { SIDES, type Kit, type P3, type Side } from './kit';

// Снаряды: жим с цепями и резиной, пуловеры со штангой, протракция лопаток.

/**
 * Тяжёлые цепи на втулках штанги, у каждой по два конца: лежащие звенья не двигаются, остальные поднимаются к грифу и висят отвесно.
 * x — место на втулке от середины грифа; drop — на сколько ниже оси грифа цепь перекинута: 0 — прямо через втулку, иначе через карабин тонкой основной цепи;
 * links — звеньев в одном конце; floor — путь каждого конца по полу справа, от свободного звена к подвесу, м. Первый конец уходит вниз со стороны ног, второй — со стороны головы.
 */
export interface HeavyChains { kind: 'heavychains'; x: number; drop: number; links: number; floor: P3[][] }
/**
 * Рукояти блока, на каждой висит цепь до пола. r — радиус рукояти; lean — на сколько ° скоба отклонена от отвеса к голове: отвесно она легла бы на предплечье;
 * links и floor — как у цепей на штанге, но конец один.
 */
export interface ChainHandles { kind: 'chainhandles'; r: number; lean: number; links: number; floor: P3[] }
/**
 * Трубчатый эспандер с двумя рукоятями, на трубке стоит поперечина скамьи. r и rest — радиус трубки и длина от пола до стропы в покое, м;
 * grip — радиус рукояти; foot — где трубка уходит под поперечину: [от середины, z середины поперечины].
 */
export interface TubePress { kind: 'tubepress'; r: number; rest: number; grip: number; foot: [number, number] }
/** Рама с перекладиной над грудью, на которую вешают резиновые петли: width — между стойками, z — их место, hook — высота грифа на крюках, beam — перекладина [высота, z], r — её радиус. */
export interface BandRack { kind: 'bandrack'; width: number; z: number; hook: number; beam: [number, number]; r: number }

type Vec = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), TAU = Math.PI * 2;

// ---------- цепь ----------
/** Звено: шаг цепи (он же длина звена изнутри), радиус прутка и ширина, м. Тяжёлая цепь, тонкая основная и карабин между ними. Шаг тяжёлой знает и scripts/moves/lib/chainbench.mjs. */
const HEAVY = { p: 0.044, r: 0.0055, w: 0.04 }, THIN = { p: 0.021, r: 0.0026, w: 0.0185 }, SNAP = { p: 0.062, r: 0.0045, w: 0.05 };
/** Радиус дуги, по которой цепь огибает втулку, карабин и (тонкая) втулку. */
const OVER = 0.047, IN_SNAP = 0.022, SMALL = 0.0345;
const TURN = 6, WIRE = 6; // на сколько отрезков делятся полукруг звена и сечение прутка

/** Звено в своих осях [вдоль цепи, поперёк, из плоскости звена]: точки, нормали и грани. */
function oval({ p, r, w }: typeof HEAVY) {
  const c = w / 2 - r, h = p / 2 + r - c, pos: number[] = [], nor: number[] = [], idx: number[] = [], rows = 2 * (TURN + 1);
  for (const e of [1, -1]) for (let i = 0; i <= TURN; i++) {
    const a = (i / TURN - 0.5) * Math.PI, x = Math.cos(a) * e, y = Math.sin(a) * e;
    for (let j = 0; j < WIRE; j++) {
      const b = (j / WIRE) * TAU, out = Math.cos(b), up = Math.sin(b);
      pos.push(e * h + (c + r * out) * x, (c + r * out) * y, r * up);
      nor.push(out * x, out * y, up);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < WIRE; j++) {
    const a = i * WIRE + j, b = ((i + 1) % rows) * WIRE + j, c2 = i * WIRE + ((j + 1) % WIRE), d = ((i + 1) % rows) * WIRE + ((j + 1) % WIRE);
    idx.push(a, b, c2, b, d, c2);
  }
  return { pos, nor, idx };
}

/** Одна сетка на count звеньев. set ставит звено между двумя узлами цепи; roll — поворот вокруг её хода, соседние звенья повёрнуты на четверть оборота. */
function linked(k: Kit, to: THREE.Object3D, m: THREE.Material, count: number, size = HEAVY) {
  const { pos, nor, idx } = oval(size), n = pos.length / 3, P = new Float32Array(count * n * 3), N = new Float32Array(count * n * 3), all: number[] = [];
  for (let i = 0; i < count; i++) for (const v of idx) all.push(v + i * n);
  const geo = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), q = new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', p); geo.setAttribute('normal', q); geo.setIndex(all);
  const mesh = k.add(to, geo, m), t = V(), w = V(), u = V(), turn = new THREE.Quaternion();
  mesh.userData.live = true;
  mesh.frustumCulled = false;
  return {
    set(i: number, a: Vec, b: Vec, roll: number) {
      t.copy(b).sub(a).normalize();
      w.set(Math.cos(roll), 0, Math.sin(roll)).applyQuaternion(turn.setFromUnitVectors(UP, t));
      u.crossVectors(t, w);
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, z = (a.z + b.z) / 2;
      for (let j = 0, at = i * n * 3; j < pos.length; j += 3, at += 3) {
        const [c, d, e, f, g, h] = [pos[j], pos[j + 1], pos[j + 2], nor[j], nor[j + 1], nor[j + 2]];
        P[at] = x + t.x * c + w.x * d + u.x * e; P[at + 1] = y + t.y * c + w.y * d + u.y * e; P[at + 2] = z + t.z * c + w.z * d + u.z * e;
        N[at] = t.x * f + w.x * g + u.x * h; N[at + 1] = t.y * f + w.y * g + u.y * h; N[at + 2] = t.z * f + w.z * g + u.z * h;
      }
    },
    done() { p.needsUpdate = q.needsUpdate = true; },
  };
}
/** Поворот звена: соседние — под 45° в разные стороны; слева — отражение правых. */
const rolled = (i: number, side: Side) => { const a = i % 2 ? -Math.PI / 4 : Math.PI / 4; return side < 0 ? a : Math.PI - a; };

/** Путь цепи по полу: точки и сколько до каждой от свободного конца. */
function lane(points: P3[], side: Side) {
  const p = points.map(([x, y, z]) => V(side < 0 ? x : -x, y, z)), s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1]));
  return { p, s, long: s[s.length - 1] };
}
type Lane = ReturnType<typeof lane>;
function along({ p, s }: Lane, x: number, out: Vec) {
  let i = 1;
  while (i < s.length - 1 && s[i] < x) i++;
  return out.copy(p[i - 1]).lerp(p[i], Math.min(1, (x - s[i - 1]) / (s[i] - s[i - 1])));
}
/** Цепь висит от точки f на полу до точки b: у пола она загибается по цепной линии. a — её параметр, long — длина. */
function hang(f: Vec, b: Vec) {
  const d = Math.max(1e-3, Math.hypot(b.x - f.x, b.z - f.z)), h = Math.max(0.01, b.y - f.y);
  let x = 5;
  for (let i = 0; i < 14; i++) x = Math.acosh(1 + (h / d) * x);
  const a = d / x;
  return { a, long: Math.sqrt(h * h + 2 * a * h) };
}
const F = V(), B = V();
/**
 * Узлы одного конца цепи, от свободного звена к верху: сначала лежат на своём пути, потом поднимаются к подвесу top.
 * R — радиус дуги, которой цепь его огибает (0 — просто висит на нём), e — с какой стороны она уходит вниз: 1 — со стороны ног.
 */
function fall(way: Lane, top: Vec, R: number, e: number, out: Vec[]) {
  const n = out.length - 1, L = n * HEAVY.p - (R * Math.PI) / 2; // до места, где цепь сходит с дуги
  B.set(top.x, top.y, top.z + e * R);
  // лежит столько, чтобы остатка как раз хватило до подвеса
  let lo = 0, hi = Math.min(L, way.long);
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (m + hang(along(way, m, F), B).long > L) hi = m; else lo = m; }
  const { a, long } = hang(along(way, lo, F), B), k = long / Math.max(1e-6, L - lo), dx = B.x - F.x, dz = B.z - F.z, d = Math.hypot(dx, dz) || 1;
  out.forEach((o, i) => {
    const s = i * HEAVY.p;
    if (s <= lo) { along(way, s, o); return; }
    if (s <= L) { const q = (s - lo) * k, x = a * Math.asinh(q / a); o.set(F.x + (dx / d) * x, F.y + Math.sqrt(a * a + q * q) - a, F.z + (dz / d) * x); return; }
    const b = (s - L) / R;
    o.set(top.x, top.y + R * Math.sin(b), top.z + e * R * Math.cos(b));
  });
}
/** Несколько концов цепи одной сеткой. */
function chain(k: Kit, m: THREE.Material, side: Side, links: number, floor: P3[][], R: number) {
  const ways = floor.map((p) => lane(p, side)), mesh = linked(k, k.group, m, links * ways.length), nodes = Array.from({ length: links + 1 }, () => V());
  return {
    ways,
    set(top: Vec) {
      ways.forEach((way, j) => {
        fall(way, top, R, j ? -1 : 1, nodes);
        for (let i = 0; i < links; i++) mesh.set(j * links + i, nodes[i], nodes[i + 1], rolled(links - 1 - i, side));
      });
      mesh.done();
    },
  };
}
/** Лежащая цепь в кадре: точки её пути с запасом на половину звена. */
const lying = (ways: Lane[]) => ways.flatMap((w) => w.p.filter((_, i) => i % 3 === 0).flatMap((p) => [V(p.x - 0.02, 0, p.z - 0.02), V(p.x + 0.02, 0, p.z + 0.02)]));

export function heavychains(k: Kit, g: HeavyChains) {
  const R = g.drop ? IN_SNAP : OVER, top = V();
  const sides = SIDES.map((s) => {
    const heavy = chain(k, k.mat('steel', s), s, g.links, g.floor, R), own = new THREE.Group();
    own.userData.moving = true;
    k.group.add(own);
    if (g.drop) {
      // основная цепь: петля вокруг втулки, оба её конца — в карабине
      const D = g.drop - SNAP.p - SNAP.r, a = Math.acos(SMALL / D), side = Math.sqrt(D * D - SMALL * SMALL), arc = SMALL * (TAU - 2 * a), whole = 2 * side + arc, n = Math.round(whole / THIN.p);
      const at = (d: number): Vec => {
        const back = d > whole / 2, x = back ? whole - d : d, e = back ? -1 : 1;
        if (x < side) return V(0, -D + (D - SMALL * Math.cos(a)) * (x / side), e * SMALL * Math.sin(a) * (x / side));
        const b = a + (x - side) / SMALL;
        return V(0, -SMALL * Math.cos(b), e * SMALL * Math.sin(b));
      };
      const thin = linked(k, own, k.mat('knurl', s), n, THIN), snap = linked(k, own, k.mat('knurl', s), 1, SNAP);
      for (let i = 0; i < n; i++) thin.set(i, at((i / n) * whole), at(((i + 1) / n) * whole), rolled(i, s));
      snap.set(0, V(0, -D - SNAP.p, 0), V(0, -D, 0), 0);
      // муфта карабина
      k.bar(own, k.mat('knurl', s), [s * (SNAP.w / 2 - SNAP.r), -D - 0.044, 0], [s * (SNAP.w / 2 - SNAP.r), -D - 0.018, 0], SNAP.r + 0.0025, 16);
    }
    return { s, heavy, own };
  });
  k.poses.push(({ bar }) => {
    if (!bar) return;
    for (const { s, heavy, own } of sides) {
      own.position.set(s * g.x, bar[0], bar[1]);
      heavy.set(top.set(s * g.x, bar[0] - g.drop, bar[1]));
    }
  });
  const still = sides.flatMap(({ heavy }) => lying(heavy.ways));
  k.reach.push(() => still);
}

/** Рукоять блока: резиновая накладка, стальная скоба и карабин на её конце — как у кроссовера. */
function stirrup(k: Kit, r: number, side: Side) {
  const hand = new THREE.Group(), o = new THREE.Group(), S = k.mat('steel', side);
  hand.userData.moving = true;
  k.group.add(hand);
  hand.add(o);
  o.position.x = OFF;
  k.handle(o, [-0.056, 0, 0], [0.056, 0, 0], r, side);
  k.tube(o, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12);
  k.bar(o, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
  k.tube(o, S, [[0, 0.189, 0.012], [0, 0.189, -0.012], [0, 0.237, -0.012], [0, 0.237, 0.012], [0, 0.189, 0.012]], 0.0036, 0.011, 10);
  return hand;
}
/** Середина рукояти на столько ближе к мизинцу, чем точка хвата; от неё до низа карабина, м. */
const OFF = 0.009, HOOK = 0.2335;

/** Поставить предмет в руку: x — вдоль рукояти d, y — туда, куда тянет to (поперёк рукояти). Возвращает y. */
const basis = new THREE.Matrix4(), Y = V(), Z = V();
function face(o: THREE.Object3D, p: Vec, d: Vec, to: Vec) {
  Y.copy(to).addScaledVector(d, -to.dot(d)).normalize();
  o.position.copy(p);
  o.quaternion.setFromRotationMatrix(basis.makeBasis(d, Y, Z.crossVectors(d, Y)));
  return Y;
}

export function chainhandles(k: Kit, g: ChainHandles) {
  const a = (g.lean * Math.PI) / 180, down = V(0, -Math.cos(a), -Math.sin(a)), top = V();
  const sides = SIDES.map((s) => ({ hand: stirrup(k, g.r, s), heavy: chain(k, k.mat('steel', s), s, g.links, [g.floor], 0) }));
  k.poses.push((sample) => {
    if (sample.grip) hands(sample).forEach(({ p, d }, i) => {
      const y = face(sides[i].hand, p, d, down);
      sides[i].heavy.set(top.copy(p).addScaledVector(d, OFF).addScaledVector(y, HOOK));
    });
  });
  const still = sides.flatMap(({ heavy }) => lying(heavy.ways));
  k.reach.push(() => still);
}

// ---------- резина ----------
const ASIDE = V(0, 0, -0.12);
export function tubepress(k: Kit, g: TubePress) {
  const [x, z] = g.foot, y = 0.007, thin = g.r * 0.86, [from, to] = [z + 0.034, z - 0.05];
  // трубка под поперечиной: приходит от правой руки, огибает опору сзади и уходит к левой
  k.tube(k.group, k.mat('cord'), [[-x, y + 0.004, from], [-x, y, z], [-x + 0.01, y, to], [x - 0.01, y, to], [x, y, z], [x, y + 0.004, from]], thin, 0.03, 14);
  const sides = SIDES.map((s) => {
    const o = new THREE.Group(), R = k.mat('rubber', s), line = k.add(k.group, new THREE.CylinderGeometry(1, 1, 1, 16), k.mat('cord', s));
    o.userData.moving = line.userData.live = line.userData.moving = true;
    k.group.add(o);
    // рукоять: резиновая накладка, тканевая стропа и втулка, в которую вставлена трубка
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], g.grip, s);
    for (const e of SIDES) k.beam(o, R, [e * 0.068, -0.012, 0], [e * 0.012, 0.15, 0], 0.004, 0.022, 0.002);
    k.bar(o, R, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    k.bar(o, k.mat('steel', s), [0, 0.14, 0], [0, 0.175, 0], 0.011, 20);
    return { s, o, line, foot: V(s * x, y + 0.004, from) };
  });
  const end = V(), d = V();
  k.poses.push((sample) => {
    if (sample.grip) hands(sample).forEach(({ p, d: axis }, i) => {
      // стропу чуть отводит к голове тыльная сторона предплечья, на которую она опирается
      const { o, line, foot } = sides[i], dir = face(o, p, axis, d.copy(foot).sub(p).normalize().add(ASIDE));
      end.copy(p).addScaledVector(dir, 0.17);
      d.copy(foot).sub(end);
      const long = d.length(), r = g.r / Math.sqrt(Math.max(1, long / g.rest));
      line.scale.set(r, long, r);
      line.position.copy(end).addScaledVector(d, 0.5);
      line.quaternion.setFromUnitVectors(UP, d.normalize());
    });
  });
}

export function bandrack(k: Kit, g: BandRack) {
  const { group, box, beam, bar, feet, rod, mat } = k, W = 0.07, w = g.width / 2, [yb, zb] = g.beam, tall = yb + 0.02, back = g.z - 0.42, front = zb + 0.34, near = g.z + W / 2;
  for (const s of SIDES) {
    const M = mat('frame', s), R = mat('rubber', s), x = s * w;
    // стойка с отверстиями, полоз на полу и подкосы
    box(group, M, W, tall - 0.04, W, x, tall / 2 + 0.02, g.z);
    box(group, M, W, 0.055, front - back, x, 0.034, (front + back) / 2);
    feet(group, [[x, 0, back + 0.012], [x, 0, front - 0.012]], 0.084, 0.05, s);
    beam(group, M, [x, 0.06, back + 0.07], [x, 0.62, g.z - 0.03], 0.045, 0.05);
    for (let y = 0.3; y < tall - 0.12; y += 0.075) {
      bar(group, R, [x + s * (W / 2 - 0.002), y, g.z], [x + s * (W / 2 + 0.0012), y, g.z], 0.0105, 16);
      if (Math.abs(y - g.hook) > 0.09) bar(group, R, [x, y, near - 0.002], [x, y, near + 0.0012], 0.0105, 16);
    }
    // крюк для грифа: муфта, полка и бортик
    box(group, M, W + 0.016, 0.11, W + 0.016, x, g.hook - 0.012, g.z, 0.01);
    box(group, R, 0.05, 0.022, 0.07, x, g.hook - SHAFT.r - 0.011, near + 0.036, 0.006);
    box(group, M, 0.05, 0.062, 0.016, x, g.hook - 0.002, near + 0.078, 0.006);
    // верхняя консоль с подкосом держит перекладину
    box(group, M, 0.06, 0.07, zb + 0.05 - g.z + W / 2, x, yb, (zb + 0.05 + g.z - W / 2) / 2);
    box(group, R, 0.064, 0.074, 0.014, x, yb, zb + 0.052, 0.005);
    beam(group, M, [x, yb - 0.27, near - 0.01], [x, yb - 0.03, g.z + (zb - g.z) * 0.62], 0.045, 0.045);
    rod(group, mat('steel', s), g.r + 0.012, 0.012, x - s * 0.035, yb, zb, 28);
  }
  rod(group, mat('steel'), g.r, g.width - 0.06, 0, yb, zb);
  // стойки связаны внизу, под скамьёй и наверху
  box(group, mat('frame'), g.width, 0.055, W, 0, 0.034, back + 0.075);
  box(group, mat('frame'), g.width - W, 0.05, 0.05, 0, 0.2, g.z);
  box(group, mat('frame'), g.width - W, 0.07, 0.06, 0, yb, g.z);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type ChainbenchGear = HeavyChains | ChainHandles | TubePress | BandRack;
export const CHAINBENCH = { heavychains, chainhandles, tubepress, bandrack };
