// Готовит 3D-фигуру для приложения из human-muscle-rig (© Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0).
//   node scripts/body/build-body.mjs <human-muscle-rig.glb> <human-muscle-rig.json>
// 1) поза покоя → обычная сетка без скелета;
// 2) каждая мышца сглаживается (Таубин), чтобы не было угловатых граней;
// 3) пропорции: шире плечи, уже талия, мощнее ноги; мышцы «накачиваются» вдоль нормали;
// 4) линии, где мышцы встречаются (пересечения поверхностей), считаются в 3D и сглаживаются как кривые;
//    плюс кубики пресса — сечения прямой мышцы живота;
// пишет public/models/body.glb (сетка) и public/models/body-lines.bin (отрезки линий).
import fs from 'node:fs';
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH, ExtendedTriangle } from 'three-mesh-bvh';

const [, , glbPath, jsonPath] = process.argv;
const OUT = 'public/models';
const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const CELLS = meta.palette.cells;
const byCell = new Map(meta.structures.map((s) => [s.cell, s]));
for (const p of meta.patches) if (!byCell.has(p.cell)) byCell.set(p.cell, { ...byCell.get(meta.structures.find((s) => s.id === p.covering).cell), patch: true });

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const src = await io.read(glbPath);
const skin = src.getRoot().listSkins()[0];
const jointNames = skin.listJoints().map((j) => j.getName());

// ---------- 1. Собрать всё в одну сетку ----------
let P = [], N = [], U = [], J = [], W = [], I = [];
for (const prim of src.getRoot().listMeshes()[0].listPrimitives()) {
  const base = P.length / 3;
  const a = (s) => prim.getAttribute(s).getArray();
  for (const [arr, s] of [[P, 'POSITION'], [N, 'NORMAL'], [U, 'TEXCOORD_0'], [J, 'JOINTS_0'], [W, 'WEIGHTS_0']]) for (const v of a(s)) arr.push(v);
  for (const i of prim.getIndices().getArray()) I.push(base + i);
}
P = Float32Array.from(P); N = Float32Array.from(N);
const nV = P.length / 3, nT = I.length / 3;
const cellOfV = new Int32Array(nV);
for (let i = 0; i < nV; i++) cellOfV[i] = Math.floor(U[i * 2] * CELLS);
const baseOf = (cell) => byCell.get(cell)?.base ?? '';
const layerOf = (cell) => byCell.get(cell)?.layer ?? '';
console.log('вершин', nV, 'треугольников', nT);

// Вес вершины на группе суставов.
const jw = (i, re) => { let s = 0; for (let k = 0; k < 4; k++) if (re.test(jointNames[J[i * 4 + k]])) s += W[i * 4 + k]; return s; };
const ARM = /^(upper_arm|forearm|radius|ulna|hand|wrist|thumb|index|middle|ring|little)/;

// ---------- 2. Сглаживание каждой мышцы ----------
const qk = (i) => `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}:${cellOfV[i]}`;
const weld = new Int32Array(nV); // вершина → представитель (совпадающие точки одной мышцы)
{
  const m = new Map();
  for (let i = 0; i < nV; i++) { const k = qk(i); if (!m.has(k)) m.set(k, i); weld[i] = m.get(k); }
}
const nbr = new Map(); // представитель → соседи
const edgeUse = new Map();
for (let t = 0; t < nT; t++) for (let e = 0; e < 3; e++) {
  const a = weld[I[t * 3 + e]], b = weld[I[t * 3 + (e + 1) % 3]];
  if (a === b) continue;
  (nbr.get(a) ?? nbr.set(a, new Set()).get(a)).add(b);
  (nbr.get(b) ?? nbr.set(b, new Set()).get(b)).add(a);
  const k = a < b ? a + ',' + b : b + ',' + a;
  edgeUse.set(k, (edgeUse.get(k) ?? 0) + 1);
}
const fixed = new Set();
for (const [k, c] of edgeUse) if (c === 1) for (const v of k.split(',')) fixed.add(+v);
const soft = (cell) => ['muscles', 'connective'].includes(layerOf(cell));
const reps = [...nbr.keys()].filter((r) => soft(cellOfV[r]) && !fixed.has(r));
const smoothPass = (lambda) => {
  const next = new Map();
  for (const r of reps) {
    let x = 0, y = 0, z = 0, c = 0;
    for (const n of nbr.get(r)) { x += P[n * 3]; y += P[n * 3 + 1]; z += P[n * 3 + 2]; c++; }
    next.set(r, [P[r * 3] + lambda * (x / c - P[r * 3]), P[r * 3 + 1] + lambda * (y / c - P[r * 3 + 1]), P[r * 3 + 2] + lambda * (z / c - P[r * 3 + 2])]);
  }
  for (const [r, v] of next) P.set(v, r * 3);
};
for (let it = 0; it < 8; it++) { smoothPass(0.5); smoothPass(-0.53); }
for (let i = 0; i < nV; i++) if (weld[i] !== i) P.set(P.subarray(weld[i] * 3, weld[i] * 3 + 3), i * 3);

function recomputeNormals() {
  const acc = new Float32Array(nV * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t < nT; t++) {
    const [i0, i1, i2] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]];
    a.fromArray(P, i0 * 3); b.fromArray(P, i1 * 3); c.fromArray(P, i2 * 3);
    n.subVectors(c, b).cross(a.clone().sub(b)); // с весом площади
    for (const i of [i0, i1, i2]) { const r = weld[i]; acc[r * 3] += n.x; acc[r * 3 + 1] += n.y; acc[r * 3 + 2] += n.z; }
  }
  for (let i = 0; i < nV; i++) {
    const r = weld[i];
    n.fromArray(acc, r * 3).normalize();
    // Исходная нормаль задаёт сторону (у некоторых частей порядок вершин обратный).
    if (n.x * N[i * 3] + n.y * N[i * 3 + 1] + n.z * N[i * 3 + 2] < 0) n.negate();
    N.set([n.x, n.y, n.z], i * 3);
  }
}
recomputeNormals();

// ---------- 3. Пропорции и «накачка» ----------
const PART = {
  pectoralis_major_clavicular: 1.1, pectoralis_major_sternocostal: 1.1, pectoralis_major_abdominal: 1, deltoid_anterior: 1.3, deltoid_lateral: 1.45,
  deltoid_posterior: 1.3, biceps_brachii_long: 1.25, biceps_brachii_short: 1.2, brachialis: 1, triceps_long: 1.15, triceps_lateral: 1.2, triceps_medial: 1,
  trapezius_upper: 1.1, trapezius_middle: 0.9, trapezius_lower: 0.9, latissimus_dorsi: 1.05, teres_major: 1, infraspinatus: 0.9, rhomboids: 0.8,
  rectus_abdominis: 0.5, external_oblique: 0.4, serratus_anterior: 0.6, erector_spinae: 0.7, gluteus_maximus: 0.85, gluteus_medius: 0.6,
  rectus_femoris: 1.25, vastus_lateralis: 1.35, vastus_medialis: 1.35, sartorius: 0.8, adductor_magnus: 0.9, adductor_longus: 0.8, gracilis: 0.6,
  biceps_femoris_long: 1.1, semitendinosus: 1, semimembranosus: 1, gastrocnemius_medial: 1.1, gastrocnemius_lateral: 1.05, soleus: 0.8,
  tibialis_anterior: 0.6, fibularis_longus: 0.5, brachioradialis: 0.9, flexor_carpi_ulnaris: 0.7, flexor_carpi_radialis: 0.7, extensor_digitorum: 0.7,
  extensor_carpi_radialis_longus: 0.8, sternocleidomastoid: 0.6, tensor_fasciae_latae: 0.7, iliotibial_tract: 1.1, thoracolumbar_fascia: 0.7,
};
const DEEP_PUMP = new Set(['transversus_abdominis', 'internal_oblique', 'psoas_major', 'iliacus', 'pelvic_floor', 'deep_spinal_muscles', 'quadratus_lumborum', 'subscapularis', 'pectoralis_minor', 'vastus_intermedius', 'gluteus_minimus', 'piriformis', 'deep_hip_rotators', 'tibialis_posterior', 'flexor_digitorum_profundus', 'supinator', 'adductor_brevis', 'larynx', 'intercostals', 'linea_alba']);
const PUMP = 0.009; // метры при множителе 1 — только рельеф; масса — общей деформацией ниже
// Общая плавная деформация (одна для мышц, костей и кожи, поэтому стыки не расходятся).
const jp = Object.fromEntries(meta.joints.map((j) => [j.name, new THREE.Vector3(...j.position)]));
const g = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
const LIMBS = [ // [веса суставов, начало, конец, во сколько раз толще]
  [/^upper_arm/, 'upper_arm', 'forearm', 1.3],
  [/^(forearm|radius)/, 'forearm', 'hand', 1.16],
  [/^thigh/, 'thigh', 'shin', 1.2],
  [/^shin/, 'shin', 'foot', 1.13],
];
const LEG = /^(thigh|shin|foot|toe)/;
{
  const v = new THREE.Vector3(), c = new THREE.Vector3(), seg = new THREE.Line3();
  for (let i = 0; i < nV; i++) {
    v.fromArray(P, i * 3);
    const side = v.x < 0 ? '_r' : '_l';
    const arm = Math.min(1, jw(i, ARM)), leg = Math.min(1, jw(i, LEG)), scap = jw(i, /^(scapula|clavicle)/);
    const torso = Math.max(0, 1 - arm - leg);
    const d = new THREE.Vector3();
    // Туловище: шире грудь и плечи, уже талия.
    const sx = 0.12 * g(v.y, 1.31, 0.13) - 0.09 * g(v.y, 0.99, 0.15);
    const sz = 0.09 * g(v.y, 1.28, 0.11) - 0.06 * g(v.y, 1.0, 0.13);
    d.x += torso * v.x * sx;
    d.z += torso * (v.z - 0.07) * sz;
    // Руки целиком — в стороны, вслед за плечами.
    d.x += Math.sign(v.x) * 0.03 * Math.min(1, arm + 0.5 * scap * torso);
    // Конечности толще — от оси кости.
    for (const [re, a, b, k] of LIMBS) {
      const w = jw(i, re);
      if (!w) continue;
      seg.set(jp[a + side], jp[b + side]);
      const t = seg.closestPointToPointParameter(v, true);
      seg.at(t, c);
      // У суставов (таз, колено, локоть, запястье) не утолщаем — только середину; плечо у дельты оставляем.
      const mid = a === 'upper_arm' ? Math.min(1, 0.75 + Math.sin(Math.PI * t)) * (t > 0.85 ? (1 - t) / 0.15 : 1) : Math.sin(Math.PI * t) ** 0.8;
      d.addScaledVector(v.clone().sub(c), w * (k - 1) * mid);
    }
    P[i * 3] += d.x; P[i * 3 + 1] += d.y; P[i * 3 + 2] += d.z;
  }
}
recomputeNormals();
for (let i = 0; i < nV; i++) {
  const s = byCell.get(cellOfV[i]);
  if (!s || s.layer === 'bones' || s.layer === 'shell') continue;
  const d = PUMP * (PART[s.base] ?? (DEEP_PUMP.has(s.base) ? 0.1 : 0.45));
  P[i * 3] += N[i * 3] * d; P[i * 3 + 1] += N[i * 3 + 1] * d; P[i * 3 + 2] += N[i * 3 + 2] * d;
}
recomputeNormals();
{ let mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < nV * 3; i++) { mn[i % 3] = Math.min(mn[i % 3], P[i]); mx[i % 3] = Math.max(mx[i % 3], P[i]); } console.log('рамка', mn.map((v) => v.toFixed(2)), mx.map((v) => v.toFixed(2))); }

// ---------- 4. Линии стыков ----------
const HAND_FOOT = /^(thenar|adductor_pollicis|hypothenar|interossei|lumbricals|abductor_hallucis|flexor_digitorum_brevis|little_toe|flexor_hallucis_brevis|adductor_hallucis|extensor_hallucis_brevis|long_plantar|flexor_retinaculum|hand|foot)/;
const VISIBLE_BONES = new Set(['tibia', 'patella', 'clavicle', 'sternum']);
const DEEP = new Set(['transversus_abdominis', 'internal_oblique', 'psoas_major', 'iliacus', 'pelvic_floor', 'deep_spinal_muscles', 'quadratus_lumborum',
  'subscapularis', 'pectoralis_minor', 'vastus_intermedius', 'gluteus_minimus', 'piriformis', 'deep_hip_rotators', 'tibialis_posterior',
  'flexor_digitorum_profundus', 'supinator', 'adductor_brevis', 'larynx', 'intercostals']);
// Группа для линий: у каждой видимой мышцы своя; кисти, стопы — одна; глубокие и прочие кости — без линий.
const groupOf = (cell) => {
  const s = byCell.get(cell);
  if (!s) return null;
  if (HAND_FOOT.test(s.base)) return 'skin';
  if (s.layer === 'shell') return s.base === 'head' ? 'head' : 'skin';
  if (s.layer === 'bones') return VISIBLE_BONES.has(s.base) ? s.base + s.side : null;
  if (DEEP.has(s.base)) return null;
  return s.id ?? String(cell);
};
const groups = new Map();
for (let t = 0; t < nT; t++) {
  const g = groupOf(cellOfV[I[t * 3]]);
  if (g) (groups.get(g) ?? groups.set(g, []).get(g)).push(t);
}
const shells = [...groups].map(([g, tris]) => {
  const pos = new Float32Array(tris.length * 9);
  tris.forEach((t, k) => { for (let e = 0; e < 3; e++) pos.set(P.subarray(I[t * 3 + e] * 3, I[t * 3 + e] * 3 + 3), k * 9 + e * 3); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bvh = new MeshBVH(geo);
  const box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
  return { g, bvh, box };
});
console.log('частей для линий', shells.length);
const segs = [];
const line = new THREE.Line3(), ident = new THREE.Matrix4();
const na = new THREE.Vector3(), nb = new THREE.Vector3();
for (let a = 0; a < shells.length; a++) for (let b = a + 1; b < shells.length; b++) {
  if (!shells[a].box.intersectsBox(shells[b].box)) continue;
  shells[a].bvh.bvhcast(shells[b].bvh, ident, {
    intersectsTriangles(t1, t2) {
      if (t1.intersectsTriangle(t2, line) && line.distance() > 1e-6) {
        t1.getNormal(na); t2.getNormal(nb);
        segs.push([line.start.clone(), line.end.clone(), na.clone().add(nb).normalize()]);
      }
      return false;
    },
  });
}
console.log('отрезков пересечений', segs.length);

// Кубики пресса: горизонтальные сечения прямой мышцы живота, только передняя сторона.
{
  const tris = [];
  for (let t = 0; t < nT; t++) if (baseOf(cellOfV[I[t * 3]]) === 'rectus_abdominis') tris.push(t);
  let y0 = Infinity, y1 = -Infinity;
  for (const t of tris) for (let e = 0; e < 3; e++) { const y = P[I[t * 3 + e] * 3 + 1]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (const f of [0.47, 0.645, 0.81]) {
    const h = y0 + (y1 - y0) * f;
    for (const t of tris) {
      a.fromArray(P, I[t * 3] * 3); b.fromArray(P, I[t * 3 + 1] * 3); c.fromArray(P, I[t * 3 + 2] * 3);
      n.fromArray(N, I[t * 3] * 3);
      if (n.z < 0.35) continue;
      const pts = [];
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        if ((p.y - h) * (q.y - h) < 0) pts.push(p.clone().lerp(q, (h - p.y) / (q.y - p.y)));
      }
      if (pts.length === 2) segs.push([pts[0], pts[1], n.clone()]);
    }
  }
}

// Отрезки → ломаные → сглаживание (Чайкин) → чуть наружу по нормали, чтобы линия лежала на поверхности.
const key = (v) => `${Math.round(v.x * 4e3)},${Math.round(v.y * 4e3)},${Math.round(v.z * 4e3)}`;
const adj = new Map(), pt = new Map(), nrm = new Map();
for (const [p, q, n] of segs) {
  const kp = key(p), kq = key(q);
  if (kp === kq) continue;
  pt.set(kp, p); pt.set(kq, q);
  for (const k of [kp, kq]) (nrm.get(k) ?? nrm.set(k, new THREE.Vector3()).get(k)).add(n);
  (adj.get(kp) ?? adj.set(kp, new Set()).get(kp)).add(kq);
  (adj.get(kq) ?? adj.set(kq, new Set()).get(kq)).add(kp);
}
const used = new Set();
const ek = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
const polylines = [];
const walk = (start, next) => {
  const chain = [start];
  let prev = start, cur = next;
  used.add(ek(start, next));
  while (cur) {
    chain.push(cur);
    let nx = null;
    for (const c of adj.get(cur)) if (c !== prev && !used.has(ek(cur, c))) { nx = c; break; }
    if (!nx) break;
    used.add(ek(cur, nx));
    prev = cur; cur = nx;
  }
  return chain;
};
const order = [...adj.keys()].sort((a, b) => (adj.get(a).size !== 2) - (adj.get(b).size !== 2)).reverse(); // сначала концы
for (const s of order) for (const n of adj.get(s)) if (!used.has(ek(s, n))) polylines.push(walk(s, n));
// Вся видимая поверхность — для проверки, не спрятана ли точка линии под другой мышцей.
const allBVH = (() => {
  const tris = [];
  for (let t = 0; t < nT; t++) if (groupOf(cellOfV[I[t * 3]])) tris.push(t);
  const pos = new Float32Array(tris.length * 9);
  tris.forEach((t, k) => { for (let e = 0; e < 3; e++) pos.set(P.subarray(I[t * 3 + e] * 3, I[t * 3 + e] * 3 + 3), k * 9 + e * 3); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new MeshBVH(geo);
})();
const ray = new THREE.Ray();
const visible = ({ p, n }) => {
  ray.origin.copy(p).addScaledVector(n, 0.005);
  ray.direction.copy(n);
  const hit = allBVH.raycastFirst(ray, THREE.DoubleSide);
  return !hit || hit.distance > 0.03;
};
// Рамер — Дуглас — Пекер: убрать лишние точки, оставить форму (допуск 1.2 мм).
const rdp = (pts, eps) => {
  if (pts.length < 3) return pts;
  const A = pts[0].p, B = pts[pts.length - 1].p, l = new THREE.Line3(A, B), c = new THREE.Vector3();
  let dmax = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) { l.closestPointToPoint(pts[i].p, true, c); const d = c.distanceTo(pts[i].p); if (d > dmax) { dmax = d; idx = i; } }
  if (dmax <= eps) return [pts[0], pts[pts.length - 1]];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
};
const out = [];
let kept = 0;
const pieces = [];
for (const ch of polylines) {
  const all = ch.map((k) => ({ p: pt.get(k).clone(), n: nrm.get(k).clone().normalize() }));
  // Разрезать на видимые куски.
  let cur = [];
  for (const q of all) {
    if (visible(q)) cur.push(q);
    else { if (cur.length > 1) pieces.push(cur); cur = []; }
  }
  if (cur.length > 1) pieces.push(cur);
}
for (let pts of pieces) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += pts[i].p.distanceTo(pts[i - 1].p);
  if (len < 0.015) continue;
  pts = rdp(pts, 0.0012);
  for (let it = 0; it < 2; it++) {
    const nx = [pts[0]];
    const m = pts.length - 1;
    for (let i = 0; i < m; i++) {
      const A = pts[i], B = pts[i + 1];
      nx.push({ p: A.p.clone().lerp(B.p, 0.25), n: A.n.clone().lerp(B.n, 0.25).normalize() });
      nx.push({ p: A.p.clone().lerp(B.p, 0.75), n: A.n.clone().lerp(B.n, 0.75).normalize() });
    }
    nx.push(pts[m]);
    pts = nx;
  }
  kept++;
  for (let i = 1; i < pts.length; i++) {
    const A = pts[i - 1].p.clone().addScaledVector(pts[i - 1].n, 0.0012);
    const B = pts[i].p.clone().addScaledVector(pts[i].n, 0.0012);
    out.push(A.x, A.y, A.z, B.x, B.y, B.z);
  }
}
// Отрезки — int16 в рамке фигуры (меньше файл): [minX,minY,minZ,scale] float32 + int16[].
const box = { min: [-0.6, -0.15, -0.4], size: 1.9 };
const head = new Float32Array([...box.min, box.size]);
const q = new Int16Array(out.length);
for (let i = 0; i < out.length; i++) if (out[i] < box.min[i % 3] || out[i] > box.min[i % 3] + box.size) throw new Error('линия вне рамки');
for (let i = 0; i < out.length; i++) q[i] = Math.round(((out[i] - box.min[i % 3]) / box.size) * 65535 - 32768);
fs.writeFileSync(`${OUT}/body-lines.bin`, Buffer.concat([Buffer.from(head.buffer), Buffer.from(q.buffer)]));
{ let hi = 0, mx = -9; for (let i = 1; i < out.length; i += 3) { if (out[i] > 1.8) hi++; mx = Math.max(mx, out[i]); } console.log('точек линий выше 1.8 м:', hi, 'макс', mx.toFixed(2)); }
console.log('линий', kept, 'отрезков', out.length / 6, 'файл', (16 + q.byteLength) / 1024 | 0, 'КБ');

// ---------- 5. Сетка ----------
const doc = new Document();
const buf = doc.createBuffer();
const prim = doc.createPrimitive()
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P).setBuffer(buf))
  .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(N).setBuffer(buf))
  .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(Float32Array.from(U)).setBuffer(buf))
  .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(I)).setBuffer(buf));
doc.createScene().addChild(doc.createNode('body').setMesh(doc.createMesh('body').addPrimitive(prim)));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(`${OUT}/body.glb`, doc);
console.log('сетка', fs.statSync(`${OUT}/body.glb`).size / 1024 | 0, 'КБ');
