// Лазание и кольца: фингерборд, канат, выходы силой на кольцах, щипок блинов.
import { tempo } from './lib/kit.mjs';
import { Body, SIDES, V, cm, lerp } from './lib/climb-board.mjs';
import * as B from './lib/climb-board.mjs';
import * as G from './lib/climb-rings.mjs';
import { cycle } from './lib/cycle.mjs';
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
  log(`тянет: ошибка ${r.error.toFixed(1)}, кромка ${cm(P.y)} см, пятка на носках, ${B.say(b)}`);
  // в покое на доске: отсюда рука уходит вниз
  body({ r: 0, l: 0 }); b.arm.r.elevation = 10;
  r = B.grab(b, H, 'r', { p: P, pole }, { iters: 100 });
  ends.top = B.state(b, 'r');
  log(`без усилия: ошибка ${r.error.toFixed(1)}, ${B.say(b)}`);
  log(`опущена: ${B.xyz(ends.low.p)}, локоть ${B.xyz(ends.low.pole)}; на доске ${B.xyz(ends.top.p)}, локоть ${B.xyz(ends.top.pole)}`);
  const a = ends.top, z = ends.low, away = B.passing(a, z, [
    { k: 0.06, p: a.p.clone().add(V(0, -0.003, -0.034)), pole: a.pole }, { k: 0.17, p: a.p.clone().add(V(-0.015, -0.1, -0.035)), pole: V(-0.88, -0.2, 0.42) },
    { k: 0.46, p: V(-0.3, 1.55, 0.08), pole: V(-0.9, -0.45, 0.05) }, { k: 0.73, p: V(-0.35, 1.2, 0.17), pole: V(-0.6, -0.55, -0.45) },
  ]), mir = (v) => ({ ...v, p: B.flip(v.p), pole: B.flip(v.pole) });
  return cycle(b, log, {
    rhythm: { total, phases, u: () => 0 }, levels, gear: () => [B.board(P.y - H.dy)],
    pose: (_, t) => {
      const e = { r: force(t, 'r'), l: force(t, 'l') }, hold = {};
      body(e, t); lift(t);
      for (const s of SIDES) {
        const k = up(t, s);
        if (k > 0.9999) { if (!b.held?.[s]) B.start(b, H, s, P, pole); B.grab(b, H, s, { p: P, pole }, { iters: 40 }); hold[s] = s === 'r' ? P : B.flip(P); } else { const v = away(1 - k); B.put(b, s, s === 'r' ? v : mir(v)); }
        (b.held ??= {})[s] = k > 0.9999;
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
};
