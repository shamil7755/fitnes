import * as THREE from 'three';
import { fistgloves } from './boxing';
import type { Kit, Pose } from './kit';

// Партнёр целиком: гладкая серая фигура, которая двигается сама. Сетку и движение готовит scripts/moves/lib/boxshadow-rival.mjs.

/**
 * at — где он стоит: [x, z, поворот вокруг вертикали, °]; его собственные оси такие же, как у человека: лицом к +z.
 * mesh — точки в позе сборки (Int16, 0,1 мм), по три сустава на точку (Uint8), веса первых двух (Uint8) и треугольники (Uint16); всё — base64.
 * rig — суставы от корня: [родитель, сдвиг от него ×3, обратная поза сборки: поворот ×4 и сдвиг ×3, за каким суставом повторяет, какую долю].
 * still — суставы, которые не двигаются: [номер, поворот ×4]; moves — остальные, keys — их повороты по позам (Int16: x, y, z, а w ≥ 0), root — сдвиг тела (Int16, 0,1 мм).
 * count — сколько поз в круге; время показывает дорожка at[clock] — [cos, sin] угла полного круга.
 * gloves — боксёрские перчатки: для правой и левой руки сустав кисти и рукоять в его осях; guard — шлем.
 */
export interface Rival {
  kind: 'rival'; at: [number, number, number]; clock: string; count: number; mesh: [string, string, string, string]; rig: number[][];
  still: number[][]; moves: number[]; keys: string; root: string; gloves?: number[]; guard?: HeadShape & { head: number };
}
/** Форма головы для шлема: центр [y, z] от сустава головы и радиусы, мм: строки — через 10° от −60° до 90° вверх, столбцы — через 15° от лица к затылку. Считает headShape. */
export interface HeadShape { c: [number, number]; r: number[][] }

/** Боксёрский шлем на голове человека: где голова — дорожка at[track]: точка сустава и поворот. */
export interface HeadGuard extends HeadShape { kind: 'headguard'; track: string }

const bump = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); }, bell = (x: number) => Math.exp(-x * x);
/** Мягкий шлем: слой по форме головы, открыто лицо; у краёв слой уходит под кожу, поэтому край ровный. Снизу — ремешок под подбородком. */
function guard(k: Kit, to: THREE.Object3D, g: HeadShape) {
  const row = (a: number[], x: number) => { const i = Math.min(a.length - 1, Math.max(0, Math.floor(x))), at = (n: number) => a[Math.min(a.length - 1, Math.max(0, n < 0 ? -n : n))], t = x - i, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); };
  /** От центра головы до кожи, м: up и side — в градусах. */
  const skin = (up: number, side: number) => row(g.r.map((l) => row(l, Math.abs(side) / 15)), (up + 60) / 10) / 1000;
  const thick = (up: number, side: number) => {
    const f = Math.abs(side), v = up < -22 ? 0 : (up + 22) / 32, open = (((f / 47) ** 3 + v ** 3) ** (1 / 3) - 1) * 40, low = up - (-45 + 12 * bump((f - 95) / 55));
    const t = 17 * bump(Math.min(open, low) / 11) - 3.5;
    // ушное отверстие и швы: по кругу надо лбом и от лба к затылку
    return (t - 10 * bell((f - 93) / 9) * bell((up + 8) / 10) - 1.8 * bell((up - 46) / 2.6) - 1.8 * bell((f - 34) / 2.4) * bump((up - 46) / 8) - 1.8 * bell((f - 125) / 3) * bump((up + 30) / 20) * bump((46 - up) / 8)) / 1000;
  };
  const point = (up: number, side: number, r: number) => { const a = up * Math.PI / 180, f = side * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(f) * r, g.c[0] + Math.sin(a) * r, g.c[1] + Math.cos(a) * Math.cos(f) * r); };
  const U = 74, S = 132, pos = new Float32Array((U + 1) * S * 3), deep: number[] = [], idx: number[] = [];
  for (let i = 0; i <= U; i++) for (let j = 0; j < S; j++) { const up = -48 + (138 * i) / U, side = -180 + (360 * j) / S, t = thick(up, side); deep.push(t); point(up, side, skin(up, side) + t).toArray(pos, (i * S + j) * 3); }
  for (let i = 0; i < U; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + ((j + 1) % S), c = a + S, d = b + S; if (Math.max(deep[a], deep[b], deep[c], deep[d]) > -0.0033) idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  k.add(to, geo, k.mat('frame'));
  const strap = Array.from({ length: 15 }, (_, i) => { const x = i / 7 - 1, side = 56 * x, up = -34 - 24 * Math.cos((x * Math.PI) / 2) ** 0.8; return point(up, side, skin(up, side) + 0.004); });
  k.add(to, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strap), 40, 0.0065, 10), k.mat('rubber'));
}
export function headguard(k: Kit, g: HeadGuard) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  guard(k, o, g);
  k.poses.push(({ at }) => { const v = at[g.track]; if (!v) return; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); });
  k.reach.push(({ at }) => { const v = at[g.track]; return v ? [new THREE.Vector3(v[0], v[1] + 0.23, v[2])] : []; });
}

const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

/**
 * Один шаг сглаживания Лупа: каждый треугольник делится на четыре, поверхность становится гладкой. В записи движения лежит только редкая сетка,
 * её точки заранее раздвинуты так, чтобы после этого шага пройти точно по телу.
 */
function refine(pts: Int16Array, bone: Uint8Array, share: Uint8Array, faces: Uint16Array) {
  const n = pts.length / 3, edges = new Map<number, { a: number; b: number; c: number[] }>(), name = (a: number, b: number) => (a < b ? a * 65536 + b : b * 65536 + a);
  for (let i = 0; i < faces.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = faces[i + e], b = faces[i + ((e + 1) % 3)], c = faces[i + ((e + 2) % 3)], had = edges.get(name(a, b));
    if (had) had.c.push(c); else edges.set(name(a, b), { a, b, c: [c] });
  }
  const total = n + edges.size, P = new Float32Array(total * 3), J = new Uint8Array(total * 4), W = new Float32Array(total * 4), near: number[][] = Array.from({ length: n }, () => []), index = new Uint16Array(faces.length * 4), at = new Map<number, number>();
  for (const { a, b } of edges.values()) { near[a].push(b); near[b].push(a); }
  const weigh = (to: number, from: [number, number][]) => { // четыре самых сильных сустава из всех, от кого берётся точка
    const sum = new Map<number, number>();
    for (const [v, k] of from) for (let e = 0; e < 3; e++) { const w = (e === 0 ? share[v * 2] : e === 1 ? share[v * 2 + 1] : 255 - share[v * 2] - share[v * 2 + 1]) * k; if (w > 0) sum.set(bone[v * 3 + e], (sum.get(bone[v * 3 + e]) ?? 0) + w); }
    const best = [...sum].sort((p, q) => q[1] - p[1]).slice(0, 4), all = best.reduce((s, [, w]) => s + w, 0);
    best.forEach(([j, w], e) => { J[to * 4 + e] = j; W[to * 4 + e] = w / all; });
  };
  for (let v = 0; v < n; v++) {
    const l = near[v], m = l.length, k = (0.625 - (0.375 + 0.25 * Math.cos((2 * Math.PI) / m)) ** 2) / m;
    for (let e = 0; e < 3; e++) { let s = 0; for (const j of l) s += pts[j * 3 + e]; P[v * 3 + e] = ((1 - m * k) * pts[v * 3 + e] + k * s) / 1e4; }
    weigh(v, [[v, 1]]);
  }
  let to = n;
  for (const [key, { a, b, c }] of edges) {
    for (let e = 0; e < 3; e++) P[to * 3 + e] = (c.length === 2 ? 0.375 * (pts[a * 3 + e] + pts[b * 3 + e]) + 0.125 * (pts[c[0] * 3 + e] + pts[c[1] * 3 + e]) : 0.5 * (pts[a * 3 + e] + pts[b * 3 + e])) / 1e4;
    weigh(to, [[a, 1], [b, 1]]);
    at.set(key, to++);
  }
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [faces[i], faces[i + 1], faces[i + 2]], ab = at.get(name(a, b))!, bc = at.get(name(b, c))!, ca = at.get(name(c, a))!;
    index.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], i * 4);
  }
  return { P, J, W, index };
}

export function rival(k: Kit, g: Rival) {
  const { P: rest, J: bone, W: share, index: faces } = refine(new Int16Array(raw(g.mesh[0])), new Uint8Array(raw(g.mesh[1])), new Uint8Array(raw(g.mesh[2])), new Uint16Array(raw(g.mesh[3]))), keys = new Int16Array(raw(g.keys)), root = new Int16Array(raw(g.root));
  const n = rest.length / 3, m = g.rig.length, moving = g.moves.length, own = Array.from({ length: m }, () => new THREE.Quaternion());
  for (const [i, x, y, z, w] of g.still) own[i].set(x, y, z, w).normalize();
  const man = new THREE.Group(), geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), N = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setIndex(new THREE.BufferAttribute(faces, 1));
  man.position.set(g.at[0], 0, g.at[1]); man.rotation.y = THREE.MathUtils.degToRad(g.at[2]);
  man.userData.moving = true;
  k.group.add(man);
  const skin = k.add(man, geo, k.mat('plate'));
  skin.userData.live = true;
  skin.frustumCulled = false; // точки меняются каждый кадр, а границы сетки — нет

  const one = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3(), scale = new THREE.Vector3(1, 1, 1);
  const at = Array.from({ length: m }, () => new THREE.Vector3()), turn = Array.from({ length: m }, () => new THREE.Quaternion()), mats = Array.from({ length: m }, () => new THREE.Matrix4());
  const inverse = g.rig.map((r) => new THREE.Matrix4().compose(new THREE.Vector3(r[8], r[9], r[10]), new THREE.Quaternion(r[4], r[5], r[6], r[7]).normalize(), scale));
  const read = (i: number, j: number, q: THREE.Quaternion) => { const o = (i * moving + j) * 3, x = keys[o] / 32767, y = keys[o + 1] / 32767, z = keys[o + 2] / 32767; return q.set(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))); };
  const helmet = new THREE.Group();
  helmet.userData.moving = true;
  if (g.guard) { man.add(helmet); guard(k, helmet, g.guard); }
  // перчатки собирает общий снаряд, а место им даёт кисть партнёра
  const before = k.poses.length, far = k.reach.length;
  if (g.gloves) fistgloves(k, { kind: 'fistgloves' });
  const gloves = k.poses.splice(before);
  k.reach.length = far;
  const grip = (hand: number, o: number): Pose => {
    const h = g.gloves!, q = turn[hand].clone().multiply(qa.set(h[o + 3], h[o + 4], h[o + 5], h[o + 6]));
    return { p: new THREE.Vector3(h[o], h[o + 1], h[o + 2]).applyQuaternion(turn[hand]).add(at[hand]).applyQuaternion(man.quaternion).add(man.position), q: q.premultiply(man.quaternion).normalize() };
  };

  const pose = (x: number) => {
    const i = Math.floor(x) % g.count, j = (i + 1) % g.count, f = x - Math.floor(x);
    for (let e = 0; e < moving; e++) own[g.moves[e]].copy(read(i, e, qa)).slerp(read(j, e, qb), f);
    for (let b = 0; b < m; b++) {
      const r = g.rig[b], up = r[0];
      if (r[11] >= 0) own[b].slerpQuaternions(one, own[r[11]], r[12]);
      v.set(r[1], r[2], r[3]);
      if (up < 0) { at[b].copy(v); for (let e = 0; e < 3; e++) at[b].setComponent(e, at[b].getComponent(e) + (root[i * 3 + e] * (1 - f) + root[j * 3 + e] * f) / 1e4); turn[b].copy(own[b]); }
      else { at[b].copy(v.applyQuaternion(turn[up])).add(at[up]); turn[b].copy(turn[up]).multiply(own[b]); }
      mats[b].compose(at[b], turn[b], scale).multiply(inverse[b]);
    }
    const p = P.array, q = N.array;
    q.fill(0);
    for (let a = 0; a < n; a++) {
      const X = rest[a * 3], Y = rest[a * 3 + 1], Z = rest[a * 3 + 2];
      let sx = 0, sy = 0, sz = 0;
      for (let c = 0; c < 4; c++) {
        const w = share[a * 4 + c];
        if (w < 0.002) continue;
        const t = mats[bone[a * 4 + c]].elements;
        sx += w * (t[0] * X + t[4] * Y + t[8] * Z + t[12]); sy += w * (t[1] * X + t[5] * Y + t[9] * Z + t[13]); sz += w * (t[2] * X + t[6] * Y + t[10] * Z + t[14]);
      }
      p[a * 3] = sx; p[a * 3 + 1] = sy; p[a * 3 + 2] = sz;
    }
    for (let a = 0; a < faces.length; a += 3) {
      const A = faces[a] * 3, B = faces[a + 1] * 3, C = faces[a + 2] * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], wx = p[C] - p[A], wy = p[C + 1] - p[A + 1], wz = p[C + 2] - p[A + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const o of [A, B, C]) { q[o] += nx; q[o + 1] += ny; q[o + 2] += nz; }
    }
    for (let a = 0; a < n; a++) { const l = Math.hypot(q[a * 3], q[a * 3 + 1], q[a * 3 + 2]) || 1; q[a * 3] /= l; q[a * 3 + 1] /= l; q[a * 3 + 2] /= l; }
    if (g.guard) { helmet.position.copy(at[g.guard.head]); helmet.quaternion.copy(turn[g.guard.head]); }
    P.needsUpdate = N.needsUpdate = true;
    geo.boundingBox = geo.boundingSphere = null;
    if (g.gloves) {
      const r = grip(g.gloves[0], 1), l = grip(g.gloves[8], 9);
      l.p.x = -l.p.x; l.q.set(l.q.x, -l.q.y, -l.q.z, l.q.w); // левая записывается как отражённая
      gloves.forEach((put) => put({ at: {}, grip: r, gripL: l }));
    }
  };
  const when = (c?: number[]) => { if (!c) return; const a = Math.atan2(c[1], c[0]) / (2 * Math.PI); pose((((a % 1) + 1) % 1) * g.count); };
  k.poses.push((s) => when(s.at[g.clock]));
  k.reach.push((s) => {
    when(s.at[g.clock]);
    man.updateMatrixWorld(true);
    return Array.from({ length: Math.ceil(n / 17) }, (_, i) => new THREE.Vector3().fromBufferAttribute(P, i * 17).applyMatrix4(man.matrixWorld));
  });
}
