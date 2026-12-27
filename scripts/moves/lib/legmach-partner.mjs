// Рука партнёра: видно только кисть и начало предплечья. Она обхватывает кожу человека, а дальше едет вместе с тем суставом, на котором лежит.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { V, round } from './kit.mjs';
import { Body, along, at } from './body.mjs';
import { clasp, skinOf } from './pilates2-mat.mjs';

await MeshoptSimplifier.ready;

const PALM = V(-0.018, -0.075, 0.012), POINT = V(-0.31, -0.89, 0.33).normalize(); // середина ладони и куда смотрят пальцы — в осях сустава кисти

/**
 * Правая рука партнёра кладёт ладонь на кожу человека b (участок part, нынешняя поза). c — точка кожи под серединой ладони, n — от кожи к ладони, point — куда смотрят пальцы,
 * wrist — на сколько ° кисть отогнута назад: настолько же предплечье поднимается от кожи; lean — наклон кисти к мизинцу, °. deep, curl, thumb — как у clasp.
 * Возвращает тело партнёра: из него берётся только кисть с предплечьем (handMesh).
 */
export function partnerHand(b, part, { c, n, point, wrist = 25, lean = 0, deep = 1.5, curl, thumb }, log) {
  const p = new Body(b.fig), skin = skinOf(b, part, b.world(), 0.12), goal = c.clone().addScaledVector(n, 0.02), into = n.clone().negate();
  // тела партнёра не видно, поэтому рука сгибается удобно, а поворачивается вместе со всем телом: ладонь — к коже, пальцы — куда просят
  p.setArms({ flexion: 60, abduction: 20, elbow: 70, supination: -60, hand: -wrist, deviation: lean });
  const basis = (z, y) => { const a = y.clone().addScaledVector(z, -y.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.clone().cross(z), a, z)); };
  const h0 = p.hand('r'), R = basis(into, point).multiply(basis(h0.palm, POINT.clone().transformDirection(h0.m)).invert());
  p.turn = () => R.clone();
  const was = PALM.clone().applyMatrix4(p.hand('r').m);
  p.shift.add(goal).sub(was);
  const h1 = p.hand('r'), w = h1.elbow.clone().sub(h1.wrist).normalize(), to = POINT.clone().transformDirection(h1.m);
  const rest = (h, up = 0) => [at(PALM.clone().applyMatrix4(h.m), goal.clone().addScaledVector(n, up), 200), along(POINT.clone().transformDirection(h.m), to, 10), along(h.palm, into, 8), along(h.elbow.clone().sub(h.wrist).normalize(), w, 8)];
  const r = clasp(p, skin, rest, { deep, ...(curl ? { curl } : {}), ...(thumb ? { thumb } : {}), lim: { hand: [-55, 55], deviation: [-25, 32] } }), h = p.hand('r');
  log?.(`рука партнёра: предплечье смотрит ${h.elbow.clone().sub(h.wrist).normalize().toArray().map((v) => v.toFixed(2)).join(' ')}; мм до кожи:`, Object.entries(r).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(1) : v}`).join(', '), '|', p.text());
  return p;
}

const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/**
 * Сетка правой кисти тела p с предплечьем до long м от запястья: последние fade м тают. frame — матрица, в чьих осях её записать; mirror — отразить (получится левая рука).
 * Вершин в фигуре слишком много, поэтому сетка упрощается до faces треугольников. Возвращает mesh для снаряда helperhand (src/body/gear/legmach.ts).
 */
export function handMesh(p, frame, { long = 0.245, fade = 0.085, faces = 1700, mirror = false } = {}, log) {
  const { fig } = p, world = p.world(), { P } = fig.surface(world), own = fig.rig.joints.map((j) => /^(hand|index|middle|ring|little|thumb|radius|forearm).*_r$/.test(j.name));
  const wrist = fig.joint(world, 'hand_r'), up = fig.joint(world, 'forearm_r').sub(wrist).normalize(), v = V(0, 0, 0), id = new Map(), pos = [], far = [], idx = [];
  const take = (i) => { // вершина руки: её номер в новой сетке; совпадающие точки швов сливаются
    let best = 0;
    for (let k = 1; k < 4; k++) if (fig.W[i * 4 + k] > fig.W[i * 4 + best]) best = k;
    if (!own[fig.J[i * 4 + best]]) return -1;
    v.fromArray(P, i * 3);
    const d = v.clone().sub(wrist).dot(up);
    if (d > long + 0.012) return -1;
    const key = [v.x, v.y, v.z].map((c) => Math.round(c * 1e5)).join();
    if (!id.has(key)) { id.set(key, far.length); if (mirror) v.x = -v.x; v.applyMatrix4(frame); pos.push(v.x, v.y, v.z); far.push(d); }
    return id.get(key);
  };
  frame = frame.clone().invert();
  for (let i = 0; i < fig.index.length; i += 3) { const t = [0, 1, 2].map((k) => take(fig.index[i + k])); if (t.some((k) => k < 0) || t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; idx.push(...(mirror ? [t[0], t[2], t[1]] : t)); }
  const [low, error] = MeshoptSimplifier.simplify(Uint32Array.from(idx), Float32Array.from(pos), 3, faces * 3, 0.02), [map, count] = MeshoptSimplifier.compactMesh(low);
  const out = new Int16Array(count * 3), alpha = new Uint8Array(count);
  map.forEach((to, from) => { if (to !== 0xffffffff) { for (let k = 0; k < 3; k++) out[to * 3 + k] = Math.round(pos[from * 3 + k] * 1e4); alpha[to] = Math.round(255 * smooth((long - far[from]) / fade)); } });
  const text = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), mesh = [text(out), text(alpha), text(Uint16Array.from(low))];
  log?.(`кисть партнёра: ${idx.length / 3} → ${low.length / 3} треугольников, ${count} вершин, ошибка ${error.toFixed(4)}, ${(mesh.join('').length / 1024).toFixed(0)} КБ`);
  return mesh;
}
/** Насколько кисть партнёра (mesh из handMesh, m — матрица сустава, вместе с которым она едет) далека от кожи skin: зазор, м, и где он. Прозрачный конец предплечья не считается. */
export function handGap(mesh, m, skin) {
  const read = (T, text) => new T(Uint8Array.from(Buffer.from(text, 'base64')).buffer), pos = read(Int16Array, mesh[0]), alpha = read(Uint8Array, mesh[1]), v = V(0, 0, 0), best = { gap: Infinity, where: V(0, 0, 0) };
  for (let i = 0; i < alpha.length; i++) { if (alpha[i] < 40) continue; v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).multiplyScalar(1e-4).applyMatrix4(m); const d = skin(v.x, v.y, v.z); if (d < best.gap) { best.gap = d; best.where.copy(v); } }
  return best;
}
/** Где сейчас сустав: точка и поворот для tracks. */
export function spot(world, id) { const p = V(0, 0, 0), q = new THREE.Quaternion(); world[id].decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))]; }
