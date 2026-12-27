// Приседания с необычным грузом: гриф на вытянутых руках у горла, штанга позади ног и между ними, на коленях; гири, блин, пояс и тренажёры.
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { along, at, cm, elbowTo, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { OVER } from './hang.mjs';
import { root } from './solve.mjs';
import { apart, sink, squatting, tell } from './squat-body.mjs';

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
export { rad };
