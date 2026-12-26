// Готовит фигуру для приложения из human-muscle-rig (© Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0).
// Исходники: https://github.com/robin38n/human-muscle-rig/releases (архив распаковать в папку).
//   node scripts/body/build-body.mjs <папка релиза> [рабочая папка для кэша и отладки] [--from=mesh] [--out=файл.glb] [--rig]
// Результат — public/models/body.glb. --from=mesh берёт поверхность из кэша (шаги 1–3 не пересчитываются).
// --rig — та же фигура, но со скелетом, для анимации упражнений: public/models/body-rig.glb (рабочая папка нужна своя).
// Она собирается с разведёнными руками и чуть согнутыми ногами (lib/rig.mjs, BIND): так суставы меньше мнутся в движении.
// Посмотреть промежуточные сетки: node scripts/body/preview.mjs <рабочая папка>/stage6.glb <папка снимков> label front,back
//
// Исходная модель — сотня отдельных «скорлупок» мышц, которые заходят друг в друга. Отсюда рваные стыки.
// Здесь из них строится ОДНА сплошная гладкая поверхность, а мышцы становятся областями на ней:
//   1) поза покоя, только правая половина и середина (левая потом — зеркало: фигура симметрична);
//      кисть и стопа — готовые «кожаные» формы из облегчённой версии модели вместо костей;
//   2) пропорции (шире плечи, уже талия, толще конечности) и «накачка» мышц;
//   3) объёмная сетка → наружная поверхность без щелей (lib/sdf.mjs), сглаживание, упрощение;
//   4) каждой точке поверхности — ближайшая мышца; границы областей сглаживаются;
//   5) сетка разрезается по границам: у каждой вершины есть расстояние до ближайшей границы —
//      по нему приложение рисует линии прямо на поверхности, плавные при любом приближении;
//   6) кубики пресса, тени в складках, зеркало, запись public/models/body.glb.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { makeGrid, splatTriangles, floodExterior, closingField, sealHollow, marchingCubes } from './lib/sdf.mjs';
import { outerComponents, largestComponent, compact, relax, signedVolume, area, taubin, adjacency, vertexNormals, splitEdges } from './lib/mesh.mjs';
import { writeGlb, writeRigGlb } from './lib/glb.mjs';
import { Rig, BIND, deform } from './lib/rig.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const SRC = args[0];
const WORK = args[1] ?? path.join(os.tmpdir(), 'fitnes-body');
fs.mkdirSync(WORK, { recursive: true });
const T0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)} c]`, ...a);

// ---------- параметры ----------
const H = 0.0015; // шаг объёмной сетки, м
const R_BODY = 0.0035; // щели уже 7 мм запечатываются
const R_HAND = 0.0016; // на кистях и стопах — минимум (не меньше 0,87 шага сетки, иначе стенка «течёт»), чтобы пальцы не срослись
const SIMPLIFY_ERROR = 0.0006; // допуск упрощения, м

const meta = JSON.parse(fs.readFileSync(path.join(SRC, 'human-muscle-rig.json'), 'utf8'));
const CELLS = meta.palette.cells;
const byCell = new Map(meta.structures.map((s) => [s.cell, s]));
for (const p of meta.patches) if (!byCell.has(p.cell)) byCell.set(p.cell, meta.structures.find((s) => s.id === p.covering));

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

// ---------- 1. Исходные скорлупки ----------
/** Убираются: вместо них кисть и стопа из облегчённой модели. */
const REMOVED = new Set(['hand_bones', 'foot_bones', 'thenar_muscles', 'adductor_pollicis', 'hypothenar_muscles', 'interossei_hand', 'lumbricals_hand',
  'abductor_hallucis', 'flexor_digitorum_brevis', 'little_toe_muscles', 'flexor_hallucis_brevis', 'adductor_hallucis', 'extensor_hallucis_brevis',
  'interossei_foot', 'long_plantar_ligament', 'flexor_retinaculum']);
const SHELLS = new Set(['hand', 'foot']);

async function loadSource() {
  const P = [], N = [], C = [], J = [], W = [], I = [];
  let joints = null;
  const take = async (file, keep) => {
    const doc = await io.read(path.join(SRC, file));
    const names = doc.getRoot().listSkins()[0].listJoints().map((j) => j.getName());
    if (!joints) joints = names; else if (names.join() !== joints.join()) throw new Error('у моделей разные скелеты');
    for (const prim of doc.getRoot().listMeshes()[0].listPrimitives()) {
      const a = (s) => prim.getAttribute(s).getArray();
      const p = a('POSITION'), n = a('NORMAL'), u = a('TEXCOORD_0'), j = a('JOINTS_0'), w = a('WEIGHTS_0'), idx = prim.getIndices().getArray();
      const map = new Int32Array(p.length / 3).fill(-1);
      for (let t = 0; t < idx.length; t += 3) {
        const s = byCell.get(Math.floor(u[idx[t] * 2] * CELLS));
        if (!s || !keep(s)) continue;
        for (let q = 0; q < 3; q++) {
          const v = idx[t + q];
          if (map[v] < 0) {
            map[v] = P.length / 3;
            P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); N.push(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]);
            C.push(Math.floor(u[v * 2] * CELLS));
            for (let k = 0; k < 4; k++) { J.push(j[v * 4 + k]); W.push(w[v * 4 + k]); }
          }
          I.push(map[v]);
        }
      }
    }
  };
  await take('human-muscle-rig.glb', (s) => s.side !== 'left' && !REMOVED.has(s.base));
  await take('human-muscle-rig.lite.glb', (s) => s.side === 'right' && SHELLS.has(s.base));
  // Кисть и стопа — открытые «перчатки»: отверстие у запястья и лодыжки закрывается крышкой, иначе форма пустая внутри.
  for (const st of meta.structures) {
    if (!SHELLS.has(st.base) || st.side !== 'right') continue;
    const id = new Map(), rep = (v) => { const k = `${Math.round(P[v * 3] * 1e5)},${Math.round(P[v * 3 + 1] * 1e5)},${Math.round(P[v * 3 + 2] * 1e5)}`; if (!id.has(k)) id.set(k, v); return id.get(k); };
    const edges = new Map();
    for (let t = 0; t < I.length; t += 3) {
      if (C[I[t]] !== st.cell) continue;
      for (let e = 0; e < 3; e++) {
        const x = rep(I[t + e]), y = rep(I[t + (e + 1) % 3]);
        if (x === y) continue;
        const k = x < y ? x + ':' + y : y + ':' + x;
        const rec = edges.get(k) ?? edges.set(k, { n: 0, x, y }).get(k);
        rec.n++; rec.x = x; rec.y = y;
      }
    }
    const open = [...edges.values()].filter((e) => e.n === 1);
    // связные петли края
    const par = new Map(), find = (v) => { while (par.get(v) !== v) { par.set(v, par.get(par.get(v))); v = par.get(v); } return v; };
    for (const e of open) { for (const v of [e.x, e.y]) if (!par.has(v)) par.set(v, v); }
    for (const e of open) par.set(find(e.x), find(e.y));
    const loops = new Map();
    for (const e of open) { const r = find(e.x); (loops.get(r) ?? loops.set(r, []).get(r)).push(e); }
    for (const loop of loops.values()) {
      const c = [0, 0, 0];
      for (const e of loop) for (let k = 0; k < 3; k++) c[k] += (P[e.x * 3 + k] + P[e.y * 3 + k]) / 2 / loop.length;
      const v = P.length / 3;
      P.push(...c); N.push(0, 0, 0); C.push(st.cell);
      for (let k = 0; k < 4; k++) { J.push(J[loop[0].x * 4 + k]); W.push(W[loop[0].x * 4 + k]); }
      for (const e of loop) I.push(e.y, e.x, v);
      console.log('крышка', st.id, 'рёбер', loop.length);
    }
  }
  return { P: Float32Array.from(P), N: Float32Array.from(N), C: Int32Array.from(C), J, W, I: Uint32Array.from(I), joints };
}

const src = await loadSource();
const { P, N, C, J, W, joints } = src;
let { I } = src;
const endFade = new Float32Array(P.length / 3).fill(1);
{
  // Всё, что заходит в кисть и стопу дальше сустава, убирается: там «кожаная» форма.
  // А накачка к запястью и лодыжке плавно сходит на нет, чтобы сухожилия не торчали из-под «кожи».
  const jpos = Object.fromEntries(meta.joints.map((j) => [j.name, j.position]));
  const cuts = [['hand', 'forearm_r', 'hand_r', /^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb)/], ['foot', 'shin_r', 'foot_r', /^(thigh|shin|foot|toes)/]].map(([base, ja, jb, re]) => {
    const o = jpos[jb], d = [0, 1, 2].map((k) => jpos[jb][k] - jpos[ja][k]), l = Math.hypot(...d);
    const t = (v) => ((P[v * 3] - o[0]) * d[0] + (P[v * 3 + 1] - o[1]) * d[1] + (P[v * 3 + 2] - o[2]) * d[2]) / l;
    let tmin = Infinity;
    for (let v = 0; v < P.length / 3; v++) if (byCell.get(C[v]).base === base) tmin = Math.min(tmin, t(v));
    const w = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (re.test(joints[J[v * 4 + k]])) s += W[v * 4 + k]; return s; };
    log('край формы', base, 'на', (tmin * 1000).toFixed(0), 'мм от сустава');
    return { t, tmin, w };
  });
  const keep = [];
  for (let t = 0; t < I.length; t += 3) {
    const s = byCell.get(C[I[t]]);
    let drop = false;
    if (s.layer !== 'shell') for (const c of cuts) {
      const tt = (c.t(I[t]) + c.t(I[t + 1]) + c.t(I[t + 2])) / 3, ww = (c.w(I[t]) + c.w(I[t + 1]) + c.w(I[t + 2])) / 3;
      if (ww > 0.5 && tt > 0.004) drop = true;
    }
    if (!drop) keep.push(I[t], I[t + 1], I[t + 2]);
  }
  I = Uint32Array.from(keep);
  for (let v = 0; v < P.length / 3; v++) for (const c of cuts) if (c.w(v) > 0.5) endFade[v] = Math.min(endFade[v], Math.max(0, Math.min(1, (c.tmin - c.t(v)) / 0.05)));
}
const nV = P.length / 3, nT = I.length / 3;
const structOf = (v) => byCell.get(C[v]);
log('исходник: вершин', nV, 'треугольников', nT);

const jw = (i, re) => { let s = 0; for (let k = 0; k < 4; k++) if (re.test(joints[J[i * 4 + k]])) s += W[i * 4 + k]; return s; };
const ARM = /^(upper_arm|forearm|radius|ulna|hand|wrist|thumb|index|middle|ring|little)/;
const LEG = /^(thigh|shin|foot|toe)/;

// --- сглаживание каждой скорлупки (убирает гранёность исходника) ---
const weld = new Int32Array(nV);
{
  const m = new Map();
  for (let i = 0; i < nV; i++) {
    const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}:${C[i]}`;
    if (!m.has(k)) m.set(k, i);
    weld[i] = m.get(k);
  }
}
{
  const nbr = new Map(), edgeUse = new Map();
  for (let t = 0; t < nT; t++) for (let e = 0; e < 3; e++) {
    const a = weld[I[t * 3 + e]], b = weld[I[t * 3 + (e + 1) % 3]];
    if (a === b) continue;
    (nbr.get(a) ?? nbr.set(a, new Set()).get(a)).add(b);
    (nbr.get(b) ?? nbr.set(b, new Set()).get(b)).add(a);
    const k = a < b ? a * nV + b : b * nV + a;
    edgeUse.set(k, (edgeUse.get(k) ?? 0) + 1);
  }
  const fixed = new Set();
  for (const [k, c] of edgeUse) if (c === 1) { fixed.add(Math.floor(k / nV)); fixed.add(k % nV); }
  const reps = [...nbr.keys()].filter((r) => structOf(r).layer !== 'bones' && !fixed.has(r));
  const pass = (lambda) => {
    const next = new Float32Array(reps.length * 3);
    reps.forEach((r, q) => {
      let x = 0, y = 0, z = 0, c = 0;
      for (const n of nbr.get(r)) { x += P[n * 3]; y += P[n * 3 + 1]; z += P[n * 3 + 2]; c++; }
      next[q * 3] = P[r * 3] + lambda * (x / c - P[r * 3]); next[q * 3 + 1] = P[r * 3 + 1] + lambda * (y / c - P[r * 3 + 1]); next[q * 3 + 2] = P[r * 3 + 2] + lambda * (z / c - P[r * 3 + 2]);
    });
    reps.forEach((r, q) => { P[r * 3] = next[q * 3]; P[r * 3 + 1] = next[q * 3 + 1]; P[r * 3 + 2] = next[q * 3 + 2]; });
  };
  for (let it = 0; it < 6; it++) { pass(0.5); pass(-0.53); }
  for (let i = 0; i < nV; i++) if (weld[i] !== i) P.set(P.subarray(weld[i] * 3, weld[i] * 3 + 3), i * 3);
}

function recomputeNormals() {
  const acc = new Float32Array(nV * 3);
  for (let t = 0; t < nT; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let q = 0; q < 3; q++) { const r = weld[I[t * 3 + q]] * 3; acc[r] += nx; acc[r + 1] += ny; acc[r + 2] += nz; }
  }
  for (let i = 0; i < nV; i++) {
    const r = weld[i] * 3;
    let x = acc[r], y = acc[r + 1], z = acc[r + 2];
    const l = Math.hypot(x, y, z) || 1;
    x /= l; y /= l; z /= l;
    // Сторону задаёт исходная нормаль (у части скорлупок порядок вершин обратный).
    if (x * N[i * 3] + y * N[i * 3 + 1] + z * N[i * 3 + 2] < 0) { x = -x; y = -y; z = -z; }
    N[i * 3] = x; N[i * 3 + 1] = y; N[i * 3 + 2] = z;
  }
}
recomputeNormals();

// --- пропорции: общая плавная деформация (одна для всего, стыки не расходятся) ---
const jp = Object.fromEntries(meta.joints.map((j) => [j.name, new THREE.Vector3(...j.position)]));
const gauss = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
const LIMBS = [ // [веса суставов, начало, конец, во сколько раз толще]
  [/^upper_arm/, 'upper_arm', 'forearm', 1.3],
  [/^(forearm|radius)/, 'forearm', 'hand', 1.16],
  [/^thigh/, 'thigh', 'shin', 1.2],
  [/^shin/, 'shin', 'foot', 1.13],
];
{
  const v = new THREE.Vector3(), c = new THREE.Vector3(), seg = new THREE.Line3(), d = new THREE.Vector3();
  for (let i = 0; i < nV; i++) {
    v.fromArray(P, i * 3);
    const side = v.x < 0 ? '_r' : '_l';
    const arm = Math.min(1, jw(i, ARM)), leg = Math.min(1, jw(i, LEG)), scap = jw(i, /^(scapula|clavicle)/);
    const torso = Math.max(0, 1 - arm - leg);
    d.set(0, 0, 0);
    // туловище: шире грудь и плечи, уже талия
    const sx = 0.12 * gauss(v.y, 1.31, 0.13) - 0.09 * gauss(v.y, 0.99, 0.15);
    const sz = 0.09 * gauss(v.y, 1.28, 0.11) - 0.06 * gauss(v.y, 1.0, 0.13);
    d.x += torso * v.x * sx;
    d.z += torso * (v.z - 0.07) * sz;
    // руки целиком — в стороны, вслед за плечами
    d.x += Math.sign(v.x) * 0.03 * Math.min(1, arm + 0.5 * scap * torso);
    // конечности толще — от оси кости; у суставов не утолщаем, плечо у дельты оставляем
    for (const [re, a, b, k] of LIMBS) {
      const w = jw(i, re);
      if (!w) continue;
      seg.set(jp[a + side], jp[b + side]);
      const t = seg.closestPointToPointParameter(v, true);
      seg.at(t, c);
      const mid = a === 'upper_arm' ? Math.min(1, 0.75 + Math.sin(Math.PI * t)) * (t > 0.85 ? (1 - t) / 0.15 : 1) : Math.sin(Math.PI * t) ** 0.8;
      d.addScaledVector(c.subVectors(v, c), w * (k - 1) * mid);
    }
    P[i * 3] += d.x; P[i * 3 + 1] += d.y; P[i * 3 + 2] += d.z;
  }
}
recomputeNormals();

// --- «накачка»: каждая мышца толще вдоль своей нормали (скорлупки потом всё равно сливаются в одну поверхность) ---
const PUMP = 0.009; // метры при множителе 1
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
const DEEP = new Set(['transversus_abdominis', 'internal_oblique', 'psoas_major', 'iliacus', 'pelvic_floor', 'deep_spinal_muscles', 'quadratus_lumborum',
  'subscapularis', 'pectoralis_minor', 'vastus_intermedius', 'gluteus_minimus', 'piriformis', 'deep_hip_rotators', 'tibialis_posterior',
  'flexor_digitorum_profundus', 'supinator', 'adductor_brevis', 'larynx', 'intercostals', 'linea_alba']);
const P0 = P.slice();
for (let i = 0; i < nV; i++) {
  const s = structOf(i);
  if (s.layer === 'bones' || (s.layer === 'shell' && !('rig' in opt && s.base === 'hand'))) continue;
  // у фигуры со скелетом пальцы чуть толще, иначе на грифе между ними щели
  const d = s.layer === 'shell' ? 0.0008 + 0.0012 * Math.min(1, jw(i, /^(index|middle|ring|little|thumb)_0[123]/)) : PUMP * (PART[s.base] ?? (DEEP.has(s.base) ? 0.1 : 0.45)) * endFade[i];
  P[i * 3] += N[i * 3] * d; P[i * 3 + 1] += N[i * 3 + 1] * d; P[i * 3 + 2] += N[i * 3 + 2] * d;
}
recomputeNormals();
log('скорлупки готовы');

// ---------- 1б. Поза сборки фигуры со скелетом ----------
let skeleton = null;
if ('rig' in opt) {
  const rig = new Rig(meta), bind = rig.world(rig.solve(BIND)), mats = rig.skin(bind);
  const map = joints.map((n) => rig.index.get(n));
  for (let k = 0; k < J.length; k++) J[k] = map[J[k]];
  P.set(deform(P, J, W, mats)); P0.set(deform(P0, J, W, mats)); N.set(deform(N, J, W, mats, true));
  skeleton = { rig, bind };
  // Описание скелета для расчёта поз (scripts/moves): суставы с осями и пределами, правила плеча, точки касания.
  const { joints: list, drivers, anchors } = meta;
  const pick = Object.fromEntries(['palm_r', 'palm_l', 'heel_r', 'heel_l', 'ball_r', 'ball_l'].map((k) => [k, { ...anchors[k], region: undefined }]));
  fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'rig.json'), JSON.stringify({ attribution: meta.attribution, joints: list.map(({ path: _, ...j }) => j), drivers, anchors: pick }));
  log('скорлупки поставлены в позу сборки');
}

/**
 * Впадины, которые у живого человека затянуты кожей: отрезок a–b, вокруг него поверхность закрывается большим шаром R (м).
 * Только для фигуры со скелетом (координаты — в позе сборки): её рассматривают вблизи и в движении.
 * calm — там же дополнительно разгладить: [радиус полной силы, где сходит на нет, сила 0…1].
 */
const at = (name, dx = 0, dy = 0, dz = 0) => { const p = new THREE.Vector3().setFromMatrixPosition(skeleton.bind[skeleton.rig.index.get(name)]); return [p.x + dx, p.y + dy, p.z + dz]; };
const HOLLOWS = skeleton ? [
  { a: [-0.15, 1.262, 0.078], r0: 0.035, r1: 0.085, R: 0.022, calm: [0.04, 0.09, 1] }, // подмышка
  { a: [-0.15, 1.2, 0.08], b: [-0.13, 1.1, 0.09], r0: 0.02, r1: 0.06, R: 0.01, calm: [0.03, 0.08, 0.8] }, // бок под подмышкой
  { a: at('hand_r'), r0: 0.025, r1: 0.06, R: 0.01, calm: [0.03, 0.07, 0.8] }, // запястье
  { a: at('foot_r', 0.007, 0.027, 0.01), r0: 0.045, r1: 0.09, R: 0.012, calm: [0.05, 0.1, 0.8] }, // лодыжка
  { a: [-0.055, 1.365, 0.085], b: [-0.02, 1.43, 0.09], r0: 0.045, r1: 0.085, R: 0.016, calm: [0.045, 0.08, 1] }, // шея сбоку и над ключицей
  { a: [0, 1.35, 0.13], b: [0, 1.43, 0.12], r0: 0.03, r1: 0.06, R: 0.016, calm: [0.035, 0.06, 1] }, // горло
  { a: [0, 1.11, 0.2], b: [0, 1.33, 0.15], r0: 0.03, r1: 0.07, R: 0.016, calm: [0.035, 0.075, 1] }, // грудина
  { a: at('forearm_r'), r0: 0.03, r1: 0.08, R: 0.007, calm: [0.03, 0.07, 0.5] }, { a: at('shin_r'), r0: 0.05, r1: 0.11, R: 0.007, calm: [0.05, 0.1, 0.5] }, // локоть и колено
] : [];

// ---------- 2. Наружная поверхность ----------
const cacheFile = path.join(WORK, 'surface.bin');
let surf;
if (opt.from && fs.existsSync(cacheFile)) {
  const buf = fs.readFileSync(cacheFile);
  const nv = buf.readUInt32LE(0), ni = buf.readUInt32LE(4);
  surf = { positions: new Float32Array(buf.buffer.slice(buf.byteOffset + 8, buf.byteOffset + 8 + nv * 12)), indices: new Uint32Array(buf.buffer.slice(buf.byteOffset + 8 + nv * 12, buf.byteOffset + 8 + nv * 12 + ni * 4)) };
  log('поверхность из кэша: вершин', nv, 'треугольников', ni / 3);
} else {
  const BAND = R_BODY + 2.5 * H, NEAR = Math.max(R_BODY, ...HOLLOWS.map((h) => h.R)) + 2.5 * H;
  // треугольники: свои и отражённые (тело симметрично: правая половина + середина + их зеркало)
  const tris = [], flags = [];
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < nT; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const f = structOf(I[t * 3]).layer === 'shell' && SHELLS.has(structOf(I[t * 3]).base) ? 1 : 0;
    const moved = Math.hypot(P[a] - P0[a], P[a + 1] - P0[a + 1], P[a + 2] - P0[a + 2]);
    const steps = Math.ceil(moved / 0.004);
    for (let st = 0; st <= steps; st++) {
      const k = steps ? st / steps : 1, q = [];
      for (const v of [a, b, c]) for (let j = 0; j < 3; j++) q.push(P0[v + j] + (P[v + j] - P0[v + j]) * k);
      const x0 = Math.min(q[0], q[3], q[6]), x1 = Math.max(q[0], q[3], q[6]);
      if (x0 < NEAR) { tris.push(...q); flags.push(f); }
      if (x1 > -NEAR) { tris.push(-q[0], q[1], q[2], -q[3], q[4], q[5], -q[6], q[7], q[8]); flags.push(f); }
    }
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) { const val = k === 0 ? -Math.abs(P[q]) : P[q + k]; min[k] = Math.min(min[k], val); max[k] = Math.max(max[k], val); }
  }
  const pad = BAND + 3 * H;
  const grid = makeGrid(min.map((v) => v - pad), max.map((v) => v + pad), H);
  log(`сетка ${grid.nx}×${grid.ny}×${grid.nz} = ${(grid.n / 1e6).toFixed(0)} млн узлов, треугольников ${flags.length}`);
  const D = new Float32Array(grid.n).fill(BAND * BAND), F = new Uint8Array(grid.n);
  splatTriangles(grid, D, F, Float32Array.from(tris), Uint8Array.from(flags), BAND);
  log('расстояния посчитаны');
  const R = [R_BODY, R_HAND];
  const E = floodExterior(grid, D, F, R);
  log('наружная область найдена');
  const { G, samples } = closingField(grid, D, F, E, R, 2.5 * H);
  log('поле поверхности готово, опорных точек', samples);
  for (const z of HOLLOWS) sealHollow(grid, G, E, tris, { ...z, extra: 2.5 * H });
  if (HOLLOWS.length) log('впадины затянуты:', HOLLOWS.length);
  const mc = marchingCubes(grid, G);
  log('шагающие кубики: вершин', mc.positions.length / 3, 'треугольников', mc.indices.length / 3);
  if (signedVolume(mc.positions, mc.indices) < 0) for (let t = 0; t < mc.indices.length; t += 3) { const x = mc.indices[t + 1]; mc.indices[t + 1] = mc.indices[t + 2]; mc.indices[t + 2] = x; }
  const lc = outerComponents(mc.positions, mc.indices, 5e-6);
  log('кусков', lc.list.length, '— крупные:', JSON.stringify(lc.list.slice(0, 8)));
  surf = compact(mc.positions, lc.indices);
  taubin(surf.positions, surf.indices, Number(opt.smooth ?? 45));
  log('сглажено; объём половины', (signedVolume(surf.positions, surf.indices) * 1000).toFixed(1), 'л, площадь', area(surf.positions, surf.indices).toFixed(3), 'м²');
  const head = Buffer.alloc(8);
  head.writeUInt32LE(surf.positions.length / 3, 0); head.writeUInt32LE(surf.indices.length, 4);
  fs.writeFileSync(cacheFile, Buffer.concat([head, Buffer.from(surf.positions.buffer, surf.positions.byteOffset, surf.positions.byteLength), Buffer.from(surf.indices.buffer, surf.indices.byteOffset, surf.indices.byteLength)]));
}

if (skeleton) {
  // оторванные крошки и внутренние пузыри не нужны; шею, грудину, подмышку и запястья разгладить
  const lc = largestComponent(surf.positions.length / 3, surf.indices), c = compact(surf.positions, lc.indices);
  surf = { positions: c.positions, indices: c.indices };
  const Q = surf.positions, mask = new Float32Array(Q.length / 3);
  const line = new THREE.Line3(), p = new THREE.Vector3(), c2 = new THREE.Vector3();
  for (const { a, b = a, calm: [r0, r1, power] } of HOLLOWS) {
    line.set(new THREE.Vector3(...a), new THREE.Vector3(...b));
    for (let v = 0; v < mask.length; v++) {
      const d = line.closestPointToPoint(p.fromArray(Q, v * 3), true, c2).distanceTo(p), k = Math.min(1, Math.max(0, (r1 - d) / (r1 - r0)));
      if (k) mask[v] = Math.max(mask[v], power * k * k * (3 - 2 * k));
    }
  }
  relax(Q, surf.indices, mask, Number(opt.calm ?? 60));
  log('лишних кусков убрано', lc.parts - 1, '— треугольников', lc.dropped);
}

// Плавные нормали для фигуры со скелетом: берутся с подробной поверхности, ещё раз сглаженной, — грани упрощённой сетки не видны.
let denseNormal = null;
if (skeleton) {
  const Q = surf.positions.slice(), cell = 0.003, hash = new Map(), hk = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  const wrist = at('hand_r'), ankle = at('foot_r'), soft = new Float32Array(Q.length / 3);
  for (let v = 0; v < soft.length; v++) { const x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2]; soft[v] = Math.min(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]) < 0.2 && z > wrist[2] ? 0.35 : 1, y < ankle[1] ? 0.35 : 1); }
  relax(Q, surf.indices, soft, Number(opt.normalsmooth ?? 26));
  const DN = vertexNormals(Q, surf.indices), DP = surf.positions, c = (v) => Math.floor(v / cell);
  for (let v = 0; v < DP.length / 3; v++) { const k = hk(c(DP[v * 3]), c(DP[v * 3 + 1]), c(DP[v * 3 + 2])); (hash.get(k) ?? hash.set(k, []).get(k)).push(v); }
  denseNormal = (x, y, z, own) => { // среднее ближайших точек с той же стороны поверхности
    let nx = 0, ny = 0, nz = 0;
    for (let i = c(x) - 1; i <= c(x) + 1; i++) for (let j = c(y) - 1; j <= c(y) + 1; j++) for (let k = c(z) - 1; k <= c(z) + 1; k++) for (const v of hash.get(hk(i, j, k)) ?? []) {
      const d2 = (DP[v * 3] - x) ** 2 + (DP[v * 3 + 1] - y) ** 2 + (DP[v * 3 + 2] - z) ** 2;
      if (d2 > 9e-6 || DN[v * 3] * own[0] + DN[v * 3 + 1] * own[1] + DN[v * 3 + 2] * own[2] < 0) continue;
      const w = Math.exp(-d2 / 2.5e-6);
      nx += w * DN[v * 3]; ny += w * DN[v * 3 + 1]; nz += w * DN[v * 3 + 2];
    }
    const l = Math.hypot(nx, ny, nz);
    return l > 1e-6 ? [nx / l, ny / l, nz / l] : null;
  };
  log('плавные нормали готовы');
}

// ---------- 3. Упрощение ----------
{
  const [idx, err] = MeshoptSimplifier.simplify(surf.indices, surf.positions, 3, Number(opt.tris ?? 120000) * 3, SIMPLIFY_ERROR, ['ErrorAbsolute', 'RegularizeLight']);
  const c = compact(surf.positions, idx);
  surf = { positions: c.positions, indices: c.indices };
  let onPlane = 0;
  for (let v = 0; v < surf.positions.length / 3; v++) if (surf.positions[v * 3] === 0) onPlane++;
  log('упрощено: вершин', surf.positions.length / 3, 'треугольников', surf.indices.length / 3, 'ошибка', (err * 1000).toFixed(3), 'мм; на плоскости симметрии', onPlane);
}
await writeGlb(io, path.join(WORK, 'stage3.glb'), { position: surf.positions, indices: surf.indices });
log('готово: отладочная сетка', path.join(WORK, 'stage3.glb'));

// ---------- 4. Мышцы — области на поверхности ----------
const CAP = skeleton ? 0.035 : 0.02; // дальше 2 см от мышцы поверхность ей не принадлежит (у затянутых впадин — дальше 3,5)
const SP = surf.positions, SI = surf.indices, nS = SP.length / 3;
const BONE_CELL = meta.structures.find((s) => s.base === 'ribs' && s.side !== 'left').cell;
const NO_LABEL = new Set(['linea_alba']); // прямые мышцы живота сходятся прямо на средней линии
const groups = new Map();
for (let t = 0; t < I.length; t += 3) {
  const s = structOf(I[t]);
  if (NO_LABEL.has(s.base)) continue;
  const bone = s.layer === 'bones' && s.base !== 'patella';
  const key = bone ? 'bone' : s.id;
  let g = groups.get(key);
  if (!g) {
    const m = s.mirror ? meta.structures.find((x) => x.id === s.mirror) : s;
    g = {
      id: key, base: bone ? 'bone' : s.base, cell: bone ? BONE_CELL : s.cell, mirrorCell: bone ? BONE_CELL : m.cell, sided: !bone && s.side === 'right',
      bias: bone ? -0.0015 : s.layer === 'shell' && s.base !== 'head' ? 0.003 : DEEP.has(s.base) ? -0.003 : 0, tris: [],
    };
    groups.set(key, g);
  }
  for (let q = 0; q < 3; q++) { const v = I[t + q] * 3; g.tris.push(P[v], P[v + 1], P[v + 2]); }
}
const labels = [...groups.values()];
const phi = labels.map(() => new Float32Array(nS).fill(-CAP));
{
  const pt = new THREE.Vector3(), hit = {};
  labels.forEach((g, li) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(g.tris), 3));
    const bvh = new MeshBVH(geo);
    geo.computeBoundingBox();
    const bb = geo.boundingBox.clone().expandByScalar(CAP), f = phi[li];
    for (let v = 0; v < nS; v++) {
      pt.set(SP[v * 3], SP[v * 3 + 1], SP[v * 3 + 2]);
      if (!bb.containsPoint(pt)) continue;
      const r = bvh.closestPointToPoint(pt, hit, 0, CAP);
      if (r) f[v] = Math.max(-CAP, -r.distance + g.bias);
    }
    g.tris = null;
  });
}
log('расстояния до', labels.length, 'структур посчитаны');
const adj = adjacency(nS, SI);
{
  // сглаживание полей по поверхности: границы областей становятся плавными
  const tmp = new Float32Array(nS), IT = Number(opt.phismooth ?? 12);
  for (const f of phi) {
    let any = false;
    for (let v = 0; v < nS; v++) if (f[v] > -CAP) { any = true; break; }
    if (!any) continue;
    for (let it = 0; it < IT; it++) {
      for (let v = 0; v < nS; v++) {
        let s = 0;
        const a = adj.start[v], b = adj.start[v + 1];
        for (let q = a; q < b; q++) s += f[adj.nbr[q]];
        tmp[v] = b > a ? 0.5 * f[v] + 0.5 * s / (b - a) : f[v];
      }
      f.set(tmp);
    }
  }
}
const lab = new Int32Array(nS);
for (let v = 0; v < nS; v++) { let best = 0, bv = -Infinity; for (let l = 0; l < labels.length; l++) if (phi[l][v] > bv) { bv = phi[l][v]; best = l; } lab[v] = best; }
const vArea = new Float32Array(nS);
for (let t = 0; t < SI.length; t += 3) {
  const a = SI[t] * 3, b = SI[t + 1] * 3, c = SI[t + 2] * 3;
  const ux = SP[b] - SP[a], uy = SP[b + 1] - SP[a + 1], uz = SP[b + 2] - SP[a + 2], vx = SP[c] - SP[a], vy = SP[c + 1] - SP[a + 1], vz = SP[c + 2] - SP[a + 2];
  const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 6;
  vArea[SI[t]] += ar; vArea[SI[t + 1]] += ar; vArea[SI[t + 2]] += ar;
}
{
  // мелкие островки отдаются соседям
  const MIN_ISLAND = Number(opt.island ?? (skeleton ? 5 : 1.5)) * 1e-4; // м²
  for (let pass = 0; pass < 8; pass++) {
    const comp = new Int32Array(nS).fill(-1), info = [];
    for (let v0 = 0; v0 < nS; v0++) {
      if (comp[v0] >= 0) continue;
      const id = info.length, stack = [v0], rec = { area: 0, verts: [], lab: lab[v0] };
      comp[v0] = id;
      while (stack.length) {
        const v = stack.pop();
        rec.area += vArea[v]; rec.verts.push(v);
        for (let q = adj.start[v]; q < adj.start[v + 1]; q++) { const n = adj.nbr[q]; if (comp[n] < 0 && lab[n] === rec.lab) { comp[n] = id; stack.push(n); } }
      }
      info.push(rec);
    }
    let changed = 0;
    for (const rec of info) {
      if (rec.area >= MIN_ISLAND) continue;
      const votes = new Map();
      for (const v of rec.verts) for (let q = adj.start[v]; q < adj.start[v + 1]; q++) { const l = lab[adj.nbr[q]]; if (l !== rec.lab) votes.set(l, (votes.get(l) ?? 0) + 1); }
      let best = -1, bn = 0;
      for (const [l, n] of votes) if (n > bn) { bn = n; best = l; }
      if (best < 0) continue;
      for (const v of rec.verts) lab[v] = best;
      changed++;
    }
    if (!changed) break;
    log('островков убрано', changed);
  }
}
{
  // Выравнивание границ: каждая точка «голосует» вместе с окрестностью (по настоящему расстоянию, а не по сетке),
  // и область выбирается заново. Граница ведёт себя как натянутая нить: дрожь и ступеньки сетки исчезают.
  const SIGMA = Number(opt.sigma ?? 0.006), RAD = 2.5 * SIGMA, STEPS = Number(opt.tension ?? 3);
  const SN = vertexNormals(SP, SI);
  const hk = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512), cellOf = (v, j) => Math.floor(SP[v * 3 + j] / RAD);
  const hash = new Map();
  for (let v = 0; v < nS; v++) { const k = hk(cellOf(v, 0), cellOf(v, 1), cellOf(v, 2)); (hash.get(k) ?? hash.set(k, []).get(k)).push(v); }
  const nStart = new Uint32Array(nS + 1), nIdx = [], nW = [];
  for (let v = 0; v < nS; v++) {
    const cx = cellOf(v, 0), cy = cellOf(v, 1), cz = cellOf(v, 2), px = SP[v * 3], py = SP[v * 3 + 1], pz = SP[v * 3 + 2];
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (let z = cz - 1; z <= cz + 1; z++) {
      const list = hash.get(hk(x, y, z));
      if (!list) continue;
      for (const w of list) {
        const dx = SP[w * 3] - px, dy = SP[w * 3 + 1] - py, dz = SP[w * 3 + 2] - pz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > RAD * RAD || SN[v * 3] * SN[w * 3] + SN[v * 3 + 1] * SN[w * 3 + 1] + SN[v * 3 + 2] * SN[w * 3 + 2] < 0.2) continue;
        nIdx.push(w); nW.push(vArea[w] * Math.exp(-d2 / (2 * SIGMA * SIGMA)));
      }
    }
    nStart[v + 1] = nIdx.length;
  }
  log('окрестности: в среднем соседей', (nIdx.length / nS).toFixed(0));
  const acc = new Float64Array(labels.length), next = new Int32Array(nS);
  for (let step = 0; step <= STEPS; step++) {
    const last = step === STEPS;
    if (last) for (const f of phi) f.fill(0);
    let moved = 0;
    for (let v = 0; v < nS; v++) {
      const touched = [];
      let total = 0;
      for (let q = nStart[v]; q < nStart[v + 1]; q++) { const l = lab[nIdx[q]]; if (acc[l] === 0) touched.push(l); acc[l] += nW[q]; total += nW[q]; }
      let best = lab[v], bv = acc[best];
      for (const l of touched) if (acc[l] > bv) { bv = acc[l]; best = l; }
      if (last) for (const l of touched) phi[l][v] = acc[l] / total;
      for (const l of touched) acc[l] = 0;
      next[v] = best;
      if (best !== lab[v]) moved++;
    }
    lab.set(next);
    log('выравнивание границ, шаг', step + 1, '— вершин сменило область:', moved);
  }
  // после этого phi — размытая принадлежность; по ней же ставятся точки разреза
}
{
  const ar = new Float64Array(labels.length);
  for (let v = 0; v < nS; v++) ar[lab[v]] += vArea[v];
  const list = labels.map((g, l) => [g.id, ar[l] * 1e4]).sort((a, b) => b[1] - a[1]);
  log('видно структур:', list.filter((x) => x[1] > 0).length, 'из', labels.length);
  fs.writeFileSync(path.join(WORK, 'areas.txt'), list.map(([id, a]) => `${a.toFixed(1).padStart(8)} см²  ${id}`).join('\n'));
}

// Кубики пресса: прямая мышца живота делится на четыре части плавными дугами.
const RECTUS = labels.findIndex((g) => g.base === 'rectus_abdominis');
const absS = new Float32Array(nS), sub = new Uint8Array(nS);
let absThr = [];
{
  let y0 = Infinity, y1 = -Infinity;
  for (let v = 0; v < nS; v++) if (lab[v] === RECTUS) { y0 = Math.min(y0, SP[v * 3 + 1]); y1 = Math.max(y1, SP[v * 3 + 1]); }
  absThr = (opt.abs ?? '0.47,0.645,0.81').split(',').map((k) => y0 + (y1 - y0) * Number(k));
  for (let v = 0; v < nS; v++) {
    if (lab[v] !== RECTUS) continue;
    absS[v] = SP[v * 3 + 1] + 0.16 * (Math.abs(SP[v * 3]) - 0.035); // перемычки слегка провисают к середине
    sub[v] = absS[v] < absThr[0] ? 0 : absS[v] < absThr[1] ? 1 : absS[v] < absThr[2] ? 2 : 3;
  }
  log('пресс: по высоте от', y0.toFixed(3), 'до', y1.toFixed(3));
}

// ---------- 5. Разрез по границам и расстояние до границы ----------
const key2 = (v) => lab[v] * 4 + sub[v];
const cutT = (a, b) => { // доля пути от a к b, где проходит граница
  let t = 0.5;
  if (lab[a] === lab[b]) { const thr = absThr[Math.min(sub[a], sub[b])]; t = (thr - absS[a]) / (absS[b] - absS[a]); }
  else { const fa = phi[lab[a]][a] - phi[lab[b]][a], fb = phi[lab[a]][b] - phi[lab[b]][b]; if (fa - fb > 1e-9) t = fa / (fa - fb); }
  return Math.min(0.98, Math.max(0.02, t));
};
const pos = Array.from(SP); // уникальные точки: исходные вершины, потом точки разреза
const cutId = new Map();
const cutPoint = (a, b) => {
  const k = a < b ? a * nS + b : b * nS + a;
  let id = cutId.get(k);
  if (id === undefined) {
    const t = cutT(a, b);
    id = pos.length / 3;
    for (let j = 0; j < 3; j++) pos.push(SP[a * 3 + j] + (SP[b * 3 + j] - SP[a * 3 + j]) * t);
    cutId.set(k, id);
    cutInfo.set(id, { a, b, t });
  }
  return id;
};
const cutInfo = new Map(), centres = [];
const oTri = [], oLab = [], segs = []; // треугольники по точкам, метка каждого, отрезки границ
const emit = (a, b, c, l) => { oTri.push(a, b, c); oLab.push(l); };
for (let t = 0; t < SI.length; t += 3) {
  const v = [SI[t], SI[t + 1], SI[t + 2]], k = v.map(key2);
  if (k[0] === k[1] && k[1] === k[2]) { emit(v[0], v[1], v[2], k[0]); continue; }
  if (k[0] !== k[1] && k[1] !== k[2] && k[0] !== k[2]) {
    const m = [cutPoint(v[0], v[1]), cutPoint(v[1], v[2]), cutPoint(v[2], v[0])], c = pos.length / 3;
    for (let j = 0; j < 3; j++) pos.push((pos[m[0] * 3 + j] + pos[m[1] * 3 + j] + pos[m[2] * 3 + j]) / 3);
    centres.push([c, m[0], m[1], m[2]]);
    for (let e = 0; e < 3; e++) { // вершина e, прилегающие точки разреза m[e] (к следующей) и m[e+2] (к предыдущей)
      emit(v[e], m[e], c, k[e]); emit(v[e], c, m[(e + 2) % 3], k[e]);
      segs.push(m[e], c);
    }
    continue;
  }
  const e = k[1] === k[2] ? 0 : k[0] === k[2] ? 1 : 2; // одиночная вершина
  const a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3], mab = cutPoint(a, b), mca = cutPoint(c, a);
  emit(a, mab, mca, k[e]);
  const kb = k[(e + 1) % 3];
  const d1 = Math.hypot(pos[mab * 3] - pos[c * 3], pos[mab * 3 + 1] - pos[c * 3 + 1], pos[mab * 3 + 2] - pos[c * 3 + 2]);
  const d2 = Math.hypot(pos[mca * 3] - pos[b * 3], pos[mca * 3 + 1] - pos[b * 3 + 1], pos[mca * 3 + 2] - pos[b * 3 + 2]);
  if (d1 < d2) { emit(mab, b, c, kb); emit(mab, c, mca, kb); } else { emit(mab, b, mca, kb); emit(b, c, mca, kb); }
  segs.push(mab, mca);
}
{
  // Разглаживание границ: каждая точка разреза скользит по своему ребру к середине между соседями по линии.
  const nb = new Map();
  const link = (a, b) => { (nb.get(a) ?? nb.set(a, []).get(a)).push(b); };
  for (let q = 0; q < segs.length; q += 2) { link(segs[q], segs[q + 1]); link(segs[q + 1], segs[q]); }
  const IT = Number(opt.relax ?? 0);
  for (let it = 0; it < IT; it++) {
    for (const [id, c] of cutInfo) {
      const n = nb.get(id);
      if (!n || lab[c.a] === lab[c.b]) continue; // перемычки пресса и так ровные
      let tx, ty, tz;
      if (n.length === 2) { tx = (pos[n[0] * 3] + pos[n[1] * 3]) / 2; ty = (pos[n[0] * 3 + 1] + pos[n[1] * 3 + 1]) / 2; tz = (pos[n[0] * 3 + 2] + pos[n[1] * 3 + 2]) / 2; }
      else if (n.length === 1 && SP[c.a * 3] === 0 && SP[c.b * 3] === 0) { tx = 0; ty = pos[n[0] * 3 + 1]; tz = pos[n[0] * 3 + 2]; } // на средней линии сосед — своё же отражение
      else continue;
      const ax = SP[c.a * 3], ay = SP[c.a * 3 + 1], az = SP[c.a * 3 + 2], dx = SP[c.b * 3] - ax, dy = SP[c.b * 3 + 1] - ay, dz = SP[c.b * 3 + 2] - az;
      const want = Math.min(0.98, Math.max(0.02, ((tx - ax) * dx + (ty - ay) * dy + (tz - az) * dz) / (dx * dx + dy * dy + dz * dz)));
      c.t += 0.5 * (want - c.t);
      pos[id * 3] = ax + dx * c.t; pos[id * 3 + 1] = ay + dy * c.t; pos[id * 3 + 2] = az + dz * c.t;
    }
    for (const [c, m0, m1, m2] of centres) for (let j = 0; j < 3; j++) pos[c * 3 + j] = (pos[m0 * 3 + j] + pos[m1 * 3 + j] + pos[m2 * 3 + j]) / 3;
  }
}
// средняя линия тела — тоже граница там, где сходятся левая и правая мышцы
for (let t = 0; t < oTri.length; t += 3) {
  if (!labels[oLab[t / 3] >> 2].sided) continue;
  for (let e = 0; e < 3; e++) { const a = oTri[t + e], b = oTri[t + (e + 1) % 3]; if (pos[a * 3] === 0 && pos[b * 3] === 0) segs.push(a, b); }
}
{
  // Ребро между двумя точками разных линий (не вдоль линии) делится пополам — иначе оно само рисовалось бы линией.
  const n0 = pos.length / 3, onLine = new Uint8Array(n0), isSeg = new Set();
  for (let q = 0; q < segs.length; q += 2) { const a = segs[q], b = segs[q + 1]; onLine[a] = onLine[b] = 1; isSeg.add(a < b ? a * n0 + b : b * n0 + a); }
  const r = splitEdges(pos, oTri, (a, b) => a < n0 && b < n0 && onLine[a] && onLine[b] && !isSeg.has(a < b ? a * n0 + b : b * n0 + a), 1);
  const l2 = r.source.map((t) => oLab[t]);
  pos.length = 0; for (const x of r.positions) pos.push(x);
  oTri.length = 0; for (const x of r.indices) oTri.push(x);
  oLab.length = 0; for (const x of l2) oLab.push(x);
  log('лишних «мостиков» между линиями разделено', r.parents.length);
}
const nP = pos.length / 3;
log('разрезано: точек', nP, 'треугольников', oTri.length / 3, 'отрезков границ', segs.length / 2);

const EDGE_CAP = 0.012;
const edgeDist = new Float32Array(nP).fill(EDGE_CAP);
{
  const cell = EDGE_CAP, hash = new Map(), hk = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  for (let s = 0; s < segs.length; s += 2) {
    const a = segs[s] * 3, b = segs[s + 1] * 3;
    const lo = [0, 1, 2].map((j) => Math.floor((Math.min(pos[a + j], pos[b + j]) - EDGE_CAP) / cell)), hi = [0, 1, 2].map((j) => Math.floor((Math.max(pos[a + j], pos[b + j]) + EDGE_CAP) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = hk(x, y, z); (hash.get(k) ?? hash.set(k, []).get(k)).push(s); }
  }
  for (let v = 0; v < nP; v++) {
    const px = pos[v * 3], py = pos[v * 3 + 1], pz = pos[v * 3 + 2];
    const list = hash.get(hk(Math.floor(px / cell), Math.floor(py / cell), Math.floor(pz / cell)));
    if (!list) continue;
    let best = EDGE_CAP * EDGE_CAP;
    for (const s of list) {
      const a = segs[s] * 3, b = segs[s + 1] * 3;
      const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
      const l2 = dx * dx + dy * dy + dz * dz;
      let u = l2 > 0 ? ((px - pos[a]) * dx + (py - pos[a + 1]) * dy + (pz - pos[a + 2]) * dz) / l2 : 0;
      u = Math.min(1, Math.max(0, u));
      const ex = pos[a] + dx * u - px, ey = pos[a + 1] + dy * u - py, ez = pos[a + 2] + dz * u - pz, d2 = ex * ex + ey * ey + ez * ez;
      if (d2 < best) best = d2;
    }
    edgeDist[v] = Math.sqrt(best);
  }
}

// ---------- 6. Бороздки, тени, зеркало, запись ----------
const oI = Uint32Array.from(oTri);
let PP = Float32Array.from(pos);
let NN = vertexNormals(PP, oI);
{
  // лёгкие бороздки вдоль границ мышц (на прессе глубже): рельеф читается и без линий
  const rect = new Uint8Array(nP);
  for (let t = 0; t < oTri.length; t += 3) if (oLab[t / 3] >> 2 === RECTUS) { rect[oTri[t]] = rect[oTri[t + 1]] = rect[oTri[t + 2]] = 1; }
  const G = Number(opt.groove ?? 0.0009), GA = Number(opt.grooveabs ?? 0.0022), flat = NN, home = PP.slice();
  for (let v = 0; v < nP; v++) {
    const d = edgeDist[v];
    const g = rect[v] ? GA * Math.exp(-((d / 0.0045) ** 2)) : G * Math.exp(-((d / 0.003) ** 2));
    PP[v * 3] -= NN[v * 3] * g; PP[v * 3 + 1] -= NN[v * 3 + 1] * g; PP[v * 3 + 2] -= NN[v * 3 + 2] * g;
  }
  NN = vertexNormals(PP, oI);
  if (denseNormal) for (let v = 0; v < nP; v++) {
    const n = denseNormal(home[v * 3], home[v * 3 + 1], home[v * 3 + 2], flat.subarray(v * 3, v * 3 + 3));
    if (!n) continue;
    // плавная нормаль + наклон от бороздки
    for (let k = 0; k < 3; k++) n[k] += NN[v * 3 + k] - flat[v * 3 + k];
    if (PP[v * 3] === 0) n[0] = 0;
    const l = Math.hypot(...n);
    for (let k = 0; k < 3; k++) NN[v * 3 + k] = n[k] / l;
  }
}
const shade = new Float32Array(nP).fill(1);
{
  // затенение складок: сколько неба видно из каждой точки
  const full = new Float32Array(nP * 6), fi = new Uint32Array(oI.length * 2);
  for (let v = 0; v < nP; v++) { full.set([PP[v * 3], PP[v * 3 + 1], PP[v * 3 + 2]], v * 3); full.set([-PP[v * 3], PP[v * 3 + 1], PP[v * 3 + 2]], (nP + v) * 3); }
  for (let t = 0; t < oI.length; t += 3) { fi.set([oI[t], oI[t + 1], oI[t + 2]], t); fi.set([oI[t] + nP, oI[t + 2] + nP, oI[t + 1] + nP], oI.length + t); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(full, 3)); geo.setIndex(new THREE.BufferAttribute(fi, 1));
  const bvh = new MeshBVH(geo);
  const RAYS = 48, FAR = 0.1, dirs = [];
  for (let i = 0; i < RAYS; i++) { const u = (i + 0.5) / RAYS, r = Math.sqrt(u), th = i * 2.399963; dirs.push([r * Math.cos(th), r * Math.sin(th), Math.sqrt(1 - u)]); }
  const ray = new THREE.Ray(), n = new THREE.Vector3(), tx = new THREE.Vector3(), ty = new THREE.Vector3();
  for (let v = 0; v < nP; v++) {
    n.set(NN[v * 3], NN[v * 3 + 1], NN[v * 3 + 2]);
    tx.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); ty.crossVectors(n, tx);
    ray.origin.set(PP[v * 3], PP[v * 3 + 1], PP[v * 3 + 2]).addScaledVector(n, 0.0012);
    let occ = 0;
    for (const d of dirs) {
      ray.direction.set(0, 0, 0).addScaledVector(tx, d[0]).addScaledVector(ty, d[1]).addScaledVector(n, d[2]);
      const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, FAR);
      if (h) occ += 1 - h.distance / FAR;
    }
    shade[v] = 1 - occ / RAYS;
  }
  // лёгкое разглаживание теней по сетке
  const a2 = adjacency(nP, oI), tmp = new Float32Array(nP);
  for (let it = 0; it < 2; it++) {
    for (let v = 0; v < nP; v++) { let s = 0; const a = a2.start[v], b = a2.start[v + 1]; for (let q = a; q < b; q++) s += shade[a2.nbr[q]]; tmp[v] = b > a ? 0.5 * shade[v] + 0.5 * s / (b - a) : shade[v]; }
    shade.set(tmp);
  }
  let lo = 1, hi = 0;
  for (let v = 0; v < nP; v++) { lo = Math.min(lo, shade[v]); hi = Math.max(hi, shade[v]); }
  log('тени посчитаны: от', lo.toFixed(2), 'до', hi.toFixed(2));
}
// ---------- 7. Веса суставов (только --rig) ----------
let skinJ = null, skinW = null;
if (skeleton) {
  const names = skeleton.rig.joints.map((j) => j.name), nJ = names.length;
  const twin = names.map((n) => skeleton.rig.index.get(n.endsWith('_r') ? n.slice(0, -2) + '_l' : n.endsWith('_l') ? n.slice(0, -2) + '_r' : n));
  // ближайшая точка исходных мышц → её веса
  const w = new Float32Array(nP * nJ);
  {
    const use = Array.from(I), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(use);
    const bvh = new MeshBVH(geo, { indirect: true }), pt = new THREE.Vector3(), hit = {}, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), bc = new THREE.Vector3();
    let far = 0;
    for (let v = 0; v < nP; v++) {
      bvh.closestPointToPoint(pt.set(PP[v * 3], PP[v * 3 + 1], PP[v * 3 + 2]), hit);
      far = Math.max(far, hit.distance);
      const q = [0, 1, 2].map((e) => use[hit.faceIndex * 3 + e]);
      THREE.Triangle.getBarycoord(hit.point, a.fromArray(P, q[0] * 3), b.fromArray(P, q[1] * 3), c.fromArray(P, q[2] * 3), bc) ?? bc.set(1, 0, 0);
      q.forEach((s, e) => { const k = Math.max(0, bc.getComponent(e)); for (let i = 0; i < 4; i++) w[v * nJ + J[s * 4 + i]] += k * W[s * 4 + i]; });
    }
    log('веса взяты с исходных мышц; самая дальняя точка в', (far * 1000).toFixed(1), 'мм');
  }
  // Соседние мышцы тянутся за разными костями, а поверхность одна: веса размываются по поверхности.
  // На кистях и стопах размытие мелкое, иначе пальцы потянут друг друга.
  const fine = names.map((n) => /^(hand|index|middle|ring|little|thumb|toes)/.test(n));
  const sigma = new Float32Array(nP);
  for (let v = 0; v < nP; v++) { let h = 0; for (let j = 0; j < nJ; j++) if (fine[j]) h += w[v * nJ + j]; sigma[v] = 0.0022 + (Number(opt.skinsmooth ?? 0.010) - 0.0022) * (1 - Math.min(1, h)) ** 2; }
  const ar = new Float32Array(nP);
  for (let t = 0; t < oI.length; t += 3) {
    const a = oI[t] * 3, b = oI[t + 1] * 3, c = oI[t + 2] * 3;
    const ux = PP[b] - PP[a], uy = PP[b + 1] - PP[a + 1], uz = PP[b + 2] - PP[a + 2], vx = PP[c] - PP[a], vy = PP[c + 1] - PP[a + 1], vz = PP[c + 2] - PP[a + 2];
    const s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 6;
    ar[oI[t]] += s; ar[oI[t + 1]] += s; ar[oI[t + 2]] += s;
  }
  const smoothW = (scale) => {
    const src = w.slice();
    for (const [lo, hi] of [[0, 0.004], [0.004, 1]]) {
      const cell = lo ? 0.026 : 0.0105, hash = new Map(), hk = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
      for (let v = 0; v < nP; v++) for (const m of [1, -1]) { // вместе с отражённой половиной: на средней линии не должно быть складки
        const k = hk(Math.floor(PP[v * 3] * m / cell), Math.floor(PP[v * 3 + 1] / cell), Math.floor(PP[v * 3 + 2] / cell));
        (hash.get(k) ?? hash.set(k, []).get(k)).push(m > 0 ? v : -v - 1);
      }
      for (let v = 0; v < nP; v++) {
        const s = sigma[v] * scale;
        if (sigma[v] < lo || sigma[v] >= hi) continue;
        const R2 = Math.min(cell, 2.5 * s) ** 2, px = PP[v * 3], py = PP[v * 3 + 1], pz = PP[v * 3 + 2], cx = Math.floor(px / cell), cy = Math.floor(py / cell), cz = Math.floor(pz / cell);
        const acc = new Float64Array(nJ);
        let sum = 0;
        for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (let z = cz - 1; z <= cz + 1; z++) for (const e of hash.get(hk(x, y, z)) ?? []) {
          const u = e < 0 ? -e - 1 : e, m = e < 0 ? -1 : 1;
          const dx = PP[u * 3] * m - px, dy = PP[u * 3 + 1] - py, dz = PP[u * 3 + 2] - pz, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > R2 || NN[v * 3] * NN[u * 3] * m + NN[v * 3 + 1] * NN[u * 3 + 1] + NN[v * 3 + 2] * NN[u * 3 + 2] < 0.2) continue;
          const k = ar[u] * Math.exp(-d2 / (2 * s * s));
          sum += k;
          for (let j = 0; j < nJ; j++) { const q = src[u * nJ + j]; if (q) acc[m > 0 ? j : twin[j]] += k * q; }
        }
        if (sum) for (let j = 0; j < nJ; j++) w[v * nJ + j] = acc[j] / sum;
      }
    }
  };
  for (let it = 0; it < 3; it++) smoothW(1);
  // На средней линии пара «справа — слева» берётся или отбрасывается целиком: если из двух лопаток остаётся одна,
  // половины тела расходятся и вдоль позвоночника видна щель (до 12 мм при поднятых руках).
  const evenFour = (top, twin, w) => {
    const mids = top.filter((j) => twin[j] === j), pair = top.find((j) => twin[j] !== j);
    if (pair === undefined || top.slice(0, 4).every((j) => top.indexOf(twin[j]) < 4)) return top.slice(0, 4);
    return mids.length < 3 || 2 * w(pair) >= w(mids[2]) ? [...mids.slice(0, 2), pair, twin[pair]] : mids.slice(0, 4);
  };
  // четыре самых сильных сустава на вершину
  skinJ = new Uint8Array(nP * 4); skinW = new Float32Array(nP * 4);
  let lost = 0;
  for (let v = 0; v < nP; v++) {
    if (PP[v * 3] === 0) for (let j = 0; j < nJ; j++) if (twin[j] > j) { const m = (w[v * nJ + j] + w[v * nJ + twin[j]]) / 2; w[v * nJ + j] = w[v * nJ + twin[j]] = m; }
    const top = Array.from({ length: nJ }, (_, j) => j).filter((j) => w[v * nJ + j] > 1e-4).sort((x, y) => w[v * nJ + y] - w[v * nJ + x]);
    const four = PP[v * 3] === 0 ? evenFour(top, twin, (j) => w[v * nJ + j]) : top.slice(0, 4), sum = four.reduce((x, j) => x + w[v * nJ + j], 0);
    lost = Math.max(lost, 1 - sum);
    four.forEach((j, k) => { skinJ[v * 4 + k] = j; skinW[v * 4 + k] = w[v * nJ + j] / sum; });
  }
  skeleton.twin = twin;
  log('веса сглажены; больше всего отброшено', (lost * 100).toFixed(0), '%');
}
{
  // вершины: своя на каждую пару (точка, метка); вторая половина — зеркало
  const ROWS = meta.palette.rows ?? 8;
  const vid = new Map(), oP = [], oN = [], oU = [], oE = [], oIdx = [], oJ = [], oW = [];
  const vert = (p, l, mirror) => {
    const k = (p * 2048 + l) * 2 + (mirror ? 1 : 0);
    let id = vid.get(k);
    if (id === undefined) {
      id = oP.length / 3;
      const g = labels[l >> 2], sx = mirror ? -1 : 1;
      oP.push(PP[p * 3] * sx, PP[p * 3 + 1], PP[p * 3 + 2]); oN.push(NN[p * 3] * sx, NN[p * 3 + 1], NN[p * 3 + 2]);
      const sh = Math.min(1, Math.max(0, (shade[p] - 0.35) / 0.6));
      oU.push(((mirror ? g.mirrorCell : g.cell) + 0.5) / CELLS, (0.5 + sh * (ROWS - 1)) / ROWS);
      oE.push(edgeDist[p] / EDGE_CAP);
      if (skinJ) for (let k = 0; k < 4; k++) { oJ.push(mirror ? skeleton.twin[skinJ[p * 4 + k]] : skinJ[p * 4 + k]); oW.push(skinW[p * 4 + k]); }
      vid.set(k, id);
    }
    return id;
  };
  for (let t = 0; t < oTri.length; t += 3) {
    const l = oLab[t / 3];
    oIdx.push(vert(oTri[t], l, false), vert(oTri[t + 1], l, false), vert(oTri[t + 2], l, false));
    oIdx.push(vert(oTri[t], l, true), vert(oTri[t + 2], l, true), vert(oTri[t + 1], l, true));
  }
  const mesh = { position: Float32Array.from(oP), normal: Float32Array.from(oN), uv: Float32Array.from(oU), edge: Float32Array.from(oE), indices: Uint32Array.from(oIdx) };
  await writeGlb(io, path.join(WORK, 'stage6.glb'), mesh);
  const out = opt.out ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/models', skeleton ? 'body-rig.glb' : 'body.glb');
  if (skeleton) await writeRigGlb(io, out, { ...mesh, joints: Uint8Array.from(oJ), weights: Float32Array.from(oW) }, skeleton);
  else await writeGlb(io, out, mesh, true);
  log('готово:', out, (fs.statSync(out).size / 1048576).toFixed(2), 'МБ; вершин', oP.length / 3, 'треугольников', oIdx.length / 3);
}
