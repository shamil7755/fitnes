// Подвижность плеч и груди: круги прямыми руками, круги локтями с пальцами на плечах, предплечья и кисти на стене, шаг в дверной проём, буквы руками, хлопок, прямые удары.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах. Всё считается для правой руки, левая — отражение.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { SIDES, along, cm } from './body.mjs';
import { armTo, bones, wristOf } from './flow-limbs.mjs';
import { back, omit } from './boxing.mjs';
import { loop as closed } from './gait.mjs';
import { LONG, LOOSE, flatOn, onFeet, trunk } from './hamstretch.mjs';
import { openHand } from './hands.mjs';
import { curve } from './jumps-air.mjs';
import { minimize } from './solve.mjs';
import { ankles, hipHeight } from './stretch-pose.mjs';
import { Skin } from './stretch-touch.mjs';
import { table } from './yoga4.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'], PARTS = ['elbow', 'supination', 'hand', 'deviation', 'protraction', 'elevation'];
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

// ---------- рука в осях груди ----------
/** Поворот правого плеча в осях груди: u — от сустава к локтю, m — куда гнётся локоть. */
export function toward(b, u, m) {
  const fore = b.rig.joints[b.id('forearm_r')], basis = (d, a) => { const y = a.clone().addScaledVector(d, -a.dot(d)).normalize(); return new THREE.Matrix4().makeBasis(d, y, d.clone().cross(y)); }, dir = u.clone().normalize();
  return turnOf(basis(dir, dir.clone().cross(m)).multiply(basis(fore.offset.clone().normalize(), fore.dof[0][1]).invert()));
}
/** Направление плеча (от сустава к локтю), если оно повёрнуто как quat. */
const boneOf = (b, quat) => b.rig.joints[b.id('forearm_r')].offset.clone().normalize().applyQuaternion(quat);
/** Насколько плечо повёрнуто от висящей руки внутри лопатки, °: у 180 кожа плеча скручивается, поэтому держим запас. */
export const twistOf = (b, s = 'r') => { const q = b.fig.pose(b.angles(), b.shift).q[b.id('upper_arm_' + s)]; return deg(2 * Math.acos(Math.min(1, Math.abs(q.w)))); };

/**
 * Правая рука по кругу. keys — её положения по порядку: { quat — поворот плеча в осях груди, elbow, supination, hand, deviation, protraction, elevation, more: [ещё числа] }.
 * Между ними — плавная замкнутая кривая, а скорость плеча по всему кругу одинаковая. Возвращает put(f) (f — доля круга): ставит руку и отдаёт ещё числа; at(f) — куда смотрит плечо; when(i) — на какой доле круга положение i.
 */
export function wheel(b, keys) {
  const rows = keys.map((k) => [...k.quat.toArray(), ...PARTS.map((n) => k[n] ?? 0), ...(k.more ?? [])]), n = rows.length, dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2] + a[3] * c[3];
  rows.forEach((r, i) => { if ((i ? dot(r, rows[i - 1]) : r[3]) < 0) for (let k = 0; k < 4; k++) r[k] = -r[k]; });
  if (dot(rows[0], rows[n - 1]) < 0) throw new Error('за круг плечо провернулось вокруг себя');
  const quat = (r) => new THREE.Quaternion(r[0], r[1], r[2], r[3]).normalize(), way = rows.map((r, i) => boneOf(b, quat(r)).angleTo(boneOf(b, quat(rows[(i + 1) % n])))), full = way.reduce((a, v) => a + v, 0);
  let from = 0;
  const at = way.map((w) => { const x = from / full; from += w; return x; }), curves = rows[0].map((_, k) => closed(rows.map((r, i) => [at[i], r[k]]))), raw = (g) => curves.map((c) => c(g));
  const N = 720, long = [0];
  for (let i = 1, was = boneOf(b, quat(raw(0))); i <= N; i++) { const now = boneOf(b, quat(raw(i / N))); long.push(long[i - 1] + now.angleTo(was)); was = now; }
  const even = (f) => { const want = (((f % 1) + 1) % 1) * long[N]; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (long[m] > want) hi = m; else lo = m; } return (lo + (want - long[lo]) / Math.max(1e-12, long[hi] - long[lo])) / N; };
  return {
    put(f) { const r = raw(even(f)); b.arm.r = { ...b.arm.r, flexion: 0, abduction: 0, rotation: 0, fixed: undefined, quat: quat(r), ...Object.fromEntries(PARTS.map((k, i) => [k, r[4 + i]])) }; b.mirror('r', ['arm']); return r.slice(4 + PARTS.length); },
    at: (f) => boneOf(b, quat(raw(even(f)))),
    when: (i) => { const x = at[i] * N, k = Math.floor(x); return (long[k] + (long[k + 1] - long[k]) * (x - k)) / long[N]; },
  };
}

/**
 * То же движение, но вокруг своей оси рука поворачивается ровно, без рывков: направления и углы локтя и кисти остаются, а поворот плеча вокруг кости
 * раскладывается по всему кругу плавной волной. keys — как у wheel.
 */
export function calmRoll(b, keys, n = 36) {
  const ring = wheel(b, keys), bone = boneOf(b, new THREE.Quaternion()), rows = Array.from({ length: n + 1 }, (_, i) => { ring.put(i / n); const a = b.arm.r; return { ...a, quat: a.quat.clone() }; });
  const F = [rows[0].quat.clone()], roll = [0];
  for (let i = 1; i <= n; i++) {
    F.push(new THREE.Quaternion().setFromUnitVectors(boneOf(b, rows[i - 1].quat), boneOf(b, rows[i].quat)).multiply(F[i - 1]).normalize());
    const e = F[i].clone().invert().multiply(rows[i].quat);
    let a = 2 * Math.atan2(e.x * bone.x + e.y * bone.y + e.z * bone.z, e.w);
    while (a - roll[i - 1] > Math.PI) a -= 2 * Math.PI;
    while (a - roll[i - 1] < -Math.PI) a += 2 * Math.PI;
    roll.push(a);
  }
  const all = roll[n], own = roll.slice(0, n).map((r, i) => r - (all * i) / n), sum = (f) => own.reduce((s, r, i) => s + r * f((2 * Math.PI * i) / n), 0) / n, a0 = sum(() => 1), a1 = 2 * sum(Math.cos), b1 = 2 * sum(Math.sin);
  return rows.slice(0, n).map((r, i) => { const x = (2 * Math.PI * i) / n; return { ...r, quat: F[i].clone().multiply(new THREE.Quaternion().setFromAxisAngle(bone, (all * i) / n + a0 + a1 * Math.cos(x) + b1 * Math.sin(x))) }; });
}

// ---------- стоять ----------
/**
 * Стоять ровно на двух стопах. Когда руки уходят вперёд или назад, таз чуть отходит в другую сторону: share — какую долю их веса он уравновешивает.
 * Возвращает put(z): поставить таз и ноги под уже повёрнутый корпус (z — ещё сдвиг таза вперёд).
 */
export function standing(b, feet, { knee = 4, share = 0.5 } = {}, log) {
  const both = { r: feet, l: feet }, A = ankles(b, both);
  onFeet(b, both, A, { knee, z: b.arch(feet) });
  const z0 = b.hips().z, own = () => b.com().z - b.hips().z, c0 = own();
  log?.(`стоит: таз ${cm(b.hips().y)} см от пола, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  return (z = 0) => {
    const to = z0 + z - share * (own() - c0);
    for (let i = 0; i < 3; i++) { const h = b.hips(); b.shift.x -= h.x; b.shift.z += to - h.z; hipHeight(b, 'r', A.r, knee); }
    const leg = b.step('r', feet);
    b.mirror('r', ['leg']);
    return leg;
  };
}

// ---------- кончики пальцев на плече ----------
/** Сгибы пальцев, которые стоят на плече подушечками: base — у основания (на каждый палец), mid — в середине. */
const cupped = (base, mid = 34) => ({
  ...Object.fromEntries(FINGERS.flatMap((f, i) => [[f + '_01', { flexion: base[i], spread: [3, 0.6, -1.8, -4][i] }], [f + '_02', { flexion: mid }], [f + '_03', { flexion: mid * 0.55 }]])),
  thumb_01: { flexion: 2, abduction: 12, rotation: 6 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 },
});
/** Каждая k-я точка участка: чтобы подбор шёл быстро. */
const thin = (part, most) => { const k = Math.ceil(part.ids.length / most), ids = part.ids.map((_, i) => i).filter((i) => i % k === 0), take = (a, n) => { const o = new a.constructor(ids.length * n); ids.forEach((v, i) => { for (let e = 0; e < n; e++) o[i * n + e] = a[v * n + e]; }); return o; }; return { ids: ids.map((i) => part.ids[i]), P: take(part.P, 3), N: take(part.N, 3), J: take(part.J, 4), W: take(part.W, 4) }; };
/**
 * Кончики пальцев правой руки лежат на своём плече, а локоть описывает круг. keys — положения по порядку: { u — куда смотрит плечо в осях груди, m — куда согнут локоть, protraction, elevation }.
 * spots — где стоят пальцы: [локоть поднят, локоть опущен], от плечевого сустава стоящего человека, м: сгиб локтя не бесконечный, поэтому внизу пальцы стоят чуть ближе к груди.
 * Каждое из knots мест круга подбирается само по себе (откуда удобнее), потом соседние места сглаживаются. Возвращает wheel с пальцами: put(f) ставит обе руки.
 */
/** Замкнутая кривая через равные доли круга, сложенная из H волн: мелкая рябь пропадает. */
const waves = (v, H) => {
  const n = v.length, a0 = v.reduce((a, x) => a + x, 0) / n, c = Array.from({ length: H }, (_, h) => [Math.cos, Math.sin].map((g) => (2 / n) * v.reduce((a, x, i) => a + x * g((2 * Math.PI * (h + 1) * i) / n), 0)));
  return (f) => c.reduce((a, [p, q], h) => a + p * Math.cos(2 * Math.PI * (h + 1) * f) + q * Math.sin(2 * Math.PI * (h + 1) * f), a0);
};
const SOLVED = new Map(); // вращение вперёд и назад — один и тот же круг: второй раз не считаем
export function onShoulders(b, keys, { spots, knots = 24, wrist = 42, bend = 143 }, log) {
  const { fig } = b, n = keys.length, host = fig.select(/^(clavicle|scapula|upper_arm|spine_05|neck_01)(_ease\d)?(_r)?$/, (p) => p[0] < -0.04 && p[1] > 1.2, 0.5);
  const smooth = (get) => closed(keys.map((k, i) => [i / n, get(k)])), dir = ['x', 'y', 'z'].map((c) => smooth((k) => k.u[c])), into = ['x', 'y', 'z'].map((c) => smooth((k) => k.m[c])), girdle = ['protraction', 'elevation'].map((c) => smooth((k) => k[c] ?? 0));
  const S0 = fig.joint(b.rig.world(b.rig.joints.map(() => new THREE.Quaternion()), V(0, 0, 0)), 'upper_arm_r');
  const near = (o) => { const [x, y, z] = o.map((v, i) => v + S0.getComponent(i)); let best = Infinity, id = 0; for (let i = 0; i < host.ids.length; i++) { const v = host.ids[i] * 3, d = (fig.rest.P[v] - x) ** 2 + (fig.rest.P[v + 1] - y) ** 2 + (fig.rest.P[v + 2] - z) ** 2; if (d < best) { best = d; id = i; } } return id; };
  const [high, low] = spots.map(near), full = FINGERS.map((f) => b.patch('подушечка ' + f, new RegExp(`^${f}_03_r$`))), pads = full.map((p) => thin(p, 45)), rear = b.patch('ладонь и фаланги', /^(hand|index_0[12]|middle_0[12]|ring_0[12]|little_0[12]|thumb_0\d)_r$/), few = thin(rear, 130);
  const mid = (P) => { const c = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) c.add(V(P[i], P[i + 1], P[i + 2])); return c.multiplyScalar(3 / P.length); };
  const chestOf = () => turnOf(b.world()[b.id('spine_05')]), own = (w) => turnOf(w[b.id('spine_05')]).invert().multiply(turnOf(w[b.id('upper_arm_r')]));
  /** Одно место круга. from — начало { arm, fore }, link — среднее соседей (или нет). */
  const solve = (f, from, link, iters, rounds) => {
    const u = V(...dir.map((c) => c(f))).normalize(), chest = chestOf(), d = u.clone().applyQuaternion(chest), m = V(...into.map((c) => c(f))), side = m.addScaledVector(u, -m.dot(u)).normalize().applyQuaternion(chest), k = Math.min(1, Math.max(0, (u.y + 0.85) / 0.8));
    const calm = { protraction: girdle[0](f), elevation: girdle[1](f) };
    let fore = from?.fore ?? [45, 47, 49, 51], r = { error: 0 }, skin, slip = 0;
    if (from) b.arm.r = { ...from.arm, quat: from.arm.quat.clone(), ...calm }; else { Object.assign(b.arm.r, calm); b.aim('r', { u: d, m: side, bend, twist: 84 }); Object.assign(b.arm.r, { hand: wrist, deviation: 0 }); }
    for (let i = 0; i < rounds; i++) {
      b.fingers.r = cupped(fore);
      const S = fig.surface(b.world(), host), at = (id) => V(...S.P.subarray(id * 3, id * 3 + 3)), nor = (id) => V(...S.N.subarray(id * 3, id * 3 + 3)), spot = at(low).lerp(at(high), k), normal = nor(low).lerp(nor(high), k).normalize();
      skin = new Skin(S);
      r = b.reach('r', (h, e) => {
        b.fingers.r = cupped(e);
        const w = b.world(), P = pads.map((p) => fig.surface(w, p).P), c = mid(P[1]).sub(spot), gaps = P.map((q) => skin.low(q, 0.6)), way = h.elbow.clone().sub(h.shoulder).normalize(), bent = h.wrist.clone().sub(h.elbow), out = [];
        c.addScaledVector(normal, -c.dot(normal)); slip = c.length() * 100;
        bent.addScaledVector(way, -bent.dot(way)).normalize();
        out.push(gaps.map((g, j) => (g + 0.6) * [1, 1, 1, 0.7][j]), Math.min(0, skin.low(fig.surface(w, few).P, 1) + 1) * 0.7, c.toArray().map((v) => v * 90), along(way, d, 130), along(bent, side, link ? 3 : 7), (h.a.elbow - bend) * 0.12, (h.a.supination + 8) * 0.05, e.map((v) => (v - 47) * 0.05), e.slice(1).map((v, j) => (v - e[j] - 2) * 0.12));
        if (link) { const q = link.quat.clone().invert().multiply(own(w)); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); out.push([q.x, q.y, q.z].map((v) => v * 60), ['elbow', 'supination', 'hand', 'deviation'].map((p) => (h.a[p] - link[p]) * 0.16), e.map((v, j) => (v - link.fore[j]) * 0.13)); }
        return out;
      }, { extra: fore.map((v) => [v, 0, 88]), wrist, stiff: 1, iters, calm: 0.01, lim: { hand: [-10, 72], deviation: [-22, 26], elbow: [100, 147], supination: [-120, 6] } });
      fore = r.extra;
    }
    const w = b.world(), h = b.hand('r'), a = b.rebase('r');
    return { arm: { ...a, quat: a.quat.clone() }, fore, quat: own(w), error: r.error, text: () => `${full.map((p) => skin.low(fig.surface(w, p).P).toFixed(1)).join(' ')} мм, ладонь ${skin.low(fig.surface(w, rear).P).toFixed(0)}, от места ${slip.toFixed(1)} см, локоть мимо на ${deg(h.elbow.clone().sub(h.shoulder).normalize().angleTo(d)).toFixed(0)}°, поворот плеча ${twistOf(b).toFixed(0)}°, сгибы ${fore.map((v) => v.toFixed(0)).join(' ')}, ${b.text()}, ошибка ${r.error.toFixed(1)}` };
  };
  // три начала для каждого места: рука ещё не коснулась плеча, рука уже согнута и рука с прошлого места; из них собирается самый ровный круг
  const apart = (p, q) => { const t = 60 * Math.sin(p.quat.angleTo(q.quat) / 2); return t * t + ['elbow', 'supination', 'hand', 'deviation'].reduce((c, k) => c + (0.09 * (p.arm[k] - q.arm[k])) ** 2, 0) + p.fore.reduce((c, v, j) => c + (0.07 * (v - q.fore[j])) ** 2, 0); };
  const pick = [], known = JSON.stringify([keys, spots, knots]);
  let all = SOLVED.get(known) ?? [], least = Infinity;
  if (!all.length) for (let i = 0; i < knots; i++) {
    const own = [[8, 20], [42, 46]].map(([hand, e]) => { const g = solve(i / knots, null, null, 0, 0); return solve(i / knots, { arm: { ...g.arm, hand }, fore: [e, e, e, e] }, null, 22, 2); });
    if (i) own.push(solve(i / knots, pick[i - 1].reduce((x, y) => (y.error < x.error ? y : x)), null, 22, 2));
    pick.push(own);
  }
  for (const first of pick[0] ?? []) {
    let ways = [{ cost: first.error ** 2, list: [first] }];
    for (let i = 1; i < knots; i++) ways = pick[i].map((me) => ways.map((w) => ({ cost: w.cost + me.error ** 2 + 0.5 * apart(w.list.at(-1), me), list: [...w.list, me] })).reduce((x, y) => (y.cost < x.cost ? y : x)));
    for (const w of ways) { const cost = w.cost + 0.5 * apart(w.list.at(-1), first); if (cost < least) { least = cost; all = w.list; } }
  }
  if (!SOLVED.has(known)) for (let turn = 0; turn < 2; turn++) {
    all = all.map((me, i) => {
      const [p, q] = [all[(i + knots - 1) % knots], all[(i + 1) % knots]], half = (k) => (p.arm[k] + q.arm[k]) / 2, link = { quat: p.quat.clone().slerp(q.quat, 0.5), elbow: half('elbow'), supination: half('supination'), hand: half('hand'), deviation: half('deviation'), fore: me.fore.map((_, j) => (p.fore[j] + q.fore[j]) / 2) };
      const r = solve(i / knots, me, link, 10, 1);
      if (turn === 1 && i % 2 === 0) log?.(`  ${(i / knots * 100).toFixed(0)} % круга: пальцы до плеча ${r.text()}`);
      return r;
    });
  }
  SOLVED.set(known, all);
  // дальше круг записывается несколькими волнами: углы идут плавно, без скачков от места к месту
  const rows = all.map((r) => ({ q: r.arm.quat.toArray(), r }));
  rows.forEach((c, i) => { if (i && c.q.reduce((t, v, k) => t + v * rows[i - 1].q[k], 0) < 0) c.q = c.q.map((v) => -v); });
  const arc = [0, 1, 2, 3].map((k) => waves(rows.map((c) => c.q[k]), 4)), other = Object.fromEntries(PARTS.map((k) => [k, waves(all.map((r) => r.arm[k]), 3)])), bases = FINGERS.map((_, j) => waves(all.map((r) => r.fore[j]), 3));
  const ring = wheel(b, all.map((r, i) => { const f = i / knots; return { ...r.arm, quat: new THREE.Quaternion(...arc.map((c) => c(f))).normalize(), ...Object.fromEntries(PARTS.map((k) => [k, other[k](f)])), more: bases.map((c) => c(f)) }; }));
  // пальцы доводятся до кожи уже на готовом круге: сначала каждый сам, потом их сгибы тоже становятся волнами
  const M = 2 * knots, skin = () => new Skin(fig.surface(b.world(), host)), one = (K, i) => K.low(fig.surface(b.world(), full[i]).P);
  let bend1 = FINGERS.map((_, j) => (f) => ring.put(f)[j]);
  for (const [reach, step, keep, H] of [[30, 3, 0.004, 4], [12, 2, 0.02, 6]]) {
    const found = Array.from({ length: M }, (_, k) => {
      const f = k / M, e = bend1.map((c) => c(f));
      ring.put(f);
      const K = skin();
      return e.map((v, i) => {
        const cost = (x) => { b.fingers.r = cupped(e.map((w, j) => (j === i ? x : w))); const g = one(K, i) + 0.7; return Math.min(400, g * g) + keep * (x - v) ** 2; };
        let best = v, low = cost(v);
        for (let x = Math.max(2, v - reach); x <= Math.min(88, v + reach); x += step) { const c = cost(x); if (c < low) { low = c; best = x; } }
        for (let h = step / 2; h > 0.2; h /= 2) for (const x of [best - h, best + h]) { const c = cost(x); if (c < low) { low = c; best = x; } }
        return best;
      });
    });
    bend1 = FINGERS.map((_, j) => waves(found.map((r) => r[j]), H));
  }
  const put = (f) => { ring.put(f); b.fingers.r = b.fingers.l = cupped(bend1.map((c) => Math.max(0, c(((f % 1) + 1) % 1)))); };
  return { ...ring, put, check: () => { const K = skin(); return full.map((_, i) => one(K, i)); } };
}

/** Прямые кисти: пальцы вместе. */
export const longFingers = (b) => { for (const s of SIDES) b.fingers[s] = LONG; return b; };

// ---------- стена ----------
/** Чем рука лежит на стене: предплечье вместе с локтем и кисть. */
const forearm = (b) => b.patch('предплечье у стены', /^(forearm|radius|upper_arm)(_ease\d)?_r$/, (p) => p[1] < 1.12 && p[1] > 0.88), palmside = (b) => b.patch('кисть у стены', /^(hand|index|middle|ring|little|thumb)\w*_r$/);
/** Длины плеча и предплечья до запястья при таком сгибе локтя, м. */
export const arms = (b) => { const B = bones(b.fig, 'arm', 'r'); return { upper: B.a.length(), fore: B.c.length() }; };

/**
 * Правая рука, у которой заданы и запястье, и локоть: at(S) → { elbow, wrist, q } от места плечевого сустава (расстояния между ними — длины костей, см. arms).
 * Плечо и предплечье стоят под небольшим углом друг к другу, поэтому локоть доводится до места поворотом вокруг линии «плечо — запястье».
 */
export function armBy(b, at) {
  let turn = 0, r;
  for (let i = 0; i < 4; i++) {
    r = armTo(b, 'r', { p: (S) => at(S).wrist, q: at(b.joint('upper_arm_r')).q, pole: (S) => { const A = at(S); return A.elbow.clone().sub(S).applyAxisAngle(A.wrist.clone().sub(S).normalize(), turn); } });
    const A = at(r.S), d = A.wrist.clone().sub(r.S).normalize(), flat = (v) => v.sub(r.S).addScaledVector(d, -v.dot(d)), is = flat(b.joint('forearm_r')), want = flat(A.elbow.clone());
    turn += Math.atan2(is.clone().cross(want).dot(d), is.dot(want));
  }
  return { ...r, off: b.joint('forearm_r').distanceTo(at(r.S).elbow) * 1000 };
}

/**
 * Предплечье и кисть правой руки едут по стене z = 0, не отрываясь. n — в какую сторону от стены стоит человек: 1 — к +z (спиной к ней), −1 — лицом.
 * where(h, S, L, off) → { elbow, wrist, q }: S — плечевой сустав, off — [локоть, запястье] от стены, м. body(h, off) ставит тело; press — насколько вдавлены предплечье и кисть, м.
 * Расстояния до стены подбираются по коже на knots местах пути. Возвращает put(h) — поставить тело и обе руки.
 */
export function onWall(b, { n, body, where, press = [0.003, 0.001], knots = 10, start = [0.06, 0.026] }, log) {
  const N = V(0, 0, n), L = arms(b);
  // лопатка идёт за рукой, а тело — за лопаткой, поэтому в несколько проходов
  const set = (h, off, times = 1) => { let r; for (let i = 0; i < times; i++) { body(h, off); r = armBy(b, (S) => where(h, S, L, off)); } return r; };
  let was = [...start];
  const rows = table(knots, (h) => {
    let off = was, g;
    for (let i = 0; i < 8; i++) { set(h, off, 3); g = [b.gap(forearm(b), N, 0), b.gap(palmside(b), N, 0)]; off = off.map((v, k) => v - g[k] - press[k]); }
    was = off;
    return off;
  });
  const put = (h) => { const r = set(h, rows(h), 3); b.mirror('r', ['arm']); return r; };
  for (const h of [0, 0.25, 0.5, 0.75, 1]) { const r = put(h), h1 = b.hand('r'); log?.(`  путь ${h}: предплечье до стены ${(b.gap(forearm(b), N, 0) * 1000).toFixed(1)}, кисть ${(b.gap(palmside(b), N, 0) * 1000).toFixed(1)} мм, локоть ${h1.elbow.toArray().map(cm).join(' ')} (мимо ${r.off.toFixed(1)} мм), кисть ${h1.wrist.toArray().map(cm).join(' ')}, сгиб ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)}, плечо ${h1.shoulder.toArray().map(cm).join(' ')}, поворот плеча ${twistOf(b).toFixed(0)}°`); }
  return { put, off: rows };
}

/**
 * Встать спиной к стене z = 0: таз, лопатки и затылок касаются её, взгляд прямо. feet — стопы (Body.step), knee — сгиб колен, lumbar — сгиб двух нижних позвонков (поясница ближе к стене).
 * arms() ставит руки: от них зависит, где лопатки. Возвращает put(air) — поставить тело (air — вдох, 0…1).
 */
export function backToWall(b, { feet, knee, lumbar = 2, tilt = 0, arms: hold = () => {}, press = { hips: 0.004, back: 0.004, head: 0.002 } }, log) {
  const N = V(0, 0, 1), hips = b.patch('таз сзади', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), back = b.patch('верх спины', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.08), nape = b.patch('затылок', /^(head|neck)/, (p, n) => n[2] < -0.1);
  const A = ankles(b, { r: feet, l: feet });
  const shape = ([pitch, neck, z], air = 0) => { const s = [lumbar, lumbar, 0, -0.3 * air, -0.3 * air]; b.pitch = pitch; b.pelvis = { flexion: tilt }; b.spine = { flexion: s }; b.neck = { flexion: [neck, neck, -(pitch + tilt + 2 * lumbar - 0.6 * air + 2 * neck)] }; b.shift.z = z; };
  hold();
  const r = minimize([0, 0, 0.05], (x) => { shape(x); const w = b.world(); return [(b.gap(hips, N, 0, w) + press.hips) * 1000, (b.gap(back, N, 0, w) + press.back) * 1000, (b.gap(nape, N, 0, w) + press.head) * 1000]; }, [], { iters: 30, h: 1e-3 }), x = r.x;
  const legs = () => { b.shift.x = 0; for (let i = 0; i < 3; i++) hipHeight(b, 'r', A.r, knee); const l = b.step('r', feet); b.mirror('r', ['leg']); return l; };
  shape(x);
  const l = legs(), low = b.patch('поясница', /^spine/, (p, n) => n[2] < -0.2 && p[1] > 0.96 && p[1] < 1.08 && Math.abs(p[0]) < 0.03);
  log?.(`спиной к стене: наклон ${x[0].toFixed(1)}°, шея ${x[1].toFixed(1)}° на позвонок, ошибка ${Math.sqrt(r.cost).toFixed(2)}; поясница до стены ${(b.gap(low, N, 0) * 100).toFixed(1)} см, колено ${l.knee.toFixed(0)}°, таз ${cm(b.hips().y)}, центр тяжести ${cm(b.com().z)}, середина стопы ${cm(b.arch(feet))}`);
  return { put(air = 0) { shape(x, air); return legs(); }, gaps: () => [hips, back, nape].map((p) => b.gap(p, N, 0) * 1000) };
}

// ---------- растяжка груди у опоры ----------
const level = (v) => v.setY(0).normalize();
/**
 * Ладонь правой руки на боковой стене, рука почти прямая, корпус поворачивается от неё. T — корпус (см. trunk), behind — на сколько ° рука за линией плеч в самом сильном растяжении,
 * bend — сгиб локтя в нём, feet — { r, l }, knee — сгиб колен, fingers — куда смотрят пальцы на стене, pole — куда смотрит локоть.
 * Возвращает { put(u, air), wall: [x, z, высота] — ладонь на стене }.
 */
export function sidePalm(b, { T, behind, bend, feet, knee, fingers, pole, drop = 0.01 }, log) {
  const H = openHand(b.fig, { spread: 4 }), A = ankles(b, feet), B = bones(b.fig, 'arm', 'r'), z0 = b.arch(feet.l) - 0.02, W = V(-0.6, 1.38, -0.25);
  b.fingers.r = H.fingers; b.fingers.l = LOOSE;
  b.setArm('l', { flexion: 4, abduction: 6, elbow: 14, supination: -78 });
  b.aim('r', { u: V(-1, 0, -0.3), m: V(0, 0.8, 0.5), bend: 15, twist: 20 });
  const chest = () => level(V(0, 0, 1).transformDirection(b.world()[b.id('spine_05')]));
  const body = (u, air) => {
    trunk(b, T, u, air);
    for (let i = 0; i < 3; i++) { const h = b.hips(); b.shift.x -= h.x; b.shift.z += z0 - h.z; hipHeight(b, 'l', A.l, knee); }
    return SIDES.map((s) => b.step(s, feet[s]));
  };
  const put = (u, air = 0) => { const legs = body(u, air); let r; for (let i = 0; i < 3; i++) r = armTo(b, 'r', { ...flatOn(H, 'r', W.clone().setX(W.x - H.lift), V(1, 0, 0), fingers), pole }, { straight: 2 }); return { ...r, legs }; };
  for (let i = 0; i < 8; i++) {
    const { S } = put(1), f = chest(), side = V(-f.z, 0, f.x), a = rad(behind), y = S.y - drop, l = Math.sqrt(B.span(bend) ** 2 - drop ** 2);
    if (side.x > 0) side.negate();
    W.copy(S).addScaledVector(side, l * Math.cos(a)).addScaledVector(f, -l * Math.sin(a)).setY(y);
  }
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const r = put(u), h = b.hand('r'), f = chest(), way = level(h.elbow.clone().sub(h.shoulder));
    log?.(`  u ${u}: грудь повёрнута на ${deg(Math.atan2(f.x, f.z)).toFixed(0)}°, рука за линией плеч на ${deg(Math.asin(-way.dot(f))).toFixed(0)}°, локоть ${r.bend.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)}, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, поворот плеча ${twistOf(b).toFixed(0)}°, плечо ${h.shoulder.toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}, центр тяжести ${b.com().toArray().map(cm).join(' ')}, колени ${r.legs.map((l) => l.knee.toFixed(0)).join(' и ')}, не достают ${r.legs.map((l) => l.miss.toFixed(0)).join(' ')}`);
  }
  return { put, wall: [W.x - H.lift, W.z, W.y] };
}

/**
 * Предплечье правой руки стоит на косяке (плоскость z = 0, человек — со стороны минус z), а тело шагает мимо него вперёд. T — корпус (см. trunk), feet(u, step) → { r, l } — стопы,
 * hips(u) → [y, z] — таз; elbow — где локоть на косяке: [x, на сколько ниже плеча]. Таз сам отходит вбок ровно настолько, чтобы плечо доставало до локтя.
 * Возвращает put(u, step, air).
 */
export function atDoor(b, { T, feet, hips, elbow, lean = 2 }, log) {
  const H = openHand(b.fig, { spread: 4 }), L = arms(b), c = rad(lean), dir = V(-Math.sin(c), Math.cos(c), 0), E = V(elbow[0], 0, -0.045), flesh = b.patch('предплечье на косяке', /^(forearm|radius)(_ease\d)?_r$/), n = V(0, 0, -1);
  let deep = () => [E.z];
  b.fingers.r = H.fingers; b.fingers.l = LOOSE;
  b.setArm('l', { flexion: 2, abduction: 6, elbow: 14, supination: -78 });
  b.aim('r', { u: V(-1, 0, 0.1), m: V(0, 1, 0), bend: 90, twist: 0 });
  let x = 0;
  const wrist = () => E.clone().addScaledVector(dir, Math.sqrt(L.fore ** 2 - (E.z + H.lift) ** 2)).setZ(-H.lift), q = H.turn(V(0, 0, -1), dir);
  const put = (u, step = u, air = 0) => {
    let r, legs;
    E.z = deep(u)[0];
    for (let i = 0; i < 6; i++) {
      trunk(b, T, u, air);
      const [y, z] = hips(u);
      b.hipsAt(V(x, y, z));
      const f = feet(u, step);
      legs = SIDES.map((s) => b.step(s, f[s]));
      r = armBy(b, () => ({ elbow: E, wrist: wrist(), q }));
      const d = r.S.clone().sub(E); // по горизонтали плечо отходит от локтя вбок
      x += d.x > 0 ? Math.sqrt(Math.max(0, L.upper ** 2 - d.y ** 2 - d.z ** 2)) - d.x : 0;
    }
    return { ...r, legs };
  };
  for (let i = 0; i < 6; i++) { put(1); E.y = b.joint('upper_arm_r').y - elbow[1]; }
  // мышцы предплечья при повороте плеча перекатываются: локоть чуть отходит от стены или приближается к ней
  const rows = table(4, (u) => { let z = -0.045; for (let i = 0; i < 6; i++) { deep = () => [z]; for (let k = 0; k < 2; k++) put(u); z += b.gap(flesh, n, 0) + 0.003; } return [z]; });
  deep = rows;
  for (const [u, k] of [[0, 0], [0.5, 0.5], [1, 1]]) {
    for (let i = 0; i < 2; i++) put(u, k);
    const r = put(u, k), h = b.hand('r'), chest = level(V(0, 0, 1).transformDirection(b.world()[b.id('spine_05')])), way = level(h.elbow.clone().sub(h.shoulder));
    log?.(`  u ${u}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')} (мимо ${r.off.toFixed(1)} мм), рука за линией плеч на ${deg(Math.asin(-way.dot(chest))).toFixed(0)}°, предплечье до стены ${(b.gap(flesh, n, 0) * 1000).toFixed(1)}, кисть ${(b.gap(palmside(b), n, 0) * 1000).toFixed(1)} мм, таз x ${cm(x)}, колени ${r.legs.map((l) => l.knee.toFixed(0)).join(' и ')}, не достают ${r.legs.map((l) => l.miss.toFixed(0)).join(' ')}, центр тяжести ${b.com().toArray().map(cm).join(' ')}, поворот плеча ${twistOf(b).toFixed(0)}°`);
  }
  return put;
}

// ---------- руки по ключам ----------
/** Строка чисел из положения руки: поворот плеча, локоть, предплечье, кисть (fixed — её готовый поворот), лопатка. */
const rowOf = (a) => [...a.quat.toArray(), ...PARTS.map((n) => a[n] ?? 0), ...(a.fixed ? a.fixed.toArray() : [0, 0, 0, 1])];
/** Рука правой стороны плавно идёт через положения keys [[доля пути, рука], …]; возвращает put(k), k от 0 до 1. */
export function armPath(b, keys) {
  const rows = keys.map(([, a]) => rowOf(a)), x = keys.map(([k]) => k), n = rows.length;
  for (let i = 0; i < n; i++) for (const o of [0, 4 + PARTS.length]) { const p = i ? rows[i - 1] : null, r = rows[i], d = p ? [0, 1, 2, 3].reduce((s, k) => s + r[o + k] * p[o + k], 0) : r[o + 3]; if (d < 0) for (let k = 0; k < 4; k++) r[o + k] = -r[o + k]; }
  // наклоны в узлах — как у кривой без перелётов; на концах — ноль: рука там останавливается
  const line = rows[0].map((_, k) => curve(rows.map((r, i) => (i === 0 || i === n - 1 ? [x[i], r[k], (rows[i ? i : 1][k] - rows[i ? i - 1 : 0][k]) / (x[i ? i : 1] - x[i ? i - 1 : 0])] : [x[i], r[k], (rows[i + 1][k] - rows[i - 1][k]) / (x[i + 1] - x[i - 1])]))));
  return (k) => {
    const v = line.map((f) => f(k)), quat = new THREE.Quaternion(...v.slice(0, 4)).normalize(), fixed = new THREE.Quaternion(...v.slice(4 + PARTS.length)).normalize();
    b.arm.r = { ...b.arm.r, flexion: 0, abduction: 0, rotation: 0, quat, ...Object.fromEntries(PARTS.map((p, i) => [p, v[4 + i]])), hand: 0, deviation: 0, fixed: b.rig.compose(b.id('hand_r'), { flexion: v[4 + PARTS.indexOf('hand')], deviation: v[4 + PARTS.indexOf('deviation')] }).multiply(fixed) };
    b.mirror('r', ['arm']);
  };
}
/** Положение руки в осях груди для wheel и armPath: k — { u, m, … }. */
export const pose = (b, k) => ({ elbow: 8, supination: -82, hand: 0, deviation: 0, protraction: 0, elevation: 0, ...k, quat: toward(b, k.u, k.m) });

/**
 * Прямой удар из любой стойки: hit — тело в конце удара, side — бьющая рука, t0 — начало, t1 — конец. Стопа и бедро начинают раньше кулака, кулак поворачивается во второй половине пути.
 * Возвращает ключи для track (boxing.mjs).
 */
export function straight(base, hit, side, t0, t1) {
  const a = hit.arms[side], own = back(base, hit), t = t1 - t0, home = own.arms[side], other = omit(hit.arms, side), move = omit(a, 'twist', 'pole');
  return [
    [t0, { ...omit(own, 'arms'), arms: { ...omit(own.arms, side) } }], [t0 + t * 0.22, { arms: { [side]: home } }],
    [t0 + t * 0.62, { arms: { [side]: { twist: home.twist + (a.twist - home.twist) * 0.22 } } }],
    [t1 - t * 0.12, omit(hit, 'arms')], [t1, { arms: { [side]: { ...move, twist: a.twist, pole: a.pole }, ...other } }],
  ];
}
