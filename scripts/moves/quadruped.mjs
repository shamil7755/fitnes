// Упражнения на четвереньках: свободная нога поднимается, отводится, описывает круг, рука проходит под корпусом.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import * as THREE from 'three';
import { Body, along, at, elbowTo, spin, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { armSpan, HOLD, MAT, THIGH, breath, footTurn, gapOf, kneel } from './lib/yoga-floor.mjs';
import { glide } from './lib/pilates2-mat.mjs';
import { planted } from './lib/hands.mjs';
import { gripFor } from './lib/grip.mjs';
import { minimize, root } from './lib/solve.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { footOf, legOf, lowest, swing } from './lib/kick-foot.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { F, FLAT, SIDES, X, Y, above, balance, clearance, elbowBack, flip, flipQ, footOnShin, mixLeg, onFours, openHand, other, shape, sign, thigh } from './lib/quadruped.mjs';

const mat = (more = {}) => ({ kind: 'mat', ...MAT, z: -0.12, ...more });
/** Поднять, задержать, опустить: цикл начинается наверху. */
const KICK = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }];
const cm = (v) => (v * 100).toFixed(1);

/** Одна нога ходит между коленом на коврике и положением end; x — на сколько таз уходит к опорной ноге. */
function lifting(fig, log, { end, x = 0.014, roll = 0, mid, fours }) {
  const Q = onFours(fig, log, fours), { b } = Q;
  const place = (u, s = 'r', iters = 30) => {
    const k = s === 'r' ? 1 : -1, stood = Q.stand({ x: x * u * k, roll: roll * u * k, knees: [other(s)], iters });
    const from = Q.rest(s), p = mixLeg(from, end, u);
    if (mid) for (const [n, v] of Object.entries(mid)) p[n] += v * 4 * u * (1 - u);
    return { ...stood, ...Q.leg(s, p) };
  };
  for (const u of [0, 0.15, 0.3, 0.5, 0.75, 1]) { const r = place(u); log(`u ${u}: колено ${r.knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка руки ${r.error.toFixed(1)}, опорное колено мимо ${r.off.toFixed(1)} мм, центр тяжести внутри опоры на ${balance(b, Q, ['l']).toFixed(1)} см`); }
  return { ...Q, place };
}

const say = (p) => p.toArray().map(cm).join(' ');

export const moves = {
  // Колено остаётся согнутым под прямым углом, бедро поднимается до уровня спины; ноги чередуются
  'donkey-kick': (fig, log) => {
    const { b, place } = lifting(fig, log, { end: { turn: thigh({ back: 89, side: 3 }), knee: 90, ankle: 82 } });
    const rhythm = taking([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.2 }]);
    // порядок отрезков: правая наверху → вниз → пауза → левая вверх …
    const order = ['top', 'down', 'touch', 'up'], phases = [];
    for (const s of SIDES) for (const id of order) phases.push({ id, side: id === 'up' ? other(s) : s, dur: { top: 0.6, down: 1.5, touch: 0.2, up: 1.2 }[id] });
    let from = 0;
    const list = phases.map((p) => ({ id: p.id, side: p.side, from: round(from), to: round(from += p.dur) })), total = round(from);
    const own = { ...rhythm, total, phases: list, u(t) { const x = t % total, p = list.find((k) => x < k.to) ?? list.at(-1), k = (x - p.from) / (p.to - p.from), v = p.id === 'top' ? 1 : p.id === 'touch' ? 0 : p.id === 'down' ? 1 - s5(k) : s5(k); return p.side === 'r' ? v : -v; } };
    return cycle(b, log, { rhythm: own, pose: (u) => { place(Math.abs(u), u < 0 ? 'l' : 'r'); }, levels: { gluteus_maximus: 1, hamstring: 0.5, lower_back: 0.25, abs: 0.25 }, gear: () => [mat()] });
  },

  // Бедро уходит в сторону почти до уровня таза, колено согнуто, голень всё время параллельна полу; корпус не заваливается
  'fire-hydrant': (fig, log) => {
    const { b, place } = lifting(fig, log, { end: { turn: thigh({ side: 78 }), knee: 90, ankle: 62 }, x: 0.022, roll: 2, mid: { knee: 6, ankle: -9, toes: -9 } });
    return cycle(b, log, { rhythm: tempo(KICK), pose: (u) => { place(u); }, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.6, 'tensor_fasciae_latae@r': 0.4, 'gluteus_medius@l': 0.3, abs: 0.25 }, gear: () => [mat()] });
  },

  // Колено описывает большой круг: вперёд, в сторону, назад и вниз под таз; пола не касается
  'quadruped-hip-circles': (fig, log) => {
    const Q = onFours(fig, log), { b } = Q, T = 4.4;
    const pose = (_, t) => {
      const f = 2 * Math.PI * (t / T + 0.34), back = 24 - 46 * Math.cos(f), side = 36 + 33 * Math.sin(f);
      const r = Q.stand({ x: 0.018, roll: 1.5 * Math.sin(f), knees: ['l'], iters: 30 });
      return { r, back, side, l: Q.leg('r', { turn: thigh({ back, side, out: -0.0095 * back * side }), knee: 109 - 0.3 * back, ankle: 48 }) };
    };
    for (let i = 0; i < 12; i++) { const { r, back, side, l } = pose(0, (i / 12) * T); log(`${((i / 12) * T).toFixed(1)} с: назад ${back.toFixed(0)}°, в сторону ${side.toFixed(0)}°, колено ${l.knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка руки ${r.error.toFixed(1)}`); }
    const rhythm = tempo([{ id: 'down', dur: 2.2 }, { id: 'up', dur: 2.2 }]);
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(u, t); }, levels: { 'gluteus_medius@r': 1, 'gluteus_maximus@r': 0.8, 'gluteus_minimus@r': 0.8, 'iliacus@r': 0.6, 'psoas_major@r': 0.6, 'adductor_longus@r': 0.4, 'deep_hip_rotators@r': 0.5, abs: 0.25 }, gear: () => [mat()] });
  },

  // Из упора на коленях нога выпрямляется назад и вверх, чуть выше спины
  'quadruped-leg-swing': (fig, log) => {
    const { b, place } = lifting(fig, log, { end: { turn: thigh({ back: 101, side: 3 }), knee: 4, ankle: 50 } });
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.2 }]), pose: (u) => { place(u); }, levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.7, 'quadriceps@r': 0.5, lower_back: 0.3, abs: 0.25 }, gear: () => [mat({ length: 2, z: -0.3 })] });
  },

  // Петля обхватывает стопу, другой конец прижат к коврику правой ладонью; нога из-под живота выпрямляется назад
  'band-donkey-kick': (fig, log) => {
    const Q = onFours(fig, log, { lift: 0.003, hand: 0.225, bend: 15 }), { b, palms } = Q, WIDE = 0.035;
    // стопа проходит чуть снаружи от колена, голень приподнята, таз слегка наклонён: колено не задевает ни коврик, ни петлю
    const pose = (u) => {
      const k = 4 * u * (1 - u), r = Q.stand({ x: 0.014, roll: 7 * k, knees: ['l'], iters: 30 });
      return { r, l: Q.leg('r', { turn: thigh({ back: lerp(-45, 88, u), side: lerp(3, 4, u) - k, out: -20 * k }), knee: lerp(136, 9, u) + 16 * k, ankle: lerp(50, 84, u) - 6 * k }) };
    };
    pose(0.5);
    const palm = palms.r.p, band = strap('foot', [ring(b, 'r', 'foot', { above: 0.055, reach: 0.036 }), { at: [round(palm.x - 0.06), F + 0.0015, round(palm.z + 0.045)], half: WIDE, squeeze: 0.8 }], { width: 0.034, thick: 0.004, tight: 1.12 });
    for (const u of [0, 0.15, 0.3, 0.5, 0.75, 1]) { const { r, l } = pose(u); log(`u ${u}: колено ${l.knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка руки ${r.error.toFixed(1)}`); }
    const res = cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]), pose: (u) => { pose(u); return { tracks: band.tracks(b.world()) }; }, levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.6, 'quadriceps@r': 0.35, lower_back: 0.25, abs: 0.25 }, gear: (_, tracks) => [mat({ length: 2, z: -0.3 }), band.gear(tracks, log)] });
    band.drift(res.frames, log);
    log(`лента до кожи: ${clearance(b, res, band.gear(res.extra.tracks), 'r').join(' ')} мм`);
    return res;
  },

  // Лицом к стойке: петля идёт от неё к щиколотке, почти прямая нога уходит назад, корпус и таз стоят на месте
  'band-standing-kickback': (fig, log) => {
    const post = { kind: 'post', x: 0, z: 0.5, r: 0.026, height: 1.45 }, T = { lean: 13, hip: 0.874, stand: { x: 0.045, z: 0.03, yaw: 6 }, x: -0.105, yaw: 5, low: { thigh: 3, knee: 24, ankle: 24 }, high: { thigh: 38, knee: 7, ankle: -4 } };
    const b = new Body(fig, { ...gripFor(fig, post.r + 0.0025, 8, log), slant: 8 }), H = V(0, T.hip, 0);
    b.pitch = T.lean; b.neck = { flexion: [-3, -4, -4] };
    b.hipsAt(H);
    const stood = b.step('l', T.stand);
    // кисти держат стойку одна над другой, большие пальцы сверху
    const held = { r: V(0, 1.27, post.z), l: V(0, 1.16, post.z) };
    for (const s of SIDES) {
      const m = (v) => (s === 'r' ? v : flip(v)), pole = m(V(-0.5, -1, -0.1));
      b.aimAt(s, held[s].clone().add(m(V(-0.075, 0, -0.035))), pole, 0);
      let e;
      for (let i = 0; i < 3; i++) e = b.reach(s, (h) => [at(h.hold, held[s]), along(h.dir, Y.clone().negate()), elbowTo(h, pole, 60)], { iters: 200, calm: 0 });
      log(`рука ${s}: ошибка ${e.error.toFixed(2)}, ${b.text(s)}`);
    }
    const pose = (k) => {
      const mix = (n) => lerp(T.low[n], T.high[n], k), th = mix('thigh'), knee = mix('knee'), pitch = th + knee - mix('ankle');
      return swing(b, 'r', { H, p: legOf(fig, { thigh: th, knee }).add(H).setX(T.x), pitch, yaw: T.yaw });
    };
    pose(0);
    const band = strap('ankle', [ring(b, 'r', 'shin', { above: 0.07, reach: 0.036 }), { at: [post.x, 0.1, post.z], r: post.r }], { width: 0.04, tight: 1.12 });
    log(`стоит: колено ${stood.knee.toFixed(0)}°, не хватает ${stood.miss.toFixed(0)} мм`);
    for (const k of [0, 0.25, 0.5, 1]) { const r = pose(k); log(`  ход ${k}: колено ${r.knee.toFixed(0)}°, голеностоп ${say(b.joint('foot_r'))}, до пола ${cm(lowest(b, 'r'))} см, центр тяжести ${say(b.com())}`); }
    const res = cycle(b, log, { rhythm: tempo(KICK), pose: (u) => { pose(u); return { at: held, tracks: band.tracks(b.world()) }; }, levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.6, 'gluteus_medius@l': 0.3, lower_back: 0.25 }, gear: (_, tracks) => [post, band.gear(tracks, log)] });
    band.drift(res.frames, log);
    log(`лента до кожи: ${clearance(b, res, band.gear(res.extra.tracks), 'r').join(' ')} мм`);
    return res;
  },

  // Сидя, стопы широко стоят на месте; оба колена переходят с одной стороны на другую, руки сложены перед грудью
  'hip-switches': (fig, log) => {
    const b = new Body(fig), seat = b.patch('сидя', /^(pelvis|thigh)(_ease\d)?(_[rl])?$/, (p, n) => p[1] > 0.76 && p[1] < 1 && n[1] < 0.5), A = { x: 0.47, z: 0.43 };
    const foot = Object.fromEntries(SIDES.map((s) => [s, b.patch('стопа ' + s, new RegExp(`^(foot|toes)_${s}`))])), low = Object.fromEntries(SIDES.map((s) => [s, b.patch('голень ' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}$`), (p) => p[1] < 0.5)]));
    const y = { r: 0.05, l: 0.05 }, lay = { in: 84, out: 88 };
    /** s: 1 — колени слева, −1 — справа. */
    const trunk = (s) => {
      const up = 1 - s * s;
      b.pitch = lerp(3, -9, up); b.yaw = 26 * s; b.roll = -3 * s; b.spine = { flexion: [2, 2, 1, 0, 0].map((v) => v * (0.4 + up)), rotation: 1.5 * s, side_bend: -0.6 * s }; b.neck = { flexion: lerp(-1, 1, up), rotation: 2 * s };
      b.rest(seat, Y, F, 0.012); b.hipsAt(V(0, b.hips().y, 0));
    };
    const legs = (s, times = 3) => SIDES.map((k) => {
      const m = (v) => (k === 'r' ? v : flip(v)), d = k === 'r' ? s : -s, a = rad(d > 0 ? d * lay.in : d * lay.out); // d = 1 — колено внутрь, −1 — наружу
      let r;
      for (let i = 0; i < times; i++) {
        const p = V(-A.x, y[k], A.z), h = m(b.joint('thigh_' + k)), line = p.clone().sub(h).setY(0).normalize(), side = V(line.z, 0, -line.x); // внутрь
        const pole = Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
        r = b.legTo(k, { p: m(p), q: new THREE.Quaternion(), pole: m(pole) });
        const q = footOnShin(fig, h, m(b.joint('shin_' + k)), p, lerp(82, 62, 1 - d * d));
        r = b.legTo(k, { p: m(p), q: k === 'r' ? q : flipQ(q), pole: m(pole) });
        y[k] -= b.gap(foot[k], Y, F) + 0.003;
      }
      return r;
    });
    const pose = (s, times) => { trunk(s); return legs(s, times); };
    pose(0, 8);
    clasp(b, { p: V(0, b.joint('upper_arm_r').y - 0.12, b.joint('upper_arm_r').z + 0.25) }, log);
    // крайнее положение: оба колена лежат на коврике
    for (const [n, k] of [['in', 'r'], ['out', 'l']]) lay[n] = root((v) => { lay[n] = v; pose(1, 4); return b.gap(low[k], Y, F) * 100 + 0.4; }, lay[n], lay[n] - 2, 1e-3, 10);
    log(`колени лежат: внутрь ${lay.in.toFixed(1)}°, наружу ${lay.out.toFixed(1)}°`);
    for (const s of [1, 0.75, 0.5, 0.25, 0, -0.5, -1]) { const r = pose(s, 5); log(`s ${s}: колени ${r.map((v) => v.knee.toFixed(0)).join(' и ')}°, правое ${say(b.joint('shin_r'))}, левое ${say(b.joint('shin_l'))}, голеностопы ${say(b.joint('foot_r'))} | ${say(b.joint('foot_l'))}, над ковриком, мм: ноги ${SIDES.map((k) => (b.gap(low[k], Y, F) * 1000).toFixed(0)).join(' ')}, таз ${say(b.hips())}, центр тяжести ${say(b.com())}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 2.1 }]), pose: (u) => { pose(2 * u - 1); },
      levels: { gluteus_medius: 0.8, gluteus_minimus: 0.8, deep_hip_rotators: 1, gluteus_maximus: 0.6, abductors: 0.6, tensor_fasciae_latae: 0.5, abs: 0.35, lower_back: 0.3 }, gear: () => [mat({ width: 1.2, length: 1.2, z: 0.2 })],
    });
  },

  // Лёжа на животе, лоб на сложенных кистях: колени разведены, стопы соединены, бёдра поднимаются над ковриком
  'prone-frog': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [4, 6, 4] }, log), front = (y0, y1) => (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1;
    for (const s of SIDES) b.fingers[s] = H.fingers;
    const chest = b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.3)), lap = b.patch('lap', /^(pelvis|spine_01)/, front(0.84, 1)), face = b.patch('face', /^head/, (p, n) => n[2] > 0.2), knee = b.patch('колено r', /^(thigh|shin)(_ease\d)?_r$/, (p) => p[1] < 0.6 && p[1] > 0.3);
    const T = { wide: 38, back: -0.12, foot: V(-0.045, 0.3, -0.5), up: -0.1 }, ups = [-0.1, -0.1];
    let drop = 0;
    const legs = (lift) => {
      const h = b.joint('thigh_r'), turn = spin(X, lift), about = (p) => p.clone().sub(h).applyQuaternion(turn).add(h);
      const K = h.clone().add(V(-Math.sin(rad(T.wide)), 0, -Math.cos(rad(T.wide))).multiplyScalar(THIGH * Math.cos(rad(drop)))).add(V(0, -THIGH * Math.sin(rad(drop)), 0)), dir = K.clone().sub(h);
      // голеностоп: у середины, на длину голени от колена
      const out = V(T.foot.x - K.x, 0, T.back), up = Math.sqrt(0.3995 ** 2 - out.x ** 2 - out.z ** 2), A = K.clone().add(V(out.x, up, out.z));
      const q = turn.clone().multiply(footTurn(fig, V(0.1, 0.25, -1), V(-0.9, -0.45, -0.1)));
      const r = b.legTo('r', { p: about(A), q, pole: dir.applyQuaternion(turn) });
      b.mirror('r', ['leg']);
      return r;
    };
    // корпус: грудь тоже лежит
    const lean = root((p) => { b.pitch = p; b.spine = { flexion: [-1, -1, 0, 1, 1] }; b.rest(lap, Y, F, 0.012); return (b.gap(chest, Y, F) + 0.01) * 100; }, 86, 88, 1e-4, 14);
    log(`корпус лежит под ${lean.toFixed(1)}°`);
    const lie = (u) => {
      b.pitch = lean + 1.6 * u; b.spine = { flexion: [-1 - 1.2 * u, -1 - 0.8 * u, 0, 1, 1] };
      b.rest(lap, Y, F, 0.012); b.shift.z -= b.hips().z;
    };
    lie(0);
    drop = root((d) => { drop = d; legs(0); return (b.gap(knee, Y, F) + 0.004) * 100; }, 5, 7, 1e-3, 12);
    // руки: правая кисть на коврике, левая на ней
    const sh = b.joint('upper_arm_r'), Z = sh.z + 0.215, own = {
      r: { p: V(-0.085, F + H.lift, Z), q: H.turn(Y, V(1, 0, 0.12)) }, l: { p: V(0.085, F + H.lift + 0.027, Z + 0.004), q: flipQ(H.turn(V(-0.02, 1, 0), V(1, 0, 0.12))) },
    };
    const arms = (iters) => SIDES.map((s) => { const m = (v) => (s === 'r' ? v : flip(v)); return planted(b, s, { ...own[s], pole: m(V(-1, T.up, 0.1)), wrist: -10, k: 120 }, { iters }); });
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 4, elevation: 14 }); b.aimAt(s, own[s].p, s === 'r' ? V(-1, 0, 0.3) : V(1, 0, 0.3), -80); }
    arms(200);
    const arm = b.patch('предплечье r', /^(forearm|radius|upper_arm)(_ease\d)?_r$/, (p) => p[1] < 1.15);
    const top = b.patch('кисть сверху', /^(hand|index_01|middle_01|ring_01)_l$/);
    { const P = b.surface(top); let y = 0; for (let i = 1; i < P.length; i += 3) y = Math.max(y, P[i]); T.head = y; }
    // лоб — над кистями: сколько до них от той части лица, что прямо над ними
    const brow = () => { const P = b.surface(face); let m = 9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.06 && Math.abs(P[i + 2] - Z - 0.01) < 0.035) m = Math.min(m, P[i + 1]); return (m - T.head + 0.004) * 100; };
    b.neck.flexion = root((k) => { b.neck.flexion = k; return brow(); }, -4, 0, 1e-3, 12);
    const nod = b.neck.flexion;
    const pose = (u, iters = 30) => { lie(u); b.neck.flexion = nod; b.neck.flexion = root((k) => { b.neck.flexion = k; return brow(); }, nod, nod + 0.5, 1e-3, 8); T.up = lerp(ups[0], ups[1], u); const a = arms(iters), l = legs(17 * u); return { a, l }; };
    // локти лежат на коврике и внизу, и наверху
    for (const u of [0, 1, 0, 1]) ups[u] = root((v) => { ups[u] = v; pose(u, 60); return (b.gap(arm, Y, F) + 0.004) * 100; }, ups[u], ups[u] + 0.05, 1e-3, 10);
    log(`локти: ${ups.map((v) => v.toFixed(2)).join(' ')}`);
    for (const u of [0, 0.5, 1]) { const { a, l } = pose(u, 100), w = b.world(); log(`u ${u}: шея ${b.neck.flexion.toFixed(1)}°, колено ${l.knee.toFixed(0)}° ${say(b.joint('shin_r', w))}, голеностоп ${say(b.joint('foot_r', w))}, над ковриком, мм: колено ${(b.gap(knee, Y, F, w) * 1000).toFixed(0)}, грудь ${(b.gap(chest, Y, F, w) * 1000).toFixed(0)}, рука ${(b.gap(arm, Y, F, w) * 1000).toFixed(0)}; локоть ${say(b.joint('forearm_r', w))}, плечо ${say(b.joint('upper_arm_r', w))}, ошибки ${a.map((r) => r.error.toFixed(1) + '/' + r.tilt.toFixed(0) + '°').join(' ')}, ${b.text('r')} | ${b.text('l')}, до лба ${brow().toFixed(2)} см, лицо над ковриком ${cm(b.gap(face, Y, F, w))}, кисти z ${cm(Z)}, голова z ${cm(b.joint('head', w).z)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.1 }]), pose: (u) => { pose(u); },
      levels: { gluteus_maximus: 1, gluteus_medius: 0.5, deep_hip_rotators: 0.5, hamstring: 0.4, lower_back: 0.3 }, gear: () => [mat({ length: 1.75, z: 0.1, width: 0.8 })],
    });
  },

  // С четверенек правая рука проходит под корпусом влево, правое плечо и ухо ложатся на коврик; таз остаётся над коленями
  'thread-the-needle': (fig, log) => {
    const Q = onFours(fig, log, { hand: 0.2 }), { b, spot, hand } = Q, L = { p: Q.palms.l.p.clone().add(V(0.05, 0, 0.07)), q: Q.palms.l.q }, R0 = { p: Q.palms.r.p.clone(), q: Q.palms.r.q };
    const Kr = spot.K, Kl = flip(spot.K), head = b.patch('голова', /^head/), shoulder = b.patch('плечо r', /^(upper_arm|scapula|clavicle|spine_0[45])(_ease\d)?(_r)?$/, (p) => p[0] < 0.02 && p[1] > 1.15);
    const soft = openHand(fig, { spread: 1, curl: [14, 18, 10] }), blendF = (k) => Object.fromEntries(Object.keys(hand.fingers).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(hand.fingers[n]), ...Object.keys(soft.fingers[n] ?? {})])].map((c) => [c, lerp(hand.fingers[n][c] ?? 0, soft.fingers[n]?.[c] ?? 0, k)]))]));
    const START = { pitch: b.pitch, roll: 0, hipZ: b.hips().z, bend: 0, twist: 0, side: 0, nf: -4, nt: 0, ns: 0, pr: 6 }, END = { pitch: 118, roll: 8, hipZ: -0.215, bend: 2, twist: 9, side: 0, nf: 0, nt: 5, ns: 0, pr: 22 };
    const body = (c, u) => {
      b.pitch = c.pitch; b.roll = c.roll; b.spine = { flexion: c.bend, rotation: [0.5, 0.8, 1, 1.3, 1.4].map((k) => k * c.twist), side_bend: c.side }; b.neck = { flexion: c.nf, rotation: c.nt, side_bend: c.ns };
      Object.assign(b.arm.r, { protraction: c.pr, elevation: -2 }); Object.assign(b.arm.l, { protraction: lerp(6, -4, u), elevation: -2 });
      const w = () => b.world();
      const s = minimize(b.shift.toArray().map((v) => v * 100), (x) => { b.shift.fromArray(x).multiplyScalar(0.01); const k = w(); return [(b.joint('thigh_r', k).distanceTo(Kr) - THIGH) * 1000, (b.joint('thigh_l', k).distanceTo(Kl) - THIGH) * 1000, (b.hips(k).z - c.hipZ) * 1000]; }, [], { iters: 20, h: 1e-3 });
      b.shift.fromArray(s.x).multiplyScalar(0.01);
      return SIDES.map((k) => kneel(b, k, spot).off);
    };
    // конец: плечо и голова сбоку лежат на коврике
    const names = ['pitch', 'roll', 'twist', 'side', 'nt', 'ns', 'nf'], hold = [118, 8, 9, 0, 6, 0, 0], soften = [0.15, 0.5, 1.2, 1.5, 1, 1, 1];
    const axis = () => { const w = b.world(), m = w[b.id('head')]; return X.clone().transformDirection(m); }; // от уха к уху: +x — к левому
    for (let i = 0; i <= 6; i++) body(Object.fromEntries(Object.keys(START).map((k) => [k, lerp(START[k], END[k], i / 6)])), i / 6);
    const dir = V(1, 0, -0.22).normalize(), settle = (x) => { // корпус по числам x, правая рука лежит под ним
      names.forEach((n, i) => { END[n] = x[i]; });
      body(END, 1);
      b.aim('r', { u: V(dir.x, -0.07, dir.z), m: Y, bend: 6, twist: 60 });
    };
    const s = minimize(names.map((n) => END[n]), (x) => {
      settle(x);
      const w = b.world(), e = axis();
      return [(b.gap(shoulder, Y, F, w) + 0.012) * 1000, (b.gap(head, Y, F, w) + 0.004) * 1000, (1 - e.y) * 60, ...x.map((v, i) => (v - hold[i]) * soften[i])];
    }, [[95, 140], [-20, 25], [0, 13], [-6, 6], [-15, 25], [-15, 15], [-12, 12]], { iters: 60, h: 0.05 });
    settle(s.x);
    log(`поза: ${names.map((n, i) => `${n} ${s.x[i].toFixed(1)}`).join(', ')}; плечо ${(b.gap(shoulder, Y, F) * 1000).toFixed(0)} мм, голова ${(b.gap(head, Y, F) * 1000).toFixed(0)} мм, ось ушей ${axis().toArray().map((v) => v.toFixed(2)).join(' ')}, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} | ${say(b.joint('upper_arm_l'))}`);
    // путь правой кисти: оторвать от коврика, провести под грудью, положить тыльной стороной вниз
    const sh = b.joint('upper_arm_r'), endP = V(sh.x, 0, sh.z).addScaledVector(dir, armSpan(fig, 5)).setY(F + 0.034), endQ = hand.turn(V(0, -1, 0), dir);
    const way = [0, 1, 2].map((k) => glide([[0, R0.p.getComponent(k)], [0.3, [-0.15, 0.13, 0.19][k]], [0.65, [0.1, 0.085, 0.15][k]], [1, endP.getComponent(k)]]));
    const midQ = hand.turn(V(-0.2, 0.1, 1).normalize(), V(0.9, -0.3, 0).normalize()), turn = (k) => (k < 0.5 ? R0.q.clone().slerp(midQ, s5(k * 2) ) : midQ.clone().slerp(endQ, s5(k * 2 - 1)));
    const pose = (u, k = 0, iters = 40) => {
      const c = Object.fromEntries(Object.keys(START).map((n) => [n, lerp(START[n], END[n], u)])); c.bend += 0.35 * k;
      const off = body(c, u);
      b.fingers.r = blendF(u);
      const l = planted(b, 'l', { ...L, pole: flip(V(-0.55 * u - 0.15, 0.1 * u, -1)), lim: { elbow: [-6, 150] } }, { iters });
      const r = planted(b, 'r', { p: V(way[0](u), way[1](u), way[2](u)), q: turn(u), pole: elbowBack(90).lerp(V(-0.35, 0.25, -1), s5(Math.min(1, u * 1.6))), wrist: lerp(-60, 0, Math.min(1, u * 2)), k: lerp(200, 40, u), lim: { elbow: [-6, 150], supination: [-185, 40] } }, { iters });
      return { off, l, r };
    };
    for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0]) body(Object.fromEntries(Object.keys(START).map((n) => [n, lerp(START[n], END[n], u)])), u);
    for (const s of SIDES) b.aimAt(s, s === 'r' ? R0.p : L.p, s === 'r' ? elbowBack(90) : flip(elbowBack(90)), -80);
    pose(0, 0, 200);
    for (let i = 0; i <= 20; i++) { const u = i / 20, { off, l, r } = pose(u, 0, 100); if (i % 2 === 0) log(`u ${u}: колени мимо ${off.map((v) => v.toFixed(1)).join(' ')} мм, левая рука: ошибка ${l.error.toFixed(1)}, довёрнута ${l.tilt.toFixed(0)}°, локоть ${say(b.joint('forearm_l'))}; правая: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, локоть ${say(b.joint('forearm_r'))}, кисть ${say(b.joint('hand_r'))}, ${b.text('r')}; рука над ковриком ${(gapOf(b, 'локоть') * 1000).toFixed(0)}`); }
    return cycle(b, log, { rhythm: tempo([HOLD[0], { id: 'down', dur: 2.9 }, HOLD[2], { id: 'up', dur: 2.9 }]), pose: (u, t) => { pose(u, breath(t)); }, levels: { 'latissimus_dorsi@r': 0.7, 'deltoid_posterior@r': 1, 'rhomboids@r': 0.9, 'trapezius_middle@r': 0.9, upper_back: 0.5, obliques: 0.3 }, gear: () => [mat({ width: 1.2, length: 1.6, z: -0.05 })] });
  },
};
