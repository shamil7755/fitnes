// Выход силой вниз: из упора над жердью медленно в вис, потом стопы встают на пол и толчок ног возвращает тело тем же путём в упор.
import { gripFor } from './grip.mjs';
import { OVER } from './hang.mjs';
import { clear, flowing, say, shouldersAt, straightArms } from './muscleup.mjs';
import { BARS, Body, V, along, at, clamp, cm, elbowTo, even, footing, part, play, posture, rails, s5, timeline, track } from './caldips.mjs';

/**
 * Опорные позы от виса (k = 0) до упора (k = 1), хват сверху за ближнюю жердь: y, z — плечевые суставы от её оси, м; gap — просвет от тела до жерди вместо z; pole — куда смотрит локоть; hand — наклон кисти.
 * Путь тот же, что у готового выхода силой на брусьях (scripts/moves/muscleup.mjs), внизу ноги согнуты сильнее: пол близко.
 */
const PATH = [
  { k: 0, y: 0, z: 0, pitch: 2, spine: [0, 0, -1, -1, 0], neck: [-1, -1, -1], pro: 4, up: 6, pole: V(-1, -0.1, 0.1), hand: 0, thigh: 8, knee: 92, straight: 7, over: 0 },
  { k: 0.3, y: -0.3, z: -0.2, pitch: -14, spine: [0, 0, -2, -2, -1], neck: [-1, -1, -1], pro: -4, up: 0, pole: V(-0.7, -1, 0), hand: 0, thigh: 20, knee: 90 },
  { k: 0.52, y: 0.02, gap: 0.03, pitch: 2, spine: [1, 1, 1, 1, 1], neck: [0, 0, 0], pro: -4, up: 0, pole: V(-0.7, -0.9, -0.7), hand: 5, thigh: 36, knee: 86 },
  { k: 0.68, y: 0.17, gap: 0.02, pitch: 24, spine: [2, 3, 3, 3, 2], neck: [-3, -3, -3], pro: -2, up: 2, pole: V(-0.7, 0.1, -1), hand: -10, thigh: 44, knee: 82 },
  { k: 0.8, y: 0.29, gap: 0.02, pitch: 26, spine: [1, 2, 2, 2, 1], neck: [-5, -5, -5], pro: -2, up: 0, pole: V(-0.5, 0.2, -1), hand: -28, thigh: 26, knee: 80 },
  { k: 1, y: 0.55, z: 0, pitch: 7, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], pro: 2, up: -8, pole: V(-0.5, 0, -1), hand: -34, thigh: -3, knee: 76, straight: 7, over: -0.108 },
];
/** На сколько ° подняты пятки, когда носки встали на пол и когда отрываются от него. */
const LOW = 28, HIGH = 52, LEG = ['thigh', 'shin', 'foot', 'toes'];
/** Нога как повороты суставов: так найденная поза смешивается с заданной углами. */
const legsNow = (b) => LEG.map((n) => b.rig.compose(b.id(n + '_r'), b.leg.r[n]).clone().normalize());
const legsPut = (b, A, B, k) => { b.leg.r = Object.fromEntries(LEG.map((n, i) => [n, { quat: A[i].clone().slerp(B[i], k) }])); b.mirror('r', ['leg']); };

export function overRail(fig, log, { height = 1.8, down = 5, up = 2, start = 1.8, levels }) {
  const B = { ...BARS, height, width: 0.62, length: 1.4, posts: 0.58 }, b = new Body(fig, { ...gripFor(fig, B.r, 14, log), slant: 14 }), P = V(-0.27, B.height - B.r, 0), wide = { hand: [-80, 45] };
  const arm = (p, iters = 40) => { const e = b.reach('r', (h) => [at(h.hold, P, 2000), along(h.dir, OVER), elbowTo(h, p.pole, 90)], { wrist: p.hand, stiff: 1.5, iters, lim: wide }); b.mirror('r', ['arm']); return e; };
  const place = (p, iters) => { posture(b, p); let e; for (let i = 0; i < 2; i++) { shouldersAt(b, P.y + p.y, p.z); e = arm(p, iters); } shouldersAt(b, P.y + p.y, p.z); return arm(p, iters); };
  const hang = () => { b.aim('r', { u: V(-0.25, 1, 0.05).normalize(), m: V(1, 0, 0), bend: 8, twist: 0 }); b.mirror('r', ['arm']); b.shift.y = P.y - 0.59 - b.joint('upper_arm_r').y; };
  // крайние позы: руки прямые, тяжесть под жердью и над ней
  const ends = [PATH[0], PATH.at(-1)].map((p, i) => {
    posture(b, p);
    if (i) { b.setArms({ flexion: 0, abduction: 10, rotation: 0, elbow: 8, supination: -90, hand: -30 }); b.shift.y = P.y + 0.57 - b.joint('upper_arm_r').y; } else hang();
    const e = straightArms(b, { P, axis: OVER, pole: p.pole, straight: p.straight, wrist: p.hand, over: p.over }, { times: 6, iters: 120 }), s = b.joint('upper_arm_r');
    log(`${i ? 'упор' : 'вис'}: ошибка ${e.error.toFixed(1)}, ${say(b)}, просвет ${cm(clear(b, P.y, B.r))}`);
    return { ...p, y: s.y - P.y, z: s.z };
  });
  const at01 = track([ends[0], ...PATH.slice(1, -1), ends[1]].map(({ straight, over, gap, ...p }) => {
    if (gap === undefined) return p;
    posture(b, p); shouldersAt(b, P.y + p.y, 0);
    return { ...p, z: clear(b, P.y, B.r) - gap };
  })), n = 24, ways = [0], spots = [];
  posture(b, ends[0]); hang();
  for (let i = 0; i <= n; i++) {
    const e = place(at01(i / n), i ? 40 : 150), now = ['upper_arm_r', 'thigh_r', 'foot_r', 'forearm_r'].map((j) => b.joint(j));
    if (i) ways.push(ways.at(-1) + now.reduce((t, q, j) => t + q.distanceTo(spots[j]) * [1, 1, 0.6, 1][j], 0));
    spots.splice(0, 4, ...now);
    if (i % 3 === 0) log(`${(i / n).toFixed(2)}: ошибка ${e.error.toFixed(1)}, ${say(b)}, просвет ${cm(clear(b, P.y, B.r))}`);
  }
  const flow = flowing(at01, ways, 0.085), rise = (x) => s5(x ** 0.85), spot = { x: 0.1, z: -0.12, y: 0, yaw: 8 }, land = footing(b, { ...spot, heel: LOW, swing: PATH[0].thigh, knee: PATH[0].knee, rise: 0.06 }), jump = footing(b, { ...spot, heel: HIGH });
  // стопы на носках под висом: ноги распрямляются вместе с подъёмом тела, под конец пятки идут вверх, и носки отрываются, когда ноги уже прямые
  place(flow(0), 60);
  const deep = land.stand(LOW), y0 = land.hip().y, push = () => jump.stand(LOW + (HIGH - LOW) * clamp((jump.hip().y - y0) / (jump.reach() - y0)) ** 1.4);
  log(`носки на полу под висом: колени согнуты на ${deep.knee.toFixed(0)}°, не достаёт ${deep.miss.toFixed(1)}; ${say(b)}`);
  let off = 1, last;
  for (let x = 0; x < 1; x += 0.01) { place(flow(rise(x)), 25); push(); if (jump.hip().y >= jump.reach()) { off = x; last = legsNow(b); break; } }
  log(`носки отрываются через ${(off * up).toFixed(2)} с после начала толчка: ${say(b)}`);
  const time = timeline([['down', down], ['touch', 0.45], ['stand', 0.8], ['up', up], ['top', 0.6]], start), FREE = 0.65;
  const pose = (t) => {
    const { id, x } = time.at(t);
    place(flow(id === 'down' ? 1 - even(x, 0.14) : id === 'up' ? rise(x) : id === 'top' ? 1 : 0), 25);
    const own = legsNow(b), free = id === 'up' ? (x - off) * up : id === 'top' ? (1 - off) * up + x * 0.6 : 1;
    if (id === 'stand') { land.air(1 - part(x, 0, 0.9)); legsPut(b, own, legsNow(b), part(x, 0, 0.6)); } // согнутые ноги опускаются на носки
    else if (free <= 0) push();
    else if (free < FREE) legsPut(b, last, own, part(free, 0, FREE));
    return { at: { r: P } };
  };
  return play(b, log, { time, pose, levels, gear: [rails(B, { across: true })], fps: 30 });
}
