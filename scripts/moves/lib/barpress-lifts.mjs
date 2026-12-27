// Штангу разгоняют ноги: швунг из-за головы, баланс в толчке, вывод на плечи, трастер.
import { GRIP, V, lerp, rad, s5, tempo } from './kit.mjs';
import { stand } from './base.mjs';
import { Body, SIDES, X, cm, toLine } from './body.mjs';
import { overhead } from './delts-press.mjs';
import { OVER } from './hang.mjs';
import { curve } from './jumps-air.mjs';
import { clear, dipped, drive } from './overhead.mjs';
import { press } from './row.mjs';
import { apart, barOnBack, onChest, squatting, stance, tell } from './squat-body.mjs';
import { fast, shifted } from './swings.mjs';
import { drape } from './squat-rack.mjs';
import { arm, bezier, glide, route, step, take } from './dbpress.mjs';
import { ride } from './dbpress-rig.mjs';
import { barTrack } from './barpress.mjs';

const R = 0.014, p3 = (v) => v.toArray().map(cm).join(' '), copy = (a) => ({ ...a, quat: a.quat.clone() });
const shoulders = (b) => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
/** Гриф на верху груди и передних дельтах: чуть выше плечевых суставов, спереди вплотную к коже. */
const onDelts = (b, up = 0.055) => { const c = shoulders(b); return press(b, b.patch('rack', /^(spine|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.1), V(0, c.y + up, c.z + 0.3), V(0, 0, -1), R + 0.003, 0.2); };
/** Пальцы между двумя хватами. */
const blend = (a, c, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n]), ...Object.keys(c[n] ?? {})])].map((x) => [x, lerp(a[n][x] ?? 0, c[n]?.[x] ?? 0, k)]))]));
/** Куда смотрят локти в жиме от груди: вниз и вперёд → в стороны. */
export const elbows = (v, low = V(-0.55, -1, 0.35)) => low.clone().lerp(V(-1, 0, 0.6), step(0, 0.5, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v));

/** Гриф от груди (A) вверх до прямых рук (B): вдоль лица, обходя подбородок и нос. */
export const rise = (A, B, v) => bezier(A, A.clone().add(V(0, 0.14, 0.075)), B.clone().add(V(0, -0.2, 0.075)), B, v);
/** Доля пути → v, при которой рукоять, локоть и его сгиб идут с ровной скоростью. put(v) ставит руку. */
function evenly(b, put, N = 60) {
  const table = [[0, 0]];
  for (let i = 0, was = null; i <= N; i++) {
    put(i / N); const h = b.hand('r');
    if (was) table.push([i / N, table.at(-1)[1] + Math.hypot(h.hold.distanceTo(was.hold) / 0.3, (h.a.elbow - was.bend) / 60, h.elbow.distanceTo(was.elbow) / 0.2)]);
    was = { hold: h.hold.clone(), elbow: h.elbow.clone(), bend: h.a.elbow };
  }
  return (k) => { const want = k * table[N][1], i = Math.max(1, table.findIndex((e) => e[1] >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (want - c0) / (c1 - c0)))); };
}

/** Жимовой швунг из-за головы: короткий подсед с отвесным корпусом, толчок ногами, гриф уходит вверх позади головы; на спину он ложится мягко — колени пружинят. */
export function behindDrive(fig, log, { half = 0.38, feet = stance({ x: 0.13, yaw: 12, knee: 16 }), dip = 42, levels, gear }) {
  const b = new Body(fig, { slant: 18 }), mid = b.arch(feet), D = drive({ stand: 5, dip, soft: 18 }), OUT = V(-1.6, -1, -0.3), low = V(-half, 1.44, mid - 0.09);
  let clock = null;
  const torso = (v, knee, p) => {
    const past = step(0, 0.15, v) * (1 - step(0.5, 0.9, v));
    b.spine = { ...b.spine, flexion: 0 };
    b.neck = { flexion: [lerp(5, 2, v) + 5 * past, lerp(5, 1, v) + 4 * past, -2 * past] };
    dipped(b, { feet, knee, lean: lerp(4, 1, step(0.3, 1, v)), load: [[0.5, p]] });
    return shoulders(b);
  };
  b.hipsAt(V(0, 0.87, mid - 0.05)); b.steps(feet);
  for (let i = 0; i < 4; i++) { torso(0, 5, low); const bar = barOnBack(b, { half, up: 0.055, pole: OUT, protraction: -10, elevation: 2, skin: 0.003 }, i > 2 ? log : null)(); low.set(-half, bar.y, bar.z); }
  const way = (v, high) => {
    const p = bezier(low, V(-half, low.y + 0.2, low.z - 0.035), V(-half, lerp(low.y, high, 0.72), low.z + 0.02), V(-half, high, mid - 0.004), v), knee = clock === null ? 5 : D.knee(clock), S = torso(v, 5, p);
    if (knee > 5.01) { const q = p.clone(); for (let i = 0; i < 3; i++) p.copy(q).add(torso(v, knee, p)).sub(S); }
    return { p, axis: OVER, pole: OUT.clone().lerp(V(-1, -0.2, 0), step(0, 0.6, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v)), wrist: lerp(-10, -14, v) };
  };
  return overhead(b, log, {
    way, body: () => {}, protraction: [-10, 6], elevation: [2, 2], begin: { wrist: V(0, -0.06, 0.02), twist: -60 },
    rhythm: { total: D.total, phases: D.phases, u: (t) => { clock = t; return D.u(t); } }, track: barTrack, gear, levels, near: clear(b, log),
  });
}

/**
 * Баланс в толчке: задняя (правая) стопа всё время на одном месте, передняя делает шаг, таз уходит вперёд и вниз под штангу.
 * front — передняя стопа вдоль [до шага, после], back — задняя; hips — таз [высота, z] в стойке, в подседе, в толчке и в ножницах.
 */
export function balance(fig, log, { half = 0.3, front = [0.06, 0.36], back = -0.5, hips = [[0.842, -0.15], [0.757, -0.148], [0.866, -0.14], [0.685, -0.036]], first = 1.9, levels, gear }) {
  const b = new Body(fig, { slant: 12 }), T = { rest: 0.35, dip: 0.74, go: 0.87, peak: 0.98, plant: 1.3, lock: 1.4, sit: 1.42, hold: 2.6, home: 3.4, stand: 3.9, rack: 5.1, end: 5.6 }, O = [0, 0];
  const [up, dip, peak, down] = hips, body4 = ride([[0, up, O], [T.rest, up, O], [T.dip, dip, O], [T.peak, peak], [T.sit, down, O], [T.hold, down, O], [T.home, up, O], [T.rack - 0.12, up, O], [T.rack + 0.12, [up[0] - 0.022, up[1]], O], [T.end, up, O]]);
  const [a, z] = front, lz = ride([[0, a, 0], [1.0, a, 0], [T.plant, z, 0], [T.hold + 0.1, z, 0], [T.home - 0.15, a, 0], [T.end, a, 0]]);
  const lu = ride([[0, 0, 0], [1.0, 0, 0], [1.14, 0.045, 0], [T.plant, 0, 0], [T.hold + 0.1, 0, 0], [T.hold + 0.36, 0.04, 0], [T.home - 0.15, 0, 0], [T.end, 0, 0]]);
  const lh = ride([[0, 0, 0], [0.86, 0, 0], [1.0, 14, 0], [T.plant - 0.02, 0, 0], [T.hold, 0, 0], [T.hold + 0.1, 8, 0], [T.home - 0.2, 0, 0], [T.end, 0, 0]]), rh = ride([[0, 18, 0], [T.dip, 18, 0], [1.0, 34], [T.sit, 47, 0], [T.hold, 47, 0], [T.home, 18, 0], [T.end, 18, 0]]);
  const body = (t, v) => {
    const [y, q] = body4(t), past = step(0, 0.12, v) * (1 - step(0.4, 0.75, v)), done = step(0.45, 0.95, v);
    b.pitch = lerp(-3, 0.5, done); b.spine = { flexion: [0, 0, lerp(-1, 0, done), lerp(-1, 0, done), 0] };
    b.neck = { flexion: [lerp(-8, 2, done) - 4 * past, lerp(-5, 1, done) - 3 * past, lerp(2, 0, done) + 2 * past] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(5, 4, v), elevation: lerp(-5, 6, v) });
    b.hipsAt(V(0, y, q));
    return b.steps({ r: { x: 0.12, z: back, yaw: 5, heel: rh(t) }, l: { x: 0.11, z: lz(t), y: lu(t), yaw: 6, heel: lh(t) } });
  };
  // путь грифа — от груди: на плечах, вдоль лица, над плечами
  body(0, 0); body(0, 0);
  const C = shoulders(b), ref = onChest(b, C), low = onDelts(b).sub(C).setX(-half);
  body(0, 1);
  const T1 = take(b, 'r', { p: ref().add(V(-half, 0.55, -0.005)), axis: OVER, pole: elbows(1), wrist: -16, bend: 6 }, log).sub(ref());
  const way = (v) => ({ p: ref().add(rise(low, T1, v)), axis: OVER, pole: elbows(v), wrist: lerp(-14, -16, v), free: 0 });
  const place = (t, v, iters = 60) => { const legs = body(t, v), w = way(v), r = arm(b, 'r', w, { iters }); b.mirror('r', ['arm']); return { legs, r, p: w.p }; };
  body(0, 0); b.aimAt('r', way(0).p.add(V(0, -0.06, 0)), elbows(0), -90);
  for (let i = 0; i < 3; i++) place(0, 0, 150);
  const N = 60, rel = [], arms = [];
  const share = evenly(b, (v) => {
    const { r } = place(0, v, 80), h = b.hand('r'), i = rel.length;
    rel.push([v, h.hold.y - ref().y]); arms.push(copy(b.arm.r));
    if (i % 12 === 0) log(`  v ${v.toFixed(1)}: рукоять ${p3(h.hold)}, локоть ${p3(h.elbow)}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  }, N);
  const find = (y) => { const i = Math.max(1, rel.findIndex((e) => e[1] >= y)), [p, a] = rel[i - 1] ?? rel[N - 1], [q, c] = rel[i] ?? rel[N]; return y >= rel[N][1] ? 1 : lerp(p, q, Math.min(1, Math.max(0, (y - a) / (c - a)))); };
  // пока ноги выпрямляются, гриф едет на плечах, а дальше летит сам: ровно вверх, без провала
  const top = (t) => { body(t, 0); return ref().y; }, speed = (t) => (top(t + 0.005) - top(t - 0.005)) / 0.01, fly = curve([[T.go, top(T.go) + rel[0][1], speed(T.go), 0], [T.lock, top(T.lock) + rel[N][1], speed(T.lock), 0]]);
  const vAt = (t) => (t <= T.go || t >= T.rack ? 0 : t < T.lock ? find(fly(t) - top(t)) : t <= T.stand ? 1 : share(1 - s5((t - T.stand) / (T.rack - T.stand))));
  const total = T.end, rhythm = shifted({ total, u: () => 0, phases: [{ id: 'touch', from: 0, to: T.rest }, { id: 'up', from: T.rest, to: T.sit }, { id: 'hold', from: T.sit, to: T.hold }, { id: 'top', from: T.hold, to: T.stand }, { id: 'down', from: T.stand, to: T.rack }, { id: 'touch', from: T.rack, to: total }] }, first);
  for (const t of [0, T.dip, T.go, T.peak, 1.14, T.plant, T.sit, 2.9, T.home, T.rack]) { b.arm.r = copy(arms[Math.round(vAt(t) * N)]); const { legs, r, p } = place(t, vAt(t), 120), c = b.com([[0.5, p.clone().setX(0)]]); log(`${t.toFixed(2)}: колени ${legs.map((l) => l.knee.toFixed(0)).join('/')}, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join('/')}, таз ${p3(b.hips())}, гриф ${p3(p)}, v ${vAt(t).toFixed(2)}, тяжесть z ${cm(c.z)}, колено впереди голеностопа ${cm(b.joint('shin_l').z - b.joint('foot_l').z)}, ошибка ${r.error.toFixed(1)}`); }
  const v0 = vAt(first); b.arm.r = copy(arms[Math.round(v0 * N)]);
  const res = fast(b, log, { rhythm, levels, gear, pose: (_, t) => { const s = (t + first) % total, { p } = place(s, vAt(s)); return { at: { r: p }, tracks: barTrack(0, p) }; } });
  clear(b, log)(res);
  const bar = res.extra.bar.map(([y, q], i) => [((i / 30 + first) % total).toFixed(2), y, q]).sort((p, q) => p[0] - q[0]);
  res.extra.fit = [+(((T.home + T.stand) / 2 - first + total) % total).toFixed(1)]; // выше всего штанга не в ножницах, а когда спортсмен встал: кадр подбирать и по этому мигу
  log('гриф: ' + bar.filter((_, i) => i % 2 === 0 && i < 48).map(([t, y, q]) => `${t}: ${cm(y)} ${cm(q)}`).join(' | '));
  return res;
}

/**
 * Вывод на плечи из положения «пугало»: плечи в стороны, предплечья висят, гриф у груди. Локти идут вниз и назад, проходят под грифом и выходят вперёд,
 * а гриф всё время рядом с телом; под конец хват ослабевает, и гриф ложится на передние дельты.
 * path — гриф от середины плеч [вверх, вперёд], elbow — куда смотрит плечо, wrist — наклон кисти: узлы по доле пути. fingers(b, k) — своя постановка пальцев.
 */
export function delivery(fig, log, { half = 0.31, slant = 10, times = { wait: 0.5, up: 0.7, top: 1.1, down: 1.5 }, path, elbow, wrist, fingers, levels, gear }) {
  const feet = { x: 0.15, z: 0, yaw: 14 }, b = new Body(fig, { slant }), palm = fig.meta.anchors.palm_r.offset;
  const loose = drape(fig, { slant: 46, curl: [[34, 38, 42, 46], [44, 48, 52, 56], [22, 24, 26, 28]], low: 0.088, thumb: { thumb_01: { flexion: 2, abduction: 22, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 22 } } });
  const hold = (k) => { b.grasp({ grip: blend(GRIP, loose.grip, k), offset: palm.map((v, i) => lerp(v, loose.offset[i], k)), slant: lerp(slant, loose.slant, k) }); fingers?.(b, k); };
  const H = ride(path.map(([v, ...p]) => [v, p])), E = ride(elbow.map(([v, ...p]) => [v, V(...p).normalize().toArray()])), W = ride(wrist), girdle = (v) => [lerp(lerp(-2, 4, step(0, 0.5, v)), 22, step(0.5, 1, v)), lerp(8, 12, v)];
  const body = (v, p) => {
    hold(step(0.4, 0.95, v));
    stand(b, { feet, hip: 0.872 - 0.012 * step(0.6, 1, v), lean: lerp(3, -1, step(0.2, 1, v)), spine: [0, 0, -1, -1, -1], neck: [lerp(-2, -3, v), lerp(-1, -2, v), 0], load: [[0.35, p.clone().setX(0)]] });
  };
  const way = (v) => { const c = shoulders(b), [y, z] = H(v); return { p: V(-half, c.y + y, c.z + z), axis: OVER, pole: V(...E(v)), wrist: W(v), free: 0 }; };
  // место грифа считается от плеч, а тело уравновешивает гриф: сначала поза, потом место
  const spot = (v) => { const [f, u] = girdle(v); for (const s of SIDES) Object.assign(b.arm[s], { protraction: f, elevation: u }); const p = V(-half, 1.2, 0.15); for (let i = 0; i < 4; i++) { body(v, p); p.copy(way(v).p); } return way(v); };
  const res = glide(b, log, {
    way: spot, body, girdle, begin: { wrist: V(0, 0.08, 0), twist: -90 }, lim: { hand: [-95, 40], deviation: [-32, 34] }, quick: true, grips: '', track: barTrack, levels, gear, pace: [0.25, 60, 0.2],
    road: route([{ id: 'touch', dur: times.wait }, { id: 'up', dur: times.up, to: 1 }, { id: 'top', dur: times.top }, { id: 'down', dur: times.down, to: 0 }], 0),
  });
  clear(b, log)(res);
  return res;
}

/** Трастер: фронтальный присед с грифом на груди и сразу, на разгоне ног, жим над головой. */
export function thruster(fig, log, { half = 0.29, slant = 12, feet = stance({ x: 0.2, yaw: 22, knee: 28 }), lean = [20, 1], knee = [118, 5], bend = 7, rhythm = [{ id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }], first = 0, levels, gear }) {
  const b = new Body(fig, { slant }), mid = b.arch(feet), load = V(0, 1.4, mid + 0.04), LOW = V(-0.38, -0.82, 0.75);
  let v = 0, high = 0.55, rackAt = null, share = (k) => k;
  const body = squatting(b, {
    feet, lean, knee, neck: [0, 0], over: [0.004, 0], what: () => b.com([[0.45, load]]).z,
    extra: (u) => {
      const past = step(0, 0.12, v) * (1 - step(0.4, 0.75, v)), done = step(0.45, 0.95, v), deep = 1 - u;
      b.spine = { flexion: [0, 0, -1, -1, -1].map((k) => k * (1 - done)) }; b.neck = { flexion: [lerp(-8 - 2 * deep, 2, done) - 4 * past, lerp(-5 - 2 * deep, 1, done) - 3 * past, lerp(2, 0, done) + 2 * past] };
    },
  });
  const place = (u, iters, legs = step(0, 0.62, u), way = share(step(0.4, 1, u))) => {
    v = way;
    b.grasp({ slant: lerp(slant + 9, slant, step(0, 0.3, v)) }); // внизу гриф лежит в ладони наискось: так запястье не заламывается, когда локти впереди
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(8, 8, v), elevation: lerp(-2, 4, v) });
    body(legs);
    const c = shoulders(b), A = (rackAt?.() ?? onDelts(b)).setX(-half), B = V(-half, c.y + high, c.z - 0.004), p = rise(A, B, v);
    const r = arm(b, 'r', { p, axis: OVER, pole: elbows(v, LOW.clone().applyAxisAngle(X, rad(b.pitch))), wrist: lerp(-42, -16, step(0, 0.3, v)), free: 0 }, { iters, lim: { hand: [-60, 34] } });
    b.mirror('r', ['arm']);
    load.copy(p).setX(0);
    return { p, error: r.error };
  };
  b.steps(feet); body(1); b.aimAt('r', onDelts(b).setX(-half).add(V(0, -0.06, 0)), LOW, -90);
  for (let i = 0; i < 4; i++) place(1, 150, 1, 0);
  rackAt = onChest(b, onDelts(b));
  const racked = copy(b.arm.r);
  for (let i = 0; i <= 20; i++) place(1, 60, 1, i / 20);
  for (let i = 0; i < 30; i++) { place(1, 60, 1, 1); high += Math.min(0.03, (b.arm.r.elbow - bend) * 0.002); }
  b.arm.r = copy(racked); for (let i = 0; i < 3; i++) place(1, 100, 1, 0);
  share = evenly(b, (k) => place(1, 60, 1, k));
  const low = b.patch('low', /^(forearm|radius)\w*_r$/), thigh = b.patch('thigh', /^(thigh|shin)\w*_r$/), skull = b.patch('skull', /^(head|neck)/);
  for (const u of [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.2, 0]) {
    place(u, 100); const f = place(u, 80), h = b.hand('r');
    tell(b, log, `u ${u}`, feet, [[0.45, load]]);
    log(`  гриф ${p3(f.p)} (от плеча ${p3(f.p.clone().sub(h.shoulder))}), локоть ${p3(h.elbow)}, до головы ${cm(toLine(b.surface(skull), V(-0.2, f.p.y, f.p.z), V(0.2, f.p.y, f.p.z)).gap - R)}, предплечье до бедра ${apart(b, low, thigh).gap.toFixed(0)} мм, ошибка ${f.error.toFixed(1)}, ${b.text()}`);
  }
  for (const u of [0.2, 0.4, 0.6]) place(u, 60);
  const res = fast(b, log, { rhythm: first ? shifted(tempo(rhythm), first) : tempo(rhythm), levels, gear, pose: (u) => { const { p } = place(u, 40); return { at: { r: p }, tracks: barTrack(0, p) }; } });
  clear(b, log)(res);
  return res;
}
