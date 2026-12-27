// Верхний блок стоя, руки по очереди: взял рукоять — шаг назад — потянул — вернул рукоять и стопу — взял другой рукой.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, other } from './body.mjs';
import { shortest, wheelOf } from './cable.mjs';
import { SOFT } from './gait.mjs';
import { hipUnder, pose as footPose, put, swing } from './lunges2-step.mjs';
import { curve } from './row.mjs';
import { LATS, ONE_END, R, across, held, toWheel } from './cablats1.mjs';

/** Раскрытая кисть: большой палец отведён так, что обходит рукоять, когда кисть накрывает её и отпускает. */
const OPEN = { ...SOFT, thumb_01: { flexion: -17, abduction: 45, rotation: 35 }, thumb_02: { flexion: 36 }, thumb_03: { flexion: 36 } };
const OFF = 0.009, WHEEL = 0.045, TURN = 9; // TURN — на столько ° висящая рукоять повёрнута к той руке, которая её берёт
/** Плавно через точки [[время, значение], …]: между ними — разгон и остановка. */
export const keys = (list) => (t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, x] = list[i], [b, y] = list[i + 1]; return lerp(x, y, s5(Math.min(1, Math.max(0, (t - a) / (b - a))))); };
/** Ровно от 0 до 1 между a и z. */
const ramp = (a, z) => (t) => Math.min(1, Math.max(0, (t - a) / (z - a)));
/** Углы пальцев между a и b. */
export const blend = (a, b, k) => Object.fromEntries(Object.keys({ ...a, ...b }).map((j) => [j, Object.fromEntries([...new Set([...Object.keys(a[j] ?? {}), ...Object.keys(b[j] ?? {})])].map((e) => [e, lerp(a[j]?.[e] ?? 0, b[j]?.[e] ?? 0, k)]))]));
/** Поза руки между a и b (после rebase): плечо поворачивается, остальное меняется ровно. */
const between = (a, b, k) => ({ ...Object.fromEntries(['flexion', 'abduction', 'rotation'].map((n) => [n, 0])), ...Object.fromEntries(['elbow', 'supination', 'hand', 'deviation', 'protraction', 'elevation'].map((n) => [n, lerp(a[n], b[n], k)])), quat: a.quat.clone().slerp(b.quat, k), fixed: undefined });

/**
 * C — стойка { z, pulley, r }, T — отрезки одной стороны, с; long — шаг назад, м; near — рукоять у корпуса от плечевого сустава [наружу — минус, вверх, вперёд].
 * Рукоять между подходами висит под роликом. Повтор начинается, когда правая рука подтянула рукоять.
 */
export function takingTurns(fig, log, { C = { z: 0.685, pulley: 1.98, r: R }, T = { take: 1.4, back: 1.3, up: 1.3, top: 0.4, down: 1.6, rest: 1.3 }, long = 0.46, hang = 0.06, near: n = [-0.055, -0.06, 0.155], levels = LATS, check = false } = {}) {
  const b = new Body(fig, held(fig, log, R, 10)), GRIP = b.fingers.r, wheel = wheelOf(C), exit = wheel.clone().add(V(0, 0, -WHEEL)), rest = exit.clone().add(V(0, -hang - ONE_END, 0));
  const t1 = T.take, t2 = t1 + T.back, t3 = t2 + T.up, t4 = t3 + T.top, t5 = t4 + T.down, H = t5 + T.rest, total = 2 * H;
  // ---------- отрезки: правая сторона с t3 (рукоять у корпуса), потом левая, потом правая до t3 ----------
  const spans = (side) => [['touch', 0, t2], ['up', t2, t3], ['top', t3, t4], ['down', t4, t5], ['rest', t5, H]].map(([id, a, z]) => ({ id, side, a, z }));
  const [r, l] = [spans('r'), spans('l')], order = [...r.slice(2), ...l, ...r.slice(0, 2)];
  let from = 0;
  const phases = order.map(({ id, side, a, z }) => ({ id, side, from: round(from), to: round(from += z - a) }));
  const rhythm = { total: round(total), phases, u: () => 0 };
  // ---------- как меняются доли за одну сторону ----------
  const back = keys([[t1 + 0.35, 0], [t2, 1], [t5 - 0.1, 1], [H - 0.35, 0]]), pull = keys([[t2, 0], [t3, 1], [t4, 1], [t5, 0]]);
  // вес: 1 — на стоящей ноге этой стороны, 0 — поровну, -1 — на той, что сейчас шагнёт (осталось от прошлой стороны)
  const lean = keys([[-0.2, -1], [t1 + 0.05, 1], [t1 + 0.8, 1], [t2 + 0.1, 0], [t5 - 0.1, 0], [t5 + 0.4, 1], [H - 0.2, 1], [H + t1 + 0.05, -1]]);
  const low = keys([[t1 - 0.2, 0], [t1 + 0.7, 1], [t5 + 0.35, 1], [H - 0.05, 0]]); // стоящее колено сгибается, пока другая стопа далеко
  const footBack = ramp(t1 - 0.15, t1 + 1.2), footOn = ramp(t5 - 0.05, H);
  const stay = { x: 0.105, z: 0, yaw: 9 }, behind = { x: 0.125, z: -long, yaw: 17 };
  // назад — на носок, пятка опускается, когда вес переходит на эту стопу; вперёд — отталкивается носком и ставит пятку
  const go = swing(fig, { from: stay, to: behind, tilt: keys([[0, 0], [0.5, 18], [0.76, 24], [1, 0]]), air: [0.11, 0.75], lift: 0.035, peak: 0.45 });
  const come = swing(fig, { from: behind, to: stay, tilt: keys([[0, 0], [0.32, 26], [0.76, -6], [0.92, -6], [1, 0]]), air: [0.3, 0.93], lift: 0.035, peak: 0.45 });

  /** Туловище и ноги: side — рука, которая сейчас работает, x — время от начала её отрезков. */
  const trunk = (side, x) => {
    const k = side === 'r' ? 1 : -1, e = back(x), u = pull(x), w = lean(x), far = e * (1 - u);
    b.pitch = lerp(2, 0, far) - 3 * u; b.yaw = k * (3 * far - 8 * u); b.roll = 0;
    b.spine = { flexion: [0.5, 0.5, 0.5, 0, 0].map((v, i) => lerp(lerp(v, [1, 1.5, 1.5, 0.5, 0][i], far), [0, -1, -2, -2, -1][i], u)), rotation: k * (1.4 * far - 2.2 * u), side_bend: k * (0.8 * far) };
    b.neck = { flexion: lerp(0, 1, far) + 1 * u, rotation: -k * (4 * far - 6.2 * u) * 0.85 - 0, side_bend: -k * 0.8 * far };
    const foot = x < (t2 + t5) / 2 ? go(footBack(x)) : come(footOn(x)), still = footPose(fig, stay), want = V(k * 0.062 * w, 0.866 - 0.034 * low(x) - 0.004 * u - 0.004 * w * w, HZ - long * 0.55 * e - 0.02 * u);
    b.hipsAt(want);
    want.y = hipUnder(b, want.y, { [side]: [side === 'r' ? foot.p : flip(foot.p), 15], [other(side)]: [side === 'r' ? flip(still.p) : still.p, 12] }, want); // таз не выше, чем пускают ноги
    b.hipsAt(want);
    return { one: put(b, side, foot, 8), two: put(b, other(side), still, 6) };
  };
  let HZ = -0.02;
  // ---------- руки ----------
  const mine = (s, v) => (s === 'r' ? v : flip(v)), hangs = {}, bent = {}, state = {}, scap = (s, v) => Object.assign(b.arm[s], v);
  trunk('r', 0);
  for (const s of SIDES) {
    b.setArm(s, { flexion: 3, abduction: 5, rotation: 0, elbow: 15, supination: -80, hand: 4, deviation: 0, protraction: 0, elevation: 0 }); hangs[s] = { ...b.arm[s] };
    b.setArm(s, { flexion: 48, abduction: 14, rotation: 6, elbow: 100, supination: -120, hand: 0, deviation: 0, protraction: 3, elevation: 2 }); bent[s] = { ...b.arm[s] };
  }
  // стоя: центр тяжести над стопами
  for (let i = 0; i < 6; i++) { for (const s of SIDES) b.arm[s] = { ...hangs[s] }; trunk('r', 0); HZ += b.arch(stay) - b.com().z; }
  /** Где рукоять и куда она смотрит, если её держит рука s (в осях правой руки). */
  let R1 = 0.6, FAR = rest;
  const reachFar = () => { const sh = b.joint('upper_arm_r'); FAR = sh.clone().addScaledVector(toWheel(exit, sh), R1); }; // тело — в конце шага назад
  const girdle = (e, u) => ({ protraction: lerp(lerp(4, 9, e), -14, u), elevation: lerp(lerp(8, 10, e), -8, u) });
  const target = (s, x) => {
    const e = back(x), u = pull(x), sh = mine(s, b.joint('upper_arm_' + s)), W = exit;
    const p0 = rest.clone().lerp(FAR, e), p1 = sh.clone().add(V(...n));
    const p = u > 0 ? curve(p0, p0.clone().lerp(p1, 0.55).add(V(-0.015, -0.06, 0.055)), p1, u) : p0, a = rad(lerp(lerp(TURN, 20, e), 80, u));
    return { p, axis: across(V(-Math.cos(a), 0, Math.sin(a)), toWheel(W, p), 0.24 * u), pole: V(-0.6, -1, 0).lerp(V(-1, -0.6, 0.05), e).lerp(V(-0.35, -1, -0.35), u), e, u };
  };
  const hold = (s, x, off = 0, iters = 40) => {
    const g = target(s, x), p = g.p.clone().add(V(0, -0.35, -1).multiplyScalar(off));
    b.arm[s] = { ...state[s] }; scap(s, girdle(g.e, g.u));
    const e = b.reach(s, (h) => [at(h.hold, mine(s, p)), along(h.dir, mine(s, g.axis)), elbowTo(h, mine(s, g.pole), 160)], { iters, lim: { hand: [-36, 36] } });
    state[s] = { ...b.arm[s] };
    return { ...e, p: mine(s, p) };
  };
  // начало подбора: рука тянется к висящей рукояти
  trunk('r', t1);
  for (const s of SIDES) { trunk(s, t1); const g = target(s, t1); b.aimAt(s, mine(s, g.p.clone().add(V(-0.02, -0.03, -0.08))), mine(s, g.pole), 0); state[s] = { ...b.arm[s] }; for (let i = 0; i < 4; i++) hold(s, t1, 0, 150); }
  log(`рукоять висит на ${cm(rest.y)} см, z ${cm(rest.z)}; до неё локоть согнут на ${b.arm.r.elbow.toFixed(0)}°, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  // шаг сделан: рука почти прямая — отсюда длина R1
  trunk('r', t2); scap('r', girdle(1, 0)); reachFar();
  for (let i = 0; i < 12; i++) { const e = hold('r', t2, 0, 80); R1 += (0.5 * (b.arm.r.elbow - 13)) / 1000 - 0; if (e.error > 5) R1 -= 0.002; reachFar(); }
  log(`шаг сделан: плечо — рукоять ${cm(R1)} см, карабин от ролика в ${cm(b.hand('r').hold.distanceTo(exit) - ONE_END)} см (висит в ${cm(hang)}), ${b.text()}`);

  // рука приходит к рукояти раскрытой, накрывает её и смыкает пальцы; уходит в обратном порядке
  const EARLY = 0.4, RISE = keys([[-EARLY, 0], [t1 - 0.36, 1]]), OVER = keys([[t1 - 0.55, 1], [t1 - 0.25, 0]]), close = keys([[t1 - 0.3, 0], [t1, 1]]), spreadIn = keys([[-0.2, 0], [t1 - 0.5, 1]]);
  const open = keys([[0, 1], [0.34, 0]]), OFF_IT = keys([[0.16, 0], [0.5, 1]]), leave = keys([[0.24, 1], [1.6, 0]]), rested = keys([[0.5, 0], [1.15, 1]]);
  /** Рука s в момент времени g всего цикла: x — время от начала отрезков её стороны. */
  const arm = (s, x, iters) => {
    if (x > total - EARLY) x -= total;
    const y = x - H, away = 0.055;
    if (x >= t1 && y < 0) { b.fingers[s] = GRIP; return { ...hold(s, x, 0, iters), on: true }; }
    if (y >= 1.65) { b.fingers[s] = SOFT; b.arm[s] = { ...hangs[s] }; return { on: false }; }
    const [e, w] = y < 0 ? [hold(s, x, away * OVER(x), iters), RISE(x)] : [hold(s, H, away * OFF_IT(y), iters), leave(y)];
    b.fingers[s] = y < 0 ? (x < t1 - 0.3 ? blend(SOFT, OPEN, spreadIn(x)) : blend(OPEN, GRIP, close(x))) : y < 0.34 ? blend(OPEN, GRIP, open(y)) : blend(OPEN, SOFT, rested(y));
    if (w < 1) b.arm[s] = between(between(hangs[s], bent[s], w), between(bent[s], state[s], w), w);
    return { ...e, on: false };
  };
  const q = new THREE.Quaternion(), m = new THREE.Matrix4();
  /** Рукоять для приложения: середина и поворот (ось — x, скоба — y). */
  const turnTo = keys([[0.45, -1], [t1 - 0.45, 1]]); // пока рукоять свободна, она поворачивается к другой руке
  const handle = (s, on, side, x) => {
    const free = rad(TURN * turnTo(x) * (side === 'r' ? 1 : -1));
    let c = rest.clone(), d = V(-Math.cos(free), 0, Math.sin(free));
    if (on) { const h = b.hand(s); c = h.hold.clone().addScaledVector(h.dir, OFF); d = s === 'r' ? h.dir.clone() : h.dir.clone().negate(); }
    const y = exit.clone().sub(c); y.addScaledVector(d, -y.dot(d)).normalize();
    q.setFromRotationMatrix(m.makeBasis(d, y, d.clone().cross(y)));
    return { c, y, q: q.clone() };
  };
  const pose = (t, iters = 40) => {
    const g = (t + t3) % total, side = g < H ? 'r' : 'l', x = g % H, legs = trunk(side, x), res = {};
    for (const s of SIDES) res[s] = arm(s, s === 'r' ? g : (g + H) % total, iters);
    const on = SIDES.find((s) => res[s].on), k = handle(on, !!on, side, x);
    return { at: Object.fromEntries(SIDES.filter((s) => res[s].on).map((s) => [s, res[s].p])), tracks: { handle: k.q }, k, legs, side, x, errors: SIDES.map((s) => res[s].error ?? 0) };
  };
  const N = Math.round(total * 15);
  for (let i = 0; i < N; i++) pose(i / 15);
  let was = null, worst = 0, side = [Infinity, 0];
  const knees = [], ends = [], miss = [], rows = [];
  const { frames, tracks } = b.repeat(rhythm, (t) => {
    const p = pose(t), { c, y, q: k } = p.k;
    if (was && k.dot(was) < 0) k.set(-k.x, -k.y, -k.z, -k.w);
    was = k.clone();
    rows.push(`${t.toFixed(2)} ${p.side} ${p.x.toFixed(2)}: ${p.errors[0].toFixed(1)} ${p.at.r ? (b.hand('r').hold.distanceTo(p.at.r) * 1000).toFixed(1) : '-'} | ${b.text('r')}`); ends.push(c.clone().addScaledVector(y, ONE_END)); worst = Math.max(worst, ...p.errors);
    knees.push([p.side === 'r' ? p.legs.one.knee : p.legs.two.knee, p.side === 'r' ? p.legs.two.knee : p.legs.one.knee]); miss.push(p.legs.one.miss + p.legs.two.miss);
    const m1 = b.com(), foot = lean(p.x) > 0.98 && p.x > t1 ? m1.x * (p.side === 'r' ? 1 : -1) : Infinity; if (foot < side[0]) side = [foot, t];
    return { at: p.at, tracks: { handle: [...c.toArray().map((v) => round(v)), ...k.toArray().map((v) => round(v, 1e5))] } };
  }, { log });
  { // кисти не задевают друг друга, пока меняются
    const part = (s) => b.patch('fore_' + s, new RegExp(`^(forearm|radius|hand|(index|middle|ring|little|thumb)_0\\d)(_ease\\d)?_${s}`)), one = part('r'), two = part('l');
    let near = Infinity, when = 0;
    for (const f of frames.slice(0, frames.length / 2)) { const P = b.surface(one, f.world), Q = b.surface(two, f.world); if (b.hand('r', f.world).hold.distanceTo(b.hand('l', f.world).hold) > 0.4) continue; for (let i = 0; i < P.length; i += 9) for (let j = 0; j < Q.length; j += 9) { const d = (P[i] - Q[j]) ** 2 + (P[i + 1] - Q[j + 1]) ** 2 + (P[i + 2] - Q[j + 2]) ** 2; if (d < near) { near = d; when = f.t; } } }
    log(`между руками не меньше ${cm(Math.sqrt(near))} см (${when.toFixed(2)} с, ${((when + t3) % H).toFixed(2)} с от начала смены)`);
  }
  if (check) log(rows.filter((_, i) => i % 3 === 0).join('\n'));
  log(`ошибка руки до ${worst.toFixed(1)}, колени п/л ${knees.filter((_, i) => i % 6 === 0).map((v) => v.map((e) => e.toFixed(0)).join('/')).join(' ')}, нога не достаёт до ${Math.max(...miss).toFixed(1)} мм, на одной ноге центр тяжести от середины ${cm(side[0])} см`);
  for (const [name, x] of [['взял', t1], ['шаг', t2], ['у корпуса', t3]]) { for (let i = 0; i < 3; i++) pose((x - t3 + total) % total); const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, трос от отвеса ${deg(Math.acos(toWheel(exit, h.hold).y)).toFixed(0)}°, центр тяжести ${cm(b.com().x)} ${cm(b.com().z)}, ${b.text()}`); }
  return { frames, tempo: rhythm, extra: { tracks, levels, gear: [{ ...C, kind: 'cabswap', rope: shortest(C, ends) }] } };
}
