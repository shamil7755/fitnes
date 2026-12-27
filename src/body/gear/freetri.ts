import * as THREE from 'three';
import { cssColor, lum } from '../sculpt';
import { hands } from './cable';
import { PLATES } from './free';
import { SIDES, creased, type Kit, type Sample } from './kit';

// Снаряды: трицепс со свободным весом — сани на канатах за спиной и полотенце, другой конец которого держит партнёр.

/**
 * Сани с блинами, от кольца спереди к рукам идут два каната с рукоятями; канат выходит из кулака со стороны большого пальца.
 * top — верх дорожки, eye — высота кольца над ней, r — радиус рукояти, long — длина каната от места, где он сворачивает у кулака, до кольца: ближе — он провисает. plates — блины на стойке.
 * Где сани — tracks.sled: [z кольца], сами они стоят позади него.
 */
export interface DragSled { kind: 'dragsled'; top: number; eye: number; r: number; long: number; plates: number[] }
/**
 * Полотенце между двумя парами кулаков: в каждой они рядом, ладонями друг к другу, полотенце выходит со стороны больших пальцев. r — радиус собранного в кулаке, half — [у человека, у партнёра] от середины до ладони,
 * turn — на каком расстоянии от ладони человека оно сворачивает, width — ширина посередине, tail — [у человека, у партнёра] сколько торчит из кулаков.
 * Кулаки партнёра — tracks.mate: точка между ними и поворот, ось z — к человеку.
 */
export interface PullTowel { kind: 'pulltowel'; r: number; half: [number, number]; turn: number; width: number; tail: [number, number] }
/** Два кулака партнёра рядом: сетка правой руки (как у helperhand в legmach.ts), левая — её отражение. Где они — tracks[track], ось x — от правого к левому. */
export interface TwoFists { kind: 'twofists'; track: string; mesh: [string, string, string] }

type Vec = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), DOWN = V(0, -1, 0);

/** Сетка из n поперечных сечений по m точек (сначала одна сторона, потом обратно другая), которая меняется каждый кадр: put(сечение, точка, место), done() — пересчитать свет. */
function loft(mesh: THREE.Mesh, n: number, m: number) {
  const geo = mesh.geometry, pos = new THREE.BufferAttribute(new Float32Array((n + 2) * m * 3), 3).setUsage(THREE.DynamicDrawUsage), idx: number[] = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, b, a + m, b, b + m, a + m); }
  // торцы — на своих точках, чтобы край был резким
  for (let j = 0; j < m / 2 - 1; j++) for (const [e, turn] of [[n * m, true], [(n + 1) * m, false]] as const) { const [a, b, c, d] = [e + j, e + j + 1, e + m - 1 - j, e + m - 2 - j]; idx.push(...(turn ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  geo.setAttribute('position', pos);
  geo.setIndex(idx);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  return {
    put: (i: number, j: number, p: Vec) => { pos.setXYZ(i * m + j, p.x, p.y, p.z); if (!i) pos.setXYZ(n * m + j, p.x, p.y, p.z); if (i === n - 1) pos.setXYZ((n + 1) * m + j, p.x, p.y, p.z); },
    done: () => { pos.needsUpdate = true; geo.computeVertexNormals(); },
  };
}

// ---------- сани ----------
const TURN = 0.09; // где канат сворачивает: как в scripts/moves/lib/freetri-pull.mjs
const RINGS = 40, SEG = 10, LINE = 0.0075;

/** Канат от рукояти: точки от a (выход из рукояти) через угол c к кольцу e; long — его длина от c, лишнее провисает. */
function way(a: Vec, c: Vec, e: Vec, long: number) {
  const chord = c.distanceTo(e), sag = Math.sqrt(Math.max(0, 0.375 * chord * (long - chord))), out: Vec[] = [], on = (t: number) => c.clone().lerp(e, t).addScaledVector(DOWN, 4 * sag * t * (1 - t)), near = 0.06 / chord, q = on(near);
  for (let i = 0; i < 12; i++) { const t = i / 12, m = 1 - t; out.push(a.clone().multiplyScalar(m * m).addScaledVector(c, 2 * m * t).addScaledVector(q, t * t)); }
  for (let i = 0; i < RINGS - 12; i++) out.push(on(near + (1 - near) * i / (RINGS - 13)));
  return out;
}

export function dragsled(k: Kit, g: DragSled) {
  const { box, beam, bar, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), o = new THREE.Group(), W = 0.22, L = 0.62, nose = -0.13, tail = nose - L, post = nose - 0.32;
  o.userData.moving = true;
  o.position.y = g.top;
  k.group.add(o);
  for (const s of SIDES) {
    // полоз: труба на стальной полосе, концы полосы загнуты вверх
    box(o, F, 0.06, 0.042, L, s * W, 0.029, nose - L / 2, 0.008);
    box(o, S, 0.066, 0.008, L, s * W, 0.0045, nose - L / 2, 0.003);
    beam(o, S, [s * W, 0.0045, nose - 0.004], [s * W, 0.072, nose + 0.066], 0.066, 0.008, 0.003);
    beam(o, S, [s * W, 0.0045, tail + 0.004], [s * W, 0.05, tail - 0.045], 0.066, 0.008, 0.003);
    bar(o, S, [s * (W - 0.02), 0.05, nose - 0.05], [s * 0.012, g.eye, -0.018], 0.0085, 16); // тяги к кольцу
  }
  for (const z of [nose - 0.05, tail + 0.06]) box(o, F, W * 2 - 0.05, 0.036, 0.06, 0, 0.036, z, 0.008);
  box(o, F, W * 2 - 0.05, 0.01, L - 0.16, 0, 0.056, nose - L / 2, 0.004);
  add(o, new THREE.TorusGeometry(0.026, 0.005, 12, 32), S, 0, g.eye, 0);
  // блины лежат на стойке
  let y = 0.061;
  for (const kg of g.plates) {
    const [r, w] = PLATES[kg], h = w / 2, half: [number, number][] = [[0.026, h * 0.8], [0.06, h], [0.075, h * 0.55], [r * 0.78, h * 0.55], [r * 0.84, h], [r - 0.006, h], [r, h - 0.006]];
    add(o, creased(new THREE.LatheGeometry([...half.map(([a, b]) => new THREE.Vector2(a, -b)), ...[...half].reverse().map(([a, b]) => new THREE.Vector2(a, b))], 64)), mat('plate'), 0, y + h, post);
    y += w + 0.001;
  }
  bar(o, S, [0, 0.055, post], [0, y + 0.16, post], 0.0245, 32);
  bar(o, R, [0, y + 0.158, post], [0, y + 0.166, post], 0.0265, 32);

  const ends = SIDES.map((s) => {
    const h = new THREE.Group();
    h.userData.moving = true;
    k.group.add(h);
    k.handle(h, [-0.054, 0, 0], [0.06, 0, 0], g.r, s);
    bar(h, mat('steel', s), [-0.068, 0, 0], [-0.058, 0, 0], 0.0115, 20);
    return { h, s, line: loft(add(k.group, new THREE.BufferGeometry(), mat('cord')), RINGS, SEG) };
  });
  const t = V(), e1 = V(), e2 = V(), p = V();
  k.poses.push((sample) => {
    const z = sample.at.sled?.[0];
    if (z === undefined || !sample.grip) return;
    o.position.z = z;
    hands(sample).forEach(({ p: c, d }, i) => {
      const { h, s, line } = ends[i], at = (x: number) => c.clone().addScaledVector(d, -x), pts = way(at(0.066), at(TURN), V(s * 0.009, g.top + g.eye, z), g.long);
      h.position.copy(c);
      h.quaternion.setFromUnitVectors(X, d);
      pts.forEach((q, n) => {
        t.copy(pts[Math.min(RINGS - 1, n + 1)]).sub(pts[Math.max(0, n - 1)]).normalize();
        e1.copy(X).addScaledVector(t, -t.x).normalize();
        e2.crossVectors(t, e1);
        for (let j = 0; j < SEG; j++) { const a = (j / SEG) * Math.PI * 2; line.put(n, j, p.copy(q).addScaledVector(e1, LINE * Math.cos(a)).addScaledVector(e2, LINE * Math.sin(a))); }
      });
      line.done();
    });
  });
  k.reach.push(({ at }) => (at.sled ? SIDES.flatMap((s) => [V(s * (W + 0.03), 0, at.sled[0] + tail - 0.05), V(s * 0.2, g.top + y + 0.1, at.sled[0] + post)]) : []));
}

// ---------- полотенце ----------
const FIST = 0.05, SIDE = 13; // половина кулака; точек на половине каждой стороны сечения
/** Ткань между двумя кулаками: выходит из каждого между кончиками пальцев и основанием ладони и идёт к другому — [от середины, к пальцам] и куда смотрит её лицо. h — от середины до ладони. */
const web = (h: number): [number, number, number, number][] => [[0, -0.031, 0, 1], [(h - 0.014) / 2, -0.031, 0, 1], [h - 0.014, -0.03, -0.3, 0.95], [h - 0.004, -0.025, -0.8, 0.6], [h, -0.017, -1, 0.1]];
/** Сечение полотенца, [поперёк, из плоскости]: сначала одна сторона, потом другая. flat — складками; fists — в кулаках: у каждой ладони жгут радиуса r, между ними ткань; heel — с какой стороны основания ладоней. */
function outline(width: number, r: number, h: number, heel: 1 | -1) {
  const n = SIDE * 2, flat: [number, number][] = [], fists: [number, number][] = [], t = 0.0055, deep = 0.0095, W = web(h), DEG = Math.PI / 180;
  for (const e of [1, -1]) for (let j = 0; j < n; j++) {
    const i = e > 0 ? j : n - 1 - j, c = i / (n - 1) * 2 - 1, edge = Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(c) - 0.93) / 0.07) ** 2)), s = i < SIDE ? -1 : 1, q = i < SIDE ? SIDE - 1 - i : i - SIDE;
    flat.push([c * width / 2, deep * Math.cos(c * Math.PI * 3.5) * (0.6 + 0.4 * edge) + e * t * (0.25 + 0.75 * edge)]);
    // q — от середины к краю: ткань между кулаками, потом жгут; со стороны пальцев он обходится длинным путём
    const long = e !== heel, far = long ? 1 : -1;
    let x: number, y: number;
    if (q < W.length) { const [px, py, ax, ay] = W[q]; x = px + ax * 0.0022 * far; y = py + ay * 0.0022 * far; } else { const a = (long ? 245 : -65) * DEG * (1 - (q - W.length) / (SIDE - 1 - W.length)); x = h + r * Math.cos(a); y = r * Math.sin(a); }
    fists.push([s * x, -heel * y]);
  }
  return { flat, fists };
}
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Полотенце в этом кадре, от свободного конца у человека до конца у партнёра: [середина, насколько собрано (1 — жгутами), 0 — у человека … 1 — у партнёра]. */
function cloth(g: PullTowel, { grip, at }: Pick<Sample, 'grip' | 'at'>) {
  const list: [Vec, number, number][] = [], me = grip!, a = V(1, 0, 0).applyQuaternion(me.q).setX(0).normalize(), P = me.p.clone().setX(0);
  const m = at.mate, M = V(0, m[1], m[2]), z = V(0, 0, 1).applyQuaternion(new THREE.Quaternion(m[3], m[4], m[5], m[6])).setX(0).normalize();
  /** Свободный конец: короткий и плотный, сгибается к полу тем сильнее, чем дальше он от отвеса. */
  const free = (from: Vec, dir: Vec, long: number) => { const d = dir.clone(), p = from.clone(), step = long / 8; return Array.from({ length: 8 }, () => p.addScaledVector(d.addScaledVector(DOWN, 12 * step).normalize(), step).clone()); };
  const head = free(P.clone().addScaledVector(a, FIST), a, g.tail[0]);
  head.reverse().forEach((p, i) => list.push([p, 0.72 + 0.28 * ease(i / 7), 0]));
  for (let i = 0; i <= 4; i++) list.push([P.clone().addScaledVector(a, FIST * (1 - i / 2)), 1, 0]);
  const out = P.clone().addScaledVector(a, -FIST), c = P.clone().addScaledVector(a, -g.turn), end = M.clone().addScaledVector(z, FIST), long = c.distanceTo(end), q = c.clone().lerp(end, 0.05 / long);
  for (let i = 1; i <= 8; i++) { const t = i / 8, n = 1 - t; list.push([out.clone().multiplyScalar(n * n).addScaledVector(c, 2 * n * t).addScaledVector(q, t * t), 1 - 0.2 * ease(t), 0]); }
  const N = 24;
  for (let i = 1; i <= N; i++) { const t = i / N, x = long * t; list.push([q.clone().lerp(end, t), Math.max(0.8 * (1 - ease(x / 0.2)), 1 - ease((long - x) / 0.2)), ease(t)]); }
  for (let i = 1; i <= 4; i++) list.push([M.clone().addScaledVector(z, FIST * (1 - i / 2)), 1, 1]);
  free(M.clone().addScaledVector(z, -FIST), z.clone().negate(), g.tail[1]).forEach((p, i) => list.push([p, 1 - 0.28 * ease((i + 1) / 8), 1]));
  return list;
}

export function pulltowel(k: Kit, g: PullTowel) {
  const M = SIDE * 4, n = 8 + 5 + 8 + 24 + 4 + 8, o = k.badge(k.group, new THREE.BufferGeometry(), () => terry()), m = o.material as THREE.MeshStandardMaterial, shapes = g.half.map((h, i) => outline(g.width, g.r, h, i ? 1 : -1));
  Object.assign(m, { transparent: false, polygonOffset: false, roughness: 0.95 });
  const mesh = loft(o, n, M), t = V(), up = V(), p = V();
  let drawn = false;
  k.poses.push((s) => {
    if (!s.grip || !s.at.mate) return;
    const list = cloth(g, s);
    if (!drawn) {
      drawn = true;
      const uv: number[] = [];
      let way = 0;
      list.forEach(([c], i) => { if (i) way += c.distanceTo(list[i - 1][0]); for (let j = 0; j < M; j++) uv.push(way, (j < M / 2 ? j : M - 1 - j) / (M / 2 - 1)); });
      for (let i = 0; i < uv.length; i += 2) uv[i] /= way;
      uv.push(...uv.slice(0, M * 2), ...uv.slice(-M * 2));
      o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    }
    list.forEach(([c, bunch, far], i) => {
      t.copy(list[Math.min(n - 1, i + 1)][0]).sub(list[Math.max(0, i - 1)][0]).normalize();
      up.crossVectors(X, t);
      for (let j = 0; j < M; j++) {
        const [fx, fy] = shapes[0].flat[j], [ax, ay] = shapes[0].fists[j], [bx, by] = shapes[1].fists[j], x = fx + (ax + (bx - ax) * far - fx) * bunch, y = fy + (ay + (by - ay) * far - fy) * bunch;
        mesh.put(i, j, p.copy(c).addScaledVector(X, x).addScaledVector(up, y));
      }
    });
    mesh.done();
  });
  k.reach.push((s) => (s.grip && s.at.mate ? cloth(g, s).filter((_, i) => i % 6 === 0).map(([c]) => c) : []));
}

/** Махровое полотенце: мелкий ворс, у концов — по две тканые полосы. */
const terry = () => {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 128;
  const x = cv.getContext('2d')!;
  x.fillStyle = lum(cssColor('--bg')) > 0.5 ? 'rgb(228,231,236)' : 'rgb(184,190,199)';
  x.fillRect(0, 0, 1024, 128);
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) { const c = next() < 0.5 ? 0 : 255; x.fillStyle = `rgba(${c},${c},${c},${0.02 + next() * 0.045})`; x.fillRect(next() * 1024, next() * 128, 1.4, 1.4); }
  x.fillStyle = 'rgba(20,26,36,.24)';
  for (const u of [262, 284, 730, 752]) x.fillRect(u, 0, 10, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

export function twofists(k: Kit, g: TwoFists) {
  const [p, a, i] = g.mesh.map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))), geo = new THREE.BufferGeometry(), o = new THREE.Group();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(p.buffer), (v) => v / 1e4), 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(i.buffer), 1));
  geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: a.length * 4 }, (_, n) => (n % 4 === 3 ? a[n >> 2] / 255 : 1)), 4));
  // предплечья тают к локтям, поэтому прозрачность — по точкам; ближняя рука сбоку не исчезает
  Object.assign(k.veil, { min: 1 });
  o.userData.moving = true;
  k.group.add(o);
  for (const s of SIDES) { const m = k.mat('plate', s); Object.assign(m, { vertexColors: true, transparent: true }); k.add(o, geo, m).scale.x = -s; }
  const q = new THREE.Quaternion();
  k.poses.push(({ at }) => { const v = at[g.track]; if (v) { o.position.set(v[0], v[1], v[2]); o.quaternion.copy(q.set(v[3], v[4], v[5], v[6]).normalize()); } });
  k.reach.push(({ at }) => { const v = at[g.track]; return v ? [V(v[0], v[1] + 0.05, v[2]), V(v[0], v[1], v[2] - 0.2)] : []; });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type FreetriGear = DragSled | PullTowel | TwoFists;
export const FREETRI = { dragsled, pulltowel, twofists };
