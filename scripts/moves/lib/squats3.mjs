// Приседания с необычным грузом: гриф на вытянутых руках у горла, штанга позади ног и между ними, на коленях; гири, блин, пояс и тренажёры.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { X, along, at, cm, elbowTo, spin, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { OVER } from './hang.mjs';
import { back } from './lunges3-bar.mjs';
import { minimize, root } from './solve.mjs';
import { apart, sink, squatting, tell } from './squat-body.mjs';
import { BELL } from './squats2.mjs';

const SHAFT = 0.014; // радиус грифа, м
export const say = (p) => p.toArray().map(cm).join(' ');
export const mix = ([low, high], u) => lerp(low, high, u);
/** Парабола через значения в точках 0, 0,5 и 1; значения — массивы чисел. */
export const arc = (a, b, c) => (u) => a.map((v, i) => v * (1 - u) * (1 - 2 * u) + b[i] * 4 * u * (1 - u) + c[i] * u * (2 * u - 1));
/** Самая близкая к точкам [u, значение] кривая степени n (значение — массив чисел): убирает дрожь в доли миллиметра. */
export function smooth(points, n = 4) {
  const k = points[0][1].length, m = n + 1, A = Array.from({ length: m }, () => new Array(m + k).fill(0));
  for (const [u, v] of points) for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += u ** (i + j); for (let j = 0; j < k; j++) A[i][m + j] += v[j] * u ** i; }
  for (let c = 0; c < m; c++) {
    let p = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j < m + k; j++) A[r][j] -= f * A[c][j]; }
  }
  return (u) => Array.from({ length: k }, (_, j) => { let s = 0; for (let i = m - 1; i >= 0; i--) s = s * u + A[i][m + j] / A[i][i]; return s; });
}

/**
 * Гриф на передних дельтах у самого горла, когда его не держат руками: лежит на коже и касается шеи (near — просвет до неё, м).
 * Корпус при этом стоит прямо. Возвращает место грифа и на сколько он выше и впереди плечевых суставов.
 */
export function atThroat(b, { near = 0.002, skin = -0.002 } = {}) {
  const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), world = b.world();
  const P = b.surface(b.patch('front', /^(spine|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.1), world), N = b.surface(b.patch('throat', /^(neck|head)/), world);
  const gap = (Q, y, z) => toLine(Q, V(-0.24, S.y + y, S.z + z), V(0.24, S.y + y, S.z + z)).gap - SHAFT;
  const rest = (z) => { let y = 0.16; for (let i = 0; i < 60; i++) { const g = gap(P, y, z) - skin; if (g < 0.0003) break; y -= g * 0.9; } return y; };
  let lo = 0.05, hi = 0.13;
  for (let i = 0; i < 14; i++) { const z = (lo + hi) / 2; if (gap(N, rest(z), z) > near) hi = z; else lo = z; }
  const y = rest(hi);
  return { bar: V(0, S.y + y, S.z + hi), up: y, fore: hi, neck: gap(N, y, hi) };
}

/**
 * Присед со снарядом, который держат руки: arms(u) ставит их в каждом кадре, mass() — груз для центра тяжести [[доля от массы тела, точка], …].
 * pose — как у squatting; out(u) — { at, tracks } для кадра; note(u) — что ещё проверить внизу, посередине и стоя.
 */
export function loaded(b, log, { feet, pose, arms, mass = () => [], rhythm, levels, gear, grips = '', out, note }) {
  const body = squatting(b, { feet, ...pose, extra: arms, what: () => b.com(mass()).z });
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); if (u % 0.5 === 0) { tell(b, log, `u ${u}`, feet, mass()); note?.(u); } }
  return cycle(b, log, { rhythm: tempo(rhythm), levels, grips, gear: typeof gear === 'function' ? gear : () => gear, pose: (u) => { body(u); return out?.(u); } });
}

/** Просвет от правой руки до ноги и туловища, мм — для проверки позы. */
export function clear(b, log, name = '') {
  const arm = b.patch('arm_r', /^(upper_arm|forearm|radius|hand)(_ease\d)?_r$/), leg = apart(b, arm, b.patch('leg_r', /^(thigh|shin)(_ease\d)?_r$/)), trunk = apart(b, b.patch('fore_r', /^(forearm|radius|hand)(_ease\d)?_r$/), b.patch('trunk_all', /^(spine|pelvis)/));
  log(`  ${name}рука до ноги ${leg.gap.toFixed(0)} мм (${say(leg.where)}), предплечье до туловища ${trunk.gap.toFixed(0)} мм (${say(trunk.where)})`);
}

/** Присед, у которого наклон, колени и центр тяжести заданы функциями доли u (0 — внизу, 1 — стоя); what(b) — что стоит над серединой стопы. */
export function crouching(b, { feet, lean, knee, neck, over = () => 0, what, extra }) {
  const mid = b.arch(feet);
  let z = 0;
  return (u) => {
    b.neck = { flexion: neck(u) };
    extra?.(u);
    const set = (v) => sink(b, { feet, knee: knee(u), z: v, lean: lean(u) });
    z = root((v) => { set(v); return what(b) - mid - over(u); }, z, z + 0.004, 1e-6);
    return set(z);
  };
}

/** Самый выгодный путь по сетке: cost[i][j] — цена места j в момент i, step — цена шага на одно место; возвращает места. */
export function route(cost, step) {
  const n = cost.length, m = cost[0].length, best = [cost[0].slice()], from = [];
  for (let i = 1; i < n; i++) {
    const was = best[i - 1], row = [], back = [];
    for (let j = 0; j < m; j++) { let c = Infinity, k0 = 0; for (let k = Math.max(0, j - 12); k <= Math.min(m - 1, j + 12); k++) { const v = was[k] + step * (j - k) ** 2; if (v < c) { c = v; k0 = k; } } row.push(c + cost[i][j]); back.push(k0); }
    best.push(row); from.push(back);
  }
  const out = [best[n - 1].indexOf(Math.min(...best[n - 1]))];
  for (let i = n - 2; i >= 0; i--) out.unshift(from[i][out[0]]);
  return out;
}

/**
 * Штанга позади ног на прямых руках. Руки отведены от отвеса назад ровно настолько, чтобы гриф обошёл ягодицы и заднюю сторону бёдер: путь ищется сразу для всего повтора.
 * half — кисть от середины грифа, long — от плеча до грифа, girdle — лопатки [внизу, стоя], share — вес штанги в долях тела; pose — функции наклона, коленей, шеи и центра тяжести.
 */
export function behind(b, log, { half, near = 0.003, pole = V(-0.5, 0.1, -1), girdle, share, feet, pose, wrist = 0 }) {
  const rear = b.patch('rear', /^(pelvis|thigh|shin|foot)/, (p, n) => p[1] < 1.02 && Math.abs(p[0]) < half - 0.01 && Math.abs(n[0]) < 0.6), p = V(0, 0.76, -0.1), N = 41, A = Array.from({ length: 91 }, (_, j) => j * 0.5);
  const set = (u) => { for (const [k, v] of Object.entries(girdle)) b.arm.r[k] = mix(v, u); b.mirror('r', ['arm']); };
  const body = crouching(b, { feet, ...pose, extra: set, what: () => b.com([[share, V(0, p.y, p.z)]]).z });
  // длина прямой руки до грифа — по самой руке: хват сверху, локоть чуть согнут
  set(1); b.setArms({ flexion: -20, abduction: 6, elbow: 3, supination: -80 });
  { const s = b.joint('upper_arm_r'); b.aimAt('r', V(-half, s.y - 0.5, s.z - 0.12), pole, -90); }
  const arm = b.reach('r', (h) => [(h.hold.x + half) * 1000, (h.hold.z - h.shoulder.z + 0.1) * 1000, along(h.dir, OVER), elbowTo(h, pole, 90), (h.a.elbow - 4) * 4], { iters: 200, wrist, lim: { hand: [-40, 40] } }), long = b.hand('r').hold.distanceTo(b.hand('r').shoulder);
  log(`прямая рука: до грифа ${cm(long)} см, ошибка ${arm.error.toFixed(1)}, ${b.text()}`);
  b.mirror('r', ['arm']);
  const from = () => { const S = b.joint('upper_arm_r'); return { S, D: Math.sqrt(long * long - (half + S.x) ** 2) }; }, on = ({ S, D }, a) => [S.y - D * Math.cos(rad(a)), S.z - D * Math.sin(rad(a))];
  /** Просвет от грифа в месте [y, z] до кожи: ближайшая точка со стороны, с которой он подходит; минус — внутри. */
  const gap = ({ P, N: M }, [y, z]) => { let m = Infinity, k = 0; for (let i = 0; i < P.length; i += 3) { const d = (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2; if (d < m) { m = d; k = i; } } return Math.sign((y - P[k + 1]) * M[k + 1] + (z - P[k + 2]) * M[k + 2]) * Math.sqrt(m) - SHAFT; };
  let way = (u) => [0.76 - 0.4 * (1 - u), -0.1], table;
  for (let round2 = 0; round2 < 3; round2++) {
    const cost = [], spots = [];
    for (let i = 0; i < N; i++) {
      const u = 1 - i / (N - 1);
      [p.y, p.z] = way(u); body(u);
      const f = from(), skin = b.fig.surface(b.world(), rear), lean = b.pitch, row = A.map((a) => { const q = on(f, a), g = gap(skin, q); return { q, g, a }; });
      spots.push(row);
      cost.push(row.map(({ g, a }) => (Math.min(0, g - near) * 1000) ** 2 + (Math.max(0, a + lean - 45) * 0.2) ** 2 + (Math.max(0, g - near) * 150) ** 2));
    }
    const path = route(cost, 0.12);
    table = path.map((j, i) => ({ u: 1 - i / (N - 1), ...spots[i][j] }));
    way = smooth(table.map(({ u, q }) => [u, q]), 7);
  }
  log(`гриф позади, доля: рука от отвеса, просвет, место: ${table.filter((_, i) => i % 4 === 0).map(({ u, a, g, q }) => `${u.toFixed(1)}: ${a.toFixed(0)}° ${(g * 1000).toFixed(0)} мм ${q.map(cm).join(' ')}`).join('; ')}; кривая мимо до ${(Math.max(...table.map(({ u, q }) => Math.hypot(way(u)[0] - q[0], way(u)[1] - q[1]))) * 1000).toFixed(1)} мм`);
  let first = true;
  const pose1 = (u) => {
    const [y, z] = way(u), hold = V(-half, y, z);
    p.set(0, y, z); body(u);
    if (first) { first = false; for (let i = 0; i < 6; i++) b.reach('r', (h) => [at(h.hold, hold), along(h.dir, OVER), elbowTo(h, pole, 90)], { iters: 80, wrist, lim: { hand: [-40, 40] } }); }
    const r = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, OVER), elbowTo(h, pole, 90)], { iters: 40, wrist, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    return { at: { r: hold }, tracks: { bar: [round(y), round(z)] }, error: r.error, gap: gap(b.fig.surface(b.world(), rear), [y, z]) * 1000 };
  };
  return { pose: pose1, where: () => p.clone() };
}

/**
 * Штанга вдоль между ног: правая рука держит гриф перед телом, левая — за ним, обе прямые, ладони друг к другу.
 * beta — на сколько ° гриф повёрнут (передний конец — к правой руке), grip — кисти от его середины, м, long — сколько от плеча до грифа у прямой руки; pose — функции доли u (наклон, колено, шея, центр тяжести).
 * Скрутка корпуса, наклон вбок и место грифа между бёдрами находятся сами, от стойки вниз: рукам хватает длины, гриф не режет промежность, а предплечья — таз и бёдра.
 */
export function straddle(b, log, { feet, beta, grip, long = { r: 0.579, l: 0.569 }, girdle, share, pose, poles = { r: V(-0.7, 0.1, -1), l: V(0.8, 0.1, -1) }, wrist = 0 }) {
  const d = V(-Math.sin(rad(beta)), 0, Math.cos(rad(beta))), hold = { r: grip, l: -grip }, c = V(0, 0.78, 0), N = 7, table = [];
  Object.assign(b.arm.r, { protraction: girdle[0], elevation: girdle[1] }); Object.assign(b.arm.l, { protraction: -girdle[0], elevation: girdle[1] });
  const near = b.patch('groin', /^(pelvis|thigh|spine_0[12])/, (p) => p[1] < 1.15);
  let off = 0;
  const neck = { flexion: 0 }, body = crouching(b, { feet, ...pose, extra: () => { b.neck = neck; }, what: () => b.com([[share, V(0, c.y, b.hips().z + off)]]).z });
  const place = (u, [rot, side, dy, dz]) => {
    b.spine = { flexion: back(-1), rotation: rot, side_bend: side }; off = dz;
    Object.assign(neck, { flexion: pose.neck(u), rotation: -rot * 1.55, side_bend: -side * 1.4 });
    c.y = b.hips().y + dy; body(u); c.set(0, b.hips().y + dy, b.hips().z + dz);
  };
  /** Просвет от точек P до линии через c и до предплечья S → h, м. */
  const line = (P) => { let m = Infinity; const v = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); m = Math.min(m, v.addScaledVector(d, -v.dot(d)).length()); } return m - SHAFT; };
  const fore = (P, S, h) => { const q = h.clone().sub(S), l2 = q.lengthSq(), v = V(0, 0, 0); let m = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(S); m = Math.min(m, v.addScaledVector(q, -Math.min(1, Math.max(0.35, v.dot(q) / l2))).length()); } return m - 0.038; };
  let was = [5, 0.5, -0.085, 0.018];
  for (let i = 0; i < N; i++) {
    const u = 1 - i / (N - 1), prev = was;
    let gaps;
    const r = minimize(was, (x) => {
      place(u, x);
      const w = b.world(), P = b.surface(near, w), S = { r: b.joint('upper_arm_r', w), l: b.joint('upper_arm_l', w) }, e = [];
      gaps = [line(P)];
      for (const s of ['r', 'l']) { const h = c.clone().addScaledVector(d, hold[s]), far = h.distanceTo(S[s]) - long[s], f = fore(P, S[s], h); gaps.push(far, f); e.push(Math.max(0, far) * 1000, Math.min(0, far + 0.012) * 300, Math.min(0, f - 0.004) * 600); }
      return [...e, Math.min(0, gaps[0] - 0.001) * 1500, x[0] * 0.2, x[1] * 0.5, x[3] * 15, (x[0] - prev[0]) * 0.8, (x[1] - prev[1]) * 1.2, (x[2] - prev[2]) * 60, (x[3] - prev[3]) * 60];
    }, [[0, 9], [-3, 3], [-0.2, 0], [-0.08, 0.1]], { h: 1e-3, iters: 25 });
    was = r.x; table.push([u, r.x]);
    log(`гриф между ног, u ${u.toFixed(2)}: скрутка ${(r.x[0] * 5).toFixed(0)}°, вбок ${(r.x[1] * 5).toFixed(0)}°, гриф от таза ${cm(r.x[2])} ${cm(r.x[3])}; просвет до грифа ${(gaps[0] * 1000).toFixed(0)}, рукам не хватает ${(gaps[1] * 1000).toFixed(0)} и ${(gaps[3] * 1000).toFixed(0)}, предплечья до тела ${(gaps[2] * 1000).toFixed(0)} и ${(gaps[4] * 1000).toFixed(0)} мм`);
  }
  const way = smooth(table, 4), axis = d.clone().negate();
  const turn = [0, Math.sin(rad(-90 - beta) / 2), 0, Math.cos(rad(-90 - beta) / 2)].map((v) => round(v, 1e5));
  let first = true;
  return (u) => {
    place(u, way(u));
    const at2 = {}, error = {};
    for (const s of ['r', 'l']) {
      const h0 = c.clone().addScaledVector(d, hold[s]), want = (h) => [at(h.hold, h0, 3000), along(h.dir, axis), elbowTo(h, poles[s], 90)], more = { wrist, lim: { hand: [-40, 40] } };
      if (first) { b.setArm(s, { flexion: s === 'r' ? 20 : -25, abduction: 4, elbow: 5, supination: -80 }); b.reach(s, want, { iters: 250, ...more }); }
      error[s] = b.reach(s, want, { iters: 40, ...more }).error; at2[s] = h0;
    }
    first = false;
    return { at: at2, tracks: { rod: [...c.toArray().map((v) => round(v)), ...turn] }, error };
  };
}

/**
 * Гиря в руке s висит на рукояти и лежит шаром на предплечье: поворот вокруг рукояти находится по касанию кожи один раз и дальше не меняется.
 * start — с какого угла искать (90 — прямо вверх от кисти, 0 — на тыльную сторону), press — насколько шар вдавлен, м. Возвращает spin для снаряда kettlebell и centre() — середину шара в любом кадре.
 */
export function bellRest(b, s, { size = BELL, start = 60, press = 0.001 } = {}, log) {
  const h = b.hand(s), x = h.dir.clone().normalize(), flat = (v) => v.addScaledVector(x, -v.dot(x)), rear = flat(h.palm.clone().negate()).normalize(), up = flat(h.hold.clone().sub(h.wrist)); up.addScaledVector(rear, -up.dot(rear)).normalize();
  const P = b.surface(b.patch('bell_on_' + s, new RegExp(`^(forearm|radius|hand|upper_arm|scapula|clavicle|spine).*(_${s}|\\d)$`))), dir = (a) => up.clone().multiplyScalar(Math.sin(rad(a))).addScaledVector(rear, Math.cos(rad(a)));
  const gap = (a) => { const c = h.hold.clone().addScaledVector(dir(a), size.drop); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - size.ball; };
  let a = start;
  while (a > -88 && gap(a) > -press) a -= 0.25;
  const d = dir(a), centre = h.hold.clone().addScaledVector(d, size.drop), id = b.id('hand_' + s), own = centre.clone().applyMatrix4(b.world()[id].clone().invert());
  const q = new THREE.Quaternion(...b.grip(s, b.world()).slice(3)), u = (s === 'r' ? d : V(-d.x, d.y, d.z)).clone().negate().applyQuaternion(q.invert()), angle = round(Math.atan2(u.z, u.y), 1e5);
  log?.(`гиря ${s}: лежит на предплечье под углом ${a.toFixed(0)}°, просвет ${(gap(a) * 1000).toFixed(1)} мм, шар ${say(centre)}`);
  return { spin: angle, centre: (w = b.world()) => own.clone().applyMatrix4(w[id]) };
}
/**
 * Гиря перед собой в двух руках: ладони сжимают дужку с боков, шар внизу. spot(u) → { up, fore, tilt }: рукоять выше и впереди середины плеч, м, и наклон дужки к груди, °. Считается в каждом кадре.
 * Гиря остаётся посередине груди, даже если корпус сдвинут и наклонён вбок. Возвращает put(u) → { track, hold, mass, error } — путь гири, место правой ладони и середину шара.
 */
export function aheadBell(b, spot, { low = 0.045, pole, wrist = 0 }) {
  const foot = BELL.half * 0.86, tall = BELL.drop - Math.sqrt(BELL.ball ** 2 - foot ** 2), horn = (k) => V(-BELL.half + (BELL.half - foot) * (k / tall), -k, 0), way = horn(1).sub(horn(0)).normalize();
  let first = true;
  return (u) => {
    const { up, fore, tilt } = spot(u), T = b.turn().multiply(spin(X, -b.pitch)), top = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).add(V(0, up, fore).applyQuaternion(T)), q = T.multiply(spin(X, -tilt)), p = horn(low).applyQuaternion(q).add(top), dir = way.clone().applyQuaternion(q), P = pole(u), want = (h) => [at(h.hold, p, 3000), along(h.dir, dir), elbowTo(h, P, 90)], more = { wrist, lim: { hand: [-40, 40] } };
    if (first) { first = false; b.aimAt('r', p.clone().add(V(-0.05, -0.02, -0.06)), P, 0); for (let i = 0; i < 4; i++) { b.reach('r', want, { iters: 150, ...more }); b.mirror('r', ['arm']); } }
    const r = b.reach('r', want, { iters: 40, ...more });
    b.mirror('r', ['arm']);
    return { track: [...top.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))], hold: p, mass: V(0, -BELL.drop, 0).applyQuaternion(q).add(top), error: r.error };
  };
}
export { rad };
