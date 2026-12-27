// Самомассаж: тело едет по валику или мячу вперёд-назад, опора — ладони, предплечья, стопы. Валик катится вдвое медленнее тела и не скользит.
// Сидя (propped, seatRoll, ballSeat), лицом вниз на предплечьях (proneRoll), на боку (sideRoll), на голенях (shinRoll), бедро в стороне (groinRoll), на спине (backRoll).
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, facing, flip, flipQ, sign, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { ring, strap } from './bands-ring.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { FIST, forearm, tiptoe } from './prone.mjs';
import { footOnShin } from './quadruped.mjs';
import { armSpan, elbowBack, palmDown } from './yoga-floor.mjs';
import { air as airLeg } from './supine.mjs';
import { layLeg, lieDown, matUnder } from '../stretch2.mjs';
import { lay } from '../../../src/body/gear/bands.ts';
import { heelLeg, holder, sitter } from './calves4-strap.mjs';
import { F, ROLL, SHORT, SLOW, SOFT, bisect, lift, mat, rolled, table, where } from './rollers.mjs';
import { touches } from './still-stretcha.mjs';
import { legSpan } from './stretch-pose.mjs';
import { Shell, drape, keep, legShell } from './stretch2-skin.mjs';

export { F };
const UPPER = 0.2708, FORE = 0.2476, THIGH = 0.4223, SHIN = 0.3995;
/** Кулак, в котором ничего не зажато. */
const LOOSE_FIST = Object.fromEntries([...['index', 'middle', 'ring', 'little'].flatMap((n, i) => [[`${n}_01`, { flexion: 60 + i * 3 }], [`${n}_02`, { flexion: 86 }], [`${n}_03`, { flexion: 43 }]]), ['thumb_01', { flexion: -10, abduction: 13.6, rotation: 4.6 }], ['thumb_02', { flexion: 5 }], ['thumb_03', { flexion: 11.5 }]]);
export const SEAT = /^(pelvis|spine_01|thigh(_ease\d)?_[rl])$/;

/** Прямая нога на весу: lift — на сколько ° голеностоп выше таза, side — на сколько м он дальше от середины, чем тазобедренный сустав, point — носок от себя, °. */
export function reachLeg(b, s, { lift: up = 0, side = 0, knee = 5, point = 22 }) {
  const h = b.joint('thigh_' + s), n = legSpan(b.fig, knee), a = rad(up), far = Math.sqrt(n * n - side * side), d = V(sign(s) * side, Math.sin(a) * far, Math.cos(a) * far).normalize();
  const t = Y.clone().addScaledVector(d, -d.y).normalize(), k = rad(point), toe = t.clone().multiplyScalar(Math.cos(k)).addScaledVector(d, Math.sin(k)), sole = d.clone().multiplyScalar(-Math.cos(k)).addScaledVector(t, Math.sin(k));
  return b.legTo(s, { p: h.addScaledVector(d, n), q: footTurn(b, s, sole, toe), pole: t });
}

/**
 * Сидя, обе ладони стоят на полу сзади в z = 0 пальцами к стопам, таз на весу или на снаряде. off — где плечи по z от ладоней при u = 0 и u = 1.
 * trunk(u, y) ставит корпус так, что таз на высоте y, а руки достают до пола; arms(u, y) — ещё и руки (от позы прошлого кадра они не зависят).
 */
export function propped(fig, log, { hand = 0.2, yaw = -13, off = [-0.33, 0.04], reach = 0.508, spine = [3, 3, 2, 2, 1], neck = [9, 6] } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), a = rad(yaw), p = V(-hand, F + H.lift, 0), q = H.turn(Y, V(-Math.sin(a), 0, Math.cos(a))), pole = V(-0.3, 0, -1);
  dress(b, H);
  for (const s of SIDES) footTurn(b, s, Y, Z); // подошва считается один раз и при этом ставит ногу
  const trunk = (u, y) => {
    const z = lerp(...off, u);
    b.spine = { flexion: spine }; b.neck = { flexion: lerp(...neck, u) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -3 });
    const w = p.x - b.joint('upper_arm_r').x, top = p.y + Math.sqrt(reach ** 2 - z * z - w * w);
    b.pitch = bisect((k) => { b.pitch = k; return b.joint('upper_arm_r').y - b.hips().y - (top - y); }, -85, -5);
    const S = b.joint('upper_arm_r'); b.shift.y += top - S.y; b.shift.z += z - S.z;
  };
  const arms = (u, y, n = 2) => {
    let r;
    // подбор начинается с чуть согнутого локтя: от прямой руки он не находит выхода, и ладонь ползёт по полу
    for (let i = 0; i < n; i++) { trunk(u, y); b.aimAt('r', p, pole, -80); r = planted(b, 'r', { p, q, pole, wrist: -60, rest: (h) => (h.a.supination + 172) * 0.3 }, { iters: 60 }); b.mirror('r', ['arm']); }
    return { miss: b.joint('hand_r').distanceTo(p) * 1000, tilt: r.tilt };
  };
  b.pitch = -50; b.shift.set(0, 0.2, 0);
  return { b, trunk, arms, p };
}

/**
 * Сидя, руки сзади: валик катится под бёдрами или ягодицами. legs(b, u) ставит ноги; near — где валик от тазобедренных суставов по z при u = 1 (таз у стоп);
 * hip — примерная высота таза (точная находится по коже участка part).
 */
export function seatRoll(fig, log, { off, near, hip = 0.23, legs, part = SEAT, roll = { ...ROLL, length: 0.6 }, x = 0, rhythm = SLOW, levels, mat: place = [0.4, 1.7], pairs = [], ...how }) {
  const { b, trunk, arms, p } = propped(fig, log, { off, ...how }), skin = b.patch('на валике', part), n = 12;
  let high = () => [hip], path, roller;
  for (let k = 0; k < 4; k++) {
    // колено и таз проезжают столько же, сколько плечи, а валик — вдвое меньше: так он катится, а не скользит
    path = table(n, (t) => { arms(1 - t, high(t)[0]); return [b.hips().z]; });
    const start = path(0)[0], way = path; roller = (u) => start + near + (way(1 - u)[0] - start) / 2;
    if (k === 3) break;
    const was = high;
    high = table(n, (t) => { const u = 1 - t; let y = was(t)[0]; arms(u, y, 2); for (let i = 0; i < 5; i++) { trunk(u, y); legs(b, u); y += lift(b, skin, roller(u)); } return [y]; });
  }
  const pose = (u) => { const r = arms(u, high(1 - u)[0]); return { r, l: legs(b, u) }; };
  for (const u of [1, 0.5, 0]) {
    const { r, l } = pose(u), z = roller(u);
    log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, валик ${z.toFixed(3)} (${cm(z - b.hips().z)} от таза), колени ${[].concat(l).map((v) => `${v.knee.toFixed(0)}/${v.miss.toFixed(0)}`).join(' ')}, голеностоп ${xyz(b.joint('foot_r'))}; запястье мимо ${r.miss.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}; ${where(b, z)}${pairs.length ? '; ' + touches(b, pairs) : ''}`);
  }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u); return { tracks: rolled(roller(u), 0, x) }; }, levels, gear: () => [roll, mat(...place)] });
}

/** На сколько поднять участок тела, чтобы он лежал на мяче радиуса r с серединой над точкой (x, z), продавившись на soft, м. */
export function onBall(b, part, { x, z, r, soft = 0.014 }, world = b.world()) {
  const P = b.surface(part, world), q = r - soft, c = F + r;
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i] - x, P[i + 2] - z); if (d < q) m = Math.max(m, c + Math.sqrt(q * q - d * d) - P[i + 1]); }
  return m;
}

/**
 * Сидя на мяче правой ягодицей: обе ладони сзади на полу, обе стопы стоят, корпус завален вправо, левая ягодица на весу. travel — сколько проезжает таз (мяч — вдвое меньше),
 * near — где мяч от тазобедренных суставов по z посередине пути, side — на сколько он правее середины таза, pitch и lean — наклон корпуса назад и вправо, °.
 */
export function ballSeat(fig, log, { r = 0.032, travel = 0.09, near = -0.02, side = 0.082, pitch = -47, lean = 9, feet, rhythm, levels, hand = [0.24, 0.2], soft = 0.014 }) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), seat = b.patch('ягодица r', /^(pelvis|thigh(_ease\d)?_r)$/), rump = b.patch('ягодица l', /^(pelvis|thigh(_ease\d)?_l)$/, (p) => p[0] > 0.03), n = 10;
  dress(b, H);
  const hipZ = (u) => (u - 0.5) * travel, ball = (u) => near + ((u - 0.5) * travel) / 2;
  const shape = (u) => {
    b.roll = -lean; b.pitch = pitch; b.spine = { flexion: [3, 3, 3, 2, 1], side_bend: [1, 1, 1, 1, 0] }; b.neck = { flexion: 7, side_bend: 2 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -2 });
    const h = b.hips(); b.shift.x -= h.x; b.shift.z += hipZ(u) - h.z;
  };
  const legs = () => SIDES.map((s) => b.step(s, feet[s] ?? feet));
  b.shift.y = -0.6;
  const high = table(n, (u) => { shape(u); for (let i = 0; i < 5; i++) { legs(); b.shift.y += onBall(b, seat, { x: -side, z: ball(u), r, soft }); } return [b.shift.y]; });
  const body = (u) => { shape(u); b.shift.y = high(u)[0]; return legs(); };
  // ладони — чуть позади плеч и шире их: рука почти прямая, когда таз дальше всего от них
  body(1);
  const a = rad(-13), palms = Object.fromEntries(SIDES.map((s, i) => { const S = b.joint('upper_arm_' + s), q = H.turn(Y, V(-Math.sin(a), 0, Math.cos(a))), p = V(sign(s) * hand[i], F + H.lift, 0), y = S.y - p.y; p.z = S.z - Math.sqrt(Math.max(1e-4, 0.5 ** 2 - y * y - (S.x - p.x) ** 2)); return [s, { p, q: s === 'r' ? q : flipQ(q), pole: s === 'r' ? V(-0.3, 0, -1) : V(0.3, 0, -1) }]; }));
  const z = Math.max(palms.r.p.z, palms.l.p.z);
  for (const s of SIDES) palms[s].p.z = Math.min(z, palms[s].p.z + 0.03);
  const arms = () => SIDES.map((s) => { b.aimAt(s, palms[s].p, palms[s].pole, -80); const o = planted(b, s, { ...palms[s], wrist: -60, rest: (h) => (h.a.supination + 172) * 0.3 }, { iters: 60 }); return { miss: b.joint('hand_' + s).distanceTo(palms[s].p) * 1000, tilt: o.tilt }; });
  for (const u of [1, 0.5, 0]) { const l = body(u), o = arms(); log(`u ${u}: таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, ладони ${xyz(palms.r.p)} | ${xyz(palms.l.p)}, мяч ${ball(u).toFixed(3)}, колени ${l.map((v) => `${v.knee.toFixed(0)}/${v.miss.toFixed(0)}`).join(' ')}; мимо ${o.map((v) => `${v.miss.toFixed(1)}/${v.tilt.toFixed(0)}°`).join(' ')}, ${b.text()} | ${b.text('l')}; левая ягодица над ковриком ${(b.gap(rump, Y, F) * 1000).toFixed(0)} мм, правая ${(b.gap(seat, Y, F) * 1000).toFixed(0)}`); }
  return cycle(b, log, { rhythm, pose: (u) => { body(u); arms(); const v = ball(u); return { tracks: { ball: [round(-side), round(F + r - 0.002), round(v), round((v - near) / r)] } }; }, levels, gear: () => [{ kind: 'massball', r }, { ...mat(0.18, 1.45), width: 0.86 }] });
}

/** Ладони держат голову сзади: пальцы встречаются на затылке. elbows — куда смотрит правый локоть в осях груди (−x — вправо, y — к голове, z — вперёд). Возвращает arms(). */
export function holdHead(b, fig, log, { elbows = V(-0.8, 0.1, 1), a: turned = 65, low = 0.075 } = {}) {
  const w = b.world(), hj = b.joint('head', w), up = V(0, 1, 0).transformDirection(w[b.id('head')]), rear = V(0, 0, -1).transformDirection(w[b.id('head')]), a = rad(turned), tilt = rad(4);
  const shell = new Shell({ a: hj, d: up, e: rear, from: -0.06, to: 0.24 }).add(fig, b.patch('head skin', /^(head|neck_0\d)$/), w).done();
  const out = rear.clone().multiplyScalar(Math.cos(a)).addScaledVector(X, -Math.sin(a)), dir = rear.clone().multiplyScalar(Math.sin(a)).addScaledVector(X, Math.cos(a));
  const hold = drape(b, 'r', shell, { at: { s: low, out }, dir: dir.multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)), name: 'кисть на затылке' }, log), grab = keep(b, 'head', hold, w);
  b.fingers.r = b.fingers.l = hold.fingers;
  const pole = () => elbows.clone().transformDirection(b.world()[b.id('spine_05')]);
  b.aimAt('r', grab().p, pole(), -90);
  return (iters = 60) => {
    const { p, q } = grab(), d = pole();
    b.reach('r', (h) => [at(h.wrist, p), facing(h.m, q, 14), elbowTo(h, d, 60)], { wrist: 0, iters, lim: { hand: [-65, 50] } });
    const miss = b.joint('hand_r').distanceTo(p) * 1000, turn = b.plant('r', q);
    b.mirror('r', ['arm']);
    return { miss, tilt: turn };
  };
}

/** Лёжа спиной на валике, таз на весу, ладони держат голову: ноги толкают тело, валик катится от верха лопаток к нижним рёбрам. travel — путь валика, head — где плечи от него по z при u = 1. */
export function backRoll(fig, log, { travel = 0.15, top = 0.04, foot, roll, levels, spine = [2, 2, 1, 1, 2], neck = [6, 7, 7], pitch = [-92, -94], elbows, rhythm = SLOW }) {
  const b = new Body(fig), back = b.patch('спина', /^(spine|scapula|clavicle|pelvis)/), n = 12;
  // u = 1 — тело у стоп, валик у верха лопаток; 0 — тело уехало к голове, валик у нижних рёбер
  const roller = (u) => (u - 0.5) * travel;
  const place = (u) => { b.pitch = lerp(...pitch, u); b.shift.z += lerp(top - 2 * travel, top, u) - b.joint('upper_arm_r').z; };
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 3 });
  b.shift.set(0, 0.2, 0); place(0.5); b.shift.y += lift(b, back, roller(0.5));
  const arms = holdHead(b, fig, log, { elbows });
  arms(200);
  const high = table(n, (u) => { for (let i = 0; i < 2; i++) { place(u); arms(40); } place(u); return [b.shift.y + lift(b, back, roller(u))]; });
  const pose = (u, iters) => { place(u); b.shift.y = high(u)[0]; const o = arms(iters); place(u); return { o, l: b.steps(foot) }; };
  for (const u of [1, 0.5, 0]) { const { o, l } = pose(u, 100); log(`u ${u}: таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(b.joint('forearm_r'))}, голова ${xyz(b.joint('head'))}, валик ${roller(u).toFixed(3)}, колено ${l[0].knee.toFixed(0)}/${l[0].miss.toFixed(0)}; кисть мимо ${o.miss.toFixed(1)}/${o.tilt.toFixed(0)}°, ${b.text()}; ${where(b, roller(u))}; ${touches(b, ['плечо r/голова', 'предплечье r/голова', 'кисть r/корпус'])}`); }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u)) }; }, levels, gear: () => [roll, mat(0.2)] });
}

const ARM_R = /^(upper_arm|forearm|radius)(_ease\d)?_r$/, HAND_R = /^(hand|index|middle|ring|little|thumb).*_r$/;

/**
 * Лицом вниз на предплечьях, тело прямое, носки на весу: локти стоят на месте, плечи качаются над ними на ±sway °, передняя сторона бёдер едет по валику.
 * far — где валик от тазобедренных суставов при u = 1 (тело впереди, валик у коленей), м; half — локоть и кулак от середины.
 */
export function proneRoll(fig, log, { sway = 34, far = 0.3, half = [0.172, 0.14], leg = { thigh: 1, knee: 3, point: -34 }, part = /^(pelvis|thigh(_ease\d)?_[rl])$/, spine = [1, 1, 0, 0, 0], neck = [-3, -4, -4], roll = { ...ROLL, length: 0.6 }, levels, rhythm = SLOW, mat: place = [-0.42, 1.8] }) {
  const b = new Body(fig), skin = b.patch('на валике', part), arm = b.patch('локоть r', ARM_R), fist = b.patch('кулак r', HAND_R), n = 12;
  dress(b, { fingers: FIST });
  const E = V(-half[0], F + 0.043, 0), side = half[0] - half[1], out = V(side, 0, Math.sqrt(FORE ** 2 - side ** 2)).normalize(), W = E.clone().setY(F + 0.036).addScaledVector(out, Math.sqrt(FORE ** 2 - 0.007 ** 2)), up = { e: 0, w: 0 };
  const lay = (u, pitch) => {
    b.pitch = pitch; b.spine = { flexion: spine }; b.neck = { flexion: neck };
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 6, elevation: -2 }); b.leg[s] = { thigh: { flexion: leg.thigh, abduction: 1 }, shin: { flexion: leg.knee }, foot: { dorsiflexion: leg.point }, toes: {} }; }
    const a = rad(lerp(-sway, sway, u)), S = b.joint('upper_arm_r'), dx = S.x - E.x, r = Math.sqrt(UPPER ** 2 - dx * dx);
    b.shift.y += E.y + up.e + r * Math.cos(a) - S.y; b.shift.z += E.z + r * Math.sin(a) - S.z;
  };
  const support = (iters) => { const r = forearm(b, 'r', { elbow: E.clone().setY(E.y + up.e), wrist: W.clone().setY(W.y + up.w), turn: -100 }, { iters }); b.mirror('r', ['arm']); return r; };
  b.shift.set(0, 0.3, 0); lay(0.5, 88); b.aimAt('r', W, V(-0.2, -1, -0.6), -10); support(150);
  let roller = null, path = null, rows = null;
  const at = (u) => rows(1 - u);
  const settle = (u) => { const f = (k) => { lay(u, k); return -lift(b, skin, roller(u)); }; return bisect(f, 70, 112, 18); };
  const pose = (u, iters) => { const v = at(u); up.e = v[1]; up.w = v[2]; let r; for (let i = 0; i < 2; i++) { lay(u, v[0]); r = support(iters); } lay(u, v[0]); return r; };
  for (let k = 0; k < 4; k++) {
    path = table(n, (t) => { if (rows) pose(1 - t, 40); else lay(1 - t, 88); return [b.hips().z]; });
    const z1 = path(0)[0], way = path; roller = (u) => z1 - far + (way(1 - u)[0] - z1) / 2;
    if (k === 3) break;
    const old = rows;
    rows = table(n, (t) => {
      const u = 1 - t; let p = 88; if (old) [p, up.e, up.w] = old(t);
      for (let i = 0; i < 3; i++) { p = settle(u); support(50); up.e = Math.max(-0.012, up.e - b.gap(arm, Y, F) - 0.007); up.w = Math.max(-0.012, up.w - b.gap(fist, Y, F) - 0.003); }
      return [settle(u), up.e, up.w];
    });
  }
  for (const u of [1, 0.5, 0]) { const r = pose(u, 80), z = roller(u); log(`u ${u}: корпус ${b.pitch.toFixed(1)}°, плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, валик ${z.toFixed(3)} (${cm(b.hips().z - z)} от таза); предплечье ${r.error.toFixed(1)}, локоть мимо ${cm(b.joint('forearm_r').distanceTo(E))}, в коврике ${(b.gap(arm, Y, F) * 1000).toFixed(0)} ${(b.gap(fist, Y, F) * 1000).toFixed(0)}, ${b.text()}; ${where(b, z)}`); }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u)) }; }, levels, gear: () => [roll, mat(...place)] });
}

/**
 * На правом боку, лицом к +x, голова к +z: правое предплечье стоит на коврике, плечо качается над локтем на ±sway °, таз и прямая правая нога на весу, валик под наружной стороной правого бедра.
 * near — где валик от тазобедренного сустава (к колену) при u = 1; down — на сколько ° голеностоп ниже таза; out — на сколько ° колено повёрнуто вверх. Левая стопа стоит впереди, левая ладонь лежит на своём бедре.
 */
export function sideRoll(fig, log, { sway = 36, near = 0.1, hip = 0.24, down = 6, out: turned = 6, palm = 0.35, reachTo = [0.8, 0.05, -0.35], elbow = [-0.7, 1, 0.1], foot: spot = V(0.33, 0, -0.3), part = /^(pelvis|thigh(_ease\d)?_r)$/, x = 0.02, roll = { ...ROLL, length: SHORT }, levels, rhythm = SLOW, mat: place = [-0.06, 1.95], width = 0.96 }) {
  const b = new Body(fig), E = V(-0.02, F + 0.043, 0.45), out = V(Math.cos(rad(12)), 0, Math.sin(rad(12))), W = E.clone().setY(F + 0.036).addScaledVector(out, Math.sqrt(FORE ** 2 - 0.007 ** 2)), n = 10;
  dress(b, { fingers: LOOSE_FIST }, ['r']);
  b.yaw = 90; b.roll = -70; footTurn(b, 'r', Y, Z);
  const skin = b.patch('на валике', part), sole = b.patch('стопа l', /^(foot|toes)_l$/), arm = b.patch('локоть r', ARM_R), fist = b.patch('кулак r', HAND_R), up = { e: 0, w: 0 };
  const shape = (u) => {
    b.pitch = 0; b.spine = { side_bend: [-1, -1, 0, 1, 1], flexion: 1, rotation: -1.6 }; b.neck = { side_bend: [3, 3, 2], flexion: 2 };
    Object.assign(b.arm.r, { protraction: 4, elevation: lerp(-2, -5, u) }); Object.assign(b.arm.l, { protraction: lerp(13, 8, u), elevation: lerp(-8, 0, u) }); // верхнее плечо тянется за ладонью, которая лежит на бедре
  };
  const support = (iters) => forearm(b, 'r', { elbow: E.clone().setY(E.y + up.e), wrist: W.clone().setY(W.y + up.w), turn: -100 }, { iters });
  const put = (u) => { const a = rad(lerp(sway, -sway, u)), was = b.joint('upper_arm_r'); b.shift.add(V(E.x + 0.012, E.y + up.e + UPPER * Math.cos(a), E.z + UPPER * Math.sin(a))).sub(was); };
  /** Корпус наклонён так, что правый тазобедренный сустав на высоте y. */
  const lean = (u, y) => { b.roll = bisect((r) => { b.roll = r; put(u); return y - b.joint('thigh_r').y; }, -95, -55, 16); put(u); };
  const face = [Math.cos(rad(turned)), Math.sin(rad(turned))];
  const straight = () => { const h = b.joint('thigh_r'), d = V(0.02, -Math.sin(rad(down)), -Math.cos(rad(down))).normalize(), p = h.addScaledVector(d, legSpan(fig, 5)); return b.legTo('r', { p, q: footTurn(b, 'r', d.negate(), V(face[0], face[1] - 0.05, -0.35)), pole: V(...face, 0) }); };
  shape(1); b.setArm('r', { abduction: 85, elbow: 90, supination: -80 }); b.setArm('l', { abduction: 10, elbow: 20, supination: -80 }); b.shift.set(0, 0.3, 0); put(1);
  b.aimAt('r', W, V(-1, -1, 0), -10); support(150);
  let rows = null, roller = null;
  const body = (u, iters = 30) => { const v = rows(1 - u); shape(u); [b.roll, , up.e, up.w] = v; let r; for (let i = 0; i < 2; i++) { put(u); r = support(iters); } put(u); return { r, leg: straight() }; };
  for (let k = 0; k < 4; k++) {
    // сначала — где таз на каждом шаге, потом — высота по коже бедра на валике
    const path = table(n, (t) => { const u = 1 - t; if (rows) body(u, 40); else { shape(u); lean(u, hip); } return [b.joint('thigh_r').z]; }), z1 = path(0)[0];
    roller = (u) => z1 - near + (path(1 - u)[0] - z1) / 2;
    if (k === 3) break;
    const old = rows;
    rows = table(n, (t) => {
      const u = 1 - t; let y = old ? old(t)[1] : hip; if (old) [, , up.e, up.w] = old(t);
      shape(u);
      for (let i = 0; i < 3; i++) { lean(u, y); support(40); up.e = Math.max(-0.01, up.e - b.gap(arm, Y, F) - 0.007); up.w = Math.max(-0.01, up.w - b.gap(fist, Y, F) - 0.003); lean(u, y); straight(); y += lift(b, skin, roller(u)); }
      lean(u, y);
      return [b.roll, y, up.e, up.w];
    });
  }
  body(0.5, 80);
  const foot = { q: footTurn(b, 'l', Y, V(1, 0, -0.35)), p: b.joint('thigh_r').add(spot).setY(0.1), pole: V(0.6, 1, 0.15) };
  for (let i = 0; i < 3; i++) { b.legTo('l', foot); foot.p.y -= b.gap(sole, Y, F) + 0.002; }
  // левая ладонь лежит на своём бедре и ходит вместе с ним
  b.legTo('l', foot);
  const w = b.world(), top = b.joint('thigh_l', w), knee = b.joint('shin_l', w), th = knee.clone().sub(top), L = th.length(), front = knee.clone().sub(b.joint('foot_l', w));
  th.normalize(); front.addScaledVector(th, -front.dot(th)).normalize();
  const above = Y.clone().addScaledVector(th, -th.y).normalize(), hold = drape(b, 'l', legShell(b, 'l', { face: front, world: w }), { at: { s: palm * L, out: above.addScaledVector(front, 0.25) }, dir: th.clone().multiplyScalar(reachTo[0]).add(V(reachTo[1], 0, reachTo[2])), name: 'левая на бедре' }, log), grab = keep(b, 'thigh_l', hold, w), side = V(...elbow);
  b.fingers.l = hold.fingers; b.aimAt('l', grab().p, side, -90);
  const rest = (iters) => { const g = grab(); b.reach('l', (h) => [at(h.wrist, g.p), facing(h.m, g.q, 14), elbowTo(h, side, 40)], { iters, lim: { hand: [-65, 50] } }); return { miss: b.joint('hand_l').distanceTo(g.p) * 1000, tilt: b.plant('l', g.q) }; };
  const pose = (u, iters) => { const o = body(u, iters), l = b.legTo('l', foot), h = rest(iters); return { ...o, l, h }; };
  for (const u of [0.5, 0, 0.5, 1]) { const o = pose(u, 80), z = roller(u); log(`u ${u}: крен ${b.roll.toFixed(0)}, таз ${xyz(b.joint('thigh_r'))}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, валик ${z.toFixed(3)} (${cm(b.joint('thigh_r').z - z)} от таза); предплечье ${o.r.error.toFixed(1)}, локоть мимо ${cm(b.joint('forearm_r').distanceTo(E))}, в коврике ${(b.gap(arm, Y, F) * 1000).toFixed(0)} ${(b.gap(fist, Y, F) * 1000).toFixed(0)} ${b.text('r')}; левая нога ${o.l.knee.toFixed(0)}/${o.l.miss.toFixed(0)}, стопа ${xyz(foot.p)}, левая рука мимо ${o.h.miss.toFixed(1)}/${o.h.tilt.toFixed(0)}° ${b.text('l')}; ${where(b, z)}; ${touches(b, ['бедро l/бедро r', 'голень l/бедро r', 'голень l/голень r', 'кисть l/бедро r', 'предплечье l/корпус', 'предплечье l/бедро l'])}`); }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u), 0, x) }; }, levels, gear: () => [roll, { ...mat(...place), width }] });
}

/**
 * Ладони на полу, обе голени лежат передней стороной на валике, стопы на весу: колени едут вперёд и назад, бёдра качаются под тазом.
 * way — где валик от колена по голени при u = 0 (колени сзади) и u = 1 (колени впереди), м; hips — где таз по z от ладоней, front — где колени при u = 1; sway — плечи от ладоней при u = 0 и 1; slope — насколько голеностоп ниже колена, °.
 */
export function shinRoll(fig, log, { hand = 0.19, half = 0.085, way = [0.09, 0.26], front = -0.24, sway = [-0.03, 0.03], slope = 2, ankle = 34, form, roll = { ...ROLL, length: 0.6 }, levels, rhythm = SLOW, mat: place = [-0.42, 1.7] }) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), palm = palmDown(H, { x: hand, z: 0, yaw: 6 }), far = armSpan(fig, 7), n = 12;
  dress(b, H); footTurn(b, 'r', Y, Z);
  const skin = b.patch('голени', /^shin(_ease\d)?_[rl]$/), travel = 2 * (way[1] - way[0]), kneeZ = (u) => front - (1 - u) * travel, roller = (u) => kneeZ(u) - lerp(...way, u), e = V(0, -Math.sin(rad(slope)), -Math.cos(rad(slope)));
  let ky = 0.21;
  const spine = form?.spine ?? [[3, 3, 3, 2, 1], [6, 7, 7, 5, 3]], neck = form?.neck ?? [-4, -5, -5];
  const trunk = (u) => {
    b.spine = { flexion: spine[0].map((v, i) => lerp(v, spine[1][i], u)) }; b.neck = { flexion: neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(6, 10, u), elevation: -2 });
    const K = V(-half, ky, kneeZ(u));
    // плечи — на дуге вокруг ладоней, наклон корпуса — такой, чтобы бедро достало до колена
    b.pitch = bisect((k) => {
      b.pitch = k;
      const S = b.joint('upper_arm_r'), z = palm.p.z + lerp(...sway, u), dx = S.x - palm.p.x;
      b.shift.y += palm.p.y + Math.sqrt(far ** 2 - (z - palm.p.z) ** 2 - dx * dx) - S.y; b.shift.z += z - S.z;
      return b.joint('thigh_r').distanceTo(K) - THIGH;
    }, 60, 135, 20);
    return K;
  };
  const legs = (K) => { const h = b.joint('thigh_r'), A = K.clone().addScaledVector(e, SHIN), r = b.legTo('r', { p: A, q: footOnShin(fig, h, K, A, ankle), toes: footOnShin(fig, h, K, A, ankle - 12), pole: K.clone().sub(h.add(A).multiplyScalar(0.5)) }); b.mirror('r', ['leg']); return r; };
  const arms = (iters) => { const r = planted(b, 'r', { ...palm, pole: elbowBack(90), lim: { elbow: [-6, 150] } }, { iters }); b.mirror('r', ['arm']); return r; };
  b.pitch = 95; b.shift.set(0, 0.6, -0.4); trunk(0.5); b.aimAt('r', palm.p, elbowBack(90), -80); arms(200);
  const rows = table(n, (t) => { const u = 1 - t; for (let i = 0; i < 4; i++) { trunk(u); arms(40); legs(trunk(u)); ky += lift(b, skin, roller(u)); } return [ky]; });
  const pose = (u, iters) => { ky = rows(1 - u)[0]; let r; for (let i = 0; i < 2; i++) { trunk(u); r = arms(iters); } const l = legs(trunk(u)); return { r, l }; };
  const feet = b.patch('стопы', /^(foot|toes)_[rl]$/);
  for (const u of [1, 0.5, 0]) { const { r, l } = pose(u, 80), z = roller(u), h = b.joint('thigh_r'), k = b.joint('shin_r'); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(h)}, колено ${xyz(k)}, бедро от отвеса ${(Math.atan2(k.z - h.z, h.y - k.y) * 57.3).toFixed(0)}°, сгиб ${l.knee.toFixed(0)}/${l.miss.toFixed(0)}, валик ${z.toFixed(3)} (${cm(k.z - z)} от колена); ладонь ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}°, мимо ${(b.joint('hand_r').distanceTo(palm.p) * 1000).toFixed(1)}, ${b.text()}; стопы над ковриком ${cm(b.gap(feet, Y, F))}; ${where(b, z)}`); }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u)) }; }, levels, gear: () => [roll, mat(...place)] });
}

/** На сколько поднять участок, чтобы он лежал на валике, ось которого идёт вдоль z от z0 до z1, а середина — в x. */
export function liftAcross(b, part, x, [z0, z1], { sink = SOFT, r = ROLL.r } = {}) {
  const P = b.surface(part), q = r - sink, c = F + r;
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = Math.abs(P[i] - x); if (d < q && P[i + 2] > z0 && P[i + 2] < z1) m = Math.max(m, c + Math.sqrt(q * q - d * d) - P[i + 1]); }
  return m;
}

/**
 * Лицом вниз на предплечьях, правое бедро отведено в сторону и согнуто в колене, валик лежит вдоль тела под внутренней стороной бедра: тело едет вбок, вправо и влево, левый носок стоит на месте.
 * way — где валик от тазобедренного сустава по бедру при u = 1 (тело справа, валик у паха) и u = 0, м; side — на сколько ° колено впереди тазобедренного сустава (к голове), rise — подъём бедра к колену, °; bent — сгиб колена, drop — насколько голеностоп ниже колена, °.
 */
export function groinRoll(fig, log, { way = [0.15, 0.265], half = [0.18, 0.14], side = 4, rise = 6, bent = 88, drop = 8, sole = 60, toe: spot = { x: 0.095, yaw: 5 }, spine = [0, 0, -1, -1, -1], neck = [-4, -5, -5], roll = { kind: 'foamroll', r: ROLL.r, length: SHORT, turn: 90 }, levels, rhythm = SLOW, mat: place = [-0.42, 1.8], width = 1.2 }) {
  const b = new Body(fig), n = 10, travel = 2 * (way[1] - way[0]), dx = (u) => (0.5 - u) * travel, skin = b.patch('бедро r', /^thigh(_ease\d)?_r$/);
  dress(b, { fingers: FIST }); footTurn(b, 'r', Y, Z); b.leg.r = { thigh: {}, shin: {}, foot: {}, toes: {} };
  const place3 = Object.fromEntries(SIDES.map((s) => { const E = V(sign(s) * half[0], F + 0.043, 0), d = V(sign(s) * (half[1] - half[0]), 0, 0).setZ(Math.sqrt(FORE ** 2 - (half[0] - half[1]) ** 2)).normalize(); return [s, { E, W: E.clone().setY(F + 0.036).addScaledVector(d, Math.sqrt(FORE ** 2 - 0.007 ** 2)), up: { e: 0, w: 0 }, arm: b.patch('локоть ' + s, new RegExp(`^(upper_arm|forearm|radius)(_ease\\d)?_${s}$`)), fist: b.patch('кулак ' + s, new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}$`)) }]; }));
  const trunk = (u, hy) => {
    b.spine = { flexion: spine }; b.neck = { flexion: neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -2 });
    // плечи едут вбок вместе: оба плеча наклонены одинаково, высота — по локтю
    const { E, up } = place3.r;
    b.pitch = bisect((k) => { b.pitch = k; const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), own = b.joint('upper_arm_l').x - S.x - half[0]; b.shift.x += dx(u) - S.x; b.shift.y += E.y + up.e + Math.sqrt(UPPER ** 2 - (Math.abs(dx(u)) + Math.abs(own)) ** 2) - S.y; b.shift.z -= S.z; return b.hips().y - hy; }, 60, 100, 20);
  };
  const support = (iters) => Object.fromEntries(SIDES.map((s) => { const { E, W, up } = place3[s]; return [s, forearm(b, s, { elbow: E.clone().setY(E.y + up.e), wrist: W.clone().setY(W.y + up.w), turn: -100 }, { iters })]; }));
  const thigh = V(-Math.cos(rad(side)) * Math.cos(rad(rise)), Math.sin(rad(rise)), Math.sin(rad(side)) * Math.cos(rad(rise)));
  // голень уходит назад, к стопам: угол в колене — bent
  const back = V(0, -Math.sin(rad(drop)), -1), shin = back.addScaledVector(thigh, -back.dot(thigh)).normalize().multiplyScalar(Math.sin(rad(bent))).addScaledVector(thigh, Math.cos(rad(bent))).normalize();
  const right = () => { const h = b.joint('thigh_r'), K = h.clone().addScaledVector(thigh, THIGH), A = K.clone().addScaledVector(shin, SHIN); return b.legTo('r', { p: A, q: footOnShin(fig, h, K, A, 60), toes: footOnShin(fig, h, K, A, 50), pole: K.clone().sub(h.add(A).multiplyScalar(0.5)) }); };
  let rows = null, rx = null, toe = null;
  const left = () => { const o = toe.on(sole), p = flip(o.p); return b.legTo('l', { p, q: flipQ(o.q), toes: flipQ(o.toes), pole: V(0.05, -1, 0) }); };
  b.shift.set(0, 0.3, 0); trunk(0.5, 0.2);
  for (const s of SIDES) b.aimAt(s, place3[s].W, V(sign(s) * 0.2, -1, -0.6), -10);
  support(150);
  rx = (u) => -0.0915 + dx(u) - lerp(way[1], way[0], u); // уточнится по суставу
  const zs = () => { const z = b.joint('thigh_r').z + thigh.z * 0.2; return [z - roll.length / 2, z + roll.length / 2]; };
  rows = table(n, (t) => {
    const u = 1 - t; let y = 0.2;
    for (let i = 0; i < 4; i++) { trunk(u, y); support(40); for (const s of SIDES) { const o = place3[s]; o.up.e = Math.max(-0.012, o.up.e - b.gap(o.arm, Y, F) - 0.007); o.up.w = Math.max(-0.012, o.up.w - b.gap(o.fist, Y, F) - 0.003); } trunk(u, y); right(); y += liftAcross(b, skin, rx(u), zs()); }
    return [y, place3.r.up.e, place3.r.up.w, place3.l.up.e, place3.l.up.w];
  });
  const body = (u, iters) => { const v = rows(1 - u); [, place3.r.up.e, place3.r.up.w, place3.l.up.e, place3.l.up.w] = v; let r; for (let i = 0; i < 2; i++) { trunk(u, v[0]); r = support(iters); } trunk(u, v[0]); return { r, leg: right() }; };
  // левая нога прямая, носок стоит там, где она дальше всего достаёт при почти прямом колене
  { const need = legSpan(fig, 4); let far = Infinity; for (const u of [0, 0.5, 1]) { body(u, 40); const h = b.joint('thigh_l'), o = tiptoe(fig, { ...spot, z: 0, floor: F }), p = flip(o.on(sole).p), d = Math.sqrt(need ** 2 - (p.x - h.x) ** 2 - (p.y - h.y) ** 2); far = Math.min(far, h.z - d - p.z); far = Math.max(far, -9); if (u === 0) toe = null; } let best = -Infinity; for (const u of [0, 0.5, 1]) { body(u, 40); const h = b.joint('thigh_l'), o = tiptoe(fig, { ...spot, z: 0, floor: F }), p = flip(o.on(sole).p), d = Math.sqrt(need ** 2 - (p.x - h.x) ** 2 - (p.y - h.y) ** 2); best = Math.max(best, h.z - d - p.z); } toe = tiptoe(fig, { ...spot, z: best, floor: F }); }
  const pose = (u, iters) => { const o = body(u, iters); return { ...o, l: left() }; };
  const rz = (() => { body(0.5, 60); return b.joint('thigh_r').z + thigh.z * 0.2; })();
  const gapTo = (x, re, name) => { const P = b.surface(b.patch(name, re)); let m = Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - rz) < roll.length / 2) m = Math.min(m, Math.hypot(P[i] - x, P[i + 1] - F - roll.r) - roll.r); return (m * 1000).toFixed(0); };
  for (const u of [1, 0.5, 0]) { const o = pose(u, 80), h = b.joint('thigh_r'); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, таз ${xyz(h)}, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, валик ${rx(u).toFixed(3)} (${cm(h.x - rx(u))} от таза), z ${rz.toFixed(3)}; предплечья ${o.r.r.error.toFixed(1)} ${o.r.l.error.toFixed(1)}, локти мимо ${cm(b.joint('forearm_r').distanceTo(place3.r.E))} ${cm(b.joint('forearm_l').distanceTo(place3.l.E))}, ${b.text()} | ${b.text('l')}; правое колено ${o.leg.knee.toFixed(0)}, левое ${o.l.knee.toFixed(0)}/${o.l.miss.toFixed(0)}, носок z ${toe.ball.z.toFixed(3)}; до валика: бедро ${gapTo(rx(u), /^thigh(_ease\d)?_r$/, 'бедро r')}, корпус ${gapTo(rx(u), /^(pelvis|spine)/, 'живот')}, левое бедро ${gapTo(rx(u), /^thigh(_ease\d)?_l$/, 'бедро l')}, голень ${gapTo(rx(u), /^(shin|foot|toes).*_r$/, 'голень и стопа r')}; живот над ковриком ${(b.gap(b.patch('живот', /^(pelvis|spine)/), Y, F) * 1000).toFixed(0)}, голень ${(b.gap(b.patch('голень и стопа r', /^(shin|foot|toes).*_r$/), Y, F) * 1000).toFixed(0)}`); }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u, 30); const x = rx(u); return { tracks: { roll: [round(x), round(F + roll.r), round(rz), round((rx(0.5) - x) / roll.r)] } }; }, levels, gear: () => [roll, { ...mat(...place), width }] });
}

/** Лента на голеностопе передней ноги тянет его назад, к низу стойки: res — готовое движение, away — где стойка по z, low — на какой высоте лента на ней. */
export function pulledBack(fig, log, res, { above = 0.078, x = -0.1, away = -1.36, low = 0.07, post = 0.026, width = 0.042, floor = [-0.12, 1.5] }) {
  // тело уже поставлено по кадрам: кожа под лентой и её место берутся из них
  const b = new Body(fig); b.world = () => res.frames[0].world;
  const band = strap('band', [ring(b, 'r', 'shin', { above, reach: 0.03 }), { at: [x, low, away], r: post }], { width, thick: 0.004, tight: 1.35 });
  const tracks = {};
  for (const f of res.frames) for (const [k, v] of Object.entries(band.tracks(f.world))) (tracks[k] ??= []).push(v);
  band.drift(res.frames, log);
  const g = band.gear(tracks, log);
  // лента и вторая нога: сколько между ними
  const part = b.patch('левая нога', /^(thigh|shin|foot|toes)(_ease\d)?_l$/); let near = 9;
  res.frames.forEach((f, i) => { if (i % 6) return; const P = fig.surface(f.world, part).P, at = Object.fromEntries(Object.entries(tracks).map(([k, l]) => [k, l[i]])); for (const rib of lay(g, { at }).ribs) for (const p of rib) for (let j = 0; j < P.length; j += 3) near = Math.min(near, Math.hypot(P[j] - p.x, P[j + 1] - p.y, P[j + 2] - p.z)); });
  log(`от ленты до левой ноги не меньше ${cm(near)} см`);
  return { ...res, extra: { ...res.extra, tracks: { ...res.extra.tracks, ...tracks }, gear: [g, { kind: 'post', x, z: away, r: post, height: 0.36 }, mat(...floor)] } };
}

/**
 * Лёжа на спине: левая нога на коврике, правая прямая поднята, резина огибает стопу под пальцами, концы — в кулаках. leg, knee, point — угол ноги от пола, сгиб колена и носок от себя [начало, растяжение];
 * hands — где кулаки в растяжении (от середины вбок, вверх, вдоль), slack — насколько резина короче в начале (доля).
 */
export function lyingBand(fig, log, { leg = [74, 94], knee = [6, 4], point = [6, -6], hands = [0.12, 0.288, -0.345], slack = 0.06, width = 0.04, thick = 0.003, tight = 1.25 }) {
  const b = new Body(fig), { grip, offset } = gripFor(fig, 0.009, 0, log), mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));
  b.grasp({ grip, offset });
  const shape = (u) => { b.spine = { flexion: mix([[1, 1, 0, -2, -2], [2, 2, 0, -2, -2]], u) }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix([14, 4], u), elevation: mix([2, -2], u) }); };
  let heel;
  const legs = (u) => { const l = layLeg(b, 'l', { x: 0.12, z: heel, bend: 6 }), a = mix(leg, u), k = mix(knee, u); heel ??= l.z; return [l, airLeg(b, 'r', { thigh: a + k / 2, shin: a - k / 2, x: 0.06, point: mix(point, u), out: 0.06, yaw: 4 })]; };
  const lying = table(6, (u) => { shape(u); legs(u); return lieDown(b, -0.36); });
  heel = undefined; // тело уже на месте: пятка встаёт так, чтобы нога была прямой
  const body = (u) => { shape(u); const [pitch, neck, y, z] = lying(u); b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); return legs(u); };
  body(1);
  const wrap = ring(b, 'r', 'foot', { above: 0.034, reach: 0.034 }), pole = V(-0.8, -0.7, 0), side = (p, s) => (s === 'r' ? p : flip(p));
  wrap.skin.r = wrap.skin.r.map((row) => row.map((v) => round(v + 2.5, 10))); // запас: лента лежит на подошве, а не в ней
  const ball = () => V(...wrap.pose(b.world()).slice(0, 3)), f1 = ball(), h1 = V(-hands[0], hands[1], hands[2]), L = f1.distanceTo(h1.clone().setX(f1.x)), d1 = h1.clone().sub(f1).setX(0).normalize();
  const place = (u, iters = 60) => {
    body(u);
    const f = ball(), S = b.joint('upper_arm_r'), d0 = S.clone().add(V(0, 0.05, 0.1)).sub(f).setX(0).normalize(), c = f.clone().addScaledVector(d0.lerp(d1, u).normalize(), L * (1 - slack * (1 - u))), out = {};
    for (const s of SIDES) {
      const p = c.clone().setX(f.x + sign(s) * hands[0]), dir = V(sign(s) * 0.15, -0.8, 0.6).normalize(), P = side(pole.clone(), s);
      const r = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, dir, 8), elbowTo(h, P, 40)], { iters, wrist: 0, stiff: 3, lim: { hand: [-32, 32], deviation: [-15, 20], supination: [-140, -20] } });
      out[s] = p; out[s + 'e'] = r.error;
    }
    return out;
  };
  body(1);
  for (const s of SIDES) b.setArm(s, { flexion: 50, abduction: 15, elbow: 90, supination: -80 });
  place(1, 200);
  for (const u of [1, 0.5, 0]) { const o = place(u, 100); log(`u ${u}: таз ${xyz(b.hips())}, стопа ${xyz(ball())}, плечо ${xyz(b.joint('upper_arm_r'))}, кулаки ${xyz(o.r)} | ${xyz(o.l)}, ошибки ${o.re.toFixed(1)} ${o.le.toFixed(1)}, ${b.text('r')}, локоть над ковриком ${cm(b.gap(b.patch('рука r', ARM_R), Y, F))}`); }
  const gear = (_, tracks) => {
    const over = [{ fist: 'r' }, { track: 'towel', skin: wrap.skin }, { fist: 'l' }], hand = (g) => ({ p: V(...g), q: new THREE.Quaternion(...g.slice(3)) });
    const all = tracks.towel.map((towel, i) => lay({ over, width, thick, rest: 9 }, { at: { towel }, grip: hand(tracks.grip[i]), gripL: hand(tracks.gripL[i]) }).length), rest = round(Math.min(...all) / tight);
    log(`резина между кулаками ${cm(Math.min(...all))}–${cm(Math.max(...all))} см, в покое ${cm(rest)}`);
    body(1);
    return [matUnder(b), { kind: 'band', over, width, thick, rest }];
  };
  return { b, pose: (u) => { const { r, l } = place(u); return { at: { r, l }, tracks: { towel: wrap.pose(b.world()) } }; }, gear };
}

/**
 * Сидя, правая нога прямая, пятка на коврике: резина охватывает верх стопы у пальцев, ветви идут под пяткой назад в кулаки, тяга на себя уводит носок от себя.
 * up — наклон подошвы к полу [начало, растяжение], ° (90 — носок вверх); fists — где правый и левый кулак [в начале, в растяжении]; lean — наклон корпуса вперёд; wide — ветвь от середины пятки, м.
 */
export function toeStretch(fig, log, { up = [82, 40], curl = [0, 12], left = 0.36, lean = [17, 11], fists = { r: [[-0.265, 0.14, 0.5], [-0.275, 0.17, 0.4]], l: [[0.075, 0.14, 0.5], [0.09, 0.17, 0.4]] }, wide = 0.037, width = 0.034, thick = 0.0028, tight = 1.15, tail = 0.13 } = {}) {
  const b = holder(fig, log), sit = sitter(b), R = heelLeg(b, 'r', { x: 0.1 }), L = heelLeg(b, 'l', { x: left, yaw: 10, pole: V(0.1, 1, 0) });
  const shape = (u) => {
    b.pitch = lerp(...lean, u); b.spine = { flexion: [5, 5, 5, 4, 3] }; b.neck = { flexion: 4 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(12, 3, u), elevation: -2 });
  };
  const legs = (u) => { const l = [R.set(lerp(...up, u)), L.set(72)]; b.leg.r.toes = { flexion: lerp(...curl, u) }; return l; };
  const body = (u, times) => { shape(u); return sit(() => legs(u), times); };
  shape(0.5); sit(() => legs(0.5)); R.lay(60); L.lay(72); body(0.5);
  const wrap = ring(b, 'r', 'foot', { above: 0.034, reach: 0.034 });
  wrap.skin.r = wrap.skin.r.map((row) => row.map((v) => round(v + 1.5, 10)));
  // где на подошве начинаются ветви: самые дальние от тела точки кольца в стороне wide / 2 от середины стопы
  const w0 = b.world(), v0 = wrap.pose(w0), P0 = V(...v0), Q0 = new THREE.Quaternion(...v0.slice(3)), axis = b.joint('toes_r', w0).sub(b.joint('foot_r', w0)).normalize(), out = X.clone().cross(axis).normalize();
  if (out.z < 0) out.negate();
  const row = wrap.skin.r[(wrap.skin.r.length - 1) / 2], from = [-1, 1].map((k) => { let best = 0, top = -Infinity; for (let i = 0; i < 180; i++) { const a = (i / 180) * Math.PI * 2, x = (a / (Math.PI * 2)) * row.length, j = Math.floor(x), r = lerp(row[j % row.length], row[(j + 1) % row.length], x - j) / 1000, q = V(Math.sin(a) * r, 0, Math.cos(a) * r).applyQuaternion(Q0), v = q.dot(out) - 4 * Math.abs(q.x - k * wide * 0.55); if (v > top) { top = v; best = a; } } return round(best); });
  const heel = (u, s) => { const a = b.joint('foot_r'); return V(a.x + sign(s) * wide, F + lerp(0.022, 0.012, u), a.z + lerp(0.05, 0.024, u)); };
  const pole = { r: V(-0.8, -0.6, -0.3), l: V(0.8, -0.6, -0.3) }, spot = (s, u) => V(...fists[s][0]).lerp(V(...fists[s][1]), u);
  const arms = (u, iters) => Object.fromEntries(SIDES.flatMap((s) => {
    const p = spot(s, u), d = heel(u, s).sub(p).normalize(), dir = Y.clone().negate().addScaledVector(d, 1.1).normalize();
    const r = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, dir, 5), elbowTo(h, pole[s], 40)], { iters, wrist: 0, stiff: 2, lim: { hand: [-32, 32], deviation: [-25, 30], supination: [-150, -20] } });
    return [[s, p], [s + 'e', r.error]];
  }));
  for (const s of SIDES) b.aimAt(s, spot(s, 0.5).add(V(0, 0.03, -0.07)), pole[s], 0);
  arms(0.5, 200);
  const tracks = (u) => ({ toe: wrap.pose(b.world()), heelR: heel(u, 'r').toArray().map((v) => round(v)), heelL: heel(u, 'l').toArray().map((v) => round(v)) });
  for (const u of [0.5, 0, 0.5, 1]) { const l = body(u), o = arms(u, 100); log(`u ${u}: таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, колени ${l.map((v) => `${v.knee.toFixed(0)}/${v.miss.toFixed(0)}`).join(' ')}, голеностоп ${xyz(b.joint('foot_r'))}, пальцы ${xyz(b.joint('toes_r'))}, кулаки ${xyz(o.r)} | ${xyz(o.l)}, ошибки ${o.re.toFixed(1)} ${o.le.toFixed(1)}, ${b.text('r')} | ${b.text('l')}; ${touches(b, ['кисть l/бедро r', 'кисть l/бедро l', 'кисть l/голень r', 'кисть r/бедро r', 'предплечье l/бедро l', 'предплечье l/бедро r', 'предплечье r/бедро r'])}`); }
  const gear = (_, t) => {
    // длина ветви: от кольца на подошве до края пятки и до кулака — как её рисует toepull
    const end = (g, left) => { const x = V(1, 0, 0).applyQuaternion(new THREE.Quaternion(...g.slice(3))).multiplyScalar(0.047).add(V(...g)); return left ? flip(x) : x; };
    const start = (toe, a) => { const x = (a / (Math.PI * 2)) * row.length, j = Math.floor(x), r = lerp(row[j % row.length], row[(j + 1) % row.length], x - j) / 1000; return V(Math.sin(a) * r, 0, Math.cos(a) * r).applyQuaternion(new THREE.Quaternion(...toe.slice(3))).add(V(...toe)); };
    const all = t.toe.map((toe, i) => [[from[0], t.heelR[i], end(t.grip[i])], [from[1], t.heelL[i], end(t.gripL[i], true)]].map(([a, h, e]) => { const c = V(...h); return start(toe, a).distanceTo(c) + c.distanceTo(e); })), one = all.map(([p, q]) => (p + q) / 2), rest = round(Math.min(...one) / tight);
    log(`ветви: правая ${cm(Math.min(...all.map((v) => v[0])))}–${cm(Math.max(...all.map((v) => v[0])))}, левая ${cm(Math.min(...all.map((v) => v[1])))}–${cm(Math.max(...all.map((v) => v[1])))} см, в покое ${cm(rest)}`);
    return [{ kind: 'toepull', skin: wrap.skin, from, width, thick, rest, tail }, { ...mat(0.36, 1.6), width: 1.1 }];
  };
  return { b, pose: (u) => { body(u); const { r, l } = arms(u, 40); return { at: { r, l }, tracks: tracks(u) }; }, gear };
}

/** Ритм по ступеням: steps — [id, секунды, куда приходит u]; между ступенями ход плавный. u начинается с last — того, чем кончается повтор. */
export function stairs(steps) {
  let from = 0, was = steps.at(-1)[2];
  const list = steps.map(([id, dur, to]) => { const p = { id, from: round(from), to: round(from += dur), a: was, b: to }; was = to; return p; }), total = round(from);
  return {
    total, phases: list.map(({ id, from: f, to }) => ({ id, from: f, to })),
    u(t) { const x = ((t % total) + total) % total, p = list.find((k) => x < k.to) ?? list.at(-1); return lerp(p.a, p.b, s5((x - p.from) / (p.to - p.from))); },
  };
}
