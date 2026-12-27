import * as THREE from 'three';
import type { Kit, Sample } from './kit';

// Снаряды: резиновая лента — петля на ногах или руках, лента от ноги или руки к опоре — и стойка, за которую её цепляют.
// Путь ленты (lay) считает и расчёт движения: scripts/moves/lib/bands-ring.mjs берёт его прямо отсюда,
// поэтому из соседних файлов здесь подключаются только типы.

/** Кожа под лентой: r[высота][угол] — от оси конечности до кожи, мм. Высоты идут через step (м), средняя строка — нулевая; угол — от местной z к местной x. */
export interface Skin { r: number[][]; step: number }

/**
 * Опора ленты. Где она: track — путь в tracks [x, y, z, поворот], at — неподвижная точка (и поворот), fist — кулак правой или левой руки (рукоять grip).
 * Как проходит лента: skin — огибает конечность (ось — местная y), r — огибает трубу такого радиуса (ось — местная y),
 * half — идёт прямо вдоль местной x от −half до half: сквозь кулак, под стопой, в креплении. squeeze — во сколько раз она там собрана по ширине.
 */
export interface Stop { track?: string; at?: number[]; fist?: 'r' | 'l'; skin?: Skin; r?: number; half?: number; squeeze?: number; keep?: Keep }

/**
 * Что закреплено на всё движение. Обычно лента выбирает путь в каждом кадре заново, и если два пути почти равны, она между соседними кадрами
 * перескакивает: выходит из другого конца кулака, поворачивается ребром, обходит ногу с другой стороны. Там, где так случается, выбор закрепляют;
 * подбирает его scripts/moves/lib/bandturn.mjs (сам — в bake.mjs), проверяет scripts/moves/bandturn.mjs.
 * out — из какого конца прямой опоры лента уходит дальше: 1 — со стороны местной x, −1 — с другой. side — в какую сторону она огибает опору вокруг местной y.
 * rib — как лежит ребро, пока лента выходит из прямой опоры почти вдоль неё: градусы от местной y к местной z (без него — вдоль z).
 * turn — на сколько примерно лента повёрнута на участке после этой опоры, градусы (без него — как короче).
 */
export interface Keep { out?: 1 | -1; side?: 1 | -1; rib?: number; turn?: number }

/**
 * Резиновая лента, натянутая через опоры over по порядку; loop — петля: от последней опоры возвращается к первой.
 * width и thick — ширина и толщина в покое, rest — длина в покое, м: чем сильнее лента растянута, тем она уже и тоньше.
 *   петля на щиколотках:      { loop: true, over: [{ track: 'ankleR', skin }, { track: 'ankleL', skin }] }
 *   петля от ноги к стойке:   { loop: true, over: [{ track: 'ankleL', skin }, { at: [x, y, z], r: 0.026 }] }
 *   петля за стойкой в руках: { over: [{ fist: 'r' }, { at: [x, y, z], r: 0.03 }, { fist: 'l' }] }
 *   лента между кулаками:     { over: [{ fist: 'r' }, { fist: 'l' }] }
 *   кольцо вокруг щиколотки:  { loop: true, over: [{ track: 'ankleR', skin }] }
 *   под стопами:              { over: [{ fist: 'r' }, { at: [−x, 0.004, z], half: 0.05 }, { at: [x, 0.004, z], half: 0.05 }, { fist: 'l' }] }
 */
export interface Band { kind: 'band'; over: Stop[]; loop?: boolean; width: number; thick: number; rest: number }

/** Стойка для ленты: труба радиуса r и высоты height на плите, прикрученной к полу; x, z — её место. */
export interface Post { kind: 'post'; x: number; z: number; r: number; height: number }

type Vec = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, DEG = 360 / TAU, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const LANES = [-1, -0.5, 0, 0.5, 1], MID = 2; // дорожки поперёк ленты: от нижнего края к верхнему
const ROUND = 24, SPAN = 8;                   // на сколько отрезков делятся дуга вокруг опоры и прямой участок
const FIST = 0.047, GATHER = 0.09;            // половина кулака; на таком расстоянии от него лента расправляется
const GAP = 0.0006;                           // лента лежит на коже, но не сливается с ней

/** Опора в этом кадре: место, оси и то, что найдено: где лента приходит (a) и уходит (b). */
interface Seat { stop: Stop; keep: Keep; p: Vec; x: Vec; y: Vec; z: Vec; half: number; squeeze: number; side: number; n: Vec; from: number; turn: number; a: Vec; b: Vec }

function seat(stop: Stop, s: Pick<Sample, 'at' | 'grip' | 'gripL'>): Seat {
  const p = V(), q = new THREE.Quaternion();
  if (stop.fist) {
    const left = stop.fist === 'l', g = left ? s.gripL ?? s.grip! : s.grip!;
    p.copy(g.p); q.copy(g.q);
    if (left) { p.x = -p.x; q.set(q.x, -q.y, -q.z, q.w); }
  } else {
    const v = stop.track ? s.at[stop.track] : stop.at!;
    p.set(v[0], v[1], v[2]);
    if (v.length > 6) q.set(v[3], v[4], v[5], v[6]).normalize();
  }
  const half = stop.half ?? (stop.fist ? FIST : 0), squeeze = stop.squeeze ?? (stop.fist ? 0.5 : 1);
  return { stop, keep: stop.keep ?? {}, p, x: V(1).applyQuaternion(q), y: V(0, 1).applyQuaternion(q), z: V(0, 0, 1).applyQuaternion(q), half, squeeze, side: 1, n: V(), from: 0, turn: 0, a: p.clone(), b: p.clone() };
}

/** От оси опоры до её поверхности под этим углом и на этой высоте, м. */
function radius({ r = 0, skin }: Stop, angle: number, h: number) {
  if (!skin) return r;
  const { r: rows, step } = skin, m = rows[0].length, x = ((((angle / TAU) % 1) + 1) % 1) * m, i = Math.floor(x), f = x - i;
  const y = clamp(h / step + (rows.length - 1) / 2, 0, rows.length - 1), k = Math.min(rows.length - 2, Math.floor(y));
  const at = (row: number[]) => { // плавно между соседними углами
    const [a, b, c, d] = [row[(i + m - 1) % m], row[i % m], row[(i + 1) % m], row[(i + 2) % m]];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  return (at(rows[k]) + (at(rows[k + 1]) - at(rows[k])) * (y - k)) / 1000;
}

/** Точка на поверхности опоры: лента лежит в плоскости поперёк n, lane — насколько в сторону от её середины. */
function spot(o: Seat, angle: number, lane = 0) {
  const dir = V().addScaledVector(o.z, Math.cos(angle)).addScaledVector(o.x, Math.sin(angle)), slope = -dir.dot(o.n) / o.y.dot(o.n);
  let h = 0;
  for (let i = 0; i < 3; i++) h = radius(o.stop, angle, h) * slope;
  h += lane * o.side;
  return o.p.clone().addScaledVector(o.y, h).addScaledVector(dir, radius(o.stop, angle, h));
}

/** Под каким углом опора дальше всего выступает в сторону m: там прямой участок ленты её касается. */
function far(o: Seat, m: Vec) {
  const at = (a: number) => spot(o, a).sub(o.p).dot(m), step = TAU / 36;
  let best = 0, top = -Infinity;
  for (let i = 0; i < 36; i++) { const v = at(i * step); if (v > top) { top = v; best = i * step; } }
  let lo = best - step, hi = best + step;
  for (let i = 0; i < 16; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (at(a) < at(b)) lo = a; else hi = b; }
  return (lo + hi) / 2;
}

/** Сделать v поперёк d. */
const across = (v: Vec, d: Vec) => v.clone().addScaledVector(d, -v.dot(d)).normalize();
/** Поворот от ребра a к ребру b вокруг хода ленты d; near — из равных поворотов взять ближний к этому, градусы. */
const turned = (a: Vec, b: Vec, d: Vec, near?: number) => {
  const t = Math.atan2(a.clone().cross(b).dot(d), a.dot(b));
  return near === undefined ? t : t + TAU * Math.round((near / DEG - t) / TAU);
};

/**
 * Как лежит лента в этом кадре: рёбра (по пять точек поперёк, от края до края) вдоль всего пути, растяжение (1 — покой), ширина и толщина сейчас, длина,
 * опоры (seats), рёбра на каждой из них (own) и на сколько градусов лента повёрнута на участках между ними (turns).
 * Лицевая сторона — вдоль × поперёк.
 */
export function lay(g: Omit<Band, 'kind'>, s: Pick<Sample, 'at' | 'grip' | 'gripL'>) {
  const seats = g.over.map((o) => seat(o, s)), count = seats.length, straight = (o: Seat) => o.half > 0;
  const round = g.loop && count > 1, after = (i: number) => (i + 1 < count ? seats[i + 1] : round ? seats[0] : null), before = (i: number) => (i ? seats[i - 1] : round ? seats[count - 1] : null);
  const way = (from: Vec, to: Vec) => to.clone().sub(from).normalize();
  // где лента касается опор: прямые участки и дуги зависят друг от друга, поэтому в несколько проходов
  for (let pass = 0; pass < 5; pass++) seats.forEach((o, i) => {
    const p = before(i), q = after(i);
    if (straight(o)) {
      const ends = [-1, 1].map((k) => o.p.clone().addScaledVector(o.x, k * o.half));
      const long = (a: Vec, b: Vec) => (p ? p.b.distanceTo(a) : 0) + (q ? q.a.distanceTo(b) : 0);
      const [a, b] = (o.keep.out ? o.keep.out > 0 : long(ends[0], ends[1]) <= long(ends[1], ends[0])) ? ends : ends.reverse();
      o.a.copy(a); o.b.copy(b);
      return;
    }
    if (!p && !q) { o.n.copy(o.y); o.turn = TAU; o.a = spot(o, 0); o.b = o.a.clone(); return; } // кольцо
    const come = p ? way(p.b, o.a) : way(q!.a, o.b), go = q ? way(o.b, q.a) : come.clone().negate();
    if (!pass) {
      const bend = come.clone().cross(go), was = seats.slice(0, i).reverse().find((e) => !straight(e));
      o.side = o.keep.side ?? ((bend.length() > 0.2 ? bend.dot(o.y) : was ? was.y.dot(o.y) * was.side : 1) < 0 ? -1 : 1);
    }
    const d = go.clone().sub(come), up = o.y.clone().multiplyScalar(o.side);
    o.n = across(up, d.lengthSq() > 1e-6 ? d.normalize() : up.clone().cross(come).normalize());
    const out = (t: Vec) => across(t, o.n).cross(o.n), to = far(o, out(go));
    o.from = far(o, out(come));
    const turn = ((((to - o.from) * o.side) % TAU) + TAU) % TAU;
    o.turn = turn > TAU * 0.92 ? 0 : turn;
    o.a = spot(o, o.from); o.b = spot(o, o.from + o.side * o.turn);
  });
  const arc = (o: Seat, lane = 0) => Array.from({ length: ROUND + 1 }, (_, j) => spot(o, o.from + (o.side * o.turn * j) / ROUND, lane));
  const arcs = (o: Seat) => { const l = LANES.map((k) => arc(o, k * w)); return l[0].map((_, j) => l.map((e) => e[j])); };
  let length = 0;
  seats.forEach((o, i) => {
    if (straight(o)) length += o.half * 2; else arc(o).forEach((p, j, all) => { if (j) length += p.distanceTo(all[j - 1]); });
    const q = after(i);
    if (q) length += o.b.distanceTo(q.a);
  });
  const stretch = Math.max(1, length / g.rest), width = g.width / Math.sqrt(stretch), thick = Math.max(0.0022, g.thick / Math.sqrt(stretch)), w = width / 2;

  // рёбра: сначала на самих опорах. На прямом проходе лента может лежать любой стороной, поэтому начинаем с той опоры, которую она огибает, и идём от неё к соседям, не переворачивая
  const own: Vec[][][] = [], wrap = Math.max(0, seats.findIndex((o) => !straight(o))), last = (list: Vec[][]) => list[list.length - 1];
  const through = (i: number, hint: Vec | null, back: boolean) => {
    // на входе и выходе лента плавно поворачивает, поперёк — так, чтобы не перекручиваться
    const o = seats[i], p = before(i), q = after(i), x = way(o.a, o.b), c = Math.min(0.02, o.half * 0.9), out: Vec[][] = [], { rib } = o.keep;
    const flat = rib === undefined ? across(o.z, x) : o.y.clone().multiplyScalar(Math.cos(rib / DEG)).addScaledVector(o.z, Math.sin(rib / DEG));
    const face = (t: Vec | null) => {
      const m = t ? t.clone().cross(x) : V(), k = m.length();
      if (rib === undefined || k > 0.3) return k > 0.3 ? m.normalize() : flat.clone();
      const u = Math.max(0, k / 0.15 - 1), s = u * u * (3 - 2 * u); // чем прямее выходит лента, тем ближе ребро к закреплённому направлению
      return m.multiplyScalar(((m.dot(flat) < 0 ? -1 : 1) * s) / Math.max(k, 1e-6)).addScaledVector(flat, 1 - s).normalize();
    };
    const come = p ? way(p.b, o.a) : null, go = q ? way(o.b, q.a) : null, first = face(come ?? go), end = face(go ?? come);
    if (first.dot(end) < 0) end.negate();
    if (hint) {
      const e = back ? end : first, d = back ? go! : come!, { turn } = (back ? o : p!).keep;
      // лента одинакова с обеих сторон, поэтому ребро можно развернуть на пол-оборота
      const near = turn === undefined ? e.dot(hint) : Math.cos(turned(across(hint, d), across(e, d), d) * (back ? -1 : 1) - turn / DEG);
      if (near < 0) { first.negate(); end.negate(); }
    }
    const next = g.loop && own[(i + 1) % count]; // петля замыкается: следующая опора уже разложена, и к ней участок повёрнут на столько, на сколько закреплено
    if (next && o.keep.turn !== undefined && Math.cos(turned(across(end, go!), across(next[0][4].clone().sub(next[0][0]), go!), go!) - o.keep.turn / DEG) < 0) end.negate();
    const add = (at: Vec, e: Vec) => out.push(LANES.map((l) => at.clone().addScaledVector(e, l * w * o.squeeze)));
    const corner = (from: Vec, mid: Vec, to: Vec, e: Vec) => { for (let k = 0; k <= 5; k++) { const t = k / 5; add(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(to, t * t), e); } };
    if (come) corner(o.a.clone().addScaledVector(come, -c), o.a, o.a.clone().addScaledVector(x, c), first); else for (const k of [0, c]) add(o.a.clone().addScaledVector(x, k), first);
    if (go) corner(o.b.clone().addScaledVector(x, -c), o.b, o.b.clone().addScaledVector(go, c), end); else for (const k of [-c, 0]) add(o.b.clone().addScaledVector(x, k), end);
    return out;
  };
  for (let k = 0; k < count; k++) {
    const back = !g.loop && k >= count - wrap, i = back ? count - 1 - k : (wrap + k) % count, near = k ? (back ? own[i + 1][0] : last(own[(i + count - 1) % count])) : null;
    own[i] = straight(seats[i]) ? through(i, near && near[4].clone().sub(near[0]), back) : arcs(seats[i]);
  }
  // потом прямые участки между ними: поворот и ширина плавно меняются от одной опоры к другой, у кулака лента собрана
  const ribs: Vec[][] = [], turns: number[] = [], ease = (x: number) => { const t = clamp(x / GATHER, 0, 1); return t * t * (3 - 2 * t); };
  own.forEach((list, i) => {
    ribs.push(...list);
    const q = after(i);
    if (!q) return;
    const A = last(list), B = own[(i + 1) % count][0], len = A[MID].distanceTo(B[MID]), axis = way(A[MID], B[MID]), ka = seats[i].squeeze, kb = q.squeeze;
    // край участка: куда смотрит ребро поперёк хода ленты, насколько оно наклонено и как отходит от прямой (на конусе ноги)
    const edge = (rib: Vec[]) => { const full = rib[4].clone().sub(rib[0]), e = across(full, axis), half = full.dot(e) / 2; return { e, lean: (half * 2) / full.length(), rest: rib.map((v, l) => v.clone().sub(rib[MID]).addScaledVector(e, -LANES[l] * half)) }; };
    const a = edge(A), b = edge(B), twist = turned(a.e, b.e, axis, seats[i].keep.turn);
    turns.push(twist * DEG);
    for (let j = 1; j < SPAN; j++) {
      const t = j / SPAN, c = A[MID].clone().lerp(B[MID], t), e = a.e.clone().applyAxisAngle(axis, twist * t);
      const half = w * Math.min(ka + (1 - ka) * ease(len * t), kb + (1 - kb) * ease(len * (1 - t))) * (a.lean + (b.lean - a.lean) * t);
      ribs.push(LANES.map((l, n) => c.clone().addScaledVector(e, l * half).addScaledVector(a.rest[n], 1 - t).addScaledVector(b.rest[n], t)));
    }
  });
  return { ribs, stretch, width, thick, length, seats, own, turns };
}

/** Лента: сетка пересчитывается в каждом кадре. */
export function band(k: Kit, g: Band) {
  const geo = new THREE.BufferGeometry(), o = k.add(k.group, geo, k.mat('cord')), ROW = 14; // на каждом ребре: 5 точек снаружи, 5 изнутри, по 2 на кромках
  o.userData.live = o.userData.moving = true;
  o.frustumCulled = false;
  let pos: THREE.BufferAttribute | null = null, nor: THREE.BufferAttribute;
  const build = (n: number) => {
    const idx: number[] = [], quad = (a: number, b: number, c: number, d: number) => idx.push(a, b, c, b, d, c);
    for (let r = 0; r < (g.loop ? n : n - 1); r++) {
      const a = r * ROW, b = ((r + 1) % n) * ROW;
      for (let l = 0; l < 4; l++) { quad(a + l, b + l, a + l + 1, b + l + 1); quad(a + 5 + l, a + 6 + l, b + 5 + l, b + 6 + l); }
      quad(a + 10, b + 10, a + 11, b + 11);
      quad(a + 12, a + 13, b + 12, b + 13);
    }
    // торцы незамкнутой ленты
    if (!g.loop) for (const [from, back] of [[n * ROW, true], [n * ROW + 10, false]] as const) for (let l = 0; l < 4; l++) { const [a, b, c, d] = [from + l, from + 5 + l, from + l + 1, from + 6 + l]; if (back) quad(a, c, b, d); else quad(a, b, c, d); }
    const size = n * ROW + (g.loop ? 0 : 20);
    pos = new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage);
    nor = new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);
  };
  const t = V(), e = V(), m = V(), out = V(), inn = V();
  k.poses.push((s) => {
    const { ribs, thick } = lay(g, s), n = ribs.length;
    if (!pos) build(n);
    const put = (i: number, p: Vec, d: Vec) => { pos!.setXYZ(i, p.x, p.y, p.z); nor.setXYZ(i, d.x, d.y, d.z); };
    ribs.forEach((rib, r) => {
      const a = ribs[g.loop ? (r + n - 1) % n : Math.max(0, r - 1)], b = ribs[g.loop ? (r + 1) % n : Math.min(n - 1, r + 1)];
      for (let l = 0; l < 5; l++) {
        t.copy(b[l]).sub(a[l]).normalize();
        e.copy(rib[Math.min(4, l + 1)]).sub(rib[Math.max(0, l - 1)]).normalize();
        m.copy(t).cross(e).normalize();
        out.copy(rib[l]).addScaledVector(m, GAP + thick); inn.copy(rib[l]).addScaledVector(m, GAP);
        const i = r * ROW, side = l === 0 ? -1 : l === 4 ? 1 : 0;
        if (side) { const c = i + (side > 0 ? 10 : 12); e.multiplyScalar(side); put(c, out, e); put(c + 1, inn, e); m.addScaledVector(e, 0.45).normalize(); } // край чуть скруглён
        put(i + l, out, m);
        if (side) m.copy(t).cross(e).multiplyScalar(side).normalize();
        put(i + 5 + l, inn, m.negate());
        if (!g.loop && (r === 0 || r === n - 1)) { const c = n * ROW + (r ? 10 : 0); if (!r) t.negate(); put(c + l, out, t); put(c + 5 + l, inn, t); }
      }
    });
    pos!.needsUpdate = nor.needsUpdate = true;
  });
  k.reach.push((s) => lay(g, s).ribs.filter((_, i) => i % 4 === 0).flatMap((r) => [r[0], r[4]]));
}

/** Стойка: труба с заглушкой, приварена к плите через воротник и четыре косынки, плита притянута к полу анкерами. */
export function post(k: Kit, g: Post) {
  const { box, bar, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), o = new THREE.Group(), w = 0.18;
  o.position.set(g.x, 0, g.z);
  k.group.add(o);
  box(o, R, w * 2 + 0.012, 0.006, w * 2 + 0.012, 0, 0.003, 0, 0.002);
  box(o, F, w * 2, 0.014, w * 2, 0, 0.013, 0, 0.005);
  bar(o, F, [0, 0.02, 0], [0, g.height, 0], g.r, 40);
  bar(o, F, [0, 0.02, 0], [0, 0.036, 0], g.r + 0.016, 40, g.r + 0.012);
  bar(o, R, [0, g.height, 0], [0, g.height + 0.016, 0], g.r + 0.003, 40, g.r - 0.002);
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const e = w - 0.045, d = Math.SQRT1_2;
    // косынка: треугольник от плиты к трубе, по диагонали — между ней и лентой остаётся место
    const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0.085, 0.006), new THREE.Vector2(0.006, 0.05), new THREE.Vector2(0, 0.05)]);
    const rib = k.add(o, new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }).translate(g.r - 0.003, 0.02, -0.004), F);
    rib.rotation.y = -Math.atan2(z * d, x * d);
    bar(o, S, [x * e, 0.02, z * e], [x * e, 0.024, z * e], 0.019, 28);
    bar(o, S, [x * e, 0.024, z * e], [x * e, 0.036, z * e], 0.0125, 6);
    bar(o, S, [x * e, 0.036, z * e], [x * e, 0.046, z * e], 0.0062, 16);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BandsGear = Band | Post;
export const BANDS = { band, post };
