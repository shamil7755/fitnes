// Проверка готового движения по src/body/moves/<id>.json — так, как его играет приложение, с промежуточными кадрами:
//   node scripts/moves/lib/flow-check.mjs <id> [--floor=0.012] [--fast] [--from=с --to=с] [--each=кадров]
// Скольжение: на сколько мм съезжает точка кисти или стопы, пока она касается пола. Пол: что и насколько глубже 3 мм в него заходит.
// Тело сквозь тело: какие части входят друг в друга (в покое складки тоже есть — они не считаются). Равновесие: где центр тяжести, пока человек стоит на одних стопах.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { loadFigure, ROOT } from './figure.mjs';
import { turn } from './queue.mjs';
import { Body } from './body.mjs';

/** Кости в любой момент — как в stage.ts: между кадрами повороты и сдвиг меняются равномерно. */
export function player(fig, move) {
  const { rig } = fig, keys = new Int16Array(Uint8Array.from(Buffer.from(move.keys, 'base64')).buffer), n = move.joints.length, one = new THREE.Quaternion(), a = new THREE.Quaternion(), c = new THREE.Quaternion();
  const key = (i, k, q) => { const o = (i * n + k) * 4; return q.set(keys[o], keys[o + 1], keys[o + 2], keys[o + 3]).normalize(); };
  return (time) => {
    const q = rig.joints.map(() => new THREE.Quaternion()), put = (j, v) => { q[rig.index.get(j)].copy(v); if (j.endsWith('_r')) q[rig.index.get(j.slice(0, -1) + 'l')].set(v.x, -v.y, -v.z, v.w); };
    const x = (((time % move.duration) + move.duration) % move.duration) * move.fps, i = Math.min(move.count - 1, Math.floor(x + 1e-9)), j = (i + 1) % move.count, f = Math.max(0, Math.min(1, x - i)), at = move.path ? move.path[i].map((v, k) => v + (move.path[j][k] - v) * f) : move.root;
    for (const [name, v] of Object.entries(move.still)) put(name, a.fromArray(v).normalize());
    move.joints.forEach((name, k) => put(name, key(i, k, a).slerp(key(j, k, c), f)));
    for (const s of rig.joints) if (s.ease) q[s.i].slerpQuaternions(one, q[s.ease.of], s.ease.share);
    return rig.world(q, new THREE.Vector3(...at));
  };
}

const PART = [[/^(hand|index|middle|ring|little|thumb)/, 'кисть'], [/^(forearm|radius)/, 'предплечье'], [/^upper_arm/, 'плечо'], [/^(foot|toes)/, 'стопа'], [/^shin/, 'голень'], [/^thigh/, 'бедро'], [/^(head|neck)/, 'голова'], [/^(scapula|clavicle)/, 'лопатка'], [/^(pelvis|spine_0[12])/, 'живот'], [/^spine/, 'грудь']];
/** Соседние части: складка между ними есть всегда, её видно только глазами. */
const NEAR = ['кисть предплечье', 'предплечье плечо', 'плечо верх плеча', 'верх плеча лопатка', 'верх плеча грудь', 'верх плеча голова', 'лопатка грудь', 'лопатка голова', 'лопатка живот', 'голова грудь', 'грудь живот', 'живот верх бедра', 'верх бедра бедро', 'бедро голень', 'голень стопа', 'верх бедра верх бедра', 'лопатка лопатка'];
/** Чья это вершина: { part: [номер части], names: [её имя], apart[a * n + b] — части не соседние }. */
export function owners(fig) {
  const { rig } = fig, rest = fig.pose({}).world, names = [], number = (n) => (names.includes(n) ? names.indexOf(n) : names.push(n) - 1), at = (n) => fig.joint(rest, n);
  const of = rig.joints.map((j) => { const [, p] = PART.find(([re]) => re.test(j.name)) ?? [0, 'живот'], s = /_(r|l)$/.exec(j.name)?.[1]; return { p, s: s && p !== 'лопатка' ? (s === 'r' ? ' справа' : ' слева') : '' }; });
  const upper = { бедро: ['thigh_', 'shin_', 0.42, 'верх бедра'], плечо: ['upper_arm_', 'forearm_', 0.45, 'верх плеча'] };
  const part = Uint8Array.from({ length: fig.count }, (_, v) => {
    let b = 0;
    for (let k = 1; k < 4; k++) if (fig.W[v * 4 + k] > fig.W[v * 4 + b]) b = k;
    const { p, s } = of[fig.J[v * 4 + b]], u = upper[p];
    if (!u) return number(p + s);
    const e = s === ' справа' ? 'r' : 'l', A = at(u[0] + e), d = at(u[1] + e).sub(A);
    return number((new THREE.Vector3(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(A).dot(d) / d.lengthSq() < u[2] ? u[3] : p) + s);
  });
  const root = (n) => n.replace(/ (справа|слева)$/, ''), side = (n) => /(справа|слева)$/.exec(n)?.[0], n = names.length, apart = new Uint8Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = root(names[a]), y = root(names[b]), same = !side(names[a]) || !side(names[b]) || side(names[a]) === side(names[b]) || x === y; apart[a * n + b] = a !== b && !(same && (NEAR.includes(`${x} ${y}`) || NEAR.includes(`${y} ${x}`))) ? 1 : 0; }
  return { part, names, apart, n };
}

/** Разложить по клеткам: cells(i) вызывает put(номер клетки) для каждой клетки, которую занимает i. → { start, items }. */
function bins(count, size, cells) {
  const start = new Int32Array(size + 1);
  for (let i = 0; i < count; i++) cells(i, (k) => { start[k + 1]++; });
  for (let k = 0; k < size; k++) start[k + 1] += start[k];
  const items = new Int32Array(start[size]), fill = start.slice();
  for (let i = 0; i < count; i++) cells(i, (k) => { items[fill[k]++] = i; });
  return { start, items };
}
/**
 * Вершины, которые оказались внутри чужой части тела: луч вдоль x от точки чуть над кожей пересекает поверхность нечётное число раз, а ближайшая кожа, под которой
 * лежит точка и которая смотрит ей навстречу, — у не соседней части. → [{ v, by, deep }] — чья это кожа и сколько до неё, м. Проверяется каждая every-я вершина.
 */
export function inside(fig, own, { P, N }, skip, every = 1) {
  const { index } = fig, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], out = [], C = 0.006, D = 0.012;
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < low[k]) low[k] = P[i]; if (P[i] > high[k]) high[k] = P[i]; }
  const ny = Math.ceil((high[1] - low[1]) / C) + 2, nz = Math.ceil((high[2] - low[2]) / C) + 2, cell = (v, k, c) => Math.floor((v - low[k]) / c);
  const grid = bins(index.length / 3, ny * nz, (t, put) => {
    const a = index[t * 3] * 3, b = index[t * 3 + 1] * 3, c = index[t * 3 + 2] * 3, i1 = cell(Math.max(P[a + 1], P[b + 1], P[c + 1]), 1, C), j1 = cell(Math.max(P[a + 2], P[b + 2], P[c + 2]), 2, C);
    for (let i = cell(Math.min(P[a + 1], P[b + 1], P[c + 1]), 1, C); i <= i1; i++) for (let j = cell(Math.min(P[a + 2], P[b + 2], P[c + 2]), 2, C); j <= j1; j++) put(i * nz + j);
  });
  const mx = Math.ceil((high[0] - low[0]) / D) + 2, my = Math.ceil((high[1] - low[1]) / D) + 2, mz = Math.ceil((high[2] - low[2]) / D) + 2;
  let points = null;
  const other = (v) => {
    points ??= bins(fig.count, mx * my * mz, (i, put) => put((cell(P[i * 3], 0, D) * my + cell(P[i * 3 + 1], 1, D)) * mz + cell(P[i * 3 + 2], 2, D)));
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], a = N[v * 3], b = N[v * 3 + 1], c = N[v * 3 + 2], ci = cell(x, 0, D), cj = cell(y, 1, D), ck = cell(z, 2, D);
    let best = Infinity, o1 = -1;
    for (let r = 0; r < 10 && best > ((r - 1) * D) ** 2; r++) for (let i = Math.max(0, ci - r); i <= Math.min(mx - 1, ci + r); i++) for (let j = Math.max(0, cj - r); j <= Math.min(my - 1, cj + r); j++) for (let k = Math.max(0, ck - r); k <= Math.min(mz - 1, ck + r); k++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) !== r) continue;
      const q = (i * my + j) * mz + k;
      for (let e = points.start[q]; e < points.start[q + 1]; e++) {
        const o = points.items[e] * 3, dx = P[o] - x, dy = P[o + 1] - y, dz = P[o + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d < best && a * N[o] + b * N[o + 1] + c * N[o + 2] < -0.2 && dx * N[o] + dy * N[o + 1] + dz * N[o + 2] > 0) { best = d; o1 = o / 3; }
      }
    }
    return o1 < 0 || !own.apart[own.part[v] * own.n + own.part[o1]] ? null : { by: own.names[own.part[o1]], deep: Math.sqrt(best) };
  };
  for (let v = 0; v < fig.count; v += every) {
    if (skip?.[v]) continue;
    const e = 0.0015, x = P[v * 3] + N[v * 3] * e, y = P[v * 3 + 1] + N[v * 3 + 1] * e + 1.37e-6, z = P[v * 3 + 2] + N[v * 3 + 2] * e + 2.11e-6, i = cell(y, 1, C), j = cell(z, 2, C);
    if (i < 0 || j < 0 || i >= ny || j >= nz) continue;
    let right = 0;
    for (let q = grid.start[i * nz + j]; q < grid.start[i * nz + j + 1]; q++) {
      const t = grid.items[q] * 3, a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3, ay = P[a + 1] - y, az = P[a + 2] - z, by = P[b + 1] - y, bz = P[b + 2] - z, cy = P[c + 1] - y, cz = P[c + 2] - z;
      const u = by * cz - bz * cy, w = cy * az - cz * ay, g = ay * bz - az * by;
      if ((u < 0 || w < 0 || g < 0) && (u > 0 || w > 0 || g > 0)) continue;
      const sum = u + w + g;
      if (sum && (u * P[a] + w * P[b] + g * P[c]) / sum > x) right++;
    }
    if (right % 2) { const found = other(v); if (found) out.push({ v, ...found }); }
  }
  return out;
}

export function check(fig, move, { floor = 0.012, fast = false, from = 0, to = move.duration, each = 0, log = console.log } = {}) {
  const at = player(fig, move), own = owners(fig), mm = (v) => (v * 1000).toFixed(1), mat = move.gear.find((g) => g.kind === 'mat'), top = (x, z) => (!mat || (Math.abs(x) < mat.width / 2 && Math.abs(z - mat.z) < mat.length / 2) ? floor : 0);
  // ---------- скольжение: 60 снимков в секунду, как на экране ----------
  const slip = {};
  for (const s of ['r', 'l']) for (const [name, re] of [['кисть', /^(hand|index|middle|ring|little|thumb)/], ['стопа', /^(foot|toes)/]]) {
    const part = fig.select(new RegExp(`${re.source}\\w*_${s}$`), undefined, 0.97), n = part.ids.length, down = new Float32Array(n * 2).fill(NaN), best = { d: 0 };
    for (let t = from; t < to + (to - from >= move.duration ? 0.5 : 0); t += 1 / 60) {
      const { P } = fig.surface(at(t), part);
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        if (y > top(x, z) + 0.0006) { down[i * 2] = NaN; continue; }
        if (Number.isNaN(down[i * 2])) { down[i * 2] = x; down[i * 2 + 1] = z; continue; }
        const d = Math.hypot(x - down[i * 2], z - down[i * 2 + 1]);
        if (d > best.d) Object.assign(best, { d, t });
      }
    }
    slip[`${name} ${s === 'r' ? 'справа' : 'слева'}`] = best;
  }
  log(`скольжение, мм: ${Object.entries(slip).map(([k, b]) => `${k} ${mm(b.d)}${b.d > 0.0005 ? ` (${(b.t % move.duration).toFixed(2)} с)` : ''}`).join(', ')}`);

  // ---------- пол, равновесие, тело сквозь тело — по кадрам ----------
  const low = new Map(), cross = new Map(), body = new Body(fig), lean = { d: -Infinity }, rest = fast ? null : new Set(inside(fig, own, fig.surface(fig.pose({}).world)).map((k) => k.v)), skip = rest && Uint8Array.from({ length: fig.count }, (_, v) => (rest.has(v) ? 1 : 0));
  const soles = fig.select(/^(foot|toes)/), hands = fig.select(/^(hand|index|middle|ring|little|thumb)/);
  for (let i = Math.round(from * move.fps); i < Math.min(move.count, Math.round(to * move.fps) + 1); i++) {
    const t = i / move.fps, world = at(t), S = fig.surface(world), { P } = S;
    for (let v = 0; v < fig.count; v++) { if (P[v * 3 + 1] > floor) continue; const d = top(P[v * 3], P[v * 3 + 2]) - P[v * 3 + 1]; if (d > 0.003) { const k = own.names[own.part[v]], was = low.get(k); if (!was || d > was.d) low.set(k, { d, t }); } }
    // стоит на стопах, кисти в воздухе: центр тяжести — между пяткой и носком
    const reach = (part) => { let a = Infinity, b = -Infinity, h = Infinity; for (const v of part.ids) { h = Math.min(h, P[v * 3 + 1]); if (P[v * 3 + 1] < floor + 0.004) { a = Math.min(a, P[v * 3 + 2]); b = Math.max(b, P[v * 3 + 2]); } } return [a, b, h]; }, [heel, toe] = reach(soles);
    if (reach(hands)[2] > floor + 0.01) { const z = body.com([], world).z, d = Math.max(heel - z, z - toe); if (d > lean.d) Object.assign(lean, { d, t }); }
    if (fast || i % (each || 4)) continue;
    const now = new Map();
    for (const { v, by, deep } of inside(fig, own, S, skip, 2)) { const k = [own.names[own.part[v]], by].sort().join(' × '), was = cross.get(k) ?? { n: 0, deep: 0, times: new Set() }; was.times.add(t.toFixed(1)); if (deep > was.deep) { was.deep = deep; was.t = t; was.p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]].map((x) => x.toFixed(2)).join(' '); } was.n++; cross.set(k, was); now.set(k, Math.max(now.get(k) ?? 0, deep)); }
    if (each) log(`${t.toFixed(2).padStart(6)} с  ${[...now].filter(([, d]) => d > 0.003).sort((a, b) => b[1] - a[1]).map(([k, d]) => `${k} ${(d * 1000).toFixed(0)}`).join(', ')}`);
  }
  log(low.size ? `ниже пола: ${[...low].sort((a, b) => b[1].d - a[1].d).map(([k, b]) => `${k} ${mm(b.d)} мм (${b.t.toFixed(2)} с)`).join(', ')}` : 'ниже пола больше чем на 3 мм ничего нет');
  if (lean.t !== undefined) log(`стоя на стопах центр тяжести ${lean.d < 0 ? `всегда внутри опоры, до края не меньше ${(-lean.d * 100).toFixed(1)} см` : `ВЫХОДИТ за опору на ${(lean.d * 100).toFixed(1)} см`} (${lean.t.toFixed(2)} с)`);
  if (!fast) for (const [k, c] of [...cross].sort((a, b) => b[1].deep - a[1].deep)) if (c.deep > 0.003) { const l = [...c.times]; log(`  ${mm(c.deep).padStart(5)} мм  ${k.padEnd(34)} ${c.t.toFixed(2)} с у ${c.p}; точек ${c.n}, кадров ${l.length}: ${l.slice(0, 14).join(' ')}${l.length > 14 ? ' …' : ''}`); }
  return { slip, low, cross };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), [id] = args.filter((a) => !a.startsWith('--'));
  await turn('count');
  const fig = await loadFigure(), move = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/body/moves', `${id}.json`), 'utf8'));
  check(fig, move, { floor: Number(opt.floor ?? 0.012), fast: 'fast' in opt, from: Number(opt.from ?? 0), to: Number(opt.to ?? move.duration), each: Number(opt.each ?? 0) });
}
