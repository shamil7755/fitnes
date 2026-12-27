// Присед с блином под одной стопой: встал — приставным шагом перешёл через блин на другую сторону — внутренней ногой сдвинул его туда, где стоял, — поставил на него эту ногу и присел.
// Второй повтор — зеркальный: после него человек и блин снова на прежних местах.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, cm, other, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { course, flow, footAt, footing, put, reachOf, stride, sway } from './lunge-kit.mjs';
import { back, weight, yoke } from './lunges3-bar.mjs';

const clamp = (v) => Math.min(1, Math.max(0, v));
/** Поворот блина, который лежит на полу: его ось — вверх. */
const FLAT = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2).toArray().map((v) => round(v, 1e5));
const RATE = 3.05, WALK = 3.4; // как быстро тело, стоящее на одной точке, от неё уходит, 1/с; сколько длится переход, для которого записаны моменты шагов, с

/**
 * plate — { kg, r, h }: блин, его радиус и толщина; wide — голеностоп от середины стойки, shift — середина стойки от нуля: за повтор человек переходит с −shift на shift.
 * pose — [внизу, стоя], как у squatting; time — { touch, up, step, down }, с; step — весь переход через блин: чем он дольше, тем медленнее шаги.
 * Всё описано для первого повтора вдоль u — «куда идёт человек»: нога P стоит на блине, O — другая. Во втором повторе ноги и стороны меняются.
 */
export function plateMover(fig, log, { plates, plate, wide, shift, yaw, knee: aim, pose, time, levels }) {
  const { b, bar, out, gear, mass } = yoke(fig, log, { plates }), first = 'l';
  const rhythm = course([0, 1].flatMap(() => [{ id: 'touch', dur: time.touch }, { id: 'up', dur: time.up }, { id: 'top', dur: time.step }, { id: 'down', dur: time.down }]));
  const half = rhythm.total / 2, T0 = time.touch + time.up, T1 = T0 + time.step, slow = time.step / WALK;
  const toe = 0.07, zc = Math.cos(rad(yaw)) * toe; // середина стопы впереди голеностопа: под ней — середина блина

  // ---------- где стопы ----------
  const pOn = wide - shift, spot = pOn + Math.sin(rad(yaw)) * toe, near = spot - plate.r - 0.08, far = wide + shift, join = far - 0.16, calm = 2;
  // боковой край стопы O толкает блин: сколько от её голеностопа до середины блина, когда он к ней прижат
  const press = (() => {
    const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), { p, q } = footAt(fig, { x: 0, z: 0, yaw: calm }), v = V(0, 0, 0);
    let best = -Infinity;
    const q0 = new THREE.Quaternion().setFromRotationMatrix(w[b.id('foot_r')]).invert();
    for (const i of fig.select(/^(foot|toes)_r/).ids) { v.fromArray(fig.rest.P, i * 3).sub(a).applyQuaternion(q0).applyQuaternion(q); const y = v.y + p.y, dz = v.z - zc; if (y < plate.h && Math.abs(dz) < plate.r) best = Math.max(best, -v.x + Math.sqrt(plate.r ** 2 - dz * dz)); }
    return best;
  })(), end = press - spot;
  log(`блин ${cm(spot)} → ${cm(-spot)} см; нога O ${cm(-far)} → ${cm(near)} → ${cm(join)}, толкает блин от ${cm(spot + press)} до ${cm(end)}; нога P ${cm(pOn)} → ${cm(far)}; от стопы до середины блина ${cm(press)}`);
  // шаги: [начало, конец] от начала перехода; k внутри шага: пятка поднимается, полёт air, стопа встала
  const roll = (up, mid = 9) => flow([[0, 0], [0.25, up], [0.62, mid], [1, 0]]);
  const place = (u, y, w) => ({ u, y, yaw: w });
  const move = (s, from, to, [a, c], tilt, air, more) => { const f = (q) => ({ x: s * q.u, z: 0, y: q.y, yaw: q.yaw }), go = stride(fig, { from: f(from), to: f(to), tilt, air, ...more }); return { a, c, at: (t) => go(clamp((t - a) / (c - a))) }; };
  const O = [place(-far, 0, yaw), place(near, 0, yaw * 0.6), place(join, 0, calm), place(end, 0, calm), place(-pOn, plate.h, yaw)], P = [place(pOn, plate.h, yaw), place(far, 0, yaw)];
  const walk = {
    O: [move(-1, O[0], O[1], [0, 0.72], roll(24), [0.3, 0.94], { lift: 0.035 }), move(-1, O[1], O[2], [1.16, 1.84], roll(20), [0.24, 0.94], { lift: 0.085, peak: 0.42 }), move(-1, O[3], O[4], [2.52, 3.02], roll(6, 6), [0.1, 0.96], { lift: 0.06, peak: 0.36 })],
    P: [move(1, P[0], P[1], [0.56, 1.2], roll(18), [0.3, 0.94], { lift: 0.04 })],
  };
  const PUSH = [1.86, 2.52], stay = (s, q) => footAt(fig, { x: s * q.u, z: 0, y: q.y, yaw: q.yaw });
  const slide = (t) => lerp(join, end, s5(clamp((t - PUSH[0]) / (PUSH[1] - PUSH[0]))));
  /** Стопы и блин в момент t перехода (до него и после — стоят). Голеностоп — как у правой стопы. */
  const feet = (now) => {
    const t = now / slow, p = t >= walk.P[0].c ? stay(1, P[1]) : t > walk.P[0].a ? walk.P[0].at(t) : stay(1, P[0]);
    const [w1, w2, w3] = walk.O;
    const o = t <= w1.a ? stay(-1, O[0]) : t < w1.c ? w1.at(t) : t <= w2.a ? stay(-1, O[1]) : t < w2.c ? w2.at(t) : t <= w3.a ? stay(-1, { ...O[2], u: slide(t) }) : t < w3.c ? w3.at(t) : stay(-1, O[4]);
    return { P: p, O: o, disc: Math.max(-spot, Math.min(spot, t < PUSH[0] ? spot : slide(t) - press)) };
  };

  // ---------- где тяжесть ----------
  // Человек давит на пол то одной, то другой стопой, тело идёт за давлением. Чтобы сдвинуться с места, он сначала отталкивается дальней ногой, а чтобы остановиться — упирается ею.
  const kick = 0.24, k0 = Math.exp(RATE * kick) - 1, inP = pOn + 0.015, inFar = far - 0.02, G = (t, v) => [T0 + t * slow, v], e = 0.02;
  const points = [
    [0, -shift], G(0, -shift), G(e, -shift - (inP + shift) / k0), G(kick, -shift - (inP + shift) / k0), G(kick + e, inP),
    G(0.72, inP), G(0.76, near + 0.02), G(1.14, near + 0.02), G(1.18, inFar), G(3.0, inFar), G(3.0 + e, shift - (inFar - shift) / k0), G(3.0 + kick, shift - (inFar - shift) / k0), G(3.0 + kick + e, shift), [half - e, shift],
  ];
  log(`давление на пол: толчок ${cm(points[2][1])}, на блине ${cm(inP)}, у блина ${cm(near + 0.02)}, за блином ${cm(inFar)}, упор ${cm(points[10][1])}`);
  const cx = sway([...points, ...points.map(([t, v]) => [t + half, -v])], rhythm.total, RATE / slow);

  // ---------- тело ----------
  const mix = (k, u) => lerp(pose[k][0], pose[k][1], u), arch = b.arch({ z: 0, yaw }), side = Math.sin(rad(aim)), fore = Math.cos(rad(aim)), soft = (t, a, c) => s5(clamp((t - a) / (c - a)));
  const h = V(-shift, 0.86, 0), sole = footAt(fig, { x: 0, z: 0, yaw }).p, RISE = 0.015; // насколько таз может подняться, когда ноги вместе
  b.pitch = pose.lean[1]; b.hipsAt(V(0, 0.86, 0));
  const spread = wide - Math.abs(b.joint('thigh_r').x), hipUp = b.joint('thigh_r').y - b.hips().y;
  let sag = () => 0; // насколько таз ниже обычного в момент перехода
  /** Кадр: t от начала повтора в первой половине, c — сторона. Возвращает опорные ноги. */
  const set = (t, c, n = 4, y = null) => {
    const [Ps, Os] = c > 0 ? [first, other(first)] : [other(first), first], x = t - T0, f = feet(x);
    const u = t < time.touch ? 0 : t < T0 ? s5((t - time.touch) / time.up) : t < T1 ? 1 : 1 - s5((t - T1) / time.down);
    b.pitch = mix('lean', u); b.spine = { ...b.spine, flexion: back(-1) }; b.neck = { flexion: mix('neck', u) };
    // в шаге колени смотрят почти вперёд, в приседе — в стороны
    const open = lerp(1, 0.4, soft(t, T0 - 0.25, T0 + 0.35) * (1 - soft(t, T1 - 0.5, T1))), pole = (s) => V(sign(s) * side * open, 0, fore), step = { [Ps]: f.P, [Os]: f.O }, legs = {};
    for (let i = 0; i < n; i++) {
      // высота как в обычном приседе: от ноги, которая стоит на полу
      h.y = y ?? sole.y + Math.sqrt(Math.max(1e-6, reachOf(mix('knee', u)) ** 2 - spread * spread - (h.z - sole.z) ** 2)) - hipUp + (x > 0 && x < time.step ? RISE - sag(x) : 0);
      b.hipsAt(h);
      for (const s of SIDES) legs[s] = put(b, s, step[s], pole(s));
      h.z += arch + mix('over', u) - bar().z;
      h.x += (c * cx(t) - mass().x) * 0.9;
    }
    b.hipsAt(h);
    for (const s of SIDES) legs[s] = put(b, s, step[s], pole(s));
    return { legs, step, disc: c * f.disc };
  };
  /** Сколько тазу можно подняться над полом, чтобы стопа s доставала до пола с чуть согнутым коленом. */
  const top = (step, s) => { const hip = b.joint('thigh_' + s), a = step[s].p, dx = hip.x - (s === 'r' ? a.x : -a.x), dz = hip.z - a.z; return a.y + Math.sqrt(Math.max(1e-6, reachOf(pose.knee[1]) ** 2 - dx * dx - dz * dz)) - (hip.y - h.y); };
  // стоя: обычная высота таза; потом — насколько его держат внизу ноги в каждый момент перехода
  h.set(-shift, 0.86, 0); set(T0 - 1e-3, 1, 14);
  const usual = h.y, dt = 1 / 60, N = Math.round(time.step / dt), low = [];
  for (let i = 0; i <= N; i++) { const r = set(T0 + Math.min(i * dt, time.step - 1e-4), 1, i ? 3 : 12, usual); low[i] = Math.max(0, usual + RISE - Math.min(...SIDES.map((s) => top(r.step, s)))); }
  low[0] = low[N] = RISE;
  // плавная кривая не выше разрешённой: самое низкое место поблизости, потом размыть с той же шириной
  const W = 9, get = (l, i) => (i < 0 || i > N ? RISE : l[i]), deep = low.map((_, i) => { let m = 0; for (let j = -W; j <= W; j++) m = Math.max(m, get(low, i + j)); return m; });
  const bell = Array.from({ length: 2 * W + 1 }, (_, j) => 1 + Math.cos(Math.PI * (j - W) / (W + 1))), sum = bell.reduce((p, v) => p + v, 0), calmed = deep.map((_, i) => bell.reduce((p, w, j) => p + w * get(deep, i + j - W), 0) / sum);
  sag = (x) => { const i = clamp(x / time.step) * N, j = Math.min(N - 1, Math.floor(i)); return lerp(calmed[j], calmed[j + 1], i - j); };
  log(`таз стоя ${cm(usual)} см, в шаге ниже него до ${cm(Math.max(...calmed) - RISE)} см`);

  let miss = 0;
  const body = (t) => {
    const k = Math.floor(t / half + 1e-9) % 2, r = set(t - k * half, k ? -1 : 1);
    for (const s of SIDES) if (r.legs[s].miss > miss + 0.3) { miss = r.legs[s].miss; log(`${t.toFixed(2)} с: НОГА ${s} НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`); }
    const o = out();
    return { ...r, ...o, tracks: { ...o.tracks, disc: [round(r.disc), 0.001, round(zc), ...FLAT] } };
  };
  h.set(-shift, 0.86, 0); set(T0 - 0.01, 1, 12);
  const show = [['внизу', 0], ['стоя', T0], ...[0.24, 0.45, 0.72, 0.95, 1.2, 1.5, 1.84, 2.2, 2.52, 2.8, 3.02, 3.2].map((x) => [`переход ${x}`, T0 + x * slow]), ['новая стойка', T1], ['внизу', half - 1e-3]];
  h.set(-shift, 0.6, -0.1);
  for (const [name, t] of show) {
    const r = body(t); for (let i = 0; i < 4; i++) body(t);
    const p = b.hips(), c = mass();
    log(`${t.toFixed(2)} ${name}: таз ${p.toArray().map(cm).join(' ')}, колени ${r.legs.r.knee.toFixed(0)}° и ${r.legs.l.knee.toFixed(0)}°, тяжесть ${cm(c.x)} ${cm(c.z)}, стопы ${cm(r.step.r.p.x)} (${cm(r.step.r.p.y)}) и ${cm(-r.step.l.p.x)} (${cm(r.step.l.p.y)}), блин ${cm(r.tracks.disc[0])}, гриф ${bar().toArray().map(cm).join(' ')}`);
  }
  h.set(-shift, 0.6, -0.1); for (let i = 0; i < 6; i++) body(0);
  miss = 0;
  const res = cycle(b, log, { rhythm, pose: (_, t) => { const { at, tracks } = body(t); return { at, tracks }; }, levels, gear: (_, { rod }) => {
    const end = rod.reduce((p, q) => (q[0] > p[0] ? q : p)); // где гриф уходит вбок дальше всего
    return [gear, { kind: 'slideplate', kg: plate.kg, span: [round(end[0] + 0.93, 100), round(end[1], 100), round(end[2], 100)] }];
  } });
  footing(b, res.frames, 0, log, { floors: [0, plate.h], load: (w) => [[weight(plates) / 72, bar(w)]] });
  return res;
}
