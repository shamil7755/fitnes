// Поворот таза лёжа: плечи и вытянутые в стороны руки лежат на полу, таз катится на бок вместе с ногами.
import * as THREE from 'three';
import { V, lerp, rad, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { glide } from './pilates2-mat.mjs';
import { table } from './rollers.mjs';
import { F } from './situps-floor.mjs';
import { root } from './solve.mjs';
import { into } from './stretch2-skin.mjs';
import { backOf, lieDown } from './supine.mjs';
import { layLeg } from '../stretch2.mjs';
import { breathe, lungs } from './breath-air.mjs';

const SHARE = [0.15, 0.19, 0.22, 0.23, 0.21]; // сколько поворота приходится на каждый позвонок снизу вверх
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/**
 * Человек лежит на спине, руки в стороны ладонями вниз. Таз поворачивается вправо вокруг длинной оси тела, грудь и плечи лежат.
 * w — доля пути, 0…1; turn(w) — поворот таза, °; chest — на сколько ° чуть поворачивается грудь в конце; legs(b, w) ставит ноги.
 * Возвращает { b, pose(w, side) — всё тело (side = 'l' — то же в другую сторону), air([живот, рёбра]), report(w, side) }.
 */
export function twister(fig, { turn, chest = 3, legs, want, side = 0, knots = 10 }, log) {
  const own = lungs(fig), b = new Body(own), B = backOf(b), flat = lieDown(b, F, () => legs(b, 0), { want }, log), lying = flat.pitch + flat.spine.reduce((s, v) => s + v, 0);
  const hips = b.patch('таз кругом', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.77 && p[1] < 1.02), full = turn(1);
  let Q = spin(X, b.pitch), P0 = null;
  b.turn = () => Q;
  // грудь стоит на месте, а таз поворачивается под ней: его поворот складывается из поворотов позвонков
  const shape = (w, more) => {
    const t = turn(w), c = chest * t / full;
    b.spine = { flexion: flat.spine.map((v) => v + more), rotation: SHARE.map((k) => k * (t - c)), side_bend: side * t / full };
    const chain = ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05'].reduce((q, n, i) => q.multiply(b.rig.compose(b.id(n), { flexion: b.spine.flexion[i], rotation: b.spine.rotation[i], side_bend: b.spine.side_bend })), new THREE.Quaternion());
    Q = spin(Z, c).multiply(spin(X, lying)).multiply(chain.invert());
    b.neck = { flexion: [...flat.neck], rotation: c / 3 };
  };
  const place = (w, y) => { const p = b.joint('spine_05'); b.shift.x += P0.x - p.x; b.shift.z += P0.z - p.z; if (y === undefined) b.rest(B.blades, Y, F, 0.004); else b.shift.y = y; };
  P0 = b.joint('spine_05');
  const lie = table(knots, (i) => {
    const w = i, sink = lerp(4, 9, s5(Math.min(1, turn(w) / full)));
    const more = root((m) => { shape(w, m); place(w); legs(b, w); return b.gap(hips, Y, F) * 1000 + sink; }, 0, 1, 0.02, 20);
    return [more, b.shift.y];
  });
  // руки в стороны: лежат целиком, ладони вниз
  const H = openHand(fig, { spread: 3, curl: [2, 3, 2] });
  dress(b, H);
  shape(0, lie(0)[0]); place(0, lie(0)[1]); legs(b, 0);
  b.setArm('r', { flexion: 0, abduction: 80, elbow: 10, supination: -80 });
  const sh = b.joint('upper_arm_r'), palm = { p: V(sh.x - 0.483, H.lift, sh.z + 0.06), q: H.turn(Y, V(-Math.sin(rad(70)), 0, Math.cos(rad(70)))), pole: V(-0.2, -0.3, -1) };
  b.aimAt('r', palm.p, palm.pole, -80);
  planted(b, 'r', palm, { iters: 200 }); b.mirror('r', ['arm']);
  const arms = (iters) => SIDES.map((s) => { const v = (p) => (s === 'r' ? p : flip(p)), r = planted(b, s, { p: v(palm.p), q: s === 'r' ? palm.q : flipQ(palm.q), pole: v(palm.pole) }, { iters }); return `${s} ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}°`; });
  const swap = () => {
    const m = (o) => (o.quat ? { ...o, quat: flipQ(o.quat) } : { ...o }), { r, l } = b.leg, own = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, m(v)]));
    Q = flipQ(Q); b.leg = { r: own(l), l: own(r) }; b.shift.x *= -1;
    b.spine = { ...b.spine, rotation: b.spine.rotation.map((v) => -v), side_bend: -b.spine.side_bend }; b.neck = { ...b.neck, rotation: -b.neck.rotation };
  };
  const pose = (w, s = 'r', iters) => { const [more, y] = lie(w); shape(w, more); place(w, y); const info = legs(b, w); if (s === 'l') swap(); return { legs: info, arms: arms(iters) }; };
  const PARTS = { таз: /^(pelvis|spine_01)/, 'бедро r': /^thigh.*_r$/, 'бедро l': /^thigh.*_l$/, 'голень r': /^shin.*_r$/, 'голень l': /^shin.*_l$/, 'стопа r': /^(foot|toes)_r$/, 'стопа l': /^(foot|toes)_l$/, лопатки: /^(scapula|spine_0[45])/, 'плечо r': /^upper_arm.*_r$/, 'плечо l': /^upper_arm.*_l$/ };
  const report = (w, s = 'r') => {
    const r = pose(w, s, 60), W = b.world(), low = Object.entries(PARTS).map(([n, re]) => `${n} ${(b.gap(b.patch('низ ' + n, re), Y, 0, W) * 1000).toFixed(0)}`).join(', ');
    const skin = [['бедро r', 'бедро l'], ['голень r', 'голень l'], ['голень r', 'бедро l'], ['голень l', 'бедро r'], ['стопа r', 'стопа l'], ['бедро r', 'таз'], ['бедро l', 'таз']].map(([a, c]) => `${a}/${c} ${into(b, b.patch('низ ' + a, PARTS[a]), b.patch('низ ' + c, PARTS[c]), W).mm.toFixed(0)}`).join(', ');
    log(`${s} ${w}: таз повёрнут на ${turn(w).toFixed(0)}°, добавлено сгиба ${(b.spine.flexion[0] - flat.spine[0]).toFixed(1)}°, тазобедренные ${b.joint('thigh_r', W).toArray().map(cm).join(':')} и ${b.joint('thigh_l', W).toArray().map(cm).join(':')}, колени ${b.joint('shin_r', W).toArray().map(cm).join(':')} и ${b.joint('shin_l', W).toArray().map(cm).join(':')}, руки ${r.arms.join(' ')}, ноги ${JSON.stringify(r.legs)}; над полом, мм: ${low}; между частями тела, мм: ${skin}`);
  };
  return { b, pose, report, air: (a) => { breathe(own, a); return a; } };
}

/**
 * Обе согнутые ноги вместе уходят вправо: стопы прижаты друг к другу и перекатываются с подошв на наружное ребро правой, не скользя по коврику,
 * в конце правое колено ложится на пол, левое — на него.
 * x, z — где голеностопы, yaw — носки наружу, tilt — на сколько ° наклоняются стопы, lean — на сколько ° дальше стоп уходят колени, knees — насколько колени разведены, пока ноги стоят.
 */
export function kneesOver({ x, z, yaw = 4, tilt, lean = 0, knees = 0.1 }) {
  let T = null;
  const prepare = (b) => { // путь стоп считается один раз: поворот вокруг нижнего ребра
    const start = {}, pts = [];
    for (const s of SIDES) { b.step(s, { x, z, y: F, yaw, pole: V(0, 1, 0) }); const w = b.world(), m = w[b.id('foot_' + s)]; start[s] = { p: b.joint('foot_' + s, w), q: turnOf(m) }; const P = b.surface(b.patch('подошва ' + s, new RegExp(`^(foot|toes)_${s}`)), w); for (let i = 0; i < P.length; i += 3) pts.push([P[i], P[i + 1]]); }
    const N = 90, path = [[0, 0]], at = ([px, py], a) => [px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)];
    let tx = 0;
    for (let i = 1; i <= N; i++) {
      const a0 = rad(tilt * (i - 1) / N), a1 = rad(tilt * i / N), mid = (a0 + a1) / 2;
      let best = null, low = Infinity, y1 = Infinity;
      for (const p of pts) { const y = at(p, mid)[1]; if (y < low) { low = y; best = p; } y1 = Math.min(y1, at(p, a1)[1]); }
      tx += at(best, a0)[0] - at(best, a1)[0];
      path.push([tx, F - 0.003 - y1]);
    }
    return { start, path, N };
  };
  return (b, w) => {
    T ??= prepare(b);
    const k = Math.min(T.N - 1e-6, Math.max(0, w * T.N)), i = Math.floor(k), [dx, dy] = [0, 1].map((n) => lerp(T.path[i][n], T.path[i + 1][n], k - i)), R = spin(Z, tilt * w), K = spin(Z, (tilt + lean) * w);
    const put = (s, pole) => { const { p, q } = T.start[s], r = b.legTo(s, { p: p.clone().applyQuaternion(R).add(V(dx, dy, 0)), q: R.clone().multiply(q), pole }); return [Math.round(r.knee), +r.miss.toFixed(1)]; };
    const right = put('r', V(-knees, 1, 0).applyQuaternion(K)), kr = b.joint('shin_r');
    put('l', V(knees, 1, 0).applyQuaternion(K));
    T.apart ??= b.joint('shin_l').distanceTo(kr); // колени остаются вместе: левое ложится на правое
    const target = kr.add(V(T.apart, 0, 0).applyQuaternion(K)), h = b.joint('thigh_l'), d = b.joint('foot_l').sub(h).normalize(), pole = target.sub(h);
    return [right, put('l', pole.addScaledVector(d, -pole.dot(d)).normalize())];
  };
}

/** Нога лежит прямо: x, z — голеностоп (без z — там, где колено согнуто на bend), roll — на сколько ° носок и колено смотрят наружу. */
const flatLeg = (b, s, { x, z, roll, bend = 4, point = 22 }) => layLeg(b, s, { x, z, roll, bend, point });

/**
 * Левая нога сгибается, проходит над тазом и ложится через тело на пол справа; правая лежит прямо и поворачивается вслед за тазом.
 * keys — [доля пути, угол бедра к полу, угол голени к полу, поворот бедра через тело, поворот голени через тело], °.
 */
export function legAcross({ x = 0.1, z, bend = 5, roll = [8, 34], keys, foot = { dorsiflexion: -14 } }) {
  const lines = [1, 2, 3, 4].map((k) => glide(keys.map((v) => [v[0], v[k]])));
  const dir = (a, k) => V(0, Math.sin(rad(a)), Math.cos(rad(a))).applyQuaternion(spin(Z, k)), long = (b, n) => b.rig.joints[b.id(n + '_l')].offset.length();
  return (b, w) => {
    const near = flatLeg(b, 'r', { x, z, bend, roll: lerp(...roll, s5(Math.min(1, Math.max(0, (w - 0.25) / 0.75)))) });
    // лёжа обе ноги одинаковы; дальше левая уходит от этого положения плавно
    const rest = flatLeg(b, 'l', { x, z, bend, roll: roll[0] }), W = b.world(), h = b.joint('thigh_l', W), k0 = b.joint('shin_l', W), d0 = k0.clone().sub(h).normalize(), e0 = b.joint('foot_l', W).sub(k0).normalize(), still = b.leg.l.foot.quat.clone();
    const m = s5(Math.min(1, w / 0.3)), [a, c, kt, ks] = lines.map((f) => f(w)), d = d0.lerp(dir(a, kt), m).normalize(), e = e0.lerp(dir(c, ks), m).normalize();
    const knee = h.clone().addScaledVector(d, long(b, 'shin')), p = knee.clone().addScaledVector(e, long(b, 'foot'));
    const flat = V(Math.sin(rad(roll[0])), Math.cos(rad(roll[0])), 0), r = b.legTo('l', { p, q: new THREE.Quaternion(), pole: flat.lerp(knee.clone().sub(h.add(p).multiplyScalar(0.5)).normalize(), m) });
    b.leg.l.foot = { quat: still.slerp(b.rig.compose(b.id('foot_l'), foot), m) }; b.leg.l.toes = {};
    return [Math.round(near.knee), +near.miss.toFixed(1), Math.round(r.knee), +r.miss.toFixed(1)];
  };
}
/** Ровный ход: доля пути w от доли времени x, при которой точки points(w) проходят одинаковые отрезки. */
export function steady(points, n = 80) {
  const sum = [0];
  for (let i = 1, was = points(0); i <= n; i++) { const now = points(i / n); sum.push(sum.at(-1) + now.reduce((s, p, k) => s + p.distanceTo(was[k]), 0) + 1e-6); was = now; }
  return (x) => { const want = Math.min(1, Math.max(0, x)) * sum[n], i = Math.min(n, Math.max(1, sum.findIndex((v) => v >= want - 1e-12))); return (i - 1 + (want - sum[i - 1]) / (sum[i] - sum[i - 1])) / n; };
}
export { glide };
