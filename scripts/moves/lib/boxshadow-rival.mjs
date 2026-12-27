// Партнёр целиком: та же фигура, но гладкая и серая, со своим движением. Снаряд rival из src/body/gear/boxshadow.ts рисует её сам: сетка и повороты суставов лежат в записи движения.
// Как пользоваться: партнёр — ещё один Body, его движение считается как обычно, в своих осях (лицом к +z); rival(fig, b, res, { at }) делает из него снаряд,
// clock(t, T) — дорожка, по которой снаряд узнаёт время: tracks: { rival: clock(t, T) }. toWorld(at) — из осей партнёра в мир, чтобы сравнивать его с человеком.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { V, rad, round } from './kit.mjs';
import { glovePoint } from '../../../src/body/gear/boxing.ts';
import { gloveSkin } from './boxing.mjs';

await MeshoptSimplifier.ready;
const FINGER = /^(index|middle|ring|little|thumb)_/, text = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

/** Дорожка времени: угол полного круга за повтор. */
export const clock = (t, T) => { const a = (2 * Math.PI * t) / T; return [round(Math.cos(a)), round(Math.sin(a))]; };
/** Из осей партнёра в мир: at — [x, z, поворот °]. */
export const toWorld = ([x, z, yaw]) => new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rad(yaw)), V(1, 1, 1));

/** Сгладить сетку, не сжимая: шаг внутрь и чуть больший шаг наружу. */
function relax(P, idx, rounds) {
  const n = P.length / 3, near = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { near[idx[i + a]].add(idx[i + b]); near[idx[i + b]].add(idx[i + a]); }
  const list = near.map((s) => [...s]);
  for (let r = 0; r < rounds * 2; r++) {
    const k = r % 2 ? -0.52 : 0.5, Q = Float64Array.from(P);
    for (let v = 0; v < n; v++) { const l = list[v]; if (!l.length) continue; for (let e = 0; e < 3; e++) { let s = 0; for (const j of l) s += Q[j * 3 + e]; P[v * 3 + e] = Q[v * 3 + e] + k * (s / l.length - Q[v * 3 + e]); } }
  }
}

/** Снаряд один раз делит треугольники и сглаживает сетку (refine), от этого она худеет: точки заранее раздвигаются так, чтобы после сглаживания оказаться на теле. */
function swell(P, idx) {
  const n = P.length / 3, near = Array.from({ length: n }, () => new Set()), goal = Float64Array.from(P);
  for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { near[idx[i + a]].add(idx[i + b]); near[idx[i + b]].add(idx[i + a]); }
  const list = near.map((s) => [...s]);
  for (let r = 0; r < 12; r++) {
    const Q = Float64Array.from(P);
    for (let v = 0; v < n; v++) { const l = list[v], m = l.length; if (!m) continue; const k = (0.625 - (0.375 + 0.25 * Math.cos((2 * Math.PI) / m)) ** 2) / m; for (let e = 0; e < 3; e++) { let s = 0; for (const j of l) s += Q[j * 3 + e]; P[v * 3 + e] += goal[v * 3 + e] - ((1 - m * k) * Q[v * 3 + e] + k * s); } }
  }
}

/**
 * Гладкая сетка фигуры: hands: false — без кистей (они в перчатках), иначе пальцы сложены, как у b, и едут одним куском с кистью; faces — сколько треугольников, smooth — сколько раз разгладить, detail — во сколько раз подробнее кисти.
 * Возвращает { mesh, rig, names }: точки в позе сборки, три сустава на точку, их веса, треугольники.
 */
export function rivalMesh(fig, b, { hands = true, faces = hands ? 5600 : 4200, smooth = 14, detail = 2.6 } = {}, log) {
  const { rig } = fig, id = new Map(), of = new Int32Array(fig.count), P = [], J = [], W = [];
  const unit = V(1, 1, 1).setFromMatrixScale(fig.ibm[0]).x; // точки в файле фигуры сжаты, настоящий размер спрятан в обратных матрицах
  for (let v = 0; v < fig.count; v++) {
    const key = [0, 1, 2].map((k) => Math.round(fig.P[v * 3 + k] * 1e5)).join();
    if (!id.has(key)) { id.set(key, P.length / 3); P.push(fig.P[v * 3], fig.P[v * 3 + 1], fig.P[v * 3 + 2]); J.push([...fig.J.subarray(v * 4, v * 4 + 4)]); W.push([...fig.W.subarray(v * 4, v * 4 + 4)]); }
    of[v] = id.get(key);
  }
  let idx = [];
  for (let i = 0; i < fig.index.length; i += 3) { const t = [of[fig.index[i]], of[fig.index[i + 1]], of[fig.index[i + 2]]]; if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) idx.push(...t); }
  const pos = Float64Array.from(P, (x) => x * unit);
  relax(pos, idx, smooth);
  // пальцы сложены как надо и дальше едут вместе с кистью
  const world = b.world(), metres = new THREE.Matrix4().makeScale(1 / unit, 1 / unit, 1 / unit), mats = fig.mats(world).map((m) => m.multiply(metres)), v = V(0, 0, 0), sum = V(0, 0, 0), palm = {};
  for (const s of ['r', 'l']) palm[s] = mats[rig.index.get('hand_' + s)].clone().invert();
  for (let i = 0; i < J.length; i++) {
    const f = J[i].findIndex((j, k) => W[i][k] > 0 && FINGER.test(rig.joints[j].name));
    if (f < 0) continue;
    const s = rig.joints[J[i][f]].name.at(-1), hand = rig.index.get('hand_' + s);
    sum.set(0, 0, 0); let w = 0;
    J[i].forEach((j, k) => { if (!W[i][k] || !(j === hand || FINGER.test(rig.joints[j].name))) return; sum.addScaledVector(v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(mats[j]), W[i][k]); w += W[i][k]; });
    sum.divideScalar(w).applyMatrix4(palm[s]);
    for (let e = 0; e < 3; e++) pos[i * 3 + e] = sum.getComponent(e);
    J[i] = J[i].map((j) => (FINGER.test(rig.joints[j].name) ? hand : j));
  }
  if (!hands) { // кисть спрятана в перчатке: остаётся только запястье
    const own = (i) => W[i].reduce((a, w, k) => a + (/^hand/.test(rig.joints[J[i][k]].name) ? w : 0), 0) > 0.8;
    idx = idx.filter((_, i) => { const t = i - (i % 3); return !(own(idx[t]) && own(idx[t + 1]) && own(idx[t + 2])); });
  }
  // пальцы мелкие: при упрощении кисть считается в несколько раз крупнее, чтобы ей досталось больше треугольников
  const big = Float32Array.from(pos);
  if (hands) J.forEach((j, i) => { for (const s of ['r', 'l']) { const h = rig.index.get('hand_' + s), w = j.reduce((a, x, k) => a + (x === h ? W[i][k] : 0), 0), c = rig.joints[h].position; if (w > 0) [c.x, c.y, c.z].forEach((o, e) => { big[i * 3 + e] += (pos[i * 3 + e] - o) * (detail - 1) * w; }); } });
  const [low, error] = MeshoptSimplifier.simplify(Uint32Array.from(idx), big, 3, faces * 3, 0.05, ['Regularize']), [map, count] = MeshoptSimplifier.compactMesh(low);
  // три самых сильных сустава на точку
  const best = J.map((j, i) => { const m = new Map(); j.forEach((a, k) => m.set(a, (m.get(a) ?? 0) + W[i][k])); const l = [...m].filter(([, w]) => w > 0.004).sort((p, q) => q[1] - p[1]).slice(0, 3), t = l.reduce((a, [, w]) => a + w, 0); while (l.length < 3) l.push([l[0][0], 0]); return l.map(([a, w]) => [a, w / t]); });
  const need = new Set(); map.forEach((to, i) => { if (to !== 0xffffffff) for (const [j, w] of best[i]) if (w > 0) for (let a = j; a >= 0; a = rig.joints[a].parent) { need.add(a); if (rig.joints[a].ease) need.add(rig.joints[a].ease.of); } });
  const names = rig.joints.filter((j) => need.has(j.i)).map((j) => j.i), at = new Map(names.map((j, k) => [j, k]));
  const coarse = new Float64Array(count * 3); map.forEach((to, i) => { if (to !== 0xffffffff) for (let e = 0; e < 3; e++) coarse[to * 3 + e] = pos[i * 3 + e]; });
  swell(coarse, low);
  const pts = new Int16Array(count * 3), bones = new Uint8Array(count * 3), shares = new Uint8Array(count * 2);
  map.forEach((to, i) => { if (to === 0xffffffff) return; for (let e = 0; e < 3; e++) { pts[to * 3 + e] = Math.round(coarse[to * 3 + e] * 1e4); bones[to * 3 + e] = at.get(best[i][e][0]); } shares[to * 2] = Math.round(best[i][0][1] * 255); shares[to * 2 + 1] = Math.round(best[i][1][1] * 255); });
  const p = V(0, 0, 0), q = new THREE.Quaternion(), one = V(1, 1, 1), table = names.map((i) => {
    const j = rig.joints[i]; fig.ibm[i].decompose(p, q, one);
    return [j.parent < 0 ? -1 : at.get(j.parent), ...j.offset.toArray(), ...q.toArray(), ...p.toArray(), j.ease ? at.get(j.ease.of) : -1, j.ease?.share ?? 0].map((x) => round(x, 1e5));
  });
  const mesh = [text(pts), text(bones), text(shares), text(Uint16Array.from(low))];
  log?.(`партнёр: ${idx.length / 3} → ${low.length / 3} треугольников, ${count} точек, ошибка ${error.toFixed(4)}, суставов ${names.length}, ${(mesh.join('').length / 1024).toFixed(0)} КБ`);
  return { mesh, rig: table, names };
}

/**
 * Снаряд rival из движения партнёра: res — то, что вернул bout для его тела b, at — [x, z, поворот °] в мире, every — через сколько кадров писать позу.
 * gloves — на руках перчатки, guard — форма шлема из headShape; остальное — как у rivalMesh.
 */
export function rival(fig, b, res, { at, every = 2, gloves = false, guard, clock: name = 'rival', ...how }, log) {
  const body = rivalMesh(fig, b, { hands: !gloves, ...how }, log), list = res.frames.filter((_, i) => i % every === 0), { joints } = fig.rig, turning = body.names.filter((i) => !joints[i].ease);
  if (res.frames.length % every) throw new Error(`кадров ${res.frames.length}, а поза пишется через ${every}`);
  const moves = turning.filter((i) => list.some((f) => f.q[i].angleTo(list[0].q[i]) > 6e-4)), still = turning.filter((i) => !moves.includes(i) && list[0].q[i].angleTo(new THREE.Quaternion()) > 1e-4);
  const keys = new Int16Array(list.length * moves.length * 3), root = new Int16Array(list.length * 3), idx = new Map(body.names.map((j, k) => [j, k]));
  list.forEach((f, n) => {
    moves.forEach((i, k) => { const q = f.q[i], s = q.w < 0 ? -1 : 1; [q.x, q.y, q.z].forEach((v, e) => { keys[(n * moves.length + k) * 3 + e] = Math.round(v * s * 32767); }); });
    f.shift.toArray().forEach((v, e) => { root[n * 3 + e] = Math.round(v * 1e4); });
  });
  const g = { kind: 'rival', at: at.map((v) => round(v, 1e4)), clock: name, count: list.length, mesh: body.mesh, rig: body.rig, still: still.map((i) => [idx.get(i), ...list[0].q[i].toArray().map((v) => round(v))]), moves: moves.map((i) => idx.get(i)), keys: text(keys), root: text(root) };
  if (gloves) {
    // рукоять в кулаке — в осях кисти: по ней снаряд ставит перчатку
    const w = res.frames[0].world, own = (s) => { const [x, y, z, a, c, d, e] = b.grip(s, w), left = s === 'l', m = new THREE.Matrix4().compose(V(left ? -x : x, y, z), new THREE.Quaternion(a, left ? -c : c, left ? -d : d, e), V(1, 1, 1)).premultiply(w[b.id('hand_' + s)].clone().invert()), p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(1, 1, 1)); return [...p.toArray(), ...q.toArray()].map((v) => round(v)); };
    g.gloves = [idx.get(b.id('hand_r')), ...own('r'), idx.get(b.id('hand_l')), ...own('l')];
  }
  if (guard) g.guard = { head: idx.get(b.id('head')), ...guard };
  log?.(`движение партнёра: поз ${list.length}, суставов ${moves.length}, всего ${(JSON.stringify(g).length / 1024).toFixed(0)} КБ`);
  return g;
}

/**
 * Форма головы для шлема (headguard и guard у rival): из центра головы во все стороны — сколько до кожи, мм. Строки — вверх от −60° до 90° через 10°, столбцы — от лица к затылку через 15°.
 */
export function headShape(fig) {
  const { rig, rest } = fig, own = rig.joints.map((j) => j.name === 'head'), H = rig.joints[rig.index.get('head')].position, idx = [], pos = new THREE.BufferAttribute(rest.P, 3);
  const on = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (own[fig.J[v * 4 + k]]) s += fig.W[v * 4 + k]; return s > 0.35; };
  for (let i = 0; i < fig.index.length; i += 3) if ([0, 1, 2].every((k) => on(fig.index[i + k]))) idx.push(fig.index[i], fig.index[i + 1], fig.index[i + 2]);
  const geo = new THREE.BufferGeometry(), mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster();
  geo.setAttribute('position', pos); geo.setIndex(idx);
  let front = -9, back = 9;
  for (const v of new Set(idx)) { const y = rest.P[v * 3 + 1] - H.y; if (y > 0.07 && y < 0.13) { front = Math.max(front, rest.P[v * 3 + 2]); back = Math.min(back, rest.P[v * 3 + 2]); } }
  const c = V(0, H.y + 0.095, (front + back) / 2), r = [];
  for (let i = 0; i < 16; i++) r.push(Array.from({ length: 13 }, (_, j) => {
    const a = rad(-60 + i * 10), f = rad(j * 15), d = V(Math.cos(a) * Math.sin(f) + 1e-5, Math.sin(a), Math.cos(a) * Math.cos(f)).normalize();
    ray.set(c, d);
    const hit = ray.intersectObject(mesh, false).map((h) => h.distance).filter((x) => x < 0.17);
    return hit.length ? Math.round(Math.max(...hit) * 1000) : null;
  }));
  for (let i = r.length - 1; i > 0; i--) r[i - 1] = r[i - 1].map((x, j) => x ?? r[i][j] + 2); // под затылком и у горла головы уже нет
  return { c: [round(c.y - H.y, 1e4), round(c.z - H.z, 1e4)], r };
}

// ---------- касания в паре ----------
const GLOVE = (() => { const e = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)], c = V(0, 0, 0), r = []; e.forEach((u, k) => { const a = glovePoint(u.clone()), b = glovePoint(u.clone().negate()); c.setComponent(k, (a.getComponent(k) + b.getComponent(k)) / 2); r.push((a.getComponent(k) - b.getComponent(k)) / 2); }); return { c, r, p: 2.7 }; })();
/** Перчатка в мире: матрица рукояти для кулака s; m — из осей тела в мир. */
export function gloveAt(b, s, m = new THREE.Matrix4(), world = b.world()) { const [x, y, z, a, c, d, e] = b.grip(s, world), left = s === 'l'; return m.clone().multiply(new THREE.Matrix4().compose(V(left ? -x : x, y, z), new THREE.Quaternion(a, left ? -c : c, left ? -d : d, e), V(1, 1, 1))); }
/** Насколько точка мира внутри перчатки, м (меньше нуля — снаружи); inv — обратная матрица из gloveAt, left — левая рука. */
export function inGlove(p, inv, left) {
  const q = p.clone().applyMatrix4(inv); if (left) q.x = -q.x;
  q.sub(GLOVE.c); const f = [q.x, q.y, q.z].reduce((a, v, k) => a + (Math.abs(v) / GLOVE.r[k]) ** GLOVE.p, 0) ** (1 / GLOVE.p);
  return f < 1e-6 ? 0.06 : q.length() * (1 / f - 1);
}
/** Насколько перчатка s тела b заходит в перчатку t тела o, м (минус — просвет). m и n — из осей каждого тела в мир, world — поза тела o. */
export function gloves(b, s, m, o, t, n, world) { const inv = gloveAt(o, t, n, world).invert(); return Math.max(...gloveSkin(b, s).map((p) => inGlove(p.applyMatrix4(m), inv, t === 'l'))); }

/** Перчатки одного человека: на сколько мм они заходят друг в друга (pair) и в его голову, шею, плечи и грудь (body); минус — просвет. */
export function ownGloves(b, world = b.world()) {
  const I = new THREE.Matrix4(), P = b.surface(b.patch('у перчаток', /^(head|neck|clavicle|scapula|spine_0[45]|upper_arm)/), world), v = V(0, 0, 0);
  let body = -1;
  for (const s of ['r', 'l']) { const inv = gloveAt(b, s, I, world).invert(); for (let i = 0; i < P.length; i += 12) body = Math.max(body, inGlove(v.set(P[i], P[i + 1], P[i + 2]), inv, s === 'l')); }
  return { pair: gloves(b, 'r', I, b, 'l', I, world) * 1000, body: body * 1000 };
}

/** Партнёр капсулами: [название, начало, конец, радиус] в мире — чтобы быстро мерить расстояние до него в каждом кадре. m — из его осей в мир, gloved — в перчатках. */
export function capsules(b, m, world, gloved = false) {
  const J = (n) => V(0, 0, 0).setFromMatrixPosition(world[b.id(n)]).applyMatrix4(m), out = [], H = J('head');
  for (const s of ['r', 'l']) {
    const [e, h, k, f] = [J('forearm_' + s), J('hand_' + s), J('shin_' + s), J('foot_' + s)], g = V(0, 0, 0.012).applyMatrix4(gloveAt(b, s, m, world));
    out.push([`плечо_${s}`, J('upper_arm_' + s), e, 0.052], [`предплечье_${s}`, e, h, 0.043], [`кулак_${s}`, h, g, gloved ? 0.068 : 0.045], [`бедро_${s}`, J('thigh_' + s), k, 0.085], [`голень_${s}`, k, f, 0.055], [`стопа_${s}`, f, J('toes_' + s), 0.05]);
  }
  out.push(['голова', H.clone().add(V(0, 0.06, 0)), H.clone().add(V(0, 0.11, 0)), gloved ? 0.119 : 0.105], ['корпус', J('spine_01'), J('spine_05'), 0.15]);
  return out;
}
/** Просвет между точками (x, y, z подряд) и капсулой, м; берётся каждая step-я точка. */
export function gapTo(P, [, a, c, r], step = 5) {
  const dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, l = dx * dx + dy * dy + dz * dz || 1;
  let best = Infinity;
  for (let i = 0; i + 2 < P.length; i += 3 * step) {
    const x = P[i] - a.x, y = P[i + 1] - a.y, z = P[i + 2] - a.z, k = Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / l)), u = x - k * dx, v = y - k * dy, w = z - k * dz;
    best = Math.min(best, u * u + v * v + w * w);
  }
  return Math.sqrt(best) - r;
}
/**
 * Сторож пары: не проходит ли кто сквозь кого. b — человек, m — партнёр, M — из осей партнёра в мир. В каждом кадре add(t, world человека, world партнёра), в конце text() — что ближе far метров и когда.
 */
export function apart(b, m, M, { gloved = false, far = 0.05 } = {}) {
  const I = new THREE.Matrix4(), parts = { голова: /^(head|neck)/, руки: /^(forearm|radius|upper_arm)/, корпус: /^(clavicle|scapula|spine|pelvis)/, ноги: /^(thigh|shin|foot|toes)/ }, near = new Map();
  const note = (name, d, t) => { if (d < (near.get(name)?.d ?? far)) near.set(name, { d, t }); };
  return {
    add(t, world, other) {
      const caps = capsules(m, M, other, gloved), own = capsules(b, I, world, gloved).filter(([n]) => /кулак/.test(n));
      for (const [n, re] of Object.entries(parts)) { const P = b.surface(b.patch(n, re), world); for (const c of caps) note(`${n} — ${c[0]}`, gapTo(P, c) - (gloved && n === 'голова' ? 0.014 : 0), t); }
      if (gloved) { const { pair, body } = ownGloves(b, world); note('свои перчатки друг с другом', -pair / 1000, t); note('свои перчатки — тело', -body / 1000, t); }
      for (const [n, , g, r] of own) for (const c of caps) {
        if (gloved && /кулак/.test(c[0])) { if (g.distanceTo(c[2]) < 0.25) note(`${n} — ${c[0]}`, -gloves(b, n.at(-1), I, m, c[0].at(-1), M, other), t); } // перчатки меряются по их настоящей форме
        else note(`${n} — ${c[0]}`, gapTo(g.toArray(), c, 1) - r, t);
      }
    },
    text: () => [...near].sort((p, q) => p[1].d - q[1].d).map(([n, { d, t }]) => `${n} ${(d * 100).toFixed(1)} (${t.toFixed(2)} с)`).join('; ') || `никто не ближе ${far * 100} см`,
  };
}
