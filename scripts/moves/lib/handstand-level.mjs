// Горизонтально на руках: «лягушка», планш в группировке, планш лин, эльбоу-левер.
import * as THREE from 'three';
import { SIDES, Y } from './body.mjs';
import { bones } from './flow-limbs.mjs';
import { OnHands, V, clock, cm, curve, ease, film, lerp, overHands, palm, placed, rad, root, round, s5, xyz } from './handstand.mjs';
import { into } from './stretch2-skin.mjs';

const F = 0.012, mat = (z, length = 1.6) => ({ kind: 'mat', width: 0.76, length, thick: F, z: round(z) });
const show = (b, log, name) => log(`${name}: ${b.say()}`);
/** Между двумя описаниями позы: числа и списки чисел. */
const mixed = (LOW, HIGH) => (u) => Object.fromEntries(Object.keys(HIGH).map((k) => [k, Array.isArray(HIGH[k]) ? HIGH[k].map((v, i) => lerp(LOW[k][i], v, u)) : lerp(LOW[k], HIGH[k], u)]));
/** Удержание, выход, пауза, вход. k(t) → { u, sway }: u — насколько поза принята, sway — мелкие поправки равновесия, −1…1, только в удержании. */
function holding({ hold = 3.6, down = 1.7, touch = 0.5, up = 1.7 } = {}) {
  const c = clock([['hold', hold], ['down', down], ['touch', touch], ['up', up]]);
  return { ...c, k(t) { const p = c.k(t), on = p.id === 'hold' ? ease(p.x, 0, 0.14) * (1 - ease(p.x, 0.86, 1)) : 0; return { ...p, u: p.id === 'hold' ? 1 : p.id === 'touch' ? 0 : p.id === 'up' ? s5(p.x) : 1 - s5(p.x), sway: on * (0.65 * Math.sin(t * 2.7) + 0.35 * Math.sin(t * 4.6 + 1)) }; } };
}

/** «Лягушка»: колени широко разведены и лежат на плечах прямо над локтями, локти согнуты, стопы вместе в воздухе. */
export function frogStand(fig, log) {
  const T = { half: 0.18, turn: 0.9, load: 0.066 }, L = bones(fig, 'leg', 'r'), THIGH = L.a.length(), SHIN = L.c.length();
  const H = palm(fig, log, 14, { spread: 11, curl: [2, 4, 6] }), b = new OnHands(fig, { hand: H, floor: F }), spot = placed(H, T.half, 0, F), out = V(-0.5, 0.1, -1), how = { straight: out, bent: out };
  const HIGH = { y: 0.385, z: 0.2, spine: [9, 9, 7, 3, 0], neck: [-17, -19, -19], shin: 6, in: 0.23, blade: [14, 3] }, LOW = { y: 0.415, z: 0.045, spine: [10, 10, 8, 4, 1], neck: [-14, -16, -17], shin: -44, in: 0.17, blade: [12, 2] }, mix = mixed(LOW, HIGH);
  const arm = b.patch('лягушка плечо', /^(upper_arm|forearm)(_ease\d)?_r$/), leg = b.patch('лягушка колено', /^(shin|thigh)(_ease\d)?_r$/, (p) => p[1] < 0.75);
  const knee = V(0, 0, 0), ankle = V(0, 0, 0);
  let off = 0.09, pitch = 118, r;
  const place = (c, w) => {
    const at = V(0, c.y, c.z);
    b.blades(...c.blade);
    const far = (p) => { b.body({ at, pitch: p, spine: c.spine, neck: c.neck }); return (b.joint('thigh_r').distanceTo(knee) - THIGH) * 100; };
    b.body({ at, pitch, spine: c.spine, neck: c.neck }); b.prop('r', spot, how);
    { // колено лежит на плече сзади и сверху, у самого локтя
      const W = b.world(), S = b.joint('upper_arm_r', W), E = b.joint('forearm_r', W), d = E.clone().sub(S), l = d.length(), n = V(-0.5, 1, -0.15); d.divideScalar(l);
      n.addScaledVector(d, -n.dot(d)).normalize(); knee.copy(S).addScaledVector(d, T.turn * l).addScaledVector(n, off);
    }
    pitch = root(far, pitch, pitch + 0.4, 1e-5); far(pitch);
    b.prop('r', spot, how);
    const a = rad(c.shin), flat = Math.sqrt(Math.max(0, (SHIN * Math.cos(a)) ** 2 - c.in ** 2));
    ankle.set(knee.x + c.in, knee.y + SHIN * Math.sin(a), knee.z - flat);
    r = b.legTo('r', { p: ankle, q: new THREE.Quaternion(), pole: knee.clone().sub(b.joint('thigh_r').add(ankle).multiplyScalar(0.5)) });
    const s = b.sole('r', { x: 0, z: 0, yaw: T.yaw ?? 12 }, 62), shin = b.world()[b.id('shin_r')], free = b.rig.compose(b.id('foot_r'), { dorsiflexion: -34 }), q = new THREE.Quaternion().setFromRotationMatrix(shin).invert().multiply(s.q);
    b.leg.r.foot = { quat: free.slerp(q, w) }; b.leg.r.toes = { quat: new THREE.Quaternion().slerp(s.q.clone().invert().multiply(s.toes), w) };
    b.mirror('r', ['arm', 'leg']);
  };
  for (let i = 0; i < 6; i++) place(HIGH, 0);
  off = root((v) => { off = v; for (let i = 0; i < 2; i++) place(HIGH, 0); return (into(b, leg, arm, b.world(), 0.05).mm + 7) / 100; }, 0.09, 0.095, 1e-3, 12);
  // вес — над серединой ладоней; внизу носки стоят на коврике
  HIGH.z = root((z) => { HIGH.z = z; for (let i = 0; i < 2; i++) place(HIGH, 0); return (b.com().z - T.load) * 100; }, HIGH.z, HIGH.z + 0.01, 1e-2, 12);
  const high = b.sole('r', { x: 0, z: 0, yaw: 12 }, 62).p.y;
  LOW.shin = root((a) => { LOW.shin = a; for (let i = 0; i < 2; i++) place(LOW, 1); return (ankle.y - high) * 100; }, LOW.shin, LOW.shin + 1, 1e-3, 12);
  const foot = b.patch('лягушка стопа', /^(foot|toes)_r/), w = (u) => 1 - ease(u, 0.02, 0.6);
  for (const u of [1, 0.75, 0.5, 0.25, 0.1, 0]) { for (let i = 0; i < 2; i++) place(mix(u), w(u)); show(b, log, `u ${u}`); log(`   колено ${xyz(knee)} (${r.knee.toFixed(0)}°), в плече ${into(b, leg, arm, b.world(), 0.05).mm.toFixed(0)} мм, стопа над ковриком ${cm(b.gap(foot, Y, F))}, голеностоп ${xyz(ankle)}`); }
  for (const u of [0.25, 0.5, 0.75, 1]) for (let i = 0; i < 2; i++) place(mix(u), w(u));
  const c = holding();
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.9, abs: 0.5, serratus_anterior: 0.35, forearm: 0.35 }, gear: () => [mat(-0.12, 1.5)],
    pose: (t) => { const k = c.k(t), p = mix(k.u); p.z += k.sway * 0.004; p.shin += k.sway * 0.8; place(p, w(k.u)); },
  });
}

/** Планш в группировке: прямые руки, плечи впереди ладоней, спина круглая, таз на высоте плеч, колени у груди. */
export function tuckPlanche(fig, log) {
  const T = { half: 0.19, bend: 3, load: 0.075, toe: { x: 0.07, z: -0.39, yaw: 6 }, phi: 66 };
  const H = palm(fig, log, 22, { spread: 7, curl: [2, 4, 5] }), b = new OnHands(fig, { hand: H, floor: F }), spot = placed(H, T.half, 0, F), pole = V(-0.6, 0.25, -1), how = { straight: pole, bent: pole };
  // f — куда от таза смотрит голеностоп (° от продолжения корпуса к животу), len — как далеко он: чем ближе, тем плотнее группировка
  const HIGH = { a: 36, pitch: 66, spine: [12, 12, 11, 6, 2], neck: [-12, -14, -15], f: 59, len: 0.232, blade: [18, -4] }, LOW = { a: 7, pitch: 70, spine: [10, 9, 7, 4, 1], neck: [-9, -11, -11], f: 60, len: 0.34, blade: [10, 0] }, mix = mixed(LOW, HIGH);
  const soles = Object.fromEntries(SIDES.map((s) => [s, b.sole(s, T.toe, T.phi)]));
  let legs;
  const place = (c, w) => {
    b.blades(...c.blade);
    const trunk = (at) => b.body({ at, pitch: c.pitch, spine: c.spine, neck: c.neck });
    trunk(overHands(b, spot, c.a, T.bend, trunk));
    legs = SIDES.map((s) => {
      const p = b.fromPolar(s, { f: c.f, len: c.len, side: -0.03 }).lerp(soles[s].p, w);
      return b.ankleTo(s, { ...soles[s], p }, { w, foot: -34 });
    });
    b.props(spot, how);
  };
  HIGH.a = root((a) => { HIGH.a = a; place(HIGH, 0); return (b.com().z - T.load) * 100; }, 36, 37, 1e-3, 12);
  const foot = b.patch('планш стопа', /^(foot|toes)_r/), thigh = b.patch('планш бедро', /^thigh_r$/), belly = b.patch('планш корпус', /^(spine|clavicle|scapula)/), w = (u) => 1 - ease(u, 0.3, 0.95);
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { place(mix(u), w(u)); show(b, log, `u ${u}, руки наклонены на ${mix(u).a.toFixed(1)}°`); log(`   колено ${legs[0].knee.toFixed(0)}°, стопа над ковриком ${cm(b.gap(foot, Y, F))}, бедро в груди ${into(b, thigh, belly).mm.toFixed(0)} мм`); }
  const c = holding({ up: 1.9, down: 1.8 });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: { deltoid_anterior: 1, deltoid_lateral: 0.6, pectoralis_major_clavicular: 0.6, pectoralis_major_sternocostal: 0.4, abs: 0.6, serratus_anterior: 0.35, forearm: 0.3 }, gear: () => [mat(-0.06, 1.5)],
    pose: (t) => { const k = c.k(t), p = mix(k.u); p.a += k.sway * 0.45; p.pitch += k.sway * 0.9; place(p, w(k.u)); },
  });
}

/** Планш лин: из планки на прямых руках плечи уходят далеко вперёд за ладони, лопатки разведены, таз подкручен, стопы перекатываются на пальцы. */
export function plancheLean(fig, log) {
  const T = { half: 0.2, hand: 1.24, from: -0.015, to: 0.21, bend: 3 };
  const H = palm(fig, log, 26, { spread: 7, curl: [2, 4, 5] }), b = new OnHands(fig, { hand: H, floor: F, feet: { x: 0.07, z: 0, yaw: 2 } }), spot = placed(H, T.half, T.hand, F), pole = V(-0.6, 0.35, -1), how = { straight: pole, bent: pole };
  const HIGH = { d: T.to, spine: [3, 5, 6, 4, 1], neck: [-3, -5, -5], line: -1, blade: [19, -5], pelvis: -9 }, LOW = { d: T.from, spine: [0, 1, 1, 1, 0], neck: [-3, -4, -4], line: 0.5, blade: [6, -3], pelvis: 0 }, mix = mixed(LOW, HIGH);
  let y = 0.57;
  const place = (c) => {
    b.blades(...c.blade); b.spine = { flexion: c.spine }; b.neck = { flexion: c.neck }; b.pelvis = { flexion: c.pelvis };
    const test = (h) => { y = h; b.lay({ at: V(0, h, T.hand + c.d), line: c.line, knee: 2 }); return (b.prop('r', spot, how).S.distanceTo(spot.p) - bones(fig, 'arm', 'r').span(T.bend)) * 100; };
    root(test, y, y + 0.004, 1e-4, 12);
    b.props(spot, how);
  };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { place(mix(u)); log(`u ${u}: ${b.text()}`); log(`   центр тяжести от запястий ${cm(b.com().z - T.hand)}, голеностоп ${xyz(b.joint('foot_r'))}`); }
  const c = holding({ up: 1.9, down: 1.7, touch: 0.4 });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: { deltoid_anterior: 1, deltoid_lateral: 0.5, pectoralis_major_clavicular: 0.6, pectoralis_major_sternocostal: 0.45, abs: 0.6, serratus_anterior: 0.35, forearm: 0.3 }, gear: () => [mat(0.72, 1.95)],
    pose: (t) => { const k = c.k(t), p = mix(k.u); p.d += k.sway * 0.004; p.line += k.sway * 0.4; place(p); },
  });
}

/** Эльбоу-левер: локти упёрты в живот у тазовых костей, прямое тело лежит на них параллельно полу. Вход — с носков, вес уходит вперёд. */
export function elbowLever(fig, log) {
  const T = { half: 0.155, yaw: 158, load: 0.095, foot: -34, press: 16, phi: 74 };
  const H = palm(fig, log, T.yaw, { spread: 8, curl: [2, 4, 5] }), b = new OnHands(fig, { hand: H, floor: F }), spot = placed(H, T.half, 0, F), pole = V(0.2, 0.8, -0.6), how = { straight: pole, bent: pole };
  const HIGH = { z: 0.32, pitch: 91.5, spine: [-1, -2, -1, 0, 0], neck: [-9, -11, -11], blade: [18, -12] }, LOW = { z: 0.26, pitch: 80, spine: [0, -1, 0, 0, 0], neck: [-10, -12, -12], blade: [15, -10] }, mix = mixed(LOW, HIGH);
  // локоть — только сам сустав: выше плечо и так лежит у бока; живот — передняя сторона корпуса ниже груди
  const arm = b.patch('левер локоть', /^(upper_arm|forearm|radius)(_ease\d)?_r$/, (p) => p[1] > 1.02 && p[1] < 1.19), belly = b.patch('левер живот', /^(spine_0[1-3]|pelvis)$/, (p, n) => n[2] > 0.1), foot = b.patch('левер стопа', /^(foot|toes)_r/);
  const lay = (c, h) => { b.blades(...c.blade); b.body({ at: V(0, h, c.z), pitch: c.pitch, spine: c.spine, neck: c.neck }); for (const s of SIDES) b.free(s, { f: 0, out: -1.5, k: 1.5, foot: T.foot }); b.prop('r', spot, how); };
  const deep = (c, h) => { lay(c, h); return into(b, arm, belly, b.world(), 0.06).mm; };
  /** На какой высоте плечи, когда локоть вдавлен в живот на press мм. */
  const height = (c) => { let lo = 0.34, hi = 0.52; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (deep(c, m) < -T.press) lo = m; else hi = m; } return (lo + hi) / 2; };
  HIGH.z = root((z) => { HIGH.z = z; lay(HIGH, height(HIGH)); b.props(spot, how); return (b.com().z - H.ahead.z * T.load) * 100; }, HIGH.z, HIGH.z + 0.01, 1e-2, 8);
  const heights = [0, 0.33, 0.67, 1].map((u) => [u, height(mix(u))]), y = curve(heights);
  // внизу стопы стоят на подушечках: место для них — там, где кончается прямое тело
  let soles = null;
  const low = (p) => { LOW.pitch = p; lay(LOW, height(LOW)); const s = b.sole('r', { x: 0.055, z: 0, yaw: 2 }, T.phi), a = b.joint('foot_r'); soles = a.z - s.p.z; return (a.y - s.p.y) * 100; };
  LOW.pitch = root(low, 80, 79.5, 1e-2, 8); heights[0][1] = height(LOW);
  const toe = Object.fromEntries(SIDES.map((s) => [s, b.sole(s, { x: 0.055, z: soles, yaw: 2 }, T.phi)])), hY = curve([0, 0.25, 0.5, 0.75, 1].map((u) => [u, height(mix(u))]));
  const place = (c, u, w) => {
    lay(c, hY(u)); b.props(spot, how);
    if (w > 0) for (const s of SIDES) { // от свободной ноги к стоящей меняются угол в тазу и сгиб колена, поэтому прямая нога не «щёлкает»
      const L = bones(fig, 'leg', s), A = b.polar(s, b.joint('foot_' + s)), C = b.polar(s, toe[s].p), k = L.bend(b.joint('thigh_' + s).distanceTo(toe[s].p)), side = lerp(A.side, C.side, w), span = L.span(lerp(1.5, k, w));
      const axis = L.e.clone().applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('thigh_' + s)])).lerp(b.axis, w).normalize();
      b.ankleTo(s, { ...toe[s], p: w < 1 ? b.fromPolar(s, { f: lerp(A.f, C.f, w), side, len: Math.sqrt(span * span - side * side) }) : toe[s].p }, { w, foot: T.foot, axis });
    }
  };
  const w = (u) => 1 - ease(u, 0.02, 0.5);
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { place(mix(u), u, w(u)); show(b, log, `u ${u}`); log(`   локоть в животе ${into(b, arm, belly, b.world(), 0.06).mm.toFixed(0)} мм, стопа над ковриком ${cm(b.gap(foot, Y, F))}`); }
  const c = holding();
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: { abs: 0.9, lower_back: 0.9, gluteus_maximus: 0.5, deltoid_anterior: 0.5, triceps: 0.5, forearm: 0.35 }, gear: () => [mat(-0.3, 2)],
    pose: (t) => { const k = c.k(t), p = mix(k.u); p.pitch += k.sway * 0.45; place(p, k.u, w(k.u)); },
  });
}
