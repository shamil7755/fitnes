// Приставные шаги, приведение ноги на блоке, «пистолет» с опорой и стойка на руках лицом к стене.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo, flipQ } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { cuffOn } from './lib/kick-cuff.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { minimize, root } from './lib/solve.mjs';
import { legSpan } from './lib/stretch-pose.mjs';
import { tell } from './lib/squat-body.mjs';
import { LOOSE, QUADS, armsAhead, mix } from './lib/squats2.mjs';
import { sideWalk, walkPhases } from './lib/sidesteps-walk.mjs';

const SIDEWAYS = { gluteus_medius: 1, gluteus_minimus: 1, gluteus_maximus: 0.6, quadriceps: 0.6, tensor_fasciae_latae: 0.4, abductors: 0.4 };
/** Полуприсед: таз назад, спина прямая. */
const crouch = (b, lean) => { b.pitch = lean; b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: [-6, -6, -6] }; };

export const moves = {
  // Без резинки: руки вытянуты вперёд и уравновешивают таз
  'lateral-squat-walk': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE });
    crouch(b, 28);
    armsAhead(b, { up: 78, side: 3, bend: 14, twist: -40, protraction: 8 });
    const W = sideWalk(b, { half: 0.125, pace: 0.22, hip: 0.72, yaw: 8, knee: 13 });
    W.place(0);
    const res = cycle(b, log, { rhythm: tempo(walkPhases(W.total)), warm: false, levels: SIDEWAYS, gear: () => [], pose: (_, t) => { W.place(t); } });
    W.done(res.frames, log);
    return res;
  },

  // Петля над коленями: стопы не сходятся ближе ширины таза, чтобы она не провисала; руки сложены перед грудью
  'band-side-steps': (fig, log) => {
    const b = new Body(fig);
    crouch(b, 26);
    const W = sideWalk(b, { half: 0.155, pace: 0.2, hip: 0.745, yaw: 8, knee: 15 });
    W.place(0);
    b.shift.x -= b.hips().x; // руки складываются на середине, дальше они едут вместе с корпусом
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.13, 0.25)) }, log);
    W.place(0);
    const loop = strap('knee', SIDES.map((s) => ring(b, s, 'thigh', { above: 0.09 })), { width: 0.055 });
    const res = cycle(b, log, {
      rhythm: tempo(walkPhases(W.total)), warm: false, levels: { ...SIDEWAYS, quadriceps: 0.45 },
      pose: (_, t) => { W.place(t); return { tracks: loop.tracks(b.world()) }; }, gear: (frames, tracks) => [loop.gear(tracks, log)],
    });
    loop.drift(res.frames, log); W.done(res.frames, log);
    return res;
  },

  // Стойка слева. Левая нога с манжетой отведена к ней, потом идёт внутрь и проходит перед опорной; левая рука держит поручень
  'cable-hip-adduction': (fig, log) => {
    const post = { at: [0.9, 0.02], turn: -90, pulley: 0.2, r: 0.0032 }, rail = { y: 1.14, out: 0.345, half: 0.26, r: 0.0155 };
    const foot = { x: 0.08, z: 0, yaw: 9 }, hip = 0.873, slant = 10, held = V(post.at[0] - rail.out, rail.y, 0.19);
    const b = new Body(fig, { ...gripFor(fig, rail.r, slant, log), slant });
    b.fingers.r = LOOSE;
    b.setArm('r', { flexion: 3, abduction: 9, rotation: 4, elbow: 16, supination: -72 });
    const leg = (u) => { b.leg.l = { thigh: { flexion: lerp(9, 20, u), abduction: lerp(27, -14, u), rotation: lerp(4, 6, u) }, shin: { flexion: 6 }, foot: { dorsiflexion: 2 }, toes: {} }; };
    const over = V(-foot.x - 0.004, 0, b.arch(foot));
    /** Где стоять телу, чтобы центр тяжести был точно над опорной стопой. */
    const stand = (u) => { leg(u); let L; for (let k = 0; k < 6; k++) { b.shift.y += hip - b.joint('thigh_r').y; L = b.step('r', foot); const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z; } return { L, x: b.shift.x, z: b.shift.z }; };
    // рука держится за поручень, поэтому тело качается меньше, чем без опоры
    const [far, near] = [stand(0), stand(1)], rest = { x: (far.x + near.x) / 2, z: (far.z + near.z) / 2 };
    const place = (u) => { const s = stand(u); b.shift.x = lerp(rest.x, s.x, 0.4); b.shift.z = lerp(rest.z, s.z, 0.4); b.shift.y += hip - b.joint('thigh_r').y; return b.step('r', foot); };
    const pole = V(0, -0.5, -1), hold = (o) => b.reach('l', (h) => [at(h.hold, held, 4000), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 5)], { iters: 150, lim: { hand: [-40, 40], deviation: [-25, 36] }, ...o });
    place(0.5);
    b.aimAt('l', held.clone().add(V(-0.07, 0.03, 0)), pole, -90);
    hold({ iters: 200, calm: 0 });
    const cuff = cuffOn(fig, [0, 0.35, 0.7, 1].map((u) => { place(u); return b.world(); }), { side: 'l', ring: 90 });
    const wheel = V(post.at[0] - 0.107, post.pulley, post.at[1]), stats = { knee: [], ankle: [], elbow: [], wrist: [] };
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]),
      pose: (u) => {
        const L = place(u);
        hold();
        const w = b.world();
        stats.knee.push(L.knee); stats.ankle.push(b.joint('foot_l', w)); stats.elbow.push(b.arm.l.elbow); stats.wrist.push(b.arm.l.hand);
        return { at: { l: held }, tracks: { cuff: cuff.track(w) } };
      },
      levels: { 'adductor_longus@l': 1, 'adductor_brevis@l': 1, 'adductor_magnus@l': 1, 'gracilis@l': 1, 'pectineus@l': 0.9, 'gluteus_medius@r': 0.3, 'gluteus_minimus@r': 0.3 },
      gear: (_, tracks) => [{ kind: 'sidecuff', ...post, rail, cuff: cuff.gear, rope: round(Math.min(...tracks.cuff.map((t) => Math.sqrt(cuff.end(wheel, t).distanceToSquared(wheel) - 0.045 ** 2)))) }],
    });
    const span = (l, k = 1) => `${(Math.min(...l) * k).toFixed(0)}…${(Math.max(...l) * k).toFixed(0)}`;
    log(`опорное колено ${span(stats.knee)}°, локоть ${span(stats.elbow)}°, запястье ${span(stats.wrist)}°, ${b.text('l')}; голеностоп левой x ${span(stats.ankle.map((p) => p.x), 100)}, y ${span(stats.ankle.map((p) => p.y), 100)}, z ${span(stats.ankle.map((p) => p.z), 100)} см`);
    return res;
  },

  // Правая рука держит стойку: корпус прямее, чем в свободном «пистолете», и таз может уйти назад
  'assisted-pistol': (fig, log) => {
    const post = { kind: 'post', x: -0.33, z: 0.37, r: 0.024, height: 1.45 }, held = V(post.x, 1.065, post.z), slant = 8;
    const b = new Body(fig, { grip: LOOSE }), foot = { x: 0.05, z: 0, yaw: 6, pole: V(-0.1, 0, 1) }, over = V(-foot.x - 0.004, 0, b.arch(foot));
    const T = { knee: [128, 7], lean: [28, 6], curl: [4, 0], neck: [-7, -1], leg: [84, 34], roll: [0, -1.5], back: [-0.045, 0] }, G = gripFor(fig, post.r + 0.0025, slant, log);
    b.hipsAt(V(-0.05, 0.87, 0));
    const pole = V(-1, -0.3, -0.3), hold = (o) => b.reach('r', (h) => [at(h.hold, held, 8000), along(h.dir, Y.clone().negate()), elbowTo(h, pole, 5)], { iters: 150, lim: { hand: [-40, 40], deviation: [-34, 36], supination: [-175, 22] }, ...o });
    let arm = null;
    const pose = (u, o) => {
      const k = (n) => mix(T[n], u), d = legSpan(fig, k('knee')), c = k('curl');
      b.pitch = k('lean'); b.roll = k('roll'); b.spine = { flexion: [c, c, c, c * 0.8, c * 0.6] }; b.neck = { flexion: k('neck') };
      b.leg.l = { thigh: { flexion: k('leg') + b.pitch, abduction: 1, rotation: 2 }, shin: { flexion: 5 }, foot: { dorsiflexion: 6 }, toes: {} };
      // левая рука — вперёд для равновесия, правая — на стойке
      armsAhead(b, { up: mix([88, 80], u), side: 3, bend: 10, twist: -45, protraction: 8 });
      if (arm) b.arm.r = arm;
      const to = over.z + k('back');
      let r = b.step('r', foot);
      for (let i = 0; i < 9; i++) {
        const m = b.com(), a = b.joint('foot_r'), h = b.joint('thigh_r');
        b.shift.x += over.x - m.x; b.shift.z += to - m.z;
        h.x += over.x - m.x; h.z += to - m.z;
        b.shift.y += a.y + Math.sqrt(Math.max(0.01, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
        r = b.step('r', foot);
      }
      if (!arm) { b.grasp({ ...G, slant }, ['r']); Object.assign(b.arm.r, { protraction: 4, elevation: 0 }); b.aimAt('r', held.clone().add(V(0.05, 0, -0.06)), pole, 0); hold({ iters: 200, calm: 0 }); }
      hold(o);
      arm = b.arm.r;
      return r;
    };
    for (let i = 0; i < 4; i++) pose(1);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u); tell(b, log, `u ${u}`, foot); log(`  не достаёт ${r.miss.toFixed(1)} мм, рука ${b.text()}, наклон хвата ${(Math.acos(-b.hand("r").dir.y) * 180 / Math.PI).toFixed(0)}°, от стойки ${(b.hand('r').hold.distanceTo(held) * 1000).toFixed(1)} мм, левая стопа над полом ${cm(b.gap(b.patch('sole', /^(foot|toes)_l/), Y, 0))}`); }
    for (const u of [0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25]) pose(u);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }]), gear: () => [post], pose: (u) => { pose(u); return { at: { r: held } }; },
      levels: { ...Object.fromEntries(Object.entries(QUADS).map(([n, v]) => [`${n}@r`, v])), 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.5, 'hamstring@r': 0.4, 'adductor_magnus@r': 0.4, 'rectus_femoris@l': 0.35, 'iliacus@l': 0.35, 'psoas_major@l': 0.35, 'biceps@r': 0.3, 'forearm@r': 0.3 },
    });
  },

  // Лицом к стене: тело — одна линия от ладоней до носков. Выход: ладонь и противоположная стопа по очереди отходят, тело наклоняется; потом тем же путём назад
  'wall-handstand': (fig, log) => {
    const T = { half: 0.19, near: 0.31, far: 0.51, arm: 0.511, lift: 0.04, off: 0.04, sway: 0.045, ankle: -16, knee: 6, bend: 20 };
    const H = openHand(fig, { spread: 5 }, log), b = dress(new Body(fig), H), q = H.turn(Y, V(-0.12, 0, 1)), turnOf = { r: q, l: flipQ(q) }, pole = { r: V(-0.7, 0, -0.7), l: V(0.7, 0, -0.7) };
    b.neck = { flexion: [-3, -3, -3] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 12 });
    const foot = Object.fromEntries(SIDES.map((s) => [s, b.patch('feet_' + s, new RegExp(`^(foot|toes)_${s}`))])), wall = V(0, 0, 1);
    const legs = (s, hip, ankle, knee = T.knee) => { b.leg[s] = { thigh: { flexion: hip, abduction: -1 }, shin: { flexion: knee }, foot: { dorsiflexion: ankle }, toes: {} }; };
    /** Плечи — на линии от ладоней к стене: дальняя рука почти прямая. Стена — плоскость z = 0. */
    const over = (a, hands, side = 0) => {
      const c = hands.r.clone().add(hands.l).multiplyScalar(0.5), dir = V(0, Math.cos(rad(a * 0.7)), -Math.sin(rad(a * 0.7)));
      b.pitch = 180 - a;
      let l = T.arm;
      for (let i = 0; i < 4; i++) {
        const w = b.world(), S = SIDES.map((s) => b.joint('upper_arm_' + s, w)), m = S[0].clone().add(S[1]).multiplyScalar(0.5);
        b.shift.add(c.clone().addScaledVector(dir, l).add(V(side, 0, 0)).sub(m));
        const n = b.world();
        l += T.arm - Math.max(...SIDES.map((s) => b.joint('upper_arm_' + s, n).distanceTo(hands[s])));
      }
    };
    const palms = (zr, zl, ur = 0, ul = 0) => ({ r: V(-T.half, H.lift + T.lift * ur, zr), l: V(T.half, H.lift + T.lift * ul, zl) });
    const toe = (s, w) => b.joint('toes_' + s, w).y, gap = (s, w) => b.gap(foot[s], wall, 0, w) * 1000;
    // прямое тело касается стены носками: такой у него наклон, когда ладони в z от стены
    const straight = (z) => { for (const s of SIDES) legs(s, 0, T.ankle); const a = root((v) => { over(v, palms(z, z)); return gap('r') / 1000; }, 6, 9); return { a, y: toe('r') }; };
    // руки сначала встают на пол: вместе с ними поднимаются и плечевые суставы
    let turned = null; // поворот предплечья в стойке: при почти прямой руке его не видно по положению кисти, и без этого он прыгает
    const plantAll = (hands, iters) => { for (const s of SIDES) { const r = planted(b, s, { p: hands[s], q: turnOf[s], pole: pole[s], wrist: -80, rest: (h) => (turned ? (h.a.supination - turned) * 0.6 : 0) }, { iters }); stats.turn = Math.max(stats.turn, r.tilt); } };
    const stats = { knee: [], ankle: [], turn: 0, elbow: [], off: 0, slip: 0, hand: 0 }, start = palms(T.near, T.near);
    for (const s of SIDES) b.setArm(s, { flexion: 172, elbow: 10 });
    over(7, start);
    for (const s of SIDES) b.aimAt(s, start[s].clone().add(V(0, 0.03, 0)), pole[s], -60);
    for (let i = 0; i < 5; i++) { plantAll(start, 120); over(7, start); }
    turned = b.arm.r.supination;
    stats.turn = 0;
    const spots = [0, 0.25, 0.5, 0.75, 1].map((k) => straight(lerp(T.near, T.far, k))), slope = (k) => { const x = k * 4, i = Math.min(3, Math.floor(x)), f = x - i, [p, m, n, r] = [i - 1, i, i + 1, i + 2].map((j) => spots[Math.max(0, Math.min(4, j))].a); return m + 0.5 * f * (n - p + f * (2 * p - 5 * m + 4 * n - r + f * (3 * (m - n) + r - p))); };
    log(`прямое тело: наклон ${spots.map((v) => v.a.toFixed(1)).join(' ')}°, носки на высоте ${spots.map((v) => cm(v.y)).join(' ')} см`);
    // своё окно у каждой пары: левая стопа и правая ладонь, потом правая стопа и левая ладонь
    const win = (k, a, c) => { const x = Math.min(1, Math.max(0, (k - a) / (c - a))); return { u: s5(x), up: (4 * x * (1 - x)) ** 2 }; };
    const WAY = { footL: [0, 0.42], handR: [0.06, 0.48], footR: [0.52, 0.94], handL: [0.58, 1] }, step = { l: spots[2].y - 0.012, r: spots[4].y };
    const last = { r: [0, T.ankle], l: [0, T.ankle] };
    const put = (k, air = 0, iters) => {
      const f = { l: win(k, ...WAY.footL), r: win(k, ...WAY.footR) }, h = { r: win(k, ...WAY.handR), l: win(k, ...WAY.handL) }, z = (s) => lerp(T.near, T.far, h[s].u);
      const hands = palms(z('r'), z('l'), h.r.up, h.l.up);
      b.spine = { flexion: [0, 0, 0, air, air] };
      // тело чуть сдвигается к той ладони, что стоит
      for (let i = 0; i < 2; i++) { over(slope((h.r.u + h.l.u) / 2), hands, T.sway * (h.r.up - h.l.up)); plantAll(hands, iters); }
      // носок, который стоит, чуть съезжает по стене, если нога до него уже не достаёт
      for (const s of SIDES) {
        const y = lerp(spots[0].y, step[s], f[s].u), knee = T.knee + T.bend * f[s].up;
        const r = minimize(last[s], (x) => { legs(s, x[0], x[1], knee); const w = b.world(); return [(toe(s, w) - y) * 1000, (gap(s, w) - T.off * 1000 * f[s].up) * 12, (x[1] - T.ankle) * 0.02]; }, [[-60, 60], [-46, 30]], { iters: 40 });
        legs(s, r.x[0], r.x[1], knee); last[s] = r.x;
        stats.off = Math.max(stats.off, Math.abs(gap(s) - T.off * 1000 * f[s].up)); stats.slip = Math.max(stats.slip, Math.abs(toe(s) - y) * 100); stats.knee.push(knee); stats.ankle.push(r.x[1]);
      }
      for (const s of SIDES) {
        stats.elbow.push(b.arm[s].elbow); stats.hand = Math.max(stats.hand, b.joint('hand_' + s).distanceTo(hands[s]) * 1000);
      }
    };
    for (let i = 0; i < 3; i++) put(0);
    const span = (l) => `${Math.min(...l).toFixed(0)}…${Math.max(...l).toFixed(0)}`;
    for (const k of [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0]) { put(k); log(`  ${k}: корпус ${(180 - b.pitch).toFixed(1)}°, стопы бедро/голеностоп ${SIDES.map((s) => last[s].map((v) => v.toFixed(0)).join('/')).join(' ')}, локти ${stats.elbow.slice(-2).map((v) => v.toFixed(0))}, центр тяжести ${cm(b.com().x)} ${cm(b.com().z)}, голова над полом ${cm(b.gap(b.patch('head', /^(head|neck)/), Y, 0))}`); }
    const all = b.patch('body', /^(spine|pelvis|thigh|shin|head|neck)/), HOLD = 3, GO = 2.6, WAIT = 0.4;
    let nearest = Infinity;
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: HOLD }, { id: 'down', dur: GO }, { id: 'touch', dur: WAIT }, { id: 'up', dur: GO }]),
      pose: (_, t) => {
        put(t < HOLD ? 0 : t < HOLD + GO ? (t - HOLD) / GO : t < HOLD + GO + WAIT ? 1 : 1 - (t - HOLD - GO - WAIT) / GO, t < HOLD ? 0.4 * Math.sin(Math.PI * t / 1.5) ** 2 : 0);
        nearest = Math.min(nearest, b.gap(all, wall, 0)); if (t === 0) log(`рука ${b.text()}`);
      },
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.7, trapezius_upper: 0.5, serratus_anterior: 0.4, abs: 0.6, obliques: 0.3, gluteus_maximus: 0.3, forearm: 0.3 },
      gear: () => [{ kind: 'wall', z: 0, turn: 180, width: 1.5, height: 2.3 }],
    });
    log(`колени ${span(stats.knee)}°, голеностопы ${span(stats.ankle)}°, стопы от стены мимо до ${stats.off.toFixed(1)} мм, носок съезжает по ней до ${stats.slip.toFixed(1)} см, ладони мимо до ${stats.hand.toFixed(2)} мм, довёрнуты до ${stats.turn.toFixed(0)}°, локти ${span(stats.elbow)}°, тело до стены ${cm(nearest)} см`);
    return res;
  },
};
