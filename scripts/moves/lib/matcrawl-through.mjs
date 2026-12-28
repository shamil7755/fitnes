// Нога проходит под корпусом на другую сторону («кик-тру»): с четверенек, колени на весу, правая нога идёт под животом влево и выпрямляется, корпус раскрывается, таз отклоняется назад
// над левой стопой. Стоят правая ладонь и левая стопа (она поворачивается на подушечке), левая ладонь приподнимается, чтобы пропустить ногу. Потом — обратно и другой ногой.
// Голова к +z, правая сторона — x < 0. Углы — в градусах, длины — в метрах; u — от 0 (на четвереньках) до 1 (нога впереди).
import { V, lerp, rad } from './kit.mjs';
import { SIDES, Y, flip, xyz } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { MAT, clock, ease, elbow, film, palm, placed } from './pushfloor.mjs';
import { Crawler, THIGH, bones } from './matcrawl.mjs';
import { arc } from './yoga-floor.mjs';
import { turnHalf } from './matcrawl-crab.mjs';
import { cruise } from './matplank.mjs';

/** Гладкая кривая через точки [u, число или вектор], у концов скорости нет. */
export function track(list) {
  const vec = typeof list[0][1] !== 'number', get = (v, k) => (vec ? v.getComponent(k) : v), one = (k) => {
    const n = list.length, x = list.map((p) => p[0]), y = list.map((p) => get(p[1], k)), d = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i])), m = [0, ...Array.from({ length: n - 2 }, (_, i) => (d[i] * d[i + 1] <= 0 ? 0 : (2 * d[i] * d[i + 1]) / (d[i] + d[i + 1]))), 0];
    return (u) => { let i = 0; while (i < n - 2 && u > x[i + 1]) i++; const h = x[i + 1] - x[i], t = Math.min(1, Math.max(0, (u - x[i]) / h)), t2 = t * t, t3 = t2 * t; return y[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + y[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2); };
  };
  if (!vec) return one(0);
  const f = [0, 1, 2].map(one);
  return (u) => V(...f.map((g) => g(u)));
}

/** Корпус по дороге: наклон, поворот вокруг его длины, поворот груди, поворот в стороны; over — плечо опорной руки от запястья. */
export const PATH = {
  pitch: [[0, 88], [0.3, 89], [0.5, 86], [0.72, 72], [1, 49]], twist: [[0, 0], [0.15, 5], [0.35, 28], [0.55, 55], [0.75, 68], [1, 74]], turn: [[0, 0], [0.4, 4], [1, 10]], yaw: [[0, 0], [0.4, -2], [1, -4]],
  over: [[0, V(0.012, 0, 0)], [0.25, V(-0.012, 0, 0.005)], [1, V(0.004, 0, 0.02)]],
  // правая нога: место голеностопа (в начале — от места, где он стоял) и куда от середины линии «таз — голеностоп» смотрит колено
  lift: V(0, 0.035, 0.03),
  ankle: [[0.22, V(-0.12, 0.215, -0.74)], [0.42, V(-0.05, 0.215, -0.64)], [0.55, V(-0.01, 0.225, -0.53)], [0.68, V(0.13, 0.205, -0.43)], [0.84, V(0.38, 0.15, -0.4)]],
  knee: [[0.22, V(0, -0.54, 0.84)], [0.42, V(0.35, -0.25, 0.9)], [0.58, V(0.75, 0.35, 0.58)], [0.75, V(0.55, 0.75, 0.4)]],
  left: V(0.95, 0.25, 0.4), // куда смотрит колено опорной ноги, когда корпус раскрыт
  point: [[0, -30], [0.3, -42], [0.6, -35], [1, -4]],
};

/** Поза на дороге u: { b, pose(u) → { r, l, arm }, low(s) — просвет под стопой, см }. */
export function through(fig, log, { foot = { x: 0.125, z: -0.87, yaw: 5, phi: 68 }, turned = { yaw: 72, phi: 12 }, heel = 0.1, ahead = 8, path = PATH } = {}) {
  const H = palm(fig, log, 6), b = new Crawler(fig, { hand: H }), spot = placed(H, 0.19, 0), D = bones(fig, 'arm', 'r').span(6), how = { straight: elbow(30), bent: elbow(40) }, W = spot.p;
  const P = Object.fromEntries(['pitch', 'twist', 'turn', 'yaw', 'over', 'point'].map((n) => [n, track(path[n])])), STAND = V(-0.12, -0.75, 0.75);
  const home = b.sole('r', { ...foot }, foot.phi), far = bones(fig, 'leg', 'r').span(4), J = b.id('foot_r'), tips = home.q.clone().invert().multiply(home.toes);
  const body = (u) => {
    const o = P.over(u), S = V(W.x + o.x, W.y + Math.sqrt(D * D - o.x * o.x - o.z * o.z), W.z + o.z);
    Object.assign(b, { pitch: P.pitch(u), twist: P.twist(u), yaw: P.yaw(u) });
    b.spine = { flexion: [0, 1, 1, 0, 0].map((v, i) => lerp(v, [2, 3, 3, 2, 1][i], ease(u, 0.2, 1))), rotation: P.turn(u) / 5 };
    b.neck = { flexion: [-3, -3, -3].map((v) => lerp(v, 1, ease(u, 0.3, 1))), rotation: lerp(0, 9, ease(u, 0.3, 1)) };
    b.blades({ r: 7, l: lerp(7, -4, ease(u, 0.1, 0.7)) }, { r: -4, l: -4 });
    for (let i = 0; i < 6; i++) { const r = b.prop('r', spot, how); b.shift.add(S.clone().sub(r.S)); }
    return b.prop('r', spot, how);
  };
  const axes = () => { const T = b.turn(); return { F: V(0, 0, 1).applyQuaternion(T), U: V(0, 1, 0).applyQuaternion(T), L: V(1, 0, 0).applyQuaternion(T) }; };
  // выпрямленная вбок нога: пятка чуть над полом, ahead — на сколько ° она впереди
  body(1);
  const h1 = b.joint('thigh_r'), y1 = MAT + heel, flat = Math.sqrt(far * far - (h1.y - y1) ** 2), end = V(h1.x + flat * Math.cos(rad(ahead)), y1, h1.z + flat * Math.sin(rad(ahead)));
  const ankle = track([[0, home.p], [0.08, home.p.clone().add(path.lift)], ...path.ankle, [1, end]]), knee = track([[0, STAND], ...path.knee, [1, V(0, 1, 0)]]);
  body(0);
  const r0 = flip(spot.p).sub(b.prop('l', spot, how).S);
  const pose = (u) => {
    b.info.legs = {};
    body(u);
    const { F, U, L } = axes(), out = {};
    // левая стопа стоит на подушечке и поворачивается на ней, пятка опускается
    { const k = ease(u, 0.12, 0.9), o = b.sole('l', { x: foot.x, z: foot.z, yaw: lerp(foot.yaw, turned.yaw, k) }, lerp(foot.phi, turned.phi, k)); out.l = b.info.legs.l = b.legTo('l', { ...o, pole: V(0.12, -0.75, 0.75).lerp(path.left, ease(u, 0.1, 0.65)) }); }
    // правая нога: стоит, потом проходит под корпусом; стопа сходит с носка и дальше держится голенью
    if (u <= 0) out.r = b.info.legs.r = b.legTo('r', { ...home, pole: STAND });
    else {
      const go = ease(u, 0, 0.36);
      out.r = b.info.legs.r = b.legTo('r', { p: ankle(u), q: home.q, pole: knee(u) });
      b.leg.r = { ...b.leg.r, foot: { quat: b.leg.r.foot.quat.clone().slerp(b.rig.compose(J, { dorsiflexion: P.point(u) }), go) }, toes: { quat: tips.clone().slerp(b.turn().identity(), go) } };
    }
    // левая рука: стоит, потом ладонь поднимается к плечу
    if (u <= 0) out.arm = b.prop('l', spot, how);
    else {
      const k = ease(u, 0, 0.62), guard = F.clone().multiplyScalar(0.25).addScaledVector(U, -0.03).addScaledVector(L, 0.05), q1 = H.turn(F.clone().negate(), U.clone().addScaledVector(L, 0.25));
      const go = arc(r0, guard, k).multiplyScalar(lerp(r0.length(), guard.length(), k)), q0 = b.turn().set(spot.q.x, -spot.q.y, -spot.q.z, spot.q.w);
      out.arm = b.info.l = armTo(b, 'l', { p: (S) => S.clone().add(go), q: q0.slerp(q1, k), pole: V(0.4, 0, -1).lerp(U.clone().negate().addScaledVector(L, 0.6), ease(k, 0, 0.7)) }, { straight: 2 });
    }
    return out;
  };
  const soles = Object.fromEntries(SIDES.map((s) => [s, b.patch('стопа ' + s, new RegExp(`^(foot|toes)_${s}`))]));
  return { b, pose, low: (s, w) => b.gap(soles[s], Y, MAT, w) * 100 };
}

export function kickThrough(fig, log, { levels, mat, time = [0.4, 1.2, 1 / 3, 1.2, 0.2], ...rest }) {
  const { b, pose, low } = through(fig, log, rest), whole = (d) => Math.round(d * 15) / 15, start = whole(time[0]) + whole(time[1]), bad = (o) => (o.miss > 0.5 ? ` НЕ ДОСТАЁТ ${o.miss.toFixed(0)}` : '');
  for (let i = 0; i <= 10; i++) { const u = i / 10, o = pose(u), w = b.world(); log(`${u}: грудь ${xyz(b.chest(w))}, таз ${xyz(b.hips(w))}, колени ${SIDES.map((s) => `${xyz(b.joint('shin_' + s, w))} (${o[s].knee.toFixed(0)}°${bad(o[s])})`).join(' | ')}, стопы над полом ${SIDES.map((s) => low(s, w).toFixed(1)).join(' ')}, левый локоть ${b.info.l.bend.toFixed(0)}°${bad(b.info.l)}, центр тяжести ${xyz(b.com([], w))}`); }
  const c = clock([['touch', time[0]], ['up', time[1]], ['top', time[2]], ['down', time[3]], ['touch', time[4]]], { first: start, half: true });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, gear: () => [mat], rest: (l) => turnHalf(fig, l, Math.round((c.total - start) * 15)),
    pose: (t) => { const k = c.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? cruise(k.x) : 1 - cruise(k.x)); },
  });
}
