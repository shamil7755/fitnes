import * as THREE from 'three';
import { clip, column, cuff, hands, leave, rope, type Cuff } from './cable';
import { SIDES, type Kit } from './kit';

// Снаряды: пресс на блоках и повороты.

/**
 * Блочная стойка с канатом, которую можно поставить с любой стороны от человека: at — место передней трубы [x, z], turn — куда смотрит ролик, ° (как у onecable:
 * −90 — вправо от человека, стойка слева). pulley — высота ролика, r — радиус каната, line — самая короткая длина троса, picked — сколько плиток на штыре.
 * bent — пряди лежат на плече: их точки, от кулака до карабина, — в tracks.strandR0, strandR1, … и strandL0, … по две точки в каждом.
 */
export interface SideRope { kind: 'siderope'; at: [number, number]; turn: number; pulley: number; r: number; line: number; picked: number; bent?: boolean }

/**
 * Обе щиколотки на одном тросе: две манжеты (место каждой — в tracks.cuffR и cuffL, семь чисел), от их карабинов — короткие стропы к общему кольцу, от него — трос.
 * lead — от середины между манжетами до кольца, wire — толщина колец; остальное — как у siderope.
 */
export interface AnklePair { kind: 'anklepair'; at: [number, number]; turn: number; pulley: number; r: number; line: number; picked: number; cuffs: [Cuff, Cuff]; wire: number; lead: number }

/** Фитбол, который катится вбок: r — радиус, flat — на сколько он сплющен у пола. Где он — в tracks.ball: [x, y, z, поворот вокруг z]. */
export interface RollBall { kind: 'rollball'; r: number; flat: number }

/**
 * Босу: купол — часть шара радиуса r с серединой на высоте y — на жёсткой платформе толщиной base и радиусом wide; at — место [x, z].
 * sink — на сколько купол продавлен посередине под спиной (форма вмятины — та же, что в scripts/moves/lib/abscable-bosu.mjs).
 */
export interface BosuBack { kind: 'bosuback'; at: [number, number]; r: number; y: number; sink: number; base: number; wide: number }

/**
 * Тренажёр для поворотов корпуса: сиденье, упор таза и подушка между коленями стоят, а над головой — ось, на которой висит рама с подушкой за спиной, валиками перед плечами и рукоятями.
 * axis — z вертикальной оси, seat — верх сиденья, hips — [высота, z поверхности] упора таза, knees — [ширина, высота, z] подушки между коленями, back — [высота, z поверхности] подушки спины,
 * chest — [x, высота, z поверхности] валиков, hand — [x, высота, z] рукоятей радиуса r. Поворот рамы — lever, радианы (плюс — влево).
 */
export interface Rotary { kind: 'rotary'; axis: number; seat: number; hips: [number, number]; knees: [number, number, number]; back: [number, number]; chest: [number, number, number]; hand: [number, number, number]; r: number; picked: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, LINE = 0.062, WHEEL = 0.045; // те же размеры, что в cable.ts

/** Обычная стойка, повёрнутая вокруг передней трубы, без своей рукояти. Возвращает ролик в мире и pull(точка) — подвести туда трос. */
function turned(k: Kit, { at, turn, pulley, r, line: short, picked }: Omit<SideRope, 'kind'>) {
  const home = new THREE.Group(), lines: ReturnType<Kit['cable']>[] = [];
  home.position.set(at[0], 0, at[1]);
  home.rotation.y = turn * DEG;
  k.group.add(home);
  let pack!: ReturnType<Kit['stack']>;
  column({
    ...k, group: home, poses: [], reach: [],
    cable: (...a: Parameters<Kit['cable']>) => { const c = k.cable(...a); lines.push(c); return c; },
    stack: (to: THREE.Object3D, o: Parameters<Kit['stack']>[1]) => (pack = k.stack(to, { ...o, picked })),
  }, { kind: 'column', z: 0, pulley, face: 1, hold: 'bar', r, rope: short });
  const bar = home.children[home.children.length - 1];
  bar.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  bar.removeFromParent();
  home.updateMatrixWorld(true);
  const [drop, line] = lines, yw = 2.12 + 0.04 + WHEEL + 0.012, zs = -0.235; // ролик над грузом — как в column
  const wheel = V(0, pulley, LINE + WHEEL), end = V(0, 0, 0);
  return {
    wheel: wheel.clone().applyMatrix4(home.matrixWorld),
    pull(to: THREE.Vector3) {
      home.worldToLocal(end.copy(to));
      const out = leave(wheel, end, WHEEL, 1), h = 0.014 + Math.max(0, out.distanceTo(end) - short);
      line.set(out, end);
      pack.lift(h);
      drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs));
    },
  };
}

/** Гибкая прядь: труба через точки, которые меняются в каждом кадре; между ними — плавная кривая. */
function soft(k: Kit, m: THREE.Material, r: number, rings = 40, seg = 14) {
  const geo = new THREE.BufferGeometry(), idx: number[] = [], cap = (rings + 1) * (seg + 1), n = cap + 2; // последние две точки — середины закрытых концов
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = pos.clone().setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  for (let j = 0, z = rings * (seg + 1); j < seg; j++) idx.push(cap, j + 1, j, cap + 1, z + j, z + j + 1);
  geo.setIndex(idx).setAttribute('position', pos).setAttribute('normal', nor);
  const mesh = k.add(k.group, geo, m), t = V(0, 0, 0), was = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), e = V(0, 0, 0), q = new THREE.Quaternion();
  mesh.userData.live = true;
  mesh.frustumCulled = false;
  return (list: THREE.Vector3[]) => {
    const curve = new THREE.CatmullRomCurve3(list, false, 'centripetal'), p = curve.getSpacedPoints(rings);
    for (let i = 0; i <= rings; i++) {
      t.copy(p[Math.min(rings, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
      if (i) u.applyQuaternion(q.setFromUnitVectors(was, t)); else if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); else u.set(0, 1, 0);
      u.addScaledVector(t, -u.dot(t)).normalize();
      w.crossVectors(t, u);
      was.copy(t);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, o = i * (seg + 1) + j;
        e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        pos.setXYZ(o, p[i].x + e.x * r, p[i].y + e.y * r, p[i].z + e.z * r);
        nor.setXYZ(o, e.x, e.y, e.z);
      }
      if (i === 0 || i === rings) { const c = i ? cap + 1 : cap, s = i ? 1 : -1; pos.setXYZ(c, p[i].x, p[i].y, p[i].z); nor.setXYZ(c, t.x * s, t.y * s, t.z * s); }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

/** Канат, который лежит на плече: концы в кулаках — как у rope в cable.ts, а пряди идут по своим точкам. */
function bentrope(k: Kit, r: number, wheel: THREE.Vector3, pull: (to: THREE.Vector3) => void) {
  const C = k.mat('cord'), R = k.mat('rubber'), S = k.mat('steel');
  const ends = ['strandR', 'strandL'].map((name) => {
    const h = new THREE.Group();
    h.userData.moving = true;
    k.group.add(h);
    k.bar(h, C, [-0.05, 0, 0], [0.056, 0, 0], r, 20);
    k.add(h, new THREE.SphereGeometry(r * 1.02, 18, 12), C, -0.05, 0, 0);
    k.bar(h, R, [0.052, 0, 0], [0.088, 0, 0], r * 1.75, 28, r * 1.95);
    k.bar(h, R, [0.05, 0, 0], [0.054, 0, 0], r * 1.5, 28);
    return { h, name, set: soft(k, C, r) };
  });
  const knot = new THREE.Group(), up = V(0, 1, 0), ax = V(1, 0, 0), d = V(0, 0, 0);
  knot.userData.moving = true;
  k.group.add(knot);
  k.bar(knot, S, [0, -0.012, 0], [0, 0.03, 0], r * 1.5, 24);
  k.add(knot, new THREE.SphereGeometry(r * 1.5, 20, 14), S, 0, -0.012, 0);
  clip(k, knot, 0.026);
  k.poses.push((s) => {
    hands(s).forEach(({ p, d: a }, i) => { ends[i].h.position.copy(p); ends[i].h.quaternion.setFromUnitVectors(ax, a); });
    for (const e of ends) {
      const list: THREE.Vector3[] = [];
      for (let i = 0; s.at[e.name + i]; i++) { const v = s.at[e.name + i]; list.push(V(v[0], v[1], v[2]), V(v[3], v[4], v[5])); }
      e.set(list);
      knot.position.copy(list[list.length - 1]);
    }
    d.copy(wheel).sub(knot.position).normalize();
    knot.quaternion.setFromUnitVectors(up, d);
    pull(knot.position.clone().addScaledVector(d, 0.09));
  });
  k.reach.push((s) => hands(s).flatMap(({ p, d: a }) => [p.clone().addScaledVector(a, 0.1), p.clone().addScaledVector(a, -0.1)]));
}

export function siderope(k: Kit, g: SideRope) {
  const { wheel, pull } = turned(k, g);
  if (g.bent) bentrope(k, g.r, wheel, pull); else rope(k, g.r, () => wheel, pull);
}

export function anklepair(k: Kit, g: AnklePair) {
  const { wheel, pull } = turned(k, g), S = k.mat('steel'), join = V(0, 0, 0), mid = V(0, 0, 0), d = V(0, 0, 0), x = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  const ends = [V(0, 0, 0), V(0, 0, 0)], straps = [k.cable(k.group), k.cable(k.group)], ring = new THREE.Group();
  ring.userData.moving = true;
  k.group.add(ring);
  k.add(ring, new THREE.TorusGeometry(0.015, 0.003, 12, 32), S);
  // каждая манжета собирается как обычная, только её карабин смотрит не на ролик, а на общее кольцо
  const parts = g.cuffs.map((c, i) => { const own: Kit['poses'] = []; cuff({ ...k, poses: own, reach: [] }, c, g.wire, join, (to) => { ends[i].copy(to); }); return own; });
  k.poses.push((s) => {
    const at = [s.at.cuffR, s.at.cuffL];
    mid.set(0, 0, 0);
    for (const c of at) mid.add(V(c[0] / 2, c[1] / 2, c[2] / 2));
    d.copy(wheel).sub(mid).normalize();
    join.copy(mid).addScaledVector(d, g.lead);
    parts.forEach((own, i) => own.forEach((f) => f({ ...s, at: { ...s.at, cuff: at[i] } })));
    straps.forEach((c, i) => c.set(ends[i], join.clone().addScaledVector(V(0, 0, 0).subVectors(ends[i], join).normalize(), 0.015)));
    // кольцо лежит в плоскости строп
    x.subVectors(ends[1], ends[0]); x.addScaledVector(d, -x.dot(d)).normalize();
    ring.position.copy(join);
    ring.quaternion.setFromRotationMatrix(m.makeBasis(x, d, z.crossVectors(x, d)));
    pull(join.clone().addScaledVector(d, 0.015));
  });
  k.reach.push(({ at }) => [at.cuffR, at.cuffL].map((c) => V(c[0], c[1], c[2])));
}

/** Тот же фитбол, что ball в absgear.ts, только его рёбра идут вокруг оси z: по ним видно, как он катится вбок. */
export function rollball(k: Kit, g: RollBall) {
  const o = new THREE.Group(), turn = new THREE.Group(), low = -(g.r - g.flat), skin = new THREE.SphereGeometry(g.r, 96, 64), p = skin.attributes.position;
  o.userData.moving = turn.userData.moving = true;
  k.group.add(o);
  o.add(turn);
  for (let i = 0; i < p.count; i++) if (p.getY(i) < low) p.setY(i, low);
  k.add(o, skin, k.mat('frame'));
  for (const s of [-1, 1]) {
    for (const a of [10, 17, 24, 50, 57, 64]) { const t = a * DEG; k.add(turn, new THREE.TorusGeometry(g.r * Math.cos(t), 0.0024, 8, 96), k.mat('frame'), 0, 0, s * g.r * Math.sin(t)); }
    k.add(turn, new THREE.TorusGeometry(g.r * Math.cos(0.64), 0.0026, 8, 96), k.mat('rubber'), 0, 0, s * g.r * Math.sin(0.64));
  }
  // меридианы: без них поворот вокруг этой оси не был бы виден
  for (const a of [0, 60, 120]) { const m = k.add(turn, new THREE.TorusGeometry(g.r * 1.0004, 0.0022, 8, 96), k.mat('rubber')); m.rotation.set(0, Math.PI / 2, 0); m.rotateOnWorldAxis(V(0, 0, 1), a * DEG); }
  k.poses.push(({ at }) => { const [x, y, z, a] = at.ball; o.position.set(x, y, z); turn.rotation.z = a; });
  k.reach.push(({ at }) => { const [x, y, z] = at.ball; return [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].filter((c) => a || b || c).map((c) => { const n = g.r / Math.hypot(a, b, c); return V(x + a * n, y + Math.max(low, b * n), z + c * n); }))); });
}

export function bosuback(k: Kit, g: BosuBack) {
  const o = new THREE.Group(), R = k.mat('rubber'), F = k.mat('frame'), end = Math.acos((g.base - g.y) / g.r);
  o.position.set(g.at[0], 0, g.at[1]);
  k.group.add(o);
  const far = (a: number) => { const t = Math.min(1, Math.max(0, (a - 0.4) / 0.75)); return g.r - g.sink * (1 - t * t * (3 - 2 * t)); }, spot = (a: number) => new THREE.Vector2(far(a) * Math.sin(a), g.y + far(a) * Math.cos(a));
  k.add(o, new THREE.LatheGeometry(Array.from({ length: 49 }, (_, i) => spot(end * (1 - i / 48))), 96), F);
  // кольца против скольжения, шов у платформы, сама платформа и ручки по бокам
  for (const a of [0.2, 0.34, 0.48, 0.62, 0.76]) { const p = spot(a), ring = k.add(o, new THREE.TorusGeometry(p.x, 0.0026, 8, 96), F, 0, p.y, 0); ring.rotation.x = Math.PI / 2; }
  const seam = k.add(o, new THREE.TorusGeometry(spot(end).x + 0.002, 0.009, 12, 96), R, 0, g.base + 0.004, 0);
  seam.rotation.x = Math.PI / 2;
  const w = g.wide;
  k.add(o, new THREE.LatheGeometry([[0.001, 0.004], [w - 0.03, 0.004], [w - 0.03, 0], [w - 0.012, 0], [w - 0.003, 0.008], [w, 0.02], [w, g.base - 0.01], [w - 0.008, g.base], [0.2, g.base]].map(([x, y]) => new THREE.Vector2(x, y)), 96), R);
  for (const s of [-1, 1]) k.box(o, k.mat('plate'), 0.03, 0.02, 0.12, s * (w + 0.003), g.base / 2, 0, 0.006);
}

export function rotary(k: Kit, g: Rotary) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('pad');
  const POST = 0.07, yb = 1.7, wide = 0.3, deep = 0.12, z1 = g.back[1] - 0.29, zs = z1 - POST / 2 - 0.022 - wide / 2, z2 = zs - wide / 2 - 0.022 - POST / 2, zf = g.knees[2] + 0.045, zc = 0.17, end = g.axis + 0.075;
  // башня: две стойки, между ними плитки; наверху пара балок до самой оси, между балками проходит трос
  for (const z of [z1, z2]) box(group, F, POST, yb, POST, 0, yb / 2, z);
  for (const e of SIDES) box(group, F, 0.03, 0.08, end - z2 + POST / 2, e * 0.041, yb, (end + z2 - POST / 2) / 2);
  box(group, F, 0.112, 0.08, 0.02, 0, yb, z2 - POST / 2);
  box(group, F, 0.112, 0.08, 0.02, 0, yb, end);
  box(group, F, POST, 0.05, zf - z2, 0, 0.034, (zf + z2) / 2);
  for (const [z, w] of [[zc, 0.56], [z2, 0.68]] as const) { box(group, F, w, 0.055, POST, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: wide, depth: deep, count: 16, picked: g.picked, height: yb - 0.04, turn: true });
  // сиденье: труба в трубе, высоту держит фиксатор
  box(group, R, POST + 0.006, 0.056, 0.02, 0, 0.034, zf + 0.004, 0.006);
  box(group, P, 0.38, 0.07, 0.34, 0, g.seat - 0.035, 0.01, 0.026);
  box(group, F, 0.27, 0.012, 0.25, 0, g.seat - 0.076, 0.01, 0.004);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, 0.01);
  box(group, S, 0.055, g.seat - 0.26, 0.055, 0, (g.seat - 0.08 + 0.18) / 2, 0.01, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.246, 0.01, 0.006);
  knob(group, [-0.036, 0.205, 0.01], [-0.075, 0.205, 0.01], 0.024);
  // таз держат упор сзади и подушка между коленями
  const [yh, zh] = g.hips, [wk, yk, zk] = g.knees;
  box(group, P, 0.32, 0.15, 0.055, 0, yh, zh - 0.0275, 0.025);
  box(group, F, 0.24, 0.1, 0.012, 0, yh, zh - 0.06, 0.004);
  beam(group, F, [0, yh, zh - 0.06], [0, yh, z1 + 0.02], 0.05, 0.05);
  box(group, P, wk, 0.16, 0.2, 0, yk, zk, Math.min(0.03, wk * 0.45));
  box(group, F, 0.05, yk - 0.09, 0.05, 0, (yk - 0.03) / 2, zk);
  // подшипник оси и всё, что на ней поворачивается
  bar(group, F, [0, yb - 0.075, g.axis], [0, yb + 0.06, g.axis], 0.052, 40);
  for (const y of [yb - 0.079, yb + 0.062]) bar(group, R, [0, y - 0.005, g.axis], [0, y + 0.005, g.axis], 0.045, 40);
  const o = new THREE.Group(), ya = yb - 0.125, pin = 0.2, yr = yb + 0.108, [hx, hy, hz] = [g.hand[0], g.hand[1], g.hand[2] - g.axis], [cx, cy] = g.chest, cz = g.chest[2] - g.axis + 0.045, by = g.back[0], bz = g.back[1] - g.axis, zb = bz - 0.055 - 0.034;
  o.position.set(0, 0, g.axis);
  o.userData.moving = true;
  group.add(o);
  bar(o, S, [0, ya - 0.035, 0], [0, yb + 0.105, 0], 0.021, 32);
  // кривошип: палец отходит от ролика при повороте в любую сторону, поэтому груз поднимается и вправо, и влево
  beam(o, F, [0, yb + 0.084, 0.034], [0, yb + 0.084, -pin - 0.022], 0.05, 0.016);
  bar(o, S, [0, yb + 0.07, -pin], [0, yr + 0.018, -pin], 0.009, 20);
  bar(o, R, [0, yr - 0.007, -pin], [0, yr + 0.007, -pin], 0.015, 24);
  // подушка за спиной
  tube(o, F, [[0, ya, 0.03], [0, ya, zb], [0, by - 0.07, zb]], 0.021, 0.07, 22);
  box(o, P, 0.3, 0.24, 0.055, 0, by, bz - 0.0275, 0.025);
  box(o, F, 0.2, 0.17, 0.012, 0, by, bz - 0.06, 0.004);
  // две трубы от оси вперёд и вниз: на них рукояти и валики перед плечами
  for (const s of SIDES) {
    const M = mat('frame', s), T = mat('steel', s), C = mat('pad', s);
    tube(o, M, [[0, ya, 0], [s * hx, ya, 0], [s * hx, ya, hz], [s * hx, hy + 0.085, hz]], 0.019, 0.08, 22);
    bar(o, T, [s * hx, hy + 0.1, hz], [s * hx, hy - 0.08, hz], g.r * 0.85, 24);
    handle(o, [s * hx, hy - 0.066, hz], [s * hx, hy + 0.066, hz], g.r, s);
    for (const e of [0.105, -0.105]) if (e > 0) tube(o, T, [[s * hx, cy + e + 0.012, hz], [s * cx, cy + e + 0.012, hz - 0.03], [s * cx, cy + e + 0.012, cz]], 0.0105, 0.03, 16);
    bar(o, T, [s * cx, cy + 0.13, cz], [s * cx, cy - 0.1, cz], 0.0105, 20);
    bar(o, C, [s * cx, cy - 0.085, cz], [s * cx, cy + 0.085, cz], 0.045, 44);
    for (const e of [-1, 1]) bar(o, mat('rubber', s), [s * cx, cy + e * 0.085, cz], [s * cx, cy + e * 0.094, cz], 0.047, 44, 0.04);
  }
  // трос: от пальца назад к поворотному ролику над плитками и вниз к грузу
  const rw = 0.045, turn = new THREE.Group();
  turn.position.set(0, yr - rw, zs);
  turn.userData.moving = true;
  group.add(turn);
  k.pulley(turn, [0, 0, rw], 'x', rw, undefined, false);
  bar(turn, S, [-0.024, 0, rw], [0.024, 0, rw], 0.007, 16);
  for (const e of SIDES) box(turn, F, 0.006, 0.062, 0.036, e * 0.0185, -0.024, rw, 0.002);
  for (const e of SIDES) box(turn, F, 0.03, 0.012, 0.05, e * 0.0335, yb + 0.046 - (yr - rw), rw, 0.003);
  const rope = k.cable(group), drop = k.cable(group), top = V(0, yr - rw, zs), a = V(0, 0, 0), c = V(0, 0, 0), short = g.axis - pin - zs - rw;
  k.poses.push(({ lever = 0 }) => {
    o.rotation.y = lever;
    a.set(-pin * Math.sin(lever), yr, g.axis - pin * Math.cos(lever));
    const yaw = Math.atan2(a.x, a.z - zs);
    turn.rotation.y = yaw;
    c.set(rw * Math.sin(yaw), yr, zs + rw * Math.cos(yaw));
    rope.set(c, a);
    const up = 0.012 + a.distanceTo(c) - short;
    pack.lift(up);
    drop.set(V(0, pack.top.y + up, zs), top);
  });
  k.reach.push(() => [V(-hx - 0.1, 0.9, g.hand[2]), V(hx + 0.1, 0.9, g.hand[2]), V(0, yr + 0.02, g.axis)]);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type AbscableGear = SideRope | AnklePair | RollBall | BosuBack | Rotary;
export const ABSCABLE = { siderope, anklepair, rollball, bosuback, rotary };
