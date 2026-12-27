// Подъёмы перед собой: рукоять или гриф в двух руках, гантель за верхнюю голову, «руль» с блином, гриф в шарнире от бедра к бедру, выкруты с палкой.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, facing, flip, flipQ, spin, toLine } from './body.mjs';
import { ball, sole } from './boxing.mjs';
import { deep } from './crunches.mjs';
import { cycle, edge } from './cycle.mjs';
import { OVER, span } from './hang.mjs';
import { plateRaise } from './overhead.mjs';
import { hook } from './squats2.mjs';

const say = (p) => p.toArray().map(cm).join(' ');
const mixed = ([a, b], u) => lerp(a, b, u);
/** Плавная кривая через значения P, стоящие поровну от −1 до 1; на концах она ровная. */
const through = (P, v) => {
  const n = P.length - 1, x = Math.min(n - 1e-9, Math.max(0, (v + 1) / 2 * n)), i = Math.floor(x), t = x - i, m = (k) => (k > 0 && k < n ? (P[k + 1] - P[k - 1]) / 2 : 0);
  return P[i] * (2 * t ** 3 - 3 * t * t + 1) + m(i) * (t ** 3 - 2 * t * t + t) + P[i + 1] * (3 * t * t - 2 * t ** 3) + m(i + 1) * (t ** 3 - t * t);
};

/** Ровный ход: разгон и торможение по a пути времени, между ними скорость постоянная — для длинных дуг, где s5 посередине слишком быстрый. */
export const glide = (x, a = 0.28) => { const k = 1 / (1 - a), f = (t) => (t < a ? k * t * t / (2 * a) : k * (t - a / 2)); return x < 0.5 ? f(x) : 1 - f(1 - x); };
/** Тот же повтор, но цикл начинается через shift секунд: на картинке стоит самое узнаваемое положение. */
export function startAt({ total, phases, u }, shift) {
  const cut = phases.flatMap((p) => (p.from < shift && p.to > shift ? [{ ...p, to: shift }, { ...p, from: shift }] : [p])), move = (p) => { const from = round(p.from - shift + (p.from < shift ? total : 0)); return { ...p, from, to: round(from + p.to - p.from) }; };
  return { total, phases: cut.map(move).sort((a, b) => a.from - b.from), u: (t, s) => u((((t + shift) % total) + total) % total, s) };
}
/** Насколько трос не достаёт до тела: самое тесное место за повтор. wheel — ролик, end(кадр) — карабин. */
export function ropeGap(b, log, frames, wheel, end, { r = 0.005, part = ['under', /^(pelvis|spine|thigh|shin|foot|toes)/], name = 'тела' } = {}) {
  const skin = b.patch(...part), all = frames.map((f) => toLine(b.surface(skin, f.world), wheel, end(f))), low = all.reduce((p, g) => (g.gap < p.gap ? g : p));
  log(`трос до ${name}: ${cm(low.gap - r)} см (${frames[all.indexOf(low)].t.toFixed(2)} с, у ${say(low.where)})`);
}
/** То же для одиночной рукояти в правой руке (снаряд onecable, расчёт oneArm): post — стойка, body и arm — участки, которых трос не должен касаться. */
export function handleGap(b, log, post, { frames, extra }) {
  const wheel = V(0, 0, 0.107).applyAxisAngle(Y, rad(post.turn)).add(V(post.at[0], post.pulley, post.at[1]));
  const end = (f) => { const [px, py, pz, ...q] = extra.grip[frames.indexOf(f)], p = V(px, py, pz), x = X.clone().applyQuaternion(new THREE.Quaternion(...q)), y = wheel.clone().sub(p); y.addScaledVector(x, -y.dot(x)).normalize(); return p.addScaledVector(x, 0.009).addScaledVector(y, 0.262); };
  ropeGap(b, log, frames, wheel, end, { part: ['trunk', /^(pelvis|spine|scapula|clavicle|thigh|shin|foot|toes)/] });
  ropeGap(b, log, frames, wheel, end, { part: ['armL', /^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb).*_l$/], name: 'левой руки' });
}

/**
 * Подъём рукояти или грифа перед собой двумя руками: кисти стоят в half от середины, сгиб локтя bend ° не меняется, рукоять идёт дугой вокруг плеч.
 * rise(u) — насколько руки подняты от отвеса, °; axis(u, a) — направление рукояти у правой руки (a — тот же подъём, радианы); pole(u) — куда смотрит локоть; wrist(u) — привычный наклон кисти.
 * body(u, p) — поза тела, p — середина рукояти. track(рука, u) — числа для снаряда.
 */
export function barRaise(b, log, { half, rise, bend = 12, axis = () => OVER, pole, wrist = () => 0, protraction = [4, 6], elevation = [-2, 0], body, twist = -90, rhythm, levels, gear, track, grips = '', extra = {}, near }) {
  const text = {};
  let far = 0.58, worst = 0;
  const place = (u, iters) => {
    const a = rad(rise(u)), d = V(0, -Math.cos(a), Math.sin(a)), ax = axis(u, a), po = pole(u);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: mixed(protraction, u), elevation: mixed(elevation, u) });
    body?.(u, b.joint('upper_arm_r').setX(0).addScaledVector(d, far));
    const r = b.reach('r', (h, [l]) => [at(h.hold, V(-half, h.shoulder.y + d.y * l, h.shoulder.z + d.z * l)), along(h.dir, ax), (h.a.elbow - bend) * 4, elbowTo(h, po, 60)], { extra: [[far, 0.3, 0.64]], wrist: wrist(u), iters, lim: { hand: [-34, 34] } });
    far = r.extra[0];
    worst = Math.max(worst, r.error);
    b.mirror('r', ['arm']);
    if (u === 0 || u === 1) text[u] = `ошибка ${r.error.toFixed(1)}, ${b.text()}`;
    return b.hand('r');
  };
  const a0 = rad(rise(0));
  for (const s of SIDES) { const f = (v) => (s === 'r' ? v : flip(v)); b.aim(s, { u: f(V(-0.04, -Math.cos(a0), Math.sin(a0)).normalize()), m: f(pole(0)).negate(), bend, twist }); }
  for (let i = 0; i < 4; i++) place(0, 150);
  for (let i = 1; i <= 12; i++) place(rhythm.u(0, 'r') * i / 12, 60);
  worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, grips, pose: (u) => { const h = place(u, 40); return { at: { r: h.hold.clone().setX(-half) }, tracks: track?.(h, u) }; } });
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) { const h = b.hand('r', edge(res, k).world); log(`${name}: рукоять ${say(h.hold)}, локоть ${say(h.elbow)}, плечо ${say(h.shoulder)}, ${text[k]}`); }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  Object.assign(res.extra, extra);
  near?.(res);
  return res;
}
/** Насколько гриф радиуса r не достаёт до тела: самое тесное место за повтор (для near в barRaise). */
export const barClear = (b, log, half = 0.2, r = 0.014) => ({ frames }) => {
  for (const [name, part] of [['бёдер и живота', b.patch('front', /^(thigh|pelvis|spine)/)], ['головы', b.patch('skull', /^(head|neck)/)]]) {
    const all = frames.map((f) => { const { hold } = b.hand('r', f.world); return toLine(b.surface(part, f.world), V(-half, hold.y, hold.z), V(half, hold.y, hold.z)).gap - r; }), low = Math.min(...all);
    log(`гриф до ${name}: ${cm(low)} см (${frames[all.indexOf(low)].t.toFixed(2)} с)`);
  }
};

/** Насколько гантели в кулаках не достают до тела: head — [радиус головы, от середины рукояти до её дальнего края], м. */
export const bellClear = (b, log, [r, half]) => ({ frames }) => {
  const part = b.patch('front', /^(thigh|pelvis|spine)/), all = frames.map((f) => { const { hold, dir } = b.hand('r', f.world); return toLine(b.surface(part, f.world), hold.clone().addScaledVector(dir, -half), hold.clone().addScaledVector(dir, half)); }), low = all.reduce((p, g) => (g.gap < p.gap ? g : p));
  log(`гантель до тела: ${cm(low.gap - r)} см (${frames[all.indexOf(low)].t.toFixed(2)} с, у ${say(low.where)})`);
};

const blend = (a, b, k) => Object.fromEntries(Object.entries(a).map(([n, v]) => [n, Object.fromEntries(Object.entries(v).map(([m, x]) => [m, lerp(x, b[n][m] ?? x, k)]))]));
/**
 * Подъём одной гантели, которую держат двумя руками за верхнюю голову: ладони прижаты к её бокам, пальцы загнуты под неё. Гантель всё время висит отвесно,
 * поэтому кисти поворачиваются вокруг середины её головы: slope — [внизу, наверху] — насколько пальцы смотрят вперёд от отвеса, °. palm — от сустава кисти до этой середины, м;
 * raise(u) — насколько подняты руки, °. Остальное — как в plateRaise (lib/overhead.mjs).
 */
export function headRaise(fig, b, log, { kg = 16, slope, palm = 0.075, start = [10, 50, 30], thumb = [0, 15, 0, 5, 10], steps = 8, raise, ...how }) {
  const long = { 16: 0.082, 20: 0.09 }[kg], mid = V(0, 0.064 + long / 2, 0), own = [];
  for (let i = 0; i <= steps; i++) { // каждый следующий хват начинается с прошлого: пальцы переползают по голове без рывков
    const a = mixed(slope, i / steps), h = hook(fig, { kg, slope: a, drop: long / 2 + palm * Math.cos(rad(a)), ahead: -palm * Math.sin(rad(a)), start, thumb }, i % (steps / 2) ? null : (...m) => log(`[${a.toFixed(0)}°]`, ...m)), f = h.fingers;
    start = [1, 2, 3].map((k) => f[`middle_0${k}`].flexion);
    thumb = [f.thumb_01.flexion, f.thumb_01.abduction, f.thumb_01.rotation, f.thumb_02.flexion, f.thumb_03.flexion];
    own.push({ p: h.place(mid.clone().negate()), q: h.q, fingers: f, h });
  }
  for (let n = 0; n < 6; n++) { const was = own.map((o) => o.fingers); own.forEach((o, i) => { o.fingers = blend(was[i], blend(was[Math.max(0, i - 1)], was[Math.min(steps, i + 1)], 0.5), 0.5); }); } // подушечки не загибаются и не разгибаются по пути
  const hold = {}, grip = (u) => {
    const k = Math.min(1, Math.max(0, u)) * steps, i = Math.min(steps - 1, Math.floor(k)), f = k - i, [A, B] = [own[i], own[i + 1]];
    Object.assign(hold, { p: A.p.clone().lerp(B.p, f), q: A.q.clone().slerp(B.q, f), fingers: blend(A.fingers, B.fingers, f) });
    for (const s of SIDES) b.fingers[s] = hold.fingers;
  };
  grip(0);
  const res = plateRaise(b, log, { ...how, hold, arm: (u) => { grip(u); return { raise: raise(u), tilt: 0 }; }, gear: () => [{ kind: 'dumbbell', kg, r: 0.0165 }] });
  res.extra.tracks = { bell: res.extra.tracks.disc.map((d) => own[0].h.track(V(d[0], d[1], d[2]).sub(mid))) };
  return res;
}

/**
 * «Руль»: блин держат за края в вытянутых руках и поворачивают из стороны в сторону до turn °. Кисти с обода не съезжают, середина блина остаётся на своей высоте (up — насколько она выше плеч)
 * и лишь чуть подходит ближе, когда руки сходятся к середине: bend — угол между плечом и предплечьем более прямой руки [блин стоит ровно, повёрнут до конца], ° (у разогнутого локтя он уже около 17). hold — кисть на блине из wheelGrip (lib/overhead.mjs).
 * follow — какую часть поворота берёт на себя плечо (остальное — предплечье). body(u, c) — поза тела.
 */
export function wheel(b, log, { hold, up = 0, turn = 80, tilt = 0, bend = [27, 19], protraction = [5, 9], lift = 3, follow = 0.45, pole = V(-1, -0.8, 0), wrist = 12, body, rhythm, levels, gear, near }) {
  const own = { r: hold, l: { p: flip(hold.p), q: flipQ(hold.q) } }, state = { error: 0, tilt: 0, miss: 0 };
  for (const s of SIDES) b.fingers[s] = hold.fingers;
  let far = 0.46, S = null;
  const pose = (u, iters) => {
    const a = lerp(-turn, turn, u), k = Math.abs(a) / 90, q = spin(X, -tilt).multiply(spin(Z, a));
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: mixed(protraction, k), elevation: -2 + lift * Math.sin(rad(a)) * (s === 'r' ? -1 : 1) }); // рука, которая идёт наверх, чуть приподнимает плечо
    body?.(u, V(0, 1.4, 0.5));
    S ??= b.joint('upper_arm_r').setX(0);
    const c = V(0, S.y + up, S.z + far), spot = (s) => own[s].p.clone().applyQuaternion(q).add(c);
    for (let i = 0; i < 4; i++) c.z += (span(mixed(bend, k)) - Math.max(...SIDES.map((s) => spot(s).distanceTo(b.joint('upper_arm_' + s))))) * 1.05;
    far = c.z - S.z;
    for (const s of SIDES) {
      const p = spot(s), Q = q.clone().multiply(own[s].q), po = (s === 'r' ? pole.clone() : flip(pole)).applyQuaternion(spin(Z, a * follow));
      const r = b.reach(s, (h) => [at(h.wrist, p), facing(h.m, Q, 12), elbowTo(h, po, 60)], { iters, wrist, stiff: 0.2, lim: { hand: [-45, 45], deviation: [-32, 34] } });
      state.error = Math.max(state.error, r.error); state.tilt = Math.max(state.tilt, b.plant(s, Q)); state.miss = Math.max(state.miss, b.hand(s).wrist.distanceTo(p) * 1000);
    }
    return { c, q, tracks: { disc: [...c.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] } };
  };
  body?.(0.5, V(0, 1.4, 0.5));
  for (const s of SIDES) b.aim(s, { u: V(0, 0, 1), m: Y.clone(), bend: 20, twist: 0 });
  for (let i = 0; i < 6; i++) pose(0.5, 120);
  for (let i = 1; i <= 16; i++) pose(lerp(0.5, rhythm.u(0, 'r'), i / 16), 60);
  Object.assign(state, { error: 0, tilt: 0, miss: 0 });
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => ({ tracks: pose(u, 40).tracks }) });
  log(`самая большая ошибка подбора ${state.error.toFixed(1)}, кисть довёрнута до ${state.tilt.toFixed(0)}°, запястье от своего места на блине до ${state.miss.toFixed(2)} мм`);
  for (const u of [1, 0.75, 0.5]) {
    let P;
    for (let i = 0; i < 6; i++) P = pose(u, 60);
    log(`поворот ${lerp(-turn, turn, u).toFixed(0)}°: блин ${say(P.c)}; ${SIDES.map((s) => { const h = b.hand(s); return `${s} локоть ${h.a.elbow.toFixed(0)}° (${say(h.elbow)}), запястье ${say(h.wrist)}, поворот предплечья ${h.a.supination.toFixed(0)}`; }).join('; ')}`);
    near?.(u, P);
  }
  return res;
}

/**
 * Гриф в шарнире на полу, свободный конец — в почти прямых руках: он идёт дугой от одного бедра над серединой к другому и обратно. G — шарнир (как в снаряде landmine), hold — места кистей от него: [правая, левая], м;
 * arm — от середины плеч до середины кистей [наверху, у правого бедра, у левого], м: по нему и по длине грифа находится сама дуга. side — докуда она идёт [вправо, влево], ° (0 — самый верх): кисти стоят на грифе одна за другой,
 * поэтому стороны чуть разные. Корпус поворачивается за руками: yaw — таз, chest — грудь сверх него, °; дальняя стопа разворачивается на носке, sway — на сколько вес уходит на ближнюю ногу, м. hip, lean — высота таза и наклон [наверху, у бедра].
 * swing — насколько локоть повёрнут от отвеса вокруг прямой плечо — кисть: { r, l } по значению в пяти местах дуги от правого бедра до левого, °. Когда он почти не меняется, предплечья проворачиваются ровно, а кисти не скользят вокруг грифа.
 * path(t) → место на дуге: −1 — у правого бедра, 1 — у левого.
 */
export function rainbow(b, log, { G, hold, arm, side, yaw, chest, feet, pivot = { yaw: -24, heel: 24 }, hip, lean = [4, 13], neck = 0, over = 0, sway = 0.05, load = 0.12, swing, protraction = 8, rhythm, path, levels, gear, lim = { hand: [-34, 34], deviation: [-32, 32] } }) {
  const hinge = V(G.x, G.y, G.z), mid = (hold[0] + hold[1]) / 2, toe = ball(b, { x: feet.x, z: feet.z, yaw: feet.yaw }), state = { error: 0, knee: [180, 0], text: '', roll: [360, 0] };
  /** Место кистей на дуге: пересечение шара вокруг плеч и шара вокруг шарнира. */
  const spot = (S, a, l) => {
    const n = hinge.clone().sub(S), L = n.length(), t = (l ** 2 - mid ** 2 + L ** 2) / (2 * L), r = Math.sqrt(Math.max(0, l ** 2 - t ** 2));
    n.normalize();
    const up = Y.clone().addScaledVector(n, -n.y).normalize(), out = up.clone().cross(n);
    return S.clone().addScaledVector(n, t).addScaledVector(up, r * Math.cos(rad(a))).addScaledVector(out, r * Math.sin(rad(a)));
  };
  /** Куда смотрит локоть, если рука идёт вдоль l: вниз и на a ° вокруг неё. */
  const hang = (l, a) => { const down = V(0, -1, 0).addScaledVector(l, l.y).normalize(); return down.clone().multiplyScalar(Math.cos(rad(a))).addScaledVector(l.clone().cross(down), Math.sin(rad(a))); };
  /** Насколько ладонь повёрнута вокруг грифа, °. */
  const roll = (s, d) => { const u = Y.clone().addScaledVector(d, -d.y).normalize(), m = b.hand(s).palm; return deg(Math.atan2(m.dot(d.clone().cross(u)), m.dot(u))); };
  let p = V(0, 1.5, 0.5);
  const pose = (v, iters) => {
    const j = v < 0 ? 0 : 1, a = v * lerp(side[0], side[1], s5((v + 1) / 2)), k = lerp(Math.sin(v * Math.PI / 2), v, 0.3), low = 1 - Math.cos(v * Math.PI / 2);
    Object.assign(b, { yaw: yaw * k, pitch: mixed(lean, low), spine: { flexion: 0, rotation: (chest * k) / 5 }, neck: { flexion: neck, rotation: 0 } });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction, elevation: lerp(0, -3, low) });
    const legs = () => SIDES.map((s) => { const w = Math.max(0, s === 'r' ? k : -k), n = Math.max(0, s === 'r' ? -k : k); return sole(b, s, { ...toe, yaw: feet.yaw + pivot.yaw * w + 6 * n, heel: pivot.heel * w }); });
    b.shift.y += mixed(hip, low) - b.hips().y;
    let L;
    for (let i = 0; i < 6; i++) { L = legs(); const c = b.com([[load, p]]); b.shift.z += feet.z + over - c.z; b.shift.x -= c.x - sway * k; }
    L = legs();
    for (let i = 0; i < 2; i++) {
      p = spot(b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), a, lerp(arm[0], arm[1 + j], low));
      const d = p.clone().sub(hinge).normalize(), ax = d.clone().negate();
      SIDES.forEach((s, n) => {
        const q = hinge.clone().addScaledVector(d, hold[n]), po = hang(q.clone().sub(b.joint('upper_arm_' + s)).normalize(), through(swing[s], v));
        const r = b.reach(s, (h) => [at(h.hold, q), along(h.dir, ax), elbowTo(h, po, 60)], { iters, lim });
        state.error = Math.max(state.error, r.error);
      });
    }
    const d = p.clone().sub(hinge).normalize(), twist = (roll('r', d) - roll('l', d) + 720) % 360;
    state.roll = [Math.min(state.roll[0], twist), Math.max(state.roll[1], twist)];
    state.knee = [Math.min(state.knee[0], L[0].knee, L[1].knee), Math.max(state.knee[1], L[0].knee, L[1].knee)];
    if (Math.max(L[0].miss, L[1].miss) > 0.5) state.text = `НОГА НЕ ДОСТАЁТ ${Math.max(L[0].miss, L[1].miss).toFixed(0)} мм`;
    return { at: { r: hinge.clone().addScaledVector(d, hold[0]), l: hinge.clone().addScaledVector(d, hold[1]) }, tracks: { mine: p.toArray().map((x) => round(x)) } };
  };
  b.hipsAt(V(0, hip[0], feet.z)); b.steps({ x: feet.x, z: feet.z, yaw: feet.yaw });
  for (const s of SIDES) b.aim(s, { u: V(0, 0.3, 1).normalize(), m: Y.clone(), bend: 15, twist: 0 });
  for (let i = 0; i < 5; i++) pose(0, 120);
  for (let i = 1; i <= 20; i++) pose(path(0) * i / 20, 60);
  Object.assign(state, { error: 0, roll: [360, 0] });
  const res = cycle(b, log, { rhythm, levels, gear, pose: (_, t) => pose(path(t), 40) });
  log(`самая большая ошибка подбора ${state.error.toFixed(1)}, ладони повёрнуты друг к другу вокруг грифа на ${state.roll.map((k) => k.toFixed(0)).join('…')}° (180 — точно напротив), колени ${state.knee.map((k) => k.toFixed(0)).join('…')}° ${state.text}`);
  for (const v of [0, -0.5, -1, -0.5, 0, 0.5, 1]) {
    for (let i = 0; i < 6; i++) pose(v, 80);
    log(`дуга ${v}: кисти ${say(p)}, таз ${say(b.hips())}; ${SIDES.map((s) => `${s} ${b.text(s)}, до корпуса ${deep(b, s === 'r' ? FORE_R : FORE_L, TRUNK).toFixed(0)} мм`).join(' | ')}`);
  }
  return res;
}
const TRUNK = /^(pelvis|spine_0[12345]|thigh)/, FORE_R = /^(forearm|radius|hand)(_ease\d)?_r$/, FORE_L = /^(forearm|radius|hand)(_ease\d)?_l$/;

/**
 * Выкруты: прямые руки широким хватом проводят палку над головой за спину и обратно. half — кисть от середины палки, м; way(u) → a: где палка вокруг плеч, ° (0 — впереди, 90 — над головой, 180 — сзади, 240 — внизу за спиной).
 * roll — поворот предплечья [впереди внизу, над головой, внизу за спиной], °: вместе с ним рука поворачивается наружу без рывка. girdle(a) → лопатка. body(u, a) — поза тела.
 */
export function passThrough(b, log, { half, way, bend = 4, roll, girdle, wrist = 0, body, rhythm, levels, gear, near }) {
  const state = { error: 0, turn: 0 }, id = b.id('upper_arm_r'), ends = [way(0), way(1)];
  const curve = (a) => { const [x, y, z] = roll; return a < 90 ? lerp(x, y, glide((a - ends[0]) / (90 - ends[0]), 0.4)) : lerp(y, z, glide((a - 90) / (ends[1] - 90), 0.4)); };
  let far = 0.5;
  const pose = (u, iters) => {
    const a = way(u), d = V(0, Math.sin(rad(a)), Math.cos(rad(a))), want = curve(a);
    for (const s of SIDES) Object.assign(b.arm[s], girdle(a));
    body?.(u, a);
    const r = b.reach('r', (h, [l]) => [at(h.hold, V(-half, h.shoulder.y + d.y * l, h.shoulder.z + d.z * l)), along(h.dir, OVER), (h.a.elbow - bend) * 4, (h.a.supination - want) * 0.4], { extra: [[far, 0.2, 0.62]], wrist, iters, lim: { hand: [-34, 34], deviation: [-32, 32], supination: [-178, 14] } });
    far = r.extra[0];
    state.error = Math.max(state.error, r.error);
    b.mirror('r', ['arm']);
    const q = b.fig.pose(b.angles(), b.shift).q[id], turn = 2 * deg(Math.acos(Math.min(1, Math.abs(q.w))));
    state.turn = Math.max(state.turn, turn);
    return { h: b.hand('r'), a, turn };
  };
  const a0 = rad(way(0));
  b.aim('r', { u: V(-0.55, Math.sin(a0), Math.cos(a0)).normalize(), m: V(0.2, 0, 1), bend: 8, twist: -80 });
  for (let i = 0; i < 4; i++) pose(0, 150);
  for (let i = 0; i <= 40; i++) { const { h, a, turn } = pose(i / 40, 80); if (i % 5 === 0) log(`палка на ${a.toFixed(0)}°: кисть ${say(h.hold)}, плечо ${say(h.shoulder)}, локоть ${say(h.elbow)}, плечо повёрнуто на ${turn.toFixed(0)}° (от 180° кожа перекручивается), ${b.text()}`); }
  for (let i = 40; i >= 0; i--) pose(lerp(rhythm.u(0, 'r'), 1, i / 40), 60);
  Object.assign(state, { error: 0, turn: 0 });
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => { const { h } = pose(u, 50); return { at: { r: h.hold.clone().setX(-half) }, tracks: { bar: [round(h.hold.y), round(h.hold.z)] } }; } });
  log(`самая большая ошибка подбора ${state.error.toFixed(1)}, плечо повёрнуто не больше чем на ${state.turn.toFixed(0)}°`);
  near?.(res);
  return res;
}
