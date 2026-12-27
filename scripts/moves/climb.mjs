// Лазание и кольца: фингерборд, канат, выходы силой на кольцах, щипок блинов.
import { tempo } from './lib/kit.mjs';
import { Body, SIDES, V, Y, cm, lerp, part, rad, xyz } from './lib/climb-board.mjs';
import * as B from './lib/climb-board.mjs';
import * as G from './lib/climb-rings.mjs';
import * as R from './lib/climb-rope.mjs';
import { stand } from './lib/base.mjs';
import { along, elbowTo } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { pinching } from './lib/grips-fingers.mjs';
import { SOFT } from './lib/gait.mjs';
import { byElbow } from './lib/hang.mjs';
import { flowing, track } from './lib/muscleup.mjs';

/** Удержание с дыханием, выход на пол, отдых, снова вис. */
const breath = (t, dur) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);

/** Вис на зацепке H (GRIPS): стопы на полу → колени согнуты, вес на пальцах. half — кисть от середины; hold — сколько секунд удержания в показе; back — на сколько человек стоит дальше от доски, чем висит, м. */
function fingerHang(fig, log, { grip, half = 0.19, hold = 4.4, legs, levels, back = 0, chest = [0, -1], up = [9, -2] }) {
  const H = B.GRIPS[grip](fig, log), b = new Body(fig, H), pole = V(-1, 0, 0.35), P = V(-half, 2.05, 0);
  const pose = (u, t = 99) => {
    const w = breath(t, hold);
    B.trunk(b, { chest: lerp(...chest, u), spine: [0, 0, -0.4 * w, -0.8 * w, -0.4 * w], neck: lerp(-2, 1, u), pro: lerp(3, -3, u), up: lerp(...up, u) + 1.2 * w });
  };
  const feet = B.lifting(b, legs), place = (u, t, o) => { pose(u, t); return B.hang(b, H, { p: P, pole, straight: lerp(17, 7, u), over: H.load - back * (1 - u), after: () => feet(b, u) }, o); };
  // высота доски: человек стоит под ней, колени чуть согнуты, руки почти прямые
  b.shift.y = 0.09; pose(0); b.shift.z = -0.03; feet(b, 0);
  B.start(b, H, 'r', P, pole); b.mirror('r', ['arm']);
  for (let i = 0; i < 12; i++) { place(0, 99, { times: 2, iters: 80 }); const k = b.leg.r.shin.flexion; P.y -= (13 - k) * 0.0011; }
  P.y = B.round(P.y);
  for (const u of [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]) {
    const r = place(u, 99, { times: 4, iters: 80 }), h = b.hand('r'), low = b.gap(b.patch('foot', /^(foot|toes)_r/), B.Y, 0);
    log(`${u}: ошибка ${r.error.toFixed(1)}, кромка мимо на ${(1000 * h.hold.distanceTo(P)).toFixed(2)} мм, колено ${b.leg.r.shin.flexion.toFixed(0)}, стопа над полом ${cm(low)} см, ${B.say(b)}`);
  }
  return cycle(b, log, {
    rhythm: tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: 1.7 }]), levels,
    pose: (u, t) => { place(u, t, { times: 2, iters: 25 }); return { at: { r: P } }; },
    gear: () => [B.board(P.y - H.dy)],
  });
}

/**
 * Подтягивание на зацепке H: кисти стоят, тело поднимается между ними. Пары чисел — [в висе, наверху]; top — на сколько плечевые суставы ниже кромки наверху;
 * лицо проходит перед доской, поэтому корпус чуть отклонён назад.
 */
function fingerPull(fig, log, { grip, half = 0.2, edge, lean, spine, neck, pro, up, pole, top, straight = 6, leg, rhythm, levels }) {
  const H = B.GRIPS[grip](fig, log), b = new Body(fig, H), P = V(-half, edge, 0), mix = (v, k) => v.map((a) => lerp(a[0], a[1], k));
  const posture = (k) => {
    b.pitch = lerp(...lean, k); b.spine = { flexion: mix(spine, k) }; b.neck = { flexion: mix(neck, k) };
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: lerp(...pro, k), elevation: lerp(...up, k) }); b.leg[s] = leg(k, s); }
  };
  const arms = (k, iters) => { const r = B.grab(b, H, 'r', { p: P, pole: pole[0].clone().lerp(pole[1], k) }, { iters }); b.mirror('r', ['arm']); return r; };
  const place = (y, k, times = 2, iters = 30) => { posture(k); for (let i = 0; i < times; i++) { b.shift.y = y; arms(k, iters); b.shift.z += H.load - b.com().z; } return arms(k, iters); };
  const sh = () => b.joint('upper_arm_r').y, board = b.patch('board', /^(head|neck|spine|scapula|clavicle|thigh|upper_arm)/, (p, n) => n[2] > -0.3);
  // насколько голова и грудь не доходят до лица доски, см: считается всё, что выше её низа
  const clear = () => { const S = b.surface(board), y = edge - H.dy + B.BOTTOM - 0.01; let m = -Infinity; for (let i = 0; i < S.length; i += 3) if (S[i + 1] > y) m = Math.max(m, S[i + 2]); return -m * 100; };
  posture(0); b.shift.y = edge - 0.64 - sh(); B.start(b, H, 'r', P, pole[0]); b.mirror('r', ['arm']);
  const hung = B.hang(b, H, { p: P, pole: pole[0], straight }, { times: 8, iters: 120 }), low = b.shift.y, z0 = b.shift.z, arm0 = b.arm.r;
  log(`вис: ошибка ${hung.error.toFixed(1)}, носки над полом ${cm(b.gap(b.patch('foot', /^(foot|toes)_r/), B.Y, 0))} см, ${B.say(b)}`);
  let high = low + edge - top - sh();
  for (let i = 1; i <= 12; i++) { const r = place(lerp(low, high, i / 12), i / 12, 3, 60); if (i % 2 === 0) log(`${(i / 12).toFixed(2)}: ошибка ${r.error.toFixed(1)}, до доски ${clear().toFixed(1)} см, ${B.say(b)}`); }
  for (let i = 0; i < 4; i++) { high += edge - top - sh(); place(high, 1, 3, 60); }
  const bent = b.arm.r.elbow, peak = place(high, 1, 3, 60);
  log(`наверху: ошибка ${peak.error.toFixed(1)}, до доски ${clear().toFixed(1)} см, ${B.say(b)}`);
  if (rhythm.u(0) < 0.5) { b.arm.r = arm0; b.mirror('r', ['arm']); b.shift.z = z0; }
  return cycle(b, log, {
    rhythm, levels, gear: () => [B.board(edge - H.dy)],
    pose: (v) => { const u = byElbow(v, straight, bent); place(lerp(low, high, u), u); return { at: { r: P } }; },
  });
}

/**
 * Стоя под доской: одна рука тянет изо всех сил, тело становится легче и чуть приподнимается на носки, но от пола не отрывается; потом рука опускается и тянет другая.
 * bend — сгиб локтя под нагрузкой, °.
 */
function recruit(fig, log, { half = 0.19, bend = 42, levels }) {
  const H = B.GRIPS.edge(fig, log), b = new Body(fig, H), P = V(-half, 2.0, 0), pole = V(-0.8, -0.2, 0.75), PHASES = [['hold', 'r', 3], ['down', 'r', 0.5], ['touch', 'r', 1.8], ['up', 'l', 0.5], ['hold', 'l', 3], ['down', 'l', 0.5], ['touch', 'l', 1.8], ['up', 'r', 0.5]];
  let from = 0;
  const phases = PHASES.map(([id, side, dur]) => ({ id, side, from: B.round(from), to: B.round(from += dur) })), total = B.round(from);
  // усилие и место руки: на доске 1, опущена 0. Пока одна рука опускается, другая поднимается
  const force = (t, s) => { const p = phases.find((x) => t < x.to) ?? phases.at(-1), k = (t - p.from) / (p.to - p.from); return p.id === 'touch' || p.side !== s ? 0 : p.id === 'hold' ? 1 : p.id === 'up' ? B.s5(k) : 1 - B.s5(k); };
  const up = (t, s) => { const p = phases.find((x) => t < x.to) ?? phases.at(-1), k = (t - p.from) / (p.to - p.from); return p.id !== 'touch' ? +(p.side === s) : p.side === s ? 1 - B.part(k, 0, 0.86) : B.part(k, 0.14, 1); };
  const body = (e, t = 0) => { // e — усилие правой и левой
    const k = e.r + e.l, side = e.r - e.l, w = Math.sin((2 * Math.PI * t) / 1.5) * k;
    b.pitch = lerp(1, -1.5, k); b.roll = 0; b.yaw = 0; b.spine = { flexion: [0, 0, -0.3 * w, -0.4 * w, -0.3 * w], lateral: [0, 0, 0, 0, 0] }; b.neck = { flexion: lerp(0, 2, k) };
    b.steps({ x: 0.105, z: 0, yaw: 9, heel: 11 * k });
    b.hipsAt(V(-0.022 * side, lerp(0.876, 0.899, k), -0.035));
    b.steps({ r: { x: 0.105, z: -0.075, yaw: 9, heel: 11 * k }, l: { x: 0.105, z: -0.075, yaw: 9, heel: 11 * k } });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4 * e[s], elevation: 0 });
  };
  const lift = (t) => { for (const s of SIDES) b.arm[s].elevation = lerp(-2, lerp(10, 1, force(t, s)), up(t, s)); };
  // опущенная рука
  body({ r: 0, l: 0 });
  const hung = { flexion: 4, abduction: 4, rotation: 0, elbow: 14, supination: -72, hand: 4, deviation: 0 }, ends = {};
  b.setArms(hung);
  ends.low = B.state(b, 'r');
  // высота доски — такая, чтобы под нагрузкой локоть был согнут на bend
  body({ r: 1, l: 0 }); lift(0); B.start(b, H, 'r', P, pole);
  let r;
  for (let i = 0; i < 25; i++) { r = B.grab(b, H, 'r', { p: P, pole }, { iters: 80 }); P.y += (b.arm.r.elbow - bend) * 0.0022; }
  P.y = B.round(P.y);
  r = B.grab(b, H, 'r', { p: P, pole }, { iters: 100 });
  ends.load = B.state(b, 'r');
  log(`тянет: ошибка ${r.error.toFixed(1)}, кромка ${cm(P.y)} см, пятка на носках, ${B.say(b)}`);
  // в покое на доске: отсюда рука уходит вниз
  body({ r: 0, l: 0 }); b.arm.r.elevation = 10;
  r = B.grab(b, H, 'r', { p: P, pole }, { iters: 100 });
  ends.top = B.state(b, 'r');
  // описание руки повторяет её не до миллиметра: разница возвращается у самой доски, чтобы локоть не вздрагивал, когда кисть снимается и ложится
  const own = { ...b.rebase('r') };
  B.put(b, 'r', ends.top);
  const near = { ...b.rebase('r') }, gap = own.quat.clone().multiply(near.quat.clone().invert()), one = new B.THREE.Quaternion();
  log(`без усилия: ошибка ${r.error.toFixed(1)}, ${B.say(b)}`);
  log(`опущена: ${B.xyz(ends.low.p)}, локоть ${B.xyz(ends.low.pole)}; на доске ${B.xyz(ends.top.p)}, локоть ${B.xyz(ends.top.pole)}`);
  const a = ends.top, z = ends.low, away = B.passing(a, z, [
    { k: 0.06, p: a.p.clone().add(V(0, -0.003, -0.034)), pole: a.pole }, { k: 0.17, p: a.p.clone().add(V(-0.015, -0.1, -0.035)), pole: V(-0.88, -0.2, 0.42) },
    { k: 0.46, p: V(-0.3, 1.55, 0.08), pole: V(-0.9, -0.45, 0.05) }, { k: 0.73, p: V(-0.35, 1.2, 0.17), pole: V(-0.6, -0.55, -0.45) },
  ]), mir = (v) => ({ ...v, p: B.flip(v.p), pole: B.flip(v.pole) });
  const between = (v, w, f) => ({ p: v.p.clone().lerp(w.p, f), pole: v.pole.clone().lerp(w.pole, f).normalize(), ...Object.fromEntries(['supination', 'hand', 'deviation'].map((d) => [d, lerp(v[d], w[d], f)])) }); // кисть на полке: начало подбора зависит только от усилия
  return cycle(b, log, {
    rhythm: { total, phases, u: () => 0 }, levels, gear: () => [B.board(P.y - H.dy)],
    pose: (_, t) => {
      const e = { r: force(t, 'r'), l: force(t, 'l') }, hold = {};
      body(e, t); lift(t);
      for (const s of SIDES) {
        const k = up(t, s);
        if (k > 0.9999) { const v = between(ends.top, ends.load, force(t, s)); B.put(b, s, s === 'r' ? v : mir(v)); B.grab(b, H, s, { p: P, pole }, { iters: 40 }); hold[s] = s === 'r' ? P : B.flip(P); } else { const v = away(1 - k); B.put(b, s, s === 'r' ? v : mir(v)); const w = B.part(k, 0.55, 1), h = b.rebase(s); h.quat.premultiply(one.clone().slerp(s === 'r' ? gap : B.flipQ(gap), w)); h.elbow += (own.elbow - near.elbow) * w; }
        b.fingers[s] = B.mixed(SOFT, H.grip, B.part(k, 0.55, 0.97));
      }
      return { at: hold };
    },
  });
}

const REST = { spread: 1.2, foot: -34, over: 0, z: 0, tilt: 0 };
/** Выход силой на кольцах, опорные позы от виса до упора: сначала подтянуться, локти к рёбрам; потом грудь проходит между кольцами вперёд, локти — назад и вверх; потом выжать себя. */
const RINGUP = [
  { ...REST, k: 0, straight: 6, x: 0.24, turn: 30, pitch: 2, spine: [0, 0, -1, -1, 0], neck: [-1, -1, -1], pro: 4, up: 6, thigh: 8, knee: 6, pole: V(-0.9, 0, 0.3), hand: 50 },
  { ...REST, k: 0.28, y: -0.27, x: 0.23, turn: 34, pitch: -12, spine: [0, 0, -1, -2, -1], neck: [-1, -1, -1], pro: -4, up: 0, thigh: 22, knee: 12, pole: V(-0.1, -1, 0.45), hand: 46 },
  { ...REST, k: 0.46, y: -0.1, x: 0.235, turn: 52, pitch: -16, spine: [1, 1, 0, 0, 0], neck: [0, 0, 0], pro: -6, up: -2, thigh: 42, knee: 22, pole: V(-0.1, -1, -0.05), hand: 34 },
  { ...REST, k: 0.56, y: 0.01, x: 0.26, turn: 84, pitch: -8, spine: [2, 3, 3, 2, 1], neck: [1, 1, 1], pro: -4, up: 0, thigh: 60, knee: 34, pole: V(-0.1, -0.8, -0.8), hand: 16, tilt: 6 },
  { ...REST, k: 0.64, y: 0.1, x: 0.304, turn: 122, pitch: 12, spine: [2, 3, 3, 3, 2], neck: [-1, -1, -1], pro: -3, up: 2, thigh: 58, knee: 34, pole: V(-0.15, -0.1, -1), hand: -10, tilt: 17 },
  { ...REST, k: 0.72, y: 0.15, x: 0.311, turn: 146, pitch: 30, spine: [2, 2, 2, 2, 1], neck: [-5, -5, -5], pro: -4, up: 2, thigh: 46, knee: 28, pole: V(-0.15, 0.4, -1), hand: -26, tilt: 19 },
  { ...REST, k: 0.86, y: 0.35, x: 0.29, turn: 146, pitch: 20, spine: [1, 1, 1, 1, 0], neck: [-4, -4, -4], pro: -2, up: 0, thigh: 24, knee: 14, pole: V(-0.2, 0.2, -1), hand: -36, tilt: 20 },
  { ...REST, k: 1, straight: 6, x: 0.27, turn: 176, pitch: 4, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], pro: 2, up: -8, thigh: 2, knee: 4, pole: V(-0.5, 0, -1), hand: -44, tilt: 18 },
];
/** Мышцы выхода силой. */
const PULLPRESS = { latissimus_dorsi: 1, triceps: 0.9, chest: 0.85, teres_major: 0.7, deltoid_anterior: 0.5, biceps: 0.5, brachialis: 0.4, rhomboids: 0.4, trapezius_lower: 0.45, forearm: 0.5, abs: 0.35 };

/** Медленный выход силой: поза в любой доле пути, без остановок и рывков. */
function strictPath(R, log, keys = RINGUP) {
  const { list, show } = G.ringPath(R, keys, log), at01 = track(list), n = 30, ways = [0], spots = [];
  for (let i = 0; i <= n; i++) {
    const r = R.place(at01(i / n), i ? 3 : 8, i ? 60 : 150), now = ['upper_arm_r', 'thigh_r', 'foot_r', 'forearm_r'].map((j) => R.b.joint(j));
    if (i) ways.push(ways.at(-1) + now.reduce((t, q, j) => t + q.distanceTo(spots[j]) * [1, 1, 0.5, 1.6][j], 0));
    spots.splice(0, 4, ...now);
    if (i % 3 === 0) show(i / n, r);
  }
  return { flow: flowing(at01, ways, 0.05), list };
}
const onStraps = (R, p) => { const r = R.place(p, 2, 25); return { at: { r: r.P }, tracks: { ring: r.ring.track } }; };

function strictRings(fig, log, { rhythm, levels }) {
  const R = G.onRings(fig, log, { height: 2.06 }), { flow } = strictPath(R, log);
  return cycle(R.b, log, { rhythm, levels, gear: () => [{ kind: 'swingrings', ...G.RINGS }], pose: (u) => onStraps(R, flow(u)) });
}

/**
 * Выход силой с махом: kip — опорные позы по времени (k — секунды, 0 — ноги вылетели вперёд; первая — вис, последняя — упор), потом упор rest секунд и медленно вниз за down секунд, как в строгом выходе.
 */
function kipRings(fig, log, { kip, rest = 0.5, down = 2.8, hang = 0.2, levels }) {
  const R = G.onRings(fig, log, { height: 2.06 }), { flow } = strictPath(R, log), { list, show } = G.ringPath(R, kip, log), way = track(list), up = kip.at(-1).k, swing = -kip[0].k, total = B.round(up + rest + down + hang + swing), N = Math.round(total * 100);
  const raw = (t) => (t < up ? way(t) : t < up + rest ? flow(1) : t < up + rest + down ? flow(1 - B.s5((t - up - rest) / down)) : t < total - swing ? flow(0) : way(t - total));
  // сглаживание по кругу: поза от взмаха к подтягиванию меняется без изломов
  const flat = (p) => Object.values(p).flatMap((v) => (v.isVector3 ? v.toArray() : v)), rows = Array.from({ length: N }, (_, i) => flat(raw((i / N) * total))), W = Array.from({ length: 37 }, (_, i) => Math.exp(-(((i - 18) / 6.5) ** 2) / 2)), sum = W.reduce((t, v) => t + v, 0);
  const table = rows.map((r, i) => r.map((_, j) => W.reduce((t, w, k) => t + w * rows[(i + k - 18 + N) % N][j], 0) / sum)), like = way(0);
  const at = (t) => { const x = ((((t / total) % 1) + 1) % 1) * N, i = Math.floor(x) % N, v = table[i].map((a, j) => lerp(a, table[(i + 1) % N][j], x - Math.floor(x))); let c = 0; return Object.fromEntries(Object.entries(like).map(([f, o]) => { const m = o.isVector3 ? 3 : Array.isArray(o) ? o.length : 1, p = v.slice(c, (c += m)); return [f, o.isVector3 ? V(...p) : Array.isArray(o) ? p : p[0]]; })); };
  R.place(at(total - swing - hang / 2), 10, 150);
  for (let t = total - swing - hang / 2, i = 0; t < total + up; t += 0.02, i++) { const r = R.place(at(t), 3, 60); if (i % 7 === 0) show(t - total, r); }
  for (let t = up; t < total; t += 0.03) R.place(at(t), 3, 40);
  const phases = [['up', 0, up], ['top', up, up + rest], ['down', up + rest, total - swing - hang], ['touch', total - swing - hang, total]].map(([id, from, to]) => ({ id, side: 'r', from: B.round(from), to: B.round(to) }));
  return cycle(R.b, log, { rhythm: { total, phases, u: () => 0 }, levels, warm: false, gear: () => [{ kind: 'swingrings', ...G.RINGS }], pose: (_, t) => onStraps(R, at(t)) });
}

/** Мах: вис → прогиб, ноги позади → ноги вперёд и вверх, голова и грудь назад → грудь проходит над кольцами → упор. */
const KIP = [
  { ...RINGUP[0], k: -1.75 },
  { ...REST, k: -1.05, straight: 6, x: 0.24, turn: 30, pitch: 13, spine: [-5, -6, -6, -5, -3], neck: [-4, -4, -4], pro: 2, up: 6, thigh: -14, knee: 32, pole: V(-0.9, 0, 0.3), hand: 50, over: 0.02 },
  { ...REST, k: -0.56, straight: 8, x: 0.24, turn: 40, pitch: -5, spine: [0, 0, 0, 0, 0], neck: [-3, -3, -3], pro: 2, up: 5, thigh: 18, knee: 20, pole: V(-0.8, -0.3, 0.35), hand: 50 },
  { ...REST, k: -0.24, y: -0.44, x: 0.237, turn: 46, pitch: -22, spine: [2, 2, 1, 0, 0], neck: [-3, -3, -3], pro: 0, up: 3, thigh: 48, knee: 15, pole: V(-0.55, -0.65, 0.4), hand: 48 },
  { ...REST, k: 0, y: -0.36, x: 0.235, turn: 50, pitch: -34, spine: [2, 2, 0, -1, -1], neck: [-3, -3, -3], pro: -3, up: 0, thigh: 68, knee: 12, pole: V(-0.3, -1, 0.45), hand: 46 },
  { ...REST, k: 0.33, y: -0.12, x: 0.235, turn: 54, pitch: -30, spine: [2, 2, 1, 0, 0], neck: [-1, -1, -1], pro: -6, up: -2, thigh: 80, knee: 18, pole: V(-0.1, -1, 0), hand: 36 },
  { ...RINGUP[3], k: 0.58, pitch: -14, thigh: 72, knee: 28 },
  { ...RINGUP[4], k: 0.86, thigh: 58, knee: 30 },
  { ...RINGUP[5], k: 1.1, thigh: 40, knee: 24 },
  { ...RINGUP[6], k: 1.5, thigh: 20, knee: 12 },
  { ...RINGUP[7], k: 1.95 },
];

/** Щипок стоя: по два сложенных блина в каждой руке. Постоять с ними, поставить на опоры по бокам и снова поднять. x — блины от середины, м. */
function pinchHold(fig, log, { x = 0.315, wide = 0.036, r = 0.1625, kg, hold = 4, levels }) {
  const H = pinching(fig, { wide, r, fingers: [[27, 6, 3], [29, 8, 4], [28, 8, 4], [25, 6, 3]], thumb: [6, 30, 30, 2, 2], tilt: -32 }, log), b = new Body(fig, { grip: H.grip, offset: H.offset, slant: H.slant }), P = V(-x, 0.7, 0.03);
  const pose = (u, t = 99, iters = 40) => {
    const w = breath(t, hold);
    stand(b, { feet: { x: 0.12, z: 0, yaw: 10 }, hip: lerp(0.745, 0.874, u), lean: lerp(24, 0, u), spine: [0, 0, -0.4 * w, -0.8 * w, -0.5 * w], neck: lerp(-5, 0, u) });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, -3, u), elevation: lerp(-2, -4, u) + 0.8 * w });
    b.reach('r', (h) => [(h.hold.x - P.x) * 1000, (h.hold.z - P.z) * 1000, along(h.dir, V(0, 0, -1)), along(H.down.clone().transformDirection(h.m), V(0, -1, 0)), elbowTo(h, V(-0.6, 0, -1), 160), (h.a.elbow - 6) * 3], { iters, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    P.y = b.hand('r').hold.y;
    return { at: { r: P.clone() }, tracks: { pinch: P.toArray().map((v) => B.round(v)) } };
  };
  b.setArms({ flexion: 0, abduction: 14, elbow: 10, supination: -80 });
  pose(1, 99, 150); P.z = b.joint('upper_arm_r').z + 0.03;
  for (let k = 0; k <= 10; k++) pose(1 - k / 10, 99, 100);
  const low = P.y - 2 * r;
  log(`блины стоят на высоте ${cm(low)} см, ${b.text()}`);
  for (let k = 0; k <= 10; k++) pose(k / 10);
  const legs = b.surface(b.patch('leg', /^(thigh|shin|pelvis)_?r?/));
  let out = Infinity;
  for (let i = 0; i < legs.length; i += 3) if (legs[i + 1] > P.y - 2 * r && legs[i + 1] < P.y) out = Math.min(out, legs[i] - (P.x + wide / 2));
  log(`стоя: низ блинов на высоте ${cm(P.y - 2 * r)} см, от ног ${cm(out)} см, ${b.text()}`);
  return cycle(b, log, {
    rhythm: tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.6 }]), pose, levels,
    gear: () => [{ kind: 'pinchpair', kg, r, wide }, ...[-1, 1].map((s) => ({ kind: 'stepbox', top: B.round(low), width: 0.24, depth: 0.42, at: [B.round(s * (x + 0.035)), B.round(P.z)] }))],
  });
}

const down = V(0, -1, 0), LEG = /^(shin|foot|toes)_r/;
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

/** Стопа: yaw — носок наружу (минус — внутрь), pitch — носок ниже пятки, °; считается для правой, для левой отражается. */
const footQ = (b, s, yaw, pitch, roll = 0) => {
  const g = s === 'r' ? -1 : 1, d = V(g * Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), toe = d.clone().multiplyScalar(Math.cos(rad(pitch))).addScaledVector(Y, -Math.sin(rad(pitch))), up = d.multiplyScalar(Math.sin(rad(pitch))).addScaledVector(Y, Math.cos(rad(pitch)));
  if (roll) up.applyAxisAngle(toe, rad(roll));
  return R.footTurn(b, s, up, toe);
};

/**
 * Лазание по канату: колени к груди, канат зажат стопами → ноги выпрямляются → руки по очереди выше → спуск на руках, стопы скользят по канату → колени снова вверх.
 * stride — на сколько поднимается тело, high — правая кисть внизу, gap — левая ниже неё, bar — высота балки, end — на какой высоте кончается канат, м.
 */
function ropeClimb(fig, log, { stride = 0.43, high = 2.06, gap = 0.2, bar = 2.9, end = 0.085, levels }) {
  const H = R.ropeHand(fig, log), b = new Body(fig, H()), S = stride, r = R.LINE.r;
  // ход повтора, с: ноги выпрямляются, правая рука, левая рука, пауза, спуск — левая, правая, колени вверх
  const T = { stand: [0.3, 1.5], right: [1.5, 2.35], left: [2.2, 3.05], leftDown: [3.35, 4.2], rightDown: [4.15, 5.1], sink: [4.1, 5.7], tuck: [5.7, 7.1] }, total = 7.4;
  const p = (t, k) => part(t, ...T[k]);
  const state = (t) => ({
    tuck: 1 - p(t, 'stand') + p(t, 'tuck'), rise: p(t, 'stand') - p(t, 'sink'), feet: 1 - p(t, 'sink') + p(t, 'tuck'),
    loose: part(t, 3.2, 3.7) * (1 - part(t, 6.8, 7.25)),
  });
  const hands = (t) => {
    const up = R.shift(t, T.right), dn = R.shift(t, T.rightDown), lu = R.shift(t, T.left), ld = R.shift(t, T.leftDown);
    return { r: { y: high + S * (up.go - dn.go), out: Math.max(up.out, dn.out), open: Math.max(up.open, dn.open) }, l: { y: high - gap + S * (lu.go - ld.go), out: Math.max(lu.out, ld.out), open: Math.max(lu.open, ld.open) } };
  };
  const POSE = { tuck: { pitch: -17, spine: [6, 6, 5, 3, 1], neck: [-3, -4, -4], pro: 4, up: 6 }, hang: { pitch: -5, spine: [0, 0, 0, 0, 0], neck: [-3, -3, -3], pro: 2, up: 6 } };
  const posture = (k) => {
    b.pitch = lerp(POSE.hang.pitch, POSE.tuck.pitch, k); b.spine = { flexion: mix(POSE.hang.spine, POSE.tuck.spine, k) }; b.neck = { flexion: mix(POSE.hang.neck, POSE.tuck.neck, k) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(POSE.hang.pro, POSE.tuck.pro, k), elevation: lerp(POSE.hang.up, POSE.tuck.up, k) });
  };
  const Ys0 = high - 0.5, F0 = 0.235;
  const RIGHT = { x: -0.058, z: -0.03, yaw: -4, pitch: 32 }, LEFT = { x: -0.012, dy: 0.073, dz: 0.055, yaw: -30, pitch: 32, roll: -12 };
  const legs = (k) => {
    const y = F0 + S * k.feet, q = footQ(b, 'r', RIGHT.yaw, RIGHT.pitch), lq = footQ(b, 'l', LEFT.yaw, LEFT.pitch, LEFT.roll);
    const a = b.legTo('r', { p: V(RIGHT.x, y, RIGHT.z), q, pole: V(-0.42, 0.2, 1) });
    const c = b.legTo('l', { p: V(LEFT.x + 0.05 * k.loose, y + LEFT.dy + 0.045 * k.loose, RIGHT.z + LEFT.dz + 0.01 * k.loose), q: lq, pole: V(0.42, 0.2, 1) });
    return [a, c];
  };
  const place = (t, times = 2, iters = 30) => {
    const k = state(t), h = hands(t);
    posture(k.tuck);
    let L, e = {};
    for (let i = 0; i <= times; i++) {
      const sh = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
      b.shift.y += Ys0 + S * k.rise - sh.y;
      L = legs(k);
      b.shift.z += -0.125 - b.com().z;
      L = legs(k);
    }
    for (const s of SIDES) {
      const g = s === 'r' ? -1 : 1, { y, out, open } = h[s];
      b.grasp(H(1 - part(y - b.joint('upper_arm_' + s).y, -0.1, 0.32), open), [s]);
      e[s] = iters ? R.hold(b, s, { p: V(g * 0.075 * out, y, -0.03 * out), d: down, pole: V(g * 0.6, -0.7, 0.8), free: out }, iters).error : 0;
    }
    return { k, h, L, e, p: { r: V(-0.075 * h.r.out, h.r.y, -0.03 * h.r.out), l: V(0.075 * h.l.out, h.l.y, -0.03 * h.l.out) } };
  };
  const wrap = R.legWrap(fig);
  const line = (t, { k, h }) => {
    const w = b.world(), skin = b.fig.surface(w, b.patch('wrapped', LEG)), f = (x, y) => lerp(x, y, 1 - k.tuck); // первое — подтянутые колени, второе — прямые ноги
    const guess = wrap(b, w, { from: [f(0.62, 0.08), f(215, 272)] }), low = Math.min(h.r.y, h.l.y) - 0.07, top = V(0, bar - R.LINE.eye, 0), exit = guess.at(-1), tail = exit.clone().add(V(0.002, -0.07, 0));
    return [top, V(0, low + 0.3, 0), V(0, low + 0.1, 0), V(0, low, 0), ...R.wound([...guess, tail], skin, r, { iters: 5, pull: 0.12 })];
  };
  for (const s of SIDES) { b.aimAt(s, V(s === 'r' ? -0.06 : 0.06, 1.95, 0), V(s === 'r' ? -0.6 : 0.6, -0.7, 0.8), 0); b.arm[s].supination = -40; }
  for (let i = 0; i < 4; i++) place(T.tuck[0], 4, 80);
  const parts = [['прав. голень и стопа', /^(shin|foot|toes)_r/], ['левая стопа', /^(foot|toes)_l/], ['левая голень', /^shin_l/], ['бёдра', /^thigh/], ['корпус', /^(pelvis|spine|scapula|clavicle)/], ['голова', /^(head|neck)/], ['руки', /^(upper_arm|forearm|radius)/]];
  for (let i = 0; i <= Math.round(total / 0.05); i++) {
    const t = (T.tuck[0] + i * 0.05) % total, s = place(t, 3, 60);
    if (i % 7) continue;
    const pts = line(t, s), h = b.hand('r');
    log(`${t.toFixed(2)}: ошибка рук ${s.e.r.toFixed(1)} ${s.e.l.toFixed(1)}; колени ${s.L.map((v) => `${v.knee.toFixed(0)}${v.miss > 0.5 ? ' не достаёт ' + v.miss.toFixed(0) : ''}`)}; плечо ${xyz(h.shoulder)}, таз ${xyz(b.hips())}, голеностоп ${xyz(b.joint('foot_r'))}\n   правая ${b.text('r')}; левая ${b.text('l')}\n   канат до конца ${cm(R.long(pts))}, ниже оси ${cm(pts.at(-1).y)}; зазоры, мм: ${R.nearText(R.near(b, pts, parts))}`);
  }
  // запас каната: сколько его уходит на виток вокруг ноги
  const s0 = place(T.tuck[0], 3, 60), p0 = line(T.tuck[0], s0), rope = R.long(p0) + p0.at(-1).y - end;
  const arms = R.calmArms(b, total, (t) => place(t, 2, 30), { from: T.tuck[0] });
  const phases = [['up', 0, T.stand[1]], ['top', T.stand[1], T.leftDown[0]], ['down', T.leftDown[0], T.tuck[0]], ['touch', T.tuck[0], total]].map(([id, from, to]) => ({ id, side: 'r', from: B.round(from), to: B.round(to) }));
  return cycle(b, log, {
    rhythm: { total, phases, u: () => 0 }, levels, gear: () => [{ kind: 'climbline', bar, barR: R.LINE.barR, z: 0, r, long: B.round(rope) }],
    pose: (_, t) => { arms(t, place(t, 2, 0).p); const s = place(t, 2, 0); arms(t, s.p); return { at: s.p, tracks: R.flat(line(t, s)) }; },
  });
}

/**
 * Канат на балке, пятки на краю тумбы: прямое тело откидывается назад, кисти по очереди спускаются по канату; потом так же вверх.
 * lean — наклон тела наверху и внизу от отвеса, °; top — высота тумбы; z — где над ней висит канат; count — сколько перехватов в одну сторону, slot — сколько длится один, с;
 * near — на каком расстоянии от плеч по канату берётся кисть: стоя и когда тело откинулось, м; first и final — где правая и левая кисть наверху и внизу; stay — паузы внизу и наверху, с.
 */
function ropeLean(fig, log, { lean = [12, 81], top = 0.45, z = 0.12, count = 8, slot = 0.52, near = [-0.03, 0.235], first = [0.3, 0.12], final = [0.37, 0.25], stay = [0.6, 0.5], spare = 0.08, levels }) {
  const H = R.ropeHand(fig, log), b = new Body(fig, H()), r = R.LINE.r, A = V(0, R.LINE.bar - R.LINE.eye, z), heel = b.patch('heel', /^foot_r/, (q) => q[2] < 0.05), CONTACT = 0.035, go = count * slot, total = Math.round((stay[0] + stay[1] + 2 * go) * 15) / 15;
  const down1 = (t) => (t < stay[0] ? 1 : t < stay[0] + go ? 1 - (t - stay[0]) / go : t < total - go ? 0 : (t - total + go) / go); // доля пути вниз: 0 — стоя, 1 — внизу
  const ease = (x) => { const e = 0.16, v = 1 / (1 - e), y = Math.min(x, 1 - x), q = y < e ? (v * y * y) / (2 * e) : v * (y - e / 2); return x < 0.5 ? q : 1 - q; };
  const axes = (a) => ({ up: V(0, Math.cos(rad(a)), -Math.sin(rad(a))), n: V(0, Math.sin(rad(a)), Math.cos(rad(a))) }); // к макушке и вперёд от груди
  const rest = fig.pose({}).world[b.id('foot_r')].clone().invert(), under = V(0, -0.035, -0.022);
  const body = (a, far = { r: 0.2, l: 0.2 }) => {
    const k = part(a, 60, 12), flat = part(a, 28, lean[0]);
    b.pitch = -a; b.spine = { flexion: [-1, -1, -1, -1, -1] }; b.neck = { flexion: lerp(5, 2, k) };
    for (const s of SIDES) {
      Object.assign(b.arm[s], { protraction: lerp(-5, 9, part(far[s], 0.12, 0.46)), elevation: 1 });
      b.leg[s] = { thigh: { flexion: -1, abduction: 3 }, shin: { flexion: 2 }, foot: { dorsiflexion: lerp(4, 4.5 - a, flat) }, toes: {} };
    }
    // пятка на краю тумбы: нижняя точка — на её верху, а сама пятка стоит на месте
    for (let i = 0; i < 2; i++) { b.shift.y += top - 0.004 - b.gap(heel, Y, 0); const w = b.world(), m = w[b.id('foot_r')]; b.shift.z += CONTACT - (b.joint('foot_r', w).z + under.clone().transformDirection(m.clone().multiply(rest)).z * under.length()); }
  };
  // куда тянет канат: стоя он висит перед грудью, у откинувшегося тела идёт к верху груди
  const aimed = (a) => { const { up, n } = axes(a), S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), Q = S.addScaledVector(n, lerp(0.055, 0.26, part(a, 66, lean[0]))).addScaledVector(up, -0.08 * part(a, 20, 60)), d = Q.sub(A), D = d.length(); return { up, n, D, d: d.divideScalar(D) }; };
  const angle = (x) => lerp(lean[0], lean[1], ease(x)), D = Array.from({ length: 81 }, (_, i) => { body(angle(i / 80)); return aimed(angle(i / 80)).D; }), deep = (x) => { const i = Math.min(79, Math.max(0, Math.floor(x * 80))); return lerp(D[i], D[i + 1], x * 80 - i); };
  // перехваты по пути вниз: правая первой
  const marks = { r: [D[0] - first[0]], l: [D[0] - first[1]] }, moves = [], W = 1.3 / (count + 0.3), next = (1 - W) / (count - 1); // W — доля пути на один перехват: следующая кисть начинает раскрываться, когда эта уже берётся
  for (let i = 0; i < count; i++) {
    const s = i % 2 ? 'l' : 'r', o = i % 2 ? 'r' : 'l', x = i * next + W, to = i < count - 2 ? Math.max(deep(x) - lerp(near[0], near[1], part(angle(x), 14, 40)), marks[o].at(-1) + 0.12) : D[80] - final[i - count + 2];
    moves.push({ s, from: marks[s].at(-1), to, was: marks[o].at(-1), at: i * next, w: W });
    marks[s].push(to);
  }
  const last = Math.max(marks.r.at(-1), marks.l.at(-1)), rope = B.round(last + 0.05 + spare);
  const cosine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const hands = (x) => {
    const out = { r: { s: marks.r[0], out: 0, open: 0 }, l: { s: marks.l[0], out: 0, open: 0 }, hold: marks.l[0] };
    for (const m of moves) {
      const u = (x - m.at) / m.w;
      if (u <= 0) break;
      out[m.s] = { s: lerp(m.from, m.to, cosine((u - 0.09) / 0.84)), out: part(u, 0.05, 0.46) * (1 - part(u, 0.54, 0.96)), open: part(u, 0, 0.45) * (1 - part(u, 0.55, 1)) };
      out.hold = lerp(m.was, m.to, part(u, 0.45, 1));
    }
    return out;
  };
  const place = (t, iters = 30) => {
    const x = down1(t), a = angle(x), g = hands(x), e = {};
    body(a, { r: deep(x) - g.r.s, l: deep(x) - g.l.s });
    const { up, n, D: long, d } = aimed(a), feet = V(0, d.z, -d.y); // поперёк каната, к ногам
    for (const s of SIDES) {
      const q = g[s], m = s === 'r' ? -1 : 1, far = long - q.s, p = A.clone().addScaledVector(d, q.s).add(V(m * 0.085 * q.out, 0, 0)).addScaledVector(feet, 0.03 * q.out);
      b.grasp(H(1 - part(far, -0.25, 0.2), q.open), [s]);
      e[s] = { error: iters ? R.hold(b, s, { p, d, pole: V(m * 0.9, 0, 0).addScaledVector(d, 0.7).addScaledVector(feet, 0.85), free: q.out, lim: { supination: [-150, 10] } }, iters).error : 0, p, far };
    }
    return { x, a, g, d, e, up, n, p: { r: e.r.p, l: e.l.p } };
  };
  // передняя сторона тела под канатом: насколько она выступает от прямой пятка — макушка на каждой высоте; между голенями её нет, туда канат проваливается
  body(lean[0]);
  const front = (() => {
    const { up, n } = axes(lean[0]), P = b.surface(b.patch('front', /^(pelvis|spine|scapula|clavicle|thigh|shin|neck|head)/)), C = V(0, top, CONTACT), count = 64, row = new Array(count).fill(-1), v = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i]) > 0.034) continue; v.set(0, P[i + 1], P[i + 2]).sub(C); const j = Math.round(v.dot(up) / 0.03); if (j >= 0 && j < count) row[j] = Math.max(row[j], v.dot(n)); }
    row.splice(0, count, ...row.map((v, j) => Math.max(v, row[j - 1] ?? -1, row[j + 1] ?? -1))); // канат толстый: ложится на выступы, а не между ними
    return (q) => { const j = Math.min(count - 2, Math.max(0, q / 0.03)), i = Math.floor(j); return Math.min(row[i], row[i + 1]) < 0 ? Math.max(row[i], row[i + 1]) : lerp(row[i], row[i + 1], j - i); };
  })();
  const tail = R.slack({ length: rope }), box = [CONTACT - 0.03, CONTACT + 0.29], samples = [0, 0.4, 0.75, ...Array.from({ length: 19 }, (_, i) => lerp(0.9, rope, i / 18))];
  const line = (s) => {
    const C = V(0, top, CONTACT), v = V(0, 0, 0);
    const push = (p) => {
      p.x = 0; v.copy(p).sub(C);
      const q = v.dot(s.up), f = front(q), o = v.dot(s.n);
      if (f > 0 && q > 0.08 && o < f + r + 0.006 && o > f - 0.12) p.addScaledVector(s.n, f + r + 0.006 - o);
      if (p.z > box[0] && p.z < box[1] && p.y < top + r && p.y > top - 0.12) p.y = top + r;
    };
    tail.step((q) => A.clone().addScaledVector(s.d, q), s.g.hold + 0.05, push, 1 / 15);
    return tail.read(samples);
  };
  const start = stay[0] + go + stay[1] / 2;
  body(lean[0]);
  for (const s of SIDES) { const m = s === 'r' ? -1 : 1; b.aimAt(s, V(m * 0.05, A.y - marks[s][0] - 0.02, z - 0.06), V(m * 0.4, -0.7, 0.9), 0); b.arm[s].supination = -40; }
  for (let i = 0; i < 5; i++) place(start, 90);
  log(`канат ${rope} м; перехваты: ${moves.map((m) => `${m.s === 'r' ? 'П' : 'Л'} ${m.from.toFixed(2)}→${m.to.toFixed(2)}`).join(', ')}`);
  for (let i = 0; i <= Math.round(total * 15); i++) {
    const t = (start + i / 15) % total, s = place(t, 40), pts = line(s);
    if (i % 4 === 0) log(`${t.toFixed(2)}: наклон ${s.a.toFixed(0)}, ошибка рук ${s.e.r.error.toFixed(1)} ${s.e.l.error.toFixed(1)}, до плеч по канату ${cm(s.e.r.far)} ${cm(s.e.l.far)}, держат до ${cm(s.g.hold)}, плечо ${xyz(b.joint('upper_arm_r'))}\n   правая ${b.text('r')}, локоть ${xyz(b.joint('forearm_r'))}; левая ${b.text('l')}, локоть ${xyz(b.joint('forearm_l'))}\n   канат ${pts.slice(6).filter((_, j) => j % 3 === 0).map((p) => `${cm(p.y)} ${cm(p.z)}`).join(' | ')}`);
  }
  const arms = R.calmArms(b, total, (t) => place(t, 30), { from: start });
  const phases = [['hold', 0, stay[0]], ['up', stay[0], stay[0] + go], ['top', stay[0] + go, total - go], ['down', total - go, total]].map(([id, from, to]) => ({ id, side: 'r', from: B.round(from), to: B.round(to) }));
  return cycle(b, log, {
    rhythm: { total, phases, u: () => 0 }, levels,
    gear: () => [{ kind: 'climbline', bar: R.LINE.bar, barR: R.LINE.barR, z, r, long: rope }, { kind: 'squatbox', top, width: 0.62, depth: 0.32, z: B.round(box[1]) }],
    pose: (_, t) => { const s = place(t, 0); arms(t, s.p); return { at: s.p, tracks: R.flat(line(s)) }; },
  });
}

const GRIPFORCE = { forearm: 1, latissimus_dorsi: 0.35, teres_major: 0.3, trapezius_lower: 0.3 };

export const moves = {
  // Раскрытые ладони лежат на скруглённом верхнем крае доски: держит трение, а не кромка
  'n1071': (fig, log) => fingerHang(fig, log, { grip: 'sloper', back: 0.03, legs: { knee: 78, swing: 12, z: -0.09 }, levels: GRIPFORCE }),

  // Последние фаланги на полке 20 мм, средние суставы согнуты почти под прямым углом, большой палец свободен
  'n1073': (fig, log) => fingerHang(fig, log, { grip: 'edge', legs: { knee: 74, swing: 8 }, levels: GRIPFORCE }),

  // Полка 40 мм: на ней помещаются две фаланги, подбородок поднимается до пальцев, лицо проходит перед доской
  'n1074': (fig, log) => fingerPull(fig, log, {
    grip: 'deep', edge: 2.24, half: 0.21, lean: [1, -13], spine: [[1, 1], [1, 0], [0, -2], [0, -2], [0, -1]], neck: [[-1, -2], [-1, -2], [-1, -1]], pro: [4, -10], up: [4, -6],
    pole: [V(-1, 0, 0.35), V(-0.3, -1, 0.35)], top: 0.17, leg: (k) => ({ thigh: { flexion: lerp(20, 34, k), abduction: 2 }, shin: { flexion: lerp(46, 52, k) }, foot: { dorsiflexion: -26 }, toes: { extension: -8 } }),
    rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }]),
    levels: { latissimus_dorsi: 1, forearm: 1, teres_major: 0.8, biceps: 0.5, brachialis: 0.5, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4 },
  }),

  // Стоя под доской: одна рука с согнутым локтем тянет изо всех сил, пятки чуть отрываются, стопы остаются на полу; потом другая
  'n1193': (fig, log) => recruit(fig, log, { levels: { forearm: 1, latissimus_dorsi: 0.55, teres_major: 0.4, biceps: 0.55, brachialis: 0.5, trapezius_lower: 0.3 } }),

  // Кольца: подтянуться ложным хватом, провести грудь между кольцами, выжать себя в упор; медленно, без раскачки
  'n476': (fig, log) => strictRings(fig, log, { rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 3.6 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 3 }]), levels: PULLPRESS }),

  // То же с махом: прогиб — ноги вперёд и вверх — быстрый выход в упор; вниз медленно
  'n392': (fig, log) => kipRings(fig, log, { kip: KIP, levels: { ...PULLPRESS, abs: 0.4 } }),

  // В каждой руке — два сложенных гладких блина: четыре пальца снаружи, большой изнутри; руки висят, плечи расслаблены
  'n1288': (fig, log) => pinchHold(fig, log, { kg: 10, levels: { forearm: 1, trapezius_upper: 0.3 } }),

  // Канат обёрнут вокруг правой голени и прижат левой стопой: ноги толкают тело вверх, руки перехватываются выше
  'n611': (fig, log) => ropeClimb(fig, log, { levels: { latissimus_dorsi: 1, teres_major: 0.7, biceps: 0.55, brachialis: 0.5, forearm: 0.6, rhomboids: 0.4, trapezius_lower: 0.4, trapezius_middle: 0.4, deltoid_posterior: 0.4 } }),

  // Пятки на краю тумбы, тело прямое: спуск и подъём на одних руках, кисти перехватываются по канату
  'n431': (fig, log) => ropeLean(fig, log, { levels: { latissimus_dorsi: 1, teres_major: 0.7, biceps: 0.6, brachialis: 0.5, forearm: 0.55, rhomboids: 0.5, trapezius_middle: 0.5, trapezius_lower: 0.4, deltoid_posterior: 0.5, gluteus_maximus: 0.3 } }),
};
