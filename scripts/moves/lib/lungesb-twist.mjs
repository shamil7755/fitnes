// Русский твист с касанием пола: тело держится на тазу, стопы на весу; поворачивается грудь, руки идут вместе с ней, пальцы обеих рук касаются пола сбоку от таза.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES, Y, Z, at as to, cm, elbowTo, facing, flip, flipQ } from './body.mjs';
import { cycle } from './cycle.mjs';
import { openHand, planted } from './hands.mjs';
import { skinOf } from './pilates2-mat.mjs';
import { F } from './situps-floor.mjs';
import { root } from './solve.mjs';
import { air, matGear } from './supine.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'], THUMB = { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } };
/** Через три точки: a при s = −1, m в середине, b при s = 1. */
const through = (a, m, b, s) => m.clone().addScaledVector(b.clone().sub(a), s / 2).addScaledVector(a.clone().add(b).multiplyScalar(0.5).sub(m), s * s);

/**
 * half — секунд на каждую сторону, hold — сколько из них пальцы лежат на полу. trunk: turn и bend — повороты и наклоны позвонков в крайней точке, flexion — сгиб; pitch — с чего начать подбор наклона.
 * legs: { thigh, shin, x, point } — ноги на весу; back — насколько центр тяжести позади середины опоры, м. hand: mid, near, far — правая кисть посередине, у своего бока и у чужого: at — запястье (mid) или место касания [x, z], arc — на сколько путь туда выгнут, d — куда смотрят пальцы, n — куда смотрит тыл, pole — локоть.
 */
export function floorTwist(fig, log, { half = 1.6, hold = 0.2, trunk: K, legs: L, hand: G, dip = 2.6, back = 0, gear = [], mat, levels }) {
  const b = new Body(fig), H = openHand(fig, { spread: -3, curl: [[8, 10, 10, 10], [12, 14, 14, 16], [8, 8, 8, 10]], thumb: THUMB }), sit = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1.0);
  const finger = Object.fromEntries(FINGERS.map((f) => [f, b.patch('f_' + f, new RegExp(`^${f}.*_r$`))])), low = (f, w) => b.gap(finger[f], Y, 0, w);
  const at = (t) => { const k = Math.floor(t / half + 1e-9), x = Math.max(0, (t - k * half - hold) / (half - hold)); return (k % 2 ? 1 : -1) * Math.cos(Math.PI * x); };
  const rhythm = { total: 2 * half, phases: [0, half].flatMap((o) => [['top', 0, hold], ['down', hold, (hold + half) / 2], ['up', (hold + half) / 2, half]].map(([id, a, z]) => ({ id, from: round(o + a), to: round(o + z) }))), u: () => 0 };
  const trunk = (s) => {
    b.spine = { flexion: K.flexion, rotation: K.turn.map((v) => v * s), side_bend: K.bend.map((v) => v * s) }; b.neck = { flexion: K.neck ?? [6, 6, 6], rotation: (K.look ?? 3) * s, side_bend: -(K.head ?? 0) * s };
    b.roll = (K.roll ?? 0) * s;
    b.arm.r.protraction = K.reach[0] + K.reach[1] * s; b.arm.l.protraction = K.reach[0] - K.reach[1] * s; for (const k of SIDES) b.arm[k].elevation = K.reach[2] ?? 0;
    const legs = () => { for (const k of SIDES) air(b, k, L); };
    legs(); b.rest(sit, Y, F, 0.006); b.hipsAt(V(0, b.hips().y, 0)); legs();
  };
  // равновесие: общий центр тяжести — над серединой опоры таза
  const seat = () => { const w = b.world(), P = b.surface(sit, w); let y = Infinity, z = 0, k = 0; for (let i = 1; i < P.length; i += 3) y = Math.min(y, P[i]); for (let i = 1; i < P.length; i += 3) if (P[i] < y + 0.008) { z += P[i + 1]; k++; } return z / k; };
  for (const k of SIDES) b.setArm(k, { flexion: 45, elbow: 60 });
  b.pitch = root((v) => { b.pitch = v; trunk(0); return (b.com([], b.world()).z - seat() + back) * 100; }, K.pitch, K.pitch + 1, 0.02);

  // правая кисть: q — поворот, p — запястье; у левой то же при −s
  const turnOf = (d, n) => { const D = d.clone().normalize(); return H.turn(n.clone().addScaledVector(D, -n.dot(D)), D); };
  // удобная кисть: рука тянется к точке, а запястье сгибается лишь немного — так d и n становятся выполнимыми
  const zero = H.turn(Y, Z).invert(), ease = (g) => {
    b.reach('r', (h) => [to(h.wrist, g.p), facing(h.m, turnOf(g.d, g.n), 12), elbowTo(h, g.pole, 60)], { iters: 200, wrist: 0, stiff: 1, lim: { hand: G.wrist ?? [-28, 28], deviation: [-12, 12] } });
    const R = new THREE.Quaternion().setFromRotationMatrix(b.hand('r').m).multiply(zero);
    g.d = Z.clone().applyQuaternion(R); g.n = Y.clone().applyQuaternion(R);
  };
  const way = (s) => { const a = Math.sin(Math.PI / 2 * s), mix = (key) => through(G.near[key], G.mid[key], G.far[key], a), p = mix('p'), end = s < 0 ? G.near.p.y : G.far.p.y; p.y = lerp(G.mid.p.y, end, Math.abs(s) ** dip); p.addScaledVector((s < 0 ? G.near : G.far).arc ?? V(0, 0, 0), Math.sin(Math.PI * Math.abs(s)) * Math.sin(Math.PI / 2 * s) ** 2 / 0.65); return { p, q: turnOf(mix('d'), mix('n')), pole: mix('pole') }; };
  const shape = (x) => Object.fromEntries([...Object.entries(H.fingers), ...FINGERS.flatMap((f, i) => [0.7, 1, 0.3].map((k, j) => { const id = `${f}_0${j + 1}`; return [id, { ...H.fingers[id], flexion: (H.fingers[id].flexion ?? 0) + k * x[i] }]; }))]);
  const put = (s, side, iters) => { const m = side === 'r' ? 1 : -1, w = way(s * m), u = (1 + Math.sin(Math.PI / 2 * s * m)) / 2; b.fingers[side] = shape(G.near.x.map((v, i) => lerp(v, G.far.x[i], u))); return planted(b, side, m > 0 ? { ...w, wrist: 0 } : { p: flip(w.p), q: flipQ(w.q), pole: flip(w.pole), wrist: 0 }, { iters }); };
  G = structuredCloneOf(G);
  G.mid.p = G.mid.at;
  trunk(0); b.aimAt('r', G.mid.p, G.mid.pole, -60); ease(G.mid);
  log(`посередине: пальцы ${G.mid.d.toArray().map((v) => v.toFixed(2)).join(':')}, тыл ${G.mid.n.toArray().map((v) => v.toFixed(2)).join(':')}, ${b.text('r')}`);
  for (const e of ['near', 'far']) { const g = G[e], [x, z] = g.at; g.p = V(x, F, z).addScaledVector(g.d.clone().normalize(), -0.165); g.x = [0, 0, 0, 0]; }
  for (const [e, s] of [['near', -1], ['far', 1]]) { // где запястье, когда пальцы лежат на полу: высоту задаёт указательный, остальные подгибаются или выпрямляются до пола
    const g = G[e];
    trunk(s); b.aimAt('r', g.p, g.pole, -60);
    for (let i = 0; i < 4; i++) { const [x, z] = g.at; g.p = V(x, F, z).addScaledVector(g.d.clone().normalize(), -0.165); ease(g); }
    put(s, 'r', 200);
    for (let i = 0; i < 6; i++) {
      const w = b.world(), tip = b.joint('index_03_r', w);
      g.p.y += F - 0.001 - low('index', w); g.p.x += g.at[0] - tip.x; g.p.z += g.at[1] - tip.z; put(s, 'r', 60);
      g.x = FINGERS.map((f, j) => { // палец либо ложится кончиком на пол, либо подходит к нему как можно ближе
        if (f === 'index') return 0;
        let best = [Infinity, 0];
        for (let v = -20; v <= 28; v += 1.5) { b.fingers.r = shape(g.x.map((k, n) => (n === j ? v : k))); const h = Math.abs(low(f) - F + 0.001) * 1000 + Math.abs(v) * 0.03; if (h < best[0]) best = [h, v]; }
        return best[1];
      });
    }
    b.fingers.r = shape(g.x);
    const r = put(s, 'r', 100), w = b.world();
    log(`касание (${e === 'near' ? 'свой' : 'чужой'} бок): запястье ${g.p.toArray().map(cm).join(':')}, пальцы от пола, мм: ${FINGERS.map((f) => ((low(f, w) - F) * 1000).toFixed(1)).join(' ')}, подогнуты на ${g.x.map((v) => v.toFixed(0)).join(' ')}°, локоть согнут на ${b.arm.r.elbow.toFixed(0)}°, запястье мимо ${b.joint('hand_r', w).distanceTo(g.p).toFixed(4)} м, довёрнуто на ${r.tilt.toFixed(0)}°, пальцы ${g.d.toArray().map((v) => v.toFixed(2)).join(':')}, тыл ${g.n.toArray().map((v) => v.toFixed(2)).join(':')}, ${b.text('r')}`);
  }
  trunk(0);
  for (const k of SIDES) { const m = k === 'r' ? 1 : -1, w = way(0); b.aimAt(k, m > 0 ? w.p : flip(w.p), m > 0 ? w.pole : flip(w.pole), -60); put(0, k, 200); }
  const pose = (_, t) => { const s = at(t); trunk(s); return SIDES.map((k) => put(s, k, 60)); };
  for (let t = (hold + half) / 2; t > 0; t -= 0.1) pose(0, t);
  // между кистями и телом, между самими кистями: самое тесное место за весь цикл
  const paws = SIDES.map((k) => b.patch('paw_' + k, new RegExp(`^(hand|index|middle|ring|little|thumb|radius).*_${k}$`))), rest = b.patch('rest', /^(pelvis|spine_0[1-3]|thigh|shin)/), tight = { 'правая рука': [1], 'левая рука': [1], кисти: [1] };
  const closest = (part, skin, w) => { const P = b.surface(part, w); let m = 1, k = 0; for (let i = 0; i < P.length; i += 3) { const d = Math.abs(skin(P[i], P[i + 1], P[i + 2])); if (d < m) { m = d; k = i; } } return [m, V(P[k], P[k + 1], P[k + 2])]; };
  for (let t = 0; t < 2 * half; t += 0.1) {
    const r = pose(0, t), w = b.world(), c = b.com([], w), g = [...paws.map((p) => closest(p, skinOf(b, rest, w), w)), closest(paws[0], skinOf(b, paws[1], w), w)];
    Object.keys(tight).forEach((k, i) => { if (g[i][0] < tight[k][0]) tight[k] = [...g[i], t]; });
    if (t < half + 0.01 && Math.round(t * 10) % 2 === 0) log(`${t.toFixed(1)} с (${at(t).toFixed(2)}): плечи ${b.joint('upper_arm_r', w).toArray().map(cm).join(':')} и ${b.joint('upper_arm_l', w).toArray().map(cm).join(':')}, запястья ${b.joint('hand_r', w).toArray().map(cm).join(':')} и ${b.joint('hand_l', w).toArray().map(cm).join(':')}, ошибка ${r.map((x) => x.error.toFixed(1)).join(' ')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, до тела ${g.slice(0, 2).map((x) => (x[0] * 1000).toFixed(0)).join(' ')} мм, центр тяжести ${cm(c.x)}:${cm(c.z - seat())}, ${b.text('r')} | ${b.text('l')}`);
  }
  log(`самое тесное место (30 — это не ближе 30 мм): ${Object.entries(tight).map(([k, [v, p, t]]) => `${k} ${(v * 1000).toFixed(0)} мм на ${t.toFixed(1)} с у ${p.toArray().map(cm).join(':')}`).join(', ')}`);
  trunk(at(0)); pose(0, 0);
  log(`корпус отклонён на ${(-b.pitch).toFixed(0)}°, стопы над полом: голеностоп ${cm(b.joint('foot_r').y)}, носок ${cm(b.joint('toes_r').y)} см`);
  return cycle(b, log, { rhythm, pose, levels, gear: () => [matGear(mat.z, mat), ...gear] });
}
const structuredCloneOf = (G) => Object.fromEntries(Object.entries(G).map(([k, v]) => [k, { ...v }]));
